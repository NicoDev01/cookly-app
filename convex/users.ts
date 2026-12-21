import { query, mutation, internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { availability, getRollout, recordImport } from "./lib/limits";
import { FREE_LIMITS, quotaFor, type LimitFeature } from "./limitsModel";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { hasProAccess, setProviderStatus, upsertEntitlement } from "./billing";
import { internal } from "./_generated/api";
import { queueFeedbackEmail, queueWelcomeEmail } from "./email";
import { cleanFeedback, cleanUserName } from "./lib/userInput";
import { consumeRateLimit } from "./rateLimiter";

// ============================================================
// HELPER
// ============================================================

/**
 * Gibt den aktuell eingeloggten User aus der custom users-Tabelle zurück.
 * Nutzt Convex Auth statt  identity.
 */
async function getCurrentUserFromCtx(ctx: QueryCtx | MutationCtx) {
  const authUserId = await getAuthUserId(ctx);
  if (!authUserId) return null;

  const linkedUser = await ctx.db
    .query("users")
    .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId.toString()))
    .first();
  if (linkedUser) return linkedUser;

  return await ctx.db.get(authUserId as Id<"users">);
}

async function getUserByAuthUserId(ctx: QueryCtx | MutationCtx, authUserId: string) {
  const linkedUser = await ctx.db
    .query("users")
    .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId))
    .first();
  if (linkedUser) return linkedUser;

  return await ctx.db.get(authUserId as Id<"users">);
}

/** Genau einmal nach dem Store-Rollout ausführen. Wiederholen verschiebt den Stichtag nicht. */
export const activateSharedImports = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const existing = await getRollout(ctx);
    if (existing) return existing._creationTime;
    const id = await ctx.db.insert("importRollout", { newAccountLimit: FREE_LIMITS.RECIPE_IMPORTS });
    return (await ctx.db.get(id))!._creationTime;
  },
});

// Öffentliche Angebotsinformation vor der Registrierung, ohne Kontodaten.
export const signupImportLimit = query({
  args: {},
  returns: v.union(v.null(), v.number()),
  handler: async ctx => (await getRollout(ctx))?.newAccountLimit ?? null,
});

const stripeEnvironment = () => process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_") ? "production" as const : "sandbox" as const;

// ============================================================
// PUBLIC QUERIES
// ============================================================

/**
 * Get current authenticated user
 */
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) return null;

    const linkedUser = await ctx.db
      .query("users")
      .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId.toString()))
      .first();
    if (linkedUser) {
      const rollout = await getRollout(ctx);
      return { ...linkedUser, importQuota: rollout ? quotaFor(linkedUser, rollout) : null };
    }

    // Trigger createOrSyncUser in the client bootstrap flow.
    return null;
  },
});

const KNOWN_AUTH_PROVIDERS = new Set(["apple", "google", "password"] as const);
type KnownAuthProvider = "apple" | "google" | "password";

/**
 * Login-Anbieter des aktuellen Kontos (einmaliger Backfill fürs Gerät, damit auch
 * bestehende Nutzer beim Re-Login sehen, womit sie angemeldet waren).
 */
export const getMyAuthProviders = query({
  args: {},
  returns: v.array(v.union(v.literal("apple"), v.literal("google"), v.literal("password"))),
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) return [];

    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", authUserId))
      .collect();

    const providers: KnownAuthProvider[] = [];
    for (const account of accounts) {
      if (KNOWN_AUTH_PROVIDERS.has(account.provider as KnownAuthProvider)) {
        const provider = account.provider as KnownAuthProvider;
        if (!providers.includes(provider)) providers.push(provider);
      }
    }
    return providers;
  },
});

/**
 * Prüft ob User ein manuelles Rezept erstellen kann
 */
export const canCreateManualRecipe = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) return { canProceed: false, error: "NOT_AUTHENTICATED" };
    return {
      canProceed: true,
      isPro: await hasProAccess(ctx, user._id),
      subscription: user.subscription ?? "free",
      current: user.usageStats?.manualRecipes ?? 0,
      limit: null,
      remaining: null,
      feature: "manual_recipes" as const,
    };
  },
});

