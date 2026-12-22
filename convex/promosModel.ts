/**
 * Einmalige Aktionen in der App, rein rechnerisch (App und Server nutzen dieselben Regeln).
 * Weihnachtsgeschenk 2026: 3 Importe, nur wer das Geschenk öffnet, einmal pro Konto, bis So 27.12.2026 23:59 Berlin.
 */

export const XMAS_GIFT = {
  id: "xmas-2026",
  amount: 3,
  reason: "Weihnachtsgeschenk 2026",
  /** Mo 28.12.2026 00:00 Berliner Zeit (MEZ = UTC+1). */
  endsAt: Date.UTC(2026, 11, 27, 23, 0, 0),
} as const;

export type PromoAccount = { subscription?: string; seenPromos?: string[] };

/** Läuft die Aktion noch und hat das Konto sie noch nicht geöffnet oder weggeklickt? */
export function giftAvailable(user: PromoAccount, now: number) {
  return now < XMAS_GIFT.endsAt && !(user.seenPromos ?? []).includes(XMAS_GIFT.id);
}

/** Popup nur für Free-Konten: Mit Pro sind Importe ohnehin unbegrenzt. */
export function showGift(user: PromoAccount, now: number) {
  return (user.subscription ?? "free") === "free" && giftAvailable(user, now);
}
