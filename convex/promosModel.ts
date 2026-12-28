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

/** Läuft die Aktion noch und hat das Konto sie noch nicht geöffnet oder weggeklickt? */
export function giftAvailable(user: PromoAccount, now: number) {
  return now < XMAS_GIFT.endsAt && !(user.seenPromos ?? []).includes(XMAS_GIFT.id);
}
