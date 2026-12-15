import { exportJWK, exportPKCS8, generateKeyPair } from 'jose';
import { beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { api } from '../../convex/_generated/api';
import { createBackend, isolateFromOutside, type Backend } from './helpers';

const email = 'nutzer@example.test';
const password = 'richtiges-passwort';

beforeAll(async () => {
  const keys = await generateKeyPair('RS256', { extractable: true });
  vi.stubEnv('JWT_PRIVATE_KEY', await exportPKCS8(keys.privateKey));
  vi.stubEnv('JWKS', JSON.stringify({ keys: [await exportJWK(keys.publicKey)] }));
  vi.stubEnv('CONVEX_SITE_URL', 'https://backend.example.test');
  vi.stubEnv('SITE_URL', 'https://app.example.test');
  vi.stubEnv('RESEND_API_KEY', 'test-key');
});
beforeEach(isolateFromOutside);

async function signsIn(t: Backend, params: Record<string, string>) {
  try {
    const result = await t.action(api.auth.signIn, { provider: 'password', params });
    return Boolean((result as { tokens?: unknown }).tokens);
  } catch {
    return false;
  }
}

// GHSA-8294-qrgq-r2pw: Vor @convex-dev/auth 0.0.99 galt die Sperre nur für flow "signIn".
test.each(['signIn', 'signUp'])('nach vielen falschen Passwörtern ist das Konto gesperrt (%s)', async (flow) => {
  const t = createBackend();
  expect(await signsIn(t, { email, password, flow: 'signUp' })).toBe(true);
  for (let i = 0; i < 15; i++) expect(await signsIn(t, { email, password: `falsch-${i}-xx`, flow })).toBe(false);
  expect(await signsIn(t, { email, password, flow })).toBe(false);
});

test('Anmelden klappt mit richtigem Passwort, eine zweite Registrierung mit falschem nicht', async () => {
  const t = createBackend();
  expect(await signsIn(t, { email, password, flow: 'signUp' })).toBe(true);
  expect(await signsIn(t, { email, password, flow: 'signIn' })).toBe(true);
  expect(await signsIn(t, { email, password: 'anderes-passwort', flow: 'signUp' })).toBe(false);
});

/** Fordert wie ForgotPasswordPage einen Code an und liest ihn aus der (abgefangenen) Mail. */
async function requestResetCode(t: Backend) {
  const mails: { to: string[]; subject: string }[] = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    mails.push(JSON.parse(String(init.body)));
    return new Response('{}', { status: 200 });
  });
  await t.action(api.auth.signIn, { provider: 'password', params: { email, flow: 'reset' } });
  expect(mails).toHaveLength(1);
  expect(mails[0].to).toEqual([email]);
  return mails[0].subject.match(/\d{8}/)![0];
}
const otherCode = (code: string, i: number) => String((Number(code) + i + 1) % 100_000_000).padStart(8, '0');

test('Passwort vergessen: Der Code aus der Mail setzt das neue Passwort', async () => {
  const t = createBackend();
  await signsIn(t, { email, password, flow: 'signUp' });
  const code = await requestResetCode(t);
  const reset = { email, newPassword: 'neues-passwort', flow: 'reset-verification' };
  expect(await signsIn(t, { ...reset, code: otherCode(code, 0) })).toBe(false);
  expect(await signsIn(t, { ...reset, code })).toBe(true);
  expect(await signsIn(t, { email, password, flow: 'signIn' })).toBe(false);
  expect(await signsIn(t, { email, password: 'neues-passwort', flow: 'signIn' })).toBe(true);
});

test('Passwort vergessen: Nach vielen falschen Codes gilt auch der richtige nicht mehr', async () => {
  const t = createBackend();
  await signsIn(t, { email, password, flow: 'signUp' });
  const code = await requestResetCode(t);
  const reset = { email, newPassword: 'neues-passwort', flow: 'reset-verification' };
  for (let i = 0; i < 15; i++) await signsIn(t, { ...reset, code: otherCode(code, i) });
  expect(await signsIn(t, { ...reset, code })).toBe(false);
});
