# Gemeinsames Kochbuch – Konzept (v3)

Stand 18.11.2026 · Status: Konzept, kein Code · Anlass: Nutzerwunsch (Paar mit zwei iPhone-Konten will Rezepte gemeinsam pflegen)

**Verlauf**
- **v1 (17.11.):** gemeinsame Bibliothek beim Gastgeber. Verworfen.
- **v2 (18.11.):** verbundene Kochbücher, nur Rezepte geteilt.
- **v3 (18.11.):** Nicos Entscheidungen eingearbeitet: Wochenplan gemeinsam, Bearbeiten und Löschen wirken für beide, Pro bleibt persönlich. Bei der kritischen Durchsicht fielen außerdem drei Fehler in v2 auf und sind korrigiert:
  1. Das stille Ausblenden von Dubletten hätte dazu geführt, dass beide *verschiedene* Fassungen bearbeiten (3.6).
  2. Die Konfliktprüfung über `updatedAt` hätte nach jedem Import Fehlalarme ausgelöst (3.5).
  3. Löschen und Bildwechsel durch den Partner hätten Storage-Dateien mit der falschen Nutzer-ID behandelt (6.6).

---

## 0. Entscheidungen und Empfehlung in Kürze

| Thema | Regel | Status |
|---|---|---|
| Grundregel | **Inhalt gemeinsam, Ordnung persönlich** | entschieden |
| Rezepte | beide sehen *alle* Rezepte beider Konten, live | entschieden |
| Bearbeiten | eine Fassung für beide: Was einer ändert, sieht der andere, inklusive Bild | entschieden |
| Löschen | wer auch immer löscht, das Rezept ist für beide weg; die Bestätigung sagt das deutlich | entschieden |
| Kategorien | persönlich; die Kategorie des Erstellers gilt beim anderen als Vorgabe, Verschieben gilt nur bei einem selbst | entschieden |
| Favoriten | persönlich | entschieden |
| Wochenplan | **gemeinsam** | entschieden |
| Einkaufsliste | im MVP persönlich (Rezepte des Partners lassen sich hinzufügen); gemeinsam später nachreichen | entschieden |
| Trennen | jeder behält seine eigenen Rezepte (mit allen gemeinsamen Bearbeitungen), die des anderen verschwinden; persönliche Reste bleiben 30 Tage unsichtbar, sodass ein Wiederverbinden alles zurückbringt; „Kopie behalten“ kommt in Phase 2 | entschieden |
| Rückgängig beim Löschen | 5 Sekunden „Rückgängig“ nach jedem Löschen eines Rezepts | entschieden |
| Größe | genau zwei Konten; Familien später | entschieden |
| Pro | bleibt persönlich; der Partner profitiert indirekt, weil er die importierten Rezepte sieht; „Couple Pro“ kommt später | entschieden |
| Einladen | Link (Web-App) + Code im Teilen-Menü; keine E-Mail-Suche | entschieden |
| Push | „verbunden“ und „getrennt“; Phase 2: höchstens einmal am Tag „Lisa hat 2 neue Rezepte importiert“ | entschieden |
| Rollout | Oberfläche zuerst nur in TestFlight und der internen Play-Testspur, dann normales Release für alle (Abschnitt 10) | Empfehlung |

**Beispiel:** A hat 50 Rezepte, B hat 5. Nach dem Verbinden sehen **beide 55 Rezepte**. Gespeichert sind weiterhin 50 bei A und 5 bei B, nichts wird kopiert. Haben beide dasselbe Rezept, steht es zweimal da, mit Hinweis zum Aufräumen (siehe 3.6).

---

## 1. Best Practices (live recherchiert am 17. und 18.11.2026)

