# Cookly Performance-Ist-Zustand (03.12.2026)

Nur gemessen, nichts am Code geändert. App-Stand: 1.5.1 (versionCode 54), Convex 1.50.0.

## Kurzfazit

| Bereich | Messwert | Einordnung |
|---|---|---|
| **Import (Link → Rezept)** | p50 4–8 s, p90 ~19 s | **Größter spürbarer Bottleneck.** Zeit steckt nach dem Scrape (KI-Extraktion + Speichern), nicht im Code-Rechnen. |
| Convex-Functions | p50 10–40 ms | Schnell. `npx convex insights`: keine Probleme (72 h). |
| Start-JS (lokal im WebView) | ~490 kB roh / ~158 kB gzip | Mittel. react-dom 205 kB, Sentry ~83 kB roh im Startpaket. |
| Kaltstart Android (Feld) | bis 1.4.19: 19–23 Events „slow“ (p50 ~3,4 s); seit 1.4.20: 0 | Altes Problem scheint weg, Messung aber schwach (siehe unten). |
| Kaltstart Desktop (Labor) | FCP 184 ms, LCP 468 ms | Nicht repräsentativ (32-Kern-PC, kein Throttling). |

## 1. Import-Dauer (Prod, `analyticsEvents`, seit 03.11.2026)

`import_succeeded`, `durationMs` = Ende minus Anlage der Operation; `scrapeMs` = Laden des Beitrags.

| Anbieter | n | Gesamt p50 | Gesamt p90 | Scrape p50 | Scrape p90 | Nach Scrape p50 | Nach Scrape p90 |
|---|---|---|---|---|---|---|---|
| Instagram | 110 | 7,9 s | 18,9 s | 0,5 s | 8,5 s | 2,8 s | 8,0 s |
| TikTok | 96 | 5,9 s | 19,5 s | 0,5 s | 14,2 s | 4,5 s | 10,7 s |
| Website | 19 | 3,9 s | 6,0 s | – | – | – | – |

Seit Juli nach Weg (alle Events):

| Pfad | n | p50 | p90 |
|---|---|---|---|
| Instagram Schnellweg (`page`/`hit`) | 46 | 3,1 s | 7,4 s |
| Instagram Primary (Apify) | 29 | 11,3 s | 21,4 s |
| TikTok Schnellweg (`page`/`hit`) | 68 | 5,3 s | 11,3 s |
| TikTok `fast=thin` (Schnellweg zu dünn) | 11 | 20,9 s | 26,6 s |
| Foto-Scan KI (`import_ai_completed`) | 17 | 4,4 s | 20,2 s |

Fehlschläge seit 03.11.: 28 (TikTok `NO_RECIPE_CONTENT` 9, Instagram `API_UNAVAILABLE` 7, `IMPORT_FAILED` 11, sonstige 1). Instagram-Fehler brechen erst nach p50 **55 s** ab.

**Erkenntnisse**
- Wenn der Schnellweg greift, ist der Scrape fast immer schnell (p50 0,5 s). Die Ausreißer (p90 8–14 s) entstehen, wenn er nicht greift (Fallback auf Apify oder „thin“).
- Der stabile Hauptblock liegt nach dem Scrape, also bei Gemini-Extraktion und Speichern: p50 3–4,5 s.
- Fehlgeschlagene Instagram-Imports lassen Nutzer fast eine Minute warten, bevor der Fehler kommt.

## 2. Convex-Functions (Prod-Logs, 1000 Ausführungen, 02.12. 05:29 bis 03.12. 01:25 UTC)

| Function | Aufrufe | p50 | p90 | gelesen |
|---|---|---|---|---|
| `recipes:get` | 139 | 13 ms | 22 ms | 245 kB |
| `recipes:listPreviews` | 19 | 21 ms | 135 ms | 787 kB |
| `categories:getCategoriesWithStats` | 17 | 38 ms | 69 ms | 622 kB |
| `shopping:getShoppingList` | 25 | 18 ms | 23 ms | 135 kB |
| `importCanary:samples` (Cron) | 20 | 158 ms | 184 ms | **3,9 MB** (100 Docs/Lauf) |
| `integrations:processJobs` (Cron) | 240 | 129 ms | 157 ms | 0 |

**Erkenntnisse**
- Keine Function ist langsam. Das Backend ist kein Bottleneck für die gefühlte Geschwindigkeit.
- Budget, nicht Speed: `importCanary:samples` liest in diesem Zeitraum am meisten Daten, mehr als alle Nutzer-Queries zusammen. `integrations:processJobs` läuft alle ~5 min (~290 Function Calls pro Tag), meist ohne Arbeit.
- Wenig Nutzerverkehr im Fenster, daher sind die p90-Werte nur grob belastbar.

## 3. Bundle (Prod-Build, `vite build`, ohne Sentry-Upload)

Beim Start geladen: `index` + `vendor-base` + `vendor-convex` + CSS.

