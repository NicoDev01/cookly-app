import { describe, expect, test } from 'vitest';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { type Backend, createBackend, createUser } from './helpers';

async function seedRecipes(t: Backend, userId: Id<'users'>, count: number): Promise<Id<'recipes'>[]> {
  return await t.run(async (ctx) => {
    const ids: Id<'recipes'>[] = [];
    const now = Date.now();
    for (let i = 0; i < count; i++) {
      const id = await ctx.db.insert('recipes', {
        userId,
        title: `Testrezept ${i + 1}`,
        category: 'Pasta',
        prepTimeMinutes: 20,
        difficulty: 'Einfach',
        portions: 2,
        ingredients: [{ name: 'Lachsfilet', amount: '300 g', checked: false }],
        instructions: [{ text: 'Braten.' }],
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
      });
      ids.push(id);
    }
    if (count > 0) {
      await ctx.db.insert('categoryStats', { userId, category: 'Pasta', count });
    }
    return ids;
  });
}

describe('Kochbuch-Start (COOK-38 + G2)', () => {
  test('Neues Konto mit 1 Rezept sieht die Start-Card und bekommt je Schritt +1 Bonus-Import', async () => {
    const t = createBackend();
    await t.run(async (ctx) => { await ctx.db.insert('importRollout', { newAccountLimit: 30 }); });
    const nico = await createUser(t, 'nico');
    const [recipeId] = await seedRecipes(t, nico.id as Id<'users'>, 1);

    const before = await nico.as.query(api.promos.getStartGuide, {});
    expect(before).toEqual({
      visible: true,
      isPro: false,
      importLimit: 30,
      steps: { shopping: false, weekly: false, cook: false },
    });

    // Schritt 1: Zutat auf Einkaufsliste -> +1 Bonus-Import automatisch in derselben Mutation
    await nico.as.mutation(api.shopping.toggleShoppingItemByDetails, {
      name: 'Lachsfilet',
      amount: '300 g',
      recipeId,
    });
    const afterShop = await nico.as.query(api.promos.getStartGuide, {});
    expect(afterShop.steps).toEqual({ shopping: true, weekly: false, cook: false });
    expect(afterShop.importLimit).toBe(31);

    // Doppeltes Hinzufügen/Abwählen bucht keinen zweiten Bonus
    await nico.as.mutation(api.shopping.toggleShoppingItemByDetails, {
      name: 'Sesam',
      amount: '1 EL',
      recipeId,
    });
    expect((await nico.as.query(api.promos.getStartGuide, {})).importLimit).toBe(31);

    // Schritt 2: Wochenplan -> +1 Bonus-Import
    await nico.as.mutation(api.weekly.addMeal, { recipeId, date: '2026-12-30', scope: 'day' });
    const afterWeek = await nico.as.query(api.promos.getStartGuide, {});
    expect(afterWeek.steps).toEqual({ shopping: true, weekly: true, cook: false });
    expect(afterWeek.importLimit).toBe(32);

    // Schritt 3: Kochmodus geöffnet -> +1 Bonus-Import (idempotent)
    expect(await nico.as.mutation(api.promos.completeStartGuideStep, { step: 'cook' }))
      .toEqual({ newlyCompleted: true, granted: true, amount: 1, newLimit: 33 });
    expect(await nico.as.mutation(api.promos.completeStartGuideStep, { step: 'cook' }))
      .toEqual({ newlyCompleted: false, granted: false, amount: 0, newLimit: null });

    const done = await nico.as.query(api.promos.getStartGuide, {});
    expect(done).toEqual({
      visible: true,
      isPro: false,
      importLimit: 33,
      steps: { shopping: true, weekly: true, cook: true },
    });

    // Schließen blendet dauerhaft aus
    await nico.as.mutation(api.promos.dismissStartGuide, {});
    expect((await nico.as.query(api.promos.getStartGuide, {})).visible).toBe(false);
  });

  test('Bestehende Konten mit 3+ Rezepten sehen die Karte nicht und erhalten keine stillen Boni', async () => {
    const t = createBackend();
    await t.run(async (ctx) => { await ctx.db.insert('importRollout', { newAccountLimit: 30 }); });
    const veteran = await createUser(t, 'veteran');
    const [recipeId] = await seedRecipes(t, veteran.id as Id<'users'>, 3);

    expect((await veteran.as.query(api.promos.getStartGuide, {})).visible).toBe(false);

    await veteran.as.mutation(api.shopping.toggleShoppingItemByDetails, { name: 'Lachsfilet', recipeId });
    const grants = await t.run(async (ctx) => await ctx.db.query('importGrants').collect());
    expect(grants).toHaveLength(0);
  });

  test('Wegklicken verhindert spätere Gutschriften', async () => {
    const t = createBackend();
    await t.run(async (ctx) => { await ctx.db.insert('importRollout', { newAccountLimit: 30 }); });
    const sara = await createUser(t, 'sara');
    const [recipeId] = await seedRecipes(t, sara.id as Id<'users'>, 1);

    await sara.as.mutation(api.promos.dismissStartGuide, {});
    expect((await sara.as.query(api.promos.getStartGuide, {})).visible).toBe(false);

    await sara.as.mutation(api.weekly.addMeal, { recipeId, date: '2026-12-30', scope: 'day' });
    expect(await sara.as.mutation(api.promos.completeStartGuideStep, { step: 'cook' }))
      .toEqual({ newlyCompleted: false, granted: false, amount: 0, newLimit: null });

    const grants = await t.run(async (ctx) => await ctx.db.query('importGrants').collect());
    expect(grants).toHaveLength(0);
  });

  test('Einmal gestarteter Guide bleibt sichtbar, auch wenn inzwischen ein drittes Rezept dazukommt', async () => {
    const t = createBackend();
    await t.run(async (ctx) => { await ctx.db.insert('importRollout', { newAccountLimit: 30 }); });
    const leo = await createUser(t, 'leo');
    const [recipeId] = await seedRecipes(t, leo.id as Id<'users'>, 1);

    await leo.as.mutation(api.shopping.toggleShoppingItemByDetails, { name: 'Lachsfilet', recipeId });
    await seedRecipes(t, leo.id as Id<'users'>, 3);

    const state = await leo.as.query(api.promos.getStartGuide, {});
    expect(state.visible).toBe(true);
    expect(state.steps.shopping).toBe(true);
    expect(state.steps.weekly).toBe(false);
  });

  test('Pro-Konten bekommen keine Bonus-Imports, können die Tipps aber abschließen', async () => {
    const t = createBackend();
    const pro = await createUser(t, 'pro');
    await t.run(async (ctx) => {
      await ctx.db.patch(pro.id as Id<'users'>, { subscription: 'pro_yearly', subscriptionStatus: 'active' });
    });
    await seedRecipes(t, pro.id as Id<'users'>, 1);

    const state = await pro.as.query(api.promos.getStartGuide, {});
    expect(state.visible).toBe(true);
    expect(state.isPro).toBe(true);
    expect(state.importLimit).toBeNull();

    expect(await pro.as.mutation(api.promos.completeStartGuideStep, { step: 'cook' }))
      .toEqual({ newlyCompleted: true, granted: false, amount: 0, newLimit: null });
    const grants = await t.run(async (ctx) => await ctx.db.query('importGrants').collect());
    expect(grants).toHaveLength(0);
  });
});
