# Cookly · App Store · Runde 5

Die neun Motive kombinieren die Geräte aus Entwurf B mit der Farbwelt, Typografie und den Tellern aus A. Die ersten drei Motive zeigen das Speichern eines Reels. Die weiteren Motive zeigen das Umrechnen von Mengen, Kochen mit Timer, Planung, Einkauf, Fotoscan und das eigene Kochbuch.

## Quellen

Projektstand 5b41686. Die unveränderten v0-Ansichten liegen in `../runde4/screens/`. Die neuen Aufnahmen in `screens/` ergänzen eine andere Scrollposition, zwei Portionsgrößen, das Teilen-Menü der Cookly-Anleitung und die Einkaufsliste mit Platz für den vergrößerten Originalausschnitt. Für alle Aufnahmen gelten dieselben lokalen Testdaten vom 30.12.2026 um 9:41 Uhr. Die iOS- und Instagram-Ansichten stammen aus der Teilen-Anleitung in Cookly.

Die Portionswahl und die Zutaten in Bild 4 sind Originalausschnitte. Sie wurden für die Gegenüberstellung gruppiert. Die Pfeile sind Gestaltungselemente. Die Pancake-Karte in Bild 8 dient als Beispielvorlage für den Scan. Teller und Foto kommen aus `../source/` und `lab/assets/`, die Topf-Figuren aus `public/onboarding/`. Die Schriftarten sind Outfit aus der App und Fraunces Italic mit Lizenz in `../runde4/codex/`.

## Erzeugen

Aus diesem Ordner mit den im App-Projekt installierten Paketen ausführen. Die PNGs entstehen aus einem zusammenhängenden Panorama. Beide Größen sind sRGB ohne Transparenz. Die HTML-Ansicht verwendet komprimierte Vorschaubilder und funktioniert offline.

```sh
node render.mjs
node serie.mjs
```

Für neue Aufnahmen bei veränderter Oberfläche zuerst die gemeinsamen Screens mit `node ../runde4/capture.mjs` und die zusätzlichen Motive mit `node capture.mjs` erzeugen. Danach die Position der Ausschnitte im Entwurf mit `node render.mjs --draft` prüfen.
