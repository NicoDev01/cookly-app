import { AppLauncher } from "@capacitor/app-launcher";
import { Capacitor } from "@capacitor/core";
import type { PurchasesPackage } from "@revenuecat/purchases-capacitor";

import { resolveNativeBilling } from "./nativeBillingConfig";

export type PlanId = "pro_monthly" | "pro_yearly";

type WebActions = {
  checkout: (args: { planId: PlanId; successUrl: string; cancelUrl: string }) => Promise<{ checkoutUrl?: string | null }>;
  portal: (args: { returnUrl: string }) => Promise<{ portalUrl?: string | null }>;
};

const nativeBillingConfig = resolveNativeBilling(Capacitor.getPlatform(), import.meta.env);
const nativeEnabled = nativeBillingConfig.enabled;
let configuredUserId: string | undefined;
// Serialisiert configure/logIn: Paywall ruft prices() und purchase() fast gleichzeitig auf,
// ein doppeltes Purchases.configure lässt das native SDK hängen.
let setupQueue: Promise<unknown> = Promise.resolve();

async function nativePurchases(billingUserId: string) {
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  const { apiKey } = nativeBillingConfig;
  if (!apiKey) throw new Error("NATIVE_BILLING_NOT_CONFIGURED");
  const setup = setupQueue.catch(() => undefined).then(async () => {
    if (!configuredUserId) {
      await Purchases.configure({ apiKey, appUserID: billingUserId });
    } else if (configuredUserId !== billingUserId) {
      await Purchases.logIn({ appUserID: billingUserId });
    }
    configuredUserId = billingUserId;
  });
  setupQueue = setup;
  await setup;
  // Nie das Plugin selbst aus einer async-Funktion zurückgeben: Der Capacitor-Proxy beantwortet jede
  // Eigenschaft, auch `then`. Das Promise hielt ihn für ein Thenable und löste nie auf, der Kauf hing
  // endlos auf "Wird vorbereitet" ("Purchases.then()" is not implemented on ios).
  return { Purchases };
}

async function nativePackage(planId: PlanId, billingUserId: string): Promise<PurchasesPackage> {
  const { Purchases } = await nativePurchases(billingUserId);
  // Ohne Timeout bleibt die Paywall bei Store-Konfigurationsfehlern endlos auf "Wird vorbereitet".
  const offerings = await Promise.race([
    Purchases.getOfferings(),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("NATIVE_BILLING_PRODUCT_UNAVAILABLE")), 15000)),
  ]);
  const offering = offerings.current;
  const selected = planId === "pro_yearly" ? offering?.annual : offering?.monthly;
  if (!selected) throw new Error("NATIVE_BILLING_PRODUCT_UNAVAILABLE");
  return selected;
}

/** RevenueCat meldet den Abbruch als Fehler mit Code "1" (PURCHASE_CANCELLED_ERROR); über Capacitor teils nur in `data`. */
function isPurchaseCancelled(error: unknown) {
  const e = error as { code?: unknown; message?: unknown; userCancelled?: unknown; data?: { userCancelled?: unknown; code?: unknown } } | null;
  return e?.code === "1" || e?.code === 1 || e?.userCancelled === true || e?.data?.userCancelled === true || e?.data?.code === "1" ||
    (typeof e?.message === "string" && /purchase was cancell?ed/i.test(e.message));
}

export function createBillingClient(billingUserId: string | undefined, web: WebActions) {
  const native = Capacitor.isNativePlatform();
  const requireBillingUserId = () => {
    if (!nativeEnabled) throw new Error("NATIVE_BILLING_NOT_CONFIGURED");
    if (!billingUserId) throw new Error("BILLING_USER_NOT_READY");
    return billingUserId;
  };

  return {
    provider: native ? "store" as const : "stripe" as const,
    available: !native || nativeEnabled,
    canRestore: nativeEnabled,
    async prices() {
      if (!nativeEnabled || !billingUserId) return null;
      const monthly = await nativePackage("pro_monthly", billingUserId);
      const yearly = await nativePackage("pro_yearly", billingUserId);
      return {
        pro_monthly: monthly.product.priceString,
        pro_yearly: yearly.product.priceString,
        yearlyPerMonth: yearly.product.pricePerMonthString,
        yearlySavingsPercent: Math.floor((1 - yearly.product.price / (monthly.product.price * 12)) * 100),
      };
    },
    async purchase(planId: PlanId) {
      if (!native) {
        const baseUrl = window.location.origin;
        const result = await web.checkout({
          planId,
          // Direkt auf die Tab-Route: Die Weiterleitung von /profile verwirft die Query, ProfilePage wertet success aus.
          successUrl: `${baseUrl}/#/tabs/profile?success=true`,
          cancelUrl: `${baseUrl}/#/subscribe?canceled=true`,
        });
        return { redirectUrl: result.checkoutUrl ?? undefined, active: false };
      }

      const userId = requireBillingUserId();
      const { Purchases } = await nativePurchases(userId);
      try {
        const result = await Purchases.purchasePackage({ aPackage: await nativePackage(planId, userId) });
        return { active: !!result.customerInfo.entitlements.active.pro };
      } catch (error) {
        // Abbrechen im Kaufdialog ist kein Fehler: keine Meldung, kein Sentry-Eintrag.
        if (isPurchaseCancelled(error)) return { active: false };
        throw error;
      }
    },
    async manage() {
      if (!native) {
        const result = await web.portal({ returnUrl: `${window.location.origin}/#/profile` });
        return result.portalUrl ?? undefined;
      }

      const { Purchases } = await nativePurchases(requireBillingUserId());
      const { customerInfo } = await Purchases.getCustomerInfo();
      if (!customerInfo.managementURL) throw new Error("STORE_SUBSCRIPTION_NOT_FOUND");
      // Im System öffnen (App Store / Play Store), nicht im In-App-Browser: Dessen iOS-Plugin lehnt ab,
      // solange noch ein Safari-View offen ist ("Unable to display URL", Sentry COOKLY-REACT-R).
      const { completed } = await AppLauncher.openUrl({ url: customerInfo.managementURL });
      if (!completed) throw new Error("STORE_SUBSCRIPTION_NOT_FOUND");
    },
    /** Abo-Übersicht des Stores, auch ohne gefundenes Abo. */
    async openStoreSubscriptions() {
      const url = Capacitor.getPlatform() === "ios"
        ? "https://apps.apple.com/account/subscriptions"
        : "https://play.google.com/store/account/subscriptions";
      const { completed } = await AppLauncher.openUrl({ url });
      if (!completed) throw new Error("STORE_SUBSCRIPTION_NOT_FOUND");
    },
    async restore() {
      const { Purchases } = await nativePurchases(requireBillingUserId());
      const { customerInfo } = await Purchases.restorePurchases();
      return !!customerInfo.entitlements.active.pro;
    },
  };
}
