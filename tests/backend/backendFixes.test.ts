import { makeFunctionReference } from 'convex/server';
import Stripe from 'stripe';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from '../../convex/_generated/api';
import { enqueueIntegration } from '../../convex/integrations';
import { buildWebsitePrompt } from '../../convex/website';
import { createBackend, createUser, isolateFromOutside, storeAsset } from './helpers';

beforeEach(isolateFromOutside);

describe('Stripe-Webhook', () => {
  test('ein korrekt signiertes Event wird angenommen und vermerkt', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_cookly');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_cookly');
    const t = createBackend();
    const payload = JSON.stringify({ id: 'evt_test_1', type: 'customer.created', livemode: false, data: { object: { id: 'cus_test_1', object: 'customer' } } });
    const signature = await new Stripe('sk_test_cookly').webhooks.generateTestHeaderStringAsync({ payload, secret: 'whsec_cookly' });

    const response = await t.fetch('/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': signature } });
    expect(response.status, await response.text()).toBe(200);
    expect(await t.run((ctx) => ctx.db.query('stripeWebhookEvents').collect())).toMatchObject([{ eventId: 'evt_test_1' }]);

    const forged = await t.fetch('/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': 't=1,v1=falsch' } });
    expect(forged.status).toBe(400);
  });
});

describe('Alter Foto-Scan-Endpunkt', () => {
  const scan = makeFunctionReference<'action'>('photoScan:scanRecipePhoto');
  const fallback = { title: 'T', category: 'C', prepTimeMinutes: 1, difficulty: 'Einfach', portions: 1, image: '', imageAlt: '' };
  const errorOf = (promise: Promise<unknown>) => promise.then(() => 'ok', (error: Error) => error.message);

  test('ist pro Minute begrenzt wie der neue Scan', async () => {
    const t = createBackend();
    const user = await createUser(t, 'a');
    const errors = [];
    for (let i = 0; i < 11; i++) {
      const storageId = await storeAsset(t, user.id, 'photo_scan');
      errors.push(await errorOf(user.as.action(scan, { storageId, fallback })));
    }
    // Ohne GEMINI_API_KEY endet jeder erlaubte Scan vor dem Gemini-Aufruf.
    expect(errors.slice(0, 10).every((message) => message.includes('GEMINI_API_KEY'))).toBe(true);
    expect(errors[10]).toContain('RATE_LIMIT_EXCEEDED');
  });

  test('zählt gegen das Gemini-Tagesbudget', async () => {
    vi.stubEnv('PROVIDER_DAILY_LIMIT_GEMINI', '3');
    const t = createBackend();
    const user = await createUser(t, 'a');
    const first = await storeAsset(t, user.id, 'photo_scan');
    expect(await errorOf(user.as.action(scan, { storageId: first, fallback }))).toContain('GEMINI_API_KEY');
    const second = await storeAsset(t, user.id, 'photo_scan');
    expect(await errorOf(user.as.action(scan, { storageId: second, fallback }))).toContain('PROVIDER_BUDGET_EXHAUSTED');
  });
});

describe('Onboarding-Name', () => {
  test('bleibt als selbst gewählter Name erhalten', async () => {
    const t = createBackend();
    const user = await createUser(t, 'a');
    await user.as.mutation(api.users.updateOnboarding, { name: '  Lena  ' });
    expect(await t.run((ctx) => ctx.db.get(user.id))).toMatchObject({ name: 'Lena', customName: 'Lena' });
    await user.as.mutation(api.users.updateOnboarding, { notificationsEnabled: true });
    expect(await t.run((ctx) => ctx.db.get(user.id))).toMatchObject({ customName: 'Lena' });
  });
});

describe('Push-Geräte', () => {
  const device = (token: string) => ({ token, platform: 'ios' as const, deviceId: 'iphone-1' });

  test('ein Gerät hat nach einem Tokenwechsel nur noch den neuen Token', async () => {
    const t = createBackend();
    const user = await createUser(t, 'a');
    await user.as.mutation(api.push.registerDevice, device('token-alt'));
    await user.as.mutation(api.push.registerDevice, device('token-neu'));
    const enabled = await t.run((ctx) => ctx.db.query('pushDevices').withIndex('by_user_enabled', (q) => q.eq('userId', user.id).eq('enabled', true)).collect());
    expect(enabled.map((row) => row.token)).toEqual(['token-neu']);
  });

  test('Abmelden des Geräts klappt auch mit alten Doppel-Einträgen', async () => {
    const t = createBackend();
    const user = await createUser(t, 'a');
    await t.run(async (ctx) => {
      for (const token of ['t1', 't2']) {
        await ctx.db.insert('pushDevices', { userId: user.id, ...device(token), enabled: true, lastSeenAt: 1, createdAt: 1, updatedAt: 1 });
      }
    });
    await user.as.mutation(api.push.disableDevice, { deviceId: 'iphone-1' });
    const rows = await t.run((ctx) => ctx.db.query('pushDevices').collect());
    expect(rows.every((row) => !row.enabled)).toBe(true);
  });
});

