/**
 * Merkt sich lokal auf dem Gerät, womit zuletzt angemeldet wurde (Apple, Google, Passwort).
 * Liegt bewusst unter dem Präfix `cookly:` (nicht `cookly.offline.`), damit Abmelden,
 * Session-Ablauf und clearOfflineCache() den Hinweis nicht löschen. Nur Kontolöschung
 * (forgetAccountOnDevice) entfernt ihn wieder.
 */

export type AuthMethod = 'apple' | 'google' | 'password';

export type LastAuthInfo = {
  primary: AuthMethod;
  methods: AuthMethod[];
  userId?: string;
  email?: string;
  at: number;
};

type StorageLike = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

const STORAGE_KEY = 'cookly:last-auth';
const VALID_METHODS = new Set<AuthMethod>(['apple', 'google', 'password']);
const METHOD_PRIORITY: AuthMethod[] = ['apple', 'google', 'password'];

let storage: StorageLike | null = null;
try {
  storage = typeof localStorage === 'undefined' ? null : localStorage;
} catch {
  storage = null;
}

/** Nur für Tests: anderen Speicher einsetzen. */
export function setLastAuthStorage(next: StorageLike | null) {
  storage = next;
}

const isPrivateRelayEmail = (email?: string) =>
  typeof email === 'string' && email.trim().toLowerCase().endsWith('@privaterelay.appleid.com');

const cleanPasswordEmail = (email?: string) => {
  if (typeof email !== 'string') return undefined;
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@') || isPrivateRelayEmail(trimmed)) return undefined;
  return trimmed;
};

const normalizeMethods = (input: unknown): AuthMethod[] => {
  if (!Array.isArray(input)) return [];
  const result: AuthMethod[] = [];
  for (const item of input) {
    if (typeof item === 'string' && VALID_METHODS.has(item as AuthMethod) && !result.includes(item as AuthMethod)) {
      result.push(item as AuthMethod);
    }
  }
  return result;
};

export function getLastAuthInfo(): LastAuthInfo | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastAuthInfo> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const methods = normalizeMethods(parsed.methods);
    const primary = typeof parsed.primary === 'string' && VALID_METHODS.has(parsed.primary as AuthMethod)
      ? (parsed.primary as AuthMethod)
      : methods[0];
    if (!primary) return null;

    const ordered = methods.includes(primary) ? methods : [primary, ...methods];
    return {
      primary,
      methods: ordered,
      userId: typeof parsed.userId === 'string' && parsed.userId ? parsed.userId : undefined,
      email: ordered.includes('password') ? cleanPasswordEmail(parsed.email) : undefined,
      at: typeof parsed.at === 'number' && Number.isFinite(parsed.at) ? parsed.at : 0,
    };
  } catch {
    return null;
  }
}

function writeLastAuthInfo(info: LastAuthInfo) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(info));
  } catch {
    // Speicher voll oder gesperrt: Login läuft normal weiter.
  }
}

/** Erst nach erfolgreichem Login aufrufen (nie schon beim Versuch). */
export function recordLastAuthMethod(
  method: AuthMethod,
  options?: { email?: string; userId?: string; now?: number },
) {
  const prev = getLastAuthInfo();
  const sameUser = Boolean(options?.userId && prev?.userId && prev.userId === options.userId);
  const methods = sameUser && prev
    ? [method, ...prev.methods.filter((item) => item !== method)]
    : [method];

  const email = method === 'password'
    ? cleanPasswordEmail(options?.email) ?? (sameUser ? prev?.email : undefined)
    : sameUser && methods.includes('password')
      ? prev?.email
      : undefined;

  writeLastAuthInfo({
    primary: method,
    methods,
    userId: options?.userId ?? (sameUser ? prev?.userId : undefined),
    email,
    at: options?.now ?? Date.now(),
  });
}

/**
 * Einmaliger Backfill für bereits eingeloggte Konten aus authAccounts,
 * damit auch Bestandskunden beim nächsten Re-Login ihren Anbieter sehen.
 */
export function syncUserAuthMethods(
  userId: string,
  serverMethods: AuthMethod[],
  email?: string,
  now = Date.now(),
) {
  const methods = normalizeMethods(serverMethods);
  if (!userId || !methods.length) return;

  const prev = getLastAuthInfo();
  const sameUser = Boolean(prev?.userId && prev.userId === userId);
  const primary = prev && methods.includes(prev.primary)
    ? prev.primary
    : METHOD_PRIORITY.find((candidate) => methods.includes(candidate)) ?? methods[0];
  const ordered = [primary, ...methods.filter((item) => item !== primary)];

  writeLastAuthInfo({
    primary,
    methods: ordered,
    userId,
    email: ordered.includes('password') ? cleanPasswordEmail(email) ?? (sameUser ? prev?.email : undefined) : undefined,
    at: now,
  });
}

export function hasSyncedAuthMethodsForUser(userId?: string | null): boolean {
  if (!userId) return false;
  return getLastAuthInfo()?.userId === userId;
}

export function clearLastAuthMethod() {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // ignorieren
  }
}

export function authMethodLabel(method: AuthMethod): string {
  switch (method) {
    case 'apple':
      return 'Apple';
    case 'google':
      return 'Google';
    case 'password':
      return 'E-Mail & Passwort';
  }
}

export function formatAuthMethods(methods: AuthMethod[]): string {
  const labels = normalizeMethods(methods).map(authMethodLabel);
  if (labels.length <= 1) return labels[0] ?? '';
  return `${labels.slice(0, -1).join(', ')} oder ${labels.at(-1)}`;
}
