// Reine Logik für den täglichen Betriebs-Digest (ohne Convex-Imports, damit testbar).

export type DigestData = {
  windowStart: number;
  windowEnd: number;
  users: { total: number; new: number; active: number };
  subscriptions: {
    activeByProvider: Record<string, number>;
    purchases: number;
    cancellations: number;
    expirations: number;
  };
  imports: { started: number; succeeded: number; failed: number; errors?: ImportErrorGroup[] };
  /** Unerwartete Abmeldungen, fehlgeschlagene Logins und Passwort-Resets, zusammengefasst nach Ursache und App-Version. */
  authEvents?: AuthEventGroup[];
  /** Davon über das Teilen-Overlay (iOS-Share-Extension) gestartet. */
  shareExtension?: { started: number; succeeded: number; failed: number };
  /** Erfolgreiche Imports je Anbieter: wie viele über Schnellweg oder Cache liefen, Median-Dauer. */
  importPaths?: Array<{ provider: string; succeeded: number; fast: number; cache: number; medianMs?: number }>;
  providerUsage: Array<{ provider: string; day: string; used: number; limit: number }>;
  integrationFailures: Array<{ provider: string; count: number; lastError: string }>;
  failedAccountDeletions: Array<{ code: string; count: number }>;
  /** Nur montags. */
  weekly?: { internalFiltered: boolean; last7d: NewUserStages; last30d: NewUserStages };
};

export type ImportErrorGroup = { provider: string; code: string; count: number; detail?: string };
export type AuthEventGroup = { name: string; reason: string; platform: string; appVersion: string; count: number };
/** Neue Nutzer nach der letzten Stufe, die sie erreicht haben; die vier Stufen ergeben zusammen `total`. */
export type NewUserStages = { total: number; noOnboarding: number; noRecipe: number; noPlanning: number; planned: number };
/** `step`: was jetzt zu tun ist. */
export type DigestWarning = { text: string; step: string };

export const DIGEST_HOUR_BERLIN = 8;
const IMPORT_FAILURE_THRESHOLD = 0.2;
const IMPORT_MIN_FINISHED = 5;
const PROVIDER_USAGE_THRESHOLD = 0.8;
const FAST_PATH_PROVIDERS = new Set(["instagram", "tiktok"]);
const FAST_PATH_MIN_IMPORTS = 3;
const FAST_PATH_MIN_SHARE = 0.5;
const SIGNIN_FAILED_THRESHOLD = 3;
const PASSWORD_RESET_THRESHOLD = 2;

export const AUTH_PROBLEM_EVENTS = ["session_ended", "signin_failed", "password_reset_started"] as const;

const IMPORT_ERROR_STEPS: Record<string, string> = {
  API_UNAVAILABLE: "Apify, Jina oder Gemini hat nicht geantwortet: Status und Guthaben dort prüfen, dann Convex-Logs.",
  PROVIDER_BUDGET_EXHAUSTED: "Tagesbudget ist aufgebraucht: siehe „Externe Dienste“, bei echtem Bedarf PROVIDER_DAILY_LIMIT_<DIENST> in Convex erhöhen.",
  NO_RECIPE_CONTENT: "Einzelne Beiträge ohne Rezepttext sind normal. Bei Häufung selbst einen Beitrag importieren und prüfen, ob der Text ankommt.",
  POST_UNAVAILABLE: "Beiträge sind privat oder gelöscht: nichts zu tun, außer es trifft plötzlich viele.",
};
const DEFAULT_IMPORT_STEP = "Fehlertext unten lesen und in den Convex-Logs nach importOperations suchen.";

const JOB_STEPS: Record<string, string> = {
  resend: "Mail kam nicht an: in Resend unter Logs die Ursache ansehen (Domain, Schlüssel, Limit).",
  posthog: "POSTHOG_PROJECT_KEY und POSTHOG_HOST in Convex prüfen.",
  fcm: "FCM_PROJECT_ID und FCM_SERVICE_ACCOUNT_JSON in Convex prüfen.",
};
const DEFAULT_JOB_STEP = "In Convex unter Data → integrationJobs die Zeilen mit status „failed“ ansehen.";

