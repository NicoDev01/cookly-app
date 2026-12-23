import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalQuery, type QueryCtx } from "./_generated/server";
import { entitlementIsValid } from "./billingModel";
import type { Doc } from "./_generated/dataModel";
import {
  AUTH_PROBLEM_EVENTS, type DigestData, berlinTime, countShareExtension, groupAuthEvents, groupImportErrors,
  isDigestHour, isWeeklyDigestDay, renderDigest, summarizeImportPaths, summarizeNewUsers,
} from "./digestModel";
import { isInternalUser, parseInternalEmails } from "./lib/internalUsers";
import { PROVIDER_BUDGETS, providerDailyLimit } from "./rateLimiter";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_FROM = "Cookly Digest <hallo@cookly-app.com>";

/** Wochenblock: neue externe Nutzer und die letzte Stufe, die sie erreicht haben. */
async function collectNewUsers(ctx: QueryCtx, users: Doc<"users">[], windowEnd: number): Promise<NonNullable<DigestData["weekly"]>> {
  const since = windowEnd - 30 * DAY_MS;
  const internalEmails = parseInternalEmails(process.env.COOKLY_INTERNAL_EMAILS);
  // Events belegen die Nutzung auch dann, wenn Plan oder Liste inzwischen wieder leer sind.
  const planningEvents = await Promise.all(["weekly_meal_added", "shopping_item_checked"].map((name) =>
    ctx.db.query("analyticsEvents")
      .withIndex("by_name_occurredAt", (q) => q.eq("name", name).gte("occurredAt", since).lt("occurredAt", windowEnd))
      .take(5_000)));
  const plannedIds = new Set(planningEvents.flat().map((event) => event.userId));

  const people = await Promise.all(users
    .filter((user) => !isInternalUser(user, internalEmails))
    .map(async (user) => {
      const createdAt = user.createdAt ?? user._creationTime;
      const planned = plannedIds.has(user._id) || (createdAt >= since
        && (await ctx.db.query("shoppingItems").withIndex("by_user", (q) => q.eq("userId", user._id)).first()) !== null);
      return {
        email: user.email ?? "",
        createdAt,
        onboarded: user.onboardingCompleted === true,
        hasRecipe: user.firstRecipeAt !== undefined,
        planned,
      };
    }));
  return {
    internalFiltered: internalEmails.length > 0,
    last7d: summarizeNewUsers(people, windowEnd - 7 * DAY_MS, windowEnd),
    last30d: summarizeNewUsers(people, since, windowEnd),
  };
}

