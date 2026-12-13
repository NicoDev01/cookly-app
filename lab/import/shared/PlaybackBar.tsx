import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SPEEDS, type Playback } from './usePlayback';

/**
 * Lab-Steuerung, gehört nicht zum Screen: Abspielen/Pause, Neustart, Tempo, Laufzeit.
 * Lucide statt Material Symbols: der Icon-Font ist auf die App-Icons gesubsettet (scripts/sync-fonts.mjs).
 */
const PlaybackBar: React.FC<{ playback: Playback; label?: string; end?: boolean }> = ({ playback, label, end }) => {
  const { t, playing, speed, setPlaying, setSpeed, restart } = playback;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[300] flex justify-center px-2" style={{ bottom: 'var(--safe-area-inset-bottom, 8px)' }}>
      <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-[#1c1c1e]/85 p-1 pl-3 text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
        <span className="mr-1 tabular-nums text-white/70">{(t / 1000).toFixed(1)} s{label ? ` · ${label}` : ''}</span>
        <button
          type="button"
          onClick={() => (end ? restart() : setPlaying(!playing))}
          className="flex size-7 items-center justify-center rounded-full bg-white/15 active:scale-95"
          aria-label={end ? 'Neu starten' : playing ? 'Pause' : 'Abspielen'}
        >
          {end ? <RotateCcw size={14} strokeWidth={2.5} /> : playing ? <Pause size={14} strokeWidth={2.5} /> : <Play size={14} strokeWidth={2.5} />}
        </button>
        <button type="button" onClick={restart} className="flex size-7 items-center justify-center rounded-full bg-white/15 active:scale-95" aria-label="Neu starten">
          <RotateCcw size={14} strokeWidth={2.5} />
        </button>
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSpeed(s)}
            className={`h-7 rounded-full px-2.5 tabular-nums transition ${s === speed ? 'bg-white text-[#1c1c1e]' : 'bg-white/15'}`}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  );
};

export default PlaybackBar;
