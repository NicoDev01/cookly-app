# E-Mail bei Cookly (Stand 02.12.2026)

## Aufbau

| Richtung | Weg |
|---|---|
| Cookly → Nutzer | Resend, Absender `Cookly <hallo@cookly-app.com>`, Antwort an `hallo@cookly-app.com` |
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
| Limit erreicht | Zähler erreicht genau das Free-Limit (Link-Imports oder Foto-Scans) | `limit_reached:<userId>:<feature>:<limit>` |

Willkommen und Limit laufen über `integrationJobs` (Provider `resend`, `convex/email.ts`). Der `dedupeKey` verhindert ein
zweites Einreihen, derselbe Schlüssel geht als `Idempotency-Key` an Resend (24 h). Der Job speichert nur die `userId`;
Adresse und Name werden erst beim Versand gelesen. Gelöschte Konten bekommen nichts.
Texte: `convex/lib/emailTemplates.ts`.

Bestehende Konten bekommen keine Willkommensmail nachträglich, und wer das Limit schon vor dem Deploy erreicht hat
(Mia, 01.12.), bekommt keine Limit-Mail.

## Einmalig außerhalb des Codes

1. **Apple „E-Mail verbergen“:** Im Apple-Developer-Portal unter Certificates, IDs & Profiles → Services →
   Sign in with Apple for Email Communication → Configure die Domains `cookly-app.com` und `send.cookly-app.com`
   als Email Sources eintragen. Ohne das prallen Mails an `@privaterelay.appleid.com` ab.
   [Apple-Doku](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/)
2. **Gmail-Filter:** Suche `to:hallo@cookly-app.com` → Filter erstellen → Label „Cookly“ anwenden
   (optional „Posteingang überspringen“).
3. **Datenschutzerklärung** auf cookly-app.com/privacy um den Abschnitt unten ergänzen und die Kontaktadresse auf
   `hallo@cookly-app.com` umstellen.

### Textvorschlag Datenschutzerklärung

> **E-Mail-Kommunikation.** Wir senden dir E-Mails, die für dein Konto nötig sind: einen Code zum Zurücksetzen
> deines Passworts, eine Willkommensmail nach der Registrierung und einen Hinweis, wenn du ein kostenloses
> Kontingent ausgeschöpft hast. Dafür verarbeiten wir deine E-Mail-Adresse, deinen Vornamen und den Anlass der
> Mail. Der Versand erfolgt über Resend (Plus Five Five, Inc., USA). Wenn du uns an hallo@cookly-app.com schreibst,
> wird deine Nachricht über ImprovMX an unser Postfach weitergeleitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b
> DSGVO, für die Willkommens- und Kontingentmail Art. 6 Abs. 1 lit. f DSGVO (Information über dein Konto).
> Werbe-Mails senden wir nur mit deiner Einwilligung.

Firmenname und Sitz von Resend und ImprovMX vor Veröffentlichung im jeweiligen Impressum bzw. AVV prüfen.

## Später: Kampagnen

E-Mail-Kampagnen (`marketing.ts`, Kanal `email`) sind abgeschaltet. Voraussetzung für Newsletter/Angebote:
Einwilligung in der App, dann Resend Broadcasts (Abmeldelink verwaltet Resend).