const DELETION_STEPS: Record<string, string> = {
  BILLING_CLEANUP_FAILED: "Stripe-Kunden im Stripe-Dashboard prüfen. Danach in Convex unter accountDeletionRequests nachsehen, ob die Löschung noch offen ist.",
};
const DEFAULT_DELETION_STEP = "Convex-Logs zu accountDeletion ansehen und unter accountDeletionRequests prüfen, ob die Löschung noch offen ist.";

const SESSION_ENDED: Record<string, { label: string; step: string }> = {
  server_rejected: {
    label: "Server hat die Sitzung abgelehnt",
    step: "In PostHog über das Event session_ended den Nutzer finden, dann letzte Änderungen an convex/auth.ts und die Convex-Logs zur Uhrzeit prüfen.",
  },
  confirm_timeout: {
    label: "Server hat den Login nicht rechtzeitig bestätigt",
    step: "Convex-Status und Convex-Logs zur Uhrzeit prüfen. Den Nutzer findest du in PostHog über das Event session_ended.",
  },
};

const lastSundayUtc = (year: number, month: number) => {
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  return lastDay.getUTCDate() - lastDay.getUTCDay();
};

// EU-Sommerzeit: letzter Sonntag im März 01:00 UTC bis letzter Sonntag im Oktober 01:00 UTC.
export function berlinOffsetHours(now: number) {
  const year = new Date(now).getUTCFullYear();
  const start = Date.UTC(year, 2, lastSundayUtc(year, 2), 1);
  const end = Date.UTC(year, 9, lastSundayUtc(year, 9), 1);
  return now >= start && now < end ? 2 : 1;
}

export function berlinTime(now: number) {
  const local = new Date(now + berlinOffsetHours(now) * 3_600_000);
  return { date: local.toISOString().slice(0, 10), hour: local.getUTCHours(), weekday: local.getUTCDay() };
}

export const isDigestHour = (now: number) => berlinTime(now).hour === DIGEST_HOUR_BERLIN;
/** Montags kommt der Wochenblock dazu. */
export const isWeeklyDigestDay = (now: number) => berlinTime(now).weekday === 1;

export function digestWarnings(data: DigestData): DigestWarning[] {
  const warnings: DigestWarning[] = [];
  const warn = (text: string, step: string) => warnings.push({ text, step });

  // Jede Meldung zählt: Die App sendet session_ended nur, wenn niemand selbst auf „Abmelden“ getippt hat.
  const auth = data.authEvents ?? [];
  for (const [reason, count] of sumBy(auth.filter((event) => event.name === "session_ended"), (event) => event.reason)) {
    const known = SESSION_ENDED[reason] ?? { ...SESSION_ENDED.server_rejected, label: reason };
    warn(`${count}× unerwartet abgemeldet: ${known.label}${authContext(auth, "session_ended", reason)}`, known.step);
  }
  const signinFailed = countAuth(auth, "signin_failed");
  if (signinFailed >= SIGNIN_FAILED_THRESHOLD) {
    warn(`${signinFailed} fehlgeschlagene Logins${authContext(auth, "signin_failed")}`,
      "In PostHog das Event signin_failed ansehen: Scheitert dieselbe Person mehrfach, gehört ihr Konto oft zu Google oder Apple.");
  }
  const resets = countAuth(auth, "password_reset_started");
  if (resets >= PASSWORD_RESET_THRESHOLD) {
    warn(`${resets} Passwort-Resets angefordert${authContext(auth, "password_reset_started")}`,
      "In Resend unter Logs prüfen, ob die Codes zugestellt wurden. Kam keiner an, nutzt die Person vermutlich Google oder Apple.");
  }

  const finished = data.imports.succeeded + data.imports.failed;
  if (finished >= IMPORT_MIN_FINISHED && data.imports.failed / finished > IMPORT_FAILURE_THRESHOLD) {
    const topCode = [...sumBy(data.imports.errors ?? [], (error) => error.code)].sort((a, b) => b[1] - a[1])[0]?.[0];
    warn(`Import-Fehlerquote ${percent(data.imports.failed / finished)} (${data.imports.failed} von ${finished})`,
      (topCode && IMPORT_ERROR_STEPS[topCode]) || DEFAULT_IMPORT_STEP);
  }
  for (const path of data.importPaths ?? []) {
    if (!FAST_PATH_PROVIDERS.has(path.provider)) continue;
    const scraped = path.succeeded - path.cache;
    if (scraped >= FAST_PATH_MIN_IMPORTS && path.fast / scraped < FAST_PATH_MIN_SHARE) {
      warn(`${path.provider}: Schnellweg nur bei ${path.fast} von ${scraped} Imports (${percent(path.fast / scraped)}), Rest über Apify`,
        `Importe laufen weiter, aber langsamer. Prüfen, ob sich das Seitenformat geändert hat: convex/lib/${path.provider}Content.ts.`);
    }
  }
  for (const usage of data.providerUsage) {
    if (usage.used / usage.limit > PROVIDER_USAGE_THRESHOLD) {
      warn(`${usage.provider}: Tagesbudget zu ${percent(usage.used / usage.limit)} verbraucht (${usage.used}/${usage.limit})`,
        `Prüfen, ob der Verbrauch von echten Importen kommt. Wenn ja, PROVIDER_DAILY_LIMIT_${usage.provider.toUpperCase()} in Convex erhöhen.`);
    }
  }
  for (const failure of data.integrationFailures) {
    warn(`${failure.provider}: ${failure.count} fehlgeschlagene Jobs – ${failure.lastError}`, JOB_STEPS[failure.provider] ?? DEFAULT_JOB_STEP);
  }
  for (const { code, count } of data.failedAccountDeletions) {
    warn(`${count} fehlgeschlagene Kontolöschung(en) – ${code}`, DELETION_STEPS[code] ?? DEFAULT_DELETION_STEP);
  }
  return warnings;
}

