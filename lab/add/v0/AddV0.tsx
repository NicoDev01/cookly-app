import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, ChevronRight, ClipboardPaste, Globe, Images, Link2, PenLine, X, type LucideIcon } from 'lucide-react';
import { SiFacebook, SiInstagram, SiTiktok } from 'react-icons/si';
import { ShareDemo } from '../../../components/addRecipe/shareDemo/ShareDemo';
import { SCREEN, type DemoOs, type DemoPlatform } from '../../../components/addRecipe/shareDemo/kit';
import { useNotification } from '../../../contexts/NotificationContext';
import { detectImportTarget, type ImportProvider } from '../../../utils/importTarget';
import ManualV0 from './ManualV0';
import dishImage from '../../assets/shakshuka.webp';

/**
 * v0 = Original seit 13.11.2026 (vorher v1-Neuentwurf; App: components/addRecipe/AddRecipeSheet.tsx), angelehnt an ReciMe/Choosy (docs/competitors), in Cookly-Farben
 * aus dem Onboarding. Statt zentriertem Modal mit Tabs ein Bottom-Sheet, das nach Quelle fragt:
 * Apps (Teilen-Anleitung), Link einfügen (führt in den echten Import-Ablauf), Foto scannen, Selbst schreiben.
 */
type Step = 'start' | 'apps' | 'link' | 'photo' | 'manual';
const LAB_CATEGORIES = ['Frühstück', 'Pasta', 'Vegetarisch', 'Dessert', 'Fleisch', 'Fisch'];

const C = { bg: '#edf3ee', ink: '#15241b', muted: '#56665c', cta: '#2f5d46', ctaOff: '#a9c2b3', line: '#d3e0d6', orange: '#e8873a', brown: '#8a6d4b' };
const IG = 'linear-gradient(45deg,#f58529,#dd2a7b 50%,#8134af 80%,#515bd4)';

const PROVIDERS: Record<ImportProvider, { label: string; bg: string; icon: React.ReactNode }> = {
  instagram: { label: 'Instagram-Beitrag', bg: IG, icon: <SiInstagram size={14} /> },
  tiktok: { label: 'TikTok-Video', bg: '#000', icon: <SiTiktok size={14} /> },
  facebook: { label: 'Facebook-Beitrag', bg: '#0866FF', icon: <SiFacebook size={14} /> },
  website: { label: 'Webseite', bg: C.cta, icon: <Globe size={14} strokeWidth={2.2} /> },
};
const EXAMPLES = [
  { label: 'Instagram-Reel', url: 'https://www.instagram.com/reel/C9shakshuka/' },
  { label: 'Webseite', url: 'https://www.chefkoch.de/rezepte/shakshuka' },
];

const AddV0: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  // Labor-Abkürzung: ?step=apps öffnet direkt einen Schritt (z. B. für Standbilder mit &demo=tiktok&at=5).
  const { search } = useLocation();
  const [step, setStep] = useState<Step>(() => (new URLSearchParams(search).get('step') as Step | null) ?? 'start');
  return <AddSheet step={step} setStep={setStep} onClose={onClose} />;
};

