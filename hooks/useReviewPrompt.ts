import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { InAppReview } from '@capacitor-community/in-app-review';
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';
import { logger } from '../utils/logger';

/** Alles, was gerade über der Seite liegt: Sheets, Dialoge, Kochmodus, Bild-Zoom. Die Tab-Hülle (.kb-shell) zählt nicht. */
const OVERLAY = '[role="dialog"], [role="alertdialog"], dialog[open], .fixed.inset-0:not(.kb-shell)';
const ACTIVITY = ['pointerdown', 'touchmove', 'keydown', 'scroll'] as const;

/** Pro App-Start höchstens eine Anfrage an den Server. */
let asked = false;
/** Wurde in diesem App-Start ein Rezept angesehen? Dann ist die Rückkehr zur Übersicht eine natürliche Pause. */
let sawRecipe = false;

export const setSawRecipe = (value: boolean) => { sawRecipe = value; };
export const hasSeenRecipe = () => sawRecipe;

/**
 * Fragt nach einer Bewertung, sobald `active` gilt und `delayMs` lang Ruhe ist: keine Berührung, kein Scrollen,
 * kein offenes Fenster. Ob das Konto dran ist, entscheidet der Server; ob das Fenster von Apple bzw. Google
 * wirklich erscheint, der Store (in TestFlight nie).
 */
export function useReviewPrompt(active: boolean, delayMs: number) {
  const claim = useMutation(api.promos.claimReviewPrompt);

  useEffect(() => {
    if (!active || asked || !Capacitor.isNativePlatform()) return;
    let timer = 0;

    const ask = async () => {
      if (asked || !navigator.onLine) return;
      const busy = document.visibilityState !== 'visible'
        || document.activeElement?.matches('input, textarea')
        || document.querySelector(OVERLAY);
      if (busy) return arm();
      asked = true;
      try {
        if (await claim()) await InAppReview.requestReview();
      } catch (error) {
        asked = false;
        logger.warn('ReviewPrompt', 'request failed', error);
      }
    };
    function arm() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void ask(), delayMs);
    }

    arm();
    for (const type of ACTIVITY) window.addEventListener(type, arm, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const type of ACTIVITY) window.removeEventListener(type, arm, { capture: true });
    };
  }, [active, delayMs, claim]);
}
