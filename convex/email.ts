import { v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { internalQuery, type ActionCtx, type MutationCtx } from "./_generated/server";
import { enqueueIntegration } from "./integrations";
import { greetingName, limitReachedEmail, welcomeEmail, type LimitFeature } from "./lib/emailTemplates";
import { sendResendEmail } from "./lib/resend";

/**
 * Nutzer-Mails laufen über die Integrations-Queue (Wiederholung, Status im Admin).
 * Einmal-Schutz: Der dedupeKey enthält Nutzer und Anlass; existiert der Job schon, wird
 * nichts neu eingereiht. Derselbe Schlüssel geht als Idempotency-Key an Resend, damit
 * auch eine Wiederholung nach verlorener Antwort keine zweite Mail erzeugt.
 * Der Job speichert nur die userId; Adresse und Name werden erst beim Versand gelesen,
 * so landet keine Mailadresse dauerhaft in integrationJobs und gelöschte Konten bekommen nichts.
 */
type EmailPayload =
  | { userId: Id<"users">; template: "welcome" }
  | { userId: Id<"users">; template: "limit_reached"; feature: LimitFeature; limit: number };

async function queueUserEmail(ctx: MutationCtx, dedupeKey: string, payload: EmailPayload) {
  await enqueueIntegration(ctx, "resend", payload.template, dedupeKey, payload);
  await ctx.scheduler.runAfter(0, internal.integrations.processJobs);
}

export async function queueWelcomeEmail(ctx: MutationCtx, userId: Id<"users">) {
  await queueUserEmail(ctx, `welcome:${userId}`, { userId, template: "welcome" });
}

/** Einmal pro Nutzer, Funktion und Limit-Stand (ein späterer Bonus bekommt eine eigene Mail). */
export async function queueLimitReachedEmail(ctx: MutationCtx, user: Doc<"users">, feature: LimitFeature, limit: number) {
  if (!user.email) return;
  await queueUserEmail(ctx, `limit_reached:${user._id}:${feature}:${limit}`, {
    userId: user._id, template: "limit_reached", feature, limit,
  });
}

export const recipient = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (!user?.email) return null;
    return { email: user.email, name: greetingName(user.name, user.email) };
  },
});

/** Wird von integrations.processJobs für Provider "resend" aufgerufen. */
export async function deliverUserEmail(ctx: ActionCtx, dedupeKey: string, payload: EmailPayload) {
  const to = await ctx.runQuery(internal.email.recipient, { userId: payload.userId });
  if (!to) return; // Konto gelöscht oder ohne Adresse: nichts zu tun.
  const content = payload.template === "welcome"
    ? welcomeEmail(to.name)
    : limitReachedEmail(to.name, payload.feature, payload.limit);
  await sendResendEmail({ to: [to.email], idempotencyKey: dedupeKey, ...content });
}
