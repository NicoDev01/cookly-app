> Historischer Stand. Für Importlimits und Gutschriften gilt ab Freigabe der [Rollout-Plan](IMPORT_ROLLOUT.md).

# Bonus-Imports pro Nutzer – Plan (Dezember 2026)

Stand: 03.12.2026 · Status: **Phase 1 umgesetzt** (Gutschrift per Befehl, Info-Mail optional) · Phase 2 offen

## Ziel

Einzelnen Nutzern, Gruppen oder allen Extra-Imports bzw. Extra-Scans schenken: als Dank für Feedback, als Support-Geste
oder als Promo-Aktion. Jede Gutschrift ist protokolliert, nachvollziehbar und rücknehmbar.

## Entscheidung

**Das Limit wird erhöht, der Zähler bleibt unangetastet. Es gibt keinen Gutscheincode in der App.** Gutschriften bucht
der Server direkt aufs Konto, der Nutzer bekommt einen Hinweis in der App und optional eine Mail.

| Variante | Bewertung |
|---|---|
| Zähler zurückdrehen (60 → 50) | Geht nur, wenn schon verbraucht wurde, und hinterlässt kein Protokoll. Die Statistik („wie viele Imports wirklich?“) stimmt danach nicht mehr. **Nein.** |
| Eigener Gutscheincode, den der Nutzer in der App eingibt | Apple lehnt eigene Mechanismen ab, die Funktionen freischalten (Guideline 3.1.1). Abgelehnt wurden z. B. schon Referral-Codes, die Scans freischalten. Google verlangt für digitale Inhalte ebenfalls Play-eigene Promo-Codes. **Nein.** |
| Apple Offer Codes / Google Promo Codes | Erlaubt, setzt aber ein **kaufbares** Import-Paket (Consumable-IAP) voraus. Das hat Cookly nicht. Erst sinnvoll, wenn Import-Pakete verkauft werden. **Später.** |
| **Limit erhöhen per Gutschrift** (Konto-Gutschrift wie bei einer Support-Geste) | Funktioniert auch für neue Nutzer und für Promo-Aktionen, ist protokolliert und hat keinen Code-Mechanismus in der App. **Ja.** |

Wichtig: Die Sperre in der App kommt vom Server (`canImportFromLink`, `canScanPhoto`, Reservierung in
`importOperations.ts`). Eine Gutschrift wirkt deshalb **sofort, auch in der installierten App**. Nur die Profilanzeige
rechnet heute mit der Konstante 60 und zeigt bis zum nächsten App-Release z. B. „63 / 60“.

## So schenkst du Imports (Phase 1)

Befehle im Ordner `cookly-app`; ohne `--prod` laufen sie auf Dev.

1. Vorschau (schreibt nichts):
   `npx convex run grants:preview '{"emails":["name@mail.de"],"amount":10,"batchId":"feedback-2026-12-mia"}' --prod`
2. Buchen:
   `npx convex run grants:grant '{"emails":["name@mail.de"],"amount":10,"reason":"Feedback","batchId":"feedback-2026-12-mia"}' --prod`
   - Ziel: genau eins von `emails`, `userIds` oder `"all": true` (max. 2000 Konten pro Aufruf).
   - Ohne `feature` gilt die Gutschrift für **Imports und Foto-Scans zugleich** (+10 → 70 Imports und 70 Scans).
     Nur eins davon: `"feature":"link_imports"` oder `"feature":"photo_scans"`. `amount`: 1–1000.
   - `batchId`: frei wählbar, klein, mit `-`/`_`. Pro Konto wird eine batchId höchstens einmal gebucht, ein
     zweiter Aufruf ist also gefahrlos. Dieselbe batchId mit anderer Menge oder Funktion wird abgelehnt.
   - Ist eine Adresse unbekannt, wird **gar nichts** gebucht.
   - Optional `"notify":"email"`: Info-Mail „Du hast 10 Extra-Imports bekommen“. Standard ist keine Mail.
