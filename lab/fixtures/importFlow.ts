import { FREE_LIMITS } from '../../convex/limitsModel';
import lachsImage from '../assets/lachs.webp';
import { DEMO_POST } from '../../components/addRecipe/shareDemo/demoData';
import { labRecipe } from './labRecipe';

/**
 * Testdaten für #/lab/import: ein geteilter Instagram-Link, der zu `labRecipe` wird.
 * Zeiten in Millisekunden ab dem Öffnen der App (nach dem Teilen-Dialog).
 *   #/lab/import/v0             Instagram, typischer Import (p50 ≈ 11 s, Nov. 2026)
 *   #/lab/import/v0?s=slow      Instagram antwortet langsam (Hinweis ab 15 s)
 *   #/lab/import/v0?s=web       Webseite (Jina + Gemini, schneller)
 *   #/lab/import/v0?s=error     Beitrag ohne Rezept (NO_RECIPE_CONTENT nach Gemini-Recovery)
 *   #/lab/import/v0?s=limit     Free-Limit erreicht (LIMIT_REACHED direkt aus startImport)
 *   #/lab/import/v0?at=9.5      angehalten bei 9,5 s (Play setzt fort)
 */
export type ImportScenarioId = 'instagram' | 'slow' | 'web' | 'error' | 'limit';

export type ImportScenario = {
  id: ImportScenarioId;
  provider: 'instagram' | 'website';
  providerLabel: string;
  url: string;
  /** Laden des Beitrags: Apify (Social) bzw. Jina (Webseite). */
  scrapeMs: number;
  /** Strukturieren mit Gemini. */
  extractMs: number;
  /** completeLink: Rezept anlegen, Kategorie zählen. */
  saveMs: number;
  /** Ausgang; bei error/limit bricht der Import nach failAfterMs (ab Import-Start) ab. */
  outcome: 'success' | 'error' | 'limit';
  failAfterMs?: number;
};

export const IMPORT_SCENARIOS: Record<ImportScenarioId, ImportScenario> = {
  instagram: {
    id: 'instagram',
    provider: 'instagram',
    providerLabel: 'Instagram',
    url: 'https://www.instagram.com/reel/C9lachs/',
    scrapeMs: 7_500,
    extractMs: 3_000,
    saveMs: 500,
    outcome: 'success',
  },
  slow: {
    id: 'slow',
    provider: 'instagram',
    providerLabel: 'Instagram',
    url: 'https://www.instagram.com/reel/C9lachs/',
    scrapeMs: 23_000,
    extractMs: 4_000,
    saveMs: 500,
    outcome: 'success',
  },
  web: {
    id: 'web',
    provider: 'website',
    providerLabel: 'Die Webseite',
    url: 'https://www.kochen-mit-lea.de/glasierter-lachs',
    scrapeMs: 2_000,
    extractMs: 3_000,
    saveMs: 500,
    outcome: 'success',
  },
  error: {
    id: 'error',
    provider: 'instagram',
    providerLabel: 'Instagram',
    url: 'https://www.instagram.com/reel/C9lachs/',
    scrapeMs: 7_500,
    extractMs: 3_000,
    saveMs: 500,
    outcome: 'error',
    failAfterMs: 7_500 + 3_000 + 2_500, // Gemini und Recovery-Prompt finden keine Zutaten
  },
  limit: {
    id: 'limit',
    provider: 'instagram',
    providerLabel: 'Instagram',
    url: 'https://www.instagram.com/reel/C9lachs/',
    scrapeMs: 7_500,
    extractMs: 3_000,
    saveMs: 500,
    outcome: 'limit',
    failAfterMs: 300, // startImport prüft das Kontingent sofort
  },
};

export const IMPORT_LIMIT = { current: FREE_LIMITS.RECIPE_IMPORTS, limit: FREE_LIMITS.RECIPE_IMPORTS };

export const scenarioFromSearch = (search: string): ImportScenario => {
  const id = new URLSearchParams(search).get('s');
  return id === 'slow' || id === 'web' || id === 'error' || id === 'limit' ? IMPORT_SCENARIOS[id] : IMPORT_SCENARIOS.instagram;
};

/** Startzeit aus ?at=Sekunden, sonst 0. */
export const startMsFromSearch = (search: string) => Math.max(0, Number(new URLSearchParams(search).get('at')) || 0) * 1000;

/** Der Beitrag, der geteilt wird (nur für den Teilen-Dialog). */
export const sharedPost = {
  author: DEMO_POST.author,
  image: lachsImage,
  caption: DEMO_POST.caption,
};

export const importedRecipe = labRecipe;


/** Dauer des simulierten Teilen-Dialogs vor dem Öffnen der App. */
export const SHARE_INTRO_MS = 2_400;
