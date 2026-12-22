/**
 * v1 = Arbeitsstand Wochenplan (Neukonzept 09.11.2026).
 * - Eine Ansicht statt Tages-/Wochen-Umschalter: 7 kompakte Tageszeilen + „Ohne Tag“ (früher scope 'week').
 * - Ein „+“ pro Tag an fester Stelle; leere Tage sind eine schmale Zeile ohne Text.
 * - Entfernen und Verschieben im ⋯-Sheet statt roter Icons; Entfernen mit „Rückgängig“.
 * - Ein Knopf „Zutaten einkaufen“ schiebt die ganze Woche auf die Einkaufsliste.
 * - Gericht gedrückt halten startet die Mehrfachauswahl (wie in CategoryRecipesPage): gesammelt verschieben oder entfernen.
 * Alles lokal mit Testdaten; das Rezept-Sheet steht stellvertretend für MealPlanModal.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import ImageWithBlurhash from '../../../components/ImageWithBlurhash';
import { useHaptic } from '../../../hooks/useHaptic';
import { useNotification } from '../../../contexts/NotificationContext';
import { getLabWeek, LAB_RECIPES, type LabMeal, type LabRecipePreview } from '../../fixtures/tabs';
import Sheet from './Sheet';

const UNDO_MS = 5000;
/** Wie CategoryRecipesPage: kurz genug für Absicht, lang genug, um nicht beim Scrollen auszulösen. */
const LONG_PRESS_MS = 500;

const toDateString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const mondayOf = (d: Date) => {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
};

const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};

const weekNumber = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

const shortDay = (d: Date) => d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
const longDay = (d: Date) => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

/** „Diese Woche“, „Nächste Woche“ … statt nur KW-Nummern: So denkt man beim Planen. */
const weekLabel = (offset: number, kw: number) => {
  if (offset === 0) return 'Diese Woche';
  if (offset === 1) return 'Nächste Woche';
  if (offset === -1) return 'Letzte Woche';
  return `KW ${kw}`;
};

type Slot = { date: string; scope: 'day' | 'week' };
type SheetState = { kind: 'add'; slot: Slot } | { kind: 'meal'; mealId: string } | { kind: 'move-selected' } | null;

const RecipeThumb: React.FC<{ recipe: LabRecipePreview; className: string }> = ({ recipe, className }) =>
  recipe.image ? (
    <ImageWithBlurhash src={recipe.image} blurhash={recipe.imageBlurhash} alt={recipe.title} className={`${className} object-cover`} />
  ) : (
    <div className={`${className} flex items-center justify-center bg-gradient-to-br from-primary to-primary-dark text-white`}>
      <span className="material-symbols-outlined text-xl">restaurant</span>
    </div>
  );

type MealCardProps = {
  meal: LabMeal;
  muted: boolean;
  selecting: boolean;
  selected: boolean;
  onMore: () => void;
  onLongPress: () => void;
  onToggle: () => void;
};

const MealCard: React.FC<MealCardProps> = ({ meal, muted, selecting, selected, onMore, onLongPress, onToggle }) => {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const cancel = () => {
    window.clearTimeout(timer.current);
    start.current = null;
  };

  return (
    <div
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
        // Mehr als 10 px Bewegung = Scrollen, kein Halten.
        if (s && (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10)) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // Nach dem Halten kein Öffnen; in der Auswahl schaltet ein Tipp nur die Markierung um.
        if (!fired.current && !selecting) return;
        e.preventDefault();
        e.stopPropagation();
        if (!fired.current) onToggle();
        fired.current = false;
      }}
      style={{ touchAction: 'pan-y', WebkitTouchCallout: 'none' }}
      className={`flex select-none items-center gap-3 rounded-full p-1.5 pr-1 transition-[opacity,background-color,box-shadow] duration-150 ${
        selected
          ? 'bg-primary/15 ring-2 ring-primary'
          : 'bg-card-light shadow-neo-light-convex dark:bg-card-dark dark:shadow-neo-dark-convex'
      } ${muted && !selecting ? 'opacity-55' : ''} animate-in fade-in duration-200`}
    >
      <Link to="/lab/recipe/v1" draggable={false} className="flex min-w-0 flex-1 items-center gap-3 active:opacity-70">
        <div className="relative h-12 w-12 flex-shrink-0">
          <RecipeThumb recipe={meal.recipe} className="h-12 w-12 rounded-full" />
          {selected && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/25 text-white animate-in zoom-in-50 duration-150">
              <span className="material-symbols-outlined filled text-[26px]">check_circle</span>
            </span>
          )}
        </div>
        <p className="line-clamp-2 min-w-0 text-[15px] font-semibold leading-tight text-text-primary-light dark:text-text-primary-dark">
          {meal.recipe.title}
        </p>
      </Link>
      {selecting ? (
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center" aria-hidden>
          <span className={`material-symbols-outlined text-[24px] ${selected ? 'filled text-primary' : 'text-gray-300 dark:text-gray-600'}`}>
            {selected ? 'check_circle' : 'radio_button_unchecked'}
          </span>
        </span>
      ) : (
        <button
          type="button"
          onClick={onMore}
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-text-secondary-light active:bg-black/5 dark:text-text-secondary-dark dark:active:bg-white/10"
          aria-label={`Optionen für ${meal.recipe.title}`}
        >
          <span className="material-symbols-outlined text-[22px]">more_vert</span>
        </button>
      )}
    </div>
  );
};

