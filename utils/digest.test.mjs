import test from "node:test";
import assert from "node:assert/strict";
import { berlinOffsetHours, berlinTime, countShareExtension, digestWarnings, isDigestHour, isWeeklyDigestDay, renderDigest } from "../convex/digestModel.ts";

const base = () => ({
  windowStart: Date.UTC(2026, 9, 21, 6),
  windowEnd: Date.UTC(2026, 9, 22, 6),
  users: { total: 15, new: 1, active: 4 },
  subscriptions: { activeByProvider: { app_store: 1 }, purchases: 1, cancellations: 0, expirations: 0 },
  imports: { started: 10, succeeded: 9, failed: 1, errors: [{ provider: "instagram", code: "NO_RECIPE_CONTENT", count: 1 }] },
  providerUsage: [{ provider: "apify", day: "2026-10-21", used: 10, limit: 1000 }],
  authEvents: [],
  integrationFailures: [],
  failedAccountDeletions: [],
});

test("berlin offset follows EU daylight saving switch at 01:00 UTC", () => {
  assert.equal(berlinOffsetHours(Date.UTC(2026, 2, 29, 0, 59)), 1);
  assert.equal(berlinOffsetHours(Date.UTC(2026, 2, 29, 1, 0)), 2);
  assert.equal(berlinOffsetHours(Date.UTC(2026, 9, 25, 0, 59)), 2);
  assert.equal(berlinOffsetHours(Date.UTC(2026, 9, 25, 1, 0)), 1);
});

test("exactly one of the two cron runs hits 08:00 German time", () => {
  for (const day of [Date.UTC(2026, 6, 1), Date.UTC(2026, 11, 1)]) {
    const hits = [6, 7].filter((hour) => isDigestHour(day + hour * 3_600_000));
    assert.equal(hits.length, 1);
  }
  assert.equal(berlinTime(Date.UTC(2026, 6, 1, 6)).hour, 8);
  assert.equal(berlinTime(Date.UTC(2026, 11, 1, 7)).hour, 8);
});

test("quiet day renders without warnings", () => {
  assert.deepEqual(digestWarnings(base()), []);
  const { subject, html } = renderDigest(base());
  assert.match(subject, /Alles ok – Cookly 2026-10-22/);
  assert.match(html, /App Store 1/);
});

test("share overlay imports get their own row, only when there were any", () => {
  const events = [{ properties: { entryPoint: "share_extension" } }, { properties: { provider: "tiktok" } }, {}];
  assert.equal(countShareExtension(events), 1);
  assert.doesNotMatch(renderDigest(base()).html, /Teilen-Overlay/);
  const { html } = renderDigest({ ...base(), shareExtension: { started: 3, succeeded: 2, failed: 1 } });
  assert.match(html, /Davon Teilen-Overlay.*3 gestartet · 2 ok · 1 Fehler/);
});

test("thresholds produce warnings", () => {
  const data = base();
  data.imports = { started: 10, succeeded: 6, failed: 4 };
  data.providerUsage = [{ provider: "gemini", day: "2026-10-21", used: 900, limit: 1000 }];
  data.integrationFailures = [{ provider: "brevo", count: 3, lastError: "BREVO_API_KEY not configured" }];
  data.failedAccountDeletions = [{ code: "BILLING_CLEANUP_FAILED", count: 1 }];
  const warnings = digestWarnings(data);
  assert.equal(warnings.length, 4);
  for (const warning of warnings) assert.ok(warning.step, `nächster Schritt fehlt: ${warning.text}`);
  const { subject, html } = renderDigest(data);
  assert.match(subject, /4 Warnungen/);
  assert.match(html, /BREVO_API_KEY not configured<\/strong><br>→ /);
  assert.match(html, /Kontolöschung\(en\) – BILLING_CLEANUP_FAILED<\/strong><br>→ Stripe-Kunden/);
});

test("few finished imports do not trigger the failure-rate warning", () => {
  const data = base();
  data.imports = { started: 2, succeeded: 1, failed: 1 };
  assert.deepEqual(digestWarnings(data), []);
});

