import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { internal } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { createBackend, createUser, isolateFromOutside, type Backend } from './helpers';

/** Betriebs-Auswertungen: Admin-Dashboard (admin.snapshot) und Morgen-Digest (digest.collect). */
const MONDAY = new Date('2026-12-28T08:00:00+01:00');
const TUESDAY = new Date('2026-12-29T08:00:00+01:00');
const DAY = 86_400_000;

async function addEvent(t: Backend, name: string, at: number, extra: { userId?: Id<'users'>; platform?: string; appVersion?: string; properties?: unknown } = {}) {
  await t.run(async (ctx) => {
    await ctx.db.insert('analyticsEvents', { eventId: `${name}-${at}-${Math.random()}`, name, version: 1, platform: 'ios', occurredAt: at, receivedAt: at, ...extra });
  });
}

beforeEach(() => {
  isolateFromOutside();
  vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
  vi.setSystemTime(MONDAY);
  vi.stubEnv('COOKLY_INTERNAL_EMAILS', 'team@example.test, @intern.test');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('Admin-Dashboard', () => {
  test('interne Konten zählen nicht bei Nutzern, Funnels und Umsatz', async () => {
    const t = createBackend();
    const now = MONDAY.getTime();
    const extern = await createUser(t, 'extern');
    const team = await createUser(t, 'team');
    await t.run(async (ctx) => {
      for (const id of [extern.id, team.id]) {
        await ctx.db.patch(id, { createdAt: now - DAY, firstRecipeAt: now - DAY, subscription: 'pro_monthly' });
        await ctx.db.insert('revenueEvents', {
          externalId: `r-${id}`, userId: id, type: 'subscription', provider: 'app_store', currency: 'EUR', gross: 5, fees: 1, net: 4, occurredAt: now - 1000,
        });
      }
    });
    for (const { id } of [extern, team]) {
      await addEvent(t, 'recipe_saved', now - 2000, { userId: id });
      await addEvent(t, 'paywall_viewed', now - 2000, { userId: id });
    }

    const snapshot = await t.query(internal.admin.snapshot);
    expect(snapshot.executive).toMatchObject({ totalUsers: 1, newUsers: 1, weeklyEngagedCooks: 1, proUsers: 1, netRevenue30d: 4 });
    expect(snapshot.funnels.paywall.paywall_viewed).toBe(1);
  });

  test('die Event-Zahl nennt ihren echten Zeitraum von 90 Tagen', async () => {
    const t = createBackend();
    const now = MONDAY.getTime();
    await addEvent(t, 'app_opened', now - 60 * DAY);
    await addEvent(t, 'app_opened', now - 100 * DAY);
    const { dataQuality } = await t.query(internal.admin.snapshot);
    expect(dataQuality).toHaveProperty('events90d', 1);
  });

  test('neue Fehlschläge und Erfolge bleiben auch nach mehr als 1.000 Jobs sichtbar', async () => {
    const t = createBackend();
    const now = MONDAY.getTime();
    const job = (provider: 'posthog' | 'resend', status: 'pending' | 'succeeded' | 'failed', at: number, key: string) => ({
      provider, kind: 'event', dedupeKey: key, payload: {}, status, attempts: 1, nextAttemptAt: at, createdAt: at, updatedAt: at,
    });
    await t.run(async (ctx) => {
      for (let i = 0; i < 1_000; i++) await ctx.db.insert('integrationJobs', job('posthog', 'succeeded', now - 30 * DAY + i, `alt-${i}`));
      await ctx.db.insert('integrationJobs', job('resend', 'succeeded', now - 3000, 'mail-ok'));
      await ctx.db.insert('integrationJobs', job('posthog', 'failed', now - 2000, 'fehler-1'));
      await ctx.db.insert('integrationJobs', job('resend', 'failed', now - 1000, 'fehler-2'));
      await ctx.db.insert('integrationJobs', job('posthog', 'pending', now, 'offen'));
    });

    const snapshot = await t.query(internal.admin.snapshot);
    expect(snapshot.executive.failedIntegrationJobs).toBe(2);
    expect(snapshot.reliability.failedJobs.map((row) => row.dedupeKey)).toEqual(['fehler-2', 'fehler-1']);
    expect(snapshot.dataQuality.integrations.resend).toEqual({ failed: 1, pending: 0, lastSuccessAt: now - 3000 });
    expect(snapshot.dataQuality.integrations.posthog).toEqual({ failed: 1, pending: 1, lastSuccessAt: now - 30 * DAY + 999 });
    expect(snapshot.dataQuality.integrations.fcm).toEqual({ failed: 0, pending: 0, lastSuccessAt: 0 });
  });
});

describe('Morgen-Digest', () => {
  test('liest Auth-Events, alle Import-Fehler und die Ursache gescheiterter Kontolöschungen', async () => {
    const t = createBackend();
    const now = MONDAY.getTime();
    const user = await createUser(t, 'extern');
    await addEvent(t, 'session_ended', now - 1000, { appVersion: '1.6.1', properties: { result: 'server_rejected' } });
    await addEvent(t, 'signin_failed', now - 1000, { appVersion: '1.6.1', properties: { method: 'password', errorCode: 'AUTH_REJECTED' } });
    await addEvent(t, 'session_ended', now - 2 * DAY, { properties: { result: 'server_rejected' } });
    await addEvent(t, 'import_failed', now - 1000, { userId: user.id, properties: { provider: 'tiktok', errorCode: 'NO_RECIPE_CONTENT' } });
    await addEvent(t, 'import_failed', now - 1000, { userId: user.id, properties: { provider: 'instagram', errorCode: 'IMPORT_FAILED', errorDetail: 'Zeitüberschreitung' } });
    await t.run(async (ctx) => {
      await ctx.db.insert('accountDeletionRequests', {
        userId: user.id, requestId: 'x', status: 'failed', lastErrorCode: 'BILLING_CLEANUP_FAILED', createdAt: now - 1000, updatedAt: now - 1000,
      });
    });

    const data = await t.query(internal.digest.collect, { windowEnd: now });
    expect(data.authEvents).toEqual([
      { name: 'session_ended', reason: 'server_rejected', platform: 'ios', appVersion: '1.6.1', count: 1 },
      { name: 'signin_failed', reason: 'password', platform: 'ios', appVersion: '1.6.1', count: 1 },
    ]);
    expect(data.imports.errors).toEqual([
      { provider: 'instagram', code: 'IMPORT_FAILED', count: 1, detail: 'Zeitüberschreitung' },
      { provider: 'tiktok', code: 'NO_RECIPE_CONTENT', count: 1 },
    ]);
    expect(data.failedAccountDeletions).toEqual([{ code: 'BILLING_CLEANUP_FAILED', count: 1 }]);
  });

  test('montags: neue externe Nutzer nach der Stelle, an der sie aufgehört haben', async () => {
    const t = createBackend();
    const now = MONDAY.getTime();
    const patch = async (name: string, daysAgo: number, fields: Record<string, unknown> = {}) => {
      const user = await createUser(t, name);
      await t.run((ctx) => ctx.db.patch(user.id, { createdAt: now - daysAgo * DAY, ...fields }));
      return user.id;
    };
    const saved = { onboardingCompleted: true, firstRecipeAt: now - DAY };
    await patch('ohneOnboarding', 1);
    await patch('ohneRezept', 2, { onboardingCompleted: true });
    await patch('ohnePlanung', 3, saved);
    const shopper = await patch('mitEinkauf', 20, saved);
    const planner = await patch('mitWochenplan', 21, saved);
    await patch('team', 1, saved);
    await patch('alt', 40, saved);
    await t.run((ctx) => ctx.db.insert('shoppingItems', { userId: shopper, name: 'Reis', normalizedName: 'reis', key: 'reis|', checked: false, createdAt: now - DAY }));
    // Wochenplan wieder geleert: Das Event belegt die Nutzung trotzdem.
    await addEvent(t, 'weekly_meal_added', now - 10 * DAY, { userId: planner });
    // Zweitkonto derselben Person ist kein neuer Nutzer.
    await patch('zweitkonto', 1, { ...saved, email: 'ALT@example.test' });

    const { weekly } = await t.query(internal.digest.collect, { windowEnd: now });
    expect(weekly).toEqual({
      internalFiltered: true,
      last7d: { total: 3, noOnboarding: 1, noRecipe: 1, noPlanning: 1, planned: 0 },
      last30d: { total: 5, noOnboarding: 1, noRecipe: 1, noPlanning: 1, planned: 2 },
    });
    expect((await t.query(internal.digest.collect, { windowEnd: TUESDAY.getTime() })).weekly).toBeUndefined();
  });
});
