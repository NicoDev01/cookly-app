import { useId } from 'react';
import box from './box.webp';
import lid from './lid.webp';

export function ChristmasPot() {
  return <img className="gift-pot" src="/onboarding/pot-xmas.webp" alt="" />;
}

export default function GiftBox({ surprise }: { surprise: boolean }) {
  const star = useId();
  return (
    <div className="gift-art" aria-hidden="true">
      <svg viewBox="0 0 300 230" className="gift-stars" fill="#ffdd91">
        <defs>
          <path id={star} d="M0 -12Q1 -2 9 0Q1 2 0 12Q-1 2 -9 0Q-1 -2 0 -12" />
        </defs>
        <g transform="translate(26 36)"><use href={`#${star}`} /></g>
        <g transform="translate(230 32) scale(.7)"><use href={`#${star}`} /></g>
        <g transform="translate(279 164)"><use href={`#${star}`} /></g>
        <g transform="translate(35 190) scale(.6)"><use href={`#${star}`} /></g>
        <circle cx="68" cy="18" r="2" />
        <circle cx="12" cy="119" r="2" />
        <circle cx="284" cy="86" r="2.5" />
        <circle cx="255" cy="203" r="1.5" />
      </svg>
      <div className="gift-parcel">
        <img className="gift-box" src={box} alt="" />
        {surprise && <div className="gift-inside"><ChristmasPot /></div>}
        <img className="gift-lid" src={lid} alt="" />
      </div>
    </div>
  );
}
