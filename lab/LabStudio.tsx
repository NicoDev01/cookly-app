import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Columns2, RotateCcw, Smartphone } from 'lucide-react';
import { LAB_SCREENS, type LabScreenDef } from './variants';
import StyleEditor from './StyleEditor';
import './studio.css';

const sizes = [
  { width: 375, height: 812 },
  { width: 390, height: 844, model: 'iPhone 12 Pro' },
  { width: 402, height: 874 },
  { width: 430, height: 932 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
];

export default function LabStudio() {
  const { screen } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const def = LAB_SCREENS.find(s => s.id === screen);
  const [size, setSize] = useState(1);
  const [compare, setCompare] = useState(() => window.innerWidth > 565);
  const [restart, setRestart] = useState(0);
  const [dirty, setDirty] = useState(false);
  if (!def) return <Link to="/lab">Zur Laborübersicht</Link>;

  const hasVariants = def.variants.length > 1;
  const mayDiscard = () => !dirty || window.confirm('Lokale Designänderungen in diesem Entwurf verwerfen?');
  const changeScreen = (path: string) => {
    if (mayDiscard()) navigate('/lab/studio/' + path);
  };
  return (
    <div className="lab-studio">
      <header>
        <Link to={`/lab/${def.id}${search}`} onClick={e => { if (!mayDiscard()) e.preventDefault(); }} title="Zur Laborübersicht">
          <img src="/onboarding/app-icon.png" alt="" width="32" height="32" /> Cookly Lab
        </Link>
        {hasVariants && <div className="ls-toggle">
          <button aria-pressed={!compare} onClick={() => setCompare(false)}><Smartphone />Einzeln</button>
          <button aria-pressed={compare} onClick={() => setCompare(true)}><Columns2 />Vergleich</button>
        </div>}
        <button onClick={() => { if (mayDiscard()) setRestart(r => r + 1); }} title="Vorschau zurücksetzen">
          <RotateCcw /> Neustart
        </button>
      </header>
      <aside>
        <div className="ls-settings">
          <label>Bildschirm
            <select value={def.id} onChange={e => changeScreen(e.target.value)}>
              {LAB_SCREENS.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </label>
          {def.states && <label>Zustand
            <select value={search || def.states[0].search} onChange={e => changeScreen(def.id + e.target.value)}>
              {def.states.map(s => <option key={s.label} value={s.search}>{s.label}</option>)}
            </select>
          </label>}
          <label>Display
            <select value={size} onChange={e => setSize(Number(e.target.value))}>
              {sizes.map(({ width, height, model }, i) => <option key={i} value={i}>{model && model + ' · '}{width} × {height}</option>)}
            </select>
          </label>
        </div>
      </aside>
      <Workspace key={def.id + search} {...{def, search, size, compare: hasVariants && compare, restart, mayDiscard, setDirty}} />
    </div>
  );
}

function Workspace({ def, search, size, compare, restart, mayDiscard, setDirty }: {
  def: LabScreenDef; search: string; size: number; compare: boolean; restart: number;
  mayDiscard: () => boolean; setDirty: (dirty: boolean) => void;
}) {
  const [before, setBefore] = useState(def.variants[0].id);
  const [draft, setDraft] = useState((def.variants[1] ?? def.variants[0]).id);
  const [doc, setDoc] = useState<Document | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  const { width, height } = sizes[size];

  // Das iframe behält die gewählte CSS-Pixelgröße, nur die Darstellung wird skaliert.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: rect }]) => {
      const stacked = getComputedStyle(stage.current!).flexDirection === 'column';
      const available = compare && !stacked ? (rect.width - 24) / 2 : rect.width;
      const maxHeight = stacked ? 1 : (rect.height - 64) / height;
      setScale(Math.max(0.25, Math.min(1, (available - 12) / width, maxHeight)));
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [width, height, compare]);

  const phone = (original: boolean) => {
    const id = original ? before : draft;
    const label = def.variants.length === 1 ? 'Aktuell' : original ? 'Vorher' : 'Entwurf';
    const route = `/lab/${def.id}/${id}${search}`;
    return (
      <section key={label} className="ls-phone">
        <div className="ls-variant">
          <strong>{label}</strong>
          {def.variants.length === 1 ? <span>{id} · {def.variants[0].title}</span> : <select aria-label={label + ' – Variante'} value={id} onChange={e => {
            if (original) setBefore(e.target.value);
            else if (mayDiscard()) setDraft(e.target.value);
          }}>
            {def.variants.map(v => <option key={v.id} value={v.id}>{v.id} · {v.title}</option>)}
          </select>}
        </div>
        <div className="ls-frame" style={{ width: width * scale + 12, height: height * scale + 12 }}>
          <iframe
            key={route + ':' + restart}
            title={label + ' · ' + def.title}
            src={window.location.pathname + window.location.search + '#' + route}
            onLoad={original ? undefined : e => setDoc(e.currentTarget.contentDocument)}
            style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}
          />
        </div>
      </section>
    );
  };
  return (
    <>
      <StyleEditor doc={doc} setDirty={setDirty} title={`${def.title} · ${draft}${search}`} />
      <div className="ls-stage" ref={stage}>
        {compare && phone(true)}
        {phone(false)}
      </div>
    </>
  );
}
