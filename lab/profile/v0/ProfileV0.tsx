/** v0 = die echte App-Ansicht (ProfileView) mit Testdaten und lokalem Zustand statt Convex. Nicht verändern. */
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ProfileView from '../../../components/profile/ProfileView';
import { useNotification } from '../../../contexts/NotificationContext';
import { labQuota, labUser, useLabPlan } from '../../fixtures/account';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function ProfileV0() {
  const plan = useLabPlan();
  const { showToast } = useNotification();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  const sample = params.get("quota");
  // Wie beim Plus-Button: ?os=android, dazu ?os=web für das Stripe-Abo.
  const os = params.get('os') ?? 'ios';
  const [user, setUser] = useState(() => labUser(plan));
  useEffect(() => setUser(labUser(plan)), [plan]);

  const { usageStats, importQuota } = labQuota(user, sample);

  return (
    <ProfileView
      user={{ ...user, usageStats, importQuota }}
      onUpgrade={() => navigate({ pathname: pathname.replace('/profile/', '/subscribe/'), search })}
      onManageSubscription={() => showToast('Labor: Hier öffnet sich das Stripe-Kundenportal bzw. die Store-Abos.')}
      store={os === 'web' ? undefined : os === 'android' ? 'Play Store' : 'App Store'}
      canCancelHere={os === 'web'}
      storeSubscription={os !== 'web'}
      onCancelSubscription={async () => {
        await wait(600);
        setUser((u) => ({ ...u, usageStats: { ...u.usageStats, resetOnDowngrade: true } }));
        showToast('Labor: Abo gekündigt.', 'success');
        return true;
      }}
      onSignOut={() => showToast('Labor: Abmelden ist hier ohne Wirkung.')}
      onDeleteDialogOpen={() => undefined}
      onDeleteAccount={async () => {
        await wait(600);
        showToast('Labor: Konto würde jetzt gelöscht.', 'success');
        return true;
      }}
      onToggleNotifications={async () => {
        await wait(300);
        setUser((u) => ({ ...u, notificationsEnabled: !u.notificationsEnabled }));
      }}
      onRestore={async () => {
        await wait(900);
        return plan !== 'free';
      }}
      onRename={async (name) => {
        await wait(600);
        setUser((u) => ({ ...u, name }));
        return true;
      }}
      onRate={os === 'ios' ? () => showToast('Labor: Hier öffnet sich der App Store mit dem Bewertungsfeld.') : undefined}
      onSendFeedback={async () => {
        await wait(800);
        return true;
      }}
    />
  );
}
