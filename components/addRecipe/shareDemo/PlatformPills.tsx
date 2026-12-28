import React from 'react';
import { Globe } from 'lucide-react';
import { SiFacebook, SiInstagram, SiTiktok } from 'react-icons/si';
import { useHaptic } from '../../../hooks/useHaptic';
import { Badge, C, IG } from '../ui';
import type { DemoPlatform } from './kit';

export const DEMO_TABS: { id: DemoPlatform; label: string; bg: string; icon: React.ReactNode; app?: string; url?: string }[] = [
  { id: 'instagram', label: 'Instagram', bg: IG, icon: <SiInstagram size={13} />, app: 'Instagram', url: 'https://www.instagram.com/' },
  { id: 'tiktok', label: 'TikTok', bg: '#000', icon: <SiTiktok size={13} />, app: 'TikTok', url: 'https://www.tiktok.com/' },
  { id: 'facebook', label: 'Facebook', bg: '#0866FF', icon: <SiFacebook size={13} />, app: 'Facebook', url: 'https://www.facebook.com/' },
  { id: 'web', label: 'Web', bg: C.cta, icon: <Globe size={13} strokeWidth={2.4} /> },
];

/**
 * Runde Plattform-Icons, das gewählte wächst zur Pille mit Namen. Die Breite läuft über grid 0fr → 1fr:
 * Eine Pille öffnet sich genau so schnell, wie die andere schließt, dadurch springt die Reihe nicht.
 */
export const PlatformPills: React.FC<{ value: DemoPlatform; onChange: (p: DemoPlatform) => void; className?: string }> = ({ value, onChange, className = '' }) => {
  const haptic = useHaptic();
  return (
    <div className={`flex flex-none gap-2 ${className}`}>
      {DEMO_TABS.map((d) => {
        const active = d.id === value;
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              if (active) return;
              void haptic.selection();
              onChange(d.id);
            }}
            aria-label={d.label}
            aria-pressed={active}
            className={`flex flex-none items-center rounded-full p-2 text-[14px] font-bold ${EASE} transition-colors`}
            style={{ background: active ? C.ink : '#fff', color: active ? '#fff' : C.ink }}
          >
            <Badge bg={d.bg} size={28}>{d.icon}</Badge>
            <span className={`grid ${EASE} transition-[grid-template-columns,opacity] ${active ? 'grid-cols-[1fr] opacity-100' : 'grid-cols-[0fr] opacity-0'}`}>
              <span className="min-w-0 overflow-hidden whitespace-nowrap"><span className="pl-1.5 pr-2">{d.label}</span></span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
// Als Eigenschaft geschrieben: `duration-[…]` ist mit tailwindcss-animate mehrdeutig und wird nicht erzeugt.
const EASE = '[transition-duration:420ms] [transition-timing-function:cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none';
