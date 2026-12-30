import { v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery, type ActionCtx, type MutationCtx } from "./_generated/server";
import { enqueueIntegration } from "./integrations";
import { bonusGrantedEmail, feedbackEmail, greetingName, limitReachedEmail, welcomeEmail, type LimitFeature } from "./lib/emailTemplates";
import { COOKLY_REPLY_TO, sendResendEmail } from "./lib/resend";
import { quotaFor, type GrantFeature } from "./limitsModel";

/**
 * Nutzer-Mails laufen über die Integrations-Queue (Wiederholung, Status im Admin).
 * Einmal-Schutz: Der dedupeKey enthält Nutzer und Anlass; existiert der Job schon, wird
 * nichts neu eingereiht. Derselbe Schlüssel geht als Idempotency-Key an Resend, damit
 * auch eine Wiederholung nach verlorener Antwort keine zweite Mail erzeugt.
 * Der Job speichert nur die userId; Adresse und Name werden erst beim Versand gelesen,
 * so landet keine Mailadresse dauerhaft in integrationJobs und gelöschte Konten bekommen nichts.
 * Ausnahme Feedback: Nachricht und Adresse stehen bis zum Versand im Job.
 * Nach erfolgreichem Versand leert integrations.finish den Payload jedes Jobs.
 */
type EmailPayload =
  | { userId: Id<"users">; template: "welcome" }
  | { userId: Id<"users">; template: "limit_reached"; feature: LimitFeature; limit: number }
  | { userId: Id<"users">; template: "bonus_granted"; feature: GrantFeature; amount: number }
  | { userId: Id<"users">; template: "feedback"; message: string; email: string; client: string };

async function queueUserEmail(ctx: MutationCtx, dedupeKey: string, payload: EmailPayload) {
  await enqueueIntegration(ctx, "resend", payload.template, dedupeKey, payload);
  await ctx.scheduler.runAfter(0, internal.integrations.processJobs);
}

export async function queueWelcomeEmail(ctx: MutationCtx, userId: Id<"users">) {
  await queueUserEmail(ctx, `welcome:${userId}`, { userId, template: "welcome" });
}

export async function queueFeedbackEmail(
  ctx: MutationCtx, userId: Id<"users">, requestId: string, feedback: { message: string; email: string; client: string },
) {
  await queueUserEmail(ctx, `feedback:${userId}:${requestId}`, { userId, template: "feedback", ...feedback });
}

/**
 * Höchstens einmal pro Konto und Funktion, egal wie oft das Limit später durch Gutschriften steigt.
 * Wer vor dem ersten Erreichen schon Bonus hat, bekommt sie beim erhöhten Limit.
 */
export async function queueLimitReachedEmail(ctx: MutationCtx, user: Doc<"users">, feature: LimitFeature, limit: number) {
  if (!user.email) return;
  if (feature === "shared") {
    // Persönliche Sperren und bereits verschickte Limit-Mails aus dem alten Modell respektieren.
    for (const previous of ["link_imports", "photo_scans"] as const) {
      const job = await ctx.db.query("integrationJobs")
        .withIndex("by_provider_dedupe", q => q.eq("provider", "resend").eq("dedupeKey", limitEmailKey(user._id, previous)))
        .unique();
      if (job?.status === "succeeded") return;
    }
  }
  await queueUserEmail(ctx, limitEmailKey(user._id, feature), {
    userId: user._id, template: "limit_reached", feature, limit,
  });
}

const limitEmailKey = (userId: Id<"users">, feature: LimitFeature) => `limit_reached:${userId}:${feature}`;

/**
 * Sperrt die Limit-Mail für ein Konto, z. B. nach einer persönlichen Mail. Legt den Einmal-Eintrag als
 * erledigt an, ohne zu senden; danach reiht queueLimitReachedEmail nichts mehr ein.
 *   npx convex run email:suppressLimitEmail '{"userId":"..."}' --prod
 */
