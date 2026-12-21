import test from 'node:test';
import assert from 'node:assert/strict';

import { rootRedirectTarget } from './rootRedirect.ts';

test('cold start with a remembered login opens the tabs while Convex still checks it', () => {
  // Sonst bleibt der Bildschirm nach dem Splash leer, bis der Server antwortet; offline für immer.
  assert.equal(rootRedirectTarget({ isLoading: true, isAuthenticated: false, hasCachedSession: true }), 'tabs');
});

test('cold start without a remembered login waits for Convex', () => {
  assert.equal(rootRedirectTarget({ isLoading: true, isAuthenticated: false, hasCachedSession: false }), 'wait');
});

test('the server answer decides once it is there', () => {
  assert.equal(rootRedirectTarget({ isLoading: false, isAuthenticated: true, hasCachedSession: false }), 'tabs');
  assert.equal(rootRedirectTarget({ isLoading: false, isAuthenticated: false, hasCachedSession: true }), 'loggedOut');
  assert.equal(rootRedirectTarget({ isLoading: false, isAuthenticated: false, hasCachedSession: false, hasToken: true }), 'wait');
  assert.equal(rootRedirectTarget({ isLoading: false, isAuthenticated: false, hasCachedSession: true, hasToken: true }), 'tabs');
});
