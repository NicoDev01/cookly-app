/**
 * Labor: Import-Overlay der iOS-Share-Extension (Plan: Overlay über TikTok/Instagram, 17.11.2026).
 * Spielt den ganzen Weg ab: Feed → Teilen-Blatt → Cookly-Overlay → Rezept baut sich auf → zurück zum Video.
 *   ?s=tiktok (Standard) | instagram | slow | dup | error | limit
 * Inhalt wie die Import-Ansicht der App (components/import/ImportingRecipe.tsx): pulsierende Platzhalter, Bild,
 * Zutaten-Pillen, Zubereitung. Gespeichert wird ohne Bestätigen; „Bearbeiten“ öffnet das Rezept in Cookly zum Bearbeiten.
 * Variante A: eigene Karte (halbe Höhe), Quell-App bleibt oben sichtbar. Braucht Vollbild-Präsentation der Extension.
 * Variante B: iOS-System-Sheet (fast volle Höhe, App dahinter verkleinert). Rückfall, falls A auf iOS 26 nicht geht.
 * Nur Demo: Die echte Oberfläche wird in SwiftUI gebaut (ios/App/CooklyShare).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, Check, Lock, Pencil, RotateCcw, X } from 'lucide-react';
import { InstagramFeed, TikTokFeed } from '../../components/addRecipe/shareDemo/platforms';
import { IosShareSheet } from '../../components/addRecipe/shareDemo/systemSheets';
import { SYSTEM_FONT } from '../../components/addRecipe/shareDemo/kit';
import { DEMO_RECIPE } from '../../components/addRecipe/shareDemo/demoData';
import { IMPORT_CSS } from '../../components/import/importStyles';
import { FaInstagram, FaTiktok } from 'react-icons/fa';
import Instructions from '../../components/Instructions';
import { IMPORT_STEP_TARGET, importStepTitle, type ImportStepId } from '../../utils/importProgress';

type Outcome = 'success' | 'dup' | 'error' | 'limit';
type Scenario = { platform: 'tiktok' | 'instagram'; loadMs: number; outcome: Outcome };

/** Ladezeiten gemessen am 17.11.2026 (Server, ohne Einblend-Animation): TikTok/Instagram ≈ 4,5–5 s. */
const SCENARIOS: Record<string, Scenario> = {
  tiktok: { platform: 'tiktok', loadMs: 4_500, outcome: 'success' },
  instagram: { platform: 'instagram', loadMs: 5_000, outcome: 'success' },
  slow: { platform: 'tiktok', loadMs: 12_000, outcome: 'success' },
  dup: { platform: 'tiktok', loadMs: 700, outcome: 'dup' },
  error: { platform: 'tiktok', loadMs: 4_500, outcome: 'error' },
  limit: { platform: 'tiktok', loadMs: 450, outcome: 'limit' },
};

const RECIPE = { ...DEMO_RECIPE, sourceUrl: 'https://www.tiktok.com/@kochenmitlea/video/1' };
const GREEN = '#2f5d46';
const INK = '#111718';
const SHEET_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
/** Schneller Aufbau wie beim kurzen Reveal: Pillen 45 ms, Schritte 90 ms versetzt (≈1 s gesamt). */
const PILL_MS = 45;
const STEP_MS = 90;

const INGREDIENT_COLORS = [
  'bg-ingredient-1-bg', 'bg-ingredient-2-bg', 'bg-ingredient-3-bg', 'bg-ingredient-4-bg', 'bg-ingredient-5-bg',
  'bg-ingredient-6-bg', 'bg-ingredient-7-bg', 'bg-ingredient-8-bg', 'bg-ingredient-9-bg', 'bg-ingredient-10-bg',
];
const PILL_WIDTHS = ['w-[72px]', 'w-[132px]', 'w-[96px]', 'w-[84px]', 'w-[124px]', 'w-[108px]', 'w-[150px]', 'w-[90px]'];

