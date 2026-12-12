import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useNotification } from '@/contexts/NotificationContext';
import ActiveSubscription from '@/components/subscribe/ActiveSubscription';
import ProOffer from '@/components/subscribe/ProOffer';
import ProUnlocked from '@/components/subscribe/ProUnlocked';
import { webOfferPrices } from '@/components/subscribe/offerPrices';
import { LAB_PRICING, labQuota, labUser, useLabPlan } from '../../fixtures/account';

const prices = webOfferPrices(LAB_PRICING);

/** Gleiche Ansichten wie in der App, ohne Checkout, Kontozugriff oder echte Käufe. */
export default function SubscribeV0() {
  const plan = useLabPlan();
  const { search } = useLocation();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const params = new URLSearchParams(search);
  const [unlocked, setUnlocked] = useState(params.get('success') === 'true');
  const user = labUser(plan);
  const { importQuota } = labQuota(user, params.get('quota'));
  const back = () => navigate({ pathname: '/lab/profile/v0', search });

  if (plan !== 'free') {
    const end = new Date(user.usageStats.subscriptionEndDate!).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
    return (
      <ActiveSubscription
        price={prices.pro_monthly}
        period="Monat"
        billingLabel={LAB_PRICING.pro_monthly.billingLabel}
        status={plan === 'past_due' ? 'Zahlung fehlgeschlagen' : 'Monatsabo · ' +
          (plan === 'canceled' ? 'gekündigt, aktiv bis ' : 'verlängert sich am ') + end}
        paymentFailed={plan === 'past_due'}
        onManage={() => showToast('Labor: Hier öffnet sich die Abo-Verwaltung.')}
        onBack={back}
      />
    );
  }

  return (
    <>
      <ProOffer quota={importQuota} prices={prices} onBack={back} onPurchase={() => setUnlocked(true)} />
      {unlocked && <ProUnlocked synced onContinue={() => setUnlocked(false)} />}
    </>
  );
}
