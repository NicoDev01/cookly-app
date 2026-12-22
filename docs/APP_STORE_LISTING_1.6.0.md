# App-Store-Eintrag Cookly 1.6.0 (Build 58), Stand 22.12.2026

Vorgänger: `docs/APP_STORE_LISTING_1.5.1.md`. Mit dieser Version werden die gemeinsamen Importe freigegeben
([Rollout](IMPORT_ROLLOUT.md)). Untertitel, Keywords und Screenshots bleiben wie in [APP_STORE_LISTING.md](APP_STORE_LISTING.md);
die Screenshots nennen keine Importzahlen.

## 1. Neuerungen in dieser Version ✱

```
Neu in Cookly:

• Ein Guthaben für alle Rezeptimporte: Links aus Instagram, TikTok, Facebook und Websites und Foto-Scans teilen sich jetzt ein Guthaben. Im Profil siehst du auf einen Blick, wie viele noch übrig sind. Wenn du Cookly schon nutzt, kannst du deine übrigen Importe, Foto-Scans und Boni frei kombinieren.
• Du bleibst angemeldet. Und beim nächsten Login zeigt Cookly, womit du dich zuletzt angemeldet hast.
• Teilen aus Instagram und TikTok: Die Importkarte ist kleiner, das Video bleibt sichtbar.
• Neue Menüleiste und ein aufgeräumtes Profil. Feedback schickst du jetzt direkt aus der App.
• Cookly startet schneller.
```

„Auch ohne Internet“ erst ergänzen, wenn der Flugmodus-Test (COOK-1) bestanden ist.

Falls 1.5.1 nie im Store war (live wäre dann noch 1.5.0), diese Punkte aus `APP_STORE_LISTING_1.5.1.md` ergänzen:

```
• Speichern ohne App-Wechsel: Teile ein Reel, ein TikTok oder eine Webseite mit Cookly. Das Rezept erscheint direkt darüber und ist sofort gespeichert.
• Foto-Scan mit bis zu 3 Seiten pro Rezept, auf Wunsch mit einem Foto vom fertigen Gericht als Rezeptbild.
• Viele Rezeptkarten auf einmal scannen: Jedes Foto wird ein eigenes Rezept.
• Zurück mit einer Wischgeste vom linken Rand.
```

## 2. Beschreibung ✱

Den Abschnitt „KOSTENLOS UND COOKLY PRO“ ersetzen durch:

```
KOSTENLOS UND COOKLY PRO
Eigene Rezepte, Rezeptbilder, Wochenplan und Einkaufsliste bleiben kostenlos. Mit einem neuen Konto kannst du insgesamt 30 Rezepte kostenlos importieren. Du entscheidest, wie viele davon aus Social Media, von Websites oder aus Fotos kommen.
Mit Cookly Pro importierst du unbegrenzt. Das Abo gibt es monatlich oder jährlich. Es verlängert sich automatisch und ist jederzeit in den Abo-Einstellungen deines Apple-Accounts kündbar.
```

Der Rest der Beschreibung bleibt wie in [APP_STORE_LISTING.md](APP_STORE_LISTING.md).

## 3. Werbetext (ohne Prüfung jederzeit änderbar, max. 170 Zeichen)

Bis So 27.12.2026 (160 Zeichen):

```
Bis 27.12.: Öffne in der App dein Weihnachtsgeschenk und hol dir 3 Rezeptimporte extra. Neu: ein Guthaben für alle Importe aus Social Media, Websites und Fotos.
```

Ab 28.12.2026 zurück auf den Standardtext (166 Zeichen):

```
Speichere Rezepte aus Instagram, TikTok, Websites und Kochbüchern mit einem Tippen. Cookly erkennt Zutaten und Schritte automatisch, mit Wochenplan und Einkaufsliste.
```

## 4. Ablauf bis zur Freigabe

1. In App Store Connect Version 1.6.0 anlegen, Build 58 wählen, Texte aus 1 bis 3 eintragen.
2. Bei „Freigabe dieser Version“ **manuell veröffentlichen** wählen. So bestimmen wir den Zeitpunkt und schalten die gemeinsamen Importe direkt danach frei.
3. Zur Prüfung einreichen.
4. Nach der Freigabe durch Apple: veröffentlichen, dann laut [IMPORT_ROLLOUT.md](IMPORT_ROLLOUT.md) `users:activateSharedImports` in Prod, `users:signupImportLimit` muss 30 liefern, Mindestversion iOS setzen, Website-Branch `release/shared-imports-30` (Repo cookly-website) auf main bringen.