/** Tagesraster fürs Verschieben (einzeln und gesammelt). */
const DayGrid: React.FC<{ days: Date[]; dayStrings: string[]; current?: Slot; onPick: (slot: Slot) => void }> = ({
  days,
  dayStrings,
  current,
  onPick,
}) => {
  const chip = (active: boolean) =>
    `flex flex-col items-center justify-center rounded-2xl border border-solid py-2 transition active:scale-95 ${
      active ? 'border-primary bg-primary text-white' : 'border-black/10 text-text-primary-light dark:border-white/15 dark:text-text-primary-dark'
    }`;
  const isWeek = current?.scope === 'week';
  return (
    <div className="grid grid-cols-4 gap-2">
      {days.map((d, i) => {
        const active = current?.scope === 'day' && current.date === dayStrings[i];
        return (
          <button key={dayStrings[i]} type="button" disabled={active} onClick={() => onPick({ date: dayStrings[i], scope: 'day' })} className={chip(active)}>
            <span className="text-[11px] font-bold uppercase">{shortDay(d)}</span>
            <span className="text-base font-bold">{d.getDate()}</span>
          </button>
        );
      })}
      <button type="button" disabled={isWeek} onClick={() => onPick({ date: dayStrings[0], scope: 'week' })} className={chip(isWeek)} aria-label="Ohne festen Tag">
        <span className="material-symbols-outlined text-[22px]">calendar_month</span>
      </button>
    </div>
  );
};

const AddButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-primary transition active:scale-90 active:bg-primary/10"
  >
    <span className="material-symbols-outlined text-[24px]">add_circle</span>
  </button>
);

