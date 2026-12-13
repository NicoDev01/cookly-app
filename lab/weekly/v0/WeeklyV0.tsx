/**
 * v0 = Original: die echte Wochenplan-Ansicht (components/weekly/WeeklyPlanView) mit Testdaten statt Convex.
 * Folgt dem App-Stand automatisch. Nur fürs Labor: Speichern wirkt lokal, die Rezeptauswahl ist ein
 * einfaches Sheet statt MealPlanModal, Links führen ins Labor. Nicht verändern: Neue Ideen gehören in v1.
 */
import React, { useMemo, useRef, useState } from 'react';
import ImageWithBlurhash from '../../../components/ImageWithBlurhash';
import BottomSheet from '../../../components/weekly/BottomSheet';
import WeeklyPlanView, { type WeekMeal } from '../../../components/weekly/WeeklyPlanView';
import { addDays, fromDateString, longDay, slotLabel, toDateString, weekStartForOffset, type WeekSlot } from '../../../utils/weekPlan';
import { getLabWeek, LAB_RECIPES } from '../../fixtures/tabs';

const inWeek = (meal: WeekMeal, start: Date) => meal.date >= toDateString(start) && meal.date <= toDateString(addDays(start, 6));

const WeeklyV0: React.FC = () => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [meals, setMeals] = useState<WeekMeal[]>(() => getLabWeek(weekStartForOffset(0)));
  const [shopped, setShopped] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<WeekSlot | null>(null);
  const nextId = useRef(0);
  const newId = () => `lab_meal_new_${++nextId.current}` as WeekMeal['mealId'];

  const weekStart = weekStartForOffset(weekOffset);
  const weekMeals = meals.filter((m) => inWeek(m, weekStart));
  const previousMeals = meals.filter((m) => inWeek(m, addDays(weekStart, -7)));
  const recipeIds = [...new Set(weekMeals.map((m) => m.recipe._id))];
  const toShop = recipeIds.filter((id) => !shopped.has(id));
  const pickerRecipes = useMemo(() => Object.values(LAB_RECIPES).sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite)), []);
  const plannedLabel = (recipeId: string) => {
    const hit = weekMeals.find((m) => m.recipe._id === recipeId);
    return hit ? slotLabel(hit) : null;
  };

  return (
    <>
      <WeeklyPlanView
        weekOffset={weekOffset}
        onWeekOffsetChange={setWeekOffset}
        meals={weekMeals}
        canRepeatPreviousWeek={previousMeals.length > 0}
        onRepeatPreviousWeek={() =>
          setMeals((list) => [...list, ...previousMeals.map((m) => ({ ...m, mealId: newId(), date: toDateString(addDays(fromDateString(m.date), 7)) }))])
        }
        toShopCount={toShop.length}
        onAddToShopping={() => setShopped((prev) => new Set([...prev, ...toShop]))}
        shoppingPath="/lab/shopping/v0"
        recipeLink={() => ({ to: '/lab/recipe/v0' })}
        onAdd={setAdding}
        onMove={(list, slot) => {
          const ids = new Set<string>(list.map((m) => m.mealId));
          setMeals((all) => all.map((m) => (ids.has(m.mealId) ? { ...m, ...slot } : m)));
        }}
        onRemove={(list) => {
          const ids = new Set<string>(list.map((m) => m.mealId));
          setMeals((all) => all.filter((m) => !ids.has(m.mealId)));
        }}
      />

      {adding && (
        <BottomSheet title={adding.scope === 'week' ? 'Ohne festen Tag' : longDay(fromDateString(adding.date))} onClose={() => setAdding(null)}>
          <ul className="flex flex-col gap-1 pb-2">
            {pickerRecipes.map((recipe) => {
              const planned = plannedLabel(recipe._id);
              return (
                <li key={recipe._id}>
                  <button
                    type="button"
                    onClick={() => {
                      setMeals((all) => [...all, { mealId: newId(), ...adding, recipe }]);
                      setAdding(null);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left active:bg-black/5 dark:active:bg-white/10"
                  >
                    {recipe.image ? (
                      <ImageWithBlurhash src={recipe.image} alt={recipe.title} className="h-12 w-12 flex-shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white">
                        <span className="material-symbols-outlined text-xl">restaurant</span>
                      </span>
                    )}
                    <span className="line-clamp-2 min-w-0 flex-1 font-semibold leading-tight text-text-primary-light dark:text-text-primary-dark">{recipe.title}</span>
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
        </BottomSheet>
      )}
    </>
  );
};

export default WeeklyV0;
