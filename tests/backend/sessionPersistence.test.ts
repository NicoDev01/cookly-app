import { exportJWK, exportPKCS8, generateKeyPair } from 'jose';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { api, internal } from '../../convex/_generated/api';
import { SESSION_DURATION_MS } from '../../convex/auth';
import { createBackend, isolateFromOutside } from './helpers';

const DAY_MS = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  const keys = await generateKeyPair('RS256', { extractable: true });
  vi.stubEnv('JWT_PRIVATE_KEY', await exportPKCS8(keys.privateKey));
  vi.stubEnv('JWKS', JSON.stringify({ keys: [await exportJWK(keys.publicKey)] }));
  vi.stubEnv('CONVEX_SITE_URL', 'https://backend.example.test');
  vi.stubEnv('SITE_URL', 'https://app.example.test');
  vi.stubEnv('RESEND_API_KEY', 'test-key');
});

beforeEach(isolateFromOutside);
afterEach(() => vi.useRealTimers());

test('neue Sessions und Refresh-Tokens laufen 10 Jahre und überleben Tag 31', async () => {
  vi.useFakeTimers();
  const t0 = Date.parse('2026-12-21T10:00:00Z');
  vi.setSystemTime(t0);

  const t = createBackend();
  const signedIn = await t.action(api.auth.signIn, {
    provider: 'password',
    params: { email: 'carina@example.test', password: 'super-secret-password', flow: 'signUp' },
  }) as { tokens?: { token: string; refreshToken: string } };
  expect(signedIn.tokens?.refreshToken).toBeTruthy();

  const state = await t.run(async (ctx) => ({
    sessions: await ctx.db.query('authSessions').collect(),
    tokens: await ctx.db.query('authRefreshTokens').collect(),
  }));
  expect(state.sessions).toHaveLength(1);
  expect(state.tokens).toHaveLength(1);
  expect(state.sessions[0].expirationTime).toBeGreaterThanOrEqual(t0 + SESSION_DURATION_MS - 1000);
  expect(state.tokens[0].expirationTime).toBeGreaterThanOrEqual(t0 + SESSION_DURATION_MS - 1000);

  // Nach 31 Tagen (früher harter Rauswurf) funktioniert der Refresh weiterhin.
  vi.setSystemTime(t0 + 31 * DAY_MS);
  const refreshed = await t.action(api.auth.signIn, {
    refreshToken: signedIn.tokens!.refreshToken,
  }) as { tokens?: { token: string; refreshToken: string } | null };
  expect(refreshed.tokens?.token).toBeTruthy();
  expect(refreshed.tokens?.refreshToken).toBeTruthy();
});

test('extendSessions verlängert aktive und abgelaufene Sessions samt Refresh-Tokens idempotent', async () => {
  const t = createBackend();
  const now = Date.now();
  const { activeSessionId, expiredSessionId, activeTokenId, usedTokenId } = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { email: 'alt@example.test' });
    const activeSessionId = await ctx.db.insert('authSessions', {
      userId,
      expirationTime: now + 10 * DAY_MS,
    });
    const expiredSessionId = await ctx.db.insert('authSessions', {
      userId,
      expirationTime: now - 5 * DAY_MS,
    });
    const activeTokenId = await ctx.db.insert('authRefreshTokens', {
      sessionId: activeSessionId,
      expirationTime: now + 10 * DAY_MS,
    });
    const usedTokenId = await ctx.db.insert('authRefreshTokens', {
      sessionId: activeSessionId,
      expirationTime: now + 10 * DAY_MS,
      firstUsedTime: now - DAY_MS,
    });
    return { activeSessionId, expiredSessionId, activeTokenId, usedTokenId };
  });

  // dryRun ändert nichts
  const dry = await t.mutation(internal.sessionMaintenance.extendSessions, { dryRun: true });
  expect(dry.dryRun).toBe(true);
  expect(dry.extendedSessions).toBe(2);
  expect(dry.extendedRefreshTokens).toBe(1);
  const stillShort = await t.run(async (ctx) => ctx.db.get(activeSessionId));
  expect(stillShort!.expirationTime).toBeLessThan(now + 30 * DAY_MS);

  // Echtlauf verlängert aktive + abgelaufene Sessions und nur unbenutzte Tokens
  const applied = await t.mutation(internal.sessionMaintenance.extendSessions, { dryRun: false });
  expect(applied.dryRun).toBe(false);
  expect(applied.extendedSessions).toBe(2);
  expect(applied.extendedRefreshTokens).toBe(1);

  const after = await t.run(async (ctx) => ({
    activeSession: await ctx.db.get(activeSessionId),
    expiredSession: await ctx.db.get(expiredSessionId),
    activeToken: await ctx.db.get(activeTokenId),
    usedToken: await ctx.db.get(usedTokenId),
  }));
  expect(after.activeSession!.expirationTime).toBeGreaterThanOrEqual(after.activeSession!._creationTime + SESSION_DURATION_MS);
  expect(after.expiredSession!.expirationTime).toBeGreaterThanOrEqual(after.expiredSession!._creationTime + SESSION_DURATION_MS);
  expect(after.activeToken!.expirationTime).toBeGreaterThanOrEqual(now + SESSION_DURATION_MS - 1000);
  expect(after.usedToken!.expirationTime).toBeLessThan(now + 30 * DAY_MS);

  // Zweiter Lauf ändert weder Sessions noch Tokens (strikt idempotent)
  const second = await t.mutation(internal.sessionMaintenance.extendSessions, { dryRun: false });
  expect(second.extendedSessions).toBe(0);
  expect(second.extendedRefreshTokens).toBe(0);
});

