'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { ShieldCheck, Ban, Activity, Flame, PawPrint } from 'lucide-react';

const STATS = [
  {
    id: 'human-grade',
    number: '100%',
    title: 'Human-Grade',
    tagline: 'Real meat cuts & farm veggies',
    pill: 'REAL WHOLE FOODS',
    icon: ShieldCheck,
    image: '/images/why-furbowl/human-grade.jpg',
    cardBg: '#fef9c3',
    borderColor: '#facc15',
    iconBg: '#fef08a',
    iconColor: '#0180a1',
    numberColor: '#016986',
  },
  {
    id: 'preservatives',
    number: '0%',
    title: 'Preservatives',
    tagline: 'No chemicals, fillers or dyes',
    pill: 'ZERO CHEMICALS',
    icon: Ban,
    image: '/images/why-furbowl/no-preservatives.jpg',
    cardBg: '#e0f5f9',
    borderColor: '#7dd3e8',
    iconBg: '#cfeaf3',
    iconColor: '#0180a1',
    numberColor: '#016986',
  },
  {
    id: 'digestion',
    number: '94%',
    title: 'Better Digestion',
    tagline: 'Firmer stools & happier guts',
    pill: 'HAPPY TUMMIES!',
    icon: Activity,
    image: '/images/home/pack/luna.jpg',
    cardBg: '#fefce8',
    borderColor: '#fde047',
    iconBg: '#fef9c3',
    iconColor: '#0180a1',
    numberColor: '#0180a1',
  },
  {
    id: 'simmer',
    number: '12+ Hrs',
    title: 'Bone Broth Simmer',
    tagline: 'Natural collagen & shiny coat',
    pill: 'SLOW-SIMMERED',
    icon: Flame,
    image: '/images/home/bruno-passport-dog.jpg',
    cardBg: '#e6f7fa',
    borderColor: '#4cc0d2',
    iconBg: '#d4f2f8',
    iconColor: '#0180a1',
    numberColor: '#016986',
  },
];

