import { useLayoutEffect, type RefObject } from 'react';

const linesOf = (pill: HTMLElement) => [...(pill.querySelector(':scope > span')?.getClientRects() ?? [])];
const isWrapped = (lines: DOMRect[]) => lines.some((line) => line.top > lines[0].top + 4);

/** Seitenabstand, bei dem die erste Zeile (Oberkante ca. 9 px unter dem Rand) neben der Rundung liegt. */
const roundPadding = (height: number) => {
  const radius = height / 2;
  return Math.max(14, Math.ceil(radius - Math.sqrt(radius ** 2 - (radius - 9) ** 2) + 7));
};

/**
 * Bricht der Text einer Pille um, lässt CSS sie auf voller Zeilenbreite stehen und rechts bleibt Leere.
 * Kürzt solche Pillen auf ihre längste Zeile. Erwartet den Text im ersten Kind-<span>.
 * Je höher die Pille, desto größer ihre runden Enden: Der Seitenabstand wächst mit, damit der Text nicht anstößt.
 */
export function useSnugPills(containerRef: RefObject<HTMLElement | null>, content: string) {
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const fit = () => {
      const pills = [...container.children] as HTMLElement[];
      for (const pill of pills) {
        // Ohne Übergang messen, sonst liefert der Browser Zwischenwerte.
        pill.style.transition = 'none';
        pill.style.width = '';
        pill.style.paddingInline = '';
      }
      const paddings = pills.map((pill) => (isWrapped(linesOf(pill)) ? roundPadding(pill.offsetHeight) : 0));
      pills.forEach((pill, index) => { if (paddings[index]) pill.style.paddingInline = `${paddings[index]}px`; });
      const widths = pills.map((pill, index) => {
        if (!paddings[index]) return '';
        const lines = linesOf(pill);
        const scale = pill.getBoundingClientRect().width / pill.offsetWidth || 1;
        const text = (Math.max(...lines.map((l) => l.right)) - Math.min(...lines.map((l) => l.left))) / scale;
        // +1 gegen Rundung, sonst bräche die längste Zeile erneut um.
        return `${Math.ceil(text) + 2 * paddings[index] + 1}px`;
      });
      pills.forEach((pill, index) => { pill.style.width = widths[index]; });
      void container.offsetWidth;
      for (const pill of pills) pill.style.transition = '';
    };

    let width = -1;
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === width) return;
      width = container.clientWidth;
      fit();
    });
    fit();
    width = container.clientWidth;
    observer.observe(container);
    let active = true;
    void document.fonts?.ready.then(() => { if (active) fit(); });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [containerRef, content]);
}
