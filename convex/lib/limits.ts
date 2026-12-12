import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { hasProAccess } from "../billing";
import { queueLimitReachedEmail } from "../email";
import { bonusKey, quotaFor, type LimitFeature } from "../limitsModel";

export function getRollout(ctx: QueryCtx) {
  return ctx.db.query("importRollout").unique();
}

/** Prüfung und Reservierung laufen in derselben Mutation, auch im iOS-Teilen-Menü. */
export async function availability(ctx: QueryCtx, user: Doc<"users">, feature: LimitFeature) {
  const quota = quotaFor(user, await getRollout(ctx), feature);
  const pending = quota.remaining ? await Promise.all((["reserved", "running"] as const).map(status => {
    const operations = ctx.db.query("importOperations");
    const q = quota.shared
      ? operations.withIndex("by_user_charge_status", i => i.eq("userId", user._id).eq("startedAsPro", undefined).eq("status", status))
      : operations.withIndex("by_user_feature_status", i => i.eq("userId", user._id).eq("feature", feature).eq("status", status));
    return q.take(quota.remaining);
  })) : [];
  const active = pending.reduce((total, rows) => total + rows.length, 0);
  const current = quota.used + active;
  return {
    feature, current, limit: quota.limit, remaining: Math.max(0, quota.limit - current),
    canProceed: current < quota.limit, shared: quota.shared,
  };
}

export async function checkImport(ctx: MutationCtx, user: Doc<"users">, feature: LimitFeature) {
  if (await hasProAccess(ctx, user._id)) return { startedAsPro: true };
  const state = await availability(ctx, user, feature);
  if (!state.canProceed) throw new Error(JSON.stringify({ type: "LIMIT_REACHED", ...state }));
  return { startedAsPro: false };
}

/** Nur beim erfolgreichen Speichern abbuchen. Pro bleibt auch während eines Tarifwechsels geschützt. */
export async function recordImport(ctx: MutationCtx, user: Doc<"users">, feature: LimitFeature) {
  if (await hasProAccess(ctx, user._id)) return;
  const quota = quotaFor(user, await getRollout(ctx), feature);
  const key = bonusKey(feature);
  await ctx.db.patch(user._id, {
    usageStats: { ...user.usageStats, [key]: (user.usageStats?.[key] ?? 0) + 1 },
    updatedAt: Date.now(),
  });
  if (quota.used + 1 === quota.limit) {
    await queueLimitReachedEmail(ctx, user, quota.shared ? "shared" : feature, quota.limit);
  }
}
