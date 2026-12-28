import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import { mutation } from "./_generated/server";
import { bookGrant } from "./grants";
import { getAuthenticatedUserId } from "./lib/authUser";
import { getRollout } from "./lib/limits";
import { REVIEW_PROMPT, XMAS_GIFT, giftAvailable } from "./promosModel";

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
