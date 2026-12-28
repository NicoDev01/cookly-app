/**
 * Weihnachtsgeschenk 2026: 3 Importe, einmal pro Konto, bis So 27.12.2026 23:59 Berlin.
 * Nur noch Server: Der Endpunkt bleibt, solange App-Versionen mit dem Popup (1.6.0) im Umlauf sind (COOK-50).
 */

export const XMAS_GIFT = {
  id: "xmas-2026",
  amount: 3,
  reason: "Weihnachtsgeschenk 2026",
  /** Mo 28.12.2026 00:00 Berliner Zeit (MEZ = UTC+1). */
  endsAt: Date.UTC(2026, 11, 27, 23, 0, 0),
} as const;

export type PromoAccount = { subscription?: string; seenPromos?: string[] };

/** Bewertungsabfrage (COOK-29): einmal pro Konto, erst wenn Cookly wirklich genutzt wird. */
export const REVIEW_PROMPT = { id: "review-prompt", minRecipes: 20, minAccountAgeMs: 7 * 24 * 60 * 60 * 1000 } as const;

export type StartGuideStep = "shopping" | "weekly" | "cook";

/**
 * Kochbuch-Start auf der Rezeptseite (COOK-38 + G2):
 * Zeigt neuen Konten (1–2 Rezepte ohne Einkaufsliste/Wochenplan) die drei Kernfunktionen
 * per Spotlight und schenkt je Schritt +1 Bonus-Import (einmalig pro Konto).
 */
export const START_GUIDE = {
  dismissedId: "start-guide:dismissed",
  maxInitialRecipes: 2,
  steps: {
    shopping: { id: "start-guide:shopping", amount: 1, reason: "Kochbuch-Start: Einkaufsliste" },
    weekly: { id: "start-guide:weekly", amount: 1, reason: "Kochbuch-Start: Wochenplan" },
    cook: { id: "start-guide:cook", amount: 1, reason: "Kochbuch-Start: Kochmodus" },
  },
} as const satisfies {
  dismissedId: string;
  maxInitialRecipes: number;
  steps: Record<StartGuideStep, { id: string; amount: number; reason: string }>;
};

const START_STEP_IDS = new Set<string>(Object.values(START_GUIDE.steps).map((step) => step.id));

export type StartGuideState = {
  visible: boolean;
  steps: Record<StartGuideStep, boolean>;
};

/** Läuft die Aktion noch und hat das Konto sie noch nicht geöffnet oder weggeklickt? */
export function giftAvailable(user: PromoAccount, now: number) {
  return now < XMAS_GIFT.endsAt && !(user.seenPromos ?? []).includes(XMAS_GIFT.id);
}

/**
 * Entscheidet ohne Datenbankzugriff, ob die Start-Card sichtbar ist und welche Schritte
 * bereits erledigt sind. Bestehende Konten (> 2 Rezepte oder Einkaufsliste + Wochenplan
 * schon genutzt, ohne je einen Start-Schritt begonnen zu haben) werden nie gestört.
 */
export function evaluateStartGuide(input: {
  seenPromos?: string[];
  recipeCount: number;
  hasShoppingItem: boolean;
  hasWeeklyMeal: boolean;
}): StartGuideState {
  const seen = input.seenPromos ?? [];
  const steps: Record<StartGuideStep, boolean> = {
    shopping: seen.includes(START_GUIDE.steps.shopping.id) || input.hasShoppingItem,
    weekly: seen.includes(START_GUIDE.steps.weekly.id) || input.hasWeeklyMeal,
    cook: seen.includes(START_GUIDE.steps.cook.id),
  };

  if (seen.includes(START_GUIDE.dismissedId)) {
    return { visible: false, steps };
  }

  const startedGuide = seen.some((id) => START_STEP_IDS.has(id));
  if (startedGuide) {
    return { visible: true, steps };
  }

  const eligibleNewUser =
    input.recipeCount >= 1
    && input.recipeCount <= START_GUIDE.maxInitialRecipes
    && !(input.hasShoppingItem && input.hasWeeklyMeal);

  return { visible: eligibleNewUser, steps };
}
