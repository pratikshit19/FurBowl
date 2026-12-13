'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import ComparisonTableSection from './ComparisonTableSection';

export default function ComparisonSection() {
  const [sliderPos, setSliderPos] = useState(50);
  const animRef = useRef({ progressTime: 1625 });

  // Continuous smooth back-and-forth scanning sweep behind the comparison table
  useEffect(() => {
    let animId;
    let lastTime = performance.now();
    const DURATION = 6500;

    const step = (now) => {
      const delta = now - lastTime;
      lastTime = now;
      animRef.current.progressTime = (animRef.current.progressTime + delta) % DURATION;

      const t = (animRef.current.progressTime / DURATION) * Math.PI * 2;
      const norm = (Math.sin(t) + 1) / 2;
      const pos = 18 + norm * 64; // 18% to 82%
      setSliderPos(pos);

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <section
      id="comparison-section"
      className="relative w-full overflow-hidden bg-stone-900 border-b border-plum-900/10 select-none"
    >
      {/* ═══ FULL-BLEED ANIMATED SPLIT SLIDER BACKGROUND ═══ */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* BASE LAYER: Praso Fresh Food (Right Side Revealed) */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/home/fresh-dog-bowl.jpg"
            alt="Fresh human-grade Praso dog food meal"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/40 to-black/70" />
        </div>

        {/* CLIPPED TOP LAYER: Commercial Kibble (Left Side Revealed) */}
        <div
          className="absolute inset-0 z-10 transition-none"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        >
          <Image
            src="/images/home/dry-kibble-bowl.jpg"
            alt="Processed commercial dry kibble in metal bowl"
            fill
            priority
            className="object-cover object-center filter grayscale-[30%] contrast-[105%]"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/45 to-black/75" />
        </div>

        {/* SCANNING VERTICAL DIVIDER BAR */}
        <div
          className="absolute top-0 bottom-0 z-15 pointer-events-none transition-none"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="absolute top-0 bottom-0 -left-[1px] w-[2px] bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.75)]" />
        </div>
      </div>

      {/* ═══ FOREGROUND: HONEST COMPARISON TABLE OVER LIVE SLIDER ═══ */}
      <div className="relative z-20">
        <ComparisonTableSection onDarkBg />
      </div>
    </section>
  );
}
