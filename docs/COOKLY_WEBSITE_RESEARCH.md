# Cookly App – Umfassendes Produkt-, Feature- & Website-Recherche-Dokument

**Stand der Analyse:** Version **1.5.1 (Build 49)** (November 2026)  
**Ziel dieses Dokuments:** Vollständige Wissens- und Textbasis („Single Source of Truth“) für die Konzeption, das Design, das Copywriting und die SEO-/FAQ-Struktur der offiziellen Cookly-Website (**`https://cookly-app.com`**).

---

## Inhaltsverzeichnis

1. [Produkt-Identität, Kernproblem & Wertversprechen](#1-produkt-identität-kernproblem--wertversprechen)
2. [Zielgruppen & konkrete Anwendungsfälle](#2-zielgruppen--konkrete-anwendungsfälle)
3. [Feature-Säule 1: Alle 4 Wege zum Rezept (Das „Plus-Menü“)](#3-feature-säule-1-alle-4-wege-zum-rezept-das-plus-menü)
4. [Feature-Säule 2: Import-Intelligenz unter der Haube (Social Media & Websites)](#4-feature-säule-2-import-intelligenz-unter-der-haube-social-media--websites)
5. [Feature-Säule 3: Die Rezeptansicht & Quality-of-Life-Details](#5-feature-säule-3-die-rezeptansicht--quality-of-life-details)
6. [Feature-Säule 4: Der interaktive Kochmodus („Kochmodus“)](#6-feature-säule-4-der-interaktive-kochmodus-kochmodus)
7. [Feature-Säule 5: Organisation, Kategorien, Favoriten & Intelligente Suche](#7-feature-säule-5-organisation-kategorien-favoriten--intelligente-suche)
8. [Feature-Säule 6: Der Wochenplaner („Wochenplan“)](#8-feature-säule-6-der-wochenplaner-wochenplan)
9. [Feature-Säule 7: Die smarte Supermarkt-Einkaufsliste („Einkaufsliste“)](#9-feature-säule-7-die-smarte-supermarkt-einkaufsliste-einkaufsliste)
10. [Onboarding, Konto, Plattformen, Design & Technik-Highlights](#10-onboarding-konto-plattformen-design--technik-highlights)
11. [Preismodell & Kontingente: Cookly Free vs. Cookly Pro](#11-preismodell--kontingente-cookly-free-vs-cookly-pro)
12. [Ehrliche Produktgrenzen (Was die Website NICHT versprechen darf)](#12-ehrliche-produktgrenzen-was-die-website-nicht-versprechen-darf)
13. [Konkreter Leitfaden & Baustein-Katalog für die Cookly-Website](#13-konkreter-leitfaden--baustein-katalog-für-die-cookly-website)

---

## 1. Produkt-Identität, Kernproblem & Wertversprechen

### Was ist Cookly?
**Cookly** ist ein KI-gestütztes digitales Kochbuch, kombiniert mit einem Wochenplaner, einem interaktiven Kochassistenten und einer smarten Supermarkt-Einkaufsliste. Cookly ist nativ für **iOS** (Apple App Store: `id6809963985`) und **Android** (Google Play Store) sowie als **Web-App** (`https://cookly-app.com`) verfügbar und synchronisiert alle Daten in Echtzeit über die Cloud.

### Das Alltagsproblem („Vorher ohne Cookly“)
Fast jeder kennt das Rezept-Chaos im Alltag:
- Tolle Kochvideos landen in den **Instagram-Lesezeichen**, bei **TikTok** oder in **Facebook-Gruppen** – und verschwinden dort im Feed.
- Rezepte aus dem Internet kleben auf **endlosen Food-Blogs** voller Werbung, Pop-ups und langer Lebensgeschichten, bevor endlich die Zutatenliste beginnt.
- Lieblingsgerichte aus **Kochbüchern, Zeitschriften oder von Oma handgeschriebene Zettel** bleiben auf Papier oder verstauben als Screenshots zwischen Urlaubsfotos in der Handy-Galerie.
- Beim Kochen und Einkaufen fehlt dann die Übersicht: Im Supermarkt steht man vor dem Regal und weiß nicht, was in welchem Screenshot stand; beim Kochen geht ständig der Handy-Bildschirm aus, man muss im Reel hin- und herspulen und Mengen für 4 statt 2 Personen im Kopf umrechnen.

### Die Lösung („Nachher mit Cookly“)
Cookly schließt genau die Lücke zwischen **Inspirieren lassen → Sammeln → Planen → Einkaufen → Kochen**:
1. **Sammeln**: Jedes Rezept – egal ob Reel, TikTok, Blogartikel, Buchseite oder handgeschriebener Zettel – wird in Sekunden in das immer gleiche, aufgeräumte Rezeptformat übertragen.
2. **Finden**: Mit einer einzigen intelligenten Suche findet man Rezepte nicht nur nach Namen, sondern nach vorhandenen Zutaten im Kühlschrank – sogar über Oberbegriffe (z. B. findet `„Pasta“` auch *Spaghetti* und *Rigatoni*, `„Käse“` auch *Feta* und *Parmesan*) und mit Tippfehler-Toleranz.
3. **Planen & Einkaufen**: Gerichte lassen sich mit einem Tippen auf die Woche verteilen; alle Zutaten landen auf Wunsch per 1-Tap gesammelt auf der Einkaufsliste – automatisch aufaddiert (`300 ml + 1 l = 1,3 l`) und nach Supermarkt-Abteilungen sortiert.
4. **Kochen**: Im ablenkungsfreien Kochmodus bleibt das Display wach, Timer starten direkt per Tipp aus dem Text, der Ofen wird rechtzeitig vor Schritt 1 angemahnt und die passenden Zutatenmengen stehen direkt im Satz.

---

## 2. Zielgruppen & konkrete Anwendungsfälle

### Zielgruppe 1: Social-Media-Foodies (Instagram, TikTok & Facebook)
- **Situation**: Entdecken jeden Tag inspirierende 30-Sekunden-Kochvideos auf Instagram oder TikTok, kochen aber fast nichts davon nach, weil das Rezept im Video versteckt, auf Englisch oder schwer wiederzufinden ist.
- **Cookly-Nutzen**: Direkt über das Teilen-Menü aus Instagram, TikTok oder Facebook an Cookly senden. Cookly liest Beschreibung, Untertitel und bei TikTok-Videos ohne Text sogar die gesprochene Tonspur per KI-Spracherkennung aus und übersetzt fremdsprachige Rezepte auf Wunsch automatisch ins Deutsche.

### Zielgruppe 2: Kochbuch-Sammler & Familienrezept-Bewahrer
- **Situation**: Besitzen viele gedruckte Kochbücher, Zeitschriftenausschnitte oder Zettel mit handschriftlichen Familienrezepten.
- **Cookly-Nutzen**: Abfotografieren per **KI-Foto-Scanner** – wahlweise ein mehrseitiges Rezept (bis zu 3 Seiten zu einem Rezept kombiniert) oder im **Bulk-Modus („Mehrere Rezepte“)** gleich ein ganzer Stapel auf einmal. Ab sofort sind alle Buchrezepte durchsuchbar, umrechenbar und auf dem Smartphone immer dabei.

### Zielgruppe 3: Feierabend-Köche & „Was koche ich heute?“-Suchende
- **Situation**: Kommen abends heim, haben noch 2–3 Zutaten im Kühlschrank und maximal 30 Minuten Zeit.
- **Cookly-Nutzen**: In der Suche `„Zucchini Feta“` eintippen und sofort passende eigene Rezepte sehen – inklusive Anzeige der gefundenen Zutat. Oder in den Favoriten direkt den Schnellfilter **`Bis 30 Min`** bzw. die Sortierung **`Schnellste zuerst`** wählen.

### Zielgruppe 4: Familien, Paare, Meal-Prepper & Wochenplaner
- **Situation**: Wollen einmal pro Woche strukturiert einkaufen statt fünfmal planlos in den Supermarkt zu rennen, und den Essensplan einfach untereinander abstimmen.
- **Cookly-Nutzen**: Wochentage + flexiblen Bereich „Ohne festen Tag“ planen, bei Bedarf die komplette Vorwoche per 1-Tap übernehmen, alle Zutaten der ganzen Woche auf einmal in den Einkaufszettel schieben und Wochenplan wie Einkaufsliste sauber formatiert über WhatsApp/iMessage teilen.

---

## 3. Feature-Säule 1: Alle 4 Wege zum Rezept (Das „Plus-Menü“)

Mit Version 1.5.1 wurde der `+`-Button als übersichtliches, per Wischgeste schließbares Bottom-Sheet (`AddRecipeSheet`) neu gestaltet und bietet **vier klare Einstiege**:

### Weg A: Direkt aus anderen Apps teilen (1-Tap Share Extension / SendIntent)
- Direkt in **Instagram, TikTok, Facebook oder jedem Browser (Safari/Chrome)** auf „Teilen“ tippen und **Cookly** als Ziel wählen.
- **Interaktive In-App-Anleitung (`ShareDemo`)**: Direkt im Plus-Menü erklärt eine animierte Vorschau exakt den Ablauf – automatisch angepasst an das eigene Betriebssystem (**iOS vs. Android**) und umschaltbar für **Instagram, TikTok, Facebook und Web**.
- **App-Schnellstart-Buttons**: Aus der Anleitung heraus lassen sich Instagram, TikTok oder Facebook mit einem Tipp direkt öffnen.
- **Android-Zurück-Komfort**: Wird ein Rezept auf Android aus Instagram oder TikTok an Cookly geteilt, führt ein Druck auf die System-Zurück-Taste nach dem Speichern direkt wieder in die Ursprungs-App zurück.

### Weg B: Link einfügen („Link einfügen“)
- Kopierten Link per 1-Tap auf den **`Einfügen`**-Button aus der Zwischenablage übernehmen.
- **Automatische Quellen-Erkennung**: Noch vor dem Absenden erkennt Cookly anhand der URL den Anbieter und zeigt das passende Badge (**Instagram-Beitrag**, **TikTok-Video**, **Facebook-Beitrag** oder den Hostnamen der **Webseite**).

### Weg C: KI-Foto-Scanner („Foto scannen“ – Kamera & Mediathek)
Nutzt Google Gemini Vision (`gemini-3.5-flash-lite`, mit automatischem Fallback auf `gemini-3.1-flash-lite`) und unterscheidet **zwei spezialisierte Scan-Modi**:

#### Modus 1: „Ein Rezept“ (Mehrseiten-Scan + optionales Foto vom Gericht)
- **Bis zu 3 Rezeptseiten zu 1 Rezept verbinden**: Perfekt für Kochbuch-Doppelseiten (z. B. Seite 1 Zutaten, Seite 2–3 Zubereitung) oder mehrere Screenshots eines langen Online-Rezepts. Die KI liest alle Seiten gemeinsam aus und führt Zutaten und Schritte ohne Dubletten zu einem einzigen Rezept zusammen.
- **Nummerierte Seitenvorschau**: Gewählte Seiten erscheinen mit Nummern (`1`, `2`, `3`), lassen sich vor dem Scan per Vollbild-Vorschau prüfen und einzeln entfernen.
- **Optionales „Foto vom Gericht“**: Neben den Textseiten kann separat ein Foto des fertigen Essens mitgegeben werden, das als Rezept-Titelbild verwendet wird.
- **Automatisches KI-Gerichtsbild**: Wurde kein eigenes Gerichtsfoto ausgewählt, erzeugt Cookly nach dem Scan im Hintergrund automatisch ein passendes Food-Foto passend zum Rezepttitel.

#### Modus 2: „Mehrere Rezepte“ (Bulk-Import für ganze Rezeptstapel)
- Mehrere Fotos auf einmal aus der Fotomediathek auswählen oder nacheinander fotografieren – **jedes Foto wird automatisch als eigenes, separates Rezept** verarbeitet und gespeichert.
- Ideal, um ganze Rezeptordner, Zeitschriftensammlungen oder Screenshot-Archive in einem Durchgang zu digitalisieren.
- **Intelligenter Kontingent-Schutz**: Prüft das verbleibende Free-Scan-Kontingent bereits vor dem Hochladen und begrenzt den Stapel sauber mit einem Hinweis, statt mitten im Stapel unvorbereitet abzubrechen.

#### Hintergrund-Verarbeitung ohne Wartezeit (`PhotoScanHost`)
- Nach dem Tippen auf Start schließt sich das Menü sofort; eine dezente Statuskarte am unteren Bildschirmrand zeigt den Live-Fortschritt (z. B. *„Rezept wird gescannt …“* bzw. *„Rezept X von Y wird gescannt …“*).
- Man kann währenddessen normal durch Rezepte, Wochenplan oder Einkaufsliste navigieren.
- **Serverseitige Sicherheit**: Die Speicherung läuft auf dem Server (`saveRecipe: true`) – selbst wenn die App geschlossen wird oder das Display ausgeht, geht der laufende Scan nicht verloren.

### Weg D: Selbst schreiben & Rezepte bearbeiten (`ManualRecipeForm`)
Für eigene Kreationen, spontane Notizen und nachträgliche Anpassungen an importierten Rezepten:
- **Smart-Paste für Zutaten (`splitIngredientLines`)**: Kopiert man eine komplette Zutatenliste (z. B. aus Notizen, Chat oder E-Mail) in ein einziges Feld, erkennt Cookly Zeilenumbrüche, Bulletpoints (`•`, `-`, `1.`) und vorangestellte Mengenangaben (z. B. `„250 g Mehl“`, `„1/2 TL Salz“`, `„2 EL Olivenöl“`) und teilt den Block automatisch in einzelne Zeilen mit getrennter **Menge** und **Zutat** auf.
- **Smart-Paste für Zubereitung (`splitInstructionText`)**: Mehrzeilige oder nummerierte Anleitungen (`1.`, `Schritt 2:`) werden beim Einfügen automatisch in einzelne nummerierte Schritte aufgetrennt.
- **Standard- & eigene Kategorien**: Auswahl aus **14 Standardkategorien** (*Pasta, Salat, Suppe, Fleisch, Fisch, Vegetarisch, Vegan, Backen, Dessert, Frühstück, Snack, Beilage, Getränke, Sonstiges*) oder schnelles Erstellen komplett eigener Kategorien per **`+ Eigene`**.
- **Individuelle Schritt-Icons**: Jeder Schritt erhält automatisch ein passendes kulinarisches Symbol (Material Symbols), das sich bei Bedarf auch manuell anpassen lässt.
- **KI-Bildgenerierung per Knopfdruck**: Wer selbst kein Foto vom Gericht hat, generiert direkt im Formular per **`KI-Bild generieren`** ein passendes Titelbild anhand des Rezeptnamens.
- **Integrierter Bild-Editor (`ImageEditor`)**: Jedes hochgeladene Foto lässt sich direkt in der App frei **zuschneiden** (mit Drittel-Regel-Hilfslinien), in **90°-Schritten drehen** und per **Pinch/Mausrad zoomen**. Bilder werden clientseitig komprimiert und erhalten einen **Blurhash** für verzögerungsfreies Laden.

---

## 4. Feature-Säule 2: Import-Intelligenz unter der Haube (Social Media & Websites)

Diese technischen Raffinessen erklären auf der Website glaubwürdig, *warum* Cookly selbst dort funktioniert, wo einfache Link-Importer scheitern:

- **Instagram-Import**: Verarbeitet Posts, Reels und `/share/`-Links mit parallelem Scraper-Hedging (ein zweiter Scraper startet bei Verzögerung nach 15 Sekunden als Backup), um möglichst schnell und zuverlässig an Bild und Beschreibung zu kommen.
- **TikTok-Import mit 3-Stufen-Rettung (inkl. KI-Spracherkennung)**:
  1. Löst Kurzlinks (`vm.tiktok.com`, `vt.tiktok.com`) automatisch auf und liest die Video-Caption.
  2. Lädt vorhandene Video-Untertitel (`.vtt`) herunter und kombiniert sie mit der Beschreibung.
  3. **KI-Audio-Transkription (Speech-to-Text Fallback)**: Steht das Rezept im Video *weder* in der Beschreibung *noch* in den Untertiteln (Text insgesamt < 220 Zeichen), weil der Creator die Zutaten nur spricht, erkennt Cookly das automatisch, startet einen gezielten zweiten Lauf mit Video-Transkription, kombiniert gesprochenen Text mit der Caption und korrigiert typische Spracherkennungs-Fehler bei Kochbegriffen (z. B. *„kaneloni“ → „Cannelloni“*) automatisch.
- **Facebook-Import**: Unterstützt reguläre Beiträge, Reels, `fb.watch` und Share-Links inklusive Texterkennung aus angehängten Bildern (`ocrText`).
- **Webseiten-Import mit `< 1 Sekunde` Fast-Path**:
  - **Stufe 1 (Fast-Path)**: Nutzt eine Website saubere `schema.org/Recipe` JSON-LD-Daten auf Deutsch, liest Cookly Titel, Zutaten, Schritte, Portionen, Zeit und Bild **in unter einer Sekunde direkt** aus – komplett ohne Warten auf die KI.
  - **Stufe 2 & 3 (HTML, Jina AI Reader & Gemini)**: Bei unstrukturierten Food-Blogs, fremdsprachigen Seiten (inkl. automatischer Übersetzung ins Deutsche) oder blockierenden Webseiten greifen HTML-Bereinigung, Jina AI Reader und strukturierte Gemini-Extraktion nahtlos ineinander.
- **Dauerhafte Cloud-Bildsicherung**: Bild-URLs von Instagram, TikTok und Facebook laufen normalerweise nach kurzer Zeit ab (`CDN-Token-Verfall`). Cookly lädt jedes Bild serverseitig herunter, speichert es dauerhaft in der eigenen Cloud und erzeugt optimierte WebP-Thumbnails – Bilder verschwinden nie wieder.
- **Automatische Duplikat-Erkennung**: Fügt man denselben Link erneut ein (selbst mit geänderten Tracking-Parametern wie `utm_source`, `igshid` oder `fbclid`), erkennt Cookly das vorhandene Rezept automatisch, öffnet es direkt und verbraucht keinen weiteren Import.
- **Live-Import-Ansicht (`ShareTargetPage`) & Push-Benachrichtigung**:
  - Öffnet sofort das Rezeptlayout mit Lade-Skeletten; sobald die Quelle gescrapt ist, erscheint schon das echte Vorschaubild, und bei Abschluss blenden sich Zutaten und Zubereitungsschritte animiert und nahtlos ein (`seamless: true`, ohne Layout-Sprung).
  - Läuft der Import länger oder schließt man die App zwischendurch, arbeitet der Server (`importOperations`) weiter und meldet Fertigstellung per lokaler Push-Benachrichtigung (*„Rezept gespeichert!“*).
  - Enthält ein Post tatsächlich kein Rezept (oder ist privat/gelöscht), meldet Cookly den genauen Grund und bietet direkt 1-Tap-Alternativen (**Screenshot scannen** oder **Manuell eintragen**).

---

## 5. Feature-Säule 3: Die Rezeptansicht & Quality-of-Life-Details

Die Rezeptseite (`RecipePage.tsx`) ist bewusst ruhig aufgebaut: oben das randlose Hero-Foto bis unter die Notch, darunter die ruhige Meta-Zeile (`Portionen · Quelle · Kochmodus`), gefolgt von interaktiven Zutaten und Zubereitungsschritten.

### Wichtige QoL-Features im Detail:
- **Wie im Kochbuch blättern (Karussell-Swipe)**:
  - Öffnet man ein Rezept aus einer Kategorie, der Suche, den Favoriten oder dem Wochenplan, kann man per **horizontalem Wischen nach links oder rechts** direkt zum nächsten bzw. vorherigen Rezept derselben Liste blättern, ohne erst zurückgehen zu müssen.
- **Scharfer Vollbild-Bildzoom (`ImageZoomModal`)**:
  - Ein Tipp auf das Rezeptfoto öffnet eine bildschirmfüllende Galerieansicht mit stufenlosem Pinch-to-Zoom.
- **Animiertes Quell-Badge**:
  - In der Meta-Zeile wechselt das Icon animiert zwischen Plattform-Logo (Instagram, TikTok, Facebook, Web) und Link-Symbol. Ein Tipp öffnet jederzeit den ursprünglichen Beitrag im Original.
- **Intelligenter Portionen-Umrechner (`1` bis `50` Portionen – `utils/scaleAmount.ts`)**:
  - Per `-` und `+` direkt in der Meta-Zeile skalierbar; alle Zutatenmengen passen sich in Echtzeit an (und werden mit dieser skalierten Menge auch an Einkaufsliste & Kochmodus übergeben).
  - **Echte Küchen-Intelligenz**:
    - Rechnet Zahlen, Brüche (`½`, `¼`, `1 1/2`), Spannen (`1–2 EL` → `2–4 EL`) und deutsche Zahlwörter (`„eine halbe Zitrone“`, `„anderthalb TL“`) korrekt um.
    - Unbestimmte Mengen wie *„etwas Salz“* oder *„nach Belieben“* bleiben unverändert.
    - **Küchengerechte Rundung**: Vermeidet unbrauchbare Zahlen wie `137,33 g` (rundet z. B. Gramm ab 50 g auf 5-g-Schritte, `kg`/`l` auf 0,1, Stück/Löffel auf halbe oder viertel Werte).
    - **Automatische deutsche Einheiten-Grammatik**: Wechselt beim Umrechnen sauber zwischen Singular und Plural (z. B. `0,5 Dose` / `1 Dose` ↔ `2 Dosen`; ebenso `Zehe ↔ Zehen`, `Prise ↔ Prisen`, `Scheibe ↔ Scheiben`, `Tasse ↔ Tassen`, `Stange ↔ Stangen`, `Blatt ↔ Blätter`).
- **Interaktive Zutaten-Pills & 1-Tap-Einkaufsliste (`Ingredients.tsx`)**:
  - Jede Zutat sitzt in einer farbigen Pastell-Pill.
  - **1-Tap Einkaufsliste**: Ein kurzer Tipp auf eine Zutat legt sie sofort (mit der *aktuell skalierten Menge*!) auf die Einkaufsliste – sichtbar am kleinen Einkaufswagen-Symbol auf der Pill. Erneutes Tippen nimmt sie wieder herunter.
  - **„Alle“ / „Alle abwählen“**: Sobald mindestens eine Zutat des Rezepts auf der Einkaufsliste steht, erscheint rechts neben „Zutaten“ der Schnell-Button, um per einem Tipp **alle übrigen Zutaten** hinzuzufügen oder **alle auf einmal abzuwählen**.
- **Bidirektionale Zutaten-Hervorhebung in den Schritten (`Instructions.tsx`)**:
  - Jeder Zubereitungsschritt zeigt ein passendes kulinarisches Icon und markiert erkannte Zutaten (inkl. gebeugter Formen und Zusammensetzungen wie *„Kirschtomaten“* oder *„Olivenöl“*, aber mit Schutz vor Falschtreffern bei *„Ei“* in *„erhitzen“* oder Adjektiven wie *„gehackte“*) direkt im Text als farblich passende Pills.
  - **Mengen-Sofortanzeige im Satz**: Tippt man im Zubereitungstext auf eine hervorgehobene Zutat (oder oben in der Zutatenliste), leuchtet die Zutat an beiden Stellen auf **und die Pill im Schritttext klappt auf, um direkt im Satz die exakte Menge anzuzeigen** – kein ständiges Hoch- und Runterscrollen mehr.
- **Direkt-Aktionen auf der Rezeptseite**:
  - Herz-Button für Favoriten (mit Haptik und Bounce-Animation), Kalender-/Lesezeichen-Button zum Einplanen in den Wochenplan, Bearbeiten-Menü und Teilen.

---

## 6. Feature-Säule 4: Der interaktive Kochmodus („Kochmodus“)

Der Kochmodus (`CookMode.tsx`, ab v1.5.0) macht das Smartphone am Herd zum echten Küchenassistenten:

- **Fokussierte Schritt-für-Schritt-Darstellung**:
  - Der aktive Schritt steht groß (`22px`) und kontrastreich in der Bildschirmmitte; der vorherige und der nächste Schritt bleiben darüber und darunter leicht abgeblendet (`20 %`) als Orientierung sichtbar.
  - Blättern per vertikalem Wischen (Snap-Scroll), Tipp auf den nächsten Schritt, große **Zurück / Weiter**-Buttons am unteren Rand oder Pfeiltasten.
- **Display bleibt dauerhaft an (`KeepAwake`)**:
  - Während des Kochens sperrt sich der Bildschirm nicht mehr – kein nerviges Entsperren mit nassen oder mehligen Fingern.
- **Automatische Timer direkt aus dem Rezepttext (`useCookTimers.ts`)**:
  - Zeitangaben im Satz wie *„10 Minuten“*, *„6–8 Min.“*, *„1 Std.“* oder *„30 Sekunden“* erkennt Cookly automatisch und wandelt sie direkt im Text in **antippbare Timer-Buttons** um.
  - Ein Tipp startet sofort den Countdown – automatisch beschriftet mit der wichtigsten Zutat des jeweiligen Schritts (z. B. `Nudeln · 08:00`) oder der Schrittnummer.
  - **Mehrere Timer parallel**: Man kann gleichzeitig mehrere Timer laufen lassen (z. B. Ofen + Soße + Pasta). Alle laufenden Timer stehen oben in der Timer-Leiste (Tippen = Pause/Fortsetzen, `X`/Long-Press = Löschen, Tippen auf den Namen = springt direkt zum zugehörigen Kochschritt).
  - **Timer überleben das Schließen des Kochmodus**: Schließt man den Kochmodus kurz, um etwas nachzuschlagen oder eine andere App zu öffnen, bleiben aktive Timer als **schwebende Timer-Leiste** unten auf der Rezeptseite sichtbar und bedienbar.
  - **Akustisches Signal, Haptik & Lockscreen-Push**: Läuft ein Timer ab, ertönt ein dreifacher Gong-Ton samt Vibration. Ist das Handy gesperrt oder die App im Hintergrund, meldet sich eine **lokale Benachrichtigung** (*„Timer fertig“*), die beim Antippen direkt zurück ins Rezept führt. *(Hinweis aus Changelog 1.5.0: Unter Android 14+ können Benachrichtigungen bei gesperrtem Gerät leicht verzögert kommen, sofern die Berechtigung für exakte Wecker noch nicht erteilt ist.)*
- **Automatische Backofen-Vorheiz-Frühwarnung (`ovenHint`)**:
  - Steht erst in einem späteren Schritt eine Backofen-Temperatur (z. B. *„im Ofen bei 180 °C Umluft backen“* in Schritt 4), ohne dass in Schritt 1 ans Vorheizen erinnert wird, blendet Cookly **automatisch schon über Schritt 1** einen orangenen Hinweis ein: **`🔥 Ofen auf 180 °C vorheizen`**.
- **Inline-Hitze- & Temperatur-Badges**:
  - Backofen- und Herd-Angaben wie `180 °C`, `200 Grad Ober-/Unterhitze` oder `mittlerer Hitze` / `starker Hitze` werden im Text automatisch orange mit kleinem Flammen-Icon hervorgehoben.
- **Intelligente Erstnennungs-Mengen im Text**:
  - Bei der **ersten Erwähnung** einer Zutat in den Schritten steht die (ggf. auf die gewünschte Portionszahl umgerechnete) Menge automatisch als Zusatz in der bunten Pill direkt im Satz (z. B. `250 g Mehl`). Wird dieselbe Zutat später erneut erwähnt (z. B. „Arbeitsfläche mit dem restlichen Mehl bestäuben“), lässt Cookly die Menge bewusst weg, damit keine Zutat doppelt abgewogen wird.
- **Schritt-Gedächtnis**:
  - Schließt man den Kochmodus über das `X` oben, merkt sich Cookly die aktuelle Position und öffnet später genau bei diesem Schritt wieder. Erst nach dem letzten Schritt auf der Karte *„Fertig. Guten Appetit!“* über **`Kochen beenden`** wird der Stand wieder auf Anfang gesetzt.

---

## 7. Feature-Säule 5: Organisation, Kategorien, Favoriten & Intelligente Suche

### Kategorien-Übersicht (`CategoriesPage` & `CategoryRecipesPage`)
- **„Alle Rezepte“ + dynamische Kategorie-Karten**: Oben schneller Zugriff auf das komplette Kochbuch, darunter Karten für jede Kategorie.
- **Dynamische 2x2-Foto-Collagen**: Jede Kategoriekarte erstellt automatisch ein 2x2-Bildmosaik aus bis zu 4 Rezeptfotos dieser Kategorie (oder ein einzelnes Cover) samt Rezeptzähler.
- **Selbstpflegende Struktur**: Kategorien entstehen automatisch, sobald ein Rezept sie verwendet, und verschwinden wieder, sobald kein Rezept mehr darin liegt.
- **Sortierung & Batch-Löschen**: In jeder Kategorieansicht wählbar zwischen **Alphabetisch (A–Z)** und **Neueste zuerst**. Per **Long-Press** auf eine Rezeptkarte lassen sich mehrere Rezepte markieren und gesammelt löschen.

### Eine smarte Suche für alles (`recipes.searchPreviews` & `utils/recipeSearch.ts`)
Seit v1.5.0 ersetzt eine einzige universelle Suchleiste die frühere getrennte Titel- und Zutatensuche:
- **Durchsucht Titel, Kategorie und alle Zutaten gleichzeitig** auf dem Server.
- **Kühlschrank-Suche mit mehreren Wörtern**: Wer `„Tomate Feta“` oder `„Pasta Spinat“` eintippt, findet Rezepte, in denen **jeder** gesuchte Begriff vorkommt (verteilt über Titel, Kategorie und Zutaten). Füllwörter wie *„mit“* oder *„und“* werden intelligent ignoriert.
- **Semantische Oberbegriffe & Synonyme (`ALIASES`)**:
  - Suche nach **„Pasta“** oder **„Nudeln“** findet automatisch auch Rezepte, in denen nur *Spaghetti, Penne, Rigatoni, Fusilli, Tagliatelle, Fettuccine, Lasagne, Orzo, Gnocchi, Tortellini* oder *Ravioli* stehen.
  - Suche nach **„Käse“** findet auch *Parmesan, Mozzarella, Feta, Gouda, Emmentaler, Cheddar, Burrata, Halloumi, Pecorino, Gorgonzola, Ricotta* oder *Schafskäse*.
  - Gleiches Prinzip für Kategorien wie *Fleisch/Geflügel*, *Fisch/Meeresfrüchte*, *Pilze*, *Kräuter*, *Nüsse* etc.
- **Wortstamm- & Kurz-Wort-Schutz**: Findet `„Tomate“` zuverlässig in `„Kirschtomaten“` und `„Reis“` in `„Basmatireis“`, schützt aber kurze Begriffe wie `„Ei“` oder `„Öl“` über strikte Wortgrenzen, sodass `„Ei“` niemals fälschlich `„Eisbergsalat“` oder `„erhitzen“` anzeigt.
- **Tippfehler-Toleranz (Fuzzy Search)**: Findet die exakte Suche nichts (z. B. wegen `„Tomtae“` oder `„Spagetti“` – Damerau-Levenshtein-Distanz), schaltet die Suche automatisch auf fehlertolerante Treffer um und fragt *„Meintest du eines davon?“*.
- **Zutaten-Begründung auf der Ergebniskarte**: Wurde ein Rezept über seine Zutaten gefunden, blendet die Karte direkt die gefundene Zutat ein (z. B. `Pasta • Zutat: Kirschtomaten`).
- **Smarter Null-Treffer-Helfer**: Findet eine Suche mit mehreren Wörtern nichts, nennt die App exakt den Suchbegriff, der in keinem einzigen Rezept vorkommt (z. B. *„‚Trüffel‘ kommt in keinem deiner Rezepte vor“*) und bietet einen **1-Tap-Button `„Ohne ‚Trüffel‘ suchen“`**.

### Favoriten-Tab (`FavoritesView.tsx`)
- **Zwei Ansichten**: Umschaltbar zwischen **2-Spalten-Bildraster** und **kompakter Listenansicht** (Einstellung wird gemerkt).
- **Drei Sortierungen**: **„Zuletzt gemerkt“**, **„Name (A–Z)“** und **„Schnellste zuerst“** (nach Zubereitungszeit).
- **Dynamische Schnellfilter-Chips**: Blendet automatisch den Filter **`Bis 30 Min`** ein (sobald entsprechende Rezepte vorhanden sind) sowie Kategorie-Chips sortiert nach Häufigkeit.
- **Wochenplan-Badge direkt auf der Karte**: Favoriten, die in der aktuellen Woche bereits eingeplant sind, tragen direkt ein grünes Badge (**`Heute`**, **`Do`** oder **`Diese Woche`**).
- **Schnellmenü (`⋮` oder Long-Press)**: Ohne das Rezept zu öffnen direkt zum Wochenplan hinzufügen, Zutaten auf die Einkaufsliste setzen oder Favorit entfernen.
- **Nahtlose Such-Eskalation**: Ab 6 Favoriten erscheint ein eigenes Suchfeld; gibt es dort keinen Treffer, springt ein Button **`In allen Rezepten suchen`** mit demselben Suchbegriff direkt zur globalen Zutatensuche.

---

## 8. Feature-Säule 6: Der Wochenplaner („Wochenplan“)

Der Wochenplaner (`WeeklyPlanView.tsx` & `MealPlanModal.tsx`) ist auf schnelle Alltagsplanung ohne Kalender-Ballast ausgelegt:
- **7 kompakte Wochentage + „Ohne festen Tag“**: Montag bis Sonntag übersichtlich untereinander (der heutige Tag farblich hervorgehoben) plus ein eigener Bereich **„Ohne festen Tag“** für flexible Gerichte der laufenden Woche (`scope: "week"`).
- **Flüssiger Wochenwechsel**: Durch **horizontales Wischen (links/rechts)** oder Pfeile lässt sich beliebig zwischen vergangenen und zukünftigen Kalenderwochen (`KW`) blättern; ein Tipp auf die Kopfzeile führt zurück zu **„Heute“**.
- **1-Tap „Vorwoche übernehmen“**: Steht man in einer noch leeren Woche, erscheint bei vorhandener Vorwochen-Planung ein Button, der per einem Tipp alle Gerichte der Vorwoche übernimmt.
- **Schnelles Einplanen & Belegungs-Hinweise**:
  - Über `+` an jedem Tag (oder beim Tippen auf eine leere Tageszeile) öffnet sich ein Auswahl-Sheet mit Suche, Umschalter **„Alle Rezepte“ / „Favoriten“** und Mehrfachauswahl. Bereits verplante Rezepte zeigen dort sofort ein Badge (**`Di`**, **`Ohne Tag`**).
  - Umgekehrt lässt sich jedes Rezept direkt von seiner Detailseite über das Kalender-/Plan-Symbol einem oder mehreren Tagen zuweisen.
- **Verschieben & Long-Press-Mehrfachauswahl**:
  - Über `⋮` auf einem Gericht kann man es direkt auf einen anderen Wochentag (oder in „Ohne festen Tag“) verschieben, öffnen oder entfernen.
  - Per **Long-Press** startet die Mehrfachauswahl (inkl. „Alle/Keine“): Mehrere geplante Mahlzeiten lassen sich gemeinsam **verschieben** oder **entfernen**.
- **1-Tap „Zutaten einkaufen“ für die ganze Woche**:
  - Oben im Wochenplan zeigt der Button **`Zutaten einkaufen (X Rezepte)`**, wie viele Rezepte der Woche noch nicht auf der Einkaufsliste stehen, und überträgt mit einem einzigen Tipp **alle Zutaten aller offenen Wochengerichte** auf die Einkaufsliste. Danach wechselt er auf **`✓ Auf der Einkaufsliste`**.
- **Wochenplan teilen**:
  - Das Teilen-Icon oben rechts exportiert den kompletten Wochenplan als sauber formatierten Text (`Wochenplan KW X` inkl. Tagen und Gerichten) zum Verschicken über WhatsApp, iMessage oder E-Mail.

---

## 9. Feature-Säule 7: Die smarte Supermarkt-Einkaufsliste („Einkaufsliste“)

Die Einkaufsliste (`ShoppingListView.tsx` & `utils/shoppingListView.ts`) ist gezielt für das Einkaufen im Supermarkt optimiert:

- **Automatisches Zusammenfassen & Einheiten-Mathematik (`sumAmounts`)**:
  - Werden Zutaten aus mehreren Rezepten hinzugefügt (z. B. Zwiebeln oder Sahne für drei verschiedene Wochengerichte), verschmelzen gleiche Zutaten zu einer einzigen übersichtlichen Zeile.
  - **Rechnen über Einheiten hinweg**:
    - Gleiche Einheiten werden addiert (`3 + 2` → `5`).
    - Flüssigkeiten und Gewichte werden intelligent umgerechnet und ab 1.000 zusammengefasst: **`300 ml + 1 l` → `1,3 l`** bzw. **`600 g + 500 g` → `1,1 kg`**.
    - Nicht kombinierbare Einheiten bleiben sauber lesbar (`200 g + 1 Bund`).
- **Umschalten zwischen 2 Ansichts-Modi**:
  1. **Nach „Abteilungen“ (Supermarkt-Rundgang)**: Sortiert jeden Eintrag vollautomatisch in **12 Supermarkt-Abteilungen** mit Emoji:
     - 🥦 **Obst & Gemüse**
     - 🥖 **Brot & Backwaren**
     - 🥩 **Fleisch & Fisch**
     - 🧀 **Kühlregal & Eier**
     - 🍝 **Nudeln, Reis & Hülsenfrüchte**
     - 🥫 **Konserven & Gläser**
     - 🧁 **Backen & Süßes**
     - 🧂 **Gewürze, Öl & Saucen**
     - ❄️ **Tiefkühl**
     - 🥤 **Getränke**
     - 🧻 **Haushalt**
     - 🛒 **Sonstiges**
     *(Mit intelligenter Wortgrenzen-Erkennung: „Basmatireis“ landet bei Nudeln & Reis statt bei „Ei“; „Olivenöl“ landet bei Gewürze & Öl statt bei Konserven.)*
  2. **Nach „Rezepte“**: Gruppiert alle Artikel nach dem Ursprungsrezept (mit kleinem rundem Rezeptbild) sowie „Eigene Einträge“, sodass sofort klar ist, was wofür gedacht ist.
- **Schnelleingabe mit Mengen-Parser & „Zuletzt gekauft“**:
  - Freie Einträge wie *„2 l Milch“* oder *„500 g Kaffee“* oben eintippen – der Parser trennt Menge und Zutat automatisch (`parseQuickAdd`).
  - Beim Antippen des Eingabefelds erscheinen **„Zuletzt gekauft“**-Chips früher abgehakter Artikel, die sich mit einem Tipp sofort wieder auf die Liste setzen lassen. Steht ein Artikel schon drauf, wird er reaktiviert statt doppelt angelegt.
- **Praxis-Ergonomie im Supermarkt**:
  - **Kein Springen beim Abhaken**: Abgehakte Artikel bleiben an ihrer Stelle und werden nur durchgestrichen und blass – so vertippt sich der Daumen beim schnellen Abhaken im Gang nicht.
  - **Bildschirm bleibt beim Einkaufen automatisch an (`KeepAwake`)**: Sobald der **erste Artikel abgehakt** wurde, verhindert Cookly automatisch die Displaysperre, solange man in der Einkaufsliste bleibt.
  - **Long-Press-Inspektor & Einzel-Editor**: Langes Drücken auf eine zusammengefasste Zutat zeigt genau aufgeschlüsselt, **welches Rezept wie viel davon braucht** (z. B. *Lasagne: 500 g, Bolognese: 300 g*). Eigene oder einzelne Einträge lassen sich per Long-Press direkt bearbeiten.
  - **Automatische Bereinigung**: Löscht man ein Rezept im Kochbuch, entfernt Cookly auch dessen verknüpfte Zutaten von der Einkaufsliste (und aus dem Wochenplan). Per Tipp lassen sich außerdem **„Erledigte entfernen“** oder die gesamte Liste leeren.
  - **Einkaufsliste teilen**: Exportiert alle noch offenen Punkte nach Supermarkt-Abteilungen gegliedert als saubere WhatsApp-/Textliste.

---

## 10. Onboarding, Konto, Plattformen, Design & Technik-Highlights

- **Echtzeit-Cloud-Synchronisation**: Alle Rezepte, Bilder, Kategorien, Favoriten, Wochenpläne und Einkaufslisten werden über Convex in Echtzeit gespeichert und zwischen Smartphone (iOS/Android) und Web synchronisiert.
- **Schneller Login**: **Mit Apple anmelden** (nativ auf iOS inkl. Widerruf beim Löschen), **Mit Google anmelden** sowie **E-Mail & Passwort** (inkl. Passwort-Zurücksetzen). Wiederkehrende Nutzer auf dem Gerät überspringen das Onboarding automatisch.
- **Haptik, Performance & Designsprache**:
  - Warme, ruhige Oberfläche mit Cookly-Waldgrün (`#2f5d46`), weichen Neomorphismus-Karten, Pastell-Zutaten-Pills und dezentem haptischem Feedback bei vielen Interaktionen.
  - Lokal gebündelte Schriften (`Outfit`) und Icons (`Material Symbols`) sowie `Blurhash`-Vorschauen sorgen dafür, dass Bilder und Oberfläche ohne Layout-Flackern erscheinen.
- **Datenschutz & Konto-Löschung**: DSGVO-konforme vollständige Löschung des Kontos inklusive aller Rezepte, Bilder und Sitzungsdaten direkt im Profil (`Konto löschen` mit ausdrücklicher `„LÖSCHEN“`-Bestätigung und Hinweis auf aktive Store-Abos).

---

## 11. Preismodell & Kontingente: Cookly Free vs. Cookly Pro

Alle Basisfunktionen von Cookly sind **dauerhaft kostenlos und unbegrenzt**. Lediglich für automatische Link-Importe und KI-Foto-Scans gibt es im kostenlosen Tarif ein großzügiges Startkontingent:

| Funktion / Umfang | Cookly Free (Kostenlos) | Cookly Pro |
| :--- | :--- | :--- |
| **Eigene Rezepte schreiben & bearbeiten** | **Unbegrenzt** | **Unbegrenzt** |
| **Rezepte speichern, Kategorien & Favoriten** | **Unbegrenzt** | **Unbegrenzt** |
| **Intelligente Suche (Titel, Kategorie, Zutaten)** | **Unbegrenzt** | **Unbegrenzt** |
| **Portionen-Umrechner & interaktiver Kochmodus** | **Unbegrenzt** | **Unbegrenzt** |
| **Wochenplaner & smarte Einkaufsliste** | **Unbegrenzt** | **Unbegrenzt** |
| **KI-Bildgenerierung beim manuellen Erstellen** | **Inklusive** *(mit technischem Fair-Use-Rate-Limit)* | **Inklusive** *(mit technischem Fair-Use-Rate-Limit)* |
| **Rezeptimporte aus Social Media, Websites und Fotos** | **30 insgesamt** für neue Konten | **Unbegrenzt** |

### Preise & Zahlungswege (Stand Codebase `convex/stripe.ts` & `pages/SubscribePage.tsx`)
- **Cookly Pro Monatsabo**: **2,99 € / Monat** (monatlich flexibel kündbar; entspricht 35,88 €/Jahr).
- **Cookly Pro Jahresabo**: **24,99 € / Jahr** (entspricht ca. **2,08 € / Monat** – rund **30 % Ersparnis** gegenüber dem Monatsabo). *(Hinweis: In den mobilen App-Stores werden die Beträge je nach Land direkt über Apple StoreKit bzw. Google Play angezeigt.)*
- **Zahlungsarten**: In-App-Kauf über **Apple App Store** / **Google Play** (via RevenueCat, inkl. *„Käufe wiederherstellen“*) sowie im Web über **Stripe** (Kreditkarte, PayPal, Google Pay).
- **Kein Lock-In**: Ein Abo lässt sich jederzeit kündigen. Bereits gespeicherte und importierte Rezepte bleiben auch nach Ablauf von Cookly Pro erhalten.

> Die neuen Texte gelten ab der [Freigabe](IMPORT_ROLLOUT.md).

---

## 12. Ehrliche Produktgrenzen (Was die Website NICHT versprechen darf)

Für eine glaubwürdige Kommunikation (und App-Store-Konformität laut `docs/APP_STORE_LISTING_1.5.0.md`) sollten folgende Punkte **nicht** versprochen werden, solange sie nicht entwickelt sind:
- **Kein Offline-Kochbuch-Versprechen**: Cookly nutzt Cloud-Speicher und Server-Sync; ohne Internetverbindung funktionieren Importe, Scans und Cloud-Abfragen nicht verlässlich.
- **Keine Nährwert-/Kalorientabellen**: Cookly berechnet aktuell keine Kalorien oder Makronährstoffe.
- **Kein YouTube- oder Pinterest-Import**: Aktiv unterstützt und getestet sind **Instagram, TikTok, Facebook und Websites** (plus Foto-Scan).
- **Kein soziales Netzwerk / Rezept-Teilen zwischen Nutzern**: Wochenplan und Einkaufsliste lassen sich als Text teilen, aber es gibt keine Community-Pinnwand oder direktes In-App-Rezept-Sharing an Freunde-Accounts.
- **Keine dedizierte iPad-Oberfläche**: Das iOS-Listing läuft aktuell fokussiert für iPhone.

---

## 13. Konkreter Leitfaden & Baustein-Katalog für die Cookly-Website

### A. Empfohlene Landingpage-Struktur (`cookly-app.com`)
1. **Hero-Section (Über dem Fold)**:
   - **Headline-Vorschlag**: *„Alle deine Lieblingsrezepte. Endlich an einem Ort.“*
   - **Subheadline**: *„Importiere Rezepte aus Instagram, TikTok, Facebook, Websites oder direkt per Foto aus deinem Kochbuch. Plane deine Woche, kaufe smart ein und koche entspannt Schritt für Schritt.“*
   - **Primäre CTAs**: Apple App Store (`apps.apple.com/de/app/id6809963985`), Google Play Store & optional „Im Web starten“.
   - **Hero-Visual**: Smartphone-Mockup mit einer aufgeräumten Rezeptseite + schwebenden Quellen-Icons (IG, TT, FB, Web, Kamera).
2. **Problem vs. Lösung („Schluss mit Screenshot-Chaos & endlosen Blogs“)**:
   - Visueller Vorher/Nachher-Vergleich: Links chaotische Reels-Ordner, Werbeblogs und Zettelwirtschaft → Rechts ein klares Cookly-Rezept mit Foto, Portionen, bunten Zutaten und Kochmodus.
3. **Die 5 Feature-Showcases (Bento-Grid oder Scroll-Sektionen)**:
   - **Showcase 1 – Importieren aus Social Media & Web**: „1x Teilen tippen – fertig.“ Highlight: *TikToks werden notfalls sogar abgehört (KI-Spracherkennung), Website-Rezepte landen in unter 1 Sekunde in der App, Bilder gehen nie verloren.*
   - **Showcase 2 – KI-Foto-Scanner für Kochbücher & Handzettel**: „Einzelrezept über bis zu 3 Seiten oder ganzer Stapel auf einmal.“ Highlight: *Optionales Foto vom fertigen Teller oder automatisches KI-Gerichtsbild; läuft entspannt im Hintergrund weiter.*
   - **Showcase 3 – Der Kochmodus, der mitdenkt**: „Kochen ohne Display-Sperre und Scroll-Wahnsinn.“ Highlight: *Timer direkt im Text antippen (laufen weiter, auch bei geschlossenem Modus), Ofen-Vorheiz-Erinnerung schon in Schritt 1, Mengen direkt beim ersten Auftauchen.*
   - **Showcase 4 – Eine Suche, die deinen Kühlschrank versteht**: „Pasta Tomate Feta“ findet sofort Treffer über Titel, Kategorie und Zutaten – inklusive Oberbegriffen („Pasta“ → Spaghetti, „Käse“ → Mozzarella) und Tippfehler-Toleranz.
   - **Showcase 5 – Wochenplan & Einkaufsliste in einem Flow**: „In einem Tipp vom Essensplan in den Supermarkt.“ Highlight: *Vorwoche kopieren, ganze Woche auf die Liste setzen, automatische Addition (`300 ml + 1 l = 1,3 l`), 12 Supermarkt-Abteilungen, Display bleibt beim Einkaufen an.*
4. **Interaktive Mini-Demos (hohe Verweildauer & „Aha“-Effekt)**:
   - **Interaktiver Portionen-Regler**: Besucher klickt `2` → `4` → `1` Portion und sieht live, wie aus `1 Dose Tomaten` → `2 Dosen Tomaten` → `0,5 Dose Tomaten` wird.
   - **Such-Simulation**: Besucher klickt auf `„Käse Zucchini“` und sieht live die passende Rezeptkarte mit `Zutat: Feta · Zucchini`.
5. **Preise (Free vs. Pro)**:
   - Klar kommunizieren: **30 Rezeptimporte insgesamt für neue Konten** – alle Kernfunktionen (eigene Rezepte, Suche, Wochenplan, Einkaufsliste, Kochmodus) sind **ohne Limit kostenlos**. Pro gibt es ab **2,99 €/Monat** oder **24,99 €/Jahr** (ca. 30 % sparen), jederzeit kündbar.
6. **Footer & Rechtliches**:
   - Links zu den bestehenden Rechtsseiten unter `cookly-app.com/privacy`, `cookly-app.com/terms` und `cookly-app.com/impressum`.

### B. Fertig ausformulierter FAQ-Katalog für die Website

1. **Aus welchen Quellen kann ich Rezepte importieren?**  
   Cookly importiert Rezepte aus **Instagram** (Beiträge & Reels), **TikTok** (inkl. Kurzlinks), **Facebook** (Beiträge, Reels & Text auf Bildern) sowie von **praktisch jeder Rezept-Website**. Zusätzlich kannst du gedruckte Kochbücher, Zeitschriften, handgeschriebene Zettel und Screenshots per **KI-Foto-Scanner** einlesen oder Rezepte per Smart-Paste selbst anlegen.

2. **Was passiert, wenn bei TikTok oder Instagram das Rezept nur im Video gesprochen wird?**  
   Steht das Rezept auf TikTok nicht in der Videobeschreibung und nicht in den Untertiteln, erkennt Cookly das automatisch, transkribiert die Tonspur des Videos per KI-Spracherkennung und strukturiert daraus Zutaten und Schritte.

3. **Mein Kochbuchrezept erstreckt sich über zwei oder drei Seiten – geht das?**  
   Ja. Im Foto-Scanner kannst du im Modus **„Ein Rezept“** bis zu **3 Seiten** gemeinsam aufnehmen oder auswählen. Die KI führt alle Seiten automatisch zu einem einzigen Rezept zusammen. Optional kannst du zusätzlich ein separates **Foto vom fertigen Gericht** anhängen.

4. **Kann ich viele Kochbuchseiten oder Screenshots auf einmal einlesen?**  
   Ja. Im Modus **„Mehrere Rezepte“** wählst du einfach mehrere Fotos aus – jedes Bild wird automatisch im Hintergrund als eigenes Rezept erstellt, während du die App schon weiter nutzen kannst.

5. **Ist Cookly kostenlos? Was passiert nach den kostenlosen Rezeptimporten?**  
   Alle Grundfunktionen – eigene Rezepte schreiben, unbegrenzt Rezepte speichern, die intelligente Zutatensuche, Portionen-Umrechner, Kochmodus, Wochenplaner und smarte Einkaufsliste – sind **dauerhaft kostenlos**. Neue Konten haben **30 kostenlose Rezeptimporte insgesamt** für Social Media, Websites und Fotos. Erst wenn du darüber hinaus unbegrenzt importieren und scannen möchtest, kannst du flexibel **Cookly Pro** (2,99 €/Monat oder 24,99 €/Jahr) freischalten. Alle bereits gespeicherten Rezepte bleiben dir jederzeit erhalten.

6. **Wie funktioniert die Einkaufsliste im Supermarkt?**  
   Mit einem Tipp fügst du einzelne Zutaten oder ganze Rezepte (oder deinen kompletten Wochenplan) hinzu. Gleiche Zutaten aus mehreren Rezepten fasst Cookly automatisch zusammen und rechnet passende Einheiten zusammen (`300 ml + 1 l = 1,3 l`). Du kannst jederzeit zwischen **12 Supermarkt-Abteilungen** und der **Rezept-Ansicht** umschalten – und sobald du im Laden den ersten Artikel abhakst, bleibt dein Bildschirm automatisch an.

7. **Auf welchen Geräten kann ich Cookly nutzen?**  
   Cookly gibt es als App für **iPhone (iOS)** im Apple App Store, für **Android** im Google Play Store sowie im **Web**. Alle Rezepte, dein Wochenplan und deine Einkaufsliste synchronisieren sich automatisch über dein Konto.

### C. Relevante SEO-Keywords & Suchintentionen (DACH)
- *Rezepte aus Instagram speichern / App*
- *TikTok Rezepte speichern / importieren*
- *Digitales Kochbuch App / eigene Rezepte verwalten*
- *Kochbuch abfotografieren App / Rezept Scanner KI*
- *Wochenplan Einkaufsliste App kostenlos*
- *Rezepte nach Zutaten suchen App (Kühlschrank-Suche)*
- *Kochmodus App mit Timer / Bildschirm bleibt an*
