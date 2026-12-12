# Gemeinsame Rezeptimporte freigeben

**Der Build allein aktiviert die Umstellung nicht.** Der Zeitpunkt der einmaligen Freigabe in Convex entscheidet, welche Konten das neue Startangebot erhalten. Bis dahin bleiben die zwei bisherigen Kontingente aktiv.

## Was gilt ab Freigabe?

| Konto | Verfügbares Guthaben |
|---|---|
| Neu nach dem Stichtag | 30 einmalig, zuzüglich Boni und abzüglich Verbrauch |
| Bereits am Stichtag vorhanden | 120 plus alle bisherigen Gutschriften beider Arten und neue Boni, abzüglich bisheriger Linkimporte und Fotoscans |
| Pro | Unbegrenzt. Das restliche Free-Guthaben bleibt erhalten. |

Beispiel für ein Bestandskonto mit 42 Linkimporten, 60 Scans und einem alten Bonus von je 10. Es bleiben 38 von 140 Importen. Eine neue Gutschrift von 10 erhöht den Rest auf 48. Es gibt keine automatische monatliche Auffüllung.

- Ein neu gespeichertes Rezept zählt einmal, ob aus Instagram, TikTok, Facebook, einer Website oder einem Fotoscan. Mehrere Seiten eines Rezepts und ein zusätzliches Gerichtsfoto zählen zusammen als ein Import. Bei mehreren Rezepten zählt jedes einzeln.
- Laufende Vorgänge reservieren einen Platz. Fehlgeschlagene Versuche und bereits vorhandene Rezepte verbrauchen keinen weiteren Import. Ein alter, bereits abgerechneter Entwurf wird beim Speichern nicht erneut berechnet.
- Manuelle Rezepte und normale Bilder bleiben kostenlos. Das Löschen eines Rezepts füllt das Guthaben nicht auf.
- Die Zähler `usageStats.linkImports` und `usageStats.photoScans` bleiben im Konto getrennt. Für Auswertungen nach Anbieter weiterhin die Importereignisse verwenden. Keine Umschreibung von Konten oder alten Bonusbuchungen.

## Reihenfolge beim nächsten Release

1. Convex mit dem neuen Schema, dem Index und den Funktionen bereitstellen. Vor der Freigabe liefert `users:signupImportLimit` noch keinen Wert. Web-App und native Builds mit beiden Profilzuständen ausliefern. Ein neuer Client braucht die neue Convex-Abfrage im Onboarding.
2. [App-Store-Beschreibung](APP_STORE_LISTING.md), [Update-Text](APP_STORE_LISTING_1.5.1.md) und [Google Play](play-store-description.md) für den Release übernehmen. Auch Screenshots und lokalisierte Einträge prüfen. Den neuen Website-Stand aus dem separaten Projekt `cookly-website` für die Freigabe bereithalten.
3. Verfügbarkeit der neuen Builds in beiden Stores und das iOS-Teilen-Menü auf einem Gerät prüfen. Alte Builds enthalten feste Angaben und können zwei Zähler zeigen, obwohl der Server bereits gemeinsam rechnet. Erst wenn die neuen Builds allgemein verfügbar sind, die Mindestversion für alte Builds entsprechend setzen und die Web-App aktualisieren.
4. Zum abgestimmten Start das gemeinsame Kontingent in Produktion aktivieren und die neuen Texte veröffentlichen. Der folgende interne Aufruf liefert den Stichtag in Millisekunden. Wiederholen verschiebt ihn nicht.

```powershell
npx convex run users:activateSharedImports '{}' --prod
npx convex run users:signupImportLimit '{}' --prod
```

5. Der zweite Aufruf muss 30 ergeben. Mit Testkonten beide Profilzustände, den letzten Import aus beiden Richtungen, eine normale Bildanlage bei leerem Guthaben und Pro prüfen. Für neue Gutschriften wie bisher `grants:preview` und `grants:grant` mit einer neuen Batch-ID ohne `feature` verwenden. Eine Rücknahme über `grants:revoke` berücksichtigt die ursprüngliche Buchungsart.

**Bei Problemen** den Freigabeeintrag nicht löschen und die alte Berechnungslogik nicht wieder einspielen. Sobald jemand über seine frühere Einzelgrenze hinaus importiert oder einen gemeinsamen Bonus erhalten hat, wäre die alte Aufteilung inkonsistent. Stichtag und Buchungen behalten und die betroffene Funktion korrigieren.

## Den Startwert beurteilen

Neue Konten ab Freigabe getrennt von Bestandskonten betrachten. Nach 7 und 30 Tagen je Anmeldewoche erste erfolgreiche Importe, Rückkehr, Verteilung nach Quelle, Fehler, erreichte Limits und Pro-Käufe auswerten. Bei kleinen Gruppen absolute Zahlen und Nutzerfeedback berücksichtigen. Keine automatische Preis- oder Limitänderung.
