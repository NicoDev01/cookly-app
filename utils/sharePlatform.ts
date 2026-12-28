import type { DemoPlatform } from '../components/addRecipe/shareDemo/kit';

const PLATFORMS: readonly string[] = ['instagram', 'tiktok', 'facebook', 'web'] satisfies DemoPlatform[];

/** Erste im Onboarding gewählte Quelle, für die es einen Teilen-Film gibt; sonst Instagram. */
export const preferredSharePlatform = (sources?: string[]): DemoPlatform =>
  (sources?.find((s) => PLATFORMS.includes(s)) as DemoPlatform | undefined) ?? 'instagram';