async function canImport(ctx: QueryCtx, feature: LimitFeature) {
  const user = await getCurrentUserFromCtx(ctx);
  if (!user) return { canProceed: false, error: "NOT_AUTHENTICATED" } as const;
  if (await hasProAccess(ctx, user._id)) {
    const subscription = user.subscription === "pro_yearly" ? "pro_yearly" : "pro_monthly";
    return { canProceed: true, isPro: true, subscription } as const;
  }
  return { ...await availability(ctx, user, feature), isPro: false, subscription: "free" as const };
}

// Alte Clients verwenden beide Endpunkte und die bisherigen feature-Namen.
export const canImportFromLink = query({ args: {}, handler: ctx => canImport(ctx, "link_imports") });
export const canScanPhoto = query({ args: {}, handler: ctx => canImport(ctx, "photo_scans") });

/**
 * Get usage stats (für ProfilePage)
 */
export const getUsageStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) return null;

    const rollout = await getRollout(ctx);
    const imports = quotaFor(user, rollout);
    const scans = quotaFor(user, rollout, "photo_scans");
    return {
      usage: user.usageStats,
      isPro: await hasProAccess(ctx, user._id),
      importQuota: rollout ? imports : null,
      limits: { recipes: null, imports: imports.limit, scans: scans.limit },
      bonus: { imports: imports.bonus, scans: scans.bonus },
    };
  },
});

// ============================================================
// PUBLIC MUTATIONS
// ============================================================

/**
 * Erstellt den User-Datensatz nach erfolgreichem Login/Signup.
 * Wird aus ProtectedLayout aufgerufen wenn currentUser null ist.
 * Ersetzt syncUserIfNotExists + createOrUpdateUserFromWebhook.
 */
export const createOrSyncUser = mutation({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) throw new Error("Not authenticated");

    // Existiert bereits → nichts tun
    const existing = await ctx.db
      .query("users")
      .withIndex("by_authUserId", (q) => q.eq("authUserId", authUserId.toString()))
      .first();

    if (existing) {
      if (!existing.billingUserId) {
        await ctx.db.patch(existing._id, { billingUserId: crypto.randomUUID(), updatedAt: Date.now() });
      }
      await ctx.db.patch(existing._id, { lastActiveAt: Date.now(), updatedAt: Date.now() });
      return existing._id;
    }

    const authUserDoc = await ctx.db.get(authUserId as Id<"users">);
    if (authUserDoc) {
      const now = Date.now();
      const billingUserId = authUserDoc.billingUserId ?? crypto.randomUUID();
      const identity = await ctx.auth.getUserIdentity();
      const email = identity?.email ?? undefined;
      const name = identity?.name ?? email?.split("@")[0] ?? "User";
      const avatar = identity?.pictureUrl ?? undefined;

      await ctx.db.patch(authUserDoc._id, {
        authUserId: authUserId.toString(),
        billingUserId,
        email: authUserDoc.email ?? email,
        name: authUserDoc.name ?? name,
        avatar: authUserDoc.avatar ?? avatar,
        subscription: authUserDoc.subscription ?? "free",
        subscriptionStatus: authUserDoc.subscriptionStatus ?? "active",
        onboardingCompleted: authUserDoc.onboardingCompleted ?? false,
        notificationsEnabled: authUserDoc.notificationsEnabled ?? false,
        usageStats: authUserDoc.usageStats ?? {
          manualRecipes: 0,
          linkImports: 0,
          photoScans: 0,
          subscriptionStartDate: undefined,
          subscriptionEndDate: undefined,
          resetOnDowngrade: false,
        },
        createdAt: authUserDoc.createdAt ?? now,
        firstSeenAt: authUserDoc.firstSeenAt ?? now,
        lastActiveAt: now,
        lifecycleStage: authUserDoc.lifecycleStage ?? "registered",
        updatedAt: now,
      });

      // Einmal pro Konto (dedupeKey welcome:<userId>); bestehende Konten laufen nie durch diesen Zweig.
      if (authUserDoc.email ?? email) await queueWelcomeEmail(ctx, authUserDoc._id);

      return authUserDoc._id;
    }

    // Convex Auth legt den users-Eintrag beim Login selbst an. Fehlt er, wurde das Konto
    // gelöscht und der Client hält noch ein gültiges JWT – nicht neu anlegen (sonst
    // entsteht nach der Kontolöschung ein Geister-Nutzer samt Willkommensmail).
    throw new Error("NOT_AUTHENTICATED");
  },
});

export const ensureBillingUserId = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("NOT_AUTHENTICATED");
    if (user.billingUserId) return user.billingUserId;
    const billingUserId = crypto.randomUUID();
    await ctx.db.patch(user._id, { billingUserId, updatedAt: Date.now() });
    return billingUserId;
  },
});

