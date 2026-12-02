# Bonus-Imports pro Nutzer – Plan (Dezember 2026)

Stand: 02.12.2026 · Status: Plan, noch nicht umgesetzt

## Anlass

Mia hat als erste Nutzerin das Free-Limit von 60 Link-Imports erreicht (60/60 am 01.12.), Sille liegt bei 58/60.
Ziel: Einzelnen Nutzern, Gruppen oder allen gezielt Extra-Imports schenken können. Jede Gutschrift gilt nur für
das Konto, dem sie gegeben wurde, ist nachvollziehbar und verschiebt auch die Limit-Ereignisse an Brevo.

## Ist-Zustand

| Baustein | Heute |
|---|---|
| Limit | `FREE_LIMITS` in `convex/constants.ts`: 60 Link-Imports, 60 Foto-Scans, **einmalig pro Konto**, kein Monats-Reset |
| Zähler | `users.usageStats.linkImports` / `photoScans`, erhöht in `convex/importOperations.ts` (`incrementUsage`) und `convex/users.ts` (`incrementUsageCounter`) |
| Limit-Prüfungen | `importOperations.ts` (Reservierung, Zeile ~284), `recipes.ts` (~503/507), `users.ts` `canImportFromLink`, `canScanPhoto`, `getUsageStats` |
| Anzeige im Client | `components/profile/ProfileView.tsx` rechnet mit der Konstante `FREE_LIMITS`, nicht mit einem Serverwert |
| Brevo-Ereignisse | `cookly_limit_warning` fest bei **48**, `cookly_limit_reached` bei 60, Dedupe-Key `${event}:${userId}:${feature}` → feuert pro Konto nur **einmal**, egal wie sich das Limit ändert |
| Gutschriften | gibt es nicht; einziger Weg wäre, `usageStats.linkImports` im Convex-Dashboard von Hand zu senken (ohne Protokoll) |
| Admin | `admin-dashboard/` (lokaler Node-Server) → Convex-HTTP-Routen `/admin/*` mit `COOKLY_ADMIN_TOKEN`; Kampagnen mit Zielgruppe (`marketing.ts`, Regeln: plan, lifecycleStage, onboardingGoal, …) |

## Wer macht was: Brevo vs. Resend

| Dienst | Wofür | Empfänger |
|---|---|---|
| **Resend** | nur Betriebs-Mails: täglicher Digest und Alarme (`convex/digest.ts`) | nur du (`DIGEST_RECIPIENT`) |
| **Brevo** | alles, was Nutzer betrifft: Kontakt-Sync bei Signup/Onboarding, Verhaltensereignisse (`cookly_*`), E-Mail-Kampagnen (`marketing.ts`, Kanal `email`) | Nutzer |

Ob aus einem Brevo-Ereignis wirklich eine Mail wird, entscheidet nur die **Automation in Brevo**. Der Code schickt die Ereignisse nur.
Das Ereignis `cookly_limit_reached` von Mia ist in Brevo angekommen. Ob dazu eine Automation existiert, siehst du in Brevo unter Automations.
Regel für die Zukunft: Nutzer-Mails laufen über Brevo, Resend bleibt bei den Mails an dich.

## Zielbild

1. Im Admin-Dashboard bei einem Nutzer: „Imports schenken“ → Anzahl, Art (Link/Foto), Grund, optional Hinweis in der App.
2. Für Gruppen oder alle: dieselbe Maske mit Zielgruppe; vor dem Bestätigen zeigt sie, **wie viele und welche** Nutzer betroffen sind.
3. Effektives Limit = 60 + Summe der Gutschriften dieses Kontos. Andere Konten bleiben unberührt.
4. App, Profil, Share-Extension und Brevo-Ereignisse rechnen alle mit dem effektiven Limit.
5. Jede Gutschrift ist protokolliert und kann zurückgenommen werden.

## Umsetzung

### 1. Datenmodell (`convex/schema.ts`)

- Neue Tabelle `importGrants`: `userId`, `feature` (`link_imports` | `photo_scans`), `amount` (positiv = Gutschrift, negativ = Rücknahme),
  `reason`, `batchId` (eine Gruppen-Aktion = eine ID), `showNotice` (bool), `noticeSeenAt?`, `createdAt`.
  Indizes: `by_user`, `by_batch`, `by_user_notice`.
- Auf `users` ein Summenfeld `bonusLimits: { linkImports?, photoScans? }`. Es wird in derselben Mutation wie die Gutschrift geschrieben.
  So muss keine Limit-Prüfung die Gutschrift-Tabelle lesen (Convex-Budget).

### 2. Ein Helfer für das Limit (`convex/lib/limits.ts`)

- `effectiveLimit(user, feature) = FREE_LIMITS[...] + (user.bonusLimits?.[...] ?? 0)`.
- An **allen** Prüfstellen einsetzen: `importOperations.ts` (`limit()` und Reservierung), `recipes.ts`, `users.ts`
  (`canImportFromLink`, `canScanPhoto`, `getUsageStats` liefern das effektive Limit plus `bonus`).
- `ProfileView.tsx` nimmt Limit und Bonus aus `getUsageStats` statt aus der Konstante. Anzeige z. B. „60 / 70 (inkl. 10 geschenkt)“.
- Onboarding und Abo-Seite behalten den Standardwert 60. Das ist Werbetext für alle.

