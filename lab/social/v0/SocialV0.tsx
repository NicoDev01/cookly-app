/**
 * Labor: ein Teilen-Weg der Anleitung als ganzer Bildschirm statt verkleinert im Sheet (für Standbilder und Filme).
 * ?p=instagram|tiktok|facebook|web  &layer=feed|app|system  &os=ios|android
 * Echte Komponenten aus components/addRecipe/shareDemo, keine eigene Gestaltung.
 */
import React from 'react';
import { useLocation } from 'react-router-dom';
import { SCREEN, type DemoOs, type DemoPlatform } from '../../../components/addRecipe/shareDemo/kit';
import { ChromeMenu, FacebookFeed, FacebookSheet, InstagramFeed, InstagramSheet, TikTokFeed, TikTokSheet, WebFeed } from '../../../components/addRecipe/shareDemo/platforms';
import { SystemShareSheet } from '../../../components/addRecipe/shareDemo/systemSheets';

const SocialV0: React.FC = () => {
  const q = new URLSearchParams(useLocation().search);
  const platform = (q.get('p') ?? 'instagram') as DemoPlatform;
  const layer = q.get('layer') ?? 'feed';
  const os: DemoOs = q.get('os') === 'android' ? 'android' : 'ios';
  const Feed = { instagram: InstagramFeed, tiktok: TikTokFeed, facebook: FacebookFeed, web: WebFeed }[platform];
  const AppSheet = { instagram: InstagramSheet, tiktok: TikTokSheet, facebook: FacebookSheet, web: ChromeMenu }[platform];
  const dimmed = layer === 'app' || layer === 'system';
  return (
    <div className="relative mx-auto overflow-hidden bg-black" style={{ width: '100%', maxWidth: SCREEN.w + 10, height: '100dvh' }}>
      <Feed os={os} />
      <div className={`absolute inset-0 z-10 bg-black/40 ${dimmed && platform !== 'web' ? 'opacity-100' : 'opacity-0'}`} />
      <AppSheet os={os} open={layer === 'app'} />
      <div className={`absolute inset-0 z-20 bg-black/30 ${layer === 'system' ? 'opacity-100' : 'opacity-0'}`} />
      <SystemShareSheet os={os} open={layer === 'system'} platform={platform} />
    </div>
  );
};

export default SocialV0;