/**
 * Update onboarding data
 */
export const updateOnboarding = mutation({
  args: {
    name: v.optional(v.string()),
    onboardingGoal: v.optional(v.string()),
    onboardingGoals: v.optional(v.array(v.string())),
    recipeSources: v.optional(v.array(v.string())),
    referralSource: v.optional(v.string()),
    cookingFrequency: v.optional(v.string()),
    preferredCuisines: v.optional(v.array(v.string())),
    notificationsEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("Not authenticated");
    const tooLong = (list?: string[]) => !!list && (list.length > 12 || list.some((item) => item.length > 40));
    if (tooLong(args.onboardingGoals) || tooLong(args.recipeSources) || (args.referralSource?.length ?? 0) > 40) throw new Error("INVALID_ONBOARDING_DATA");
    // Als customName gespeichert, damit ein späterer Google-Login den Namen nicht überschreibt (auth.ts).
    const name = args.name === undefined ? null : cleanUserName(args.name);

    await ctx.db.patch(user._id, {
      ...(name ? { name, customName: name } : {}),
      onboardingGoal: args.onboardingGoal ?? user.onboardingGoal,
      onboardingGoals: args.onboardingGoals ?? user.onboardingGoals,
      recipeSources: args.recipeSources ?? user.recipeSources,
      referralSource: args.referralSource ?? user.referralSource,
      cookingFrequency: args.cookingFrequency ?? user.cookingFrequency,
      preferredCuisines: args.preferredCuisines ?? user.preferredCuisines,
      notificationsEnabled: args.notificationsEnabled ?? user.notificationsEnabled,
      updatedAt: Date.now(),
    });
  },
});

export const updateName = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("NOT_AUTHENTICATED");
    const name = cleanUserName(args.name);
    if (!name) throw new Error("INVALID_NAME");
    await ctx.db.patch(user._id, { name, customName: name, updatedAt: Date.now() });
  },
});

/** „Feedback und Hilfe“ im Profil: geht als Mail an uns, Antworten gehen an die angegebene Adresse. */
export const sendFeedback = mutation({
  args: {
    /** Pro Nachricht einmal erzeugt, damit ein zweiter Versuch keine zweite Mail auslöst. */
    requestId: v.string(),
    message: v.string(),
    email: v.string(),
    /** App-Version und Plattform für Rückfragen. */
    client: v.string(),
  },
  handler: async (ctx, { requestId, ...input }) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("NOT_AUTHENTICATED");
    const feedback = cleanFeedback(input);
    if (!feedback || requestId.length > 64) throw new Error("INVALID_FEEDBACK");
    if (!(await consumeRateLimit(ctx, user._id, "feedback")).allowed) throw new Error("RATE_LIMIT_EXCEEDED");
    await queueFeedbackEmail(ctx, user._id, requestId, feedback);
  },
});

export const updateNotificationPreference = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, { enabled }) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("NOT_AUTHENTICATED");
    await ctx.db.patch(user._id, { notificationsEnabled: enabled, updatedAt: Date.now() });
  },
});

/**
 * Compatibility endpoint for installed clients released before accountDeletion.requestDeletion.
 * The deletion continues server-side after the legacy client signs out.
 */
export const deleteCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId) throw new Error("NOT_AUTHENTICATED");
    await ctx.scheduler.runAfter(0, internal.accountDeletion.requestDeletionForAuth, {
      authUserId: authUserId.toString(),
      requestId: crypto.randomUUID(),
    });
    return { status: "scheduled" as const };
  },
});

/**
 * Complete onboarding
 */
export const completeOnboarding = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(user._id, {
      onboardingCompleted: true,
      lifecycleStage: "activated",
      updatedAt: Date.now(),
    });
  },
});

export const touchActivity = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) return;
    const now = Date.now();
    if ((user.lastActiveAt ?? 0) > now - 15 * 60_000) return;
    const reactivated = user.lifecycleStage === "dormant";
    await ctx.db.patch(user._id, {
      lastActiveAt: now,
      lifecycleStage: reactivated ? "engaged" : user.lifecycleStage,
      updatedAt: now,
    });
  },
});