3. Kontrolle: `npx convex run grants:list '{"email":"name@mail.de"}' --prod` zeigt Verbrauch, Bonus, Limit und Protokoll.
4. Rücknahme: `npx convex run grants:revoke '{"batchId":"feedback-2026-12-mia"}' --prod` (optional `userIds`).

Automatische Auslöser (z. B. Newsletter-Anmeldung) rufen später dieselbe Buchung aus ihrer Mutation auf, mit fester
batchId wie `newsletter-optin`. Dadurch bekommt jedes Konto den Bonus nur einmal (Phase 2).

## Verhalten (auf Dev geprüft am 03.12.2026)

| Fall | Ergebnis |
|---|---|
| 60/60, kein Bonus | Import und Scan gesperrt (`LIMIT_REACHED`, Limit 60) |
| +10 ohne `feature` | Imports 60/70 und Scans 60/70, Import und Scan wieder möglich |
| 70/70 | wieder gesperrt (Limit 70) |
| Pro bei 70/70 | unbegrenzt; Imports in der Pro-Zeit zählen nicht mit |
| Pro abgelaufen | zurück auf Free mit dem Stand von vor Pro (70/70): gesperrt, alle Rezepte bleiben |
| Rücknahme | Limit wieder 60 |

Die Sperre in App, Foto-Scan und iOS-Share-Extension kommt immer vom Server. Ältere App-Versionen zeigen im Profil bis
zum Update „x / 60“ und bei 60 die rote „voll“-Karte, obwohl Importieren geht. Ab dem nächsten Release steht dort das
echte Limit (z. B. „63 / 70“).

## Limit-Mail

Die Limit-Mail kommt **höchstens einmal pro Konto und Funktion**. Wer sie bei 60 bekommen hat, bekommt nach einer
Gutschrift keine zweite. Wer schon vor dem ersten Erreichen Bonus hatte, bekommt sie beim erhöhten Limit.
Wer das Limit vor dem 02.12.2026 erreicht hat (Mia), hat noch keine bekommen und bekommt sie beim neuen Limit einmal.

## Datenmodell (`convex/schema.ts`)

- **Tabelle `importGrants`** (Protokoll):

  | Feld | Inhalt |
  |---|---|
  | `userId` | Konto, das die Gutschrift bekommt |
  | `feature` | `both` (Standard), `link_imports` oder `photo_scans` |
  | `amount` | positiv = Gutschrift, negativ = Rücknahme |
  | `reason` | z. B. „Feedback“, „Support“, „Promo Dezember“ |
  | `batchId` | eine Aktion = eine ID |
  | `notify` | `none`, `app` oder `app_mail` |
  | `noticeSeenAt?` | wann der Hinweis in der App gesehen wurde |
  | `createdAt` | Zeitpunkt der Buchung |

  Indizes: `by_user`, `by_batch_user` (eindeutig pro Aktion und Nutzer, so bucht ein Doppelklick nicht doppelt).
- **Feld `users.bonusLimits: { linkImports?, photoScans? }`**: die Summe aller Gutschriften, geschrieben in derselben
  Mutation. So lesen die Limit-Prüfungen keine zweite Tabelle (Convex-Budget).

## Limit-Logik

- `convex/lib/limits.ts`: `effectiveLimit(user, feature) = FREE_LIMITS[...] + bonusLimits[...]`.
- Diesen Helfer an allen Prüfstellen einsetzen:
  - `importOperations.ts` (`limit()`)
  - `recipes.ts` (~503/507)
  - `users.ts`: `canImportFromLink`, `canScanPhoto`, `getUsageStats`, ~494, ~507
- `getUsageStats` liefert zusätzlich `bonus`. `ProfileView.tsx` nimmt Limit und Bonus von dort statt aus der Konstante
  (wirkt ab dem nächsten App-Release).
- Onboarding, Abo-Seite und Willkommensmail zeigen weiter den Standardwert 60.
- Die Limit-Mail ist schon vorbereitet: Ihr Dedupe-Key enthält das Limit (`limit_reached:<user>:<feature>:<limit>`).
  Mia bekäme nach 10 Bonus-Imports **eine** neue Mail bei 70.

