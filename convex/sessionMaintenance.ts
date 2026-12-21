import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { SESSION_DURATION_MS } from "./auth";

const OLD_REFRESH_TOKEN_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const PRUNE_SESSIONS_PER_PAGE = 50;
const MAX_PRUNE_DELETIONS_PER_PAGE = 500;

/**
 * Verlängert bestehende authSessions und ihre aktiven (unbenutzten) Refresh-Tokens auf
 * SESSION_DURATION_MS. Idempotent und paginiert; zuerst mit dryRun: true prüfen:
 *   npx convex run sessionMaintenance:extendSessions '{"dryRun":true}' --prod
 *   npx convex run sessionMaintenance:extendSessions '{"dryRun":false}' --prod
 */
export const extendSessions = internalMutation({
  args: {
    dryRun: v.optional(v.boolean()),
    cursor: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const limit = Math.max(1, Math.min(200, args.limit ?? 100));

    const page = await ctx.db
      .query("authSessions")
      .paginate({ numItems: limit, cursor: args.cursor ?? null });

    let extendedSessions = 0;
    let extendedRefreshTokens = 0;

    for (const session of page.page) {
      const targetSessionExpiration = session._creationTime + SESSION_DURATION_MS;
      if (session.expirationTime < targetSessionExpiration) {
        extendedSessions += 1;
        if (!dryRun) {
          await ctx.db.patch(session._id, { expirationTime: targetSessionExpiration });
        }
      }

      const tokens = await ctx.db
        .query("authRefreshTokens")
        .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
        .collect();

      for (const token of tokens) {
        if (token.firstUsedTime !== undefined) continue;
        const targetTokenExpiration = token._creationTime + SESSION_DURATION_MS;
        if (token.expirationTime < targetTokenExpiration) {
          extendedRefreshTokens += 1;
          if (!dryRun) {
            await ctx.db.patch(token._id, { expirationTime: targetTokenExpiration });
          }
        }
      }
    }

    return {
      dryRun,
      scannedSessions: page.page.length,
      extendedSessions,
      extendedRefreshTokens,
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

/**
 * Löscht alte, bereits benutzte Refresh-Tokens (> 30 Tage) paginiert über alle Sessions,
 * damit authRefreshTokens bei langlaufenden Sessions nicht unbegrenzt wächst und
 * deleteAllRefreshTokens beim Abmelden/Passwort-Reset nie das Transaktionslimit erreicht.
 * Schützt immer alle unbenutzten Tokens sowie deren direkten Parent (benötigt vom Retry-Pfad).
 */
export const pruneOldRefreshTokens = internalMutation({
  args: {
    cursor: v.optional(v.string()),
    pageSize: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - OLD_REFRESH_TOKEN_AGE_MS;
    const pageSize = Math.max(1, Math.min(100, args.pageSize ?? PRUNE_SESSIONS_PER_PAGE));
    const page = await ctx.db
      .query("authSessions")
      .paginate({ numItems: pageSize, cursor: args.cursor ?? null });

    let deletedTokens = 0;
    let reachedDeletionCap = false;

    for (const session of page.page) {
      const tokens = await ctx.db
        .query("authRefreshTokens")
        .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
        .collect();

      const protectedIds = new Set<Id<"authRefreshTokens">>();
      for (const token of tokens) {
        if (token.firstUsedTime === undefined) {
          protectedIds.add(token._id);
          if (token.parentRefreshTokenId) protectedIds.add(token.parentRefreshTokenId);
        }
      }

      for (const token of tokens) {
        if (token.firstUsedTime === undefined || token.firstUsedTime >= cutoff) continue;
        if (protectedIds.has(token._id)) continue;
        if (deletedTokens >= MAX_PRUNE_DELETIONS_PER_PAGE) {
          reachedDeletionCap = true;
          break;
        }
        await ctx.db.delete(token._id);
        deletedTokens += 1;
      }

      if (reachedDeletionCap) break;
    }

    if (reachedDeletionCap) {
      // Dieselbe Seite erneut starten, um übrige alte Tokens derselben Sessions aufzuräumen.
      await ctx.scheduler.runAfter(0, internal.sessionMaintenance.pruneOldRefreshTokens, {
        cursor: args.cursor,
        pageSize,
      });
    } else if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.sessionMaintenance.pruneOldRefreshTokens, {
        cursor: page.continueCursor,
        pageSize,
      });
    }

    return {
      checkedSessions: page.page.length,
      deletedTokens,
      isDone: !reachedDeletionCap && page.isDone,
      scheduledNext: reachedDeletionCap || !page.isDone,
    };
  },
});
