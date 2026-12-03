import type { Doc } from "../_generated/dataModel";
import { FREE_LIMITS } from "../constants";
import { bonusFor, effectiveLimit, type LimitFeature } from "../limitsModel";

export function baseLimit(feature: LimitFeature) {
  return feature === "link_imports" ? FREE_LIMITS.LINK_IMPORTS : FREE_LIMITS.PHOTO_SCANS;
}

/** Free-Limit dieses Kontos inklusive Gutschriften. Alle Limit-Prüfungen laufen hierüber. */
export function userLimit(user: Pick<Doc<"users">, "bonusLimits">, feature: LimitFeature) {
  return effectiveLimit(baseLimit(feature), user.bonusLimits, feature);
}

export function userBonus(user: Pick<Doc<"users">, "bonusLimits">, feature: LimitFeature) {
  return bonusFor(user.bonusLimits, feature);
}
