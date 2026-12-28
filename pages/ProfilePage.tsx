"use client";

import React, { useEffect, useMemo, useRef } from 'react';
import { useAuthActions } from '@convex-dev/auth/react';
import { Capacitor } from '@capacitor/core';
import { useQuery, useAction, useMutation } from 'convex/react';
import { AppLauncher } from '@capacitor/app-launcher';
import { api } from '@/convex/_generated/api';
import { useLocation, useNavigate } from 'react-router-dom';
import { useNotification } from '../contexts/NotificationContext';
import { getUserErrorMessage } from '../utils/userErrors';
import { clearLogs, logger } from '../utils/logger';
import { createUuid } from '../utils/uuid';
import { APP_VERSION, IOS_APP_ID } from '../utils/appInfo';
import { isOffline, OFFLINE_MESSAGE } from '../hooks/useOfflineWrites';
import { useQueryCache } from '../contexts/QueryCacheContext';
import ProUnlocked from '../components/subscribe/ProUnlocked';
import ProfileView from '../components/profile/ProfileView';
import { createBillingClient } from '../services/billing';
import { resetAnalyticsIdentity } from "../services/analytics";
import { ensureNotificationPermission } from "../utils/notifications";
import { forgetAccountOnDevice } from "../components/onboarding/onboardingData";
import { clearShareToken, revokeShareToken } from "../services/shareAuth";
import { markIntentionalSignOut } from "../utils/authGate";

