import React, { useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useNavigate } from "react-router-dom";
import { api } from "@/convex/_generated/api";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { Capacitor } from "@capacitor/core";
import { logger } from "@/utils/logger";
import { getSubscriptionViewState } from "@/utils/subscriptionStatus";
import { useNotification } from "@/contexts/NotificationContext";
import { getUserErrorMessage } from "@/utils/userErrors";
import { createBillingClient, type PlanId } from "@/services/billing";
import { capture } from "@/services/analytics";
import ProUnlocked from "@/components/subscribe/ProUnlocked";
import ProOffer from "@/components/subscribe/ProOffer";
import ActiveSubscription from "@/components/subscribe/ActiveSubscription";
import { webOfferPrices, type OfferPrices } from "@/components/subscribe/offerPrices";

export default function SubscribePage() {
  React.useEffect(() => {
    capture("paywall_viewed");
  }, []);
  const handleBack = useBackNavigation();
  const navigate = useNavigate();
  // Store hat den Kauf bestätigt: Erfolg zeigen, bis der Nutzer weitergeht.
  const [unlocked, setUnlocked] = useState(false);
  const currentUser = useQuery(api.users.getCurrentUser);
  const { isLoadingUser, isPro } = getSubscriptionViewState(currentUser);
  const pricing = useQuery(api.stripe.getPlanPricing, Capacitor.isNativePlatform() ? "skip" : {});
  const billingSummary = useQuery(api.billing.getSummary, isPro ? {} : "skip");
  const createCheckout = useAction(api.stripe.createCheckoutSession);
  const createPortal = useAction(api.stripe.createPortalSession);
  const ensureBillingUserId = useMutation(api.users.ensureBillingUserId);
  const syncStore = useAction(api.revenuecat.syncMyStoreSubscription);
  const [loading, setLoading] = useState<PlanId | "restore" | "manage" | null>(null);
  const [billingNotice, setBillingNotice] = useState<string | null>(null);
  const [nativePrices, setNativePrices] = useState<OfferPrices | null>(null);
  const [priceError, setPriceError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { showToast } = useNotification();
  const billing = useMemo(() => createBillingClient(currentUser?.billingUserId, {
    checkout: createCheckout,
    portal: createPortal,
  }), [currentUser?.billingUserId, createCheckout, createPortal]);

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  React.useEffect(() => {
    if (!Capacitor.isNativePlatform() || currentUser === undefined || currentUser === null || currentUser.billingUserId) return;
    void ensureBillingUserId().catch(() => setPriceError(true));
  }, [currentUser, ensureBillingUserId, attempt]);

  React.useEffect(() => {
    if (billing.provider !== "store" || !billing.available || !currentUser?.billingUserId) return;
    let cancelled = false;
    setPriceError(false);
    void billing.prices().then((prices) => {
      if (cancelled) return;
      setNativePrices(prices);
      setPriceError(!prices);
    }).catch(() => { if (!cancelled) setPriceError(true); });
    return () => { cancelled = true; };
  }, [billing, currentUser?.billingUserId, attempt]);

  const nativeBillingUnavailable = billing.provider === "store" && !billing.available;
  const nativeBillingMessage = "In-App-Kauf ist in dieser App-Version noch nicht verfügbar.";

  const handleSubscribe = async (planId: PlanId) => {
    if (loading || !currentUser || isPro) return;
    if (!billing.available) {
      setBillingNotice(nativeBillingMessage);
      return;
    }

    setLoading(planId);
    setBillingNotice(null);
    capture("checkout_started", { plan: planId, provider: billing.provider });
    try {
      const result = await billing.purchase(planId);
      if (result.redirectUrl) window.location.href = result.redirectUrl;
      if (result.active) {
        capture("purchase_completed", { plan: planId, provider: billing.provider });
        setUnlocked(true);
      }
    } catch (error) {
      logger.error('Billing', 'Checkout failed', error);
      showToast(getUserErrorMessage(error, 'billing'), 'error');
    } finally {
      setLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    if (!billing.available) {
      setBillingNotice(nativeBillingMessage);
      return;
    }
    if (billing.provider === "store" && !billingSummary?.providers.some((provider) => provider === "google_play" || provider === "app_store")) {
      setBillingNotice("Dieses Abo wurde im Web abgeschlossen und kann dort verwaltet werden.");
      return;
    }

    setLoading("manage");
    setBillingNotice(null);
    try {
      const redirectUrl = await billing.manage();
      if (redirectUrl) window.location.href = redirectUrl;
    } catch (error) {
      logger.error('Billing', 'Portal failed', error);
      showToast(getUserErrorMessage(error, 'billing'), 'error');
    } finally {
      setLoading(null);
    }
  };

  const handleRestore = async () => {
    setLoading("restore");
    try {
      const active = await billing.restore();
      if (active) setUnlocked(true);
      else setBillingNotice("Kein aktives Store-Abo gefunden.");
    } catch (error) {
      logger.error("Billing", "Restore failed", error);
      showToast(getUserErrorMessage(error, "billing"), "error");
    } finally {
      setLoading(null);
    }
  };

  const prices = billing.provider === "store" ? nativePrices : pricing ? webOfferPrices(pricing) : null;
  const unavailable = nativeBillingUnavailable ? nativeBillingMessage : undefined;
  const onRestore = billing.canRestore && currentUser?.billingUserId ? handleRestore : undefined;

  if (!isPro || unlocked) {
    return (
      <>
        <ProOffer
          quota={currentUser?.importQuota}
          prices={isLoadingUser || !currentUser || nativeBillingUnavailable ? null : prices}
          loading={loading === "manage" ? null : loading}
          notice={unavailable ?? billingNotice ?? (priceError ? "Die Store-Preise konnten nicht geladen werden." : null)}
          onBack={handleBack}
          onPurchase={handleSubscribe}
          onRestore={onRestore}
          onRetry={priceError ? () => {
            setPriceError(false);
            setAttempt(n => n + 1);
          } : undefined}
        />
        {unlocked && (
          <ProUnlocked
            synced={isPro}
            onSync={async () => (await syncStore())?.isPro ?? false}
            onContinue={() => {
              setUnlocked(false);
              navigate("/tabs/profile", { replace: true });
            }}
          />
        )}
      </>
    );
  }

  const renewal = billingSummary?.renewal;
  const planId = (renewal?.plan ?? currentUser?.subscription) === "pro_yearly" ? "pro_yearly" : "pro_monthly";
  const isYearly = planId === "pro_yearly";
  const endMs = renewal?.periodEnd ?? currentUser?.usageStats?.subscriptionEndDate;
  const endDate = endMs ? new Date(endMs).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : null;
  const planLabel = isYearly ? "Jahresabo" : "Monatsabo";
  const paymentFailed = currentUser?.subscriptionStatus === "past_due";
  const proStatus = paymentFailed
    ? "Zahlung fehlgeschlagen"
    : !endDate
      ? planLabel
      : currentUser?.usageStats?.resetOnDowngrade || renewal?.willRenew === false
        ? `${planLabel} · gekündigt, aktiv bis ${endDate}`
        : `${planLabel} · verlängert sich am ${endDate}`;

  return (
    <ActiveSubscription
      price={prices?.[planId] ?? "–"}
      period={isYearly ? "Jahr" : "Monat"}
      billingLabel={pricing?.[planId].billingLabel ?? (isYearly ? "Jährliche Abrechnung" : "Monatliche Abrechnung")}
      status={proStatus}
      paymentFailed={paymentFailed}
      loading={loading}
      unavailable={unavailable}
      notice={billingNotice}
      onManage={handleManageSubscription}
      onRestore={onRestore}
      onBack={handleBack}
    />
  );
}