| Chunk | roh | gzip | Inhalt |
|---|---|---|---|
| `vendor-base` | 357 kB | 116 kB | react-dom 205 kB, @sentry/* ~83 kB, react-router 39 kB |
| `vendor-convex` | 87 kB | 25 kB | convex 77 kB, @convex-dev/auth 6 kB |
| `index` (App-Code) | 59 kB | 21 kB | eigener Code |
| `index.css` | 110 kB | – | Tailwind + App-Styles |
| `vendor-posthog` (lazy, idle) | 309 kB | 101 kB | posthog-js |
| Material-Symbols-Font | 135 kB | – | erst bei Bedarf |

In der App liegen die Dateien lokal, deshalb zählt die **rohe Größe** (Parse- und Ausführungszeit), nicht gzip. Start-JS ≈ 490 kB roh.

**PostHog:** Wird verzögert geladen (gut). Danach lädt es aber zusätzlich über das Netz: `posthog-recorder.js` (Session-Recording ist aktiv), `surveys.js`, `dead-clicks-autocapture.js`, `web-vitals-with-attribution.js`. Auf schwachen Android-Geräten und im Mobilfunk kostet das CPU und Datenvolumen.

## 4. Kaltstart

- **Feld (Prod):** `screen_load_slow` (>2 s) trat nur bis Android 1.4.19 auf (n=45, p50 ~3,4 s, max 7,4 s, `root`/`welcome`). Seit 03.11. gab es 38 andere gespiegelte Android-Events aus 1.4.20/1.5.0, aber kein einziges „slow“.
- **Labor (Desktop-Browser, Prod-Build):** FCP 184 ms, LCP 468 ms, keine Long Animation Frames >50 ms. Auf einem 32-Kern-PC ohne CPU-Drosselung ist das nur eine Untergrenze.

**Schwäche der Messung:** `screen_load_*` (`components/AnalyticsLifecycle.tsx`) misst nur die Zeit bis zum nächsten Frame nach dem Routenwechsel, nicht bis die Daten sichtbar sind. Nur „slow“ wird nach Convex gespiegelt, `screen_load_completed` geht nur an PostHog. Die Werte für „Rezeptliste geladen“, „Rezept offen“ oder Tab-Wechsel mit Daten sind damit **unbekannt**.

## 5. Was noch fehlt (braucht Gerät oder Login)

1. Echter Geräte-Trace Android: per USB verbinden, `chrome://inspect` → Performance-Trace beim Kaltstart und beim Scrollen der Rezeptliste. Zum Messzeitpunkt war kein Gerät verbunden.
2. iOS: Safari Web Inspector auf dem iPhone.
3. Eingeloggte Screens (Rezeptliste, Rezeptseite, Kategorien) mit echten Daten: Re-Renders, Bildladezeit.
4. PostHog-Feldwerte (`screen_load_completed`, Web Vitals von PostHog), sie liegen nicht in Convex.

## 6. Tools, die dabei helfen

| Tool | Wofür | Hinweis |
|---|---|---|
| Chrome DevTools MCP (`chrome-devtools-mcp`) | Performance-Traces und Lighthouse direkt aus Claude Code, auch gegen ein laufendes Chrome (`--browser-url`) | offiziell von Google; [Blog](https://developer.chrome.com/blog/chrome-devtools-mcp?authuser=9), [DebugBear](https://www.debugbear.com/blog/chrome-devtools-mcp-performance-debugging) |
| `npx convex insights` | Health-Check Convex (OCC, Limits), 72 h | hier gelaufen: ohne Befund; [Convex Changelog](https://ship.convex.dev/changelog/vol-14-insights-deployment-health-dashboard) |
| Convex Usage → „Database bandwidth“ je Function | Bandbreiten-Fresser finden | Dashboard, Team-Einstellungen |
| PostHog-Plugin (Claude) | PostHog-Daten (Web Vitals, `screen_load_completed`) direkt abfragen | Partner-Plugin im Anthropic-Verzeichnis |
| React Scan | Re-Renders sichtbar machen (nur Dev) | [GitHub](https://github.com/aidenybai/react-scan); Bestof.js empfiehlt inzwischen „React Doctor“ ([Quelle](https://bestofjs.org/projects/react-scan)), Status ungeprüft |
| React DevTools Profiler | Re-Render-Ursachen pro Komponente | Standard |
| Perfetto / `adb shell am start -W` | Android-Kaltstart nativ messen | braucht Gerät |
| Community-Plugins „Perf Profiler“, „Web Vitals Auditor“ | Lighthouse/Vitals-Workflows | Community-Tier, Qualität ungeprüft |

Nicht passend: `fast-anything` (Rust-Portierung reiner CPU-Funktionen), denn Cookly hat keine solchen Hotspots.

## Messmethode (zum Wiederholen)

- Import- und Event-Daten: `npx convex data analyticsEvents --prod --limit 8000 --format jsonl` (insgesamt 1805 Events, ab 17.07.2026), lokal aggregiert.
- Function-Zeiten: `npx convex logs --prod --history 3000 --success --jsonl` (CLI liefert max. 1000).
- Bundle: `npx vite build --mode production --outDir <tmp> --sourcemap`, Aufschlüsselung über Sourcemaps.
- Labor-Start: `vite preview` des Builds, Performance-API (Paint, LCP, Long Animation Frames), Pane sichtbar. Ein erster Lauf mit verborgenem Pane ergab einen falschen FCP von 7,7 s (Hintergrund-Drosselung) und wurde verworfen.