const AddSheet: React.FC<{ step: Step; setStep: (s: Step) => void; onClose: () => void }> = ({ step, setStep, onClose }) => {
  const { showToast } = useNotification();
  const lab = (what: string) => showToast(`Labor: ${what}`);
  const back = () => setStep('start');
  // Labor: Plattform aus ?os=ios, in der App käme sie aus Capacitor.getPlatform().
  const os: DemoOs = new URLSearchParams(useLocation().search).get('os') === 'ios' ? 'ios' : 'android';

  if (step === 'manual') return <ManualV0 categories={LAB_CATEGORIES} onClose={back} onLab={lab} />;

  return createPortal(
    <div className="kb-pad fixed inset-0 z-[100] flex items-end justify-center font-display" role="dialog" aria-modal="true" aria-label="Rezept hinzufügen">
      <button type="button" aria-label="Schließen" className="absolute inset-0 bg-black/40 animate-in fade-in" onClick={onClose} />
      <div
        className="relative flex max-h-[92%] w-full flex-col rounded-t-[28px] shadow-2xl slide-up-enter"
        style={{ background: C.bg, color: C.ink, paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 1.25rem)' }}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 flex-none rounded-full" style={{ background: C.line }} />
        <div key={step} className="flex min-h-0 flex-col animate-in fade-in slide-in-from-bottom-2 duration-200">
          {step === 'start' && <Start onClose={onClose} setStep={setStep} onManual={() => setStep('manual')} />}
          {step === 'apps' && <Apps os={os} onBack={back} onLink={() => setStep('link')} onOpen={(app) => lab(`öffnet ${app}.`)} />}
          {step === 'link' && <LinkStep onBack={back} onPasteFailed={() => showToast('Kein Text in der Zwischenablage.', 'error')} />}
          {step === 'photo' && <Photo onBack={back} onPick={(what) => lab(`${what}, danach läuft der Scan wie ein Import.`)} />}
        </div>
      </div>
    </div>,
    document.body,
  );
};

const Header: React.FC<{ title: string; sub?: string; onBack?: () => void; onClose?: () => void }> = ({ title, sub, onBack, onClose }) => (
  <div className="flex items-start gap-3 pb-4 pt-3">
    {onBack && (
      <button type="button" onClick={onBack} aria-label="Zurück" className="-ml-1 flex size-10 flex-none items-center justify-center rounded-full bg-white shadow-sm active:scale-95">
        <ArrowLeft size={20} />
      </button>
    )}
    <div className="min-w-0 flex-1 pt-1">
      <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.015em]">{title}</h2>
      {sub && <p className="mt-0.5 text-[14px] leading-snug" style={{ color: C.muted }}>{sub}</p>}
    </div>
    {onClose && (
      <button type="button" onClick={onClose} aria-label="Schließen" className="-mr-1 flex size-10 flex-none items-center justify-center rounded-full bg-white shadow-sm active:scale-95">
        <X size={20} />
      </button>
    )}
  </div>
);

const Badge: React.FC<{ bg: string; children: React.ReactNode; size?: number; ring?: string }> = ({ bg, children, size = 34, ring }) => (
  <span className="flex flex-none items-center justify-center rounded-full text-white" style={{ background: bg, width: size, height: size, boxShadow: ring ? `0 0 0 2.5px ${ring}` : undefined }}>
    {children}
  </span>
);

const Start: React.FC<{ onClose: () => void; setStep: (s: Step) => void; onManual: () => void }> = ({ onClose, setStep, onManual }) => (
  <div className="overflow-y-auto overscroll-contain px-5">
    <Header title="Rezept hinzufügen" onClose={onClose} />

    <button
      type="button"
      onClick={() => setStep('apps')}
      className="block w-full rounded-3xl px-4 pb-3.5 pt-3 text-left text-white transition-transform active:scale-[0.98]"
      style={{ background: C.cta, boxShadow: '0 14px 28px -18px rgba(20,40,28,.7)' }}
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="flex -space-x-2">
          <Badge bg={IG} ring={C.cta} size={30}><SiInstagram size={15} /></Badge>
          <Badge bg="#000" ring={C.cta} size={30}><SiTiktok size={15} /></Badge>
          <Badge bg="#0866FF" ring={C.cta} size={30}><SiFacebook size={15} /></Badge>
          <Badge bg="#fff" ring={C.cta} size={30}><Globe size={16} color={C.cta} strokeWidth={2.2} /></Badge>
        </div>
        <span className="flex flex-none items-center gap-0.5 rounded-full bg-white/15 py-1 pl-3 pr-2 text-[13px] font-bold">
          So geht’s <ChevronRight size={16} />
        </span>
      </div>
      <div className="text-[17px] font-bold leading-tight">Aus Instagram, TikTok, Facebook & Web</div>
    </button>

    <Row icon={Link2} tint={C.cta} tintBg="#dcebe1" title="Link einfügen" onClick={() => setStep('link')} />

    <div className="mt-3 grid grid-cols-2 gap-3">
      <Tile icon={Camera} tint={C.orange} tintBg="#fbe7d6" title="Foto scannen" sub="Kochbuch, Zettel oder Screenshot" onClick={() => setStep('photo')} />
      <Tile icon={PenLine} tint={C.brown} tintBg="#efe6dc" title="Selbst schreiben" sub="Zutaten und Schritte eintippen" onClick={onManual} />
    </div>
  </div>
);

const Row: React.FC<{ icon: LucideIcon; tint: string; tintBg: string; title: string; sub?: string; onClick: () => void }> = ({ icon: Icon, tint, tintBg, title, sub, onClick }) => (
  <button type="button" onClick={onClick} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(0,0,0,.05)] transition-transform active:scale-[0.98]">
    <span className="flex size-11 flex-none items-center justify-center rounded-full" style={{ background: tintBg, color: tint }}>
      <Icon size={21} strokeWidth={2.2} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-bold">{title}</span>
      {sub && <span className="block text-[13px]" style={{ color: C.muted }}>{sub}</span>}
    </span>
    <ChevronRight size={18} style={{ color: C.muted }} />
  </button>
);

