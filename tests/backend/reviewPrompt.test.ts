import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { type Backend, createBackend, createUser, isolateFromOutside } from './helpers';

/** Bewertungsabfrage: ab 20 Rezepten und 7 Tagen Kontoalter, einmal pro Konto. */
const NOW = new Date('2027-01-20T18:00:00+01:00');
const daysAgo = (days: number) => NOW.getTime() - days * 86_400_000;

async function account(t: Backend, recipes: number[], ageDays: number) {
  const user = await createUser(t, 'nico');
  await t.run(async (ctx) => {
    const userId = user.id as Id<'users'>;
    await ctx.db.patch(userId, { createdAt: daysAgo(ageDays) });
    for (const [index, count] of recipes.entries()) await ctx.db.insert('categoryStats', { userId, category: `c${index}`, count });
  });
  return user;
}

describe('Bewertungsabfrage', () => {
  beforeEach(() => {
    isolateFromOutside();
    vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  test('ab 20 Rezepten über alle Kategorien und 7 Tagen genau einmal', async () => {
    const t = createBackend();
    const nico = await account(t, [12, 8], 7);

    expect(await nico.as.mutation(api.promos.claimReviewPrompt, {})).toBe(true);
    expect(await nico.as.mutation(api.promos.claimReviewPrompt, {})).toBe(false);
  });

  test.each([
    ['19 Rezepte', [19], 30],
    ['Konto erst 6 Tage alt', [40], 6],
  ])('nicht bei: %s', async (_name, recipes, ageDays) => {
    const t = createBackend();
    const nico = await account(t, recipes, ageDays);

    expect(await nico.as.mutation(api.promos.claimReviewPrompt, {})).toBe(false);
    const stored = await t.run(async (ctx) => await ctx.db.get(nico.id as Id<'users'>));
    expect(stored?.seenPromos).toBeUndefined();
  });

  test('ohne Login wird abgelehnt', async () => {
    await expect(createBackend().mutation(api.promos.claimReviewPrompt, {})).rejects.toThrow();
  });
});