/** Einzelfälle unterhalb der Warnschwellen und die Aufschlüsselung der Import-Fehler. */
export function digestHints(data: DigestData): string[] {
  const auth = data.authEvents ?? [];
  const hints = (data.imports.errors ?? []).map((error) =>
    `Import ${error.provider}: ${error.code} (${error.count}×)${error.detail ? ` – ${error.detail}` : ""}`);
  const signinFailed = countAuth(auth, "signin_failed");
  if (signinFailed > 0 && signinFailed < SIGNIN_FAILED_THRESHOLD) {
    hints.push(`${signinFailed}× Login fehlgeschlagen${authContext(auth, "signin_failed")}`);
  }
  const resets = countAuth(auth, "password_reset_started");
  if (resets > 0 && resets < PASSWORD_RESET_THRESHOLD) {
    hints.push(`${resets}× Passwort-Reset angefordert${authContext(auth, "password_reset_started")}`);
  }
  return hints;
}

function sumBy<T extends { count: number }>(rows: T[], key: (row: T) => string) {
  const sums = new Map<string, number>();
  for (const row of rows) sums.set(key(row), (sums.get(key(row)) ?? 0) + row.count);
  return sums;
}

const countAuth = (events: AuthEventGroup[], name: string) =>
  events.filter((event) => event.name === name).reduce((sum, event) => sum + event.count, 0);

/** „ (password, ios 1.6.0; apple, ios 1.6.0)“; ohne `reason` steht die Ursache mit in der Klammer. */
function authContext(events: AuthEventGroup[], name: string, reason?: string) {
  const parts = events
    .filter((event) => event.name === name && (reason === undefined || event.reason === reason))
    .map((event) => [reason === undefined ? event.reason : "", `${event.platform} ${event.appVersion}`].filter(Boolean).join(", "));
  return parts.length ? ` (${[...new Set(parts)].slice(0, 4).join("; ")})` : "";
}

const text = (value: unknown, fallback: string) => (typeof value === "string" && value ? value.slice(0, 80) : fallback);

/** Fehlgeschlagene Imports nach Anbieter und Fehlercode, häufigste zuerst; `detail` ist der jüngste Fehlertext. */
export function groupImportErrors(events: Array<{ properties?: unknown }>): ImportErrorGroup[] {
  const groups = new Map<string, ImportErrorGroup>();
  for (const event of events) {
    const p = (event.properties ?? {}) as { provider?: unknown; errorCode?: unknown; errorDetail?: unknown };
    const provider = text(p.provider, "unbekannt");
    const code = text(p.errorCode, "UNKNOWN");
    const group = groups.get(`${provider}|${code}`) ?? { provider, code, count: 0 };
    group.count++;
    if (typeof p.errorDetail === "string" && p.errorDetail) group.detail = p.errorDetail.slice(0, 160);
    groups.set(`${provider}|${code}`, group);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.provider.localeCompare(b.provider) || a.code.localeCompare(b.code));
}

