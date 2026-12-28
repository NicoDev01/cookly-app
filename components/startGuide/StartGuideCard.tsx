import React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronRight, Sparkles, X } from 'lucide-react';
import type { StartGuideStep } from '../../convex/promosModel';
import './startGuide.css';

export type StartGuideSteps = Record<StartGuideStep, boolean>;

interface StartGuideCardProps {
  steps: StartGuideSteps;
  isPro: boolean;
  importLimit: number | null;
  expanded: boolean;
  potBounceKey: number;
  onExpand: () => void;
  onMinimize: () => void;
  onStartGuide: (step: StartGuideStep) => void;
  onDismiss: () => void;
}

const MISSIONS: { id: StartGuideStep; label: string }[] = [
  { id: 'shopping', label: 'Zutaten auf Einkaufsliste' },
  { id: 'weekly', label: 'Für die Woche planen' },
  { id: 'cook', label: 'Kochmodus starten' },
];

/**
 * Schwebende Bottom-Overlay-Card auf der Rezeptseite (COOK-38 + G2).
 * Lässt sich zur kleinen Pille minimieren (⌄) oder mit × dauerhaft schließen.
 */
const StartGuideCard: React.FC<StartGuideCardProps> = ({
  steps,
  isPro,
  importLimit,
  expanded,
  potBounceKey,
  onExpand,
  onMinimize,
  onStartGuide,
  onDismiss,
}) => {
  const completedActions = (steps.shopping ? 1 : 0) + (steps.weekly ? 1 : 0) + (steps.cook ? 1 : 0);
  const totalDone = 1 + completedActions;
  const remaining = 3 - completedActions;
  const allDone = remaining === 0;

  const subtitle = allDone
    ? (isPro ? 'Alle 3 Funktionen ausprobiert' : '+3 Bonus-Imports gutgeschrieben')
    : isPro
      ? '3 kurze UI-Tipps'
      : `Noch +${remaining} Gratis-${remaining === 1 ? 'Import' : 'Imports'}`;

  return createPortal(
    <div
      className="fixed inset-x-0 bottom-0 z-[70] px-3 pointer-events-none font-display"
      style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 0.75rem)' }}
    >
      <div className="mx-auto max-w-md pointer-events-auto">
        {expanded ? (
          <section
            aria-label="Dein Kochbuch-Start"
            className={`act-dock-enter relative rounded-2xl border p-3.5 shadow-[0_16px_38px_rgba(17,40,28,0.2)] transition-colors duration-300 ${
              allDone
                ? 'border-[#9ed0b5] bg-gradient-to-br from-[#eef8f2] to-[#e1f3e8] dark:border-[#3e6b54] dark:from-[#182c23] dark:to-[#1d352a]'
                : 'border-[#d3e5db] bg-gradient-to-br from-[#f8fcfa] to-[#edf6f1] dark:border-[#2e483c] dark:from-[#16241f] dark:to-[#1b2e27]'
            }`}
          >
            {/* Minimieren & dauerhaft Schließen */}
            <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
              {!allDone && (
                <button
                  type="button"
                  onClick={onMinimize}
                  aria-label="Start-Tipps minimieren"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#5c7468] transition active:scale-90 hover:bg-white hover:text-[#193b2a] dark:bg-white/10 dark:text-gray-300"
                >
                  <ChevronDown size={15} strokeWidth={2.4} aria-hidden />
                </button>
              )}
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Start-Tipps dauerhaft schließen"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#5c7468] transition active:scale-90 hover:bg-white hover:text-[#193b2a] dark:bg-white/10 dark:text-gray-300"
              >
                <X size={14} strokeWidth={2.4} aria-hidden />
              </button>
            </div>

            {/* Kopf mit Cookly-Topf */}
            <div className="flex items-center gap-3 pr-14">
              <img
                key={potBounceKey}
                src={allDone ? '/onboarding/pot-nice.webp' : '/onboarding/pot-pro.webp'}
                alt=""
                className={`h-11 w-11 shrink-0 object-contain ${potBounceKey > 0 ? 'act-pot-hop' : ''}`}
              />
              <div className="min-w-0">
                <h2 className="text-[14px] font-extrabold leading-tight text-[#173828] dark:text-white">
                  {allDone ? 'Alles entdeckt!' : 'Dein Kochbuch-Start'}
                </h2>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#476657] dark:text-[#a8c5b6]">
                  {subtitle}
                </p>
              </div>
            </div>

            {/* Fortschrittsbalken (startet bei 1/4 → Endowed Progress) */}
            <div className="mt-2.5 flex items-center gap-2.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#d7e8de] dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#2f5d46] dark:bg-primary transition-[width] duration-500 ease-out"
                  style={{ width: `${(totalDone / 4) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-bold tabular-nums text-[#2f5d46] dark:text-primary">{totalDone} / 4</span>
            </div>

            {allDone ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#c6e2d2] bg-white/85 px-3 py-2.5 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1f5138] dark:text-white">
                  <Sparkles size={15} className="shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                  <span>
                    {!isPro && importLimit !== null
                      ? `Import-Limit jetzt ${importLimit}`
                      : 'Viel Spaß beim Kochen!'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="shrink-0 rounded-full bg-[#2f5d46] px-3 py-1 text-[11px] font-bold text-white transition active:scale-95"
                >
                  Fertig
                </button>
              </div>
            ) : (
              <ul className="mt-2.5 space-y-1.5">
                <li className="flex items-center justify-between gap-2 rounded-xl border border-[#d6e7dd] bg-[#eef7f2]/90 px-2.5 py-2 text-xs dark:border-white/10 dark:bg-white/5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#2f5d46] text-white">
                      <Check size={11} strokeWidth={3} aria-hidden />
                    </span>
                    <span className="truncate font-semibold text-[#547565] line-through dark:text-gray-400">
                      Erstes Rezept gespeichert
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#d6efe0] px-2 py-0.5 text-[10px] font-bold text-[#1d5438] dark:bg-emerald-950/70 dark:text-emerald-300">
                    Fertig
                  </span>
                </li>

                {MISSIONS.map((mission) => {
                  const done = steps[mission.id];
                  return (
                    <li key={mission.id}>
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => onStartGuide(mission.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition active:scale-[0.985] ${
                          done
                            ? 'cursor-default border-[#d6e7dd] bg-[#eef7f2]/90 dark:border-white/10 dark:bg-white/5'
                            : 'border-[#dfebe4] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-[#b0c9bc] dark:border-white/10 dark:bg-[#1f342d]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-colors ${
                              done
                                ? 'bg-[#2f5d46] text-white'
                                : 'border-[1.5px] border-[#9bb9a8] bg-white text-transparent dark:bg-transparent'
                            }`}
                          >
                            <Check size={11} strokeWidth={3} aria-hidden />
                          </span>
                          <span
                            className={`truncate font-semibold ${
                              done ? 'text-[#547565] line-through dark:text-gray-400' : 'text-[#111718] dark:text-white'
                            }`}
                          >
                            {mission.label}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isPro ? (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                done
                                  ? 'bg-[#d6efe0] text-[#1d5438] dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : 'bg-[#eaf4ee] text-[#2f5d46] dark:bg-white/10 dark:text-primary'
                              }`}
                            >
                              {done ? 'Fertig ✓' : 'Zeigen'}
                            </span>
                          ) : (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                done
                                  ? 'bg-[#d6efe0] text-[#1d5438] dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                              }`}
                            >
                              {done ? '+1 erhalten ✓' : '+1 Import'}
                            </span>
                          )}
                          {!done && <ChevronRight size={14} className="text-[#789687]" aria-hidden />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onExpand}
              className="act-dock-enter inline-flex items-center gap-2 rounded-full border border-[#c6ded1] bg-white/95 px-3.5 py-2 text-xs font-bold text-[#193b2a] shadow-[0_10px_28px_rgba(17,40,28,0.18)] backdrop-blur-md transition active:scale-95 dark:border-white/15 dark:bg-[#192c25]/95 dark:text-white"
            >
              <img src="/onboarding/pot-pro.webp" alt="" className="h-6 w-6 object-contain" />
              <span>Kochbuch-Start ({totalDone}/4)</span>
              {!isPro && remaining > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                  +{remaining} frei
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default StartGuideCard;
