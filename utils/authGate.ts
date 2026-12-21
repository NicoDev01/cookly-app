export type AuthGateDecision = 'in' | 'wait' | 'out';

/**
 * Sicherheits-Timeout, falls ein frischer Token im Client liegt, der Server ihn aber
 * dauerhaft ablehnt (sonst bliebe authGate endlos auf "wait").
 */
export const AUTH_CONFIRM_TIMEOUT_MS = 15_000;

/**
 * Entscheidet, ob eine geschützte Route geöffnet, kurz abgewartet oder verlassen wird.
 * Wichtig für den Moment direkt nach signIn(): @convex-dev/auth setzt hasToken sofort,
 * während convex/react kurzzeitig { isLoading: false, isAuthenticated: false } meldet,
 * bis der WebSocket den neuen Token bestätigt hat. In diesem Fenster darf ProtectedLayout
 * nicht auf /sign-in zurückwerfen (Redirect-Schleife) und keinen Cache/Share-Token löschen.
 */
export const authGate = ({
  isLoading,
  isAuthenticated,
  hasToken,
  timedOut = false,
}: {
  isLoading: boolean;
  isAuthenticated: boolean;
  hasToken: boolean;
  timedOut?: boolean;
}): AuthGateDecision => {
  if (isAuthenticated) return 'in';
  if (isLoading) return 'wait';
  if (hasToken && !timedOut) return 'wait';
  return 'out';
};

const NON_RETURN_PREFIXES = [
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/welcome',
  '/auth-callback',
  '/onboarding',
];

/**
 * Bereinigt eine gespeicherte Zielroute für den Rücksprung nach dem Login
 * (z. B. /share-target?... oder /recipe/...). Nur interne Pfade erlaubt.
 */
export const safeReturnPath = (from: unknown, fallback = '/tabs/categories'): string => {
  if (typeof from !== 'string') return fallback;
  const trimmed = from.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
  if (trimmed === '/') return fallback;
  const pathname = trimmed.split(/[?#]/)[0];
  if (NON_RETURN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return fallback;
  }
  return trimmed;
};

let intentionalSignOutAt = 0;

/** Markiert ein bewusstes Abmelden/Kontolöschen, damit ProtectedLayout kein unerwartetes session_ended meldet. */
export const markIntentionalSignOut = (now = Date.now()) => {
  intentionalSignOutAt = now;
};

export const consumeIntentionalSignOut = (now = Date.now()): boolean => {
  const recent = intentionalSignOutAt > 0 && now - intentionalSignOutAt < 10_000;
  intentionalSignOutAt = 0;
  return recent;
};