test('pruneOldRefreshTokens löscht alte benutzte Tokens, schützt aber aktiven Token und dessen Parent', async () => {
  const t = createBackend();
  const now = Date.now();
  const ids = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { email: 'cron@example.test' });
    const sessionId = await ctx.db.insert('authSessions', {
      userId,
      expirationTime: now + SESSION_DURATION_MS,
    });
    const oldToken = await ctx.db.insert('authRefreshTokens', {
      sessionId,
      expirationTime: now + SESSION_DURATION_MS,
      firstUsedTime: now - 45 * DAY_MS,
    });
    const recentUsedToken = await ctx.db.insert('authRefreshTokens', {
      sessionId,
      expirationTime: now + SESSION_DURATION_MS,
      firstUsedTime: now - 5 * DAY_MS,
    });
    // Direkter Parent des aktiven Tokens, selbst wenn älter als 30 Tage
    const activeParentToken = await ctx.db.insert('authRefreshTokens', {
      sessionId,
      expirationTime: now + SESSION_DURATION_MS,
      firstUsedTime: now - 40 * DAY_MS,
      parentRefreshTokenId: oldToken,
    });
    const activeToken = await ctx.db.insert('authRefreshTokens', {
      sessionId,
      expirationTime: now + SESSION_DURATION_MS,
      parentRefreshTokenId: activeParentToken,
    });
    return { oldToken, recentUsedToken, activeParentToken, activeToken };
  });

  const result = await t.mutation(internal.sessionMaintenance.pruneOldRefreshTokens, {});
  expect(result.deletedTokens).toBe(1);

  const remaining = await t.run(async (ctx) => ({
    oldToken: await ctx.db.get(ids.oldToken),
    recentUsedToken: await ctx.db.get(ids.recentUsedToken),
    activeParentToken: await ctx.db.get(ids.activeParentToken),
    activeToken: await ctx.db.get(ids.activeToken),
  }));
  expect(remaining.oldToken).toBeNull();
  expect(remaining.recentUsedToken).not.toBeNull();
  expect(remaining.activeParentToken).not.toBeNull();
  expect(remaining.activeToken).not.toBeNull();
});

test('getMyAuthProviders liefert die Anbieter des eingeloggten Kontos', async () => {
  const t = createBackend();
  expect(await t.query(api.users.getMyAuthProviders, {})).toEqual([]);

  const { userId } = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { email: 'multi@example.test' });
    await ctx.db.insert('authAccounts', { userId, provider: 'apple', providerAccountId: 'sub-1' });
    await ctx.db.insert('authAccounts', { userId, provider: 'google', providerAccountId: 'sub-2' });
    await ctx.db.insert('authAccounts', { userId, provider: 'apple', providerAccountId: 'sub-1b' });
    return { userId };
  });

  const providers = await t.withIdentity({ subject: `${userId}|session1` }).query(api.users.getMyAuthProviders, {});
  expect(providers.sort()).toEqual(['apple', 'google']);
});

