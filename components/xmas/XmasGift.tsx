import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';

import { api } from '../../convex/_generated/api';
import { XMAS_GIFT, showGift, type PromoAccount } from '../../convex/promosModel';
import { capture } from '../../services/analytics';
import box from './box.webp';
import lid from './lid.webp';
import './xmasGift.css';

/** Erst kurz nach dem Start, damit das Geschenk nicht mit Splash und erstem Laden kollidiert. */
const SHOW_DELAY_MS = 1200;

type Phase = 'hidden' | 'wrapped' | 'opening' | 'opened' | 'failed' | 'closed';
const track = (name: 'campaign_impression' | 'campaign_clicked' | 'campaign_dismissed' | 'campaign_converted') =>
  capture(name, { campaignId: XMAS_GIFT.id, placement: 'app_start' });

/**
 * Weihnachtsgeschenk 2026 (Vorlage: Lab #/lab/studio/gift, Variante b). Einmal pro Konto, nur Free, bis 27.12.
 * Nur wer das Geschenk öffnet, bekommt die Importe; X schließt ohne Geschenk. Der Server prüft beides erneut.
 */
export default function XmasGift({ user }: { user: PromoAccount }) {
  const respond = useMutation(api.promos.respondToGift);
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>('hidden');
  // Zeitpunkt des App-Starts; bleibt die App über das Aktionsende offen, lehnt der Server das Öffnen ab.
  const [startedAt] = useState(() => Date.now());
  // Nicht über einem geteilten Link, der gerade importiert wird; ohne Netz käme die Gutschrift nicht an.
  const eligible = showGift(user, startedAt) && !pathname.includes('share-target') && navigator.onLine;

  useEffect(() => {
    if (phase === 'hidden' && eligible) {
      const timer = setTimeout(() => {
        setPhase('wrapped');
        track('campaign_impression');
      }, SHOW_DELAY_MS);
      return () => clearTimeout(timer);
    }
    // Auf einem anderen Gerät schon geöffnet oder weggeklickt: hier nicht mehr zeigen.
    if (phase === 'wrapped' && !eligible) setPhase('hidden');
  }, [phase, eligible]);

  if (phase === 'hidden' || phase === 'closed') return null;

  const dismiss = () => {
    if (phase === 'wrapped') {
      track('campaign_dismissed');
      void respond({ promoId: XMAS_GIFT.id, action: 'dismiss' }).catch(() => {});
    }
    setPhase('closed');
  };

  const open = () => {
    setPhase('opening');
    track('campaign_clicked');
    respond({ promoId: XMAS_GIFT.id, action: 'claim' })
      .then((result) => {
        setPhase(result.granted ? 'opened' : 'failed');
        if (result.granted) track('campaign_converted');
      })
      .catch(() => setPhase('failed'));
  };

  const unwrapped = phase !== 'wrapped';
  return (
    <dialog
      ref={(dialog) => {
        if (dialog && !dialog.open) dialog.showModal();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (phase !== 'opening') dismiss();
      }}
      aria-label="Weihnachtsgeschenk"
      className="xmas-gift m-auto text-center font-display"
      data-open={unwrapped}
    >
      <img className="gift-pot" src="/onboarding/pot-xmas.webp" alt="" />
      <div className="gift-card">
        <GiftArt />
        <div className="gift-reward" aria-live="polite">
          {phase === 'opened' && (
            <div>
              <h2>Dein Weihnachtsgeschenk: <strong>{XMAS_GIFT.amount} Importe</strong></h2>
              <p>Happy Cooking!</p>
            </div>
          )}
          {phase === 'failed' && (
            <div>
              <h2>Das hat leider nicht geklappt.</h2>
            </div>
          )}
        </div>
        {phase === 'wrapped' && (
          <>
            <button type="button" className="gift-open" onClick={open}>Öffne dein Geschenk</button>
            <button
              type="button"
              aria-label="Geschenk schließen"
              onClick={dismiss}
              className="absolute right-2 top-2 flex size-12 items-center justify-center rounded-full"
            >
              <X size={21} />
            </button>
          </>
        )}
        {(phase === 'opened' || phase === 'failed') && (
          <button type="button" className="gift-action" onClick={() => setPhase('closed')} autoFocus>
            {phase === 'opened' ? 'Danke!' : 'Schließen'}
          </button>
        )}
      </div>
    </dialog>
  );
}

function GiftArt() {
  return (
    <div className="gift-art" aria-hidden="true">
      <svg viewBox="0 0 300 230" className="gift-stars" fill="#ffdd91">
        <defs>
          <path id="xmas-star" d="M0 -12Q1 -2 9 0Q1 2 0 12Q-1 2 -9 0Q-1 -2 0 -12" />
        </defs>
        <g transform="translate(26 36)"><use href="#xmas-star" /></g>
        <g transform="translate(230 32) scale(.7)"><use href="#xmas-star" /></g>
        <g transform="translate(279 164)"><use href="#xmas-star" /></g>
        <g transform="translate(35 190) scale(.6)"><use href="#xmas-star" /></g>
        <circle cx="68" cy="18" r="2" />
        <circle cx="12" cy="119" r="2" />
        <circle cx="284" cy="86" r="2.5" />
        <circle cx="255" cy="203" r="1.5" />
      </svg>
      <div className="gift-parcel">
        <img className="gift-box" src={box} alt="" />
        <img className="gift-lid" src={lid} alt="" />
      </div>
    </div>
  );
}
