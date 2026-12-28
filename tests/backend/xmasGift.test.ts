import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../../convex/_generated/api';
import { createBackend, createUser, isolateFromOutside } from './helpers';

/** Weihnachtsgeschenk 2026: 3 Importe nur beim Öffnen, einmal pro Konto, bis So 27.12.2026 (Berlin). */
const BEFORE_END = new Date('2026-12-24T18:00:00+01:00');
const LAST_MINUTE = new Date('2026-12-27T23:59:00+01:00');
const AFTER_END = new Date('2026-12-28T00:00:01+01:00');

describe('Weihnachtsgeschenk', () => {
  beforeEach(() => {
    isolateFromOutside();
    vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
  });
  afterEach(() => vi.useRealTimers());

  async function state(t: ReturnType<typeof createBackend>, userId: string) {
    return await t.run(async (ctx) => {
      const user = await ctx.db.get(userId as never) as { bonusLimits?: Record<string, number>; seenPromos?: string[] };
      const grants = await ctx.db.query('importGrants').collect();
      return { bonus: user.bonusLimits ?? {}, seen: user.seenPromos ?? [], grants };
    });
  }

  test('Öffnen schreibt 3 Importe gut, ein zweites Öffnen nicht', async () => {
    vi.setSystemTime(BEFORE_END);
    const t = createBackend();
    const nico = await createUser(t, 'nico');

    expect(await nico.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' }))
      .toEqual({ granted: true, amount: 3 });
    expect(await nico.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' }))
      .toEqual({ granted: false, amount: 0 });

    const after = await state(t, nico.id);
    expect(after.bonus).toEqual({ linkImports: 3 });
    expect(after.seen).toEqual(['xmas-2026']);
    expect(after.grants).toHaveLength(1);
  });

  test('Wegklicken schenkt nichts und verbraucht das Geschenk', async () => {
    vi.setSystemTime(BEFORE_END);
    const t = createBackend();
    const nico = await createUser(t, 'nico');

    expect(await nico.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'dismiss' }))
      .toEqual({ granted: false, amount: 0 });
    expect(await nico.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' }))
      .toEqual({ granted: false, amount: 0 });

    const after = await state(t, nico.id);
    expect(after.bonus).toEqual({});
    expect(after.seen).toEqual(['xmas-2026']);
    expect(after.grants).toHaveLength(0);
  });

  test('Bis 27.12. 23:59 Berliner Zeit möglich, danach nicht mehr', async () => {
    // Konten vor der Aktion anlegen: sonst hängt der Test vom heutigen Datum ab.
    vi.setSystemTime(BEFORE_END);
    const t = createBackend();
    const early = await createUser(t, 'early');
    const late = await createUser(t, 'late');

    vi.setSystemTime(LAST_MINUTE);
    expect(await early.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' }))
      .toEqual({ granted: true, amount: 3 });

    vi.setSystemTime(AFTER_END);
    expect(await late.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' }))
      .toEqual({ granted: false, amount: 0 });
    expect((await state(t, late.id)).bonus).toEqual({});
  });

  test('Nach Freigabe der gemeinsamen Importe zählt das Geschenk einmal gemeinsam', async () => {
    vi.setSystemTime(BEFORE_END);
    const t = createBackend();
    await t.run(async (ctx) => { await ctx.db.insert('importRollout', { newAccountLimit: 30 }); });
    const nico = await createUser(t, 'nico');

    await nico.as.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' });
    expect((await state(t, nico.id)).bonus).toEqual({ shared: 3 });
  });

  test('Ohne Login passiert nichts', async () => {
    vi.setSystemTime(BEFORE_END);
    const t = createBackend();
    await expect(t.mutation(api.promos.respondToGift, { promoId: 'xmas-2026', action: 'claim' })).rejects.toThrow();
  });
});
