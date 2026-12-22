/**
 * Labor: Wie ein Hinweis auf eine neue Store-Version aussehen könnte. Nur Optik, keine Store-Anbindung.
 * Hintergrund ist die echte Favoriten-Ansicht (v0). ?os=ios schaltet Texte und Ablauf auf iOS.
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FavoritesV0 from '../favorites/v0/FavoritesV0';
import BottomSheet from '../../components/weekly/BottomSheet';
import { useNotification } from '../../contexts/NotificationContext';

const CURRENT = '1.5.0';
const NEXT = '1.5.1';
const NEWS = [
  { icon: 'auto_awesome', text: 'Rezepte importieren schneller' },
  { icon: 'calendar_month', text: 'Wochenplan merkt sich deine Portionen' },
  { icon: 'check', text: 'Kleine Fehler behoben' },
];

const useOs = () => (useSearchParams()[0].get('os') === 'ios' ? 'ios' : 'android');

const AppIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <img src="/apple-icon-180x180.png" alt="" width={size} height={size} className="shrink-0 rounded-[22%] shadow-sm" />
);

/** Zeigt den Hintergrund und nach kurzer Pause den Hinweis; nach dem Schließen kann man ihn wieder holen. */
const Stage: React.FC<{ children: (close: () => void) => React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <FavoritesV0 />
      {open ? (
        children(() => setOpen(false))
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed left-1/2 z-[90] -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white"
          style={{ bottom: 'calc(var(--nav-height-with-fab) + var(--safe-area-inset-bottom))' }}
        >
          Labor: Hinweis erneut zeigen
        </button>
      )}
    </>
  );
};

const storeAction = (os: string) => (os === 'ios' ? 'Labor: Öffnet Cookly im App Store' : 'Labor: Öffnet den Update-Dialog von Google Play');

/** v1: dezentes Banner oben, im Stil von InAppCampaign. */
export const UpdateBanner: React.FC = () => {
  const os = useOs();
  const { showToast } = useNotification();
  return (
    <Stage>
      {(close) => (
        <div
          className="fixed inset-x-0 top-0 z-[100] px-3 animate-in slide-in-from-top fade-in"
          style={{ paddingTop: 'calc(var(--safe-area-inset-top, 0px) + 0.5rem)' }}
        >
          <aside className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-white/95 p-3 shadow-lg backdrop-blur dark:bg-background-dark/95">
            <AppIcon size={40} />
            <div className="min-w-0 flex-1">
              <strong className="block text-sm text-text-primary-light dark:text-text-primary-dark">Neue Version verfügbar</strong>
              <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">Cookly {NEXT} · kurz aktualisieren</p>
            </div>
            <button
              type="button"
              onClick={() => {
                showToast(storeAction(os));
                close();
              }}
              className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Update
            </button>
            <button type="button" onClick={close} aria-label="Hinweis schließen" className="-ml-1 p-1 text-text-secondary-light dark:text-text-secondary-dark">
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </aside>
        </div>
      )}
    </Stage>
  );
};

/** v2: Sheet von unten mit Neuigkeiten, wiederverwendet BottomSheet aus dem Wochenplan. */
export const UpdateSheet: React.FC = () => {
  const os = useOs();
  const { showToast } = useNotification();
  return (
    <Stage>
      {(close) => (
        <BottomSheet title={`Cookly ${NEXT} ist da`} subtitle={`Du nutzt gerade ${CURRENT}`} onClose={close}>
          <div className="flex justify-center pb-4 pt-1">
            <AppIcon size={72} />
          </div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {NEWS.map((n) => (
              <li key={n.text} className="flex items-center gap-3 text-sm text-text-primary-light dark:text-text-primary-dark">
                <span className="material-symbols-outlined flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl text-primary">
                  {n.icon}
                </span>
                {n.text}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              showToast(storeAction(os));
              close();
            }}
            className="mt-6 w-full rounded-2xl bg-primary py-3.5 text-base font-bold text-white"
          >
            {os === 'ios' ? 'Im App Store aktualisieren' : 'Jetzt aktualisieren'}
          </button>
          <button type="button" onClick={close} className="mt-1 w-full py-3 text-sm font-semibold text-text-secondary-light dark:text-text-secondary-dark">
            Später
          </button>
        </BottomSheet>
      )}
    </Stage>
  );
};

/**
 * v3: Android-Ablauf „flexibles Update“. Nach Tipp auf Update zeigt Google Play einen eigenen Dialog (nicht gestaltbar),
 * der Download läuft im Hintergrund, danach bitten wir um einen Neustart. Auf iOS gibt es diesen Schritt nicht.
 */
export const UpdateReady: React.FC = () => {
  const os = useOs();
  const { showToast } = useNotification();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (os === 'ios') return;
    const id = setInterval(() => setProgress((p) => (p >= 100 ? 100 : p + 4)), 120);
    return () => clearInterval(id);
  }, [os]);

  if (os === 'ios') {
    return (
      <Stage>
        {() => (
          <div className="fixed inset-x-4 z-[100] rounded-2xl bg-[#1c1c1e] p-4 text-sm text-white shadow-xl" style={{ bottom: 'calc(var(--nav-height-with-fab) + var(--safe-area-inset-bottom))' }}>
            Auf iOS gibt es diesen Schritt nicht: Das Update lädt und installiert der App Store selbst.
          </div>
        )}
      </Stage>
    );
  }

  const done = progress >= 100;
  return (
    <Stage>
      {(close) => (
        <div
          className="fixed inset-x-3 z-[100] animate-in slide-in-from-bottom fade-in"
          style={{ bottom: 'calc(var(--nav-height-with-fab) + var(--safe-area-inset-bottom))' }}
        >
          <div className="overflow-hidden rounded-2xl bg-[#1c1c1e] text-white shadow-xl">
            <div className="flex items-center gap-3 p-3.5">
              <span className="material-symbols-outlined text-2xl text-primary">{done ? 'check_circle' : 'sync'}</span>
              <div className="min-w-0 flex-1">
                <strong className="block text-sm">{done ? 'Update bereit' : 'Update wird geladen …'}</strong>
                <p className="text-xs text-white/60">{done ? `Cookly ${NEXT} ist geladen, Neustart dauert Sekunden` : `Du kannst weiter kochen · ${progress} %`}</p>
              </div>
              {done && (
                <button
                  type="button"
                  onClick={() => {
                    showToast('Labor: App startet neu und installiert das Update');
                    close();
                    setProgress(0);
                  }}
                  className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
                >
                  Neu starten
                </button>
              )}
            </div>
            {!done && (
              <div className="h-1 bg-white/10">
                <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        </div>
      )}
    </Stage>
  );
};
