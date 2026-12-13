import React from 'react';
import { Copy, Mail, MessageCircle, StickyNote, type LucideIcon } from 'lucide-react';
import { ONB_IMG } from '../../../components/onboarding/onboardingData';
import { sharedPost, type ImportScenario } from '../../fixtures/importFlow';

/**
 * Für beide Varianten gleich: Beitrag in einer anderen App, iOS-Teilen-Blatt, Tipp auf Cookly.
 * Auf iOS öffnet die Share-Extension (ios/App/CooklyShare) danach cookly://share-target?url=…
 */
const OTHER_APPS = [
  { label: 'Nachrichten', color: 'bg-green-500', icon: MessageCircle },
  { label: 'Mail', color: 'bg-sky-500', icon: Mail },
  { label: 'Notizen', color: 'bg-amber-400', icon: StickyNote },
];

const ShareSheetIntro: React.FC<{ t: number; scenario: ImportScenario }> = ({ t, scenario }) => {
  const sheetIn = t > 500;
  const tapped = t > 1700;
  const host = new URL(scenario.url).hostname.replace(/^www\./, '');

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black text-white">
      <div className="flex items-center gap-2 px-4 pt-12 pb-3">
        <div className="size-8 rounded-full bg-gradient-to-tr from-amber-400 to-pink-500" />
        <span className="text-sm font-semibold">{sharedPost.author}</span>
      </div>
      <img src={sharedPost.image} alt="" className="block aspect-[4/5] w-full object-cover" />
      <p className="px-4 pt-3 text-sm leading-snug text-white/90">
        <span className="font-semibold">{sharedPost.author}</span> {sharedPost.caption}
      </p>

      <div className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${sheetIn ? 'opacity-100' : 'opacity-0'}`} />
      <div
        className={`absolute inset-x-0 bottom-0 rounded-t-[14px] bg-[#f2f2f7] px-4 pb-10 pt-4 text-black transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.3,1)] ${sheetIn ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-white p-2.5">
          <img src={sharedPost.image} alt="" className="size-11 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Beitrag von {sharedPost.author}</p>
            <p className="truncate text-xs text-gray-500">{host}</p>
          </div>
        </div>
        <div className="flex justify-between px-1">
          {OTHER_APPS.slice(0, 1).map((app) => <AppIcon key={app.label} {...app} />)}
          <div className="flex w-16 flex-col items-center gap-1.5">
            <div className={`relative size-[60px] overflow-hidden rounded-[14px] shadow-sm transition-transform duration-150 ${tapped ? 'scale-90' : 'scale-100'}`}>
              <img src={ONB_IMG.icon} alt="" className="size-full object-cover" />
              {tapped && <div className="absolute inset-0 bg-black/20" />}
            </div>
            <span className="text-[11px]">Cookly</span>
          </div>
          {OTHER_APPS.slice(1).map((app) => <AppIcon key={app.label} {...app} />)}
        </div>
        <div className="mt-5 space-y-px overflow-hidden rounded-xl bg-white text-sm">
          <div className="flex items-center justify-between px-4 py-3">Link kopieren<Copy size={18} className="text-gray-500" /></div>
        </div>
      </div>
    </div>
  );
};

const AppIcon: React.FC<{ label: string; color: string; icon: LucideIcon }> = ({ label, color, icon: Icon }) => (
  <div className="flex w-16 flex-col items-center gap-1.5">
    <div className={`flex size-[60px] items-center justify-center rounded-[14px] text-white ${color}`}>
      <Icon size={30} fill="currentColor" strokeWidth={1.5} />
    </div>
    <span className="text-[11px]">{label}</span>
  </div>
);

export default ShareSheetIntro;
