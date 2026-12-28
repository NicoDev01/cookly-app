import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { hasProAccess } from "./billing";
import { bookGrant } from "./grants";
import { getAuthenticatedUserId } from "./lib/authUser";
import { getRollout } from "./lib/limits";
import { quotaFor } from "./limitsModel";
import {
  REVIEW_PROMPT,
  START_GUIDE,
  XMAS_GIFT,
  evaluateStartGuide,
  giftAvailable,
  type StartGuideStep,
} from "./promosModel";

const startStepArg = v.union(v.literal("shopping"), v.literal("weekly"), v.literal("cook"));

async function countUserRecipes(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const stats = await ctx.db
    .query("categoryStats")
    .withIndex("by_user_category", (q) => q.eq("userId", userId))
    .collect();
  const sum = stats.reduce((total, stat) => total + stat.count, 0);
  if (sum > 0) return sum;
  const fallback = await ctx.db
    .query("recipes")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(START_GUIDE.maxInitialRecipes + 1);
  return fallback.length;
}

/**
 * Markiert einen Start-Schritt (Einkaufsliste, Wochenplan oder Kochmodus) einmalig als erledigt
 * und schreibt Free-Konten über bookGrant +1 Bonus-Import gut. Bestehende Konten (> 2 Rezepte,
 * die die Start-Anleitung nie begonnen haben) bekommen still dismissedId, damit spätere Aufrufe
 * keine Zusatz-Reads mehr verursachen.
 */
export async function claimStartGuideStep(
  ctx: MutationCtx,
  userId: Id<"users">,
  step: StartGuideStep,
): Promise<{ newlyCompleted: boolean; granted: boolean; amount: number; newLimit: number | null }> {
  const user = await ctx.db.get(userId);
  if (!user) return { newlyCompleted: false, granted: false, amount: 0, newLimit: null };

  const seen = user.seenPromos ?? [];
  const config = START_GUIDE.steps[step];
  if (seen.includes(START_GUIDE.dismissedId) || seen.includes(config.id)) {
    return { newlyCompleted: false, granted: false, amount: 0, newLimit: null };
  }

  const startedGuide = Object.values(START_GUIDE.steps).some((entry) => seen.includes(entry.id));
  const now = Date.now();
  if (!startedGuide) {
    const recipeCount = await countUserRecipes(ctx, userId);
    if (recipeCount === 0) return { newlyCompleted: false, granted: false, amount: 0, newLimit: null };
    if (recipeCount > START_GUIDE.maxInitialRecipes) {
      await ctx.db.patch(userId, { seenPromos: [...seen, START_GUIDE.dismissedId], updatedAt: now });
      return { newlyCompleted: false, granted: false, amount: 0, newLimit: null };
    }
  }

  const nextSeen = [...seen, config.id];
  await ctx.db.patch(userId, { seenPromos: nextSeen, updatedAt: now });

  const isPro = await hasProAccess(ctx, userId);
  if (isPro) {
    return { newlyCompleted: true, granted: false, amount: 0, newLimit: null };
  }

  const rollout = await getRollout(ctx);
  const feature = rollout ? "shared" : "link_imports";
  const bonusLimits = await bookGrant(ctx, { ...user, seenPromos: nextSeen }, {
    feature,
    amount: config.amount,
    reason: config.reason,
    batchId: config.id,
    notify: "none",
    now,
  });
  if (!bonusLimits) {
    return { newlyCompleted: true, granted: false, amount: 0, newLimit: null };
  }
  const quota = quotaFor({ ...user, bonusLimits }, rollout, "link_imports");
  return { newlyCompleted: true, granted: true, amount: config.amount, newLimit: quota.limit };
}

/**
 * Liefert Sichtbarkeit und Fortschritt der „Dein Kochbuch-Start“-Card auf der Rezeptseite.
 * Sobald das Konto die Karte geschlossen hat, beendet ein einziger User-Read die Query.
 */
