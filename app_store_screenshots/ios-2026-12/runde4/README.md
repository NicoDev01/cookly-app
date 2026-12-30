# Cookly · App-Store-Screenshots · Runde 4

Die Entwürfe liegen separat von Runde 1 bis 3. Der Stand ist zur Auswahl, es wurde nichts hochgeladen.

## Bildquellen

Die PNGs in `screens/` stammen aus dem lokalen Cookly-Projekt (Stand b7b45a6) mit den aktuellen v0-Testdaten am 30.12.2026 um 9:41 Uhr. Die Menüleiste, der Kochmodus und die Teilen-Anleitung verwenden Cookly-Komponenten. Das iOS-Teilen-Blatt ist die In-App-Demo. Die ergänzenden JSON-Dateien enthalten die Koordinaten der originalen Zutaten, des Cookly-Symbols, des Wochentags und des Timers.

Für A kommen die Topf-Figuren aus `public/onboarding/pot-*.webp`, die Motive aus `lab/assets/` und der bereits vorhandene Teller aus `../source/plate-salmon.png`. Die Pancake-Karte ist eine Beispielvorlage für den Fotoscan. Die Schrift ist Outfit aus der App mit [Fraunces Italic](https://github.com/google/fonts/tree/main/ofl/fraunces) für die zweite Zeile, Lizenz in `codex/OFL.txt`.

## Neu erzeugen

Aus diesem Ordner mit den im Projekt installierten Node-Modulen und Chromium oder Chrome starten. Die vorhandenen Aufnahmen können ohne neuen Aufnahmelauf verwendet werden.

```sh
node capture.mjs
node codex/render.mjs
```

Einzelne Aufnahmen lassen sich mit `node capture.mjs share recipe` erneuern. Der Aufruf `node codex/render.mjs --draft` rendert nur eine Vorschau. Die fertigen PNGs entstehen aus einem gemeinsamen Panorama, das erst nach der Skalierung getrennt wird. Beide Größen sind RGB ohne Alpha.

Die blätterbare Einzelansicht für A entsteht mit `node vergleich.mjs --solo` unter `codex/serie.html`.

## Entwurf B und Vergleich

Mit `node gemini/render.mjs` wird der Gemini-Entwurf in beiden Auflösungen erstellt. Die große Serie wird aus einem zweiten Rendering bei vierfacher Pixeldichte erzeugt. Die Bilder beider Entwürfe liegen jeweils unter `1206x2622/` und `1320x2868/`. Die Übersicht jedes Entwurfs heißt `uebersicht.png`.

`node vergleich.mjs` erzeugt `vergleich.html` aus beiden Serien. Pfeiltasten wechseln die Motive, Escape kehrt vom Einzelvergleich zur Serie zurück.
