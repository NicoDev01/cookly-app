import type { Recipe } from '../../../types';
import type { ImportScenario } from '../../fixtures/importFlow';
import type { ImportStepId } from '../../../utils/importProgress';

/**
 * Zeitplan für das Lab, Zeiten ab App-Start in ms. Spielt nach, was pages/ShareTargetPage.tsx
 * aus importOperations liest: reserved → running → phase "extracting" (+ Vorschaubild) → succeeded,
 * danach das gestaffelte Einblenden wie in der App.
 */
const DETECT_MS = 400; // startImport-Mutation inkl. Rundweg
// Wie pages/ShareTargetPage.tsx
const INGREDIENTS_AT_MS = 280;
const INGREDIENT_STAGGER_MS = 70;
const STEP_STAGGER_MS = 140;
const DONE_HOLD_MS = 1_400;
const CARD_EXIT_MS = 450;
export const SLOW_NOTICE_AFTER_MS = 15_000;

export function buildTimeline(s: ImportScenario, recipe: Recipe) {
  const scrapeEnd = DETECT_MS + s.scrapeMs;
  const succeededAt = scrapeEnd + s.extractMs + s.saveMs;
  const stepsAt = succeededAt + INGREDIENTS_AT_MS + recipe.ingredients.length * INGREDIENT_STAGGER_MS + 120;
  const doneAt = stepsAt + (recipe.instructions.length - 1) * STEP_STAGGER_MS + 300;
  const failAt = s.outcome === 'success' ? null : DETECT_MS + (s.failAfterMs ?? 0);
  const never = Number.POSITIVE_INFINITY;

  const stepAt = (t: number): ImportStepId =>
    t < DETECT_MS ? 'detect' : t < scrapeEnd ? 'scrape' : t < succeededAt || failAt !== null ? 'extract' : 'save';

  return {
    failAt,
    stepAt,
    imageAt: failAt !== null && failAt < scrapeEnd ? never : scrapeEnd,
    succeededAt: failAt !== null ? never : succeededAt,
    doneAt: failAt !== null ? never : doneAt,
    leaveAt: failAt !== null ? never : doneAt + DONE_HOLD_MS,
    navigateAt: failAt !== null ? never : doneAt + DONE_HOLD_MS + CARD_EXIT_MS,
    revealMs: doneAt - succeededAt,
    ingredientCount: (t: number) => count(t, succeededAt + INGREDIENTS_AT_MS, INGREDIENT_STAGGER_MS, recipe.ingredients.length),
    stepCount: (t: number) => count(t, stepsAt, STEP_STAGGER_MS, recipe.instructions.length),
  };
}

const count = (t: number, at: number, stagger: number, max: number) =>
  t < at ? 0 : Math.min(max, Math.floor((t - at) / stagger) + 1);
