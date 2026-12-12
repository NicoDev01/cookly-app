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
  const sample = new URLSearchParams(search).get("quota");
  const [user, setUser] = useState(() => labUser(plan));
  useEffect(() => setUser(labUser(plan)), [plan]);

  const { usageStats, importQuota } = labQuota(user, sample);

  return (
    <ProfileView
      user={{ ...user, usageStats, importQuota }}
      onUpgrade={() => navigate({ pathname: pathname.replace('/profile/', '/subscribe/'), search })}
      onManageSubscription={() => showToast('Labor: Hier öffnet sich das Stripe-Kundenportal bzw. die Store-Abos.')}
      canCancelHere
      storeSubscription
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
    />
  );
}