test("external error text is HTML-escaped", () => {
  const data = base();
  data.integrationFailures = [{ provider: "fcm", count: 1, lastError: "<script>alert(1)</script>" }];
  const { html } = renderDigest(data);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

const authEvent = (name, reason, count = 1) => ({ name, reason, platform: "ios", appVersion: "1.6.1", count });

test("every unexpected session end warns, with cause, app version and next step", () => {
  for (const [reason, label] of [["server_rejected", /Sitzung abgelehnt/], ["confirm_timeout", /nicht rechtzeitig/], ["neu", /neu/]]) {
    const [warning, ...rest] = digestWarnings({ ...base(), authEvents: [authEvent("session_ended", reason)] });
    assert.equal(rest.length, 0);
    assert.match(warning.text, label);
    assert.match(warning.text, /ios 1\.6\.1/);
    assert.ok(warning.step);
  }
});

test("failed logins and password resets warn only when they pile up, single cases are hints", () => {
  const single = { ...base(), authEvents: [authEvent("signin_failed", "password", 2), authEvent("password_reset_started", "")] };
  assert.deepEqual(digestWarnings(single), []);
  const { subject, html } = renderDigest(single);
  assert.match(subject, /Alles ok/);
  assert.match(html, /2× Login fehlgeschlagen \(password, ios 1\.6\.1\)/);
  assert.match(html, /1× Passwort-Reset angefordert \(ios 1\.6\.1\)/);

  const piled = { ...base(), authEvents: [authEvent("signin_failed", "password", 2), authEvent("signin_failed", "apple"), authEvent("password_reset_started", "", 2)] };
  assert.deepEqual(digestWarnings(piled).map((warning) => warning.text), [
    "3 fehlgeschlagene Logins (password, ios 1.6.1; apple, ios 1.6.1)",
    "2 Passwort-Resets angefordert (ios 1.6.1)",
  ]);
});

test("all import errors are listed by provider, even below the warning threshold", () => {
  const data = base();
  data.imports = { started: 2, succeeded: 0, failed: 2, errors: [
    { provider: "instagram", code: "IMPORT_FAILED", count: 1, detail: "Zeitüberschreitung" },
    { provider: "tiktok", code: "NO_RECIPE_CONTENT", count: 1 },
  ] };
  const { html } = renderDigest(data);
  assert.match(html, /Keine Warnungen/);
  assert.match(html, /Import instagram: IMPORT_FAILED \(1×\) – Zeitüberschreitung/);
  assert.match(html, /Import tiktok: NO_RECIPE_CONTENT \(1×\)/);
});

test("a day without errors has no error section", () => {
  const data = base();
  data.imports = { started: 1, succeeded: 1, failed: 0, errors: [] };
  assert.doesNotMatch(renderDigest(data).html, /Fehler &amp; Hinweise/);
});

test("weekly block appears on Mondays in German time and says when internal accounts are included", () => {
  assert.equal(isWeeklyDigestDay(Date.UTC(2026, 11, 28, 7)), true);
  assert.equal(isWeeklyDigestDay(Date.UTC(2026, 11, 27, 23, 30)), true);
  assert.equal(isWeeklyDigestDay(Date.UTC(2026, 11, 28, 23, 30)), false);

  const stages = { total: 3, noOnboarding: 0, noRecipe: 1, noPlanning: 2, planned: 0 };
  const weekly = { internalFiltered: true, last7d: stages, last30d: { ...stages, total: 5, planned: 2 } };
  assert.doesNotMatch(renderDigest(base()).html, /wo hören sie auf/);
  const { html } = renderDigest({ ...base(), weekly });
  assert.match(html, /ohne interne Konten/);
  assert.match(html, /nie geplant oder eingekauft<\/td><td><strong>2 · 2</);
  assert.match(renderDigest({ ...base(), weekly: { ...weekly, internalFiltered: false } }).html, /COOKLY_INTERNAL_EMAILS fehlt/);
});
