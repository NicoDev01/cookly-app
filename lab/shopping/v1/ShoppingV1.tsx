/**
 * v1 = Arbeitsstand Einkaufsliste (Konzept 09.11.2026), seit dem Port Stand der neuen v0 (components/shopping/ShoppingListView). Die Pastell-Pills bleiben, drumherum nach Bring!, AnyList,
 * Paprika, Listonic und Apple Erinnerungen:
 * - Schnelleingabe oben („2 Zwiebeln“ → Menge + Name) mit Vorschlägen aus „zuletzt gekauft“.
 * - Standard „Abteilungen“ mit Überschrift je Abteilung, umschaltbar auf „Rezepte“ (mit Rezeptbild).
 * - Gleiche Zutat aus mehreren Rezepten = eine Pill, Mengen zusammengerechnet („5 Eier“, „1,3 l Milch“).
 * - Abhaken streicht durch, die Pill bleibt an ihrem Platz (nichts springt). Halten: Bearbeiten / Entfernen.
 * - Display bleibt an, sobald man abhakt (= man steht im Laden), bis man den Tab verlässt.
 * - ⋮: Erledigte entfernen / Liste leeren, beides ohne Bestätigungsdialog, aber mit Rückgängig. Teilen als Text.
 * Labor: lokaler Zustand statt Convex; neu laden setzt die Testdaten zurück.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { KeepAwake } from '@capacitor-community/keep-awake';
import ImageWithBlurhash from '../../../components/ImageWithBlurhash';
import BottomSheet from '../../../components/weekly/BottomSheet';
import { useHaptic } from '../../../hooks/useHaptic';
import { useNotification } from '../../../contexts/NotificationContext';
import { LAB_RECIPES, LAB_SHOPPING, type LabRecipePreview } from '../../fixtures/tabs';
import { formatAmounts, groupByRecipe, groupBySection, mergeRows, parseQuickAdd, shareText, suggest, type ShoppingListViewItem, type ShoppingRow } from '../../../utils/shoppingListView';

type Mode = 'sections' | 'recipes';
type Undo = { label: string; items: ShoppingListViewItem[] };

const UNDO_MS = 5000;
const LONG_PRESS_MS = 500;

/** Zuletzt gekauft: nur auf dem Gerät (localStorage), kostet also kein Convex-Budget. */
const RECENTS_KEY = 'cookly.lab.shopping.recents';
const LAB_RECENTS = ['Bananen', 'Butter', 'Joghurt', 'Kaffee', 'Zwiebeln', 'Knoblauch', 'Toastbrot', 'Äpfel', 'Käse', 'Tomaten'];
const readRecents = (): string[] => {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : LAB_RECENTS;
  } catch {
    return LAB_RECENTS;
  }
};
const writeRecents = (list: string[]) => {
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(list));
  } catch {
    // Privater Modus o. Ä.: Vorschläge sind nur Komfort.
  }
};

const RECIPES = new Map<string, LabRecipePreview>(Object.values(LAB_RECIPES).map((r) => [r._id, r]));
const colorClass = (index: number) => `bg-ingredient-${(index % 10) + 1}-bg`;

const RecipeThumb: React.FC<{ recipeId: string }> = ({ recipeId }) => {
  const recipe = RECIPES.get(recipeId);
  return recipe?.image ? (
    <ImageWithBlurhash src={recipe.image} alt={recipe.title} className="h-7 w-7 flex-shrink-0 rounded-full" />
  ) : (
    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white">
      <span className="material-symbols-outlined text-[15px]">restaurant</span>
    </span>
  );
};