const WeeklyV1: React.FC = () => {
  const { impact } = useHaptic();
  const { showToast } = useNotification();
  const thisMonday = useMemo(() => mondayOf(new Date()), []);
  const todayStr = toDateString(new Date());

  const [weekOffset, setWeekOffset] = useState(0);
  // Labor: alle Gerichte aller Wochen lokal; die Testwoche liegt immer in der aktuellen Woche.
  const [meals, setMeals] = useState<LabMeal[]>(() => getLabWeek(thisMonday));
  const [sheet, setSheet] = useState<SheetState>(null);
  const [undo, setUndo] = useState<LabMeal[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selecting = selected.size > 0;
  const [shoppedIds, setShoppedIds] = useState<Set<string>>(new Set());
  const undoTimer = useRef<number | undefined>(undefined);
  const nextId = useRef(0);

  const weekStart = addDays(thisMonday, weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayStrings = days.map(toDateString);
  const kw = weekNumber(weekStart);
  const weekMeals = meals.filter((m) => m.date >= dayStrings[0] && m.date <= dayStrings[6]);
  const unscheduled = weekMeals.filter((m) => m.scope === 'week');
  // Nach dem Einkaufen neu geplante Gerichte zählen wieder: Der Knopf bietet nur das Fehlende an.
  const toShop = weekMeals.filter((m) => !shoppedIds.has(m.mealId));
  const allShopped = weekMeals.length > 0 && toShop.length === 0;
  const previousWeekMeals = meals.filter((m) => m.date >= toDateString(addDays(weekStart, -7)) && m.date < dayStrings[0]);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const addMeal = (slot: Slot, recipe: LabRecipePreview) => {
    const meal: LabMeal = { mealId: `lab_meal_new_${++nextId.current}` as LabMeal['mealId'], date: slot.date, scope: slot.scope, recipe };
    setMeals((list) => [...list, meal]);
    setSheet(null);
    void impact('light');
  };

  const moveMeal = (mealId: string, slot: Slot) => {
    setMeals((list) => list.map((m) => (m.mealId === mealId ? { ...m, ...slot } : m)));
    setSheet(null);
    void impact('light');
  };

  const removeMeals = (removed: LabMeal[]) => {
    const ids = new Set(removed.map((m) => m.mealId as string));
    setMeals((list) => list.filter((m) => !ids.has(m.mealId)));
    setSheet(null);
    setSelected(new Set());
    setUndo(removed);
    void impact('medium');
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS);
  };

  // Mehrfachauswahl: Halten startet sie, Tippen schaltet um, die letzte Abwahl beendet sie.
  const toggleSelected = (mealId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(mealId)) next.delete(mealId);
      else next.add(mealId);
      return next;
    });
    void impact('light');
  };
  const startSelection = (mealId: string) => {
    if (selecting) {
      toggleSelected(mealId);
      return;
    }
    setSelected(new Set([mealId]));
    void impact('medium');
  };
  const selectedMeals = weekMeals.filter((m) => selected.has(m.mealId));
  const moveSelected = (slot: Slot) => {
    setMeals((list) => list.map((m) => (selected.has(m.mealId) ? { ...m, ...slot } : m)));
    setSelected(new Set());
    setSheet(null);
    void impact('light');
  };

  // Leere Woche: die Vorwoche mit einem Tipp übernehmen (gleiche Wochentage).
  const repeatPreviousWeek = () => {
    const copies = previousWeekMeals.map((m) => ({
      ...m,
      mealId: `lab_meal_new_${++nextId.current}` as LabMeal['mealId'],
      date: toDateString(addDays(new Date(`${m.date}T00:00:00`), 7)),
    }));
    setMeals((list) => [...list, ...copies]);
    void impact('medium');
  };

  // Waagrecht wischen wechselt die Woche, wie beim Blättern im Kalender.
  const onTouchStart = (e: React.TouchEvent) => {
    swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || selecting) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    setWeekOffset((o) => o + (dx < 0 ? 1 : -1));
    void impact('light');
  };

  const restore = () => {
    if (!undo) return;
    setMeals((list) => [...list, ...undo]);
    setUndo(null);
    window.clearTimeout(undoTimer.current);
  };

  const addWeekToShopping = () => {
    setShoppedIds((prev) => new Set([...prev, ...toShop.map((m) => m.mealId)]));
    void impact('medium');
  };

  const share = async () => {
    const lines = days.flatMap((d, i) => {
      const titles = weekMeals.filter((m) => m.scope === 'day' && m.date === dayStrings[i]).map((m) => m.recipe.title);
      return titles.length ? [`${shortDay(d)}: ${titles.join(', ')}`] : [];
    });
    if (unscheduled.length) lines.push(`Ohne Tag: ${unscheduled.map((m) => m.recipe.title).join(', ')}`);
    const text = `Wochenplan KW ${kw}\n\n${lines.join('\n')}`;
    try {
      if (navigator.share) await navigator.share({ title: `Wochenplan KW ${kw}`, text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Plan kopiert.', 'success');
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') showToast('Teilen hat nicht geklappt.', 'error');
    }
  };

  const sheetMeal = sheet?.kind === 'meal' ? meals.find((m) => m.mealId === sheet.mealId) : undefined;
  const plannedDayOf = (recipeId: string) => {
    const hit = weekMeals.find((m) => m.recipe._id === recipeId);
    if (!hit) return null;
    return hit.scope === 'week' ? 'Ohne Tag' : shortDay(new Date(`${hit.date}T00:00:00`));
  };
  const pickerRecipes = useMemo(
    () => Object.values(LAB_RECIPES).sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite)),
    [],
  );

  return (
    <div className="page-enter relative flex w-full flex-col overflow-x-hidden bg-background-light font-display dark:bg-background-dark">
      {/* Kopf: Titel + Teilen, darunter der Wochenwechsler. Eine Zeile weniger als v0, kein Ansichts-Umschalter. */}
      <header className="px-6 pb-2" style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.75rem)' }}>
        {selecting ? (
          <div className="flex h-10 items-center justify-between gap-3 animate-in fade-in duration-150">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              aria-label="Auswahl beenden"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-card-light text-text-primary-light shadow-neo-light-convex transition active:scale-95 dark:bg-card-dark dark:text-text-primary-dark dark:shadow-neo-dark-convex"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
            <span className="flex-1 text-lg font-bold text-text-primary-light dark:text-text-primary-dark">{selected.size} ausgewählt</span>
            <button
              type="button"
              onClick={() =>
                setSelected(selected.size === weekMeals.length ? new Set() : new Set(weekMeals.map((m) => m.mealId)))
              }
              className="rounded-full px-3 py-2 text-sm font-semibold text-primary active:bg-primary/10"
            >
              {selected.size === weekMeals.length ? 'Keine' : 'Alle'}
            </button>
          </div>
        ) : (
        <div className="flex items-center justify-between">
          <h1 className="text-headline text-text-primary-light dark:text-text-primary-dark">Wochenplan</h1>
          <button
            type="button"
            onClick={share}
            disabled={weekMeals.length === 0}
            aria-label="Plan teilen"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-card-light text-text-primary-light shadow-neo-light-convex transition active:scale-95 disabled:opacity-40 dark:bg-card-dark dark:text-text-primary-dark dark:shadow-neo-dark-convex"
          >
            <span className="material-symbols-outlined text-[20px]">share</span>
          </button>
        </div>
        )}

        <div className={`mt-3 flex items-center justify-between transition-opacity ${selecting ? 'pointer-events-none opacity-40' : ''}`}>
          <button
            type="button"
            onClick={() => setWeekOffset((o) => o - 1)}
            aria-label="Vorherige Woche"
            className="flex h-10 w-10 items-center justify-center rounded-full text-text-primary-light active:bg-black/5 dark:text-text-primary-dark"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            disabled={weekOffset === 0}
            className="flex flex-col items-center leading-tight disabled:cursor-default"
            aria-label={weekOffset === 0 ? undefined : 'Zurück zu dieser Woche'}
          >
            <span className="text-base font-bold text-text-primary-light dark:text-text-primary-dark">{weekLabel(weekOffset, kw)}</span>
            <span className="text-xs text-text-secondary-light dark:text-text-secondary-dark">
              {days[0].toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })} – {days[6].toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}
              {weekOffset !== 0 && <span className="ml-1.5 font-semibold text-primary">· Heute</span>}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((o) => o + 1)}
            aria-label="Nächste Woche"
            className="flex h-10 w-10 items-center justify-center rounded-full text-text-primary-light active:bg-black/5 dark:text-text-primary-dark"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      </header>

      {/* Tage: Datum links, Gerichte rechts, „+“ immer an derselben Stelle. */}
      <div className="flex flex-col px-4" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {!selecting && weekMeals.length === 0 && previousWeekMeals.length > 0 && (
          <button
            type="button"
            onClick={repeatPreviousWeek}
            className="mb-1 flex items-center justify-center gap-2 self-center rounded-full border border-solid border-black/10 px-4 py-2 text-sm font-semibold text-text-primary-light transition active:scale-95 dark:border-white/15 dark:text-text-primary-dark"
          >
            <span className="material-symbols-outlined text-[18px]">sync</span>
            Vorwoche übernehmen
          </button>
        )}
        {days.map((d, i) => {
          const dateStr = dayStrings[i];
          const dayMeals = weekMeals.filter((m) => m.scope === 'day' && m.date === dateStr);
          const isToday = dateStr === todayStr;
          const isPast = dateStr < todayStr;
          return (
            <section
              key={dateStr}
              className={`flex gap-3 border-b border-solid border-black/5 py-2.5 last:border-b-0 dark:border-white/5 ${dayMeals.length === 0 && !selecting ? 'cursor-pointer' : ''}`}
              onClick={dayMeals.length === 0 && !selecting ? () => setSheet({ kind: 'add', slot: { date: dateStr, scope: 'day' } }) : undefined}
              aria-label={longDay(d)}
            >
              <div className={`flex w-10 flex-shrink-0 flex-col items-center pt-0.5 ${isPast ? 'opacity-45' : ''}`}>
                <span className={`text-[11px] font-bold uppercase tracking-wide ${isToday ? 'text-primary' : 'text-text-secondary-light dark:text-text-secondary-dark'}`}>
                  {shortDay(d)}
                </span>
                <span
                  className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-base font-bold ${
                    isToday ? 'bg-primary text-white' : 'text-text-primary-light dark:text-text-primary-dark'
                  }`}
                >
                  {d.getDate()}
                </span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
                {dayMeals.map((meal) => (
                  <MealCard
                    key={meal.mealId}
                    meal={meal}
                    muted={isPast}
                    selecting={selecting}
                    selected={selected.has(meal.mealId)}
                    onMore={() => setSheet({ kind: 'meal', mealId: meal.mealId })}
                    onLongPress={() => startSelection(meal.mealId)}
                    onToggle={() => toggleSelected(meal.mealId)}
                  />
                ))}
              </div>
              <div className={`pt-1.5 transition-opacity ${selecting ? 'pointer-events-none opacity-0' : ''}`} onClick={(e) => e.stopPropagation()}>
                <AddButton label={`Gericht für ${longDay(d)} hinzufügen`} onClick={() => setSheet({ kind: 'add', slot: { date: dateStr, scope: 'day' } })} />
              </div>
            </section>
          );
        })}

        {/* Ohne Tag: Gerichte für „irgendwann diese Woche“ (früher die Wochenansicht). */}
        <section className="mt-2 flex gap-3 rounded-2xl bg-black/[0.03] px-0 py-2.5 dark:bg-white/[0.04]">
          <div className="flex w-10 flex-shrink-0 flex-col items-center justify-start pt-1.5 text-text-secondary-light dark:text-text-secondary-dark">
            <span className="material-symbols-outlined text-[22px]">calendar_month</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
            <p className="pt-2 text-[11px] font-bold uppercase tracking-wide text-text-secondary-light dark:text-text-secondary-dark">Ohne festen Tag</p>
            {unscheduled.map((meal) => (
              <MealCard
                key={meal.mealId}
                meal={meal}
                muted={false}
                selecting={selecting}
                selected={selected.has(meal.mealId)}
                onMore={() => setSheet({ kind: 'meal', mealId: meal.mealId })}
                onLongPress={() => startSelection(meal.mealId)}
                onToggle={() => toggleSelected(meal.mealId)}
              />
            ))}
          </div>
          <div className={`pt-1.5 transition-opacity ${selecting ? 'pointer-events-none opacity-0' : ''}`}>
            <AddButton label="Gericht ohne festen Tag hinzufügen" onClick={() => setSheet({ kind: 'add', slot: { date: dayStrings[0], scope: 'week' } })} />
          </div>
        </section>

        {/* Ein Schritt von Plan zu Einkauf: der wichtigste Folgeschritt nach dem Planen. */}
        {/* Nur sichtbar, wenn es etwas einzukaufen gibt: in einer leeren Woche kein grauer Knopf. */}
        {weekMeals.length > 0 && !selecting && (
        <div className="mt-5 flex flex-col items-center gap-2 pb-2">
          {allShopped ? (
            <Link
              to="/lab/shopping/v1"
              className="flex items-center gap-2 rounded-full border border-solid border-primary/40 px-5 py-3 text-sm font-semibold text-primary transition active:scale-95"
            >
              <span className="material-symbols-outlined filled text-[20px]">check_circle</span>
              Auf der Einkaufsliste
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={addWeekToShopping}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white shadow-neo-light-convex transition active:scale-95 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[20px]">shopping_cart</span>
              Zutaten einkaufen
              {toShop.length > 0 && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{toShop.length} {toShop.length === 1 ? 'Gericht' : 'Gerichte'}</span>
              )}
            </button>
          )}
        </div>
        )}
      </div>

      <div style={{ height: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px))' }} className="w-full shrink-0" />

      {/* Rückgängig statt Bestätigungsdialog. Portal, weil page-enter ein transform setzt und fixed sonst am Seitenende klebt. */}
      {undo && createPortal(
        <div
          className="fixed inset-x-0 z-50 flex justify-center px-4 animate-in fade-in slide-in-from-bottom-2"
          style={{ bottom: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px) + 0.75rem)' }}
        >
          <div className="flex max-w-sm items-center gap-3 rounded-full bg-[#111718] py-2 pl-4 pr-2 text-sm text-white shadow-lg">
            <span className="truncate">{undo.length === 1 ? `„${undo[0].recipe.title}“ entfernt` : `${undo.length} Gerichte entfernt`}</span>
            <button type="button" onClick={restore} className="rounded-full px-3 py-1.5 font-semibold text-green-300 active:bg-white/10">
              Rückgängig
            </button>
          </div>
        </div>,
        document.body,
      )}

      {/* Aktionen der Mehrfachauswahl: schwebend über der Navigation, mit dem Daumen erreichbar. */}
      {selecting && createPortal(
        <div
          className="fixed inset-x-0 z-50 flex justify-center px-4 animate-in fade-in slide-in-from-bottom-2 duration-150"
          style={{ bottom: 'calc(var(--nav-height) + var(--safe-area-inset-bottom, 0px) + 0.75rem)' }}
        >
          <div className="flex items-center gap-1 rounded-full bg-card-light p-1.5 shadow-xl shadow-black/15 dark:bg-card-dark">
            <button
              type="button"
              onClick={() => setSheet({ kind: 'move-selected' })}
              className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-text-primary-light active:bg-black/5 dark:text-text-primary-dark"
            >
              <span className="material-symbols-outlined text-[20px]">calendar_month</span>
              Verschieben
            </button>
            <button
              type="button"
              onClick={() => removeMeals(selectedMeals)}
              className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-2.5 text-sm font-semibold text-white active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">delete</span>
              Entfernen
            </button>
          </div>
        </div>,
        document.body,
      )}

      {sheet?.kind === 'move-selected' && (
        <Sheet title={`${selected.size} ${selected.size === 1 ? 'Gericht' : 'Gerichte'} verschieben`} onClose={() => setSheet(null)}>
          <div className="pb-2">
            <DayGrid days={days} dayStrings={dayStrings} onPick={moveSelected} />
          </div>
        </Sheet>
      )}

      {sheet?.kind === 'add' && (
        <Sheet
          title={sheet.slot.scope === 'week' ? 'Ohne festen Tag' : longDay(new Date(`${sheet.slot.date}T00:00:00`))}
          subtitle={sheet.slot.scope === 'week' ? `${weekLabel(weekOffset, kw)} · irgendwann` : undefined}
          onClose={() => setSheet(null)}
        >
          {/* Platzhalter für MealPlanModal (Suche, alle Rezepte). Favoriten zuerst, schon Geplantes markiert. */}
          <ul className="flex flex-col gap-1 pb-2">
            {pickerRecipes.map((recipe) => {
              const planned = plannedDayOf(recipe._id);
              return (
                <li key={recipe._id}>
                  <button
                    type="button"
                    onClick={() => addMeal(sheet.slot, recipe)}
                    className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left active:bg-black/5 dark:active:bg-white/10"
                  >
                    <RecipeThumb recipe={recipe} className="h-12 w-12 flex-shrink-0 rounded-full" />
                    <span className="line-clamp-2 min-w-0 flex-1 font-semibold leading-tight text-text-primary-light dark:text-text-primary-dark">
                      {recipe.title}
                      {recipe.isFavorite && <span className="material-symbols-outlined filled ml-1 align-[-2px] text-[14px] text-red-500" aria-label="Favorit">favorite</span>}
                    </span>
                    {planned && (
                      <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-text-secondary-light dark:bg-white/10 dark:text-text-secondary-dark">
                        {planned}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}

      {sheetMeal && (
        <Sheet title={sheetMeal.recipe.title} onClose={() => setSheet(null)}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-text-secondary-light dark:text-text-secondary-dark">Verschieben</p>
          <DayGrid
            days={days}
            dayStrings={dayStrings}
            current={{ date: sheetMeal.date, scope: sheetMeal.scope }}
            onPick={(slot) => moveMeal(sheetMeal.mealId, slot)}
          />

          <div className="mt-5 flex flex-col gap-1 border-t border-solid border-black/5 pb-2 pt-3 dark:border-white/10">
            <Link to="/lab/recipe/v1" className="flex items-center gap-3 rounded-xl px-1 py-3 font-semibold text-text-primary-light active:bg-black/5 dark:text-text-primary-dark">
              <span className="material-symbols-outlined text-[22px]">menu_book</span>
              Rezept öffnen
            </Link>
            <button
              type="button"
              onClick={() => removeMeals([sheetMeal])}
              className="flex items-center gap-3 rounded-xl px-1 py-3 text-left font-semibold text-red-600 active:bg-red-50 dark:text-red-400 dark:active:bg-red-900/20"
            >
              <span className="material-symbols-outlined text-[22px]">delete</span>
              Aus dem Plan entfernen
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
};

export default WeeklyV1;