export const ProfilePage: React.FC = () => {
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const { clearCache } = useQueryCache();

  const currentUser = useQuery(api.users.getCurrentUser);
  const isPro = (currentUser?.subscription ?? 'free') !== 'free';
  // Wo das Abo läuft, braucht nur „Abo verwalten“ im Store; Free-Nutzer abonnieren das nicht.
  const billingSummary = useQuery(api.billing.getSummary, isPro ? {} : 'skip');
  const cancelSubscription = useAction(api.stripe.cancelSubscription);
  const createCheckout = useAction(api.stripe.createCheckoutSession);
  const createPortal = useAction(api.stripe.createPortalSession);
  const ensureBillingUserId = useMutation(api.users.ensureBillingUserId);
  const requestAccountDeletion = useAction(api.accountDeletion.requestDeletion);
  const updateNotificationPreference = useMutation(api.users.updateNotificationPreference);
  const updateName = useMutation(api.users.updateName);
  const sendFeedback = useMutation(api.users.sendFeedback);
  const syncStore = useAction(api.revenuecat.syncMyStoreSubscription);
  const revokeShareTokenMutation = useMutation(api.shareTokens.revoke);
  const deletionRequestIdRef = useRef<string | null>(null);

  const billing = useMemo(() => createBillingClient(currentUser?.billingUserId, {
    checkout: createCheckout,
    portal: createPortal,
  }), [currentUser?.billingUserId, createCheckout, createPortal]);

  // Store-Abo verwalten und Kauf wiederherstellen brauchen die Billing-ID (wie auf der Upgrade-Seite).
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !currentUser || currentUser.billingUserId) return;
    void ensureBillingUserId();
  }, [currentUser, ensureBillingUserId]);

  // Der Stripe-Rücksprung allein bestätigt keinen Kauf. Auf die Abo-Aktualisierung warten.
  const { search } = useLocation();
  const fromCheckout = new URLSearchParams(search).get('success') === 'true';
  useEffect(() => {
    if (!fromCheckout || isPro || !currentUser?._id) return;
    const timer = window.setTimeout(() => showToast('Danke! Pro wird gerade freigeschaltet.', 'success'), 1500);
    return () => window.clearTimeout(timer);
  }, [fromCheckout, isPro, currentUser?._id, showToast]);

  const endMs = billingSummary?.renewal?.periodEnd ?? currentUser?.usageStats?.subscriptionEndDate;
  const subscriptionEndDate = endMs ? new Date(endMs) : null;

  const handleSignOut = async () => {
    markIntentionalSignOut();
    resetAnalyticsIdentity();
    await revokeShareToken(revokeShareTokenMutation);
    await signOut();
    navigate('/sign-in', { replace: true });
  };

  // Doppeltipp darf den Store nicht zweimal öffnen.
  const managingRef = useRef(false);
  const handleManageSubscription = async () => {
    if (managingRef.current) return;
    if (!billing.available) {
      showToast('In-App-Kauf ist in dieser App-Version noch nicht verfügbar.');
      return;
    }
    if (billing.provider === 'store' && isPro && !billingSummary?.providers.some((provider: string) => provider === 'google_play' || provider === 'app_store')) {
      showToast('Dieses Abo wurde im Web abgeschlossen und kann dort verwaltet werden.');
      return;
    }
    managingRef.current = true;
    try {
      if (billing.provider === 'store' && !isPro) {
        await billing.openStoreSubscriptions();
        return;
      }
      const redirectUrl = await billing.manage();
      if (redirectUrl) window.location.href = redirectUrl;
    } catch (error: unknown) {
      logger.error('Billing', 'Portal failed', error);
      showToast(getUserErrorMessage(error, 'billing'), 'error');
    } finally {
      managingRef.current = false;
    }
  };

  const handleRestore = async () => {
    if (!billing.canRestore) {
      showToast('In-App-Kauf ist in dieser App-Version noch nicht verfügbar.');
      throw new Error('NATIVE_BILLING_NOT_CONFIGURED');
    }
    try {
      if (!await billing.restore()) return false;
      // Server sofort abgleichen, damit Pro gleich sichtbar ist; sonst zieht der Webhook nach.
      await syncStore().catch((error: unknown) => logger.warn('Billing', 'Sync after restore failed', error));
      return true;
    } catch (error: unknown) {
      logger.error('Billing', 'Restore failed', error);
      showToast(getUserErrorMessage(error, 'billing'), 'error');
      throw error;
    }
  };

  // Offline würde Convex still warten und später senden: lieber gleich Bescheid geben.
  const sendOnline = async (send: () => Promise<unknown>, scope: string) => {
    if (isOffline()) {
      showToast(OFFLINE_MESSAGE, 'info');
      return false;
    }
    try {
      await send();
      return true;
    } catch (error: unknown) {
      logger.error('Profile', `${scope} failed`, error);
      showToast(getUserErrorMessage(error, 'generic'), 'error');
      return false;
    }
  };

  const handleDeleteAccount = async () => {
    try {
      deletionRequestIdRef.current ??= createUuid();
      await requestAccountDeletion({ requestId: deletionRequestIdRef.current });
      clearCache();
      clearLogs();
      markIntentionalSignOut();
      resetAnalyticsIdentity();
      forgetAccountOnDevice();
      await clearShareToken();
      await signOut();
      navigate('/welcome', { replace: true });
      return true;
    } catch (error: unknown) {
      logger.error('AccountDeletion', 'Delete account failed', error);
      showToast(getUserErrorMessage(error, 'generic'), 'error');
      return false;
    }
  };

  const handleCancelSubscription = async () => {
    try {
      await cancelSubscription();
      const until = subscriptionEndDate
        ? ` Deine Vorteile bleiben bis zum ${subscriptionEndDate.toLocaleDateString('de-DE')} aktiv.`
        : '';
      showToast(`Abo gekündigt.${until}`, 'success');
      return true;
    } catch (error: unknown) {
      logger.error('Billing', 'Cancel subscription failed', error);
      showToast(getUserErrorMessage(error, 'billing'), 'error');
      return false;
    }
  };

  const handleNotificationToggle = async () => {
    const enabled = !currentUser?.notificationsEnabled;
    try {
      if (enabled && !await ensureNotificationPermission('profile')) {
        showToast('Bitte erlaube Benachrichtigungen in den Android-Einstellungen.', 'error');
        return;
      }
      await updateNotificationPreference({ enabled });
      if (enabled) {
        window.dispatchEvent(new Event('cookly:notification-permission-granted'));
      }
      showToast(
        enabled ? 'Benachrichtigungen aktiviert.' : 'Benachrichtigungen deaktiviert.',
        'success',
      );
    } catch (error: unknown) {
      logger.error('Notifications', 'Preference update failed', error);
      showToast(getUserErrorMessage(error, 'generic'), 'error');
    }
  };

  return (
    <>
      {fromCheckout && isPro && (
        <ProUnlocked synced onContinue={() => navigate('/tabs/profile', { replace: true })} />
      )}
      <ProfileView
        user={currentUser}
        onUpgrade={() => navigate('/tabs/subscribe')}
        onManageSubscription={() => void handleManageSubscription()}
        canCancelHere={!Capacitor.isNativePlatform()}
        renewal={billingSummary?.renewal}
        storeSubscription={!!billingSummary?.providers.some((provider) => provider === 'app_store' || provider === 'google_play')}
        onCancelSubscription={handleCancelSubscription}
        onSignOut={() => void handleSignOut()}
        onDeleteDialogOpen={() => {
          deletionRequestIdRef.current = null;
        }}
        onDeleteAccount={handleDeleteAccount}
        onToggleNotifications={handleNotificationToggle}
        store={{ ios: 'App Store' as const, android: 'Play Store' as const }[Capacitor.getPlatform()]}
        onRestore={handleRestore}
        onRename={(name) => sendOnline(() => updateName({ name }), 'Rename')}
        // Android ist noch nicht öffentlich im Play Store.
        onRate={Capacitor.getPlatform() === 'ios'
          ? () => void AppLauncher.openUrl({ url: `https://apps.apple.com/app/id${IOS_APP_ID}?action=write-review` })
              .catch((error: unknown) => logger.warn('Profile', 'open store failed', error))
          : undefined}
        onSendFeedback={(message, email, requestId) =>
          sendOnline(() => sendFeedback({ requestId, message, email, client: `${APP_VERSION} (${Capacitor.getPlatform()})` }), 'Feedback')}
      />
    </>
  );
};

export default ProfilePage;
