# Cookly Growth-, Analyse- und Monetarisierungsgrundlage

## Aktivierung

### Vite / App

```env
VITE_POSTHOG_KEY=phc_...
VITE_POSTHOG_HOST=https://eu.i.posthog.com
VITE_SENTRY_DSN=...
```

PostHog startet automatisch. Eingabefelder, Zahlungsdaten und Elemente mit
`data-private` oder `data-payment` werden in Replays maskiert.

### Convex

In der Production-Deployment-Umgebung setzen:

```text
POSTHOG_PROJECT_KEY
POSTHOG_HOST
RESEND_API_KEY
FCM_PROJECT_ID
FCM_SERVICE_ACCOUNT_JSON
COOKLY_ADMIN_TOKEN
COOKLY_INTERNAL_EMAILS
```

`COOKLY_INTERNAL_EMAILS` (Kommaliste, "@domain" erlaubt) nimmt interne Konten aus dem Admin-Dashboard und
dem Wochenblock des Morgen-Digests heraus. Gleicher Wert wie in `.env.admin.local`.

Nutzer-Mails (Passwort-Code, Willkommen, Limit) laufen seit 12/2026 über Resend, siehe
`docs/EMAIL_SETUP_2026-12.md`. Brevo wird nicht mehr genutzt.

In PostHog müssen einmalig die gewünschten Surveys angelegt und auf die bereits
erfassten Ereignisse ausgerichtet werden: Onboarding-Ziel, Import-CSAT,
Importfehler, NPS, Paywall-Abbruch und Kündigungsgrund. Feature Flags und
Experimente können anschließend im Cookly-Admin-Dashboard verwaltet werden.

### Firebase / Android

1. Firebase-Projekt für `com.cookly.recipe` anlegen.
2. `google-services.json` nach `android/app/google-services.json` kopieren.
3. Den Service-Account als einzeiliges JSON in `FCM_SERVICE_ACCOUNT_JSON` speichern.
4. `VITE_PUSH_NOTIFICATIONS_ENABLED=true` für den App-Build setzen.
5. `npm run build:android` ausführen.

Ohne Firebase-Datei bleibt Server-Push deaktiviert; lokale Importbenachrichtigungen
funktionieren unverändert.

## Admin-Dashboard

`.env.admin.example` nach `.env.admin.local` kopieren und Werte setzen:

```powershell
npm run admin
```

Das Dashboard läuft ausschließlich auf `http://127.0.0.1:4174`. Externe API-Schlüssel
werden nur vom lokalen Node-Server gelesen und nie an den Browser gesendet.

## Datenvertrag

- Ereignisnamen stehen ausschließlich in `analytics/eventRegistry.ts`.
- PostHog enthält Detailanalyse und Session Replays.
- Convex speichert kanonische Produkt- und Serverereignisse sowie operative Aggregate.
- `billingUserId`, `anonymousId`, `sessionId`, `correlationId` und `operationId`
  verbinden Produktverhalten, Importe, Sentry, Marketing und Umsatz.
- Manuelle Rezepte sind unbegrenzt.
- Nach der [Freigabe](IMPORT_ROLLOUT.md) teilen sich Links und Fotos ein einmaliges Kontingent. Neue Konten starten mit 30, bestehende mit 120 abzüglich bisheriger Nutzung und zuzüglich ihrer Boni.

## Bestehende Nutzer

Der geschützte Admin-Endpunkt migriert jeweils 50 Nutzer:

```text
POST /admin/backfill
Authorization: Bearer <COOKLY_ADMIN_TOKEN>
Body: {"cursor":"<cursor aus vorheriger Antwort>"}
```

Wiederholen, bis `done: true` zurückgegeben wird.