const attributionTouch = v.object({
  source: v.optional(v.string()),
  medium: v.optional(v.string()),
  campaign: v.optional(v.string()),
  adSet: v.optional(v.string()),
  creative: v.optional(v.string()),
  keyword: v.optional(v.string()),
  clickId: v.optional(v.string()),
  referrer: v.optional(v.string()),
  landingPage: v.optional(v.string()),
  capturedAt: v.number(),
});

const attributionFields = [
  "source",
  "medium",
  "campaign",
  "adSet",
  "creative",
  "keyword",
  "clickId",
  "referrer",
  "landingPage",
  "capturedAt",
] as const;

const sameAttributionTouch = (current: unknown, next: unknown) => {
  if (!current || typeof current !== "object" || !next || typeof next !== "object") {
    return false;
  }
  const left = current as Record<string, unknown>;
  const right = next as Record<string, unknown>;
  return attributionFields.every((field) => left[field] === right[field]);
};

export const recordAttribution = mutation({
  args: { touch: attributionTouch },
  handler: async (ctx, args) => {
    const user = await getCurrentUserFromCtx(ctx);
    if (!user) return;

    const acquisitionSource = user.acquisitionSource ?? args.touch.source;
    const acquisitionMedium = user.acquisitionMedium ?? args.touch.medium;
    const acquisitionCampaign = user.acquisitionCampaign ?? args.touch.campaign;
    const acquisitionFirstTouch = user.acquisitionFirstTouch ?? args.touch;

    if (
      user.acquisitionSource === acquisitionSource &&
      user.acquisitionMedium === acquisitionMedium &&
      user.acquisitionCampaign === acquisitionCampaign &&
      sameAttributionTouch(user.acquisitionFirstTouch, acquisitionFirstTouch) &&
      sameAttributionTouch(user.acquisitionLastTouch, args.touch)
    ) {
      return;
    }

    await ctx.db.patch(user._id, {
      acquisitionSource,
      acquisitionMedium,
      acquisitionCampaign,
      acquisitionFirstTouch,
      acquisitionLastTouch: args.touch,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Update subscription (called from authenticated user context)
 */
export const updateSubscription = mutation({
  args: {
    subscription: v.union(
      v.literal("free"),
      v.literal("pro_monthly"),
      v.literal("pro_yearly")
    ),
    subscriptionStatus: v.union(
      v.literal("active"),
      v.literal("canceled"),
      v.literal("past_due")
    ),
    subscriptionEndDate: v.optional(v.number()),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
  },
  handler: async () => {
    throw new Error("Subscription updates are managed by Stripe webhooks only.");
  },
});

// ============================================================
// INTERNAL MUTATIONS
// ============================================================

/**
 * Erhöht den entsprechenden Usage Counter nach erfolgreichem Insert.
 * Kompatibilität für frühere interne Aufrufer. Neue Importe buchen direkt in der Speichertransaktion.
 */
export const incrementUsageCounter = internalMutation({
  args: {
    userId: v.id("users"),
    feature: v.union(
      v.literal("manual_recipes"),
      v.literal("link_imports"),
      v.literal("photo_scans")
    ),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    if (args.feature !== "manual_recipes") await recordImport(ctx, user, args.feature);
  },
});

export const getPhotoScanLimitStatusByAuthUserId = internalQuery({
  args: { authUserId: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByAuthUserId(ctx, args.authUserId);
    if (!user) throw new Error("NOT_AUTHENTICATED");

    const subscription = await hasProAccess(ctx, user._id) ? (user.subscription === "pro_yearly" ? "pro_yearly" : "pro_monthly") : "free";
    const state = await availability(ctx, user, "photo_scans");
    return subscription === "free"
      ? { ...state, isPro: false, subscription }
      : { ...state, isPro: true, subscription, canProceed: true, remaining: Number.MAX_SAFE_INTEGER };
  },
});

/**
 * Lebenslange Free-Counter bleiben beim Downgrade erhalten.
 */
export const resetUsageCounters = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;
    if (await hasProAccess(ctx, user._id)) return;

    await ctx.db.patch(user._id, {
      usageStats: {
        ...user.usageStats,
        subscriptionEndDate: undefined,
        resetOnDowngrade: false,
      },
      updatedAt: Date.now(),
    });
    console.log(`[Reset] Downgrade marker cleared for user ${args.userId}`);
  },
});

/**
 * Markiert User für Downgrade (bei Kündigung)
 */
export const markForDowngrade = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    await ctx.db.patch(user._id, {
      usageStats: { ...user.usageStats, resetOnDowngrade: true },
      updatedAt: Date.now(),
    });
    console.log(`[Downgrade] User ${args.userId} marked for counter reset`);
  },
});