| App | Was geteilt wird | Was persönlich bleibt | Einladen | Quelle |
|---|---|---|---|---|
| **AnyList** | Rezepte, Sammlungen und Essensplan als *ein* Haushalts-Satz; Listen werden einzeln geteilt; Löschen wirkt für alle („nur mit Vertrauten“) | – | per E-Mail, Annahme in der App | [Hilfe](https://help.anylist.com/articles/share-recipes-meal-plan/), [AnyList Complete](https://anylist.com/complete) |
| **Google Drive** | Datei bzw. Inhalt | **Ordnung:** Jeder legt Verknüpfungen in eigene Ordner, das Original bleibt an einem Ort | per Link oder E-Mail | [Google: Shortcuts](https://support.google.com/drive/answer/10864219?hl=en), [Workspace-Blog](https://workspace.google.com/blog/product-announcements/simplifying-google-drives-folder-structure-and-sharing-models) |
| **iCloud Geteilte Fotomediathek** | Fotos, Bearbeitungen, auch Favoriten | **Alben** | Einladung | [Apple iPad-Handbuch](https://support.apple.com/guide/ipad/use-icloud-shared-photo-library-ipad8b4d70f8/16.0/ipados), [MacRumors](https://www.macrumors.com/guide/icloud-shared-photo-library) |
| **Apple Notizen und Erinnerungen** | Ordner bzw. Liste | Wer einen geteilten Ordner verlässt oder entfernt wird, verliert nur den Zugriff | Link bzw. Einladung | [Notizen](https://support.apple.com/guide/icloud/mm70d5fe206d/icloud), [Erinnerungen](https://support.apple.com/guide/reminders/remnd509c0d9) |
| **Paprika, Mealime, ReciMe** | kein Teilen zwischen Konten; der Support empfiehlt Paaren *denselben Login* | – | – | [Mealime](https://support.mealime.com/article/102-multi-user-accounts), [ReciMe](https://recime.app/help/en/articles/11631362-how-do-i-share-an-account), [The Sweet Setup (Paprika)](https://thesweetsetup.com/?p=419) |
| **Bring!** | Einkaufslisten, live, mit Push | – | per Link oder E-Mail | [appgefahren: Teilen wieder gratis](https://www.appgefahren.de/?p=114815) |

**Muster:**
1. **Inhalt und Ordnung trennen:** Google Drive (eigene Ordner) und die Fotomediathek (eigene Alben) machen es so.
2. **Ein Original statt Kopien.** Kopien entstehen nur auf ausdrücklichen Wunsch.
3. **Verlassen heißt Zugriff weg**, nicht Kopie (Apple Notizen und Erinnerungen).
4. **Teilen ist kostenlos** (Bring!).
5. **Echtes Teilen zwischen zwei Konten fehlt bei Paprika, Mealime und ReciMe.** Das ist Cooklys Lücke zum Besetzen.

---

## 2. Was ist geteilt, was persönlich?

| Bereich | Geteilt? | Regel |
|---|---|---|
| Rezeptinhalt (Titel, Zutaten, Schritte, Portionen, Zeit, Schwierigkeit, Quelle, Bild) | ✓ | eine Fassung; beide bearbeiten |
| Rezept löschen | ✓ | wirkt für beide |
| Kategorie eines Rezepts | – | Vorgabe des Erstellers, persönlich überschreibbar (Kapitel 4) |
| Kategorien-Darstellung (Icon, Farbe, Bild, Reihenfolge) | – | wie heute pro Nutzer |
| Favoriten | – | pro Person |
| **Wochenplan** | ✓ | ein gemeinsamer Plan; beide fügen hinzu, verschieben, entfernen |
| Einkaufsliste | – (F2) | pro Person; Rezepte des Partners und Zutaten aus dem gemeinsamen Plan lassen sich hinzufügen |
| Kontingente, Abo, Einstellungen, Push, Import-Verlauf | – | pro Person |

**In der Oberfläche:** Der Filter *Alle · Meine · Von Lisa* in „Alle Rezepte“, ein kleiner Avatar-Punkt auf Lisas Rezeptkarten und der Chip „von Lisa“ auf der Rezeptseite. Einen eigenen Ordner „Gemeinsame Rezepte“ gibt es nicht.

---

## 3. Rechte und Lebenszyklus

| Aktion | Ersteller | Partner |
|---|---|---|
| Sehen, kochen, einplanen, auf die Einkaufsliste | ✓ | ✓ |
| Inhalt und Bild bearbeiten | ✓ | ✓ |
| Löschen (für beide) | ✓ | ✓ |
| Kategorie, Favorit | für sich | für sich |
| Wochenplan-Einträge anlegen, verschieben, entfernen | ✓ | ✓ |
| Verbindung trennen | ✓ | ✓ (jede Seite allein, wie bei Apple) |

### 3.1 Einladen: kritisch geprüft

**Bedrohung:** Wer einen offenen Code errät, verbindet *sein* Konto mit dem Einladenden und kann dessen Rezepte lesen und **löschen**. Der Code ist deshalb ein Schlüssel und muss entsprechend gebaut sein.

**Ablauf:**
1. Profil → „Gemeinsam kochen“ → [Lieblingsmenschen einladen]. Die App ruft `cookbook.createInvite` auf und öffnet das Teilen-Menü (`@capacitor/share`) mit:
   *„Lass uns unsere Rezepte teilen 🍝 https://cookly-app.com/#/verbinden/K7P2QX9M · Code: K7P2-QX9M“*
2. **Der Link öffnet die Web-App.** Sie läuft schon auf `cookly-app.com` (geprüft am 18.11.2026: Vercel, gleiche SPA). Die öffentliche Seite `#/verbinden/:code` zeigt:
   - groß den Code;
   - [In der App öffnen] über das bereits registrierte Schema `cookly://verbinden/K7P2QX9M`;
   - die Store-Buttons;
   - „Im Browser fortfahren“ (anmelden und dort verbinden).
3. **Der Code funktioniert immer:** Profil → „Ich habe einen Code“, mit Einfügen aus der Zwischenablage. Selbst wenn Link oder Deep-Link versagen (In-App-Browser von WhatsApp, kein Universal Link, Login per Apple im Browser nicht möglich), bleibt die Eingabe in der App ein sicherer Weg.
4. **Universal Links und App Links** (`/.well-known/apple-app-site-association` und `assetlinks.json` auf Vercel, beide heute 404) erst in Phase 2. Sie brauchen einen neuen nativen Build mit Associated Domains. Vorher prüfen, dass sie sich nicht mit `server.hostname: 'cookly-app.com'` in `capacitor.config.ts` beißen.

**Den Code bulletproof bauen:**

| Punkt | Lösung | Warum |
|---|---|---|
| Zufall | den Code in einer **Action** mit `crypto.getRandomValues` erzeugen, dann eine interne Mutation speichern lassen | In Queries und Mutations ist `Math.random` laut Convex-Doku *geseedet* und deterministisch ([Convex Runtimes](https://docs.convex.dev/functions/runtimes)). Ob `crypto` dort echt zufällig ist, sagt die Doku nicht, deshalb die Action. |
| Länge | 8 Zeichen aus 31 (ohne 0/O/1/I/L), also rund 8,5 × 10¹¹ Möglichkeiten (≈ 40 Bit), angezeigt als `K7P2-QX9M` | Ein Angreifer mit 1.000 Konten schafft bei 10 Versuchen pro Stunde in 7 Tagen etwa 1,7 Mio. Versuche. Bei 100 gleichzeitig offenen Codes trifft er mit Wahrscheinlichkeit von etwa 0,02 %. |
| Rate-Limit | Prüfen und Einlösen **nur per Mutation**, mit `consumeRateLimit` (10 Versuche pro Stunde und Konto) | Queries können nicht schreiben, also kein Rate-Limit zählen. Deshalb ist auch die Vorschau eine Mutation (`cookbook.checkInvite`). |
| Gültigkeit | 7 Tage, einmalig, zurückziehbar; nur eine offene Einladung pro Konto; eine neue ersetzt die alte | kleines Zeitfenster |
| Speichern | als SHA-256-Hash, Index `by_codeHash` | Auch ein Datenbank-Export verrät keine gültigen Codes. |
| Annehmen | eine einzige Mutation `acceptInvite` prüft und schreibt alles: Einladung offen und nicht abgelaufen, nicht man selbst, keiner von beiden schon verbunden, bei keinem eine Kontolöschung offen. Sie legt beide Verbindungszeilen an, markiert den Code als benutzt und zieht alle anderen offenen Einladungen **beider** zurück. | Convex-Mutations sind serialisierbare Transaktionen. Doppelte Verbindungen oder Wettläufe (beide laden sich gleichzeitig ein) sind damit ausgeschlossen. |
| Rückmeldung | Push und Toast an den Einladenden: „Lisa ist jetzt mit dir verbunden“ | Wäre es eine fremde Person, kann der Einladende sofort trennen. |
| Anzeigename | Fehlt `users.name`, fragt die App vor dem Verbinden nach einem Vornamen | Sonst stünde „von undefined“ da, oder die E-Mail würde gezeigt. |

**Warum keine E-Mail-Suche:**
- Wer bei Sign in with Apple „E-Mail verbergen“ wählt, ist nur als `…@privaterelay.appleid.com` bekannt ([Apple Support](https://support.apple.com/en-ae/105078)).
- Viele nutzen eine andere Adresse, als der Partner kennt.
- Eine Suche nach der Adresse verrät, wer Cookly nutzt.
- Ein Link funktioniert dagegen auch ohne Konto und wird so zum Wachstumsweg.

### 3.2 Annehmen und Ablehnen
1. **Vorschau** nach `checkInvite`: Name und Avatar des Einladenden, dazu der Text *„Ihr seht dann gegenseitig alle Rezepte und plant die Woche gemeinsam. Favoriten, Kategorien und Einkaufsliste bleiben eure eigenen. Wer ein Rezept löscht, löscht es für euch beide.“*
2. **[Verbinden]** legt nur die Verbindung an. Es werden keine Daten bewegt.
3. **[Ablehnen]:** Die Einladung bleibt bis zum Ablauf ungenutzt. Im MVP bekommt der Einladende keine Rückmeldung.

### 3.3 Trennen: kritisch geprüft
**Entscheidung:** Jeder behält seine eigenen Rezepte, mit allen gemeinsamen Bearbeitungen, die des anderen verschwinden.

**Warum nicht „beide behalten den Stand bei der Trennung“ (also Kopien):**

| | Jeder behält Eigenes | Kopie aller Rezepte des anderen |
|---|---|---|
| Datenbank | Verbindung löschen, persönliche Reste aufräumen | N Rezepte kopieren, Kategorien und Stats nachziehen |
| Bilder | nichts | jede Bilddatei per Action laden und neu speichern (Storage wird nie geteilt), Thumbnails neu erzeugen |
| Fehlerfälle | keine Teilzustände | Abbruch mitten im Kopieren erfordert einen wiederaufnehmbaren Job |
| Speicher und Kosten | keine | Storage verdoppelt sich |
| Wiederverbinden | sauber | **Jedes kopierte Rezept steht danach doppelt da** (Original + Kopie) |

**Ablauf beim Trennen:**
1. **Nur die Verbindung löschen:** Beide Verbindungszeilen werden in *einer* Mutation gelöscht, sonst nichts. Ab diesem Moment liefert jede Query nur noch Eigenes, denn die Zugriffsprüfung liest die Verbindung.
2. **Persönliche Reste bleiben 30 Tage unsichtbar liegen** (entschieden am 24.11.2026). Gemeint sind die Overrides (Favorit, Kategorie) für fremde Rezepte, Wochenplan-Einträge mit fremden Rezepten und Einkaufsartikel mit fremdem `recipeId`.
   - **Ausgeblendet** werden sie allein durch die Zugriffsprüfung: `getWeek` zeigt nur Einträge, deren Rezept `canRead` besteht; der Einkaufsartikel zeigt nur seinen Text (`recipeTitle`), ohne Link.
   - **Verbinden sich dieselben zwei innerhalb von 30 Tagen neu,** ist alles wieder da: persönliche Kategorien, Favoriten und Wochenplan-Einträge.
   - **Merken:** `unlink` schreibt je Seite eine Zeile in die kleine Tabelle `cookbookUnlinks` (`userId`, `formerPartnerId`, `unlinkedAt`). Verbinden sich dieselben zwei neu, löscht `acceptInvite` diese Zeilen.
   - **Aufräumen:** Ein täglicher Cron (`crons.ts`, Muster wie `cleanupExpired`) nimmt Zeilen, die älter als 30 Tage sind. Er löscht dann Overrides und Wochenplan-Einträge des Nutzers zu Rezepten von `formerPartnerId`, entlinkt die Einkaufsartikel und zum Schluss die Zeile selbst, in Batches und idempotent.
   - **Vorteil:** Es gibt keinen Aufräum-Job, der mittendrin scheitern kann, und weniger Code.
   - **Datenschutz:** Die 30 Tage gehören in die Datenschutzerklärung. Bei einer Kontolöschung wird weiterhin sofort gelöscht (3.4).
3. **Bestätigung** (ehrlich und mit Zahlen): *„Lisas 48 Rezepte verschwinden bei dir, deine 23 bei Lisa. Eure eigenen bleiben, mit allen gemeinsamen Änderungen. Verbindet ihr euch innerhalb von 30 Tagen wieder, sind eure Favoriten und Kategorien für die Rezepte des anderen noch da.“*
4. Push an die andere Seite: „Eure Kochbücher sind nicht mehr verbunden.“
5. **Phase 2 „Kopie behalten“:** im Trennen-Dialog auswählbar, als Hintergrund-Job mit Bildkopie. Ein Feld `copiedFrom` sorgt dafür, dass beim Wiederverbinden keine Dubletten entstehen.

### 3.4 Konto löschen: kritisch geprüft
In `accountDeletion.ts` (Phase `local_cleanup`), **vor** dem bestehenden Löschen der eigenen Daten:
1. Verbindungszeilen beider Richtungen, `cookbookUnlinks` (eigene und die, in denen man `formerPartnerId` ist) und offene Einladungen löschen.
2. Die **fremden** Overrides an den eigenen Rezepten löschen (`recipeUserState.by_recipe`).
3. Die Wochenplan-Einträge des Partners mit den eigenen Rezepten entfernen.
4. Die Einkaufsartikel des Partners mit `recipeId` eigener Rezepte entlinken.
5. Die eigenen Overrides an fremden Rezepten löschen (`recipeUserState.by_user…`).
6. Danach läuft alles wie heute: eigene Rezepte, Bilder, Wochenplan, Einkaufsliste, Kategorien, Stats.

**Dialog:** „Lisa sieht deine 23 Rezepte danach nicht mehr. Gemeinsame Wochenplan-Einträge mit deinen Rezepten verschwinden auch bei ihr.“ In Phase 2 kann der Partner vorher eine Kopie behalten.

**Zusätzlich absichern:**
- Während einer Kontolöschung sind Einladen und Annehmen gesperrt (`accountDeletion.reserve` legt eine `accountDeletionRequests`-Zeile an; `createInvite` und `acceptInvite` prüfen, ob für eine der beiden Seiten eine aktive Zeile existiert).
- Push-Geräte, Analytics und Kampagnen sind schon heute erfasst, für das Feature kommt dort nichts dazu.

### 3.5 Gleichzeitige Bearbeitung: korrigiert
1. **Fehler in v2:** Die Prüfung über `updatedAt` hätte Fehlalarme ausgelöst, denn `attachProxiedImage` (`recipes.ts:360`) setzt `updatedAt` kurz nach jedem Import neu.
2. **Lösung:** ein neues Feld `recipes.revision` (Zahl, fehlt = 0). Nur `recipes.update` erhöht es. Das Formular sendet `expectedRevision`. Passt es nicht, kommt `RECIPE_CHANGED`, und die App zeigt „Lisa hat das Rezept gerade geändert“ mit [Neue Fassung ansehen] und [Meine trotzdem speichern].
3. **Abwärtskompatibilität:** Alte App-Versionen senden kein `expectedRevision`. Der Server akzeptiert das und prüft dann nicht. Das Risiko ist gering, denn verbinden lässt sich nur mit der neuen App.
4. **Wochenplan:** `addMeal`/`addMeals` prüfen beide Konten, ob dasselbe Rezept am selben Tag schon eingeplant ist, und legen es dann nicht doppelt an. Verschieben und Entfernen sind idempotent.
5. **Favoriten und Kategorien** sind persönlich und können nicht kollidieren.
6. **Ein Rezept wird gelöscht, während der andere es bearbeitet:** Das Speichern scheitert mit „Rezept wurde gelöscht“. Der Text des Formulars bleibt sichtbar, damit man ihn kopieren kann.

### 3.6 Dubletten: korrigiert
1. **Fehler in v2:** Hätte die App gleiche Rezepte still ausgeblendet („jeder sieht seins“), hätten beide *verschiedene* Datensätze bearbeitet. Das widerspricht „eine Fassung für beide“.
2. **Neu, einfach und ehrlich:**
   - **Bestand:** Beide Dubletten sind sichtbar, mit Avatar-Punkt. Einmal nach dem Verbinden zeigt die App: *„3 Rezepte habt ihr doppelt. [Ansehen]“*, mit einer Liste der Paare. Ihr löscht selbst eins, und das Löschen gilt ohnehin für beide. Kein Automatismus, kein Datenverlust.
   - **Neue Importe:** Vor dem Reservieren des Kontingents prüft der Server, ob der Partner die URL schon hat. Dafür werden **beide Konten** über `importOperations.by_user_canonicalUrlHash` gefragt, dazu `recipes.by_user_sourceUrl` mit der normalisierten URL. Treffer: *„Lisa hat das schon gespeichert“*, die App öffnet das Rezept, es kostet kein Kontingent und keinen Gemini-Aufruf.
   - **iOS-Share-Extension:** Importe aus dem Share-Overlay laufen über `/share/import` (`convex/http.ts:346`, Token aus `shareTokens.ts`). Die Partnerprüfung muss im gemeinsamen Import-Start stecken, den beide Wege nutzen, nicht nur in der App. Das Overlay zeigt bei einem Treffer „Lisa hat das schon gespeichert“ mit [Öffnen] statt eines Fehlers.
   - **Ohne URL** (manuell oder Scan): Im MVP wird nichts erkannt. In Phase 2 kommt ein Hinweis bei gleichem normalisiertem Titel.
3. **Zu prüfen bei der Umsetzung:** `getBySourceUrl` vergleicht heute die rohe URL, der Import nutzt `canonicalUrlHash`. Für die Partnerprüfung sollte der kanonische Weg verwendet werden, sonst entgehen URLs mit Tracking-Parametern.

### 3.7 Löschen durch den Partner
- **Bestätigung:** *„‚Carbonara‘ für euch beide löschen? Lisa hat es angelegt.“*
- **Mehrfach-Löschen** im Bearbeitungsmodus (`deleteRecipes`): Die Bestätigung nennt die Zahl fremder Rezepte, etwa „davon 2 von Lisa“.
- **Technisch:** Bild, Thumbnail und Kategorie-Zähler werden mit der **Eigentümer-ID** (`recipe.userId`) bereinigt, nicht mit der des Löschenden. Abhängige Daten beider Seiten werden aufgeräumt (Wochenplan, Overrides, Einkaufslinks).
- **Rückgängig (MVP, entschieden am 24.11.2026):** Nach dem Löschen verschwindet das Rezept sofort aus der Ansicht, und unten erscheint 5 Sekunden lang [Rückgängig]. Erst danach sendet die App `deleteRecipe`/`deleteRecipes`.
  - **Geht die App vorher in den Hintergrund,** wird sofort gesendet, denn der Wunsch war ja zu löschen.
  - **Wird die App hart beendet,** bleibt das Rezept erhalten. Das ist die sichere Richtung: Ein verlorenes Löschen kostet nichts, ein falsches schon.
  - **Server:** Es ist keine neue Funktion nötig, nur der Client.
  - **Das gilt für alle Nutzer**, auch ohne Verbindung. Es ist eine kleine sichtbare Änderung für Bestandsnutzer und gehört ins Changelog.
- **Später:** ein Papierkorb „Zuletzt gelöscht“ für 30 Tage. Er ist bewusst nicht im MVP, weil jede Liste und Suche sonst gelöschte Rezepte herausfiltern müsste.

---

## 4. Kategorien im Detail

**Ist-Stand:**
- Ein Rezept hat genau eine Kategorie als Text (`recipes.category`).
- Die Kategorienseite entsteht aus `categoryStats` (Anzahl je Name) und `categories` (Icon, Farbe, Bild, Reihenfolge, pro Nutzer), siehe `convex/categories.ts:45`.
- Kategorien entstehen beim Speichern (`ensureCategoryExists`) und verschwinden bei 0 Rezepten (`adjustCategoryCount`).

**„Wirksame Kategorie“ je Betrachter:**
```
eigenes Rezept     → recipe.category                        (wie heute)
Rezept von Lisa    → meinOverride?.category ?? recipe.category
```
1. **Kategorienseite** = meine `categoryStats` + Lisas `categoryStats`, korrigiert um meine Overrides. Lisas Änderungen lösen bei mir keine Schreibvorgänge aus.
2. **Kategorie, die nur Lisa hat:** Sie erscheint bei mir mit Lisas Icon und Farbe, gelesen aus ihrer `categories`-Zeile. Für mich wird keine Zeile angelegt, damit nach einer Trennung nichts übrig bleibt.
3. **Verschieben** von Lisas Rezept im Bearbeiten-Formular: Der Server schreibt nur meinen Override. Unter der Auswahl steht „Gilt nur bei dir“.
4. **Lisa ändert die Kategorie ihres Rezepts:** Bei mir wandert es mit, sofern ich keinen Override habe.
5. **Ich ändere die Kategorie meines eigenen Rezepts:** Das schreibt `recipe.category`. Bei Lisa wandert es mit, sofern sie keinen Override hat. Das ist konsistent: Die Kategorie des Erstellers ist die Vorgabe für den anderen.
6. **Kategorie löschen** (`deleteCategory`) löscht wie heute nur die Darstellung, nie Rezepte.

---

## 5. UX-Platzierung

| Ort | Nicht verbunden | Verbunden |
|---|---|---|
| **Profil** (`components/profile/ProfileView.tsx`) | Karte **„Gemeinsam kochen“** mit *„Genießen tut man am besten zu zweit. Verbinde dein Kochbuch mit deinem Lieblingsmenschen: Ihr seht alle Rezepte des anderen und plant die Woche gemeinsam.“*, Button [Lieblingsmenschen einladen] und Link „Ich habe einen Code“ | zwei Avatare und „Verbunden mit Lisa · seit 12. Nov.“; Tap öffnet das Sheet |
| **Kochbuch-Start** (`pages/CategoriesPage.tsx`) | nichts; ab etwa 10 Rezepten einmal ein Hinweis über `campaigns`/`InAppCampaign` | kleines Avatar-Paar im Kopf |
| **Rezeptkarten** | – | Avatar-Punkt auf Lisas Rezepten |
| **Rezeptseite** (`components/RecipeMeta.tsx`) | – | „von Lisa“; nach einer Bearbeitung „geändert von Lisa · gestern“ |
| **Alle Rezepte** | – | Filter *Alle · Meine · Von Lisa* |
| **Wochenplan** (`components/weekly/WeeklyPlanView.tsx`) | – | Untertitel „Gemeinsam mit Lisa“; Mini-Avatar an Einträgen, die Lisa geplant hat |
| **Profil-Statistik** | wie heute | „23 eigene · 48 von Lisa“ |
| **Paywall** | unverändert (Pro bleibt persönlich) | Hinweis „Couple Pro“ erst, wenn es das gibt |

**Bildschirme** (Sheets, zuerst als Varianten in `#/lab`):
1. **S1 Gemeinsam kochen** (nicht verbunden): Bild, der Satz, drei Punkte („Alle Rezepte zusammen“ · „Woche gemeinsam planen“ · „Favoriten, Kategorien und Einkaufsliste bleiben deine“), Buttons [Einladen] und [Code eingeben]
2. **S2 Einladung offen:** Code, „gültig bis …“, [Nochmal teilen], [Zurückziehen]
3. **S3 Code eingeben**, mit Einfügen-Button
4. **S4 Vorschau** mit [Verbinden] und [Ablehnen]; fehlt der Name, wird er vorher abgefragt
5. **S5 Verbunden:** Lisa, seit wann, Zahlen, [Verbindung trennen]
6. **S6 Trennen bestätigen** mit konkreten Zahlen
7. **S7 Konflikt beim Speichern**
8. **S8 Dubletten nach dem Verbinden** (einmalige Liste)
9. **Web:** öffentliche Seite `#/verbinden/:code`

**Naming:** In der Oberfläche „Gemeinsam kochen“ und „verbinden“. Im Code `cookbookLink`. „Synchronisieren“ höchstens im Werbetext.

---

## 6. Technik mit Convex

### 6.1 Datenmodell
```ts
// Eine Zeile je Richtung: Nicos Zeile (partnerId = Lisa) und Lisas Zeile (partnerId = Nico).
cookbookLinks: defineTable({
  userId: v.id("users"),
  partnerId: v.id("users"),
  linkedAt: v.number(),
}).index("by_user", ["userId"]),

cookbookInvites: defineTable({
  fromUserId: v.id("users"),
  codeHash: v.string(),
  status: v.union(v.literal("open"), v.literal("used"), v.literal("revoked")),
  expiresAt: v.number(),
  usedBy: v.optional(v.id("users")),
  createdAt: v.number(),
}).index("by_codeHash", ["codeHash"]).index("by_from_status", ["fromUserId", "status"]),

// Merkt Trennungen für 30 Tage (Wiederherstellen beim Neu-Verbinden, danach Cron-Aufräumen).
cookbookUnlinks: defineTable({
  userId: v.id("users"),
  formerPartnerId: v.id("users"),
  unlinkedAt: v.number(),
}).index("by_user", ["userId"]).index("by_formerPartner", ["formerPartnerId"]).index("by_unlinkedAt", ["unlinkedAt"]),

// Persönlicher Zustand an FREMDEN Rezepten. Für eigene Rezepte gelten weiter die Felder am Rezept.
recipeUserState: defineTable({
  userId: v.id("users"),
  recipeId: v.id("recipes"),
  category: v.optional(v.string()),
  isFavorite: v.optional(v.boolean()),
  favoritedAt: v.optional(v.number()),
  updatedAt: v.number(),
})
  .index("by_user_recipe", ["userId", "recipeId"])
  .index("by_user_favorite", ["userId", "isFavorite"])
  .index("by_recipe", ["recipeId"]),
```
- `recipes`: neu sind `updatedBy?` und `revision?`.
- `weeklyMeals`: keine Änderung. `userId` bleibt, wer den Eintrag angelegt hat; der Plan ist die Vereinigung beider Konten.
- `shoppingItems`, `categories`, `categoryStats`: keine Änderung.
- **Keine Migration** bestehender Daten.
- **Abwägung bei `cookbookLinks`:** Zwei Zeilen statt einer, damit jede Seite mit *einem* Index-Read (`by_user`) ihren Partner findet. Beide werden immer in derselben Mutation geschrieben und gelöscht.

### 6.2 Zugriffsprüfung
> **Seit 24.11.2026 geschärft (Kapitel 11):** Die Prüfung steckt nicht in einem Helfer, den jede Funktion aufrufen muss, sondern in Pflicht-Wrappern (`cooklyQuery`/`cooklyMutation`) mit Row-Level-Security als Sicherheitsnetz. Die Regeln unten gelten unverändert, nur der Ort ist ein anderer.

1. **Neu `convex/lib/cookbook.ts`:**
   - `getViewer(ctx) → { userId, partnerId? }` (ein Index-Read);
   - `canRead(recipe)` = `recipe.userId === userId || recipe.userId === partnerId`;
   - `canEdit` und `canDelete` = `canRead`.
   - **Aufräumen immer mit der Eigentümer-ID** (`recipe.userId`): Storage, `categoryStats`, Thumbnails.
2. **Rezepte** (`recipes.ts`):
   - Listen (`listPreviews`, `listIds`, `listPaginated`, `searchPreviews`, `getCategoryStats`, `getFavorites`, `getFavoritesIds`, `getWeeklyListIds`): zwei Index-Bereiche lesen, Overrides anwenden, Vorschau um `ownerId` ergänzen.
   - Detail (`get`): `canRead`; `isFavorite` und `category` bei fremden Rezepten **nur** aus dem Override, nie aus den Feldern des Eigentümers.
   - `update`: Inhalt ins Rezept, Kategorie eines fremden Rezepts als Override; `revision` und `updatedBy` setzen.
   - `setFavorite`/`toggleFavorite`: beim Eigentümer ins Rezept, beim Partner in `recipeUserState`.
   - `deleteRecipe`/`deleteRecipes`: `canDelete`, Aufräumen mit der Eigentümer-ID und auf beiden Seiten.
3. **`insertRecipe`** bleibt: Eigentümer ist, wer anlegt; Kontingente zählen beim Anlegenden.
4. **Wochenplan** (`weekly.ts`):
   - `getWeek`/`hasMealsInRange`: beide Konten lesen und nur Einträge zeigen, deren Rezept `canRead` besteht. Das blendet nach einer Trennung die Reste aus (3.3).
   - `addMeal`/`addMeals`/`copyWeek`: neuer Eintrag beim Handelnden, Rezept per `canRead` prüfen, Dubletten über beide Konten verhindern.
   - `removeMeal`/`removeMeals`/`moveMeals`/`restoreMeals`: Eintrag erlaubt, wenn er dem Handelnden **oder** dem Partner gehört.
5. **Einkauf** (`shopping.ts`): Die Liste bleibt persönlich. `addRecipesToShoppingList` und das Lesen von Rezepten (`shopping.ts:89`) nutzen `canRead`.
6. **Storage** (`storageAssets.ts`): siehe 6.6.
7. **Absicherung:** eine ast-grep-Regel in `rules/`, die direkte Vergleiche `recipe.userId !== userId` und `meal.userId !== userId` in diesen Modulen meldet.

### 6.3 Datenschutz

| Der Partner sieht | Der Partner sieht nie |
|---|---|
| Name und Profilbild | E-Mail, Login-Methode |
| alle Rezepte inklusive Quelle und Scan-Originalfoto; wer was angelegt oder geändert hat | deine Favoriten und deine Kategorien bzw. Overrides |
| den gemeinsamen Wochenplan | deine Einkaufsliste |
| | Import-Verlauf, Kontingente, Abo-Status, Onboarding-Antworten, Analytics, Push-Geräte |

- **`getCurrentUser`** liefert vom Partner nur `{ partnerId, name, image, linkedAt }`.
- **Rechtsgrundlage:** Teilen auf ausdrücklichen Wunsch beider (Einladen und Annehmen). Die Datenschutzerklärung (`cookly-app.com/privacy`) bekommt einen Absatz dazu, auch zu den 30 Tagen, die persönliche Reste nach einer Trennung aufbewahrt werden. Eine rechtliche Bewertung im Detail ist nicht geprüft.

### 6.4 Kontolöschung
Siehe 3.4. `accountDeletion` bekommt dafür einen eigenen, idempotenten Schritt vor dem bestehenden Löschen.

### 6.5 Subscription-Budget (`CLAUDE.md`)
1. **Keine neue Dauer-Query.** Der Partner-Block hängt an `users.getCurrentUser`.
2. **Listen bleiben Previews** (ohne `ingredients` und `instructions`). Die Datenmenge wächst nur um die Rezepte des Partners.
3. **Gewollte Mehrkosten:** Jede Änderung eines Partners startet die Listen- und Wochen-Queries beim anderen neu. Pro Paar verdoppeln sich die Calls ungefähr, bei wenigen Paaren unkritisch.
4. Die Kategorie-Kacheln lesen je Kategorie bis zu 4 Vorschaurezepte aus beiden Konten, also doppelt so viele kleine Reads.
5. Usage (Function Calls und Bandwidth) vor und nach dem Release notieren (Regel 5).

### 6.6 Bild-Storage: korrigiert
1. **Grundsatz bleibt:** Eine Datei gehört genau dem Eigentümer des Rezepts (`storageAssets.userId = recipe.userId`), nie zweien. Der Partner liest nur die URL, das geht schon heute (`ctx.storage.getUrl`).
2. **Partner wechselt das Bild:** Der Upload wird zunächst beim Partner als `pending` registriert (wie heute). Beim Zuordnen zum Rezept prüft der Server `canEdit` und schreibt `storageAssets.userId` auf den Eigentümer um, in *derselben* Mutation. Das alte Bild wird mit der Eigentümer-ID gelöscht.
3. **Gleiches gilt** für KI-Bilder (`generateAndStoreAiImage`) und importierte Bilder (`proxyExternalImage`), wenn sie der Partner auslöst.
4. **Thumbnails:** `imageThumbStorageId` hängt am Rezept. Bei einem Bildwechsel wird es wie heute neu erzeugt und das alte gelöscht.
5. **„Kopie behalten“ (Phase 2):** Bilddateien werden per Action kopiert, mit neuer Asset-Zeile.

### 6.7 Offline-Cache und Outbox
- **`services/offlineCache.ts`:** `getCurrentUser` liefert `partnerId`. Ändert sie sich (Verbinden oder Trennen), wird der Cache geleert. Sonst zeigt ein Kaltstart ohne Netz kurz Rezepte, die nicht mehr da sind, oder es fehlen die neuen. Der Wochenplan-Cache (`week-`) enthält dann auch Lisas Einträge, und der Server gewinnt wie bisher.
- **`services/offlineOutbox.ts`:**
  - `recipe.setFavorite` an fremden Rezepten: Der Server schreibt den Override. Nach einer Trennung lehnt er ab, und die Op wird verworfen (bestehende Regel).
  - Einkaufs-Ops bleiben unberührt, weil die Liste persönlich ist.
  - Wochenplan-Änderungen gehen heute nicht über die Outbox und brauchen deshalb nichts Neues.

### 6.8 Push-Benachrichtigungen
- **MVP** über `push.enqueueForUser`, wobei `notificationsEnabled` gilt: „Lisa ist jetzt mit dir verbunden“ und „Eure Kochbücher sind nicht mehr verbunden“.
- **Phase 2:** höchstens einmal am Tag „Lisa hat 2 neue Rezepte importiert“. Nur echte Imports zählen (Link oder Scan, nicht das Bearbeiten), mit eigenem Schalter.
  - **Umsetzung:** Beim ersten Import des Tages wird ein Job für den Abend in der Zeitzone des Empfängers geplant (`pushDevices.timezone`). Weitere Imports erhöhen nur den Zähler.
  - **Kein Push** für Wochenplan-Änderungen, Bearbeitungen oder Löschungen, das wäre zu laut.

### 6.9 Weitere geprüfte Stellen
- **Alte App-Versionen:** Der Zugriff wird auf dem Server entschieden. Alte Apps eines verbundenen Kontos zeigen deshalb Lisas Rezepte und den gemeinsamen Plan, nur ohne Hinweise in der Oberfläche. Verbinden geht nur mit der neuen App. Ein Pflicht-Update (`MIN_APP_VERSION_*`) ist nicht nötig.
- **Web-App:** Sie nutzt dieselben Queries und funktioniert damit automatisch.
- **`admin.ts`, `growth.ts`, `digest.ts`:** Rezepte ziehen nicht um, die Statistiken bleiben korrekt. Im Admin-Dashboard kommt die Zahl der Verbindungen dazu.
- **Analytics** (PostHog): `cookbook_invite_created`, `cookbook_linked`, `cookbook_unlinked`, `cookbook_duplicate_import_avoided`.
- **Feature-Schalter für die Testphase:** `convex/appConfig.ts` hat heute nur `minAppVersion`. Eine Convex-Env-Variable mit erlaubten User-IDs (z. B. `COOKBOOK_LINK_BETA`) prüfen `createInvite` und `acceptInvite` serverseitig. **Die IDs stehen nur in der Env, nie im Code,** denn das Repo ist öffentlich (`docs/IOS_CI_BUILD.md`). Mit dem Release für alle fällt die Prüfung weg.
- **Öffentliches Repo:** Die Sicherheit hängt nicht davon ab, dass dieser Plan geheim bleibt (zufällige Codes, Rate-Limit, Prüfung auf dem Server). Ob das Dokument committet wird, entscheidet Nico.
- **Android:** Die Oberfläche kommt zeitgleich im Android-Build; getestet wird über die interne Testspur bei Google Play. App Links folgen in Phase 2.
- **App Review:** Apple braucht **zwei schon verbundene Demo-Konten**, dazu eine kurze Anleitung in den Review-Notizen (Profil → Gemeinsam kochen; Rezepte mit Avatar-Punkt; Trennen). Mit nur einem Demo-Konto kann der Prüfer die Funktion nicht sehen, und eine Ablehnung droht.
- **`ingredients[].checked`** gehört zum Rezeptinhalt und wäre damit geteilt. Laut `recipes.ts` ist es ein Altfeld, das nur auf `false` gesetzt wird. Bei der Umsetzung kurz verifizieren.

---

## 7. Monetarisierung (entschieden)
1. **Pro bleibt persönlich.** Wer Pro hat, importiert und scannt unbegrenzt. Der Partner behält sein eigenes [Importguthaben](IMPORT_ROLLOUT.md). Am Billing (`hasProAccess`, Entitlements, Stores) ändert sich **nichts**, deshalb gibt es auch keine Frage für App Review.
2. **Der Partner profitiert indirekt:** Er sieht alle Rezepte, die der Pro-Nutzer importiert. Das ist bewusst akzeptiert, denn ein zahlendes Konto mit hoher Bindung (wer verbunden ist, wechselt die App schwer) wiegt mehr als ein theoretisch verlorenes zweites Abo.
3. **Dubletten-Schutz spart beiden Kontingent:** Was der Partner schon hat, kostet keinen Import.
4. **Später „Couple Pro“:**
   - neue Produkte in App Store, Play und Stripe sowie ein RevenueCat-Offering;
   - `hasProAccess` liest dann den Partner mit;
   - erst danach eine Notiz für App Review, weil ein Vorteil dann auf ein zweites Konto wirkt. Die Guideline-Stelle ist ungeprüft (Wissensstand).
   - **Vorbild:** AnyList verkauft einen Haushalt für 14,99 $ statt 9,99 $ im Jahr ([AnyList Complete](https://anylist.com/complete)).
5. **Apple Family Sharing** ist keine Alternative: Es gilt nur für App-Store-Käufe ([RevenueCat](https://www.revenuecat.com/docs/apple-family-sharing)).

---

## 8. Umsetzung

### MVP (ein Release, hinter Feature-Schalter)
1. **Schema:** `cookbookLinks`, `cookbookInvites`, `cookbookUnlinks`, `recipeUserState`; `recipes.updatedBy` und `recipes.revision`.
2. **`convex/lib/cookbook.ts`:** `getViewer`, `canRead`/`canEdit`/`canDelete`, Overrides anwenden. Dazu reine Planungsfunktionen, die mit `node --test` testbar sind (Trennen-Plan, wirksame Kategorie, Dubletten-Paare).
3. **`cookbook.ts`:** `createInvite` (Action plus interne Mutation), `revokeInvite`, `checkInvite`, `acceptInvite`, `unlink` (löscht nur die Verbindung und schreibt `cookbookUnlinks`), dazu ein täglicher Cron, der Reste nach 30 Tagen löscht.
4. **`recipes.ts`:** Listen, Detail, Suche, Favoriten, Kategorie-Statistik, `update` mit `revision`, Löschen mit Eigentümer-Aufräumen.
5. **`weekly.ts`:** gemeinsamer Plan mit Dublettenschutz.
6. **`shopping.ts`, `storageAssets.ts`:** `canRead` bzw. Umschreiben der Asset-Eigentümerschaft.
7. **Import:** Partner-Dublettenprüfung vor dem Reservieren des Kontingents, im gemeinsamen Import-Start, also auch für `/share/import` (iOS-Share-Extension); passender Treffer-Zustand im Share-Overlay.
8. **`accountDeletion.ts`:** Schritt nach 3.4.
9. **Client:**
   - Profil-Karte, S1–S8, Web-Seite `#/verbinden/:code`, Deep-Link `cookly://verbinden/…` in `services/deepLinkHandler.ts`;
   - Avatar-Punkt, Chip, Filter, Wochenplan-Avatare;
   - Konflikt-Dialog, Lösch-Bestätigung „für euch beide“, 5 Sekunden [Rückgängig] nach dem Löschen (für alle Nutzer);
   - Offline-Cache auf `partnerId` beziehen;
   - Teilen über `@capacitor/share` (8.0.3, Peer `@capacitor/core >=8.0.0`, laut `npm view` am 17.11.2026; das braucht `npx cap sync` und einen neuen nativen Build).
10. **Push** für Verbinden und Trennen; Analytics-Events; Datenschutzerklärung (inklusive 30 Tage).
11. **Release:** Android-Build zeitgleich; zwei verbundene Demo-Konten und Review-Notizen für Apple; Changelog (Rückgängig beim Löschen gilt für alle).

**Aufwand (grob):** 10–13 Tage. Gegenüber v2 kommen der gemeinsame Wochenplan, Bildwechsel und Löschen durch den Partner sowie die Dubletten-Liste dazu. Seit dem 24.11. außerdem 2 Tage für Charakterisierungstests, Wrapper und RLS (Kapitel 11).

### Phase 2
- Universal Links und App Links
- „Kopie behalten“ beim Trennen und Löschen
- Papierkorb „Zuletzt gelöscht“
- Dubletten-Hinweis ohne URL
- tägliche Import-Push
- gemeinsame Einkaufsliste

### Phase 3
- „Couple Pro“
- einzelnes Rezept per Link an Freunde teilen (Kopie)
- Familien bis 5 Personen (das Override-Modell trägt das, nur `cookbookLinks` würde zu einer Gruppe)

### Tests (Abnahme)
1. **Verbinden:** A (50) und B (5) sehen beide 55. Favoriten und Kategorien bleiben getrennt, der Wochenplan ist gemeinsam.
2. **Bearbeiten:** B ändert ein Rezept von A, A sieht die Änderung sofort. Speichern beide gleichzeitig, bekommt der Zweite `RECIPE_CHANGED`. Ein Bildwechsel durch B landet im Storage bei A.
3. **Löschen:** B löscht ein Rezept von A, es ist bei beiden weg. Bild, Thumbnail, Wochenplan-Einträge beider Seiten und Overrides sind aufgeräumt, und die Kategorie-Zähler von A stimmen.
4. **Kategorien:** B verschiebt ein Rezept von A, bei A ändert sich nichts. A ändert die Kategorie, und bei B wandert es nur ohne Override mit.
5. **Favoriten:** B setzt ein Herz an ein Rezept von A, nur bei B, auch offline über die Outbox.
6. **Wochenplan:** Planen beide dasselbe Rezept am selben Tag, entsteht kein doppelter Eintrag. B entfernt einen Eintrag von A, er ist für beide weg.
7. **Dubletten:** Die Liste der Paare stimmt. Importiert B eine URL, die A schon hat, öffnet sich das Rezept von A, ohne Kontingent zu verbrauchen.
8. **Trennen:** Jeder hat genau seine Rezepte mit allen Bearbeitungen. Fremde Overrides und Wochenplan-Einträge sind unsichtbar, Einkaufsartikel stehen ohne Link da, und der Cache wurde geleert. Wer sich innerhalb von 30 Tagen neu verbindet, hat Favoriten, Kategorien und Wochenplan-Einträge wieder. Nach 30 Tagen hat der Cron sie gelöscht. Verbindet sich jemand mit einer *anderen* Person, sieht er keine alten Reste.
9. **Konto löschen:** Der Partner sieht danach nichts mehr davon, und es bleibt nichts verwaist.
10. **Fremdzugriff:** Ein Konto C (nie verbunden bzw. nach der Trennung) bekommt für Rezept-, Wochenplan- und Asset-IDs des Paares `null` oder einen Fehler.
11. **Codes:** abgelaufen, zurückgezogen, doppelt eingelöst, sich selbst einladen, beide laden sich gleichzeitig ein, schon verbunden, Kontolöschung läuft, Rate-Limit greift.
12. **Alte App:** Ein verbundenes Konto mit alter App sieht die gemeinsamen Daten und speichert ohne Konfliktprüfung, ohne Fehler.
13. **Rückgängig:** Innerhalb von 5 Sekunden ist das Rezept wieder da, und es wurde nichts gesendet. Danach ist es gelöscht. Wechselt die App vorher in den Hintergrund, ist es sofort gelöscht.
14. **Share-Extension:** Ein Import über `/share/import` mit einer URL, die der Partner hat, verbraucht kein Kontingent, und das Overlay zeigt den Treffer.

Für Server-Tests empfehle ich `convex-test` (offizielles Paket, 0.0.71, Peer `convex ^1.43.0`, laut `npm view` am 17.11.2026) als neue Dev-Abhängigkeit. Ohne sie lassen sich die Tests 2–4 und 8–11 nur von Hand prüfen.

### Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Eine Stelle prüft weiter `recipe.userId === userId` | Lisas Rezept ist irgendwo nicht nutzbar, z. B. beim Hinzufügen zur Einkaufsliste | Helfer, ast-grep-Regel, Tests 1–6 |
| Eine Stelle gibt bei fremden Rezepten `isFavorite` oder `category` des Eigentümers aus | Lisa sieht Nicos Favoriten | Overrides ausschließlich im Helfer anwenden; Test 5 |
| Aufräumen mit der falschen ID (Löschender statt Eigentümer) | verwaiste Dateien, falsche Zähler | Regel „immer `recipe.userId`“; Test 3 |
| Versehentliches Löschen durch den Partner | Rezept für beide weg | deutliche Bestätigung, 5 Sekunden Rückgängig, Papierkorb in Phase 2 |
| Reste werden nach einer Trennung einem neuen Partner angezeigt | Datenleck | Reste hängen am Rezept des früheren Partners; `canRead` lässt sie nur bei bestehender Verbindung zu ihm durch; Test 8 |
| Apple kann die Funktion im Review nicht testen | Ablehnung | zwei verbundene Demo-Konten mit Review-Notizen |
| Erratene Einladung | Fremder bekommt Zugriff | 40 Bit, Rate-Limit, 7 Tage, Push an den Einladenden, Trennen jederzeit |
| Deep-Link aus WhatsApp öffnet nicht | Frust beim Einladen | Code als immer funktionierender Weg; Universal Links in Phase 2 |
| Mehr Function Calls | Kosten | Previews bleiben schlank, Usage messen |

---

## 9. Entscheidungen vom 18.11.2026
1. **Kategorien:** Wer ein Rezept anlegt, gibt die Kategorie für beide vor. Jeder kann sie danach nur für sich ändern, technisch über einen Override in `recipeUserState`. Das Rezept bleibt ein einziger Datensatz.
2. **Einkaufsliste:** im MVP persönlich, gemeinsam später.
3. **Pro:** bleibt persönlich, das persönliche Importguthaben des Partners bleibt unverändert.
4. **Trennen:** Jeder behält seine eigenen Rezepte, Kopien kommen in Phase 2.

**Ergänzt am 24.11.2026:**
1. **Trennen:** Es wird nur die Verbindung gelöscht. Persönliche Reste bleiben 30 Tage unsichtbar, sodass ein Wiederverbinden sie zurückbringt; danach löscht sie ein Cron.
2. **Rückgängig:** 5 Sekunden „Rückgängig“ nach jedem Löschen eines Rezepts, für alle Nutzer.
3. **Größe:** genau zwei Konten im MVP, Familien später.
4. **Entfällt:** die Sperre „höchstens 2 neue Verbindungen in 30 Tagen“, weil Pro persönlich bleibt und damit nichts auszunutzen ist. Das Rate-Limit beim Code-Eingeben bleibt.
5. **Neu im MVP:** die Dubletten-Prüfung auch in der iOS-Share-Extension, Android zeitgleich, zwei verbundene Demo-Konten für App Review, Beta-IDs nur in der Convex-Env.

## 10. Schwierigkeit, Risiko für Bestandsnutzer, Test-Strategie

### Schwierigkeit (1 = einfach, 5 = schwer)

| Baustein | Note | Warum |
|---|---|---|
| Einladen, Verbinden, Trennen | 2 | neue, abgeschlossene Funktionen; Convex-Transaktionen nehmen die Wettläufe ab |
| Alle Rezepte beider sehen, Overrides für Kategorie und Favorit | **3** | betrifft viele bestehende Queries (Listen, Suche, Kategorien, Favoriten, Detail) |
| Bearbeiten und Löschen durch den Partner, inklusive Bild-Storage | 3 | heikelste Stelle: Aufräumen mit der Eigentümer-ID |
| Gemeinsamer Wochenplan | 2–3 | Vereinigung zweier Konten, Dublettenschutz |
| Konfliktprüfung `revision` | 1–2 | ein Feld, ein Vergleich, ein Dialog |
| Kontolöschung erweitern | 2 | zusätzlicher idempotenter Schritt |
| UI (Profil-Karte, Sheets, Filter, Avatare, Web-Seite) | 2–3 | bestehende Muster, Lab zuerst |
| Server-Tests mit `convex-test` einrichten | 2 | neue Dev-Abhängigkeit |
| **Gesamt** | **3 von 5** | Kein Baustein ist einzeln schwer. Der Aufwand steckt in der Breite: viele bestehende Stellen müssen sauber auf `canRead` umgestellt werden. Grob 10–13 Tage. |

### Risiko für normale (nicht verbundene) Nutzer: gering, aber nicht null
- **Warum nicht null:** Die Server-Änderungen treffen Funktionen, die alle nutzen: Listen, Rezeptseite, Bearbeiten, Löschen, Wochenplan, Favoriten, Kategorien, Kontolöschung. `npx convex deploy` ist **sofort für alle live**, auch für den App-Store-Build (`docs/RELEASE_PLAYBOOK.md` §1). Ein TestFlight-Build schützt nur die Oberfläche, nicht den Server. TestFlight und App-Store-Builds nutzen beide `.env.production`, also das Produktions-Deployment.
- **Warum gering:**
  1. Ohne Verbindung (`partnerId` fehlt) läuft **derselbe Pfad wie heute**. Der Helfer liest nur dann Partnerdaten, wenn eine Verbindung existiert. Die Mehrkosten sind ein Index-Read pro Aufruf.
  2. Das Schema ändert sich nur **additiv** (neue Tabellen, optionale Felder), Migrationen gibt es keine. Ein Rollback ist ein erneutes Deploy der alten Funktionen. Vorhandene Verbindungszeilen stören dabei nicht.
  3. Ohne Oberfläche ruft niemand die neuen Funktionen auf, der Server-Teil ist bis dahin **inert**.
- **Gegenmittel:**
  1. **Stufe A, Umbau ohne neue Funktion:** zuerst Charakterisierungstests, dann Wrapper und RLS einführen, Modul für Modul. Das Bestandsverhalten bleibt unverändert, jedes Modul bekommt ein eigenes Deploy, danach ein paar Tage Sentry beobachten. Details in Kapitel 11.
  2. **Regressionstest** in `convex-test`: Ein unverbundenes Konto liefert exakt dieselben Ergebnisse wie vorher (Listen, Detail, Favoriten, Kategorien, Woche, Löschen).
  3. **Stufe B:** Verbinden-Funktionen und Partnerpfade deployen, zunächst ohne Oberfläche im App-Store-Build.
  4. Erst testen auf dem **Dev-Deployment** (`.env.local`, `dev:patient-…`) mit zwei Testkonten über Web bzw. `npx convex dev`, danach in Produktion.

### TestFlight: ja, gut machbar
1. Die Oberfläche kommt nur in den TestFlight-Build, über den vorhandenen Workflow `.github/workflows/ios-testflight.yml` (`docs/IOS_CI_BUILD.md`). Der App-Store-Build bleibt unverändert.
2. Getestet wird mit zwei eigenen Konten, danach mit dem anfragenden Paar.
   - Interne Tester brauchen keine Prüfung.
   - Externe Tester brauchen für den ersten Build eine Beta-App-Prüfung (Wissensstand, ungeprüft).
3. **Freigabe für alle:** Ein normales Release mit sichtbarer Funktion. Apple sieht das Feature im Review, so wie es das Playbook nach Guideline 2.3.1 verlangt: keine Funktionen über Convex freischalten, die Apple nicht gesehen hat. Eine serverseitige Beta-Allowlist ist deshalb nur für TestFlight gedacht, nicht als versteckter Schalter im App-Store-Build.

---

## 11. Architektur-Review (24.11.2026)

Geprüft aus Backend-Sicht, einmal im Großen (Makro) und einmal im Detail (Mikro).

**Ergebnis:**
- **Bestätigt:** das Datenmodell (Rezept bleibt beim Ersteller, Verbindungstabelle, persönliche Overrides) und das stufenweise Vorgehen.
- **Geschärft:** sieben Punkte, die unten unter „geändert“ stehen.
- **Umgestellt** werden muss nichts Grundsätzliches.

### 11.1 Makro: Was passt

| Entscheidung | Warum sie trägt |
|---|---|
| **Kein Umzug von Daten**, keine Migration, nur additive Schemaänderungen | Ein Rollback ist ein erneutes Deploy der alten Funktionen. Bestandsdaten sind nie in Gefahr. |
| **Zugriff über eine Verbindungstabelle** statt über ein Rechtesystem pro Rezept | Für zwei Personen genügt eine Abfrage. Ein Rechtesystem pro Rezept (ACL) wäre überdimensioniert. Familien lassen sich später mit einer Gruppen-Tabelle statt `cookbookLinks` nachrüsten, ohne Rezepte anzufassen. |
| **Eigentum bleibt beim Ersteller** | Trennen, Kontolöschung, Storage und Statistiken funktionieren wie heute. |
| **Convex-Reaktivität** | Jede Query liest die Verbindung mit. Verbinden und Trennen wirken deshalb sofort auf allen Geräten, ohne eigene Synchronisationslogik. |
| **Convex-Transaktionen** (serialisierbar) | Annehmen, Trennen und Löschen können sich nicht gegenseitig in einen halben Zustand bringen. |

**Verworfene Alternative:** eine gemeinsame „Haushalts-ID“ an jedem Datensatz, wie Spaces bei Notion oder Teams bei Linear. Das ist allgemeiner, braucht aber eine Migration aller Bestandsdaten und macht Trennen und Kontolöschung schwer. Bei v1 war das der Grund für den Blocker. Für das Paar-Feature ist das der falsche Tausch.

### 11.2 Geändert (Makro)

1. **Charakterisierungstests zuerst.** Vor der ersten Code-Änderung halten Tests mit `convex-test` fest, was die betroffenen Funktionen heute liefern: Listen, Detail, Suche, Favoriten, Kategorien, Wochenplan, Einkauf, Löschen, Kontolöschung. Nach jedem Umbauschritt müssen sie unverändert grün sein. Erst damit ist „keine Verhaltensänderung für Bestandsnutzer“ belegt.
2. **Pflicht-Wrapper statt eines Helfers, den man aufrufen muss.** Neu ist `convex/lib/functions.ts` mit `cooklyQuery` und `cooklyMutation`, gebaut mit `customQuery`/`customMutation` aus `convex-helpers` ([README: Custom Functions und Row-level security](https://github.com/convex/convex-helpers/blob/main/README.md), über Context7 am 24.11.2026). Sie lösen den angemeldeten Nutzer und seinen Partner **einmal** pro Aufruf auf und reichen `ctx.viewer` weiter. In `recipes.ts`, `weekly.ts`, `shopping.ts`, `categories.ts` und `storageAssets.ts` werden nur noch diese Wrapper verwendet. Eine ast-grep-Regel verbietet dort das normale `query`/`mutation`.
3. **Row-Level-Security als Sicherheitsnetz.** In den Wrappern ist `ctx.db` über `wrapDatabaseReader`/`wrapDatabaseWriter` abgesichert. Regeln:

   | Tabelle | Lesen | Ändern | Anlegen |
   |---|---|---|---|
   | `recipes` | Eigentümer oder Partner | Eigentümer oder Partner | nur mit `userId = viewer` |
   | `weeklyMeals` | Eigentümer oder Partner | Eigentümer oder Partner | nur mit `userId = viewer` |
   | `recipeUserState`, `shoppingItems`, `categories`, `categoryStats` | nur der Eigentümer | nur der Eigentümer | nur mit `userId = viewer` |

   - **Wichtig:** Ohne Angabe gilt bei `convex-helpers` die Standard-Policy `"allow"` für Tabellen ohne Regel (laut README). Für diese Tabellen müssen deshalb ausdrücklich Regeln gesetzt werden.
   - **Wirkung:** Vergisst eine Funktion eine Prüfung, liefert die Datenbank fremde Zeilen trotzdem nicht aus. Eine Lücke wird so zum harmlosen „nicht gefunden“ statt zum Datenleck.
4. **Not-Aus ohne Deploy.** Ist die Convex-Env-Variable `COOKBOOK_LINKS_DISABLED=1` gesetzt, behandelt der Wrapper alle Konten als unverbunden. Das bremst ein Problem in Sekunden, ohne neues Deploy und ohne App-Update. Das ist kein Konflikt mit Guideline 2.3.1, weil nur abgeschaltet und nichts Ungeprüftes freigeschaltet wird.
5. **Feste Deploy-Reihenfolge:** immer erst der Server (`npx convex deploy`), dann der App-Build. Ein neuer Client gegen einen alten Server würde Funktionen aufrufen, die es noch nicht gibt. Gehört in `docs/RELEASE_PLAYBOOK.md`.
6. **Kleine Schritte statt eines großen Umbaus.** Stufe A geht Modul für Modul vor, jeweils mit eigenem Deploy und eigenem Test: zuerst `categories.ts` (klein), dann `weekly.ts`, `shopping.ts`, `storageAssets.ts`, zuletzt `recipes.ts`. Jeder Schritt lässt sich einzeln zurückrollen.

### 11.3 Geändert (Mikro)

7. **Blinder Fleck der Wrapper: interne Pfade.**
   - **Welche:** `internalMutation`/`internalQuery`, die mit einer übergebenen `userId` arbeiten, etwa `importOperations.startImportForUser` (Share-Extension, `convex/http.ts`), `recipes.getBySourceUrlForUser` und `getForUser`, dazu Crons und `accountDeletion`. Sie laufen ohne angemeldeten Nutzer, die Wrapper greifen dort nicht.
   - **Lösung:** Für Importe bekommen sie `viewerFor(ctx, userId)` aus derselben Datei, damit die Partnerprüfung dieselbe Logik nutzt. Crons und `accountDeletion` arbeiten bewusst ohne RLS, weil sie über Nutzergrenzen hinweg aufräumen müssen.
   - **Absicherung:** Diese Stellen werden einzeln getestet (Tests 9, 14), weil ast-grep sie nicht erfassen kann.
8. **Storage hat keine Row-Level-Security.** Die RLS-Hülle schützt nur `ctx.db`, nicht `ctx.storage`. Jede `ctx.storage.delete`/`getUrl` muss auf einem Dokument beruhen, das vorher über das geschützte `ctx.db` gelesen wurde. Gemeint sind Rezept bzw. Asset, nie eine Storage-ID direkt aus den Argumenten. Die vorhandenen `getStorageUrl`/`deleteStorageFile` (`recipes.ts:982/1005`, `categories.ts:152`) daraufhin prüfen.
9. **Kategorie-Zähler richtig rechnen.**
   - **Falle:** Für Lisas Rezepte mit meinem Override zählt bei mir die **aktuelle** Kategorie des Rezepts −1 und mein Override +1. Merkt sich der Override Lisas Kategorie zum Zeitpunkt des Verschiebens, stimmen die Zahlen nicht mehr, sobald Lisa ihre Kategorie ändert.
   - **Lösung:** Beim Lesen die Rezepte der eigenen Overrides per ID laden. Das sind wenige, weil nur verschobene Rezepte einen Kategorie-Override haben.
10. **Nur einmal auflösen.** Den Partner einmal pro Aufruf im Wrapper ermitteln, nicht pro Dokument. Die RLS-Regel prüft dann nur noch `doc.userId ∈ {viewer, partner}`, also eine Mengenprüfung im Speicher, auch bei 500 Rezepten unkritisch.
11. **Gleichzeitiger Import derselben URL** durch beide in derselben Sekunde: Es entstehen zwei Rezepte. Das ist akzeptiert, denn die Dubletten-Liste (3.6) fängt es auf. Eine Sperre wäre aufwendiger als der seltene Fall.
12. **Code-Hash in der Mutation ist in Ordnung.** SHA-256 ist deterministisch und darf in Mutations laufen. Nur der Zufall gehört in die Action (3.1).
13. **Beobachtbarkeit.** Sentry-Tag `cookbook_linked: true|false` an Fehlern und PostHog-Zähler für `RECIPE_CHANGED`-Konflikte sowie Cron-Aufräumläufe. So erkennt man schnell, ob Probleme nur verbundene Konten betreffen.

### 11.4 Offen bei der Umsetzung (kein Grundsatzthema)
- **Peer-Abhängigkeiten von `convex-helpers`** (0.1.136, Apache-2.0, laut `npm view` am 24.11.2026): Gelistet sind `convex ^1.46.0` (im Projekt 1.50.0, passt) sowie zod, hono, react und prettier. Vor dem Einbau prüfen, dass die übrigen optional sind und nichts Unnötiges installiert wird.
- **`convex-test`** (0.0.71) mit Vitest einrichten. Die bestehenden Tests laufen über `node --test` und bleiben unverändert.