/** Pill wie heute; Tippen hakt ab, Halten öffnet das Menü für diesen Eintrag. */
const Pill: React.FC<{ row: ShoppingRow; color: string; fresh: boolean; onToggle: () => void; onLongPress: () => void }> = ({
  row,
  color,
  fresh,
  onToggle,
  onLongPress,
}) => {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const cancel = () => {
    window.clearTimeout(timer.current);
    start.current = null;
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const amount = formatAmounts(row);

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        timer.current = window.setTimeout(() => {
          fired.current = true;
          onLongPress();
        }, LONG_PRESS_MS);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (s && (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10)) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (fired.current) fired.current = false;
        else onToggle();
      }}
      style={{ WebkitTouchCallout: 'none' }}
      aria-pressed={row.checked}
      className={
        `relative cursor-pointer select-none appearance-none border-0 transition-all duration-300 ease-out active:scale-95 ` +
        `rounded-full px-3 py-1.5 text-sm font-medium ${color} text-black shadow-neomorphism-pill dark:text-white dark:shadow-dark-neomorphism-pill ` +
        `${row.checked ? 'opacity-45 line-through decoration-2' : ''} ${fresh ? 'animate-in zoom-in-75 duration-300 ring-2 ring-primary' : ''}`
      }
    >
      {amount && <span className="font-normal opacity-70">{amount} </span>}
      {row.name}
    </button>
  );
};

/** Fixed-Elemente per Portal: page-enter setzt ein transform, fixed klebte sonst am Seitenende. */
const FloatingBar: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  createPortal(
    <div
      className="fixed inset-x-0 z-50 flex justify-center px-4 animate-in fade-in slide-in-from-bottom-2 duration-150"
      style={{ bottom: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px) + 0.75rem)' }}
    >
      {children}
    </div>,
    document.body,
  );

