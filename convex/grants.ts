import { ConvexError, v } from "convex/values";

import type { Doc } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { queueBonusGrantedEmail } from "./email";
import { getRollout } from "./lib/limits";
import { applyGrant, grantTarget, quotaFor, validateGrant, type GrantFeature, type LimitFeature, type Rollout } from "./limitsModel";

const FEATURES: LimitFeature[] = ["link_imports", "photo_scans"];

/**
 * Geschenkte Imports/Scans. Nur intern aufrufbar (CLI oder andere Server-Funktionen), z. B.:
 *   npx convex run grants:preview '{"emails":["x@y.de"],"amount":10}' --prod
 *   npx convex run grants:grant   '{"emails":["x@y.de"],"amount":10,"reason":"Feedback","batchId":"feedback-2026-12-x"}' --prod
 *   npx convex run grants:revoke  '{"batchId":"feedback-2026-12-x"}' --prod
 *   npx convex run grants:list    '{"email":"x@y.de"}' --prod
 * Eine Gutschrift erhöht das Limit des Kontos (users.bonusLimits), der Zähler bleibt unverändert.
 * Nach Freigabe gilt jede neue Buchung genau einmal gemeinsam. Historische Buchungen bleiben rücknehmbar.
 * Eine batchId bucht pro Konto höchstens einmal; ein erneuter Aufruf ist daher gefahrlos.
 */

const MAX_TARGETS = 2000;
const featureArg = v.optional(v.union(v.literal("both"), v.literal("link_imports"), v.literal("photo_scans")));
const targetArgs = {
  userIds: v.optional(v.array(v.id("users"))),
  emails: v.optional(v.array(v.string())),
  all: v.optional(v.boolean()),
};
type Target = { userIds?: Doc<"users">["_id"][]; emails?: string[]; all?: boolean };

async function findByEmail(ctx: QueryCtx, email: string) {
  const normalized = email.trim().toLowerCase();
  return await ctx.db.query("users").withIndex("email", (q) => q.eq("email", normalized)).first()
    ?? await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email.trim())).first();
}

/** Genau eine Zielangabe; unbekannte Konten brechen ab, damit nie nur ein Teil gebucht wird. */
async function resolveTargets(ctx: QueryCtx, target: Target) {
  const given = [target.userIds?.length, target.emails?.length, target.all].filter(Boolean).length;
  if (given !== 1) throw new ConvexError("Genau eins angeben: userIds, emails oder all: true");

  let users: Doc<"users">[];
  const notFound: string[] = [];
  if (target.all) {
    users = await ctx.db.query("users").take(MAX_TARGETS + 1);
    if (users.length > MAX_TARGETS) throw new ConvexError(`Mehr als ${MAX_TARGETS} Konten: in Gruppen aufteilen`);
  } else if (target.userIds) {
    users = [];
    for (const id of new Set(target.userIds)) {
      const user = await ctx.db.get(id);
      if (user) users.push(user); else notFound.push(id);
    }
  } else {
    users = [];
    for (const email of new Set(target.emails)) {
      const user = await findByEmail(ctx, email);
      if (user) users.push(user); else notFound.push(email);
    }
  }
  if (notFound.length) throw new ConvexError(`Nicht gefunden: ${notFound.join(", ")}`);
  return [...new Map(users.map((user) => [user._id, user])).values()];
}

function summary(user: Doc<"users">, rollout: Rollout) {
  const format = (kind: LimitFeature) => {
    const { used, limit } = quotaFor(user, rollout, kind);
    return used + "/" + limit;
  };
  return {
    userId: user._id,
    name: user.name ?? "",
    email: user.email ?? "",
    plan: user.subscription ?? "free",
    ...(rollout ? { shared: format("link_imports") } : { imports: format("link_imports"), scans: format("photo_scans") }),
  };
}

async function inBatch(ctx: QueryCtx, batchId: string, userId: Doc<"users">["_id"]) {
  return await ctx.db.query("importGrants")
    .withIndex("by_batch_user", (q) => q.eq("batchId", batchId).eq("userId", userId))
    .first();
}

/**
 * Bucht eine Gutschrift für ein Konto (Protokoll + bonusLimits). Gibt die neuen bonusLimits zurück,
 * oder null, wenn diese batchId für das Konto schon gebucht ist. Auch für Aktionen in der App (promos.ts).
 */
export async function bookGrant(
  ctx: MutationCtx,
  user: Doc<"users">,
  grant: { feature: GrantFeature; amount: number; reason: string; batchId: string; notify: "none" | "email"; now: number },
) {
  if (await inBatch(ctx, grant.batchId, user._id)) return null;
  await ctx.db.insert("importGrants", {
    userId: user._id,
    feature: grant.feature,
    amount: grant.amount,
    reason: grant.reason.trim(),
    batchId: grant.batchId,
    notify: grant.notify,
    createdAt: grant.now,
  });
  const bonusLimits = applyGrant(user.bonusLimits, grant.feature, grant.amount);
  await ctx.db.patch(user._id, { bonusLimits, updatedAt: grant.now });
  return bonusLimits;
}