const Bone: React.FC<{ className?: string }> = ({ className = '' }) => <span aria-hidden className={`imp-bone ${className}`} />;

/** Zeitplan ab Öffnen des Overlays; entspricht den Phasen, die GET /share/import liefert. */
const timeline = (s: Scenario) => {
  const scrapeEnd = Math.min(s.loadMs * 0.45, 2_200);
  const stepsAt = s.loadMs + RECIPE.ingredients.length * PILL_MS + 100;
  const doneAt = stepsAt + RECIPE.instructions.length * STEP_MS + 150;
  return {
    imageAt: s.outcome === 'dup' ? 0 : scrapeEnd,
    step: (t: number): ImportStepId => (t < 400 ? 'detect' : t < scrapeEnd ? 'scrape' : t < s.loadMs ? 'extract' : 'save'),
    progress: (t: number) => {
      if (t >= doneAt) return 100;
      const [from, to, a, b] = t < 400 ? [0, IMPORT_STEP_TARGET.detect, 0, 400]
        : t < scrapeEnd ? [IMPORT_STEP_TARGET.detect, IMPORT_STEP_TARGET.scrape, 400, scrapeEnd]
          : t < s.loadMs ? [IMPORT_STEP_TARGET.scrape, IMPORT_STEP_TARGET.extract, scrapeEnd, s.loadMs]
            : [IMPORT_STEP_TARGET.extract, 100, s.loadMs, doneAt];
      return from + (to - from) * Math.min(1, (t - a) / (b - a));
    },
    ingredientCount: (t: number) => (t < s.loadMs ? 0 : Math.min(RECIPE.ingredients.length, Math.floor((t - s.loadMs) / PILL_MS) + 1)),
    stepCount: (t: number) => (t < stepsAt ? 0 : Math.min(RECIPE.instructions.length, Math.floor((t - stepsAt) / STEP_MS) + 1)),
    doneAt,
  };
};

