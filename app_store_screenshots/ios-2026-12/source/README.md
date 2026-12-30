# Cookly · App Store · Dezember 2026

Aus dem Projektverzeichnis mit installiertem Playwright und Chromium oder Chrome starten.

```sh
node app_store_screenshots/ios-2026-12/source/render.mjs
```

Der Befehl erzeugt beide PNG-Serien und die Übersicht aus den lokalen Fotos und den aktuellen v0-Ansichten. Beide Vergleichsübersichten bleiben erhalten. Die Testuhr steht auf dem 23. Dezember 2026 um 9:41 Uhr. Das Teilen-Blatt stammt aus der iOS-Anleitung. Beim Kochmodus läuft der Timer für Schritt 3.

Die vergrößerten Elemente werden hochauflösend aus dem Browserbild ausgeschnitten. Beim zweiten Durchgang werden ihre Originale für das Hintergrundbild ausgeblendet. Die Logos der vier Quellen, die Doppelseite mit Pancakes und die beiden Teller sind Gestaltungselemente der Store-Bilder. Die übrigen Bedienelemente liefert das Lab. Das Cookly-Symbol der Teilen-Anleitung wird für die Vergrößerung aus der höher aufgelösten iOS-Vorlage desselben Motivs geladen. Bei der Aufnahme erhalten die hervorgehobenen Gruppen im Teilen-Blatt, Wochenplan und in der Einkaufsliste etwas zusätzlichen Platz.

## Bildquellen

Alle Gerichte wurden für Cookly mit der integrierten OpenAI-Bildgenerierung erstellt. Es wurden keine fremden Fotos übernommen. Die Bilddateien sind im Projekt abgelegt, zur Screenshot-Erzeugung ist keine neue Generierung erforderlich.

- `lab/assets/lachs.webp` und `public/add-recipe/demo-lachs.webp` verwenden dieselbe Datei im Hochformat. Das Motiv wurde von 1086 × 1448 auf 1200 × 1600 skaliert.
- `lab/assets/{carbonara,bowl,schnitzel,pancakes,tiramisu}.webp` enthalten die fünf Querformate.
- `lab/assets/categories/` enthält 16 mittige Ausschnitte des Kontaktbogens in der Reihenfolge Pasta, Salat, Frühstück und Dessert.
- `plate-salmon.png` und `plate-pasta.png` wurden mit transparentem Hintergrund erzeugt. Die Originale mit 1254 × 1254 Pixeln wurden auf 1536 × 1536 skaliert und am äußeren Rand kreisförmig maskiert. Im Panorama werden sie mit maximal 969 Pixeln Breite verwendet.

## Prompts der Food-Fotos

Jeweils den gemeinsamen Text und den Motivtext kombinieren.

Premium cookbook food photograph, lifelike and effortless, bright directional natural window light, appetizing natural texture, no hands, no type, no logos or watermark. Off-white handmade ceramic plate on a warm ivory stone tabletop, with a corner of natural linen peeking into the background. Crisp focus on the whole dish, depth of field gently falls away towards the far rim. Beautiful but approachable home cooking.

### lachs

Portrait 3:4 editorial food photo. Viewed from 50 degrees above the table, a close-up of one beautifully browned juicy salmon fillet with glossy caramelized honey-soy glaze, scattered tan sesame seeds and green scallion curls, vivid green steamed broccoli florets and a bed of fluffy white basmati rice. The salmon runs on an appetizing diagonal from bottom left to upper right. Hero salmon, rice and broccoli must all be inside the central horizontal band (middle 55% of frame) for safe later horizontal crops. No extra garnishes. Dish fills image width. Sharp rich details, bright and fresh, no excessive glaze.

### carbonara

Landscape 6:5 photo. A generous twist of authentic Roman spaghetti carbonara, yellow silky egg and pecorino sauce with lots of golden crisp guanciale pieces on top and cracks of black pepper, finely grated pecorino. 55 degree angle. No parsley or cream. Glossy appetizing pasta almost filling the photo.

### bowl

Landscape 6:5 photo, 70-degree high angle. A single vivid Buddha bowl with quinoa, fresh avocado fan, crunchy roasted chickpeas, purple cabbage, orange carrots in fine strips, radish slices, mint and baby greens, a little tahini drizzle. Food fills the image, rich complementary colours.

### schnitzel

Landscape 6:5 photo. Authentic Austrian Wiener Schnitzel with light airy billowing golden crinkled crust, a lemon wedge on top, small side of glossy sliced Viennese yellow potato salad with chives and a spoon of cranberry compote. 55 degree angle, food nearly filling image.

### pancakes

Landscape 6:5 photo. 35-degree angle of a stack of four golden fluffy homemade pancakes topped with fresh plump blueberries, a small pat of melting butter, glistening amber maple syrup running down the sides, blueberries on plate. Stack fills photo but whole top visible, warmly backlit.

### tiramisu

Landscape 6:5 photo. 35 degree angle of a single generous square slice of Italian tiramisu with luscious visible layers of mascarpone cream and coffee soaked savoiardi, rich cocoa powder dusting on top, subtle irregular natural edges, a few dark chocolate curls on one corner. Dessert nearly fills frame.

## Kontaktbogen

Square 4 by 4 FOOD PHOTO CONTACT SHEET. Exactly sixteen equally sized SQUARE photographic tiles in a strict seamless 4x4 grid. No gaps, no borders, no dividers, no labels, no text. Four photographs per row. Separate appetizing photograph in every cell, one dish fills the frame per tile. Cream white stoneware, close up natural daylight, vibrant fresh ingredients, bright pale background. High-end photoreal cookbook photography. No people or hands. Top row ONLY pasta from left to right: spaghetti carbonara, rigatoni in red tomato sauce with basil, pesto fusilli, ricotta ravioli with sage. Second row ONLY salads: avocado quinoa bowl, caprese tomato mozzarella salad, Greek feta salad, beet and orange salad with arugula. Third row ONLY breakfast: blueberry pancakes, berry granola yogurt bowl, fried egg on avocado toast, Belgian waffles with strawberries. Last row ONLY desserts: tiramisu, raspberry cheesecake slice, chocolate lava cake, mango panna cotta. Strict 4 equal rows of four images. 1:1 square format.

## Freigestellte Teller

A single high-resolution photorealistic overhead cutout, directly from 90 degrees above, perfectly circular, complete white ceramic dinner plate, thin handmade sandy speckled rim. The entire plate including rim is visible against transparent alpha, centered, fills 95% of the square frame, nothing outside the plate including NO SHADOW beyond the rim. Delicious rustic editorial food photography, natural warm light from top left, vivid and crisp fine realistic details. Food fills the plate to a narrow rim. No cutlery, no hands, no other objects, no text, no graphics, no table. 1536 by 1536 square. Dish:

### salmon

A generous glossy honey-soy roasted salmon fillet with fresh green spring onion and sesame seeds across a bed of fluffy basmati rice, and vibrant steamed broccoli, very appetizing.

### pasta

A twist of bright yellow glossy Roman spaghetti carbonara, generously speckled with freshly cracked black pepper, pecorino and delicious crisp golden chunks of guanciale. No other garnish.
