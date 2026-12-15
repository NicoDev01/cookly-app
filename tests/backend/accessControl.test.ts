import { makeFunctionReference } from 'convex/server';
import { beforeEach, describe, expect, test } from 'vitest';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { createBackend, createUser, isolateFromOutside, modules, storeAsset } from './helpers';

/**
 * Nutzer B (und jemand ohne Login) ruft jede öffentliche Backend-Funktion mit den IDs von Nutzer A auf.
 * Neue Funktionen sind automatisch dabei: Die Argumente entstehen aus dem Validator der Funktion.
 */
const SECRET = 'NUR_FUER_A';
const OPERATION_ID = '11111111-1111-4111-8111-111111111111';

/** Nicht im Durchlauf, weil sie keine fremden IDs annehmen und externe Dienste oder Convex Auth selbst aufrufen. */
const SKIPPED = [
  'accountDeletion:requestDeletion',
  'auth:isAuthenticated',
  'auth:signIn',
  'auth:signOut',
  'facebook:scrapePost',
  'instagram:scrapePost',
  'recipes:generateAndStoreAiImage',
  'remoteImages:generateAndStoreAiImage',
  'tiktok:scrapePost',
  'website:scrapeWebsite',
];

type Validator =
  | { type: 'object'; value: Record<string, { fieldType: Validator; optional: boolean }> }
  | { type: 'id'; tableName: string }
  | { type: 'array'; value: Validator }
  | { type: 'union'; value: Validator[] }
  | { type: 'literal'; value: unknown }
  | { type: 'string' | 'number' | 'boolean' | 'null' | 'any' };
type PublicFunction = { name: string; kind: 'query' | 'mutation' | 'action'; args: Validator };

async function loadPublicFunctions() {
  const found: PublicFunction[] = [];
  for (const [path, load] of Object.entries(modules)) {
    if (path.includes('/_generated/') || path.endsWith('.d.ts')) continue;
    for (const [name, fn] of Object.entries((await load()) as Record<string, any>)) {
      if (!fn?.isPublic || fn.isHttp) continue;
      found.push({
        name: `${path.replace(/^.*\/convex\//, '').replace(/\.[jt]s$/, '')}:${name}`,
        kind: fn.isQuery ? 'query' : fn.isMutation ? 'mutation' : 'action',
        args: JSON.parse(fn.exportArgs()),
      });
    }
  }
  return found;
}

function stringFor(field: string) {
  if (/operationId/i.test(field)) return OPERATION_ID;
  if (/startDate/i.test(field)) return '2026-12-14';
  if (/endDate/i.test(field)) return '2026-12-20';
  if (/date/i.test(field)) return '2026-12-15';
  if (/url/i.test(field)) return `https://example.test/${SECRET}`;
  if (field === 'deviceId') return 'device-a';
  return SECRET.slice(0, 3); // als Suchtext ein Treffer, als Echo in der Antwort aber kein Fund
}

function buildArgs(validator: Validator, ids: Record<string, string>, withOptional: boolean, field = ''): unknown {
  switch (validator.type) {
    case 'object':
      return Object.fromEntries(Object.entries(validator.value)
        .filter(([, entry]) => withOptional || !entry.optional)
        .map(([key, entry]) => [key, buildArgs(entry.fieldType, ids, withOptional, key)]));
    case 'id':
      if (!ids[validator.tableName]) throw new Error(`Testdaten von Nutzer A für Tabelle "${validator.tableName}" in seed() ergänzen`);
      return ids[validator.tableName];
    case 'array': return [buildArgs(validator.value, ids, withOptional, field)];
    case 'union': return buildArgs(validator.value[0], ids, withOptional, field);
    case 'literal': return validator.value;
    case 'string': return stringFor(field);
    case 'number': return 1;
    case 'boolean': return true;
    case 'null': return null;
    default: return {};
  }
}

const OWNED_TABLES = [
  'recipes', 'shoppingItems', 'weeklyMeals', 'categories', 'categoryStats',
  'storageAssets', 'importOperations', 'pushDevices', 'shareTokens',
] as const;