/** Zeigt, wen eine Gutschrift träfe und wie sich das Limit ändert. Schreibt nichts. */
export const preview = internalQuery({
  args: { ...targetArgs, feature: featureArg, amount: v.number(), batchId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const users = await resolveTargets(ctx, args);
    const rollout = await getRollout(ctx);
    const feature = grantTarget(rollout, args.feature);
    const rows = [];
    for (const user of users) {
      const already = args.batchId ? Boolean(await inBatch(ctx, args.batchId, user._id)) : false;
      const after = already ? user : { ...user, bonusLimits: applyGrant(user.bonusLimits, feature, args.amount) };
      rows.push({ ...summary(user, rollout), after: summary(after, rollout), alreadyGranted: already });
    }
    return { count: rows.length, willGrant: rows.filter((row) => !row.alreadyGranted).length, users: rows };
  },
});

export const grant = internalMutation({
  args: {
    ...targetArgs,
    feature: featureArg,
    amount: v.number(),
    reason: v.string(),
    batchId: v.string(),
    notify: v.optional(v.union(v.literal("none"), v.literal("email"))),
  },
  handler: async (ctx, args) => {
    const invalid = validateGrant(args);
    if (invalid) throw new ConvexError(invalid);
    const notify = args.notify ?? "none";
    const rollout = await getRollout(ctx);
    const feature = grantTarget(rollout, args.feature);

    // Eine batchId steht für genau eine Aktion; dieselbe ID mit anderem Inhalt wäre ein Versehen.
    const first = await ctx.db.query("importGrants")
      .withIndex("by_batch_user", (q) => q.eq("batchId", args.batchId))
      .first();
    if (first && (first.feature !== feature || first.amount !== args.amount)) {
      throw new ConvexError(`batchId ${args.batchId} wurde schon für ${first.amount} × ${first.feature} benutzt`);
    }

    const users = await resolveTargets(ctx, args);
    const granted = [];
    let skipped = 0;
    const now = Date.now();
    for (const user of users) {
      const bonusLimits = await bookGrant(ctx, user, { feature, amount: args.amount, reason: args.reason, batchId: args.batchId, notify, now });
      if (!bonusLimits) {
        skipped += 1;
        continue;
      }
      if (notify === "email") await queueBonusGrantedEmail(ctx, user, feature, args.amount, args.batchId);
      granted.push(summary({ ...user, bonusLimits }, rollout));
    }
    return { batchId: args.batchId, granted: granted.length, skipped, users: granted };
  },
});

/** Nimmt eine Aktion zurück (Gegenbuchung, das Protokoll bleibt vollständig). */
export const revoke = internalMutation({
  args: { batchId: v.string(), userIds: v.optional(v.array(v.id("users"))) },
  handler: async (ctx, args) => {
    const revokeBatch = `${args.batchId}:revoke`;
    const grants = await ctx.db.query("importGrants")
      .withIndex("by_batch_user", (q) => q.eq("batchId", args.batchId))
      .take(MAX_TARGETS + 1);
    if (!grants.length) throw new ConvexError(`Keine Gutschrift mit batchId ${args.batchId}`);
    if (grants.length > MAX_TARGETS) throw new ConvexError(`Mehr als ${MAX_TARGETS} Buchungen: mit userIds aufteilen`);
    const only = args.userIds ? new Set(args.userIds) : null;
    let revoked = 0;
    let skipped = 0;
    const now = Date.now();
    for (const entry of grants) {
      if (entry.amount <= 0 || (only && !only.has(entry.userId))) continue;
      const user = await ctx.db.get(entry.userId);
      if (!user || await inBatch(ctx, revokeBatch, entry.userId)) {
        skipped += 1;
        continue;
      }
      await ctx.db.insert("importGrants", {
        userId: entry.userId,
        feature: entry.feature,
        amount: -entry.amount,
        reason: `Rücknahme von ${args.batchId}`,
        batchId: revokeBatch,
        notify: "none",
        createdAt: now,
      });
      await ctx.db.patch(entry.userId, {
        bonusLimits: applyGrant(user.bonusLimits, entry.feature, -entry.amount),
        updatedAt: now,
      });
      revoked += 1;
    }
    return { batchId: args.batchId, revoked, skipped };
  },
});

/** Protokoll für ein Konto (userId oder email) oder eine Aktion (batchId). */
export const list = internalQuery({
  args: { userId: v.optional(v.id("users")), email: v.optional(v.string()), batchId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (args.batchId) {
      const batchId = args.batchId;
      const rows = await ctx.db.query("importGrants")
        .withIndex("by_batch_user", (q) => q.eq("batchId", batchId))
        .take(MAX_TARGETS);
      return { batchId, count: rows.length, grants: rows };
    }
    const user = args.userId ? await ctx.db.get(args.userId) : args.email ? await findByEmail(ctx, args.email) : null;
    if (!user) throw new ConvexError("Konto nicht gefunden (userId, email oder batchId angeben)");
    const rollout = await getRollout(ctx);
    const grants = await ctx.db.query("importGrants").withIndex("by_user", (q) => q.eq("userId", user._id)).take(200);
    return {
      userId: user._id,
      name: user.name ?? "",
      limits: rollout
        ? { shared: quotaFor(user, rollout) }
        : Object.fromEntries(FEATURES.map(feature => [feature, quotaFor(user, null, feature)])),
      grants,
    };
  },
});
