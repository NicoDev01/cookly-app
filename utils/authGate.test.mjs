import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { authGate, consumeIntentionalSignOut, markIntentionalSignOut, safeReturnPath } from './authGate.ts';

test('authGate waits while Convex confirms a fresh token instead of bouncing to sign-in', () => {
  // Genau dieses Fenster löste direkt nach signIn() die Redirect-Schleife aus.
  assert.equal(authGate({ isLoading: false, isAuthenticated: false, hasToken: true }), 'wait');
  assert.equal(authGate({ isLoading: true, isAuthenticated: false, hasToken: false }), 'wait');
  assert.equal(authGate({ isLoading: true, isAuthenticated: false, hasToken: true }), 'wait');
});

test('authGate allows access when authenticated and exits when unauthenticated without token or after timeout', () => {
  assert.equal(authGate({ isLoading: false, isAuthenticated: true, hasToken: true }), 'in');
  assert.equal(authGate({ isLoading: false, isAuthenticated: true, hasToken: false }), 'in');
  assert.equal(authGate({ isLoading: false, isAuthenticated: false, hasToken: false }), 'out');
  assert.equal(authGate({ isLoading: false, isAuthenticated: false, hasToken: true, timedOut: true }), 'out');
});

test('safeReturnPath allows internal app targets and rejects external or auth routes', () => {
  assert.equal(safeReturnPath('/share-target?url=https%3A%2F%2Finstagram.com%2Freel%2F1'), '/share-target?url=https%3A%2F%2Finstagram.com%2Freel%2F1');
  assert.equal(safeReturnPath('/recipe/abc123'), '/recipe/abc123');
  assert.equal(safeReturnPath('/tabs/weekly'), '/tabs/weekly');
  assert.equal(safeReturnPath('/sign-in'), '/tabs/categories');
  assert.equal(safeReturnPath('/sign-up'), '/tabs/categories');
  assert.equal(safeReturnPath('/forgot-password'), '/tabs/categories');
  assert.equal(safeReturnPath('/welcome'), '/tabs/categories');
  assert.equal(safeReturnPath('/auth-callback?code=123'), '/tabs/categories');
  assert.equal(safeReturnPath('//evil.example/phish'), '/tabs/categories');
  assert.equal(safeReturnPath('https://evil.example'), '/tabs/categories');
  assert.equal(safeReturnPath('/'), '/tabs/categories');
  assert.equal(safeReturnPath(null), '/tabs/categories');
});

test('intentional sign-out marker is consumed once and expires after 10 seconds', () => {
  markIntentionalSignOut(1_000);
  assert.equal(consumeIntentionalSignOut(2_000), true);
  assert.equal(consumeIntentionalSignOut(2_000), false);

  markIntentionalSignOut(1_000);
  assert.equal(consumeIntentionalSignOut(20_000), false);
});

test('auth flows wait for isAuthenticated instead of navigating right after signIn', () => {
  const app = readFileSync('App.tsx', 'utf8');
  const signInPage = readFileSync('pages/SignInPage.tsx', 'utf8');
  const signUpPage = readFileSync('pages/SignUpPage.tsx', 'utf8');
  const forgotPage = readFileSync('pages/ForgotPasswordPage.tsx', 'utf8');

  assert.doesNotMatch(app, /signIn\('google', \{ code \}\)[\s\S]{0,120}navigate\('\/tabs\/categories'/);
  assert.doesNotMatch(signInPage, /flow: 'signIn'[\s\S]{0,200}navigate\('\/tabs\/categories'/);
  assert.doesNotMatch(signUpPage, /flow: 'email-verification'[\s\S]{0,250}navigate\('\/onboarding'/);
  assert.doesNotMatch(forgotPage, /flow: 'reset-verification'[\s\S]{0,250}navigate\('\/tabs\/categories'/);
  assert.match(forgotPage, /if \(isAuthenticated\)\s*\{\s*navigate\('\/tabs\/categories'/);
});