/**
 * Markiert User für Downgrade via Stripe Customer ID
 */
export const markForDowngradeByStripeCustomer = internalMutation({
  args: {
    stripeCustomerId: v.string(),
    subscriptionEndDate: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", args.stripeCustomerId))
      .first();

    if (!user) {
      console.error(`User with stripeCustomerId ${args.stripeCustomerId} not found`);
      return;
    }

    await ctx.db.patch(user._id, {
      usageStats: {
        ...user.usageStats,
        subscriptionEndDate: args.subscriptionEndDate,
        resetOnDowngrade: true,
      },
      updatedAt: Date.now(),
    });
    for (const entitlement of await ctx.db.query("billingEntitlements").withIndex("by_user_provider", (q) => q.eq("userId", user._id).eq("provider", "stripe")).collect()) {
      await ctx.db.patch(entitlement._id, { willRenew: false, updatedAt: Date.now() });
    }
    console.log(`[Downgrade] Customer ${args.stripeCustomerId} marked for reset at ${new Date(args.subscriptionEndDate).toISOString()}`);
  },
});

/**
 * Entfernt den Downgrade-Marker (z. B. wenn Kündigung rückgängig gemacht wurde)
 */
export const clearDowngradeMarkByStripeCustomer = internalMutation({
  args: {
    stripeCustomerId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", args.stripeCustomerId))
      .first();

    if (!user) {
      console.error(`User with stripeCustomerId ${args.stripeCustomerId} not found`);
      return;
    }

    await ctx.db.patch(user._id, {
      usageStats: {
        ...user.usageStats,
        resetOnDowngrade: false,
      },
      updatedAt: Date.now(),
    });
    for (const entitlement of await ctx.db.query("billingEntitlements").withIndex("by_user_provider", (q) => q.eq("userId", user._id).eq("provider", "stripe")).collect()) {
      await ctx.db.patch(entitlement._id, { willRenew: true, updatedAt: Date.now() });
    }
  },
});

/**
 * Setzt Subscription-Felder auf Free zurück (harte Downgrade-Aktion)
 */
export const downgradeToFreeByStripeCustomer = internalMutation({
  args: {
    stripeCustomerId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", args.stripeCustomerId))
      .first();

    if (!user) {
      console.error(`User with stripeCustomerId ${args.stripeCustomerId} not found`);
      return;
    }

    await ctx.db.patch(user._id, {
      subscription: "free",
      subscriptionStatus: "canceled",
      usageStats: {
        ...user.usageStats,
        subscriptionStartDate: undefined,
        subscriptionEndDate: undefined,
      },
      stripeSubscriptionId: undefined,
      updatedAt: Date.now(),
    });
    await setProviderStatus(ctx, user._id, "stripe", "expired");
  },
});

/**
 * Update Subscription via Convex User ID (für Stripe Webhooks)
 * Ersetzt 
 */
export const updateSubscriptionByConvexUserId = internalMutation({
  args: {
    convexUserId: v.string(),
    subscription: v.union(
      v.literal("free"),
      v.literal("pro_monthly"),
      v.literal("pro_yearly")
    ),
    subscriptionStatus: v.union(
      v.literal("active"),
      v.literal("canceled"),
      v.literal("past_due")
    ),
    subscriptionStartDate: v.optional(v.number()),
    subscriptionEndDate: v.optional(v.number()),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.convexUserId as Id<"users">);
    if (!user) throw new Error(`User ${args.convexUserId} not found`);

    const nextUsageStats = {
      ...user.usageStats,
      ...(args.subscriptionStartDate !== undefined
        ? { subscriptionStartDate: args.subscriptionStartDate }
        : {}),
      ...(args.subscriptionEndDate !== undefined
        ? { subscriptionEndDate: args.subscriptionEndDate }
        : {}),
    };

    await ctx.db.patch(user._id, {
      subscription: args.subscription,
      subscriptionStatus: args.subscriptionStatus,
      usageStats: nextUsageStats,
      stripeCustomerId: args.stripeCustomerId ?? user.stripeCustomerId,
      stripeSubscriptionId: args.stripeSubscriptionId ?? user.stripeSubscriptionId,
      updatedAt: Date.now(),
    });
    if (args.subscription !== "free") {
      await upsertEntitlement(ctx, {
        userId: user._id,
        provider: "stripe",
        externalCustomerId: args.stripeCustomerId ?? user.stripeCustomerId,
        externalSubscriptionId: args.stripeSubscriptionId ?? user.stripeSubscriptionId,
        productId: args.subscription,
        plan: args.subscription,
        status: args.subscriptionStatus,
        periodEnd: args.subscriptionEndDate,
        willRenew: args.subscriptionStatus === "active",
        environment: stripeEnvironment(),
      });
    }
  },
});

