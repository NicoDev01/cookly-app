import { v } from "convex/values";

import { internalMutation } from "./_generated/server";

export const backfillUsers = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("users").paginate({ cursor: args.cursor ?? null, numItems: 50 });
    for (const user of page.page) {
      const first = await ctx.db.query("recipes").withIndex("by_user", (q) => q.eq("userId", user._id)).order("asc").first();
      const last = await ctx.db.query("recipes").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").first();
      const patch = {
        billingUserId: user.billingUserId ?? crypto.randomUUID(),
        firstSeenAt: user.firstSeenAt ?? user.createdAt ?? user._creationTime,
        lastActiveAt: user.lastActiveAt ?? user.updatedAt ?? user._creationTime,
        firstRecipeAt: user.firstRecipeAt ?? first?.createdAt,
        lastRecipeAt: user.lastRecipeAt ?? last?.updatedAt,
        lifecycleStage: user.lifecycleStage ?? (first ? "engaged" : user.onboardingCompleted ? "activated" : "registered"),
        updatedAt: Date.now(),
      };
      await ctx.db.patch(user._id, patch);
    }
    return { cursor: page.continueCursor, done: page.isDone, processed: page.page.length };
  },
});

export const markDormantUsers = internalMutation({
  args: {},
  handler: async (ctx) => {
    const threshold = Date.now() - 14 * 86_400_000;
    const users = await ctx.db.query("users").filter((q) =>
      q.and(q.lt(q.field("lastActiveAt"), threshold), q.neq(q.field("lifecycleStage"), "dormant"))
    ).take(100);
    for (const user of users) {
      await ctx.db.patch(user._id, { lifecycleStage: "dormant", updatedAt: Date.now() });
    }
    return users.length;
  },
});

export const recordStripeEvent = internalMutation({
  args: { eventId: v.string(), eventType: v.string(), data: v.any() },
  handler: async (ctx, args) => {
    const data = args.data as Record<string, unknown>;
    const customer = typeof data.customer === "string" ? data.customer : undefined;
    const user = customer
      ? await ctx.db.query("users").withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", customer)).first()
      : null;
    const clickedCampaign = user
      ? (await ctx.db.query("campaignDeliveries").withIndex("by_user", (q) => q.eq("userId", user._id)).take(100))
          .filter((item) => item.clickedAt && item.clickedAt > Date.now() - 30 * 86_400_000)
          .sort((a, b) => (b.clickedAt ?? 0) - (a.clickedAt ?? 0))[0]
      : undefined;
    // Testmodus-Zahlungen sind kein Umsatz.
    if (args.eventType === "invoice.paid" && data.livemode === true) {
      const existing = await ctx.db.query("revenueEvents").withIndex("by_externalId", (q) => q.eq("externalId", args.eventId)).unique();
      if (!existing) {
        const gross = Number(data.amount_paid ?? 0) / 100;
        await ctx.db.insert("revenueEvents", {
          externalId: args.eventId,
          userId: user?._id,
          type: "subscription",
          provider: "stripe",
          campaignId: clickedCampaign?.campaignId,
          productId: typeof data.subscription === "string" ? data.subscription : undefined,
          currency: String(data.currency ?? "eur").toUpperCase(),
          gross,
          fees: 0,
          net: gross,
          occurredAt: Number(data.created ?? Date.now() / 1_000) * 1_000,
        });
        if (clickedCampaign) await ctx.db.patch(clickedCampaign._id, { convertedAt: Date.now() });
      }
    }
  },
});

export const recordRevenueCatEvent = internalMutation({
  args: { payload: v.any() },
  handler: async (ctx, args) => {
    const event = ((args.payload as { event?: unknown }).event ?? args.payload) as Record<string, unknown>;
    const id = String(event.id ?? "");
    // Sandbox-Käufe (TestFlight, Testkonten) sind kein Umsatz.
    if (!id || event.environment !== "PRODUCTION") return;
    const existing = await ctx.db.query("revenueEvents").withIndex("by_externalId", (q) => q.eq("externalId", id)).unique();
    const billingUserId = typeof event.app_user_id === "string" ? event.app_user_id : undefined;
    const user = billingUserId
      ? await ctx.db.query("users").withIndex("by_billingUserId", (q) => q.eq("billingUserId", billingUserId)).first()
      : null;
    const clickedCampaign = user
      ? (await ctx.db.query("campaignDeliveries").withIndex("by_user", (q) => q.eq("userId", user._id)).take(100))
          .filter((item) => item.clickedAt && item.clickedAt > Date.now() - 30 * 86_400_000)
          .sort((a, b) => (b.clickedAt ?? 0) - (a.clickedAt ?? 0))[0]
      : undefined;
    const eventType = String(event.type ?? "");
    if (!existing && ["INITIAL_PURCHASE", "RENEWAL", "NON_RENEWING_PURCHASE"].includes(eventType)) {
      const gross = Number(event.price_in_purchased_currency ?? event.price ?? 0);
      const commission = Number(event.commission_percentage ?? 0);
      const tax = Number(event.tax_percentage ?? 0);
      await ctx.db.insert("revenueEvents", {
        externalId: id,
        userId: user?._id,
        type: eventType === "NON_RENEWING_PURCHASE" ? "one_time" : "subscription",
        provider: "revenuecat",
        campaignId: clickedCampaign?.campaignId,
        productId: typeof event.product_id === "string" ? event.product_id : undefined,
        currency: String(event.currency ?? "EUR"),
        gross,
        fees: gross * commission,
        taxes: gross * tax,
        net: gross * (1 - commission - tax),
        occurredAt: Number(event.purchased_at_ms ?? Date.now()),
      });
      if (clickedCampaign) await ctx.db.patch(clickedCampaign._id, { convertedAt: Date.now() });
    }
  },
});
