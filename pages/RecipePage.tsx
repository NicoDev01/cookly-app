import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState, Suspense } from 'react';
import { usePreventPullDown } from '../hooks/usePreventPullDown';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useBackNavigation } from '../hooks/useBackNavigation';
import { useMutation } from "convex/react";
import { useCachedQuery } from '../contexts/QueryCacheContext';
import { usePersistedQuery } from '../hooks/usePersistedQuery';
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import useEmblaCarousel from 'embla-carousel-react';
import RecipeHero from '../components/RecipeHero';
import RecipeMeta from '../components/RecipeMeta';
import Ingredients from '../components/Ingredients';
import Instructions from '../components/Instructions';
import CookMode from '../components/CookMode';
import CookTimerPills from '../components/CookTimerPills';
import { timerLeft, useCookTimers } from '../hooks/useCookTimers';
import { setSawRecipe, useReviewPrompt } from '../hooks/useReviewPrompt';
import { scaleAmount } from '../utils/scaleAmount';
import { sizedImageUrl } from '../utils/imageUrl';
import { trackSlideWindow } from '../utils/slideWindow';
import { Recipe } from '../types';
import { ModalLoader } from '../components/PageLoader';
import { capture } from '../services/analytics';

const AddRecipeModal = React.lazy(() => import('../components/AddRecipeModal'));

type RecipeNavState = {
  nav?: {
    ids: Id<"recipes">[];
    index?: number;
  };
  heroPreview?: {
    id: Id<"recipes">;
    image?: string;
    imageBlurhash?: string;
    imageWidth?: number;
    imageHeight?: number;
    imageAspectRatio?: number;
    imageAlt?: string;
    title?: string;
    isFavorite?: boolean;
  };
  flash?: {
    message?: string;
    tone?: 'success' | 'info' | 'error';
  };
  from?: 'favorites' | 'weekly';
  /** Vom Import: Seite ohne Einblenden zeigen (TabsLayout) und an derselben Scrollposition öffnen. */
  seamless?: boolean;
  scrollTop?: number;
};