## Gutschrift buchen

1. **Phase 1 – per Befehl:** `npx convex run grants:grant --prod '{"userIds":[...]|"all", "feature", "amount", "reason", "notify"}'`.
   Davor `grants:preview` (gleiche Argumente) zeigt, wie viele und welche Konten betroffen sind, ohne zu schreiben.
   Rücknahme über `grants:revoke` mit `batchId` (Gegenbuchung, nichts wird gelöscht).
2. **Phase 2 – Admin-Dashboard:**
   - Knopf „Imports schenken“ beim Nutzer.
   - Eine Seite für Gruppen mit Vorschau. Die Zielgruppenregeln aus `marketing.ts` werden wiederverwendet und um
     „mindestens X Imports“ ergänzt.
   - Eine Protokoll-Liste.

Promo für **künftige** Neuanmeldungen (z. B. „wer sich im Dezember registriert, bekommt +20“): eine Regel in
`createOrSyncUser`, die beim ersten Login eine Gutschrift bucht. Das ist ein eigener kleiner Schritt nach Phase 1.

## Nutzer informieren

- **In der App:**
  - Query `grants.unseenNotice` liefert höchstens einen Eintrag.
  - Ein einmaliges Sheet zeigt „Du hast 10 Extra-Imports bekommen 🎉“.
  - Beim Schließen wird `noticeSeenAt` gesetzt.
  - Braucht ein App-Release.
- **Per Mail** (`notify: app_mail`):
  - Die neue Vorlage `bonusGrantedEmail` geht über die vorhandene Resend-Queue. Dedupe-Key: `bonus:<batchId>:<userId>`.
  - Inhalt: eine reine Information über das Konto („Dir wurden 10 Imports gutgeschrieben“) ohne Werbung.
  - Funktioniert sofort, ohne App-Release.

## Messen

- Die Server-Ereignisse `bonus_granted` und `bonus_notice_seen` kommen in die Registry.
- `scripts/user-activity-report.mjs` bekommt eine Spalte „Bonus“ und beantwortet: Wurden die geschenkten Imports
  genutzt, und kam danach ein Kauf?

## Prüfen

- `npm test`, `npm run typecheck`, `npm run lint`.
- Neue Tests:
  - `effectiveLimit` rechnet richtig.
  - Eine doppelte Buchung derselben Aktion bleibt bei einer.
  - Eine Rücknahme senkt das Limit wieder.
  - Die Limit-Mail feuert bei 60 nicht erneut und bei 70 einmal.
- Auf Dev:
  - Mir selbst 10 Imports schenken: Der 61. Import geht durch.
  - Ein zweites Konto bleibt bei 60.

## Rechtlicher Punkt zur Limit-Mail (vor dem Feedback-Angebot klären)

Laut BGH (10.07.2018, VI ZR 225/17) gilt eine Feedback-Bitte in einer Service-Mail als Werbung. Werbung an
Bestandskunden ohne Einwilligung erlaubt § 7 Abs. 3 UWG nur, wenn:

- bei der Erhebung der Adresse auf das Widerspruchsrecht hingewiesen wurde, und
- in jeder Mail auf das Widerspruchsrecht hingewiesen wird.

Die Limit-Mail enthält Pro-Angebot und Feedback-Bitte, hat aber diesen Hinweis nicht. Vorschlag:

1. Fußzeile der Limit-Mail: „Keine solchen Hinweise mehr? Antworte mit ‚Abmelden‘.“
2. Den Hinweis auf das Widerspruchsrecht bei der Registrierung und in der Datenschutzerklärung ergänzen.
3. Ein Feld `emailOptOut` am Nutzer, das `queueLimitReachedEmail` respektiert.

Keine Rechtsberatung; bei Unsicherheit anwaltlich prüfen.

## Nebenbefund

`importOperations.ts` prüft Pro über `user.subscription`, `users.ts` über `hasProAccess` (Entitlements).
Weichen beide voneinander ab, sieht die App „kann importieren“, und der Server blockt trotzdem, oder umgekehrt.