describe('Hängende Integrations-Jobs', () => {
  const insertJob = (t: ReturnType<typeof createBackend>, updatedAt: number) => t.run((ctx) => ctx.db.insert('integrationJobs', {
    provider: 'posthog', kind: 'event', dedupeKey: `job-${updatedAt}`, payload: {}, status: 'running', attempts: 1,
    nextAttemptAt: updatedAt, createdAt: updatedAt, updatedAt,
  }));

  test('ein seit 20 Minuten laufender Job wird erneut versucht, ein frischer nicht', async () => {
    const t = createBackend();
    const now = Date.now();
    const stuck = await insertJob(t, now - 20 * 60_000);
    const active = await insertJob(t, now - 60_000);
    await t.action(internal.integrations.processJobs, {});
    const [stuckAfter, activeAfter] = await t.run(async (ctx) => [await ctx.db.get(stuck), await ctx.db.get(active)]);
    // POSTHOG_PROJECT_KEY fehlt im Test: Der Versuch scheitert und der Job wartet regulär auf den nächsten.
    expect(stuckAfter).toMatchObject({ status: 'pending', attempts: 2 });
    expect(activeAfter).toMatchObject({ status: 'running', attempts: 1 });
  });
});

describe('Inhalt erledigter Integrations-Jobs', () => {
  const payload = { event: 'import_succeeded', distinct_id: 'u1' };
  const enqueue = (t: ReturnType<typeof createBackend>) => t.run((ctx) => enqueueIntegration(ctx, 'posthog', 'event', 'op-1:import_succeeded', payload));
  const read = (t: ReturnType<typeof createBackend>) => t.run((ctx) => ctx.db.query('integrationJobs').collect());

  test('wird nach Erfolg geleert, der Schutz vor Doppelungen bleibt', async () => {
    const t = createBackend();
    const id = await enqueue(t);
    await t.mutation(internal.integrations.claim, { id });
    await t.mutation(internal.integrations.finish, { id });
    expect(await enqueue(t)).toBe(id);
    expect(await read(t)).toMatchObject([{ status: 'succeeded', dedupeKey: 'op-1:import_succeeded', payload: {} }]);
    expect((await read(t))[0].payload).toEqual({});
  });

  test('bleibt nach einem Fehler für die Wiederholung erhalten', async () => {
    const t = createBackend();
    const id = await enqueue(t);
    await t.mutation(internal.integrations.claim, { id });
    await t.mutation(internal.integrations.finish, { id, error: '503' });
    expect(await read(t)).toMatchObject([{ status: 'pending', lastError: '503', payload }]);
  });

  test('eine verspätete Fehlermeldung öffnet einen erledigten Job nicht wieder', async () => {
    const t = createBackend();
    const id = await enqueue(t);
    await t.mutation(internal.integrations.claim, { id });
    await t.mutation(internal.integrations.finish, { id });
    await t.mutation(internal.integrations.finish, { id, error: 'Antwort verloren' });
    expect(await read(t)).toMatchObject([{ status: 'succeeded' }]);
  });
});

describe('Website-Import', () => {
  test('Sonderzeichen im Seitentext landen unverändert im Prompt', () => {
    const markdown = 'Preis: 5$ & mehr $& $1 $` $\'';
    const prompt = buildWebsitePrompt('Titel $&', markdown);
    expect(prompt).toContain('Seitentitel: Titel $&');
    expect(prompt).toContain(markdown);
  });
});

describe('Kategorien im Hinzufügen-Dialog', () => {
  test('liefert Namen und Anzahl der eigenen Kategorien', async () => {
    const t = createBackend();
    const a = await createUser(t, 'a');
    const b = await createUser(t, 'b');
    const recipe = (category: string) => ({ title: 'T', category, prepTimeMinutes: 1, difficulty: 'Einfach' as const, portions: 1, ingredients: [], instructions: [] });
    for (const category of ['Pasta', 'Pasta', 'Suppe']) await a.as.mutation(api.recipes.create, recipe(category));
    const toDelete = await a.as.mutation(api.recipes.create, recipe('Kuchen'));
    await a.as.mutation(api.recipes.deleteRecipe, { id: toDelete });
    await b.as.mutation(api.recipes.create, recipe('Fremd'));

    const stats = await a.as.query(api.recipes.getCategories, {});
    expect(stats.total).toBe(3);
    expect([...stats.categories].sort((x, y) => x.name.localeCompare(y.name))).toEqual([
      { name: 'Pasta', count: 2, image: undefined },
      { name: 'Suppe', count: 1, image: undefined },
    ]);
  });
});

describe('Analytics', () => {
  test('ein Event eines angemeldeten Nutzers schreibt keine globale Tageszählung', async () => {
    const t = createBackend();
    const user = await createUser(t, 'a');
    await user.as.mutation(api.analytics.record, {
      eventId: crypto.randomUUID(), name: 'recipe_opened', version: 1, occurredAt: Date.now(),
    });
    expect(await t.run((ctx) => ctx.db.query('analyticsEvents').collect())).toHaveLength(1);
    expect(await t.run((ctx) => ctx.db.query('dailyMetrics').collect())).toEqual([]);
  });
});
