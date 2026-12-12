/**
 * Testdaten für Profil und Upgrade im Labor. Der Abo-Stand kommt aus der Adresse:
 *   #/lab/profile/v0                Free-Nutzer
 *   #/lab/profile/v0?plan=pro       Pro-Nutzer (Monatsabo über Stripe, läuft weiter)
 *   #/lab/profile/v0?plan=canceled  Pro-Nutzer, gekündigt (Vorteile bis Periodenende)
 *   #/lab/profile/v0?plan=past_due  Pro-Nutzer, letzte Zahlung fehlgeschlagen
 */
import { FREE_LIMITS, quotaFor } from '../../convex/limitsModel';
import { useSearchParams } from 'react-router-dom';

export type LabPlan = 'free' | 'pro' | 'canceled' | 'past_due';

export const useLabPlan = (): LabPlan => {
  const plan = useSearchParams()[0].get('plan');
  return plan === 'pro' || plan === 'canceled' || plan === 'past_due' ? plan : 'free';
};

const DAY = 24 * 60 * 60 * 1000;

export const labUser = (plan: LabPlan) => ({
  _id: 'lab_user_1',
  name: 'Lena Berger',
  email: 'lena.berger@beispiel.de',
  /** Wie die Anmeldung lief (in der App aus authAccounts.provider). */
  signInMethod: 'apple' as 'apple' | 'google' | 'password',
  subscription: (plan === 'free' ? 'free' : 'pro_monthly') as 'free' | 'pro_monthly' | 'pro_yearly',
  /** Wo das Abo läuft (in der App aus billing.getSummary). */
  billingProvider: 'stripe' as 'stripe' | 'app_store' | 'google_play',
  /** Wie users.subscriptionStatus. */
  subscriptionStatus: (plan === 'past_due' ? 'past_due' : plan === 'canceled' ? 'canceled' : 'active') as 'active' | 'canceled' | 'past_due',
  notificationsEnabled: true,
  usageStats: {
    linkImports: 42,
    photoScans: 60,
    resetOnDowngrade: plan === 'canceled',
    subscriptionEndDate: plan === 'free' ? undefined : Date.now() + 23 * DAY,
  },
});

export function labQuota(user: ReturnType<typeof labUser>, sample: string | null) {
  const usageStats = sample === 'existing' ? user.usageStats : {
    ...user.usageStats, linkImports: sample === 'empty' ? 26 : 8, photoScans: 4,
  };
  const importQuota = quotaFor({
    _creationTime: sample === 'existing' ? 1 : 3, usageStats,
    bonusLimits: sample === 'bonus' ? { shared: 10 } : undefined,
  }, { _creationTime: 2, newAccountLimit: FREE_LIMITS.RECIPE_IMPORTS });
  return { usageStats, importQuota };
}

/** Wie stripe.getPlanPricing mit den Standardpreisen. */
export const LAB_PRICING = {
  pro_monthly: { unitAmount: 299, displayPrice: '2,99 €', displayPeriod: 'Monat' as const, billingLabel: 'Monatliche Abrechnung (Gesamt 35,88 €/Jahr)' },
  pro_yearly: { unitAmount: 2499, displayPrice: '24,99 €', displayPeriod: 'Jahr' as const, billingLabel: 'Jährliche Abrechnung (Gesamt 24,99 €)' },
};