const Tile: React.FC<{ icon: LucideIcon; tint: string; tintBg: string; title: string; sub: string; onClick: () => void }> = ({ icon: Icon, tint, tintBg, title, sub, onClick }) => (
  <button type="button" onClick={onClick} className="flex flex-col items-start gap-2.5 rounded-2xl bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(0,0,0,.05)] transition-transform active:scale-[0.98]">
    <span className="flex size-11 items-center justify-center rounded-full" style={{ background: tintBg, color: tint }}>
      <Icon size={21} strokeWidth={2.2} />
    </span>
    <span>
      <span className="block text-[15px] font-bold">{title}</span>
      <span className="block text-[12.5px] leading-snug" style={{ color: C.muted }}>{sub}</span>
    </span>
  </button>
);

const DEMO_TABS: { id: DemoPlatform; label: string; bg: string; icon: React.ReactNode; app?: string }[] = [
  { id: 'instagram', label: 'Instagram', bg: IG, icon: <SiInstagram size={13} />, app: 'Instagram' },
  { id: 'tiktok', label: 'TikTok', bg: '#000', icon: <SiTiktok size={13} />, app: 'TikTok' },
  { id: 'facebook', label: 'Facebook', bg: '#0866FF', icon: <SiFacebook size={13} />, app: 'Facebook' },
  { id: 'web', label: 'Web', bg: C.cta, icon: <Globe size={13} strokeWidth={2.4} /> },
];

const Apps: React.FC<{ os: DemoOs; onBack: () => void; onLink: () => void; onOpen: (app: string) => void }> = ({ os, onBack, onLink, onOpen }) => {
  const query = new URLSearchParams(useLocation().search);
  const [platform, setPlatform] = useState<DemoPlatform>(() => (query.get('demo') as DemoPlatform | null) ?? 'instagram');
  const freezeAt = query.get('at') ? Number(query.get('at')) * 1000 : undefined;
  const [caption, setCaption] = useState('');
  const tab = DEMO_TABS.find((d) => d.id === platform)!;
  // Handy so groß, wie die Höhe zwischen Überschrift und Buttons erlaubt (Rahmen 12 px).
  const boxRef = useRef<HTMLDivElement>(null);
  const [phoneWidth, setPhoneWidth] = useState(0);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => setPhoneWidth(Math.floor(Math.min(240, ((box.clientHeight - 12) * SCREEN.w) / SCREEN.h)));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="flex h-[calc(92dvh-20px)] min-h-0 flex-col">
      <div className="px-5"><Header title="Aus Apps speichern" onBack={onBack} /></div>
      <div className="flex flex-none gap-2 overflow-x-auto px-5 pb-3 scrollbar-hide">
        {DEMO_TABS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setPlatform(d.id)}
            aria-label={d.label}
            aria-pressed={d.id === platform}
            className={`flex flex-none items-center gap-1.5 rounded-full py-1.5 pl-1.5 text-[14px] font-bold transition-colors ${d.id === platform ? 'pr-3.5' : 'pr-1.5'}`}
            style={{ background: d.id === platform ? C.ink : '#fff', color: d.id === platform ? '#fff' : C.ink }}
          >
            <Badge bg={d.bg} size={28}>{d.icon}</Badge>
            {d.id === platform && d.label}
          </button>
        ))}
      </div>
      <p className="flex-none pb-3 text-center text-[19px] font-extrabold tracking-[-0.01em]">{caption || ' '}</p>
      <div ref={boxRef} className="min-h-0 flex-1 overflow-hidden px-5">
        {phoneWidth > 0 && <ShareDemo key={`${platform}-${os}`} platform={platform} os={os} width={phoneWidth} freezeAt={freezeAt} onCaption={setCaption} />}
      </div>
      <div className="flex flex-none flex-col items-center gap-1 px-5 pt-4">
        {tab.app ? (
          <button type="button" onClick={() => onOpen(tab.app!)} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold text-white active:scale-[0.98]" style={{ background: tab.bg }}>
            {tab.icon} {tab.app} öffnen
          </button>
        ) : (
          <button type="button" onClick={onLink} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold text-white active:scale-[0.98]" style={{ background: C.cta }}>
            <Link2 size={18} /> Link einfügen
          </button>
        )}
        {tab.app && (
          <button type="button" onClick={onLink} className="px-2 py-2 text-[15px] font-semibold" style={{ color: C.cta }}>
            Link schon kopiert? Hier einfügen
          </button>
        )}
      </div>
    </div>
  );
};