const RecipeSlideContent = React.memo(({ 
  recipeId, 
  heroPreview,
  onEdit, 
  onDelete, 
  onSidebarToggle,
  onStartCooking,
}: { 
  recipeId: Id<"recipes">;
  heroPreview?: RecipeNavState["heroPreview"];
  onStartCooking: () => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (id: Id<"recipes">) => void;
  onSidebarToggle: () => void;
}) => {
  const [highlightedIngredientIndex, setHighlightedIngredientIndex] = useState<number | null>(null);
  const { data: recipe } = useCachedQuery<Recipe | null>(
    api.recipes.get,
    { id: recipeId },
    `recipe-${recipeId}`,
  );

  // Portionen gelten nur für diese Ansicht; null = Rezept-Portionen.
  const basePortions = Number(recipe?.portions) || 0;
  const [selectedPortions, setSelectedPortions] = useState<number | null>(null);
  const portions = selectedPortions ?? basePortions;
  const factor = basePortions > 0 ? portions / basePortions : 1;
  const ingredients = recipe?.ingredients;
  const scaledIngredients = useMemo(
    () => (ingredients ?? []).map((ing) => ({ ...ing, amount: scaleAmount(ing.amount, factor) })),
    [ingredients, factor],
  );

  // Kochmodus: Schritt-Stand und Timer überleben das Schließen.
  const [isCooking, setIsCooking] = useState(false);
  const [cookStep, setCookStep] = useState(0);
  const timers = useCookTimers(recipeId);
  const [justCooked, setJustCooked] = useState(false);
  useReviewPrompt(justCooked, 1500);
  const openCooking = useCallback((step?: number) => {
    onStartCooking();
    setJustCooked(false);
    if (step !== undefined) setCookStep(step);
    setIsCooking(true);
  }, [onStartCooking]);
  const closeCooking = useCallback(() => setIsCooking(false), []);

  if (!recipe) {
    const hasHeroPreview = !!heroPreview?.image;
    return (
      <main className="relative z-10 flex min-h-full flex-1 flex-col bg-white">
        <div className="relative w-full bg-white overflow-hidden" style={{ maxHeight: "70vh" }}>
          {hasHeroPreview ? (
            <img
              alt={heroPreview?.imageAlt || heroPreview?.title || "Rezeptbild"}
              src={sizedImageUrl(heroPreview!.image!, window.innerWidth, window.devicePixelRatio || 1)}
              referrerPolicy="no-referrer"
              loading="eager"
              fetchPriority="high"
              className="block w-full h-auto"
            />
          ) : (
            <div className="w-full h-56 bg-gray-200 animate-pulse" />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-white" />
        </div>

        <div className="relative z-20 -mt-3 mx-2 mb-2 flex-1 p-6 rounded-3xl bg-white shadow-neo-light-convex border border-gray-100 md:mx-auto md:max-w-2xl lg:max-w-3xl">
          <div className="space-y-3 animate-pulse">
            <div className="h-7 w-2/3 rounded-lg bg-gray-200" />
            <div className="h-4 w-1/3 rounded bg-gray-200" />
            <div className="h-4 w-5/6 rounded bg-gray-100" />
            <div className="h-4 w-4/6 rounded bg-gray-100" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-10 flex min-h-full flex-1 flex-col bg-white">
      <RecipeHero
        recipe={recipe}
        onSidebarToggle={onSidebarToggle}
        onEdit={() => onEdit(recipe)}
        onDelete={() => onDelete(recipe._id)}
      />
      <div className="relative z-20 -mt-3 mx-2 mb-2 flex-1 p-6 rounded-3xl bg-white shadow-neo-light-convex border border-gray-100 md:mx-auto md:max-w-2xl lg:max-w-3xl">
        <RecipeMeta
          recipe={recipe}
          selectedPortions={portions}
          onPortionsChange={setSelectedPortions}
          onStartCooking={() => openCooking()}
        />
        {/* Umgerechnete Mengen; so landet auch im Einkaufszettel die gewählte Menge. */}
        <Ingredients
          ingredients={scaledIngredients}
          highlightedIndex={highlightedIngredientIndex}
          recipeId={recipe._id}
          recipeTitle={recipe.title}
        />
        <Instructions
          instructions={recipe.instructions}
          ingredients={recipe.ingredients}
          onHighlight={setHighlightedIngredientIndex}
        />
      </div>
      {isCooking && (
        <CookMode
          title={recipe.title}
          instructions={recipe.instructions}
          ingredients={scaledIngredients}
          timers={timers}
          initialStep={cookStep}
          onStepChange={setCookStep}
          onClose={closeCooking}
          onFinish={() => {
            setIsCooking(false);
            setCookStep(0);
            timers.clearDone();
            // Läuft noch ein Timer, wird noch gekocht: dann nicht fragen.
            if (timers.timers.some((t) => timerLeft(t, Date.now()) > 0)) return;
            setJustCooked(true);
            setSawRecipe(true);
          }}
        />
      )}
      {/* Laufende Timer bleiben sichtbar, wenn der Kochmodus zu ist. Portal, weil das Karussell
          transformiert und "fixed" sonst am Slide statt am Bildschirm hängt. */}
      {!isCooking && timers.timers.length > 0 && createPortal(
        <div
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
        >
          <CookTimerPills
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
    </main>
  );
});

const RecipeSlide = ({ 
  id, 
  isVisible, 
  heroPreview,
  onEdit, 
  onDelete, 
  onSidebarToggle,
  onStartCooking,
}: { 
  id: Id<"recipes">;
  isVisible: boolean;
  heroPreview?: RecipeNavState["heroPreview"];
  onStartCooking: () => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (id: Id<"recipes">) => void;
  onSidebarToggle: () => void;
}) => {
  if (!isVisible) {
    return <div className="h-full w-full" />; 
  }
  return (
    <RecipeSlideContent 
      recipeId={id} 
      heroPreview={heroPreview}
      onEdit={onEdit} 
      onDelete={onDelete} 
      onSidebarToggle={onSidebarToggle} 
      onStartCooking={onStartCooking}
    />
  );
};

const RecipeSlideWrapper = ({ 
  children, 
  isActive,
  initialScrollTop = 0,
}: { 
  children: React.ReactNode; 
  isActive: boolean;
  /** Nur beim ersten Aktivwerden, z. B. Scrollposition der Import-Ansicht. */
  initialScrollTop?: number;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const initialScrollRef = useRef(initialScrollTop);

  useEffect(() => {
    if (isActive && ref.current) {
      const top = initialScrollRef.current;
      initialScrollRef.current = 0;
      // Reset immediately
      ref.current.scrollTop = top;
      
      // And ensure it stays there after any layout shifts
      requestAnimationFrame(() => {
        if (ref.current) ref.current.scrollTop = top;
      });
    }
  }, [isActive]);

  usePreventPullDown(ref);

  return (
    <div 
      ref={ref} 
      className="flex-none w-full h-full min-w-0 relative overflow-y-auto overflow-x-hidden scrollbar-hide overscroll-y-none"
    >
      {children}
    </div>
  );
};

type CarouselSlideProps = React.ComponentProps<typeof RecipeSlide> & {
  isActive: boolean;
  initialScrollTop?: number;
};

/** Memo: Bei einem Wisch ändern sich nur die Folien am Rand, nicht die ganze Rezeptliste. */
const CarouselSlide = React.memo(({ isActive, initialScrollTop, ...slide }: CarouselSlideProps) => (
  <RecipeSlideWrapper isActive={isActive} initialScrollTop={initialScrollTop}>
    <RecipeSlide {...slide} />
  </RecipeSlideWrapper>
));

const RecipePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const routeRecipeId = id as Id<"recipes"> | undefined;
  const navigate = useNavigate();
  const location = useLocation();
  const handleBack = useBackNavigation();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [flashMessage, setFlashMessage] = useState<string | null>(null);
  const [flashTone, setFlashTone] = useState<'success' | 'info' | 'error'>('info');

  // Reset window scroll position when entering the page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Determine context (e.g. coming from Favorites or Weekly)
  const isFavoritesMode = (location.state as RecipeNavState)?.from === 'favorites';
  const isWeeklyMode = (location.state as RecipeNavState)?.from === 'weekly';

  useEffect(() => {
    const state = location.state as RecipeNavState | null;
    const msg = state?.flash?.message;
    const tone = state?.flash?.tone;
    if (!msg || typeof msg !== 'string') return;

    setFlashMessage(msg);
    if (tone === 'success' || tone === 'info' || tone === 'error') {
      setFlashTone(tone);
    } else {
      setFlashTone('info');
    }
    const t = window.setTimeout(() => setFlashMessage(null), 2800);

    // Clear state so refresh/back doesn't re-show.
    navigate(location.pathname, { replace: true, state: { nav: state?.nav, from: state?.from } satisfies RecipeNavState });
    return () => window.clearTimeout(t);
  }, [location.pathname, location.state, navigate]);

  // Wischen durch die Liste, aus der man kam: Listen, Favoriten und Wochenplan geben die IDs mit.
  // Nur ohne mitgegebene IDs (z. B. Direktlink) eine ID-Liste abonnieren, und dann nur die passende:
  // Jede dieser Abfragen liest serverseitig alle Rezepte bzw. Wochenplan-Einträge.
  const navRecipeIds = (location.state as RecipeNavState | null)?.nav?.ids;
  // Auch vom Gerät (Lese-Cache), damit ein Rezept offline nicht beim Ladekreis hängen bleibt.
  const allRecipeIds = usePersistedQuery(api.recipes.listIds, !navRecipeIds && !isFavoritesMode && !isWeeklyMode ? {} : 'skip', 'ids-all');
  const favoriteRecipeIds = usePersistedQuery(api.recipes.getFavoritesIds, !navRecipeIds && isFavoritesMode ? {} : 'skip', 'ids-favorites');
  const weeklyRecipeIds = usePersistedQuery(api.recipes.getWeeklyListIds, !navRecipeIds && isWeeklyMode ? {} : 'skip', 'ids-weekly');
  const heroPreview = (location.state as RecipeNavState | null)?.heroPreview;

  // Determine the list of IDs to show
  const sourceRecipeIds = navRecipeIds
    ?? (isFavoritesMode ? favoriteRecipeIds : undefined)
    ?? (isWeeklyMode ? weeklyRecipeIds : undefined)
    ?? allRecipeIds;
  const recipeIds = useMemo<Id<"recipes">[] | undefined>(() => {
    return sourceRecipeIds?.map((recipeId) => recipeId as Id<"recipes">);
  }, [sourceRecipeIds]);

  // Find the index of the currently requested recipe
  const initialIndex = useMemo(() => {
    if (!routeRecipeId || !recipeIds || recipeIds.length === 0) return 0;
    const idx = recipeIds.findIndex((rId) => rId === routeRecipeId);
    return idx >= 0 ? idx : 0;
  }, [routeRecipeId, recipeIds]);

  // Initialize Embla Carousel
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    startIndex: initialIndex,
    align: 'center',
    containScroll: 'trimSnaps',
  });

  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  // Erneut geöffnetes Rezept: Kandidat für die Bewertungsabfrage.
  const [reopenedId, setReopenedId] = useState<Id<"recipes"> | null>(null);
  // Direkt nach einem Import wird nicht gefragt, auch nicht beim Zurückgehen zur Übersicht.
  const [fromImport] = useState(() => !!(location.state as RecipeNavState | null)?.seamless
    || new URLSearchParams(location.search).get('edit') === '1');
  const cancelReviewPrompt = useCallback(() => {
    setReopenedId(null);
    setSawRecipe(false);
  }, []);
  const activeRecipeIdRef = useRef(routeRecipeId);
  // Um diese Folie herum sind die Nachbarn aufgebaut; folgt dem Wischen erst, wenn das Karussell steht.
  const [windowIndex, setWindowIndex] = useState(initialIndex);

  useEffect(() => {
    if (!emblaApi) return;
    return trackSlideWindow(emblaApi, (index) => startTransition(() => setWindowIndex(index)));
  }, [emblaApi]);

  useEffect(() => {
    activeRecipeIdRef.current = routeRecipeId;
  }, [routeRecipeId]);

  useEffect(() => {
    const recipeId = recipeIds?.[currentIndex];
    if (!recipeId) return;
    const key = `cookly.recipeOpened.${recipeId}`;
    const lastOpened = Number(localStorage.getItem(key) || 0);
    const now = Date.now();
    const reopened = !!lastOpened && now - lastOpened >= 86_400_000;
    if (reopened) setReopenedId(recipeId);
    if (!fromImport) setSawRecipe(true);
    capture(reopened ? 'recipe_reopened' : 'recipe_opened', {
      recipeId,
      recipeAgeDays: lastOpened ? Math.floor((now - lastOpened) / 86_400_000) : 0,
    });
    localStorage.setItem(key, String(now));
  }, [recipeIds, currentIndex, fromImport]);

  // Nicht sofort unterbrechen: nur wer kurz beim Rezept bleibt und weder kocht noch bearbeitet, wird gefragt.
  useReviewPrompt(!!reopenedId && reopenedId === recipeIds?.[currentIndex] && !isAddModalOpen, 5000);

  // Ensure we jump to the correct slide when data loads
  useEffect(() => {
    const activeRecipeId = activeRecipeIdRef.current;
    if (emblaApi && recipeIds && activeRecipeId) {
      const idx = recipeIds.findIndex((rId) => rId === activeRecipeId);
      if (idx >= 0 && emblaApi.selectedScrollSnap() !== idx) {
        emblaApi.scrollTo(idx, true);
        setCurrentIndex(idx);
        setWindowIndex(idx);
      }
    }
  }, [emblaApi, recipeIds, routeRecipeId]);

  // Sync URL when user swipes (Silent Update)
  useEffect(() => {
    if (!emblaApi || !recipeIds || recipeIds.length === 0) return;

    const onSelect = () => {
      const index = emblaApi.selectedScrollSnap();
      setCurrentIndex(index);
      const recipeId = recipeIds[index];
      
      // Only update URL if we are on a different recipe than the URL says.
      // Keep Embla mounted: HashRouter navigation would replace the animated page.
      if (recipeId && recipeId !== activeRecipeIdRef.current) {
        activeRecipeIdRef.current = recipeId;
        window.history.replaceState(
          window.history.state,
          '',
          `#/recipe/${recipeId}`,
        );
      }
    };

    emblaApi.on('select', onSelect);
    // Initialize currentIndex
    onSelect();
    
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, recipeIds]);

  const deleteRecipe = useMutation(api.recipes.deleteRecipe);

  const handleDelete = useCallback(async (recipeId: Id<"recipes">) => {
    await deleteRecipe({ id: recipeId });
    handleBack();
  }, [deleteRecipe, handleBack]);

  const handleEdit = useCallback((recipe: Recipe) => {
    setEditingRecipe(recipe);
    setIsAddModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsAddModalOpen(false);
    setEditingRecipe(null);
  }, []);

  // „Bearbeiten“ im Teilen-Overlay (cookly://recipe/<id>?edit=1): Bearbeiten-Dialog direkt öffnen.
  const editRequested = new URLSearchParams(location.search).get('edit') === '1';
  const { data: recipeToEdit } = useCachedQuery<Recipe | null>(
    api.recipes.get,
    editRequested && routeRecipeId ? { id: routeRecipeId } : 'skip',
    `recipe-${routeRecipeId}`,
  );
  useEffect(() => {
    if (!editRequested || !recipeToEdit) return;
    handleEdit(recipeToEdit);
    navigate(location.pathname, { replace: true, state: location.state });
  }, [editRequested, recipeToEdit, handleEdit, navigate, location.pathname, location.state]);

  const handleSidebarToggle = useCallback(() => handleBack(), [handleBack]);

  if (!recipeIds) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col bg-background-light dark:bg-background-dark">
        <div className="flex-1 flex items-center justify-center pb-24">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (recipeIds.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background-light dark:bg-background-dark flex-col">
        <p className="text-text-secondary-light dark:text-text-secondary-dark mb-4">Keine Rezepte gefunden.</p>
        <button onClick={() => navigate('/')} className="text-primary font-bold">Zurück zur Übersicht</button>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] w-full flex-col group/design-root overflow-hidden bg-white font-display">

      {flashMessage && (
        <div className="fixed top-4 left-4 right-4 z-50">
          <div
            className={
              flashTone === 'success'
                ? 'mx-auto max-w-2xl rounded-xl bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-100 px-4 py-3 text-sm'
                : flashTone === 'error'
                  ? 'mx-auto max-w-2xl rounded-xl bg-red-100 text-red-900 dark:bg-red-900/30 dark:text-red-100 px-4 py-3 text-sm'
                  : 'mx-auto max-w-2xl rounded-xl bg-card-light dark:bg-card-dark shadow-neo-light-convex dark:shadow-neo-dark-convex px-4 py-3 text-sm text-text-primary-light dark:text-text-primary-dark'
            }
          >
            {flashMessage}
          </div>
        </div>
      )}

      <div className="flex flex-col flex-1 min-h-0">
        <div
          ref={emblaRef}
          className="overflow-hidden h-full cursor-grab active:cursor-grabbing"
        >
          <div className="flex h-full touch-pan-y touch-pinch-zoom">
            {recipeIds.map((rId, index) => (
              <CarouselSlide
                key={rId}
                isActive={index === currentIndex}
                initialScrollTop={rId === routeRecipeId ? (location.state as RecipeNavState | null)?.scrollTop : undefined}
                id={rId}
                isVisible={index === currentIndex || Math.abs(windowIndex - index) <= 1}
                heroPreview={heroPreview?.id === rId ? heroPreview : undefined}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onSidebarToggle={handleSidebarToggle}
                onStartCooking={cancelReviewPrompt}
              />
            ))}
          </div>
        </div>
      </div>

      {isAddModalOpen && (
        <Suspense fallback={<ModalLoader label="Rezeptformular lädt..." />}>
          <AddRecipeModal
            isOpen={isAddModalOpen}
            onClose={handleCloseModal}
            initialData={editingRecipe}
          />
        </Suspense>
      )}
    </div>
  );
};

export default RecipePage;
