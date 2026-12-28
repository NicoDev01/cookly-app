import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';
import { logger } from '../../utils/logger';

/** Öffnet die App über ihren Web-Link: Android/iOS reichen ihn an die installierte App weiter, sonst Browser. */
export const openApp = async (url: string) => {
  try {
    if (Capacitor.isNativePlatform()) await AppLauncher.openUrl({ url });
    else window.open(url, '_blank', 'noopener');
  } catch (error) {
    logger.warn('AddRecipe', 'Could not open app', error);
  }
};
