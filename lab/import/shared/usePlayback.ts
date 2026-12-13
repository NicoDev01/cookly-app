import { useCallback, useEffect, useRef, useState } from 'react';

export const SPEEDS = [1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

/**
 * Simulierte Uhr fürs Labor: `t` läuft in Millisekunden, mal Tempo, und lässt sich anhalten und neu starten.
 * `run` wechselt bei jedem Neustart, damit Varianten ihren eigenen Zustand per `key` zurücksetzen können.
 */
export function usePlayback(startMs = 0) {
  const [t, setT] = useState(startMs);
  // Mit Startzeit (?at=) steht die Uhr still, z. B. für Screenshots eines bestimmten Moments.
  const [playing, setPlaying] = useState(startMs === 0);
  const [speed, setSpeed] = useState<Speed>(1);
  const [run, setRun] = useState(0);
  const tRef = useRef(startMs);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Begrenzt: Ein Hintergrund-Tab pausiert rAF, danach soll die Uhr nicht springen.
      tRef.current += Math.min(now - last, 100) * speed;
      last = now;
      setT(tRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, run]);

  const restart = useCallback(() => {
    tRef.current = 0;
    setT(0);
    setPlaying(true);
    setRun((r) => r + 1);
  }, []);

  /** Springt auf einen Zeitpunkt, z. B. wenn ein simulierter Tipp früher kommt. */
  const seek = useCallback((ms: number) => {
    tRef.current = ms;
    setT(ms);
  }, []);

  return { t, playing, speed, run, setPlaying, setSpeed, restart, seek };
}

export type Playback = ReturnType<typeof usePlayback>;
