# Cookly Engineering Leitplanken

## Convex Subscription-Budget

1. Tab-Level-Queries nur dauerhaft mounten, wenn sie kleine Preview- oder Aggregatdaten liefern.
2. Listen-Queries dürfen keine Rezept-Detailfelder wie `ingredients` oder `instructions` abonnieren.
3. Rezept-Details nur per Detail-Query für das aktuell geöffnete Rezept laden.
4. Neue Tab- oder Modal-Queries mit `"skip"` deaktivieren, bis die Fläche sichtbar oder fachlich nötig ist.
5. Vor Releases im Convex-Dashboard `Usage` prüfen: Function Calls und Bandwidth vor/nach größeren Listen-Änderungen notieren.
6. Import-/Timing-Logs sparsam halten; produktive Logs zählen ebenfalls ins Convex-Kontingent.

## Tickets (Backlog.md)

Alle Vorhaben, Ideen und ihr Stand liegen als Tickets in `backlog/` (CLI `backlog`, Spalten Backlog → Next → In Progress → Review → Done). Der Ordner ist gitignoriert und ein eigenes privates Repo (`cookly-tickets`). In Worktrees fehlt er: `backlog`-Befehle dann im Hauptcheckout ausführen (erster Eintrag von `git worktree list`).

1. Vor neuer Arbeit `backlog search "<thema>"` und das passende Ticket mit `backlog task view <id>` lesen, dazu die verlinkten Docs. Vorhaben mit Planung, Entscheidungen oder mehreren Sessions bekommen ein Ticket, Fragen und kleine mechanische Änderungen nicht. Ungeprüfte Ideen als Draft (`--draft`).
2. Beim Start `-s "In Progress" -a @claude` setzen. Tickets, die schon in Arbeit sind, nicht parallel übernehmen.
3. Neue Erkenntnisse sofort ins Ticket: `--append-notes "JJJJ-MM-TT: …"` mit Datum vorn, neuere Einträge gelten. Ändern sich Ziel oder Stand, die Beschreibung anpassen. Längere Recherchen als Markdown in `docs/` ablegen und mit `--add-doc` verlinken. Commits in der Notiz nennen.
4. Fertig: Akzeptanzkriterien abhaken, `--final-summary` schreiben, Status `Review`. `Done` setzt nur Nico nach seiner Prüfung.
5. Zu große Tickets mit `-p <id>` in Teilaufgaben teilen, Doppelte zusammenführen und das überflüssige mit `backlog task archive <id>` vom Board nehmen.
6. `Next` enthält höchstens 3 Tickets. Am Ende einer Session kurz `backlog task list --ready` ansehen und auf vergessene oder blockierte Tickets hinweisen, wenn es zur Arbeit passt.
7. Ticket-Dateien nur über die CLI ändern. Am Ende einer Session das Ticket-Repo sichern: `git -C backlog add -A && git -C backlog commit -m "<was>" && git -C backlog push`.