export const suppressLimitEmail = internalMutation({
  args: { userId: v.id("users"), feature: v.optional(v.union(v.literal("link_imports"), v.literal("photo_scans"), v.literal("shared"))) },
  handler: async (ctx, { userId, feature }) => {
    if (!await ctx.db.get(userId)) throw new Error("Konto nicht gefunden");
    const result: Record<string, string> = {};
    const shared = await ctx.db.query("importRollout").unique();
    const features: LimitFeature[] = shared ? ["shared"] : feature ? [feature] : ["link_imports", "photo_scans"];
    for (const single of features) {
      const dedupeKey = limitEmailKey(userId, single);
      const existing = await ctx.db.query("integrationJobs")
        .withIndex("by_provider_dedupe", (q) => q.eq("provider", "resend").eq("dedupeKey", dedupeKey))
        .unique();
      if (existing) {
        result[single] = `schon vorhanden (${existing.status})`;
        continue;
      }
      const now = Date.now();
      await ctx.db.insert("integrationJobs", {
        provider: "resend",
        kind: "limit_reached",
        dedupeKey,
        payload: { userId, template: "limit_reached", feature: single, suppressed: true },
        status: "succeeded",
        attempts: 0,
        lastError: "suppressed: von Hand gesperrt",
        nextAttemptAt: now,
        createdAt: now,
        updatedAt: now,
      });
      result[single] = "gesperrt";
    }
    return result;
  },
});

/** Info über eine Gutschrift; einmal pro Aktion (batchId) und Konto. */
export async function queueBonusGrantedEmail(
  ctx: MutationCtx, user: Doc<"users">, feature: GrantFeature, amount: number, batchId: string,
) {
  if (!user.email) return;
  await queueUserEmail(ctx, `bonus_granted:${batchId}:${user._id}`, {
    userId: user._id, template: "bonus_granted", feature, amount,
  });
}

export const recipient = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (!user?.email) return null;
    const rollout = await ctx.db.query("importRollout").unique();
    return { email: user.email, name: greetingName(user.name, user.email),
      quota: rollout ? quotaFor(user, rollout) : null, isPro: (user.subscription ?? "free") !== "free" };
  },
});

/** Wird von integrations.processJobs für Provider "resend" aufgerufen. */
export async function deliverUserEmail(ctx: ActionCtx, dedupeKey: string, payload: EmailPayload) {
  if (payload.template === "feedback") {
    await sendResendEmail({ to: [COOKLY_REPLY_TO], replyTo: payload.email, idempotencyKey: dedupeKey, ...feedbackEmail(payload) });
    return;
  }
  const to = await ctx.runQuery(internal.email.recipient, { userId: payload.userId });
  if (!to) return; // Konto gelöscht oder ohne Adresse: nichts zu tun.
  // Keine veraltete Limit-Mail nach Umstellung, Upgrade oder Bonus.
  if (payload.template === "limit_reached" && (to.isPro || (to.quota && (payload.feature !== "shared" || to.quota.remaining > 0)))) return;
  const content = payload.template === "welcome"
    ? welcomeEmail(to.name, to.quota?.base)
    : payload.template === "limit_reached"
      ? limitReachedEmail(to.name, payload.feature, payload.limit)
      : bonusGrantedEmail(to.name, payload.feature, payload.amount);
  await sendResendEmail({ to: [to.email], idempotencyKey: dedupeKey, ...content });
}

/**
 * Einzelne persönliche Mail von hallo@cookly-app.com über Resend (nur per CLI/Dashboard intern aufrufbar).
 * Der idempotencyKey schützt 24 h vor doppeltem Versand.
 */
export const sendPersonalEmail = internalAction({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    text: v.string(),
    idempotencyKey: v.string(),
    from: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const result = await sendResendEmail({
      to: [args.to.trim()],
      subject: args.subject,
      html: args.html,
      text: args.text,
      from: args.from,
      replyTo: COOKLY_REPLY_TO,
      idempotencyKey: args.idempotencyKey,
    });
    return { sent: true, id: result.id ?? null, to: args.to.trim() };
  },
});
