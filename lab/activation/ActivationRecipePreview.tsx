import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { CheckCheck, ChefHat, Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { Recipe } from '../../types';
import type { StartGuideStep } from '../../convex/promosModel';
import { scaleAmount } from '../../utils/scaleAmount';
import type { WeekSlot } from '../../utils/weekPlan';
import SourcePill from '../../components/RecipeSourcePill';
import StartGuideCard, { type StartGuideSteps } from '../../components/startGuide/StartGuideCard';
import SpotlightGuide from '../../components/startGuide/SpotlightGuide';
import StartRewardToast from '../../components/startGuide/StartRewardToast';
import LabInstructions from '../recipe/v2/LabInstructions';
import LabCookMode from '../recipe/v2/LabCookMode';
import LabTimerPills from '../recipe/v2/LabTimerPills';
import { useCookTimers } from '../../hooks/useCookTimers';
import LabWeekPlanSheet from './LabWeekPlanSheet';

const INGREDIENT_COLORS = [
  'bg-ingredient-1-bg', 'bg-ingredient-2-bg', 'bg-ingredient-3-bg', 'bg-ingredient-4-bg', 'bg-ingredient-5-bg',
  'bg-ingredient-6-bg', 'bg-ingredient-7-bg', 'bg-ingredient-8-bg', 'bg-ingredient-9-bg', 'bg-ingredient-10-bg',
];

const ActivationRecipePreview: React.FC<{ recipe: Recipe }> = ({ recipe }) => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const initialStep = params.get('step');
  const isPro = params.get('plan') === 'pro';

  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [isFavorite, setIsFavorite] = useState(recipe.isFavorite);
  const [portions, setPortions] = useState(() => Number(recipe.portions) || 2);
  const [inShoppingList, setInShoppingList] = useState<Set<number>>(() =>
    initialStep === 'done' ? new Set([0, 1, 2]) : new Set(),
  );
  const [plannedSlots, setPlannedSlots] = useState<WeekSlot[]>([]);
  const [isPlanSheetOpen, setIsPlanSheetOpen] = useState(false);
  const [isCooking, setIsCooking] = useState(false);
  const [cookStep, setCookStep] = useState(0);
  const timers = useCookTimers();

  const [cardVisible, setCardVisible] = useState(() => initialStep === 'done');
  const [dismissed, setDismissed] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [progress, setProgress] = useState<StartGuideSteps>(() =>
    initialStep === 'done'
      ? { shopping: true, weekly: true, cook: true }
      : { shopping: false, weekly: false, cook: false },
  );
  const [activeGuide, setActiveGuide] = useState<StartGuideStep | null>(() => {
    if (initialStep === 'shopping' || initialStep === 'weekly' || initialStep === 'cook') return initialStep;
    return null;
  });
  const [potBounceKey, setPotBounceKey] = useState(0);
  const [rewardToast, setRewardToast] = useState<{ title: string; subtitle: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const weeklyBtnRef = useRef<HTMLButtonElement>(null);
  const cookBtnRef = useRef<HTMLButtonElement>(null);
  const firstIngredientRef = useRef<HTMLButtonElement>(null);

  const basePortions = Number(recipe.portions) || 2;
  const factor = basePortions > 0 ? portions / basePortions : 1;
  const scaledIngredients = useMemo(
    () => recipe.ingredients.map((ing) => ({ ...ing, amount: scaleAmount(ing.amount, factor) })),
    [recipe.ingredients, factor],
  );

  useEffect(() => {
    setDismissed(false);
    setRewardToast(null);
    if (initialStep === 'done') {
      setProgress({ shopping: true, weekly: true, cook: true });
      setInShoppingList(new Set([0, 1, 2]));
      setActiveGuide(null);
      setDockExpanded(true);
      setCardVisible(true);
      return;
    }
    setProgress({ shopping: false, weekly: false, cook: false });
    setInShoppingList(new Set());
    setPlannedSlots([]);
    if (initialStep === 'shopping' || initialStep === 'weekly' || initialStep === 'cook') {
      setCardVisible(true);
      setDockExpanded(false);
      setActiveGuide(initialStep);
      return;
    }
    setActiveGuide(null);
    setDockExpanded(true);
    setCardVisible(false);
    const t = window.setTimeout(() => setCardVisible(true), 420);
    return () => window.clearTimeout(t);
  }, [initialStep]);

  const showReward = useCallback((title: string, subtitle: string) => {
    setRewardToast({ title, subtitle });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setRewardToast(null), 2600);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  const completeMission = useCallback((id: StartGuideStep, sub: string) => {
    setActiveGuide((curr) => (curr === id ? null : curr));
    setProgress((prev) => {
      if (prev[id]) return prev;
      setPotBounceKey((k) => k + 1);
      const nextCount = (prev.shopping ? 1 : 0) + (prev.weekly ? 1 : 0) + (prev.cook ? 1 : 0) + 1;
      showReward(
        isPro ? 'Tipp erledigt!' : '+1 Bonus-Import erhalten!',
        isPro ? sub : `${sub} · jetzt ${30 + nextCount} Importe`,
      );
      return { ...prev, [id]: true };
    });
  }, [showReward, isPro]);

  const toggleIngredient = (index: number) => {
    setInShoppingList((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
        completeMission('shopping', 'Einkaufsliste genutzt');
      }
      return next;
    });
  };

  const allSelected = scaledIngredients.length > 0 && inShoppingList.size === scaledIngredients.length;
  const toggleAllIngredients = () => {
    if (allSelected) {
      setInShoppingList(new Set());
      return;
    }
    setInShoppingList(new Set(scaledIngredients.map((_, i) => i)));
    completeMission('shopping', 'Einkaufsliste genutzt');
  };

  const openWeeklySheet = () => {
    if (activeGuide === 'weekly') setActiveGuide(null);
    setIsPlanSheetOpen(true);
  };

  const handlePickDay = (slot: WeekSlot, label: string) => {
    setPlannedSlots((prev) => [...prev, slot]);
    setIsPlanSheetOpen(false);
    completeMission('weekly', `Rezept ${label} eingeplant`);
  };

  const openCooking = (step?: number) => {
    if (activeGuide === 'cook') setActiveGuide(null);
    if (step !== undefined) setCookStep(step);
    setIsCooking(true);
    completeMission('cook', 'Kochmodus gestartet');
  };

  const startGuide = (step: StartGuideStep) => {
    setDockExpanded(false);
    setActiveGuide(step);
  };

  const replayDemo = () => {
    setDismissed(false);
    setCardVisible(false);
    setDockExpanded(true);
    setActiveGuide(null);
    setInShoppingList(new Set());
    setPlannedSlots([]);
    setProgress({ shopping: false, weekly: false, cook: false });
    setPotBounceKey(0);
    setRewardToast(null);
    window.setTimeout(() => setCardVisible(true), 320);
  };

  const guideTargetRef =
    activeGuide === 'weekly'
      ? weeklyBtnRef
      : activeGuide === 'cook'
        ? cookBtnRef
        : firstIngredientRef;

  const doneActions = (progress.shopping ? 1 : 0) + (progress.weekly ? 1 : 0) + (progress.cook ? 1 : 0);

  return (
    <main className="relative z-10 flex min-h-full flex-1 flex-col bg-white pb-24">
      <div className="flex flex-col w-full bg-white group/hero">
        <div className="sticky top-0 z-40 h-0 w-full">
          <div
            className="absolute top-0 left-0 right-0 px-4 pointer-events-none"
            style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.5rem)' }}
          >
            <div className="flex items-center justify-between pointer-events-auto">
              <button
                type="button"
                aria-label="Zurück"
                onClick={() => window.history.back()}
                className="flex size-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xl border border-white/40 shadow-lg shadow-black/5 text-gray-800 transition active:scale-95"
              >
                <span className="material-symbols-outlined !text-[26px]">arrow_back</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Favorit"
                  onClick={() => setIsFavorite((v) => !v)}
                  className="flex size-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xl border border-white/40 shadow-lg shadow-black/5 text-gray-800 transition active:scale-95"
                >
                  <span className={`material-symbols-outlined !text-[26px] ${isFavorite ? 'filled text-red-500' : ''}`}>favorite</span>
                </button>

                <button
                  ref={weeklyBtnRef}
                  type="button"
                  aria-label="Zum Wochenplan hinzufügen"
                  onClick={openWeeklySheet}
                  className="relative flex size-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xl border border-white/40 shadow-lg shadow-black/5 text-gray-800 transition active:scale-95"
                >
                  <span className={`material-symbols-outlined !text-[26px] ${plannedSlots.length > 0 ? 'filled text-[#2f5d46]' : ''}`}>
                    bookmark_add
                  </span>
                </button>

                <button
                  type="button"
                  aria-label="Vorschau neu starten"
                  title="Demo zurücksetzen"
                  onClick={replayDemo}
                  className="flex size-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xl border border-white/40 shadow-lg shadow-black/5 text-gray-800 transition active:scale-95"
                >
                  <RotateCcw size={18} strokeWidth={2.2} aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="relative w-full bg-white overflow-hidden" style={{ maxHeight: '42vh' }}>
          <img
            src={recipe.image || recipe.sourceImageUrl || ''}
            alt={recipe.imageAlt || recipe.title}
            className="block w-full h-auto object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-white" />
          {recipe.sourceUrl && <SourcePill url={recipe.sourceUrl} />}
        </div>
      </div>

      <div className="relative z-20 -mt-3 mx-2 mb-2 flex-1 rounded-3xl bg-white p-6 shadow-neo-light-convex border border-gray-100">
        <div className="mb-2">
          <h1 className="uppercase text-[#111718] tracking-tight text-3xl font-black leading-tight">
            {recipe.title}
          </h1>
          <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <button
                type="button"
                aria-label="Eine Portion weniger"
                disabled={portions <= 1}
                onClick={() => setPortions((p) => Math.max(1, p - 1))}
                className="flex h-5 w-5 items-center justify-center rounded-full ring-1 ring-inset ring-gray-300 active:scale-90 disabled:opacity-30"
              >
                <Minus size={10} strokeWidth={2.5} aria-hidden />
              </button>
              <span>{portions} {portions === 1 ? 'Portion' : 'Portionen'}</span>
              <button
                type="button"
                aria-label="Eine Portion mehr"
                onClick={() => setPortions((p) => Math.min(20, p + 1))}
                className="flex h-5 w-5 items-center justify-center rounded-full ring-1 ring-inset ring-gray-300 active:scale-90"
              >
                <Plus size={10} strokeWidth={2.5} aria-hidden />
              </button>
            </div>

            <button
              ref={cookBtnRef}
              type="button"
              onClick={() => openCooking()}
              className={`flex items-center gap-1 whitespace-nowrap rounded-full border border-solid px-2.5 py-1 transition active:scale-95 ${
                progress.cook
                  ? 'border-[#9ed0b5] bg-[#eef8f2] text-[#21513a] font-semibold'
                  : 'border-gray-300 text-gray-600 hover:text-[#111718]'
              }`}
            >
              <ChefHat size={13} strokeWidth={2.25} aria-hidden />
              Kochmodus
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-4 flex min-h-7 items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#111718]">Zutaten</h2>
            {inShoppingList.size > 0 && (
              <button
                type="button"
                onClick={toggleAllIngredients}
                className="flex items-center gap-1 whitespace-nowrap rounded-full border border-solid border-gray-300 px-2.5 py-1 text-xs text-gray-500 transition animate-in fade-in duration-200 active:scale-95 hover:text-[#111718]"
              >
                {allSelected ? <X size={13} strokeWidth={2.25} aria-hidden /> : <CheckCheck size={13} strokeWidth={2.25} aria-hidden />}
                {allSelected ? 'Alle abwählen' : 'Alle'}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {scaledIngredients.map((ing, index) => {
              const isInList = inShoppingList.has(index);
              const isHighlighted = highlighted === index;
              return (
                <button
                  key={`${ing.name}-${index}`}
                  ref={index === 0 ? firstIngredientRef : undefined}
                  type="button"
                  onClick={() => toggleIngredient(index)}
                  className={`
                    relative cursor-pointer select-none transition-all duration-300 ease-out active:scale-95
                    px-3 py-[5px] rounded-full text-sm font-medium text-black
                    ${INGREDIENT_COLORS[index % INGREDIENT_COLORS.length]}
                    shadow-neomorphism-pill
                    ${isInList ? 'opacity-80' : 'opacity-100'}
                    ${isHighlighted ? 'ring-2 ring-black/50 scale-105 z-10' : ''}
                  `}
                >
                  {ing.amount && <span>{ing.amount} </span>}
                  {ing.name}
                  <span
                    className={`
                      absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary text-white
                      flex items-center justify-center shadow-sm border border-white
                      transition-all duration-300 ease-out
                      ${isInList ? 'scale-100 opacity-100 rotate-0' : 'scale-0 opacity-0 -rotate-45'}
                    `}
                  >
                    <span className="material-symbols-outlined !text-[10px] leading-none">shopping_cart</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <LabInstructions
          instructions={recipe.instructions}
          ingredients={recipe.ingredients}
          highlightedIndex={highlighted}
          onToggleHighlight={(index) => setHighlighted((curr) => (curr === index ? null : index))}
        />
      </div>

      {!dismissed && cardVisible && !activeGuide && !isCooking && !isPlanSheetOpen && (
        <StartGuideCard
          steps={progress}
          isPro={isPro}
          importLimit={isPro ? null : 30 + doneActions}
          expanded={dockExpanded}
          potBounceKey={potBounceKey}
          onExpand={() => setDockExpanded(true)}
          onMinimize={() => setDockExpanded(false)}
          onStartGuide={startGuide}
          onDismiss={() => setDismissed(true)}
        />
      )}

      {activeGuide && (
        <SpotlightGuide
          step={activeGuide}
          targetRef={guideTargetRef}
          isPro={isPro}
          onDismiss={() => {
            setActiveGuide(null);
            setDockExpanded(true);
          }}
        />
      )}

      <LabWeekPlanSheet
        isOpen={isPlanSheetOpen}
        recipeTitle={recipe.title}
        marked={plannedSlots}
        onPick={handlePickDay}
        onClose={() => setIsPlanSheetOpen(false)}
      />

      {isCooking && (
        <LabCookMode
          title={recipe.title}
          instructions={recipe.instructions}
          ingredients={scaledIngredients}
          timers={timers}
          initialStep={cookStep}
          onStepChange={setCookStep}
          onClose={() => setIsCooking(false)}
          onFinish={() => {
            setIsCooking(false);
            setCookStep(0);
            timers.clearDone();
          }}
        />
      )}

      {!isCooking && timers.timers.length > 0 && createPortal(
        <div
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4"
          style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 1rem)' }}
        >
          <LabTimerPills
            className="rounded-full bg-white/90 p-1.5 shadow-lg shadow-black/10 backdrop-blur-xl"
            timers={timers.timers}
            now={timers.now}
            onToggle={timers.toggle}
            onRemove={timers.remove}
            onSelect={(t) => openCooking(t.step)}
          />
        </div>,
        document.body,
      )}

      {rewardToast && <StartRewardToast title={rewardToast.title} subtitle={rewardToast.subtitle} />}
    </main>
  );
};

export default ActivationRecipePreview;
