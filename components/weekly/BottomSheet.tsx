import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X } from 'lucide-react';
import { animateHeightFrom, useAnimatedClose, useDragToDismiss } from '../addRecipe/motion';

/**
 * Schlichtes Bottom-Sheet im Stil von MealPlanModal (sheet-in). Eigenbau, weil es nur Overlay + Panel ist.
 * Lässt sich nach unten wegwischen und blendet beim Schließen aus wie das Plus-Sheet.
 * Mit `onBack` ist es eine Unteransicht: Zurück-Pfeil im Kopf, Inhalt gleitet herein, die Höhe wächst mit.
 */
const BottomSheet: React.FC<{ title: string; subtitle?: string; onBack?: () => void; onClose: () => void; children: React.ReactNode }> = ({
  title,
  subtitle,
  onBack,
  onClose,
  children,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const [closing, close] = useAnimatedClose(onClose);
  useDragToDismiss(sheetRef, scrimRef, onClose, !closing);

  useLayoutEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const app = document.getElementById('root');
    const wasInert = app?.inert ?? false;
    if (app) app.inert = true;
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      if (app) app.inert = wasInert;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const view = onBack ? title : 'root';
  const last = useRef<{ view: string; height: number } | null>(null);
  useLayoutEffect(() => {
    const height = sheetRef.current?.offsetHeight ?? 0;
    if (last.current && last.current.view !== view) {
      animateHeightFrom(sheetRef.current, last.current.height);
      sheetRef.current?.focus({ preventScroll: true });
    }
    last.current = { view, height };
  });

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = sheetRef.current;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'))
      .filter((element) => element.getClientRects().length > 0);
    if (!focusable.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="kb-pad fixed inset-0 z-[100] flex items-end justify-center font-display">
      {/* Abdunklung vollflächig, Sheet-Farbe hinter der Tastatur: keine hellen Ecken. */}
      <button ref={scrimRef} type="button" aria-label="Schließen" className={`absolute inset-0 bg-black/40 ${closing ? 'scrim-out' : 'scrim-in'}`} onClick={close} />
      {!closing && <div className="kb-under bg-background-light dark:bg-background-dark" />}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`relative flex max-h-[80%] w-full flex-col rounded-t-3xl bg-background-light shadow-2xl will-change-transform dark:bg-background-dark ${closing ? 'sheet-out' : 'sheet-in'}`}
        style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 1rem)' }}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-gray-300 dark:bg-white/20" />
        <div className="px-6 pb-3 pt-3">
          <div className="flex items-center gap-1">
            {onBack && (
              <button type="button" onClick={onBack} aria-label="Zurück" className="-my-2 -ml-3 flex size-11 flex-shrink-0 items-center justify-center text-text-primary-light dark:text-text-primary-dark">
                <ArrowLeft className="size-5" strokeWidth={2.5} aria-hidden="true" />
              </button>
            )}
            <h2 className="min-w-0 flex-1 line-clamp-2 text-lg font-bold text-text-primary-light dark:text-text-primary-dark">{title}</h2>
            <button type="button" onClick={close} aria-label="Schließen" className="-my-2 -mr-3 flex size-11 flex-shrink-0 items-center justify-center text-text-primary-light dark:text-text-primary-dark">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          {subtitle && <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">{subtitle}</p>}
        </div>
        {/* Reicht in den Abstand unter dem Titel, sonst schneidet der Scrollbereich den weichen Schatten der ersten Karte ab. */}
        <div className="-mt-3 overflow-y-auto overflow-x-hidden overscroll-contain px-6 pt-3">
          <div key={view} className={onBack && 'step-in'}>{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default BottomSheet;
