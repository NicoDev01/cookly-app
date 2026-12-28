import React from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import './startGuide.css';

interface StartRewardToastProps {
  title: string;
  subtitle: string;
}

const StartRewardToast: React.FC<StartRewardToastProps> = ({ title, subtitle }) =>
  createPortal(
    <div
      className="fixed inset-x-3 z-[110] pointer-events-none flex justify-center font-display"
      style={{ top: 'calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 0.6rem)' }}
      role="status"
      aria-live="polite"
    >
      <div className="act-reward-in flex items-center gap-2.5 rounded-2xl bg-[#193b2a] px-3.5 py-2.5 text-white shadow-[0_14px_32px_rgba(10,30,20,0.34)]">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-300/20 text-amber-300">
          <Sparkles size={15} strokeWidth={2.4} aria-hidden />
        </span>
        <div className="leading-tight">
          <div className="text-xs font-extrabold">{title}</div>
          <div className="text-[11px] text-[#c7e0d2]">{subtitle}</div>
        </div>
      </div>
    </div>,
    document.body,
  );

export default StartRewardToast;