export default function DogStatsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, offsetWidth } = scrollRef.current;
    const cardWidth = offsetWidth * 0.78;
    const index = Math.round(scrollLeft / (cardWidth || 1));
    setActiveIndex(Math.min(Math.max(0, index), STATS.length - 1));
  };

  return (
    <section
      id="dog-stats-section"
      className="py-12 sm:py-16 lg:py-20 relative overflow-hidden bg-[#fffdf2] border-b border-[#0180a1]/10"
    >
      {/* Subtle Organic Corner Shapes & Dainty Paw Accents */}
      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="hidden sm:block absolute -top-8 -left-10 w-52 h-52 pointer-events-none opacity-45"
        aria-hidden="true"
      >
        <path
          d="M0,0 L165,0 C150,70 110,120 45,140 C20,148 0,150 0,150 Z"
          fill="#fef9c3"
        />
        <path
          d="M175,0 C160,80 115,135 0,165"
          stroke="#4cc0d2"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
      </svg>

      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="hidden sm:block absolute -top-8 -right-10 w-56 h-56 pointer-events-none opacity-45"
        aria-hidden="true"
      >
        <path
          d="M220,0 L55,0 C75,75 115,120 185,142 C205,148 220,150 220,150 Z"
          fill="#e0f5f9"
        />
        <path
          d="M45,0 C65,85 115,140 220,168"
          stroke="#0180a1"
          strokeOpacity="0.28"
          strokeWidth="2"
        />
      </svg>

      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-12 px-2">
          <div className="inline-flex items-center text-[10.5px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#016986] bg-[#fef9c3] border border-[#fde047] px-4 py-1 rounded-full mb-3 shadow-2xs">
            <span>THE PRASO PROMISE</span>
          </div>

          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <PawPrint className="hidden sm:block w-5 h-5 text-[#15aec0]/55 -rotate-12 shrink-0" />
            <h2 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-black text-[#016986] tracking-tight leading-tight">
              Goodness in{' '}
              <span className="relative inline-block text-[#0180a1]">
                <span>Every Bowl</span>
                <svg
                  viewBox="0 0 220 16"
                  fill="none"
                  className="absolute -bottom-2 left-0 w-full h-3.5 pointer-events-none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10 Q110 2 217 9"
                    stroke="#facc15"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M28 14 Q118 9 195 13"
                    stroke="#15aec0"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <PawPrint className="hidden sm:block w-5 h-5 text-[#facc15] rotate-12 shrink-0" />
          </div>
        </div>

        {/* 4 Visual Framed Promise Cards */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 overflow-x-auto sm:overflow-visible pb-4 pt-2 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth no-scrollbar [&::-webkit-scrollbar]:hidden snap-x snap-mandatory items-stretch scroll-pl-4 sm:scroll-pl-0"
        >
          {STATS.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.id}
                className="w-[75vw] max-w-[275px] sm:max-w-none sm:w-full shrink-0 snap-start flex flex-col"
              >
                <div
                  className="rounded-[26px] p-1.5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col h-full group shadow-[0_10px_28px_rgba(1,128,161,0.09)]"
                  style={{
                    backgroundColor: stat.cardBg,
                    border: `2px solid ${stat.borderColor}`,
                  }}
                >
                  {/* Card Inner Wrapper */}
                  <div className="rounded-[20px] overflow-hidden flex flex-col h-full">
                    {/* Top Image Half + Curved Wave + Floating Pill */}
                    <div className="relative w-full h-44 sm:h-48 shrink-0 bg-white overflow-visible">
                      <div className="relative w-full h-full overflow-hidden rounded-t-[18px]">
                        <Image
                          src={stat.image}
                          alt={stat.title}
                          fill
                          sizes="(max-width: 640px) 275px, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Top-Left Circular Icon Badge */}
                        <div
                          className="absolute top-3 left-3 z-20 w-10 h-10 rounded-full flex items-center justify-center border-2 border-white shadow-md"
                          style={{ backgroundColor: stat.iconBg, color: stat.iconColor }}
                        >
                          <Icon className="w-5 h-5 stroke-[2.2]" />
                        </div>

                        {/* Smooth Curved Wave Mask Transitioning into Lower Colored Half */}
                        <svg
                          viewBox="0 0 400 42"
                          preserveAspectRatio="none"
                          className="absolute -bottom-px left-0 right-0 w-full h-8 pointer-events-none z-10"
                          aria-hidden="true"
                        >
                          <path
                            d="M0,12 Q185,44 400,6 L400,42 L0,42 Z"
                            fill={stat.cardBg}
                          />
                        </svg>
                      </div>

                      {/* Angled White Pill Straddling the Curve */}
                      <div className="absolute -bottom-1 right-3 z-20 -rotate-3">
                        <span
                          className="inline-flex items-center px-3 py-1 rounded-full bg-white text-[9.5px] font-black uppercase tracking-wider text-[#016986] shadow-sm"
                          style={{ border: `1.5px solid ${stat.borderColor}` }}
                        >
                          {stat.pill}
                        </span>
                      </div>
                    </div>

                    {/* Lower Stat-First Section */}
                    <div
                      className="pt-5 pb-4 px-4 text-center flex-1 flex flex-col justify-between"
                      style={{ backgroundColor: stat.cardBg }}
                    >
                      <div>
                        <div
                          className="text-4xl sm:text-[2.65rem] font-black tracking-tight leading-none"
                          style={{ color: stat.numberColor }}
                        >
                          {stat.number}
                        </div>
                        <h3 className="mt-2 text-base sm:text-lg font-extrabold text-[#016986] leading-snug">
                          {stat.title}
                        </h3>
                      </div>

                      <div className="mt-3.5 pt-2.5 border-t border-[#0180a1]/15">
                        <p className="text-[11.5px] sm:text-xs text-[#0f4c5c]/80 font-semibold leading-snug">
                          {stat.tagline}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Dot Indicators */}
        <div className="flex sm:hidden justify-center items-center gap-1.5 mt-3">
          {STATS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (scrollRef.current) {
                  const cardWidth = scrollRef.current.offsetWidth * 0.78;
                  scrollRef.current.scrollTo({ left: i * cardWidth, behavior: 'smooth' });
                }
              }}
              aria-label={`Go to stat ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                activeIndex === i ? 'w-5 bg-[#0180a1]' : 'w-1.5 bg-[#0180a1]/25'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