/** Auth-Events nach Ursache (`result` der Sitzung bzw. Login-`method`), Plattform und App-Version. */
export function groupAuthEvents(events: Array<{ name: string; platform?: string; appVersion?: string; properties?: unknown }>): AuthEventGroup[] {
  const groups = new Map<string, AuthEventGroup>();
  for (const event of events) {
    const p = (event.properties ?? {}) as { result?: unknown; method?: unknown };
    const group = {
      name: event.name,
      reason: text(p.result ?? p.method, ""),
      platform: text(event.platform, "unbekannt"),
      appVersion: text(event.appVersion, "?"),
      count: 0,
    };
    const key = JSON.stringify(group);
    const existing = groups.get(key) ?? group;
    existing.count++;
    groups.set(key, existing);
  }
  return [...groups.values()];
}

/** Konten mit derselben E-Mail sind dieselbe Person, neu ist sie mit ihrem ältesten Konto (wie im Nutzerreport). */
export function summarizeNewUsers(
  users: Array<{ email: string; createdAt: number; onboarded: boolean; hasRecipe: boolean; planned: boolean }>,
  since: number,
  until: number,
): NewUserStages {
  const people = new Map<string, (typeof users)[number]>();
  for (const user of users) {
    const key = user.email.toLowerCase();
    const known = people.get(key);
    people.set(key, known ? {
      email: key,
      createdAt: Math.min(known.createdAt, user.createdAt),
      onboarded: known.onboarded || user.onboarded,
      hasRecipe: known.hasRecipe || user.hasRecipe,
      planned: known.planned || user.planned,
    } : user);
  }
  const stages: NewUserStages = { total: 0, noOnboarding: 0, noRecipe: 0, noPlanning: 0, planned: 0 };
  for (const person of people.values()) {
    if (person.createdAt < since || person.createdAt >= until) continue;
    stages.total++;
    if (person.planned) stages.planned++;
    else if (person.hasRecipe) stages.noPlanning++;
    else if (person.onboarded) stages.noRecipe++;
    else stages.noOnboarding++;
  }
  return stages;
}

/** Erfolgreiche Import-Events (properties: provider, winner, fastPath, durationMs) je Anbieter zusammenfassen. */
export function summarizeImportPaths(events: Array<{ properties?: unknown }>): NonNullable<DigestData["importPaths"]> {
  const byProvider = new Map<string, { succeeded: number; fast: number; cache: number; durations: number[] }>();
  for (const event of events) {
    const p = (event.properties ?? {}) as { provider?: unknown; winner?: unknown; fastPath?: unknown; durationMs?: unknown };
    if (typeof p.provider !== "string") continue;
    const row = byProvider.get(p.provider) ?? { succeeded: 0, fast: 0, cache: 0, durations: [] };
    row.succeeded++;
    if (p.winner === "cache") row.cache++;
    else if (p.winner === "page" || p.fastPath === "hit") row.fast++;
    if (typeof p.durationMs === "number") row.durations.push(p.durationMs);
    byProvider.set(p.provider, row);
  }
  return [...byProvider.entries()]
    .sort((a, b) => b[1].succeeded - a[1].succeeded)
    .map(([provider, { succeeded, fast, cache, durations }]) => {
      const sorted = durations.sort((a, b) => a - b);
      return { provider, succeeded, fast, cache, ...(sorted.length && { medianMs: sorted[Math.floor(sorted.length / 2)] }) };
    });
}

/** Import-Events mit `entryPoint: "share_extension"` (Teilen-Overlay) zählen. */
export function countShareExtension(events: Array<{ properties?: unknown }>) {
  return events.filter((event) => (event.properties as { entryPoint?: unknown } | undefined)?.entryPoint === "share_extension").length;
}

const percent = (value: number) => `${Math.round(value * 100)} %`;

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const PROVIDER_LABELS: Record<string, string> = {
  app_store: "App Store",
  google_play: "Google Play",
  stripe: "Stripe",
  promotional: "Promo",
};