/** Kopfzeile: Fortschritt wie die Import-Card der App, danach Haken mit Kategorie. */
const ProgressHeader: React.FC<{ scenario: Scenario; t: number; onClose: () => void }> = ({ scenario, t, onClose }) => {
  const tl = timeline(scenario);
  const done = t >= tl.doneAt;
  return (
    <div className="flex flex-none items-center gap-3 px-5 pb-3">
      <div className="min-w-0 flex-1">
        {done ? (
          <p className="imp-pop flex items-center gap-2 text-[15px] font-bold" style={{ color: GREEN }}>
            <span className="flex size-6 items-center justify-center rounded-full text-white" style={{ background: GREEN }}><Check size={14} strokeWidth={3} /></span>
            {scenario.outcome === 'dup' ? 'Schon in deinem Kochbuch' : `Gespeichert in ${RECIPE.category}`}
          </p>
        ) : (
          <>
            <p key={tl.step(t)} className="imp-swap-text is-in text-[15px] font-bold" style={{ color: INK }}>
              {importStepTitle(tl.step(t), scenario.platform)} …
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
              <div className="imp-fill h-full rounded-full" style={{ width: `${tl.progress(t)}%`, background: GREEN }} />
            </div>
          </>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label="Schließen" className="flex size-8 flex-none items-center justify-center rounded-full bg-gray-100 text-gray-500">
        <X size={17} strokeWidth={2.6} />
      </button>
    </div>
  );
};

/** Gleicher Aufbau wie ImportingRecipe: Bild, Titel, Zutaten-Pillen, Zubereitung; Platzhalter, wo noch nichts da ist. */
const RecipeLive: React.FC<{ scenario: Scenario; t: number }> = ({ scenario, t }) => {
  const tl = timeline(scenario);
  const revealed = t >= scenario.loadMs;
  const ingredientCount = tl.ingredientCount(t);
  const stepCount = tl.stepCount(t);
  const pillBones = revealed ? RECIPE.ingredients.length - ingredientCount : PILL_WIDTHS.length;
  const stepBones = revealed ? RECIPE.instructions.length - stepCount : 3;
  return (
    <div className="pb-4">
      <div className="relative aspect-[2/1] overflow-hidden rounded-2xl">
        {t >= tl.imageAt ? <img src={RECIPE.image} alt="" className="imp-hero-img size-full object-cover" /> : <Bone className="absolute inset-0 rounded-none" />}
      </div>

      <div className="mt-4">
        {revealed ? (
          // Wie RecipeMeta, aber ohne Portionen-Regler und Kochmodus: im Overlay nicht bedienbar.
          <div className="imp-meta mb-2">
            <h1 className="text-[26px] font-black uppercase leading-tight tracking-tight text-[#111718]">{RECIPE.title}</h1>
            <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-500">
              <span>{RECIPE.portions} Portionen</span>
              <span className="flex items-center gap-1">{scenario.platform === 'tiktok' ? <FaTiktok size={11} /> : <FaInstagram size={11} />}{scenario.platform === 'tiktok' ? 'TT' : 'IG'}</span>
              <span>{RECIPE.prepTimeMinutes} Min.</span>
            </div>
          </div>
        ) : (
          <div className="mb-2">
            <Bone className="my-[3px] h-[31px] w-3/5 rounded-[10px]" />
            <div className="mt-2 flex h-[26px] items-center gap-4">
              <Bone className="h-5 w-[112px] rounded-full" />
              <Bone className="h-4 w-8" />
            </div>
          </div>
        )}
      </div>

      <h2 className="mb-3 mt-5 text-lg font-bold text-[#111718]">Zutaten</h2>
      <div className="flex flex-wrap gap-2">
        {RECIPE.ingredients.slice(0, ingredientCount).map((ing, i) => (
          <div key={ing.name} className={`imp-pill-in rounded-full px-3 py-[5px] text-sm font-medium text-black shadow-neomorphism-pill ${INGREDIENT_COLORS[i % INGREDIENT_COLORS.length]}`}>
            {ing.amount && <span>{ing.amount} </span>}
            {ing.name}
          </div>
        ))}
        {Array.from({ length: Math.max(0, pillBones) }, (_, i) => (
          <Bone key={i} className={`h-[30px] rounded-full ${PILL_WIDTHS[(i + ingredientCount) % PILL_WIDTHS.length]}`} />
        ))}
      </div>

      {stepCount > 0 ? (
        <div className="imp-steps [&_h2]:text-lg">
          <Instructions instructions={RECIPE.instructions.slice(0, stepCount)} ingredients={RECIPE.ingredients} />
        </div>
      ) : (
        <h2 className="mb-3 mt-7 text-lg font-bold text-[#111718]">Zubereitung</h2>
      )}
      {stepBones > 0 && (
        <ol className={`m-0 list-none space-y-4 p-0 ${stepCount > 0 ? 'mt-4' : ''}`}>
          {Array.from({ length: stepBones }, (_, i) => (
            <li key={i} className="flex items-start gap-3">
              <Bone className="mt-1 size-5 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2.5 pt-1.5">
                <Bone className="h-3.5 w-full" />
                <Bone className={`h-3.5 ${i % 2 ? 'w-1/2' : 'w-4/5'}`} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

const Problem: React.FC<{ outcome: 'error' | 'limit' }> = ({ outcome }) => (
  <div className="imp-fail flex flex-col items-center pt-6 text-center">
    <span className={`imp-fail-pot flex size-14 items-center justify-center rounded-full ${outcome === 'limit' ? 'bg-amber-50 text-amber-600' : 'bg-gray-100 text-gray-500'}`}>
      {outcome === 'limit' ? <Lock size={26} /> : <AlertCircle size={26} />}
    </span>
    <h2 className="mt-4 text-[20px] font-black" style={{ color: INK }}>
      {outcome === 'limit' ? 'Importlimit erreicht' : 'Hier war kein Rezept drin'}
    </h2>
    <p className="mt-2 max-w-[290px] text-[14.5px] leading-snug text-gray-500">
      {outcome === 'limit'
        ? 'Deine kostenlosen Rezeptimporte sind aufgebraucht. Mit Cookly Pro importierst du unbegrenzt.'
        : 'In diesem Beitrag steht das Rezept weder im Text noch wird es gesprochen. In Cookly kannst du es per Foto oder von Hand speichern.'}
    </p>
  </div>
);

/** Inhalt und Buttons; identisch in Variante A und B, nur die Hülle unterscheidet sich. */
const OverlayBody: React.FC<{ scenario: Scenario; t: number; onClose: () => void }> = ({ scenario, t, onClose }) => {
  const failed = (scenario.outcome === 'error' || scenario.outcome === 'limit') && t >= scenario.loadMs;
  const done = t >= timeline(scenario).doneAt;
  if (failed) {
    return (
      <>
        <div className="flex flex-none justify-end px-5">
          <button type="button" onClick={onClose} aria-label="Schließen" className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-500"><X size={17} strokeWidth={2.6} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5"><Problem outcome={scenario.outcome as 'error' | 'limit'} /></div>
        <div className="flex flex-none flex-col gap-1 px-5 pb-[30px] pt-2">
          <button type="button" onClick={onClose} className="h-[52px] rounded-2xl text-[16px] font-bold text-white" style={{ background: scenario.outcome === 'limit' ? INK : GREEN }}>
            {scenario.outcome === 'limit' ? 'Cookly Pro ansehen' : 'In Cookly speichern'}
          </button>
          <button type="button" onClick={onClose} className="h-11 text-[15px] font-semibold text-gray-500">Schließen</button>
        </div>
      </>
    );
  }
  return (
    <>
      <ProgressHeader scenario={scenario} t={t} onClose={onClose} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 scrollbar-hide">
        <RecipeLive scenario={scenario} t={t} />
      </div>
      <div className="flex flex-none gap-2.5 border-t border-solid border-gray-100 px-5 pb-[30px] pt-3">
        {done ? (
          <>
            <button type="button" onClick={onClose} className="imp-in flex h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gray-100 text-[15.5px] font-semibold text-[#111718]">
              <Pencil size={16} /> Bearbeiten
            </button>
            <button type="button" onClick={onClose} className="imp-in h-[50px] flex-1 rounded-2xl text-[15.5px] font-bold text-white" style={{ background: GREEN }}>
              Fertig
            </button>
          </>
        ) : (
          <p className="flex h-[50px] flex-1 items-center justify-center text-center text-[13px] leading-snug text-gray-500">
            {t > 6_000 ? 'Dauert etwas länger. Schließ ruhig, Cookly speichert trotzdem.' : 'Wird automatisch gespeichert. Schließen geht jederzeit.'}
          </p>
        )}
      </div>
    </>
  );
};

/** Wischen nach unten schließt; kleine Wege federn zurück, nach oben gibt es leichten Widerstand. */
const useDragToClose = (onClose: () => void) => {
  const [dy, setDy] = useState(0);
  const start = useRef<{ y: number; t: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { y: e.clientY, t: performance.now() };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const d = e.clientY - start.current.y;
    setDy(d > 0 ? d : d / 6);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dist = e.clientY - start.current.y;
    const velocity = dist / Math.max(1, performance.now() - start.current.t);
    start.current = null;
    // Immer zurücksetzen: Sonst startet das nächste Overlay mit dem alten Zieh-Weg (außerhalb des Bildschirms).
    setDy(0);
    if (dist > 110 || velocity > 0.6) onClose();
  };
  return { dy, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
};

type Stage = 'feed' | 'share' | 'overlay' | 'closing' | 'back';

const OverlayDemo: React.FC<{ variant: 'card' | 'system' }> = ({ variant }) => {
  const q = new URLSearchParams(useLocation().search);
  const scenario = SCENARIOS[q.get('s') ?? 'tiktok'] ?? SCENARIOS.tiktok;
  const Feed = scenario.platform === 'tiktok' ? TikTokFeed : InstagramFeed;

  const [run, setRun] = useState(0);
  const [stage, setStage] = useState<Stage>('feed');
  const [t, setT] = useState(0);
  const overlayStart = useRef(0);

  useEffect(() => {
    setStage('feed');
    setT(0);
    const timers = [
      setTimeout(() => setStage('share'), 700),
      setTimeout(() => {
        overlayStart.current = performance.now();
        setStage('overlay');
      }, 2_300),
    ];
    return () => timers.forEach(clearTimeout);
  }, [run]);

  useEffect(() => {
    if (stage !== 'overlay') return;
    let raf = 0;
    const tick = () => {
      setT(performance.now() - overlayStart.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  const close = useCallback(() => {
    setStage('closing');
    setTimeout(() => setStage('back'), 320);
  }, []);
  const drag = useDragToClose(close);

  const open = stage === 'overlay';
  const shown = open || stage === 'closing';
  const system = variant === 'system';
  const pushedBack = system && open;

  return (
    <div className="relative mx-auto h-[100dvh] w-full overflow-clip bg-black" style={{ fontFamily: SYSTEM_FONT }}>
      <style>{`${IMPORT_CSS} @keyframes overlayIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}} @keyframes videoPlay{from{transform:scale(1)}to{transform:scale(1.06)}} @keyframes overlayUp{from{transform:translateY(100%)}to{transform:translateY(0)}}`}</style>

      {/* Quell-App: läuft im Hintergrund weiter (leichter Zoom = Video spielt). Im System-Sheet schiebt iOS sie nach hinten. */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          transform: pushedBack ? 'translateY(12px) scale(0.92)' : 'none',
          borderRadius: pushedBack ? 14 : 0,
          transition: `transform 480ms ${SHEET_EASE}, border-radius 480ms`,
        }}
      >
        <div className="absolute inset-0 [animation:videoPlay_9s_ease-in-out_infinite_alternate]">
          <Feed os="ios" />
        </div>
      </div>

      {/* Teilen-Blatt von iOS mit Cookly in der App-Reihe */}
      <div className={`absolute inset-0 z-20 bg-black/30 transition-opacity duration-300 ${stage === 'share' ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <IosShareSheet open={stage === 'share'} platform={scenario.platform} />

      {/* Abdunklung über der Quell-App; Tipp darauf schließt (nur Variante A) */}
      <div
        onClick={system ? undefined : close}
        className={`absolute inset-0 z-30 transition-opacity duration-300 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        style={{ background: system ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.25)' }}
      />

      {shown && (
        <div
          className="absolute inset-x-0 bottom-0 z-40 flex flex-col bg-white text-[#111718] shadow-[0_-12px_40px_rgba(0,0,0,0.25)]"
          style={{
            height: system ? 'calc(100% - 58px)' : '50%',
            borderRadius: system ? '14px 14px 0 0' : '28px 28px 0 0',
            transform: `translateY(${stage === 'closing' ? '105%' : `${open ? drag.dy : 0}px`})`,
            transition: drag.dy && open ? 'none' : `transform ${open ? 480 : 300}ms ${SHEET_EASE}`,
            animation: `overlayUp 480ms ${SHEET_EASE}`,
          }}
        >
          <div {...drag.handlers} className="flex flex-none cursor-grab touch-none justify-center pb-3 pt-2.5">
            <span className="h-[5px] w-10 rounded-full bg-gray-300" />
          </div>
          <OverlayBody scenario={scenario} t={t} onClose={close} />
        </div>
      )}

      {stage === 'back' && (
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="absolute left-1/2 top-[110px] z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-[13px] font-bold text-[#111718] shadow-lg [animation:overlayIn_.4s_ease-out]"
        >
          <RotateCcw size={14} /> Nochmal abspielen
        </button>
      )}
    </div>
  );
};

export const OverlayCard: React.FC = () => <OverlayDemo variant="card" />;
export const OverlaySystem: React.FC = () => <OverlayDemo variant="system" />;