const LinkStep: React.FC<{ onBack: () => void; onPasteFailed: () => void }> = ({ onBack, onPasteFailed }) => {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const target = value.trim() ? detectImportTarget(value) : null;
  const provider = target ? PROVIDERS[target.provider] : null;
  const host = target ? safeHost(target.url) : '';

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) setValue(text.trim());
      else onPasteFailed();
    } catch {
      onPasteFailed();
    }
  };

  return (
    <div className="px-5">
      <Header title="Link einfügen" sub="Instagram, TikTok, Facebook oder eine Rezept-Webseite" onBack={onBack} />
      <div className="flex items-center gap-2 rounded-2xl bg-white py-1.5 pl-4 pr-1.5 shadow-[0_1px_2px_rgba(0,0,0,.05)]" style={{ outline: target ? `2px solid ${C.cta}` : undefined }}>
        <Link2 size={18} style={{ color: C.muted }} className="flex-none" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="https://…"
          className="h-11 min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] focus:ring-0"
        />
        {value ? (
          <button type="button" onClick={() => setValue('')} aria-label="Leeren" className="flex size-9 items-center justify-center rounded-full" style={{ color: C.muted }}>
            <X size={18} />
          </button>
        ) : (
          <button type="button" onClick={() => void paste()} className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[14px] font-bold" style={{ background: '#dcebe1', color: C.cta }}>
            <ClipboardPaste size={16} /> Einfügen
          </button>
        )}
      </div>

      <div className="mt-3 min-h-[36px]">
        {provider ? (
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Badge bg={provider.bg} size={26}>{provider.icon}</Badge>
            {provider.label} erkannt{target?.provider === 'website' && <span className="truncate font-normal" style={{ color: C.muted }}>· {host}</span>}
          </div>
        ) : value.trim() ? (
          <p className="text-[14px] font-semibold text-[#b4472c]">Darin steckt kein Link.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-[13px]" style={{ color: C.muted }}>
            Labor-Beispiel:
            {EXAMPLES.map((ex) => (
              <button key={ex.label} type="button" onClick={() => setValue(ex.url)} className="rounded-full bg-white px-3 py-1 font-semibold" style={{ color: C.ink }}>
                {ex.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!target}
        // Ohne Teilen-Intro (at=2.4 s): Beim Einfügen startet der Import direkt in der App.
        onClick={() => navigate(`/lab/import/v0?at=2.4${target?.provider === 'website' ? '&s=web' : ''}`)}
        className="mt-5 flex h-[52px] w-full items-center justify-center rounded-full text-[16px] font-bold text-white transition-transform active:scale-[0.98]"
        style={{ background: target ? C.cta : C.ctaOff }}
      >
        Rezept importieren
      </button>
      <p className="mt-3 text-center text-[12.5px] leading-snug" style={{ color: C.muted }}>
        Schneller aus der App: Teilen tippen und Cookly wählen. Dann musst du nichts kopieren.
      </p>
    </div>
  );
};

/**
 * Zwei Wege: „Ein Rezept“ sammelt bis zu 3 Seiten (z. B. Zutaten, Zubereitung) plus optional ein Foto vom
 * Gericht und schickt alles in einem Scan. „Mehrere Rezepte“ ist der heutige Sammel-Upload: jedes Foto ein Rezept.
 * Kacheln öffnen in der App die System-Auswahl (Kamera oder Galerie), im Labor kommen Beispielbilder.
 */
const MAX_PAGES = 3;
const PAGE_HINTS = ['z. B. Zutaten', 'z. B. Zubereitung', 'Rest vom Rezept'];

const Photo: React.FC<{ onBack: () => void; onPick: (what: string) => void }> = ({ onBack, onPick }) => {
  const [mode, setMode] = useState<'one' | 'many'>('one');
  const [pages, setPages] = useState(0);
  const [dish, setDish] = useState(false);
  return (
    <div className="overflow-y-auto overscroll-contain px-5">
      <Header title="Foto scannen" sub="Die KI liest Zutaten und Schritte aus deinen Fotos." onBack={onBack} />
      <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1">
        {([['one', 'Ein Rezept'], ['many', 'Mehrere Rezepte']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setMode(id)} className="h-10 rounded-full text-[14px] font-bold transition-colors" style={{ background: mode === id ? C.ink : 'transparent', color: mode === id ? '#fff' : C.muted }}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'one' ? (
        <>
          <p className="mb-2 mt-5 text-[15px] font-bold">Seiten vom Rezept <span className="font-semibold" style={{ color: C.muted }}>· bis zu {MAX_PAGES}</span></p>
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: pages }, (_, i) => (
              <PageThumb key={i} n={i + 1} onRemove={() => setPages((p) => p - 1)} />
            ))}
            {pages < MAX_PAGES && (
              <AddTile label={pages ? 'Seite dazu' : 'Seite fotografieren'} hint={PAGE_HINTS[pages]} onClick={() => setPages((p) => p + 1)} />
            )}
          </div>

          <p className="mb-2 mt-5 text-[15px] font-bold">Foto vom Gericht <span className="font-semibold" style={{ color: C.muted }}>· optional</span></p>
          <div className="grid grid-cols-3 gap-2.5">
            {dish ? (
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
                <img src={dishImage} alt="" className="size-full object-cover" />
                <RemoveDot onClick={() => setDish(false)} />
              </div>
            ) : (
              <AddTile label="Gericht" hint="wird das Rezeptbild" icon={Images} onClick={() => setDish(true)} />
            )}
            <p className="col-span-2 self-center text-[12.5px] leading-snug" style={{ color: C.muted }}>
              Ohne Foto vom Gericht kannst du später eins wählen oder per KI erstellen.
            </p>
          </div>

          <button
            type="button"
            disabled={!pages}
            onClick={() => onPick(`${pages} ${pages === 1 ? 'Seite' : 'Seiten'}${dish ? ' und Gerichtsfoto' : ''} gehen als ein Scan los`)}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-full text-[16px] font-bold text-white transition-transform active:scale-[0.98]"
            style={{ background: pages ? C.cta : C.ctaOff }}
          >
            Rezept scannen
          </button>
        </>
      ) : (
        <>
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white p-3.5">
            <div className="flex -space-x-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className="block h-12 w-9 rounded-lg border-2 border-white shadow-sm" style={{ background: ['#fbe7d6', '#dcebe1', '#efe6dc'][i], transform: `rotate(${(i - 1) * 8}deg)` }} />
              ))}
            </div>
            <p className="text-[14px] font-semibold leading-snug">Jedes Foto wird ein eigenes Rezept. Praktisch für einen Stapel Rezeptkarten oder Screenshots.</p>
          </div>
          <Row icon={Images} tint={C.cta} tintBg="#dcebe1" title="Fotos auswählen" sub="Mehrere auf einmal aus der Galerie" onClick={() => onPick('Galerie öffnet sich mit Mehrfachauswahl')} />
          <Row icon={Camera} tint={C.orange} tintBg="#fbe7d6" title="Foto aufnehmen" sub="Ein Rezept pro Foto" onClick={() => onPick('Kamera öffnet sich')} />
        </>
      )}
    </div>
  );
};