const renderWeekly = ({ internalFiltered, last7d, last30d }: NonNullable<DigestData["weekly"]>) => {
  const row = (label: string, key: keyof NewUserStages): [string, string] => [label, `${last7d[key]} · ${last30d[key]}`];
  return `<h3>Neue Nutzer: wo hören sie auf?</h3>
<p style="color:#555">Letzte 7 Tage · letzte 30 Tage, ${internalFiltered ? "ohne interne Konten" : "interne Konten mitgezählt (COOKLY_INTERNAL_EMAILS fehlt in Convex)"}</p>
${table([
    row("Neu", "total"),
    row("Onboarding nicht beendet", "noOnboarding"),
    row("Kein Rezept gespeichert", "noRecipe"),
    row("Rezept gespeichert, nie geplant oder eingekauft", "noPlanning"),
    row("Wochenplan oder Einkaufsliste genutzt", "planned"),
  ])}`;
};

const table = (rows: Array<[string, string | number]>) =>
  `<table cellpadding="4" style="border-collapse:collapse">${rows
    .map(([label, value]) => `<tr><td style="color:#555">${escapeHtml(label)}</td><td><strong>${escapeHtml(String(value))}</strong></td></tr>`)
    .join("")}</table>`;

export function renderDigest(data: DigestData) {
  const { date } = berlinTime(data.windowEnd);
  const warnings = digestWarnings(data);
  const hints = digestHints(data);
  const activePro = Object.values(data.subscriptions.activeByProvider).reduce((sum, count) => sum + count, 0);
  const byProvider = Object.entries(data.subscriptions.activeByProvider)
    .map(([provider, count]) => `${PROVIDER_LABELS[provider] ?? provider} ${count}`)
    .join(", ") || "–";

  const sections = [
    warnings.length ? "" : `<p style="color:#067647"><strong>✓ Keine Warnungen.</strong></p>`,
    warnings.length || hints.length
      ? `<h3${warnings.length ? ` style="color:#b42318"` : ""}>Fehler &amp; Hinweise</h3><ul>${[
          ...warnings.map((w) => `<li style="margin-bottom:8px"><strong>⚠ ${escapeHtml(w.text)}</strong><br>→ ${escapeHtml(w.step)}</li>`),
          ...hints.map((hint) => `<li style="color:#555">${escapeHtml(hint)}</li>`),
        ].join("")}</ul>`
      : "",
    data.weekly ? renderWeekly(data.weekly) : "",
    `<h3>Nutzer</h3>${table([["Gesamt", data.users.total], ["Neu", data.users.new], ["Aktiv", data.users.active]])}`,
    `<h3>Abos</h3>${table([
      ["Aktive Pro-Abos", `${activePro} (${byProvider})`],
      ["Neue Käufe", data.subscriptions.purchases],
      ["Kündigungen", data.subscriptions.cancellations],
      ["Abgelaufen", data.subscriptions.expirations],
    ])}`,
    `<h3>Imports</h3>${table([
      ["Gestartet", data.imports.started],
      ["Erfolgreich", data.imports.succeeded],
      ["Fehlgeschlagen", data.imports.failed],
      ...(data.shareExtension?.started
        ? [["Davon Teilen-Overlay", `${data.shareExtension.started} gestartet · ${data.shareExtension.succeeded} ok · ${data.shareExtension.failed} Fehler`] as [string, string]]
        : []),
      ...(data.importPaths ?? []).map((path): [string, string] => [
        path.provider,
        `${path.succeeded} ok · Schnellweg ${path.fast} · Cache ${path.cache}${path.medianMs !== undefined ? ` · Median ${(path.medianMs / 1000).toFixed(1)} s` : ""}`,
      ]),
    ])}`,
    `<h3>Externe Dienste (${escapeHtml(data.providerUsage[0]?.day ?? "")}, UTC)</h3>${table(
      data.providerUsage.map((usage) => [usage.provider, `${usage.used} / ${usage.limit}`]),
    )}`,
  ];

  const subject = `${warnings.length ? `⚠ ${warnings.length} Warnung${warnings.length === 1 ? "" : "en"}` : "✓ Alles ok"} – Cookly ${date}`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;max-width:560px">
<h2>Cookly Digest ${escapeHtml(date)}</h2>
<p style="color:#555">Letzte 24 Stunden. Kommt diese Mail einmal nicht, ist der Digest selbst ausgefallen.</p>
${sections.filter(Boolean).join("\n")}
</div>`;
  return { subject, html };
}
