/**
 * Labor: Pflicht-Update („Update benötigt“) als Karte, Onboarding-Topf ragt über den Rand.
 * Nur Optik, keine Store-Anbindung. Kein Schließen: Bei einem Pflicht-Update geht es nur über den Store weiter.
 * ?os=ios schaltet den Button-Text.
 */
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import FavoritesV0 from '../favorites/v0/FavoritesV0';
import { useNotification } from '../../contexts/NotificationContext';
import { RequiredUpdateCard } from '../../components/RequiredUpdateCard';

const CURRENT = '1.5.0';
const NEXT = '1.5.1';
const TITLE = 'Update benötigt';
const BODY = 'Wir haben Cookly verbessert. Damit deine Rezepte reibungslos laufen, brauchst du die neue Version.';

const FLOAT_CSS = `
@keyframes lab-pot-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
@keyframes lab-card-in { from { opacity: 0; transform: translateY(16px) scale(.97) } to { opacity: 1; transform: none } }
.lab-pot-float { animation: lab-pot-float 3.2s ease-in-out infinite }
.lab-card-in { animation: lab-card-in .45s cubic-bezier(.2,.8,.2,1) both }
`;

const useUpdateAction = () => {
  const ios = useSearchParams()[0].get('os') === 'ios';
  const { showToast } = useNotification();
  return {
    label: ios ? 'Im App Store aktualisieren' : 'Jetzt aktualisieren',
    run: () => showToast(ios ? 'Labor: Öffnet Cookly im App Store' : 'Labor: Startet das Update über Google Play'),
  };
};

const PillButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { label, run } = useUpdateAction();
  return (
    <button
      type="button"
      onClick={run}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-bold text-white shadow-[0_10px_24px_-10px_hsl(var(--primary))] transition active:scale-95 ${className}`}
    >
      <span className="material-symbols-outlined text-xl">sync</span>
      {label}
    </button>
  );
};

const VersionChip: React.FC = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-text-primary-light dark:text-text-primary-dark">
    {CURRENT}
    <span className="material-symbols-outlined text-sm">arrow_forward</span>
    {NEXT}
  </span>
);

/** App im Hintergrund, abgedunkelt, darüber die Karte. */
const Overlay: React.FC<{ align?: 'center' | 'bottom'; children: React.ReactNode }> = ({ align = 'center', children }) => (
  <>
    <style>{FLOAT_CSS}</style>
    <FavoritesV0 />
    <div
      className={`fixed inset-0 z-[100] flex justify-center bg-black/40 font-display backdrop-blur-[3px] animate-in fade-in ${
        align === 'center' ? 'items-center px-6' : 'items-end'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={TITLE}
    >
      {children}
    </div>
  </>
);

/** Weiche, salbeifarbene Kuppe oben in der Karte (statt der Wolken im Vorbild). */
const SoftHeader: React.FC<{ className?: string }> = ({ className = 'h-36' }) => (
  <div aria-hidden className={`absolute inset-x-0 top-0 overflow-hidden rounded-t-[inherit] ${className}`}>
    <div className="absolute inset-0 bg-gradient-to-b from-primary/35 via-primary/10 to-transparent" />
    <div className="absolute -left-8 top-16 h-24 w-40 rounded-full bg-white/70 blur-xl dark:bg-white/5" />
    <div className="absolute -right-6 top-20 h-20 w-36 rounded-full bg-white/70 blur-xl dark:bg-white/5" />
  </div>
);

/** v1: Topf winkt, mittig über der Karte. Am nächsten am Vorbild. */
export const RequiredHello: React.FC = () => (
  <Overlay>
    <div className="lab-card-in relative w-full max-w-[340px] rounded-[32px] bg-white px-6 pb-7 pt-28 text-center shadow-2xl dark:bg-background-dark">
      <SoftHeader />
      <img
        src="/onboarding/pot-hello.webp"
        alt=""
        className="lab-pot-float absolute -top-24 inset-x-0 mx-auto w-52 drop-shadow-[0_12px_18px_rgba(40,60,45,0.18)]"
      />
      <div className="relative">
        <h2 className="text-2xl font-black text-text-primary-light dark:text-text-primary-dark">{TITLE}</h2>
        <p className="mx-auto mt-2 max-w-[17rem] text-[15px] leading-relaxed text-text-secondary-light dark:text-text-secondary-dark">{BODY}</p>
        <PillButton className="mt-6" />
      </div>
    </div>
  </Overlay>
);

/** v2: Koch-Topf mit Stern, dazu Versions-Chip und kurze Liste. Etwas mehr Inhalt. */
export const RequiredPro: React.FC = () => (
  <Overlay>
    <div className="lab-card-in relative w-full max-w-[340px] rounded-[32px] bg-white px-6 pb-6 pt-32 text-center shadow-2xl dark:bg-background-dark">
      <SoftHeader className="h-40" />
      <img
        src="/onboarding/pot-pro.webp"
        alt=""
        className="lab-pot-float absolute -top-24 inset-x-0 mx-auto w-48 drop-shadow-[0_12px_18px_rgba(40,60,45,0.18)]"
      />
      <div className="relative">
        <VersionChip />
        <h2 className="mt-3 text-2xl font-black text-text-primary-light dark:text-text-primary-dark">{TITLE}</h2>
        <p className="mx-auto mt-2 max-w-[17rem] text-[15px] leading-relaxed text-text-secondary-light dark:text-text-secondary-dark">
          Frisch aus der Küche: Neue Funktionen und kleine Fehler behoben.
        </p>
        <PillButton className="mt-6 w-full" />
        <p className="mt-3 text-xs text-text-secondary-light dark:text-text-secondary-dark">Dauert weniger als eine Minute. Deine Rezepte bleiben erhalten.</p>
      </div>
    </div>
  </Overlay>
);

/** v3: Topf mit Rezeptkiste schaut oben rechts über die Ecke, Text linksbündig. */
export const RequiredSetup: React.FC = () => (
  <Overlay>
    <div className="lab-card-in relative w-full max-w-[340px] rounded-[32px] bg-white px-6 pb-6 pt-24 shadow-2xl dark:bg-background-dark">
      <SoftHeader className="h-32" />
      <img
        src="/onboarding/pot-setup.webp"
        alt=""
        className="lab-pot-float absolute -right-5 -top-20 w-48 drop-shadow-[0_12px_18px_rgba(40,60,45,0.18)]"
      />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Version {NEXT}</p>
        <h2 className="mt-1 text-2xl font-black text-text-primary-light dark:text-text-primary-dark">{TITLE}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-text-secondary-light dark:text-text-secondary-dark">{BODY}</p>
        <PillButton className="mt-6 w-full" />
      </div>
    </div>
  </Overlay>
);

/** v4: Die echte Karte aus der App (components/RequiredUpdateCard.tsx), Stand 12.11.2026 gewählt. */
export const RequiredBell: React.FC = () => {
  const ios = useSearchParams()[0].get('os') === 'ios';
  const { run } = useUpdateAction();
  return (
    <>
      <FavoritesV0 />
      <RequiredUpdateCard platform={ios ? 'ios' : 'android'} onUpdate={run} />
    </>
  );
};