/** Labor-Platzhalter für eine fotografierte Buchseite. */
const PageThumb: React.FC<{ n: number; onRemove: () => void }> = ({ n, onRemove }) => (
  <div className="relative flex aspect-[3/4] flex-col gap-1.5 overflow-hidden rounded-2xl bg-[#fbf8f2] p-2.5 shadow-[0_1px_3px_rgba(0,0,0,.12)]">
    <span className="h-2 w-3/4 rounded-full bg-[#cdbfa8]" />
    {[90, 70, 85, 60, 80, 50].map((w, i) => (
      <span key={i} className="h-1.5 rounded-full bg-[#e3d9c8]" style={{ width: `${w}%` }} />
    ))}
    <span className="absolute bottom-2 left-2 flex size-6 items-center justify-center rounded-full text-[12px] font-black text-white" style={{ background: C.cta }}>{n}</span>
    <RemoveDot onClick={onRemove} />
  </div>
);

const AddTile: React.FC<{ label: string; hint?: string; icon?: LucideIcon; onClick: () => void }> = ({ label, hint, icon: Icon = Camera, onClick }) => (
  <button type="button" onClick={onClick} className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed bg-white/60 px-1.5 text-center active:scale-[0.97]" style={{ borderColor: C.line }}>
    <span className="flex size-10 items-center justify-center rounded-full" style={{ background: '#dcebe1', color: C.cta }}><Icon size={19} strokeWidth={2.2} /></span>
    <span className="text-[13px] font-bold leading-tight">{label}</span>
    {hint && <span className="text-[11.5px] leading-tight" style={{ color: C.muted }}>{hint}</span>}
  </button>
);

const RemoveDot: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} aria-label="Entfernen" className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white">
    <X size={14} strokeWidth={2.6} />
  </button>
);

const safeHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export default AddV0;
