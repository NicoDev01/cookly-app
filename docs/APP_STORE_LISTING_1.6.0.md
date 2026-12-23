# App-Store-Eintrag Cookly 1.6.0 (Build 60), Stand 23.12.2026

Live im Store ist 1.5.1 (geprüft 23.12.2026). Mit dieser Version werden die gemeinsamen Importe freigegeben
([Rollout](IMPORT_ROLLOUT.md)). Neue Screenshots entstehen in COOK-48. Felder mit ✱ gehen nur mit einer neuen Version.

## 1. Werbetext (ohne Prüfung jederzeit änderbar, max. 170 Zeichen)

Erst eintragen, wenn 1.6.0 veröffentlicht ist, das Geschenk gibt es in 1.5.1 nicht. Nur bis So 27.12.2026 (167 Zeichen):

```
Frohe Weihnachten! Bis zum 27.12. wartet in der App ein Geschenk auf dich: 3 Rezeptimporte extra. Speichere damit Rezepte aus Reels, TikToks, Websites und Kochbüchern.
```

Ab 28.12.2026, oder sofort, falls 1.6.0 später kommt (151 Zeichen):

```
Rezept im Reel entdeckt? Teile es mit Cookly und du hast Zutaten und Schritte fertig im Kochbuch. Dazu gibt es Kochmodus, Wochenplan und Einkaufsliste.
```

## 2. Neuerungen in dieser Version ✱

```
Neu in Cookly:

• Ein gemeinsames Guthaben für alle Importe. Links und Foto-Scans zählen jetzt zusammen, und im Profil siehst du, wie viele noch übrig sind. Was du bisher übrig hattest, bleibt dir erhalten.
• Du bleibst angemeldet. Falls du dich doch einmal neu anmeldest, zeigt dir Cookly, welchen Weg du zuletzt genutzt hast.
• Neue Menüleiste und ein aufgeräumtes Profil.
• Feedback schickst du jetzt direkt in der App.
• Das Wischen durch deine Rezepte läuft flüssiger.
```

Letzter Punkt nur, wenn Nico das Wischen auf dem iPhone bestätigt hat (COOK-47).
Nicht erwähnt: kleinere Importkarte (iOS zeigt meist noch das System-Sheet, COOK-2) und Offline-Start (COOK-1).

## 3. Beschreibung ✱ (2210 Zeichen)

```
Das Rezept aus dem Reel von letzter Woche ist mal wieder unauffindbar? Teile es beim nächsten Mal mit Cookly. Zutaten, Mengen und Schritte landen als fertiges Rezept in deinem Kochbuch.

Das klappt mit Instagram, TikTok, Facebook und Rezept-Websites. Und mit Fotos, zum Beispiel von Omas handgeschriebenem Zettel.

SO SPEICHERST DU EIN REZEPT
1. Tippe im Video oder auf der Website auf „Teilen“.
2. Wähle Cookly aus.
3. Das Rezept erscheint und ist gespeichert. Danach scrollst du einfach weiter.

DAS KANN COOKLY

• Rezepte importieren
Cookly liest Zutaten, Mengen und Zubereitung aus dem Beitrag aus. Bei Videos wertet Cookly auch aus, was gesprochen wird. Jedes Rezept kannst du danach bearbeiten.

• Kochbücher und Rezeptkarten scannen
Fotografiere bis zu drei Seiten pro Rezept. Einen Stapel Rezeptkarten scannst du auf einmal, jedes Foto wird ein eigenes Rezept.

• Kochmodus
Du siehst immer nur den Schritt, an dem du gerade bist. Timer startest du direkt im Rezepttext, und der Bildschirm bleibt beim Kochen an.

• Portionen umrechnen
Stell ein, für wie viele Personen du kochst. Cookly passt die Mengen an.

• Wochenplan
Verteile deine Gerichte auf die Woche und setze die Zutaten direkt auf die Einkaufsliste.

• Einkaufsliste
Die Zutaten eines Rezepts kommen mit einem Tippen auf die Liste, sortiert nach Supermarkt-Kategorien.

• Suche und Kategorien
Neue Rezepte ordnet Cookly automatisch einer Kategorie zu. Du findest sie nach Name, Kategorie oder Zutat, auch mit mehreren Begriffen wie „Tomate Feta“.

• Eigene Rezepte
Schreib deine Familienrezepte auf, füge eigene Fotos hinzu und markiere deine Favoriten.

KOSTENLOS UND COOKLY PRO
Eigene Rezepte, Rezeptbilder, Wochenplan und Einkaufsliste sind kostenlos. Mit einem neuen Konto kannst du außerdem insgesamt 30 Rezepte kostenlos importieren. Ob aus Social Media, von Websites oder aus Fotos, entscheidest du.
Mit Cookly Pro importierst du unbegrenzt. Das Abo gibt es monatlich oder jährlich. Es verlängert sich automatisch und ist jederzeit in den Abo-Einstellungen deines Apple-Accounts kündbar.

Nutzungsbedingungen (EULA): https://cookly-app.com/terms
Datenschutz: https://cookly-app.com/privacy
Support & Impressum: https://cookly-app.com
```

## 4. Untertitel und Schlüsselwörter ✱ (unverändert seit 1.5.0)

```
Aus Reels, Links & Kochbüchern
```

```
kochbuch,wochenplan,einkaufsliste,kochmodus,essensplaner,video,sammeln,scannen,ki,backen,portionen
```

## 5. Ablauf bis zur Freigabe

1. In App Store Connect Version 1.6.0 anlegen, Build 60 wählen, Neuerungen und Beschreibung eintragen, den Werbetext erst nach der Veröffentlichung.
2. Bei „Freigabe dieser Version“ **manuell veröffentlichen** wählen. So bestimmen wir den Zeitpunkt und schalten die gemeinsamen Importe direkt danach frei.
3. Zur Prüfung einreichen.
4. Nach der Freigabe durch Apple: veröffentlichen, dann laut [IMPORT_ROLLOUT.md](IMPORT_ROLLOUT.md) `users:activateSharedImports` in Prod, `users:signupImportLimit` muss 30 liefern, Mindestversion iOS setzen, Website-Branch `release/shared-imports-30` (Repo cookly-website) auf main bringen.