### 3. Brevo-Ereignisse verschieben

- Warnung relativ statt fest: bei `effectiveLimit − 12` statt bei 48.
- Dedupe-Key um das Limit ergänzen: `${event}:${userId}:${feature}:${limit}`. Dann feuert `limit_reached` bei Mia
  nach 10 Bonus-Imports **einmal bei 70**, und bei 60 kommt keine weitere Meldung.
- Kontakt-Attribute ergänzen: `LINK_IMPORTS_LIMIT`, `PHOTO_SCANS_LIMIT`, damit Brevo-Mails die richtige Zahl zeigen.
- Neues Ereignis `cookly_bonus_granted` (`feature`, `amount`, `newLimit`) für eine optionale Brevo-Mail „Du hast Extra-Imports bekommen“.

### 4. Admin-Funktionen

- `convex/grants.ts`:
  - `grantAdmin` (internalMutation): Ziel ist entweder `billingUserId`, eine Zielgruppe oder `all`; dazu `feature`, `amount`, `reason`, `showNotice`, `batchId`.
    Idempotent über `batchId` + `userId`, damit ein Doppelklick nicht doppelt bucht.
  - `previewAdmin` (internalQuery): dieselben Zielgruppen-Regeln, liefert Anzahl und Namen **ohne** zu schreiben.
  - `listAdmin` / `revokeAdmin`: Protokoll und Rücknahme (Gegenbuchung, nichts löschen).
- Zielgruppen-Regeln: die vorhandene Logik aus `marketing.ts` (`audienceMatches`) wiederverwenden und um
  `minLinkImports` / `minPhotoScans` ergänzen (z. B. „alle mit ≥ 50 Imports“). Dafür eine gemeinsame Funktion statt einer Kopie.
- HTTP-Routen in `convex/http.ts`: `GET/POST /admin/grants`, `POST /admin/grants/preview`, `POST /admin/grants/revoke`, abgesichert mit `COOKLY_ADMIN_TOKEN` wie die übrigen Admin-Routen.
- `admin-dashboard/`: Knopf „Imports schenken“ in der Nutzer-Detailansicht, eine Seite für Gruppen-Gutschriften mit Vorschau,
  und eine Protokoll-Liste.

### 5. Hinweis in der App

- Query `grants.unseenNotice`: höchstens **ein** kleiner Eintrag (`amount`, `feature`), nur wenn `showNotice` gesetzt und noch nicht gesehen.
- Einmaliges Sheet oder Banner: „Du hast 10 Extra-Imports geschenkt bekommen“, optional mit Feedback-Link. Beim Schließen `noticeSeenAt` setzen.
- Optional: eine Brevo-Mail über `cookly_bonus_granted` (Automation in Brevo anlegen).

### 6. Messen

- Server-Ereignisse `bonus_granted` und `bonus_notice_seen` in der `analyticsEvents`-Registry.
- `scripts/user-activity-report.mjs` und die Übersicht `reports/user-activity/overview.html`: Spalte „Bonus“ und die Frage
  „Wurden die geschenkten Imports genutzt? Kam danach ein Kauf?“.

### 7. Prüfen

- Vorhandene Tests (`npm test`), `npm run typecheck`, `npm run lint`.
- Neue Tests für `effectiveLimit` und die Dedupe-Keys (Warnung und Limit-Ereignis feuern bei 60 nicht, bei 70 einmal).
- Manuell auf Dev: dir selbst 10 Imports schenken → Profil zeigt 70, ein zweites Testkonto bleibt bei 60, Share-Extension importiert über 60 hinaus.

## Offene Entscheidungen

| Frage | Vorschlag |
|---|---|
| Laufen Gutschriften ab? | Nein, erst einbauen, wenn es gebraucht wird |
| Was passiert bei Pro? | Gutschrift bleibt gespeichert und gilt wieder nach einer Kündigung |
| Hinweis in der App, Mail oder beides? | Hinweis in der App immer, Mail nur bewusst pro Aktion |
| Feedback-Bitte per Mail | Rechtlich vorher prüfen: Laut BGH (VI ZR 225/17, 2018) gilt eine Bitte um Kundenfeedback per Mail ohne Einwilligung als Werbung (*ungeprüft, Wissensstand*). Cookly speichert keine Einwilligung für Werbe-Mails. Sicherer ist der Feedback-Link im Hinweis in der App. |

## Nebenbefund (nicht Teil dieses Plans)

`importOperations.ts` prüft Pro über das Feld `user.subscription`, `users.ts` dagegen über `hasProAccess` (Entitlements).
Weichen beide voneinander ab, sieht ein Nutzer in der App „kann importieren“, und der Server blockt trotzdem, oder umgekehrt.

## Sofortlösung für Mia (ohne Code)

Im Convex-Dashboard (Prod → `users` → Mia) `usageStats.linkImports` von 60 auf 50 setzen. Nachteile: Es gibt kein Protokoll,
die Profilanzeige zeigt „50/60“ statt eines Bonus, und Brevo meldet bei 60 **nicht** erneut, weil der Dedupe-Key schon verbraucht ist.
