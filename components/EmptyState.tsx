import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { capture } from '../services/analytics';
import { preferredSharePlatform } from '../utils/sharePlatform';
import { openApp } from './addRecipe/openApp';
import { FittedShareDemo } from './addRecipe/shareDemo/FittedShareDemo';
import { PlatformPills } from './addRecipe/shareDemo/PlatformPills';
import type { DemoOs, DemoPlatform } from './addRecipe/shareDemo/kit';
import { C } from './addRecipe/ui';

/** Echte Rezepte zum Ausprobieren: Der Nutzer landet in der App und teilt von dort wie im Film. */
const EXAMPLES: Record<DemoPlatform, string> = {
  instagram: 'https://www.instagram.com/reel/DUIdyKlDOaX/',
  tiktok: 'https://www.tiktok.com/@servedbyjoey/video/7321434448229141792',
  facebook: 'https://www.facebook.com/share/r/1AiDe5uE4M/',
  web: 'https://biancazapatka.com/de/wprm_print/einfache-pilz-pasta-mit-spinat-vegan',
};

/** Unterkante auf Höhe des Plus-Buttons (AppNav), damit die beiden Alternativen links daneben passen. */
const ABOVE_NAV = 'calc(max(10px, var(--safe-area-inset-bottom, 0px) - 10px) + 76px)';
const ALTERNATIVE = 'h-12 flex-auto whitespace-nowrap rounded-full bg-white px-3 text-[14px] font-bold transition-transform active:scale-[0.98]';

interface EmptyStateProps {
  openAddModal: (options?: { initialTab?: 'ai' | 'manual' }) => void;
  /** Quellen aus dem Onboarding, bestimmen die vorausgewählte Plattform. */
  sources?: string[];
  /** Nur fürs Labor, in der App entscheidet das Gerät. */
  os?: DemoOs;
}

/** Leeres Kochbuch: Teilen-Film je Plattform statt einer Anleitung hinter einem Knopf (COOK-39). */
const EmptyState: React.FC<EmptyStateProps> = ({ openAddModal, sources, os = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android' }) => {
  const [picked, setPicked] = useState<DemoPlatform | null>(null);
  const platform = picked ?? preferredSharePlatform(sources);
  const [caption, setCaption] = useState('');

  useEffect(() => capture('empty_state_viewed', { screen: 'categories' }), []);

  const tryExample = () => {
    capture('first_action_started', { entryPoint: 'empty_state', source: platform });
    void openApp(EXAMPLES[platform]);
  };

  return (
    <div
      className="mx-auto flex h-[max(100dvh,560px)] w-full max-w-md flex-col px-6"
      style={{ color: C.ink, paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.75rem)', paddingBottom: ABOVE_NAV }}
    >
      <h1 className="flex-none pb-3 text-center text-[26px] font-extrabold leading-tight tracking-[-0.015em]">Hol dir dein erstes Rezept</h1>
      <PlatformPills value={platform} onChange={setPicked} className="justify-center" />
      <p className="flex-none py-3 text-center text-[17px] font-bold" style={{ color: C.cta }}>{caption || ' '}</p>
      <FittedShareDemo platform={platform} os={os} onCaption={setCaption} />
      <button type="button" onClick={tryExample} className="mt-4 h-[52px] w-full flex-none rounded-full bg-primary text-[16px] font-bold text-white transition-transform active:scale-[0.98]">
        Jetzt ausprobieren
      </button>
      <div className="mt-3 flex flex-none gap-2 pr-[68px]">
        <button type="button" onClick={() => openAddModal({ initialTab: 'ai' })} className={ALTERNATIVE}>Foto scannen</button>
        <button type="button" onClick={() => openAddModal({ initialTab: 'manual' })} className={ALTERNATIVE}>Selbst schreiben</button>
      </div>
    </div>
  );
};

export default EmptyState;
