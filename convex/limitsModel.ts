/**
 * Reine Limit-Rechnung ohne Imports (testbar mit node --test).
 * Effektives Free-Limit = Grundlimit + Summe der Gutschriften des Kontos.
 */

export const FREE_LIMITS = { RECIPE_IMPORTS: 30, LINK_IMPORTS: 60, PHOTO_SCANS: 60 } as const;
export type LimitFeature = "link_imports" | "photo_scans";
/** Alte "both"-Buchungen behalten beide Anteile, "shared" zählt nur einmal. */
export type GrantFeature = LimitFeature | "both" | "shared";

function grantFeatures(feature: Exclude<GrantFeature, "shared">): LimitFeature[] {
  return feature === "both" ? ["link_imports", "photo_scans"] : [feature];
}
export type BonusLimits = { shared?: number; linkImports?: number; photoScans?: number };

export const MAX_GRANT_AMOUNT = 1000;

export function bonusKey(feature: LimitFeature): "linkImports" | "photoScans" {
  return feature === "link_imports" ? "linkImports" : "photoScans";
}

export function bonusFor(bonus: BonusLimits | undefined, feature: LimitFeature) {
  return Math.max(0, bonus?.[bonusKey(feature)] ?? 0);
}

export function effectiveLimit(base: number, bonus: BonusLimits | undefined, feature: LimitFeature) {
  return base + bonusFor(bonus, feature);
}

export type Rollout = { _creationTime: number; newAccountLimit: number } | null;
type Account = {
  _creationTime: number;
  usageStats?: { linkImports?: number; photoScans?: number };
  bonusLimits?: BonusLimits;
};

/** Kein Umschreiben der Konten. Alte Bonusbuchungen und beide Verbrauchszähler bleiben erhalten. */
export function quotaFor(user: Account, rollout: Rollout, feature: LimitFeature = "link_imports") {
  const { usageStats: stats, bonusLimits: grants } = user;
  const legacyTotal = FREE_LIMITS.LINK_IMPORTS + FREE_LIMITS.PHOTO_SCANS;
  const base = rollout
    ? (user._creationTime <= rollout._creationTime ? legacyTotal : rollout.newAccountLimit)
    : (feature === "link_imports" ? FREE_LIMITS.LINK_IMPORTS : FREE_LIMITS.PHOTO_SCANS);
  const bonus = rollout
    ? bonusFor(grants, "link_imports") + bonusFor(grants, "photo_scans") + (grants?.shared ?? 0)
    : bonusFor(grants, feature);
  const used = rollout
    ? (stats?.linkImports ?? 0) + (stats?.photoScans ?? 0)
    : stats?.[bonusKey(feature)] ?? 0;
  const limit = base + bonus;
  return { shared: !!rollout, base, bonus, used, limit, remaining: Math.max(0, limit - used) };
}

export function grantTarget(rollout: Rollout, requested?: Exclude<GrantFeature, "shared">): GrantFeature {
  return rollout ? "shared" : requested ?? "both";
}

/** Neue Summe nach einer Buchung; fällt nie unter 0. */
export function applyGrant(bonus: BonusLimits | undefined, feature: GrantFeature, amount: number): BonusLimits {
  const next = { ...bonus };
  if (feature === "shared") return { ...next, shared: Math.max(0, (next.shared ?? 0) + amount) };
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
