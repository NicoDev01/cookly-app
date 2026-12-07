/** Reine Logik für den stündlichen Kontroll-Check der Import-Schnellwege (convex/importCanary.ts). */

export const CANARY_PLATFORMS = ["instagram", "tiktok"] as const;
export type CanaryPlatform = (typeof CANARY_PLATFORMS)[number];

const SAMPLES_PER_PLATFORM = 3;
const MIN_SAMPLES = 2;

/** Die jüngsten öffentlich importierten Beiträge je Plattform (aus dem Import-Cache, ohne Nutzerbezug). */
export function pickCanarySamples(entries: Array<{ key: string; provider: string }>): Record<CanaryPlatform, string[]> {
  const samples: Record<CanaryPlatform, string[]> = { instagram: [], tiktok: [] };
  for (const { key, provider } of entries) {
    if (!(CANARY_PLATFORMS as readonly string[]).includes(provider)) continue;
    const list = samples[provider as CanaryPlatform];
    const id = key.slice(provider.length + 1);
    if (key.startsWith(`${provider}:`) && id && list.length < SAMPLES_PER_PLATFORM && !list.includes(id)) list.push(id);
  }
  return samples;
}

type CacheEntry = { key: string; provider: string; expiresAt: number };

/**
 * Liest den Cache in kleinen Schüben (neueste zuerst), bis jede Plattform volle Proben hat, höchstens 5 × 30 Einträge.
 * Jeder Eintrag trägt ein ganzes Rezept; feste 100 Einträge waren meist zu viel und nach einem Schwung von einer
 * Plattform (z. B. 50 TikToks am Stück) trotzdem zu wenig für die andere.
 */
export async function collectCanarySamples(
  fetchBatch: (before: number | undefined, size: number) => Promise<CacheEntry[]>,
): Promise<Record<CanaryPlatform, string[]>> {
  const BATCH_SIZE = 30;
  const MAX_BATCHES = 5;
  const entries: CacheEntry[] = [];
  let samples = pickCanarySamples(entries);
  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const next = await fetchBatch(entries.at(-1)?.expiresAt, BATCH_SIZE);
    entries.push(...next);
    samples = pickCanarySamples(entries);
    const full = CANARY_PLATFORMS.every((platform) => samples[platform].length >= SAMPLES_PER_PLATFORM);
    if (full || next.length < BATCH_SIZE) break;
  }
  return samples;
}

/**
 * Ausgefallen gilt eine Plattform erst, wenn ALLE geprüften Beiträge scheitern (ein einzelner gelöschter Beitrag
 * ist kein Ausfall) und mindestens zwei geprüft wurden.
 */
export function failingPlatforms(results: Record<CanaryPlatform, boolean[]>): CanaryPlatform[] {
  return CANARY_PLATFORMS.filter((platform) => {
    const checks = results[platform];
    return checks.length >= MIN_SAMPLES && checks.every((ok) => !ok);
  });
}