/** Zwei Nutzer; A besitzt in jeder Nutzertabelle etwas, B nichts. */
async function seed() {
  const t = createBackend();
  const a = await createUser(t, `a-${SECRET}`);
  const b = await createUser(t, 'b');
  const image = await storeAsset(t, a.id, 'recipe_image', 'claimed');
  const scan = await storeAsset(t, a.id, 'photo_scan');
  const rows = await t.run(async (ctx) => {
    const now = Date.now();
    const times = { createdAt: now, updatedAt: now };
    const recipes = await ctx.db.insert('recipes', {
      userId: a.id, title: SECRET, category: SECRET, prepTimeMinutes: 1, difficulty: 'Einfach', portions: 1,
      ingredients: [{ name: SECRET, checked: false }], instructions: [{ text: SECRET }], isFavorite: true,
      imageStorageId: image, sourceUrl: `https://example.test/${SECRET}`, ...times,
    });
    const shoppingItems = await ctx.db.insert('shoppingItems', {
      userId: a.id, name: SECRET, normalizedName: SECRET, key: SECRET, checked: false, recipeId: recipes, createdAt: now,
    });
    const weeklyMeals = await ctx.db.insert('weeklyMeals', { userId: a.id, recipeId: recipes, date: '2026-12-15', scope: 'day', ...times });
    await ctx.db.insert('categories', { userId: a.id, name: SECRET, icon: 'restaurant', color: '#fff', order: 1, isActive: true, imageStorageId: image });
    await ctx.db.insert('categoryStats', { userId: a.id, category: SECRET, count: 1 });
    await ctx.db.insert('importOperations', {
      userId: a.id, operationId: OPERATION_ID, provider: 'photo_scan', feature: 'photo_scans', status: 'succeeded',
      resultDraft: { title: SECRET }, expiresAt: now + 3_600_000, ...times,
    });
    await ctx.db.insert('pushDevices', { userId: a.id, token: 'token-a', platform: 'ios', deviceId: 'device-a', enabled: true, lastSeenAt: now, ...times });
    const campaigns = await ctx.db.insert('campaigns', {
      name: 'c', channel: 'in_app', format: 'card', status: 'draft', title: 't', body: 'b', placement: 'p', priority: 1, frequencyCap: 1, ...times,
    });
    return { recipes, shoppingItems, weeklyMeals, campaigns };
  });
  const dataOfA = () => t.run(async (ctx) => {
    const tables = await Promise.all(OWNED_TABLES.map(async (table) =>
      (await ctx.db.query(table).collect()).filter((row) => row.userId === a.id)));
    const files = await Promise.all([image, scan].map(async (id) => (await ctx.storage.getUrl(id)) !== null));
    return JSON.stringify([await ctx.db.get(a.id), tables, files]);
  });
  return { t, a, b, dataOfA, idSets: [{ ...rows, _storage: image }, { ...rows, _storage: scan }] };
}

async function attempt(caller: 'a' | 'b' | 'anonymous', fn: PublicFunction, storage: 0 | 1, withOptional: boolean) {
  const { t, a, b, dataOfA, idSets } = await seed();
  const before = await dataOfA();
  const client = caller === 'anonymous' ? t : caller === 'a' ? a.as : b.as;
  let result: unknown = null;
  let error = '';
  try {
    result = await (client[fn.kind] as any)(makeFunctionReference(fn.name), buildArgs(fn.args, idSets[storage], withOptional));
  } catch (cause) {
    error = cause instanceof Error ? cause.message : String(cause);
  }
  return { reads: JSON.stringify(result ?? null).includes(SECRET), changes: (await dataOfA()) !== before, error };
}

beforeEach(isolateFromOutside);

