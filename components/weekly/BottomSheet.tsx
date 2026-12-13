import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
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

  const view = onBack ? title : 'root';
  const last = useRef<{ view: string; height: number } | null>(null);
  useLayoutEffect(() => {
    const height = sheetRef.current?.offsetHeight ?? 0;
    if (last.current && last.current.view !== view) animateHeightFrom(sheetRef.current, last.current.height);
    last.current = { view, height };
  });

  return createPortal(
    <div className="kb-pad fixed inset-0 z-[100] flex items-end justify-center font-display" role="dialog" aria-modal="true" aria-label={title}>
      {/* Abdunklung vollflächig, Sheet-Farbe hinter der Tastatur: keine hellen Ecken. */}
      <button ref={scrimRef} type="button" aria-label="Schließen" className={`absolute inset-0 bg-black/40 ${closing ? 'scrim-out' : 'scrim-in'}`} onClick={close} />
      {!closing && <div className="kb-under bg-background-light dark:bg-background-dark" />}
      <div
        ref={sheetRef}
        className={`relative flex max-h-[80%] w-full flex-col rounded-t-3xl bg-background-light shadow-2xl will-change-transform dark:bg-background-dark ${closing ? 'sheet-out' : 'sheet-in'}`}
        style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 1rem)' }}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-gray-300 dark:bg-white/20" />
        <div className="px-6 pb-3 pt-3">
          <div className="flex items-center">
            {onBack && (
              <button type="button" onClick={onBack} aria-label="Zurück" className="-my-2 -ml-3 flex size-11 flex-shrink-0 items-center justify-center text-text-primary-light dark:text-text-primary-dark">
                <ArrowLeft className="size-5" strokeWidth={2.5} aria-hidden="true" />
              </button>
            )}
            <h2 className="line-clamp-2 text-lg font-bold text-text-primary-light dark:text-text-primary-dark">{title}</h2>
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
