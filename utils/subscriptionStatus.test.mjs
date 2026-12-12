import test from 'node:test';
import assert from 'node:assert/strict';

import { getSubscriptionViewState } from './subscriptionStatus.ts';
import { webOfferPrices } from '../components/subscribe/offerPrices.ts';

test('Pro offer compares annual and monthly billing using the actual checkout prices', () => {
  const prices = webOfferPrices({
    pro_monthly: { unitAmount: 299, displayPrice: '2,99 €' },
    pro_yearly: { unitAmount: 2499, displayPrice: '24,99 €' },
  });
  assert.equal(prices.pro_monthly, '2,99 €');
  assert.equal(prices.pro_yearly, '24,99 €');
  assert.equal(prices.yearlyPerMonth.replace(/\s/g, ' '), '2,08 €');
  assert.equal(prices.yearlySavingsPercent, 30);
});

test('Pro offer does not advertise savings when both billing periods cost the same', () => {
  const prices = webOfferPrices({
    pro_monthly: { unitAmount: 400, displayPrice: '4,00 €' },
    pro_yearly: { unitAmount: 4800, displayPrice: '48,00 €' },
  });
  assert.equal(prices.yearlySavingsPercent, 0);
});

test('subscription view stays loading while current user is unresolved', () => {
  assert.deepEqual(getSubscriptionViewState(undefined), {
    isLoadingUser: true,
    isPro: false,
  });
});

test('subscription view treats missing subscription as free', () => {
  assert.deepEqual(getSubscriptionViewState({}), {
    isLoadingUser: false,
    isPro: false,
  });
});

test('subscription view treats explicit pro subscriptions as pro', () => {
  assert.deepEqual(getSubscriptionViewState({ subscription: 'pro_monthly' }), {
    isLoadingUser: false,
    isPro: true,
  });
});
