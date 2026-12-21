import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clearLastAuthMethod,
  formatAuthMethods,
  getLastAuthInfo,
  hasSyncedAuthMethodsForUser,
  recordLastAuthMethod,
  setLastAuthStorage,
  syncUserAuthMethods,
} from './lastAuthMethod.ts';
import { clearOfflineCache, rememberUser, setOfflineStorage } from '../services/offlineCache.ts';

function memoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('records last auth method and never stores Apple private relay email', () => {
  const store = memoryStorage();
  setLastAuthStorage(store);

  recordLastAuthMethod('apple', { email: '2bvr@privaterelay.appleid.com', now: 100 });
  assert.deepEqual(getLastAuthInfo(), {
    primary: 'apple',
    methods: ['apple'],
    userId: undefined,
    email: undefined,
    at: 100,
  });

  recordLastAuthMethod('password', { email: 'carina@gmx.de', now: 200 });
  assert.deepEqual(getLastAuthInfo(), {
    primary: 'password',
    methods: ['password'],
    userId: undefined,
    email: 'carina@gmx.de',
    at: 200,
  });
});

test('survives clearOfflineCache and is removed by clearLastAuthMethod', () => {
  const store = memoryStorage();
  setLastAuthStorage(store);
  setOfflineStorage(store);

  rememberUser({ _id: 'u1', onboardingCompleted: true });
  recordLastAuthMethod('apple', { userId: 'u1', now: 300 });

  clearOfflineCache();
  assert.equal(getLastAuthInfo()?.primary, 'apple');

  clearLastAuthMethod();
  assert.equal(getLastAuthInfo(), null);
});

test('syncUserAuthMethods backfills existing users and preserves primary provider', () => {
  const store = memoryStorage();
  setLastAuthStorage(store);

  syncUserAuthMethods('u1', ['password', 'google'], 'sille@gmail.com', 400);
  assert.equal(hasSyncedAuthMethodsForUser('u1'), true);
  assert.equal(hasSyncedAuthMethodsForUser('u2'), false);
  assert.deepEqual(getLastAuthInfo(), {
    primary: 'google',
    methods: ['google', 'password'],
    userId: 'u1',
    email: 'sille@gmail.com',
    at: 400,
  });
  assert.equal(formatAuthMethods(getLastAuthInfo().methods), 'Google oder E-Mail & Passwort');

  // Wenn das Gerät bereits password als primär kannte, bleibt password vorn.
  recordLastAuthMethod('password', { email: 'sille@gmail.com', userId: 'u1', now: 500 });
  syncUserAuthMethods('u1', ['google', 'password'], 'sille@gmail.com', 600);
  assert.equal(getLastAuthInfo()?.primary, 'password');
  // Kontowechsel A -> B: E-Mail von Konto A darf nie auf Konto B durchrutschen.
  syncUserAuthMethods('u2', ['password'], undefined, 700);
  assert.deepEqual(getLastAuthInfo(), {
    primary: 'password',
    methods: ['password'],
    userId: 'u2',
    email: undefined,
    at: 700,
  });
});

test('handles corrupt JSON and throwing storage gracefully', () => {
  const store = memoryStorage();
  store.setItem('cookly:last-auth', '{broken-json');
  setLastAuthStorage(store);
  assert.equal(getLastAuthInfo(), null);

  setLastAuthStorage({
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('blocked'); },
  });
  assert.doesNotThrow(() => recordLastAuthMethod('apple'));
  assert.equal(getLastAuthInfo(), null);
  assert.doesNotThrow(() => clearLastAuthMethod());
});
