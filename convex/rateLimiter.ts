import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";

const RATE_LIMIT = {
  MAX_REQUESTS_PER_MINUTE: 10,
  WINDOW_MS: 60 * 1000,
} as const;

export type RateLimitBucket = "website" | "instagram" | "facebook" | "tiktok" | "photo" | "upload" | "ai_image" | "analytics" | "feedback";
// Analytics-Events kommen in Schüben (z. B. Einkaufsliste abhaken), daher höheres Limit.
const BUCKET_LIMITS: Partial<Record<RateLimitBucket, number>> = { analytics: 60, feedback: 3 };
export type ProviderBudget = "apify" | "jina" | "gemini" | "pollinations";

export async function consumeRateLimit(ctx: MutationCtx, userId: Id<"users">, bucket: RateLimitBucket) {
  const now = Date.now();
  const max = BUCKET_LIMITS[bucket] ?? RATE_LIMIT.MAX_REQUESTS_PER_MINUTE;
  const row = await ctx.db
    .query("apiRateLimits")
    .withIndex("by_user_bucket", (q) => q.eq("userId", userId).eq("bucket", bucket))
    .first();

  if (!row || now - row.windowStart >= RATE_LIMIT.WINDOW_MS) {
    if (row) {
      await ctx.db.patch(row._id, { windowStart: now, count: 1, updatedAt: now });
    } else {
      await ctx.db.insert("apiRateLimits", { userId, bucket, windowStart: now, count: 1, updatedAt: now });
    }
    return { allowed: true, remaining: max - 1, resetAt: now + RATE_LIMIT.WINDOW_MS, limit: max };
  }

  if (row.count >= max) {
    return { allowed: false, remaining: 0, resetAt: row.windowStart + RATE_LIMIT.WINDOW_MS, limit: max };
  }

  await ctx.db.patch(row._id, { count: row.count + 1, updatedAt: now });
  return { allowed: true, remaining: max - row.count - 1, resetAt: row.windowStart + RATE_LIMIT.WINDOW_MS, limit: max };
}

export const PROVIDER_BUDGETS: ProviderBudget[] = ["apify", "jina", "gemini", "pollinations"];

export function providerDailyLimit(provider: ProviderBudget) {
  const configured = Number(process.env[`PROVIDER_DAILY_LIMIT_${provider.toUpperCase()}`] ?? 1000);
  return Number.isFinite(configured) && configured > 0 ? configured : 1000;
}

export async function consumeProviderBudget(ctx: MutationCtx, provider: ProviderBudget) {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const limit = providerDailyLimit(provider);
  const row = await ctx.db.query("providerDailyUsage")
    .withIndex("by_provider_day", (q) => q.eq("provider", provider).eq("day", day))
    .first();
  if ((row?.count ?? 0) >= limit) return false;
  if (row) await ctx.db.patch(row._id, { count: row.count + 1, updatedAt: now });
  else await ctx.db.insert("providerDailyUsage", { provider, day, count: 1, updatedAt: now });
  return true;
}

export const checkAndConsumeRateLimit = internalMutation({
  args: {
    userId: v.id("users"),
    bucket: v.union(
      v.literal("website"),
      v.literal("instagram"),
      v.literal("facebook"),
      v.literal("tiktok"),
      v.literal("photo"),
      v.literal("upload"),
      v.literal("ai_image"),
    ),
  },
  returns: v.object({
    allowed: v.boolean(),
    remaining: v.number(),
    resetAt: v.number(),
    limit: v.number(),
  }),
  handler: async (ctx, args) => {
    const linked = await ctx.db.query("users")
      .withIndex("by_authUserId", (q) => q.eq("authUserId", args.userId.toString()))
      .first();
    return consumeRateLimit(ctx, linked?._id ?? args.userId, args.bucket);
  },
});

export const checkAndConsumeProviderBudget = internalMutation({
  args: { provider: v.union(v.literal("apify"), v.literal("jina"), v.literal("gemini"), v.literal("pollinations")) },
  handler: (ctx, args) => consumeProviderBudget(ctx, args.provider),
});