/**
 * Update Subscription via Stripe Customer ID (für Stripe Webhooks)
 */
export const updateSubscriptionByStripeCustomer = internalMutation({
  args: {
    stripeCustomerId: v.string(),
    subscription: v.optional(v.union(
      v.literal("free"),
      v.literal("pro_monthly"),
      v.literal("pro_yearly")
    )),
    subscriptionStatus: v.optional(v.union(
      v.literal("active"),
      v.literal("canceled"),
      v.literal("past_due")
    )),
    subscriptionEndDate: v.optional(v.number()),
    subscriptionStartDate: v.optional(v.number()),
    stripeSubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", args.stripeCustomerId))
      .first();

    if (!user) {
      console.error(`User with stripeCustomerId ${args.stripeCustomerId} not found`);
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.subscription !== undefined) updates.subscription = args.subscription;
    if (args.subscriptionStatus !== undefined) updates.subscriptionStatus = args.subscriptionStatus;
    if (args.subscriptionEndDate !== undefined || args.subscriptionStartDate !== undefined) {
      const nextUsageStats = { ...user.usageStats };
      if (args.subscriptionEndDate !== undefined) {
        nextUsageStats.subscriptionEndDate = args.subscriptionEndDate;
      }
      if (args.subscriptionStartDate !== undefined) {
        nextUsageStats.subscriptionStartDate = args.subscriptionStartDate;
      }
      updates.usageStats = {
        ...nextUsageStats,
      };
    }
    if (args.stripeSubscriptionId !== undefined) {
      updates.stripeSubscriptionId = args.stripeSubscriptionId;
    }

    await ctx.db.patch(user._id, updates);
    const plan = args.subscription === "pro_yearly" || (args.subscription === undefined && user.subscription === "pro_yearly")
      ? "pro_yearly" as const
      : "pro_monthly" as const;
    await upsertEntitlement(ctx, {
      userId: user._id,
      provider: "stripe",
      externalCustomerId: args.stripeCustomerId,
      externalSubscriptionId: args.stripeSubscriptionId ?? user.stripeSubscriptionId,
      productId: plan,
      plan,
      status: args.subscriptionStatus ?? (user.subscriptionStatus === "canceled" ? "canceled" : user.subscriptionStatus === "past_due" ? "past_due" : "active"),
      periodEnd: args.subscriptionEndDate ?? user.subscriptionEnd ?? user.usageStats?.subscriptionEndDate,
      willRenew: !(user.usageStats?.resetOnDowngrade ?? false),
      environment: stripeEnvironment(),
    });
  },
});

/**
 * Update nur den Subscription Status (für payment_failed etc.)
 */
export const updateSubscriptionStatusByStripeCustomer = internalMutation({
  args: {
    stripeCustomerId: v.string(),
    subscriptionStatus: v.union(
      v.literal("active"),
      v.literal("canceled"),
      v.literal("past_due")
    ),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_stripeCustomer", (q) => q.eq("stripeCustomerId", args.stripeCustomerId))
      .first();

    if (!user) {
      console.error(`User with stripeCustomerId ${args.stripeCustomerId} not found`);
      return;
    }

    await ctx.db.patch(user._id, {
      subscriptionStatus: args.subscriptionStatus,
      updatedAt: Date.now(),
    });
    const plan = user.subscription === "pro_yearly" ? "pro_yearly" : "pro_monthly";
    await upsertEntitlement(ctx, {
      userId: user._id,
      provider: "stripe",
      externalCustomerId: args.stripeCustomerId,
      externalSubscriptionId: user.stripeSubscriptionId,
      productId: plan,
      plan,
      status: args.subscriptionStatus,
      periodEnd: user.subscriptionEnd ?? user.usageStats?.subscriptionEndDate,
      willRenew: args.subscriptionStatus === "active",
      environment: stripeEnvironment(),
    });
  },
});
