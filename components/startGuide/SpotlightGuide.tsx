import React, { useEffect, useId, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X } from 'lucide-react';
import type { StartGuideStep } from '../../convex/promosModel';
import './startGuide.css';

interface SpotlightGuideProps {
  step: StartGuideStep;
  targetRef: React.RefObject<HTMLElement | null>;
  isPro?: boolean;
  onDismiss: () => void;
}

/** Kurz & knapp: zeigt nur die UI-Stelle, erklärt keine Selbstverständlichkeiten. */
const STEP_COPY: Record<StartGuideStep, { title: string; body: string; radius: number; pad: number }> = {
  shopping: {
    title: 'Zutat antippen',
    body: 'Setzt sie direkt auf deine Einkaufsliste.',
    radius: 999,
    pad: 8,
  },
  weekly: {
    title: 'Lesezeichen antippen',
    body: 'Plant das Rezept für deine Woche ein.',
    radius: 999,
    pad: 8,
  },
  cook: {
    title: 'Kochmodus öffnen',
    body: 'Startet Schritt-für-Schritt mit Timern.',
    radius: 999,
    pad: 8,
  },
};

type Rect = { top: number; left: number; width: number; height: number };

const SpotlightGuide: React.FC<SpotlightGuideProps> = ({ step, targetRef, isPro = false, onDismiss }) => {
  const maskId = useId();
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });

  useLayoutEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const measure = () => {
      const target = targetRef.current;
      if (!target) return;
      const box = target.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };

    if (step === 'weekly') {
      const scrollParent = el.closest('[class*="overflow-y-auto"]');
      scrollParent?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    measure();
    const t1 = window.setTimeout(measure, 140);
    const t2 = window.setTimeout(measure, 360);
    const t3 = window.setTimeout(measure, 580);

    const onChange = () => measure();
    window.addEventListener('resize', onChange);
    window.addEventListener('scroll', onChange, true);
    const ro = new ResizeObserver(onChange);
    ro.observe(el);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('resize', onChange);
      window.removeEventListener('scroll', onChange, true);
      ro.disconnect();
    };
  }, [step, targetRef]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  if (!rect || rect.width === 0 || rect.height === 0) return null;

  const copy = STEP_COPY[step];
  const pad = copy.pad;
  const hole = {
    x: Math.max(4, rect.left - pad),
    y: Math.max(4, rect.top - pad),
    w: Math.min(viewport.w - 8, rect.width + pad * 2),
    h: rect.height + pad * 2,
  };
  const holeBottom = hole.y + hole.h;
  const holeRight = hole.x + hole.w;
  const holeCenterX = hole.x + hole.w / 2;

  const estCardH = 104;
  const arrowGap = 42;
  const placeBelow = holeBottom + arrowGap + estCardH + 24 < viewport.h;
  const cardWidth = Math.min(284, viewport.w - 32);
  const cardLeft = Math.min(Math.max(16, holeCenterX - cardWidth / 2), viewport.w - cardWidth - 16);
  const cardTop = placeBelow ? holeBottom + arrowGap : Math.max(58, hole.y - arrowGap - estCardH);

  const arrowStartX = Math.min(
    Math.max(cardLeft + 36, holeCenterX + (holeCenterX > viewport.w * 0.65 ? -24 : 20)),
    cardLeft + cardWidth - 36,
  );
  const arrowEndX = Math.min(Math.max(hole.x + 14, holeCenterX), holeRight - 14);
  const arrowStartY = placeBelow ? cardTop - 4 : cardTop + estCardH + 4;
  const arrowEndY = placeBelow ? holeBottom + 6 : hole.y - 6;
  const ctrlX = (arrowStartX + arrowEndX) / 2 + (holeCenterX > viewport.w * 0.6 ? -16 : 16);
  const ctrlY = (arrowStartY + arrowEndY) / 2;

  const tapX = Math.min(viewport.w - 26, holeRight - Math.min(14, hole.w * 0.25));
  const tapY = holeBottom - Math.min(10, hole.h * 0.28);

  return createPortal(
    <div className="fixed inset-0 z-[85] pointer-events-none font-display" role="dialog" aria-label={copy.title}>
      <svg className="fixed inset-0 h-full w-full pointer-events-none" width={viewport.w} height={viewport.h}>
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            <rect
              x={hole.x}
              y={hole.y}
              width={hole.w}
              height={hole.h}
              rx={Math.min(copy.radius, hole.h / 2)}
              ry={Math.min(copy.radius, hole.h / 2)}
              fill="black"
            />
          </mask>
        </defs>
        <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="rgba(15, 24, 20, 0.58)" mask={`url(#${maskId})`} />
      </svg>

      {/* 4 Klickfänger um das Loch: Tipp daneben schließt den Hinweis, das Ziel bleibt direkt klickbar. */}
      <button type="button" aria-label="Hinweis schließen" onClick={onDismiss} className="fixed left-0 top-0 pointer-events-auto bg-transparent" style={{ width: viewport.w, height: hole.y }} />
      <button type="button" aria-label="Hinweis schließen" onClick={onDismiss} className="fixed left-0 pointer-events-auto bg-transparent" style={{ top: holeBottom, width: viewport.w, height: Math.max(0, viewport.h - holeBottom) }} />
      <button type="button" aria-label="Hinweis schließen" onClick={onDismiss} className="fixed left-0 pointer-events-auto bg-transparent" style={{ top: hole.y, width: hole.x, height: hole.h }} />
      <button type="button" aria-label="Hinweis schließen" onClick={onDismiss} className="fixed pointer-events-auto bg-transparent" style={{ top: hole.y, left: holeRight, width: Math.max(0, viewport.w - holeRight), height: hole.h }} />

      <div
        className="spot-ring fixed pointer-events-none"
        style={{
          top: hole.y,
          left: hole.x,
          width: hole.w,
          height: hole.h,
          borderRadius: Math.min(copy.radius, hole.h / 2),
        }}
      />

      {/* Animierte Tipp-Geste */}
      <div className="fixed pointer-events-none" style={{ left: tapX - 18, top: tapY - 18 }}>
        <div className="relative h-9 w-9">
          <span className="spot-tap-ripple absolute inset-1 rounded-full border-2 border-white bg-[#b0c9bc]/40" />
          <svg
            className="spot-tap-finger absolute left-3 top-3 drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]"
            width="28"
            height="32"
            viewBox="0 0 28 32"
            fill="none"
            aria-hidden
          >
            <path
              d="M11.2 4.2a2.1 2.1 0 0 1 4.2 0v8.2l1.2-.5a2 2 0 0 1 2.6 1l.4.8 1-.3a1.9 1.9 0 0 1 2.4 1.3l.6 2.1c.7 2.4.5 5.1-.5 7.4-.9 2.2-2.7 3.8-5.1 4.3-2.5.6-5.2.3-7.4-.9-1.9-1-3.3-2.7-4.3-4.6l-2.6-4.7a2 2 0 0 1 .9-2.8 2.1 2.1 0 0 1 2.7.8l1.9 3.1V4.2Z"
              fill="#ffffff"
              stroke="#193b2a"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Geschwungener Pfeil */}
      <svg className="spot-arrow fixed inset-0 h-full w-full pointer-events-none" width={viewport.w} height={viewport.h} aria-hidden>
        <path
          d={`M ${arrowStartX} ${arrowStartY} Q ${ctrlX} ${ctrlY} ${arrowEndX} ${arrowEndY}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <polygon
          points={
            placeBelow
              ? `${arrowEndX},${arrowEndY - 3} ${arrowEndX - 6},${arrowEndY + 8} ${arrowEndX + 6},${arrowEndY + 8}`
              : `${arrowEndX},${arrowEndY + 3} ${arrowEndX - 6},${arrowEndY - 8} ${arrowEndX + 6},${arrowEndY - 8}`
          }
          fill="#ffffff"
        />
      </svg>

      {/* Kompakte Erklär-Karte */}
      <div
        className="act-reward-in fixed pointer-events-auto rounded-2xl border border-[#dce8e0] bg-white px-4 py-3 shadow-[0_18px_40px_rgba(0,0,0,0.28)] dark:border-white/15 dark:bg-[#192b24]"
        style={{ left: cardLeft, top: cardTop, width: cardWidth }}
      >
        <div className="flex items-center justify-between gap-2">
          {!isPro ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles size={11} strokeWidth={2.5} aria-hidden />
              +1 Bonus-Import
            </span>
          ) : (
            <span className="rounded-full bg-[#eaf4ee] px-2.5 py-0.5 text-[11px] font-bold text-[#2f5d46] dark:bg-white/10 dark:text-primary">
              Kurztipp
            </span>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Hinweis schließen"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition active:scale-90 hover:text-gray-800 dark:bg-white/10 dark:text-gray-300"
          >
            <X size={14} strokeWidth={2.4} aria-hidden />
          </button>
        </div>
        <h3 className="mt-1.5 text-[15px] font-extrabold leading-snug text-[#111718] dark:text-white">{copy.title}</h3>
        <p className="mt-0.5 text-xs leading-snug text-gray-600 dark:text-gray-300">{copy.body}</p>
      </div>
    </div>,
    document.body,
  );
};

export default SpotlightGuide;
