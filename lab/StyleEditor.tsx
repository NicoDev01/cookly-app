import { useEffect, useLayoutEffect, useState } from 'react';
import { Copy, MousePointer2, Undo2, X } from 'lucide-react';

type Edit = { node: HTMLElement; property: string; value: string };
const ranges = [
  ['font-size', 'Schrift', 64],
  ['border-radius', 'Rundung', 64],
  ['padding-inline', 'Innen seitlich', 48],
  ['padding-block', 'Innen vertikal', 48],
] as const;

function hex(color: string) {
  if (color === 'rgba(0, 0, 0, 0)') return '#ffffff';
  const rgb = color.match(/\d+/g)?.slice(0, 3);
  return rgb?.length === 3 ? '#' + rgb.map(c => Number(c).toString(16).padStart(2, '0')).join('') : '#ffffff';
}

function elementName(node: HTMLElement) {
  return node.getAttribute('aria-label') || node.innerText?.trim().replace(/\s+/g, ' ').slice(0, 40) || node.tagName;
}

// Änderungen gehören nur zum geöffneten Entwurfsdokument. Keine App-Daten oder Dateien schreiben.
export default function StyleEditor({ doc, setDirty, title }: {
  doc: Document | null; setDirty: (dirty: boolean) => void; title: string;
}) {
  const [picking, setPicking] = useState(false);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [edits, setEdits] = useState<Edit[]>([]);
  const [copyStatus, setCopyStatus] = useState('');
  useLayoutEffect(() => {
    setPicking(false);
    setNode(null);
    setEdits([]);
  }, [doc]);
  useEffect(() => { setDirty(edits.length > 0); setCopyStatus(''); }, [edits, setDirty]);

  async function copyChanges() {
    const notes = [...new Set(edits.map(e => e.node))].map(element => {
      const rules = new Map(edits.filter(e => e.node === element).map(e => [e.property, e.value]));
      return [elementName(element), ...Array.from(rules, ([k, v]) => k + ': ' + v)].join(' · ');
    });
    try {
      await navigator.clipboard.writeText([title, ...notes].join('\n'));
      setCopyStatus('Kopiert');
    } catch {
      setCopyStatus('Kopieren fehlgeschlagen');
    }
  }

  useEffect(() => {
    if (!doc || !picking) return;
    const style = doc.createElement('style');
    style.textContent = '* { cursor: crosshair !important } [data-lab-target] { outline: 2px solid #e8873a !important; outline-offset: -2px }';
    doc.head.append(style);
    let target: HTMLElement | null = null;
    const hover = (e: Event) => {
      target?.removeAttribute('data-lab-target');
      const el = e.target as Element;
      target = el.closest('svg')?.parentElement ?? el as HTMLElement;
      target.setAttribute('data-lab-target', '');
    };
    const pick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      hover(e);
      setNode(target);
      setPicking(false);
    };
    const cancel = (e: KeyboardEvent) => { if (e.key === 'Escape') setPicking(false); };
    // Die App wechselt Tabs bereits beim Antippen. Im Auswahlmodus nur das Element markieren.
    const blockPress = (e: PointerEvent) => e.stopPropagation();
    doc.addEventListener('pointerdown', blockPress, true);
    doc.addEventListener('pointerover', hover, true);
    doc.addEventListener('click', pick, true);
    doc.addEventListener('keydown', cancel, true);
    window.addEventListener('keydown', cancel);
    return () => {
      target?.removeAttribute('data-lab-target');
      style.remove();
      doc.removeEventListener('pointerdown', blockPress, true);
      doc.removeEventListener('pointerover', hover, true);
      doc.removeEventListener('click', pick, true);
      doc.removeEventListener('keydown', cancel, true);
      window.removeEventListener('keydown', cancel);
    };
  }, [doc, picking]);

  // Eine Reglerbewegung zählt als ein Schritt. Beim Rückgängigmachen den CSS-Ursprung wiederherstellen.
  const [step, setStep] = useState(0);
  const [css, setCss] = useState<Record<string, string>>({});
  useLayoutEffect(() => {
    if (!doc || !node || node.ownerDocument !== doc) return;
    const sheet = doc.createElement('style');
    const nodes = [...new Set(edits.map(e => e.node))];
    nodes.forEach((element, index) => element.setAttribute('data-lab-edit', String(index)));
    sheet.textContent = edits.map(e =>
      `body [data-lab-edit="${nodes.indexOf(e.node)}"] { ${e.property}: ${e.value} !important; }`
    ).join('\n');
    doc.head.append(sheet);
    const style = doc.defaultView?.getComputedStyle(node);
    if (style) {
      const props = ['color', 'background-color', ...ranges.map(r => r[0])];
      const values = Object.fromEntries(props.map(p => [p, style.getPropertyValue(p)]));
      for (const edit of edits) if (edit.node === node) values[edit.property] = edit.value;
      setCss(values);
    }
    return () => {
      sheet.remove();
      nodes.forEach(el => el.removeAttribute('data-lab-edit'));
    };
  }, [doc, node, edits]);

  function change(property: string, value: string) {
    if (!node) return;
    setEdits(history => {
      const last = history.at(-1);
      const replace = history.length > step && last?.node === node && last.property === property;
      return [...(replace ? history.slice(0, -1) : history), { node, property, value }];
    });
  }
  const start = () => setStep(edits.length);
  return (
    <div className="ls-editor">
      <button className="ls-pick" disabled={!doc} aria-pressed={picking} onClick={() => setPicking(!picking)}>
        {picking ? <X /> : <MousePointer2 />}{picking ? 'Auswahl abbrechen' : 'Element auswählen'}
      </button>
      {picking ? <p>In der Vorschau auf ein Element klicken.</p> : node ? <>
        <div className="ls-name">{elementName(node)}</div>
        <div className="ls-colors">
          {['color', 'background-color'].map((property, i) => (
            <label key={property}>
              <input type="color" onFocus={start} onPointerDown={start} value={css[property]?.startsWith('#') ? css[property] : hex(css[property] ?? '')}
                onChange={e => change(property, e.target.value)} />
              {i ? 'Fläche' : 'Text'}
            </label>
          ))}
        </div>
        {ranges.map(([property, label, max]) => {
          const value = Math.round(parseFloat(css[property])) || 0;
          return <label key={property}>{label} <output>{value} px</output>
            <input type="range" min={property === 'font-size' ? 8 : 0} max={max} value={value}
              onFocus={start} onPointerDown={start} onChange={e => change(property, e.target.value + 'px')} />
          </label>;
        })}
      </> : <p>In der Vorschau klicken und scrollen wie in der App. Für Designänderungen zuerst ein Element auswählen.</p>}
      <div className="ls-undo">
        <button disabled={!edits.length} onClick={() => setEdits(edits.slice(0, -1))}><Undo2 /> Rückgängig</button>
        <button disabled={!edits.length} onClick={() => setEdits([])}>Zurücksetzen</button>
      </div>
      {edits.length > 0 && <button className="ls-copy" onClick={copyChanges}><Copy />{copyStatus || 'Änderungen kopieren'}</button>}
      <p>Testdaten · Änderungen gelten nur in dieser Vorschau bis zum Neuladen.</p>
    </div>
  );
}