describe('Fremde Daten', () => {
  test('keine öffentliche Funktion gibt B oder Anonymen Daten von A oder verändert sie', async () => {
    const functions = await loadPublicFunctions();
    expect(SKIPPED.filter((name) => !functions.some((fn) => fn.name === name)), 'SKIPPED ist veraltet').toEqual([]);
    const checked = functions.filter((fn) => !SKIPPED.includes(fn.name));
    expect(checked.length).toBeGreaterThan(90);

    const violations: string[] = [];
    for (const fn of checked) {
      const usesFiles = JSON.stringify(fn.args).includes('"_storage"');
      for (const caller of ['b', 'anonymous'] as const) {
        for (const storage of usesFiles ? [0, 1] as const : [0] as const) {
          for (const withOptional of [true, false]) {
            const { reads, changes, error } = await attempt(caller, fn, storage, withOptional);
            if (reads) violations.push(`${fn.name}: ${caller} liest Daten von A`);
            if (changes) violations.push(`${fn.name}: ${caller} verändert Daten von A`);
            // Sonst käme der Aufruf nie bis zur Zugriffsprüfung.
            if (/validator/i.test(error)) violations.push(`${fn.name}: Testargumente ungültig (${error.slice(0, 120)})`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  }, 120_000);

  test('Gegenprobe: A selbst erreicht seine Daten mit denselben Argumenten', async () => {
    const functions = new Map((await loadPublicFunctions()).map((fn) => [fn.name, fn]));
    for (const name of ['recipes:get', 'recipes:listPreviews', 'shopping:getShoppingList', 'weekly:getWeek', 'importOperations:get']) {
      expect((await attempt('a', functions.get(name)!, 0, true)).reads, name).toBe(true);
    }
    for (const name of ['recipes:update', 'recipes:deleteRecipe', 'shopping:removeShoppingItem', 'weekly:removeMeal']) {
      expect((await attempt('a', functions.get(name)!, 0, true)).changes, name).toBe(true);
    }
  });
});

describe('Fremde Bilder und Importe', () => {
  const recipe = { title: 'T', category: 'C', prepTimeMinutes: 1, difficulty: 'Einfach' as const, portions: 1, ingredients: [{ name: 'n' }], instructions: [{ text: 't' }] };
  const scanArgs = (sourceAssetId: Id<'_storage'>) => ({ operationId: crypto.randomUUID(), provider: 'photo_scan' as const, sourceAssetId });

  test('B kann ein Bild von A nicht in eigene Rezepte übernehmen', async () => {
    const t = createBackend();
    const a = await createUser(t, 'a');
    const b = await createUser(t, 'b');
    const image = await storeAsset(t, a.id, 'recipe_image');
    const ownRecipe = await b.as.mutation(api.recipes.create, recipe);
    await expect(b.as.mutation(api.recipes.create, { ...recipe, imageStorageId: image })).rejects.toThrow('STORAGE_NOT_OWNED');
    await expect(b.as.mutation(api.recipes.update, { id: ownRecipe, imageStorageId: image })).rejects.toThrow('STORAGE_NOT_OWNED');
    await expect(a.as.mutation(api.recipes.create, { ...recipe, imageStorageId: image })).resolves.toBeTruthy();
  });

  test('B kann ein Scan-Foto von A nicht auswerten', async () => {
    const t = createBackend();
    const a = await createUser(t, 'a');
    const b = await createUser(t, 'b');
    const scan = await storeAsset(t, a.id, 'photo_scan');
    await expect(b.as.mutation(api.importOperations.startImport, scanArgs(scan))).rejects.toThrow('STORAGE_NOT_OWNED');
    await expect(a.as.mutation(api.importOperations.startImport, scanArgs(scan))).resolves.toMatchObject({ status: 'reserved' });
  });

  test('Teilen-Menü: Der Token von B liest keinen Import von A', async () => {
    const t = createBackend();
    const a = await createUser(t, 'a');
    const b = await createUser(t, 'b');
    const recipeId = await a.as.mutation(api.recipes.create, { ...recipe, title: SECRET });
    await t.run((ctx) => ctx.db.insert('importOperations', {
      userId: a.id, operationId: OPERATION_ID, provider: 'website', feature: 'link_imports', status: 'succeeded',
      resultRecipeId: recipeId, createdAt: 1, updatedAt: 1, expiresAt: Date.now() + 3_600_000,
    }));
    const path = `/share/import?operationId=${OPERATION_ID}`;
    const fetchAs = async (user: typeof a) => {
      const { token } = await user.as.mutation(api.shareTokens.issue, { installationId: crypto.randomUUID() });
      return await t.fetch(path, { headers: { authorization: `Bearer ${token}` } });
    };
    expect((await fetchAs(b)).status).toBe(404);
    const own = await fetchAs(a);
    expect(own.status).toBe(200);
    expect(await own.text()).toContain(SECRET);
    expect((await t.fetch(path)).status).toBe(401);
  });

  test('Admin-Routen sind ohne Admin-Token gesperrt', async () => {
    const t = createBackend();
    for (const path of ['/admin/snapshot', '/admin/users', '/admin/user?billingUserId=billing-a']) {
      expect((await t.fetch(path)).status, path).toBe(401);
    }
  });
});
