import { convexTest } from 'convex-test';
import { vi } from 'vitest';
import type { Id } from '../../convex/_generated/dataModel';
import schema from '../../convex/schema';

export const modules = import.meta.glob('../../convex/**/*.*s');

/** Kein Test darf echte Dienste aufrufen; geplante Jobs (Scheduler nutzt setTimeout) bleiben liegen. */
export function isolateFromOutside() {
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  vi.stubGlobal('fetch', async () => {
    throw new Error('NETWORK_BLOCKED');
  });
  for (const method of ['debug', 'info', 'log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => {});
}

export const createBackend = () => convexTest(schema, modules);
export type Backend = ReturnType<typeof createBackend>;

export async function createUser(t: Backend, name: string) {
  const id = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { name, email: `${name}@example.test`, subscription: 'free', billingUserId: `billing-${name}` });
    await ctx.db.patch(userId, { authUserId: userId });
    return userId;
  });
  // Convex Auth: subject = "<userId>|<sessionId>"
  return { id, as: t.withIdentity({ subject: `${id}|session-${name}` }) };
}

export async function storeAsset(
  t: Backend,
  userId: Id<'users'>,
  purpose: 'recipe_image' | 'photo_scan',
  state: 'pending' | 'claimed' = 'pending',
) {
  return await t.run(async (ctx) => {
    const now = Date.now();
    const storageId = await ctx.storage.store(new Blob(['bild'], { type: 'image/png' }));
    await ctx.db.insert('storageAssets', {
      storageId, userId, purpose, state, contentType: 'image/png', sizeBytes: 4, createdAt: now, expiresAt: now + 3_600_000,
    });
    return storageId;
  });
}