export const getStartGuide = query({
  args: {},
  returns: v.object({
    visible: v.boolean(),
    isPro: v.boolean(),
    importLimit: v.union(v.null(), v.number()),
    steps: v.object({
      shopping: v.boolean(),
      weekly: v.boolean(),
      cook: v.boolean(),
    }),
  }),
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    const empty = { visible: false, isPro: false, importLimit: null, steps: { shopping: false, weekly: false, cook: false } };
    if (!authUserId) return empty;

    const user = await ctx.db
      .query("users")
      .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId.toString()))
      .first();
    if (!user) return empty;

    const seen = user.seenPromos ?? [];
    if (seen.includes(START_GUIDE.dismissedId)) return empty;

    const [recipeCount, firstShopping, firstWeekly, isPro, rollout] = await Promise.all([
      countUserRecipes(ctx, user._id),
      ctx.db.query("shoppingItems").withIndex("by_user", (q) => q.eq("userId", user._id)).first(),
      ctx.db.query("weeklyMeals").withIndex("by_user_date", (q) => q.eq("userId", user._id)).first(),
      hasProAccess(ctx, user._id),
      getRollout(ctx),
    ]);

    const state = evaluateStartGuide({
      seenPromos: seen,
      recipeCount,
      hasShoppingItem: firstShopping !== null,
      hasWeeklyMeal: firstWeekly !== null,
    });
    const importLimit = isPro ? null : quotaFor(user, rollout, "link_imports").limit;
    return { ...state, isPro, importLimit };
  },
});

/** Schließt einen Start-Schritt ab (z. B. beim Öffnen des Kochmodus) und bucht ggf. +1 Bonus-Import. */
export const completeStartGuideStep = mutation({
  args: { step: startStepArg },
  returns: v.object({
    newlyCompleted: v.boolean(),
    granted: v.boolean(),
    amount: v.number(),
    newLimit: v.union(v.null(), v.number()),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthenticatedUserId(ctx);
    return await claimStartGuideStep(ctx, userId, args.step);
  },
});

/** Blendet die Start-Card dauerhaft für dieses Konto aus (× oder „Fertig“). */
export const dismissStartGuide = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const userId = await getAuthenticatedUserId(ctx);
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const seen = user.seenPromos ?? [];
    if (!seen.includes(START_GUIDE.dismissedId)) {
      await ctx.db.patch(userId, {
        seenPromos: [...seen, START_GUIDE.dismissedId],
        updatedAt: Date.now(),
      });
    }
    return null;
  },
});

/**
 * Wird erst an einem guten Moment aufgerufen (Kochmodus beendet, Rezept erneut geöffnet).
 * `true` heißt: jetzt fragen. Das Konto gilt damit als gefragt, auch wenn der Store sein Fenster nicht zeigt.
 */
export const claimReviewPrompt = mutation({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const userId = await getAuthenticatedUserId(ctx);
    const user = await ctx.db.get(userId);
    if (!user || user.seenPromos?.includes(REVIEW_PROMPT.id)) return false;

    const now = Date.now();
    if (now - (user.createdAt ?? user._creationTime) < REVIEW_PROMPT.minAccountAgeMs) return false;

    // Zählt über die Kategorie-Summen, ohne Rezept-Dokumente zu lesen.
    const stats = await ctx.db.query("categoryStats")
      .withIndex("by_user_category", (q) => q.eq("userId", userId))
      .collect();
    if (stats.reduce((sum, stat) => sum + stat.count, 0) < REVIEW_PROMPT.minRecipes) return false;

    await ctx.db.patch(userId, { seenPromos: [...(user.seenPromos ?? []), REVIEW_PROMPT.id], updatedAt: now });
    return true;
  },
});

/**
 * Antwort auf das Weihnachtsgeschenk: "claim" (Geschenk geöffnet) bucht einmalig 3 Importe,
 * "dismiss" (X) bucht nichts. Beides gilt als gesehen, das Popup kommt danach nicht wieder.
 */
export const respondToGift = mutation({
  args: { promoId: v.literal(XMAS_GIFT.id), action: v.union(v.literal("claim"), v.literal("dismiss")) },
  returns: v.object({ granted: v.boolean(), amount: v.number() }),
  handler: async (ctx, args) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) throw new ConvexError("Nicht angemeldet");
    const user = await ctx.db
      .query("users")
      .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId.toString()))
      .first();
    if (!user) throw new ConvexError("Konto nicht gefunden");

    const now = Date.now();
    if (!giftAvailable(user, now)) return { granted: false, amount: 0 };
    await ctx.db.patch(user._id, { seenPromos: [...(user.seenPromos ?? []), XMAS_GIFT.id], updatedAt: now });
    if (args.action === "dismiss") return { granted: false, amount: 0 };

    // Vor der Freigabe der gemeinsamen Importe nur auf Link-Importe, danach einmal gemeinsam (sonst zählte es doppelt).
    const feature = (await getRollout(ctx)) ? "shared" : "link_imports";
    const booked = await bookGrant(ctx, user, {
      feature,
      amount: XMAS_GIFT.amount,
      reason: XMAS_GIFT.reason,
      batchId: XMAS_GIFT.id,
      notify: "none",
      now,
    });
    return booked ? { granted: true, amount: XMAS_GIFT.amount } : { granted: false, amount: 0 };
  },
});
