import { useState } from 'react';
import { X } from 'lucide-react';
import FavoritesV0 from '../favorites/v0/FavoritesV0';
import GiftBox, { ChristmasPot } from './GiftBox';
import './gift.css';
import XmasGift from '../../components/xmas/XmasGift';

function showGift(dialog: HTMLDialogElement | null) {
  dialog?.showModal();
  dialog?.focus();
}

function GiftPreview({ placement }: { placement: 'inside' | 'edge' }) {
  const [state, setState] = useState<'wrapped' | 'opened' | 'dismissed'>('wrapped');
  const opened = state === 'opened';
  const dismiss = () => setState('dismissed');

  function openGift() {
    // Später hier claim() aufrufen und erst nach Bestätigung die 3 Importe anzeigen.
    setState('opened');
  }

  return (
    <>
      <FavoritesV0 />
      {state === 'dismissed' ? (
        <button
          type="button"
          className="fixed left-1/2 z-[90] min-h-11 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-5 text-sm font-semibold text-white"
          style={{ bottom: 'calc(24px + var(--safe-area-inset-bottom, 0px))' }}
          onClick={() => setState('wrapped')}
        >
          Labor: Geschenk erneut zeigen
        </button>
      ) : (
        <dialog
          ref={showGift}
          onCancel={dismiss}
          aria-label="Weihnachtsgeschenk"
          className="lab-gift m-auto text-center font-display"
          data-placement={placement}
          data-open={opened}
        >
          {placement === 'edge' && <ChristmasPot />}
          <div className="gift-card">
            <GiftBox surprise={placement === 'inside'} />
            <div className="gift-reward" aria-live="polite">
              {opened && (
                <div>
                  <h2>Dein Weihnachtsgeschenk: <strong>3 Importe</strong></h2>
                  <p>Happy Cooking!</p>
                </div>
              )}
            </div>
            {opened ? (
              <button type="button" className="gift-action" onClick={dismiss} autoFocus>Danke!</button>
            ) : (
              <>
                <button type="button" className="gift-open" onClick={openGift}>Öffne dein Geschenk</button>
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
          </div>
        </dialog>
      )}
    </>
  );
}

export const GiftSurprise = () => <GiftPreview placement="inside" />;
export const GiftGreeting = () => <GiftPreview placement="edge" />;

/** Die echte App-Komponente. Ohne Login im Lab lehnt der Server das Öffnen ab (Zustand „hat nicht geklappt“). */
export const GiftApp = () => (
  <>
    <FavoritesV0 />
    <XmasGift user={{ subscription: 'free', seenPromos: [] }} />
  </>
);