test('End-to-End: nach Prune > 30 Tage funktionieren sowohl Parent-Retry als auch aktiver Refresh-Token', async () => {
  vi.useFakeTimers();
  const t0 = Date.parse('2026-12-21T10:00:00Z');
  vi.setSystemTime(t0);

  const t = createBackend();
  const signUp = await t.action(api.auth.signIn, {
    provider: 'password',
    params: { email: 'chain@example.test', password: 'super-secret-password', flow: 'signUp' },
  }) as { tokens: { refreshToken: string } };
  const token0 = signUp.tokens.refreshToken;

  // Zwei Refreshes erzeugen Kette token0 -> token1 -> token2 (aktiv)
  vi.setSystemTime(t0 + 60 * 60 * 1000);
  const r1 = await t.action(api.auth.signIn, { refreshToken: token0 }) as { tokens: { refreshToken: string } };
  const token1 = r1.tokens.refreshToken;

  vi.setSystemTime(t0 + 2 * 60 * 60 * 1000);
  const r2 = await t.action(api.auth.signIn, { refreshToken: token1 }) as { tokens: { refreshToken: string } };
  const token2 = r2.tokens.refreshToken;

  // 35 Tage später: Prune löscht token0, schützt aber token1 (Parent) und token2 (aktiv)
  vi.setSystemTime(t0 + 35 * DAY_MS);
  const pruned = await t.mutation(internal.sessionMaintenance.pruneOldRefreshTokens, {});
  expect(pruned.deletedTokens).toBe(1);
  expect(pruned.isDone).toBe(true);

  // Verlorene Antwort simulieren: Client präsentiert noch Parent token1 -> erhält aktiven token2
  const retryParent = await t.action(api.auth.signIn, { refreshToken: token1 }) as { tokens: { refreshToken: string } | null };
  expect(retryParent.tokens?.refreshToken).toBe(token2);

  // Regulärer Refresh mit token2 erzeugt neuen token3
  const r3 = await t.action(api.auth.signIn, { refreshToken: token2 }) as { tokens: { refreshToken: string } | null };
  expect(r3.tokens?.refreshToken).toBeTruthy();
  expect(r3.tokens?.refreshToken).not.toBe(token2);
});

test('pruneOldRefreshTokens räumt über mehrere Seiten per Scheduler alle Sessions auf', async () => {
  const t = createBackend();
  const now = Date.now();
  await t.run(async (ctx) => {
    for (let i = 0; i < 3; i++) {
      const userId = await ctx.db.insert('users', { email: `page${i}@example.test` });
      const sessionId = await ctx.db.insert('authSessions', { userId, expirationTime: now + SESSION_DURATION_MS });
      const old = await ctx.db.insert('authRefreshTokens', {
        sessionId,
        expirationTime: now + SESSION_DURATION_MS,
        firstUsedTime: now - 40 * DAY_MS,
      });
      const parent = await ctx.db.insert('authRefreshTokens', {
        sessionId,
        expirationTime: now + SESSION_DURATION_MS,
        firstUsedTime: now - 35 * DAY_MS,
        parentRefreshTokenId: old,
      });
      await ctx.db.insert('authRefreshTokens', {
        sessionId,
        expirationTime: now + SESSION_DURATION_MS,
        parentRefreshTokenId: parent,
      });
    }
  });

  const firstPage = await t.mutation(internal.sessionMaintenance.pruneOldRefreshTokens, { pageSize: 1 });
  expect(firstPage.deletedTokens).toBe(1);
  expect(firstPage.scheduledNext).toBe(true);

  await t.finishAllScheduledFunctions(vi.runAllTimers);

  const remaining = await t.run(async (ctx) => ctx.db.query('authRefreshTokens').collect());
  // Pro Session bleiben genau Parent + aktiver Token übrig (3 * 2 = 6).
  expect(remaining).toHaveLength(6);
});
