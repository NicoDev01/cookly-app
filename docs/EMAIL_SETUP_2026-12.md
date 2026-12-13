# E-Mail bei Cookly (Stand 02.12.2026)

## Aufbau

| Richtung | Weg |
|---|---|
| Cookly → Nutzer | Resend, Absender `Cookly <hallo@cookly-app.com>`, Antwort an `hallo@cookly-app.com` |
| Feedback aus der App → uns | Resend an `hallo@cookly-app.com`, Antwort an die Adresse aus „Feedback und Hilfe“ (`users.sendFeedback`) |
| Nutzer → Cookly | MX bei ImprovMX, Alias `hallo@` → Gmail |
| Betriebs-Mails (Digest, Alarme) | Resend an `DIGEST_RECIPIENT` |

DNS liegt bei Vercel: DKIM `resend._domainkey`, SPF über `send`/`rsend` (Resend), DMARC `p=none`, MX `mx1/mx2.improvmx.com`,
SPF der Hauptdomain `v=spf1 include:spf.improvmx.com ~all`. Convex-Umgebung: `RESEND_API_KEY` (Prod).
Brevo wird nicht mehr genutzt; bis 12/2026 ging darüber nie eine Mail an Nutzer.

## Mails

| Mail | Auslöser | Einmal-Schutz |
|---|---|---|
| Passwort-Code | „Passwort vergessen“ (`convex/passwordReset.ts`, Convex Auth `reset`) | gilt 15 Min, neuer Code je Anfrage |
| Willkommen | erster `createOrSyncUser` eines neuen Kontos | `welcome:<userId>` |
| Limit erreicht | Zähler erreicht genau das Limit des Kontos (Link-Imports oder Foto-Scans, inkl. Gutschriften) | `limit_reached:<userId>:<feature>`, also höchstens einmal pro Konto und Funktion |
| Gutschrift | `grants:grant` mit `"notify":"email"` (Standard: keine Mail) | `bonus_granted:<batchId>:<userId>` |

Willkommen und Limit laufen über `integrationJobs` (Provider `resend`, `convex/email.ts`). Der `dedupeKey` verhindert ein
zweites Einreihen, derselbe Schlüssel geht als `Idempotency-Key` an Resend (24 h). Der Job speichert nur die `userId`;
Adresse und Name werden erst beim Versand gelesen. Gelöschte Konten bekommen nichts.
Texte: `convex/lib/emailTemplates.ts`.

Die Limit-Mail verspricht 10 Gratis-Imports bzw. -Scans für Feedback. Gutschreiben mit `grants:grant`
(siehe `docs/IMPORT_BONUS_PLAN_2026-12.md`, Abschnitt „So schenkst du Imports“).

Limit-Mail für ein Konto sperren (z. B. nach einer persönlichen Mail):
`npx convex run email:suppressLimitEmail '{"userId":"..."}' --prod` (optional `"feature"`). Gesperrt: Mia (03.12.2026).

Bestehende Konten bekommen keine Willkommensmail nachträglich, und wer das Limit schon vor dem Deploy erreicht hat
(Mia, 01.12.), bekommt keine Limit-Mail.

## Einmalig außerhalb des Codes

1. **Apple „E-Mail verbergen“:** Im Apple-Developer-Portal unter Certificates, IDs & Profiles → Services →
   Sign in with Apple for Email Communication → Configure die Domains `cookly-app.com` und `send.cookly-app.com`
   als Email Sources eintragen. Ohne das prallen Mails an `@privaterelay.appleid.com` ab.
   [Apple-Doku](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/)
2. **Gmail-Filter:** Suche `to:hallo@cookly-app.com` → Filter erstellen → Label „Cookly“ anwenden
   (optional „Posteingang überspringen“).
3. **Datenschutzerklärung:** erledigt 02.12.2026 (cookly-website, Abschnitt 10 „Benachrichtigungen und E-Mails“,
   Kontakt `hallo@cookly-app.com`).

## Später: Kampagnen

E-Mail-Kampagnen (`marketing.ts`, Kanal `email`) sind abgeschaltet. Voraussetzung für Newsletter/Angebote:
Einwilligung in der App, dann Resend Broadcasts (Abmeldelink verwaltet Resend).