// Einmal täglich: begrenzte, indexierte Reads über die letzten 24 Stunden.
export const collect = internalQuery({
  args: { windowEnd: v.number() },
  handler: async (ctx, { windowEnd }): Promise<DigestData> => {
    const windowStart = windowEnd - DAY_MS;
    const inWindow = (timestamp?: number) => timestamp !== undefined && timestamp >= windowStart && timestamp < windowEnd;

    const users = await ctx.db.query("users").take(10_000);

    const entitlements = await ctx.db.query("billingEntitlements").take(10_000);
    const activeByProvider: Record<string, number> = {};
    for (const row of entitlements) {
      if (row.environment !== "production" || !entitlementIsValid(row.status, row.periodEnd, windowEnd)) continue;
      activeByProvider[row.provider] = (activeByProvider[row.provider] ?? 0) + 1;
    }

    const [revenueCatEvents, stripeEvents] = await Promise.all([
      ctx.db.query("revenueCatWebhookEvents").withIndex("by_processedAt", (q) => q.gte("processedAt", windowStart)).take(5_000),
      ctx.db.query("stripeWebhookEvents").withIndex("by_processedAt", (q) => q.gte("processedAt", windowStart)).take(5_000),
    ]);
    const countTypes = (types: string[]) =>
      revenueCatEvents.filter((event) => types.includes(event.eventType)).length +
      stripeEvents.filter((event) => types.includes(event.eventType)).length;

    const eventsInWindow = async (name: string) =>
      ctx.db.query("analyticsEvents")
        .withIndex("by_name_occurredAt", (q) => q.eq("name", name).gte("occurredAt", windowStart).lt("occurredAt", windowEnd))
        .take(5_000);
    const [started, succeeded, failed] = await Promise.all(
      ["import_started", "import_succeeded", "import_failed"].map(eventsInWindow),
    );
    const authEvents = (await Promise.all(AUTH_PROBLEM_EVENTS.map(eventsInWindow))).flat();

    // Provider-Budgets zählen pro UTC-Tag; der letzte vollständige Tag ist aussagekräftig.
    const usageDay = new Date(windowEnd - DAY_MS).toISOString().slice(0, 10);
    const providerUsage = await Promise.all(PROVIDER_BUDGETS.map(async (provider) => {
      const row = await ctx.db.query("providerDailyUsage")
        .withIndex("by_provider_day", (q) => q.eq("provider", provider).eq("day", usageDay))
        .first();
      return { provider, day: usageDay, used: row?.count ?? 0, limit: providerDailyLimit(provider) };
    }));

    const failedJobs = await ctx.db.query("integrationJobs")
      .withIndex("by_status_nextAttemptAt", (q) => q.eq("status", "failed").gte("nextAttemptAt", windowStart))
      .take(1_000);
    const failuresByProvider = new Map<string, { count: number; lastError: string; updatedAt: number }>();
    for (const job of failedJobs) {
      if (!inWindow(job.updatedAt)) continue;
      const current = failuresByProvider.get(job.provider);
      const lastError = job.lastError ?? "unbekannt";
      if (!current) failuresByProvider.set(job.provider, { count: 1, lastError, updatedAt: job.updatedAt });
      else failuresByProvider.set(job.provider, {
        count: current.count + 1,
        ...(job.updatedAt > current.updatedAt ? { lastError, updatedAt: job.updatedAt } : { lastError: current.lastError, updatedAt: current.updatedAt }),
      });
    }

    const failedDeletions = await ctx.db.query("accountDeletionRequests")
      .withIndex("by_status_updatedAt", (q) => q.eq("status", "failed").gte("updatedAt", windowStart))
      .take(100);
    const deletionErrors = new Map<string, number>();
    for (const { lastErrorCode } of failedDeletions) {
      const code = lastErrorCode ?? "UNKNOWN";
      deletionErrors.set(code, (deletionErrors.get(code) ?? 0) + 1);
    }

    return {
      windowStart,
      windowEnd,
      users: {
        total: users.length,
        new: users.filter((user) => inWindow(user._creationTime)).length,
        active: users.filter((user) => inWindow(user.lastActiveAt)).length,
      },
      subscriptions: {
        activeByProvider,
        purchases: countTypes(["INITIAL_PURCHASE", "checkout.session.completed"]),
        cancellations: countTypes(["CANCELLATION"]),
        expirations: countTypes(["EXPIRATION", "customer.subscription.deleted"]),
      },
      imports: {
        started: started.length,
        succeeded: succeeded.length,
        failed: failed.length,
        errors: groupImportErrors(failed),
      },
      authEvents: groupAuthEvents(authEvents),
      shareExtension: {
        started: countShareExtension(started),
        succeeded: countShareExtension(succeeded),
        failed: countShareExtension(failed),
      },
      importPaths: summarizeImportPaths(succeeded),
      providerUsage,
      integrationFailures: [...failuresByProvider.entries()].map(([provider, { count, lastError }]) => ({
        provider,
        count,
        lastError: lastError.slice(0, 200),
      })),
      failedAccountDeletions: [...deletionErrors].map(([code, count]) => ({ code, count })),
      ...(isWeeklyDigestDay(windowEnd) && { weekly: await collectNewUsers(ctx, users, windowEnd) }),
    };
  },
});

/** Betriebs-Mail über Resend an DIGEST_RECIPIENT (Digest und Alarme). */
export async function sendOpsMail(mail: { subject: string; html: string; idempotencyKey: string }): Promise<"sent" | "not_configured"> {
  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.DIGEST_RECIPIENT;
  if (!apiKey || !recipient) {
    console.warn("[ops-mail] RESEND_API_KEY oder DIGEST_RECIPIENT fehlt – Mail nicht versendet");
    return "not_configured";
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      // Schützt vor Doppelversand bei Cron-Wiederholung.
      "idempotency-key": mail.idempotencyKey,
    },
    body: JSON.stringify({
      from: process.env.DIGEST_FROM || DEFAULT_FROM,
      to: recipient.split(",").map((address) => address.trim()).filter(Boolean),
      subject: mail.subject,
      html: mail.html,
    }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return "sent";
}

// Läuft per Cron um 06:00 und 07:00 UTC; nur der Lauf um 08:00 deutscher Zeit versendet.
export const sendDaily = internalAction({
  args: { force: v.optional(v.boolean()) },
  handler: async (ctx, { force }): Promise<"sent" | "skipped" | "not_configured"> => {
    const now = Date.now();
    if (!force && !isDigestHour(now)) return "skipped";

    if (!process.env.RESEND_API_KEY || !process.env.DIGEST_RECIPIENT) {
      console.warn("[digest] RESEND_API_KEY oder DIGEST_RECIPIENT fehlt – Digest nicht versendet");
      return "not_configured";
    }

    const data: DigestData = await ctx.runQuery(internal.digest.collect, { windowEnd: now });
    const { subject, html } = renderDigest(data);
    return await sendOpsMail({
      subject,
      html,
      // Manuelle Läufe sind immer neu.
      idempotencyKey: force ? `cookly-digest/manual/${now}` : `cookly-digest/${berlinTime(now).date}`,
    });
  },
});

export const sendNow = internalAction({
  args: {},
  handler: async (ctx): Promise<"sent" | "skipped" | "not_configured"> =>
    await ctx.runAction(internal.digest.sendDaily, { force: true }),
});
