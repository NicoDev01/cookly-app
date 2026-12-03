/**
 * Reine Limit-Rechnung ohne Imports (testbar mit node --test).
 * Effektives Free-Limit = Grundlimit + Summe der Gutschriften des Kontos.
 */

export type LimitFeature = "link_imports" | "photo_scans";
/** Eine Gutschrift gilt standardmäßig für beides: Imports (Social Media, Web) und Foto-Scans. */
export type GrantFeature = LimitFeature | "both";

export function grantFeatures(feature: GrantFeature): LimitFeature[] {
  return feature === "both" ? ["link_imports", "photo_scans"] : [feature];
}
export type BonusLimits = { linkImports?: number; photoScans?: number };

export const MAX_GRANT_AMOUNT = 1000;

export function bonusKey(feature: LimitFeature): keyof BonusLimits {
  return feature === "link_imports" ? "linkImports" : "photoScans";
}

export function bonusFor(bonus: BonusLimits | undefined, feature: LimitFeature) {
  return Math.max(0, bonus?.[bonusKey(feature)] ?? 0);
}

export function effectiveLimit(base: number, bonus: BonusLimits | undefined, feature: LimitFeature) {
  return base + bonusFor(bonus, feature);
}

/** Neue Summe nach einer Buchung; fällt nie unter 0. */
export function applyGrant(bonus: BonusLimits | undefined, feature: GrantFeature, amount: number): BonusLimits {
  const next = { ...bonus };
  for (const single of grantFeatures(feature)) {
    const key = bonusKey(single);
    next[key] = Math.max(0, (next[key] ?? 0) + amount);
  }
  return next;
}

/** Prüft eine Gutschrift; gibt einen Fehlertext zurück oder null. */
export function validateGrant(args: { amount: number; reason: string; batchId: string }) {
  if (!Number.isInteger(args.amount) || args.amount < 1 || args.amount > MAX_GRANT_AMOUNT) {
    return `amount muss eine ganze Zahl von 1 bis ${MAX_GRANT_AMOUNT} sein`;
  }
  if (!args.reason.trim()) return "reason fehlt";
  if (!/^[a-z0-9][a-z0-9_-]{2,63}$/.test(args.batchId)) {
    return "batchId: 3–64 Zeichen, nur a–z, 0–9, - und _ (z. B. feedback-2026-12-mia)";
  }
  return null;
}
