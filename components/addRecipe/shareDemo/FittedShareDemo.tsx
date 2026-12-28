import React, { useLayoutEffect, useRef, useState } from 'react';
import { ShareDemo } from './ShareDemo';
import { SCREEN, type DemoOs, type DemoPlatform } from './kit';

/** Teilen-Film so groß, wie der freie Platz im Eltern-Flex erlaubt (Rahmen 12 px); beim Plattformwechsel blendet er weich ein. */
export const FittedShareDemo: React.FC<{ platform: DemoPlatform; os: DemoOs; onCaption: (c: string) => void; className?: string }> = ({ platform, os, onCaption, className = '' }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => setWidth(Math.floor(Math.min(240, ((box.clientHeight - 12) * SCREEN.w) / SCREEN.h)));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={boxRef} className={`min-h-0 flex-1 ${className}`}>
      {width > 0 && (
        <div key={`${platform}-${os}`} className="animate-in fade-in zoom-in-95 duration-300 motion-reduce:animate-none">
          <ShareDemo platform={platform} os={os} width={width} onCaption={onCaption} />
        </div>
      )}
    </div>
  );
};