const ShoppingV1: React.FC = () => {
  const { impact } = useHaptic();
  const { showToast } = useNotification();
  const [items, setItems] = useState<ShoppingListViewItem[]>(LAB_SHOPPING);
  const [mode, setMode] = useState<Mode>('sections');
  const [draft, setDraft] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [recents, setRecents] = useState<string[]>(readRecents);
  const [fresh, setFresh] = useState<string | null>(null);
  const [menu, setMenu] = useState<'list' | ShoppingRow | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [undo, setUndo] = useState<Undo | null>(null);
  const [shopping, setShopping] = useState(false);
  const undoTimer = useRef<number | undefined>(undefined);
  const nextId = useRef(0);

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  // Erst beim ersten Abhaken: Dann steht man im Laden. Beim Verlassen des Tabs darf das Display wieder aus.
  useEffect(() => {
    if (!shopping) return;
    KeepAwake.isSupported()
      .then(({ isSupported }) => (isSupported ? KeepAwake.keepAwake() : undefined))
      .catch(() => undefined);
    return () => {
      KeepAwake.allowSleep().catch(() => undefined);
    };
  }, [shopping]);

  const rows = useMemo(() => mergeRows(items), [items]);
  const openCount = rows.filter((r) => !r.checked).length;
  const doneCount = rows.length - openCount;
  const checkedItems = items.filter((i) => i.checked);
  // Reihenfolge bleibt fest: Abgehaktes wird nur durchgestrichen, nichts springt.
  const groups = mode === 'sections' ? groupBySection(rows) : groupByRecipe(items);
  const suggestions = inputFocused ? suggest(draft, recents, rows) : [];

  const remember = (names: string[]) => {
    setRecents((prev) => {
      const keys = new Set(names.map((n) => n.toLowerCase()));
      const next = [...names, ...prev.filter((n) => !keys.has(n.toLowerCase()))].slice(0, 30);
      writeRecents(next);
      return next;
    });
  };

  const toggle = (row: ShoppingRow) => {
    const next = !row.checked;
    const ids = new Set(row.ids);
    setItems((list) => list.map((i) => (ids.has(i._id) ? { ...i, checked: next } : i)));
    void impact(next ? 'medium' : 'light');
    if (next) {
      setShopping(true);
      remember([row.name]);
    }
  };

  const removeItems = (removed: ShoppingListViewItem[], label: string) => {
    setMenu(null);
    if (removed.length === 0) return;
    remember(removed.map((i) => i.name));
    const ids = new Set(removed.map((i) => i._id));
    setItems((list) => list.filter((i) => !ids.has(i._id)));
    setUndo({ label, items: removed });
    void impact('medium');
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS);
  };

  const restore = () => {
    if (!undo) return;
    setItems((list) => [...list, ...undo.items].sort((a, b) => a.createdAt - b.createdAt));
    setUndo(null);
    window.clearTimeout(undoTimer.current);
  };

  const flash = (key: string) => {
    setFresh(key);
    window.setTimeout(() => setFresh(null), 1500);
  };

  /** Schon abgehakt auf der Liste? Dann wieder öffnen statt doppelt anlegen (wie AnyList). */
  const add = (text: string) => {
    const parsed = parseQuickAdd(text);
    if (!parsed) return;
    const key = parsed.name.toLowerCase();
    const existing = rows.find((r) => r.key === key);
    if (existing?.checked && !parsed.amount) {
      toggle(existing);
    } else {
      const id = `lab_item_new_${++nextId.current}`;
      setItems((list) => [...list, { _id: id, name: parsed.name, amount: parsed.amount, key, checked: false, createdAt: Date.now() }]);
    }
    setDraft('');
    flash(key);
    void impact('light');
  };

  const saveEdit = (row: ShoppingRow) => {
    const parsed = parseQuickAdd(editDraft);
    if (!parsed) return;
    setItems((list) => list.map((i) => (i._id === row.ids[0] ? { ...i, name: parsed.name, amount: parsed.amount } : i)));
    setMenu(null);
    flash(parsed.name.toLowerCase());
  };

  const share = async () => {
    const text = shareText(rows);
    try {
      if (navigator.share) await navigator.share({ title: 'Einkaufsliste', text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Liste kopiert.', 'success');
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') showToast('Teilen hat nicht geklappt.', 'error');
    }
  };

  const doneLabel = `${doneCount} ${doneCount === 1 ? 'Eintrag' : 'Einträge'} entfernt`;
  const iconButton =
    'flex h-10 w-10 items-center justify-center rounded-full bg-card-light text-text-primary-light shadow-neo-light-convex transition active:scale-95 disabled:opacity-40 dark:bg-card-dark dark:text-text-primary-dark dark:shadow-neo-dark-convex';
  const sheetButton =
    'flex items-center gap-3 rounded-2xl px-2 py-3 text-left text-[15px] font-semibold text-text-primary-light active:bg-black/5 disabled:opacity-40 dark:text-text-primary-dark dark:active:bg-white/10';
  const rowMenu = menu && menu !== 'list' ? menu : null;

  return (
    <div className="page-enter relative flex w-full flex-col overflow-x-hidden bg-background-light font-display dark:bg-background-dark">
      <header className="px-6 pb-2" style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.75rem)' }}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-headline text-text-primary-light dark:text-text-primary-dark">Einkaufsliste</h1>
            {rows.length > 0 && (
              <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">
                {openCount === 0 ? 'Alles erledigt' : `${openCount} offen`}
                {openCount > 0 && doneCount > 0 && ` · ${doneCount} erledigt`}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={share} disabled={openCount === 0} aria-label="Liste teilen" className={iconButton}>
              <span className="material-symbols-outlined text-[20px]">share</span>
            </button>
            <button type="button" onClick={() => setMenu('list')} disabled={items.length === 0} aria-label="Weitere Aktionen" className={iconButton}>
              <span className="material-symbols-outlined text-[20px]">more_vert</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-4 px-6 pt-2">
        {/* Schnelleingabe: das Häufigste zuerst, wie bei jeder Einkaufslisten-App. */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add(draft);
          }}
          className="flex items-center gap-2 rounded-full bg-card-light py-1.5 pl-4 pr-1.5 shadow-neo-light-concave dark:bg-card-dark dark:shadow-neo-dark-concave"
        >
          <span className="material-symbols-outlined text-[22px] text-text-secondary-light dark:text-text-secondary-dark">add</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            placeholder="Hinzufügen, z. B. 2 Zwiebeln"
            enterKeyHint="done"
            autoCapitalize="sentences"
            className="h-9 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-text-primary-light outline-none placeholder:text-text-secondary-light/70 dark:text-text-primary-dark dark:placeholder:text-text-secondary-dark/70"
            aria-label="Eintrag hinzufügen"
          />
          {draft.trim() && (
            <button type="submit" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white animate-in fade-in zoom-in-95 duration-150 active:scale-95">
              Hinzufügen
            </button>
          )}
        </form>

        {/* Vorschläge nur beim Tippen bzw. mit offenem Feld; mousedown verhindert, dass die Tastatur zugeht. */}
        {suggestions.length > 0 && (
          <div className="-mx-6 -mt-1 flex gap-2 overflow-x-auto px-6 pb-1 scrollbar-hide animate-in fade-in duration-150" aria-label="Vorschläge">
            {suggestions.map((name) => (
              <button
                key={name}
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => add(name)}
                className="flex flex-shrink-0 items-center gap-1 rounded-full border border-solid border-black/10 px-3 py-1.5 text-sm font-medium text-text-primary-light active:scale-95 dark:border-white/15 dark:text-text-primary-dark"
              >
                <span className="material-symbols-outlined text-[16px] text-primary">add</span>
                {name}
              </button>
            ))}
          </div>
        )}

        {rows.length > 0 && (
          <div className="flex self-start rounded-full bg-black/5 p-1 dark:bg-white/10" role="tablist" aria-label="Sortierung">
            {(
              [
                ['sections', 'Abteilungen'],
                ['recipes', 'Rezepte'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                onClick={() => setMode(key)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  mode === key ? 'bg-card-light text-text-primary-light shadow-sm dark:bg-card-dark dark:text-text-primary-dark' : 'text-text-secondary-light dark:text-text-secondary-dark'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {groups.map((group) => {
          const open = group.rows.filter((r) => !r.checked).length;
          return (
            <section key={group.key} className={`transition-opacity duration-300 ${open === 0 ? 'opacity-60' : ''}`}>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-text-secondary-light dark:text-text-secondary-dark">
                {group.recipeId ? (
                  <RecipeThumb recipeId={group.recipeId} />
                ) : (
                  <span className="text-base leading-none" aria-hidden>
                    {group.emoji ?? '✏️'}
                  </span>
                )}
                <span className="min-w-0 truncate">{group.title}</span>
                {open === 0 && <span className="material-symbols-outlined filled text-[16px] text-primary">check_circle</span>}
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {group.rows.map((row, index) => (
                  <Pill
                    key={row.key}
                    row={row}
                    color={colorClass(index)}
                    fresh={fresh === row.key}
                    onToggle={() => toggle(row)}
                    onLongPress={() => {
                      setMenu(row);
                      setEditDraft([formatAmounts(row), row.name].filter(Boolean).join(' '));
                      void impact('medium');
                    }}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {doneCount > 0 && (
          <button
            type="button"
            onClick={() => removeItems(checkedItems, doneLabel)}
            className="mt-1 flex items-center gap-2 self-center rounded-full border border-solid border-black/10 px-4 py-2 text-sm font-semibold text-text-primary-light transition active:scale-95 dark:border-white/15 dark:text-text-primary-dark"
          >
            <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
            {openCount === 0 ? 'Liste leeren' : `Erledigte entfernen (${doneCount})`}
          </button>
        )}

        {items.length === 0 && (
          <div className="flex flex-col items-center px-6 pt-10 text-center animate-in fade-in">
            <span className="material-symbols-outlined text-[72px] text-primary">shopping_basket</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-text-primary-light dark:text-text-primary-dark">
              Noch keine <span className="italic text-primary">Zutaten</span>
            </h2>
            <p className="mt-2 max-w-xs text-sm text-text-secondary-light dark:text-text-secondary-dark">Oben eintippen oder Zutaten aus dem Wochenplan holen.</p>
            <Link
              to="/lab/weekly/v1"
              className="mt-6 flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white shadow-neo-light-convex transition active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">calendar_month</span>
              Zum Wochenplan
            </Link>
          </div>
        )}
      </div>

      <div style={{ height: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px) + 4.5rem)' }} className="w-full shrink-0" />

      {undo && (
        <FloatingBar>
          <div className="flex max-w-sm items-center gap-3 rounded-full bg-[#111718] py-2 pl-4 pr-2 text-sm text-white shadow-lg">
            <span className="truncate">{undo.label}</span>
            <button type="button" onClick={restore} className="rounded-full px-3 py-1.5 font-semibold text-green-300 active:bg-white/10">
              Rückgängig
            </button>
          </div>
        </FloatingBar>
      )}

      {menu === 'list' && (
        <BottomSheet title="Einkaufsliste" onClose={() => setMenu(null)}>
          <div className="flex flex-col gap-1 pb-2">
            <button type="button" disabled={doneCount === 0} onClick={() => removeItems(checkedItems, doneLabel)} className={sheetButton}>
              <span className="material-symbols-outlined text-[22px]">check_circle</span>
              Erledigte entfernen
              {doneCount > 0 && <span className="ml-auto text-sm text-text-secondary-light dark:text-text-secondary-dark">{doneCount}</span>}
            </button>
            <button type="button" onClick={() => removeItems(items, 'Liste geleert')} className={`${sheetButton} !text-red-500 active:!bg-red-500/10`}>
              <span className="material-symbols-outlined text-[22px]">delete_sweep</span>
              Ganze Liste leeren
            </button>
          </div>
        </BottomSheet>
      )}

      {rowMenu && (
        <BottomSheet
          title={rowMenu.name}
          subtitle={rowMenu.ids.length === 1 && rowMenu.recipeIds.length ? `Für ${rowMenu.recipeIds.map((id) => RECIPES.get(id)?.title).filter(Boolean).join(', ')}` : undefined}
          onClose={() => setMenu(null)}
        >
          {/* Bearbeiten nur bei einem einzelnen Eintrag; zusammengefasste Pills zeigen stattdessen die Mengen je Rezept. */}
          {rowMenu.ids.length === 1 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveEdit(rowMenu);
              }}
              className="mb-3 flex items-center gap-2 rounded-full bg-card-light py-1.5 pl-4 pr-1.5 shadow-neo-light-concave dark:bg-card-dark dark:shadow-neo-dark-concave"
            >
              <input
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                enterKeyHint="done"
                aria-label="Menge und Name"
                className="h-9 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-text-primary-light outline-none dark:text-text-primary-dark"
              />
              <button type="submit" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white active:scale-95">
                Speichern
              </button>
            </form>
          ) : (
            <ul className="mb-3 flex flex-col gap-1.5">
              {items
                .filter((i) => rowMenu.ids.includes(i._id))
                .map((i) => (
                  <li key={i._id} className="flex items-center gap-2 text-sm text-text-primary-light dark:text-text-primary-dark">
                    {i.recipeId ? <RecipeThumb recipeId={i.recipeId} /> : <span className="w-7 text-center">✏️</span>}
                    <span className="min-w-0 flex-1 truncate">{i.recipeTitle ?? 'Eigener Eintrag'}</span>
                    <span className="text-text-secondary-light dark:text-text-secondary-dark">{i.amount}</span>
                  </li>
                ))}
            </ul>
          )}
          <div className="flex flex-col gap-1 pb-2">
            <button
              type="button"
              onClick={() => {
                const ids = new Set(rowMenu.ids);
                removeItems(items.filter((i) => ids.has(i._id)), `„${rowMenu.name}“ entfernt`);
              }}
              className={`${sheetButton} !text-red-500 active:!bg-red-500/10`}
            >
              <span className="material-symbols-outlined text-[22px]">delete</span>
              Entfernen
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
};

export default ShoppingV1;
