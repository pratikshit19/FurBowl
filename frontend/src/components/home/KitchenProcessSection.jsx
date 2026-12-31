'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Award,
  Flame,
  PackageCheck,
  ArrowRight,
  ShieldCheck,
  Leaf,
  ChevronRight,
  PawPrint,
} from 'lucide-react';

const CYCLE_MS = 3800;

const STEPS = [
  {
    id: 1,
    pill: '100% HUMAN-GRADE',
    icon: Leaf,
    title: 'Fresh Whole Ingredients',
    detail: 'Real farm chicken, pasture lamb, whole eggs, garden veggies & pumpkin — zero meat meals or fillers.',
    image: '/images/why-furbowl/human-grade.jpg',
    imageAlt: '100% Human-Grade fresh whole ingredients',
    cardBg: '#f4fafc',
    borderColor: '#98d5e7',
    badgeBg: '#0180a1',
    outerShape: 'rounded-[28px] rounded-tl-[50px] rounded-br-[48px]',
    innerShape: 'rounded-[22px] rounded-tl-[44px] rounded-br-[42px]',
    inactiveTilt: '-rotate-[0.7deg]',
  },
  {
    id: 2,
    pill: '0% PRESERVATIVES',
    icon: Flame,
    title: 'Gently Steam-Cooked',
    detail: 'Slow small-batch steaming locks in natural flavour, digestibility and nutrients without chemical preservatives.',
    image: '/images/why-furbowl/no-preservatives.jpg',
    imageAlt: 'Gently steam-cooked with 0% preservatives',
    cardBg: '#e0f5f9',
    borderColor: '#7dd3e8',
    badgeBg: '#0180a1',
    outerShape: 'rounded-[30px] rounded-tr-[52px] rounded-bl-[46px]',
    innerShape: 'rounded-[24px] rounded-tr-[46px] rounded-bl-[40px]',
    inactiveTilt: 'rotate-[0.7deg]',
  },
  {
    id: 3,
    pill: 'TEAR & POUR',
    icon: PackageCheck,
    title: 'Sealed Ready-to-Serve',
    detail: 'Retort-sealed in handy 100g packets. No fridge needed before opening — simply tear, pour & serve.',
    image: '/images/products/bundles/bundle-x7.png',
    imageAlt: 'Praso 100g ready-to-serve packs',
    isContain: true,
    cardBg: '#f4fafc',
    borderColor: '#98d5e7',
    badgeBg: '#0180a1',
    outerShape: 'rounded-[28px] rounded-bl-[50px] rounded-tr-[48px]',
    innerShape: 'rounded-[22px] rounded-bl-[44px] rounded-tr-[42px]',
    inactiveTilt: '-rotate-[0.5deg]',
  },
];

export default function KitchenProcessSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  // Auto-cycle steps 1 -> 2 -> 3 -> repeat (resets timer if user taps a card)
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
    }, CYCLE_MS);
    return () => clearInterval(timer);
  }, [activeIndex]);

  return (
    <section
      id="how-its-made-section"
      className="py-12 sm:py-16 lg:py-20 relative overflow-hidden bg-white border-b border-[#0180a1]/10"
    >
      {/* Subtle Organic Corner Curves */}
      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="hidden sm:block absolute -top-8 -left-10 w-52 h-52 pointer-events-none opacity-40"
        aria-hidden="true"
      >
        <path
          d="M0,0 L160,0 C145,68 105,118 42,138 C18,146 0,148 0,148 Z"
          fill="#e0f5f9"
        />
      </svg>

      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="hidden sm:block absolute -bottom-8 -right-10 w-52 h-52 pointer-events-none opacity-45"
        aria-hidden="true"
      >
        <path
          d="M220,220 L55,220 C75,145 115,100 185,78 C205,72 220,70 220,70 Z"
          fill="#e6f5fa"
        />
      </svg>

      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header Matching Praso Promise Styling */}
        <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-12 px-2">
          <div className="inline-flex items-center text-[10.5px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#016986] bg-[#fef9c3] border border-[#fde047] px-4 py-1 rounded-full mb-3 shadow-2xs">
            <span>HOW IT&apos;S MADE</span>
          </div>

          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <PawPrint className="hidden sm:block w-5 h-5 text-[#15aec0]/55 -rotate-12 shrink-0" />
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-[#016986] tracking-tight leading-tight">
              Kitchen to Bowl in{' '}
              <span className="relative inline-block text-[#0180a1]">
                <span>3 Steps</span>
                <svg
                  viewBox="0 0 180 16"
                  fill="none"
                  className="absolute -bottom-2 left-0 w-full h-3.5 pointer-events-none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10 Q90 2 177 9"
                    stroke="#facc15"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M20 14 Q92 9 162 13"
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

        {/* 3-Step Auto-Cycling Funky Framed Accordion Gallery */}
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 lg:h-[275px]">
          {STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isActive = activeIndex === idx;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-expanded={isActive}
                style={{
                  backgroundColor: step.cardBg,
                  border: `2px solid ${step.borderColor}`,
                }}
                className={`text-left ${step.outerShape} p-1.5 transition-all duration-500 ease-out flex flex-col cursor-pointer relative overflow-hidden ${
                  isActive
                    ? 'lg:flex-[2.45] shadow-[0_14px_34px_rgba(1,128,161,0.13)] rotate-0'
                    : `lg:flex-[1] shadow-[0_8px_22px_rgba(1,128,161,0.06)] ${step.inactiveTilt}`
                }`}
              >
                <div
                  className={`${step.innerShape} p-4 sm:p-5 flex flex-col h-full justify-between gap-3 relative overflow-hidden ${
                    isActive ? 'bg-white/95' : 'bg-white/60 hover:bg-white/85'
                  }`}
                >
                  {/* Top Row: Big Step Number Circle + Angled Pill */}
                  <div className="flex items-center justify-between gap-2 relative z-10">
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full text-2xl sm:text-3xl font-black leading-none transition-all shrink-0 border-2 border-white shadow-sm ${
                        isActive
                          ? 'bg-[#0180a1] text-white scale-105'
                          : 'bg-[#fef08a] text-[#016986]'
                      }`}
                    >
                      {step.id}
                    </span>

                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#016986] shadow-xs -rotate-2 shrink-0"
                      style={{ border: `1.5px solid ${step.borderColor}` }}
                    >
                      <StepIcon className="w-3 h-3 text-[#0180a1]" />
                      <span>{step.pill}</span>
                    </span>
                  </div>

                  {/* Active Content Body */}
                  {isActive ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto relative z-10">
                      {/* Step Text Focus */}
                      <div className="sm:col-span-7 space-y-1.5">
                        <h3 className="text-xl sm:text-2xl font-black text-[#016986] tracking-tight leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#0f4c5c]/80 font-medium leading-relaxed">
                          {step.detail}
                        </p>
                      </div>

                      {/* Framed Supporting Thumbnail with Organic Funky Corners */}
                      <div
                        className="sm:col-span-5 relative h-32 sm:h-36 rounded-[22px] rounded-tr-[42px] rounded-bl-[38px] overflow-hidden shadow-xs"
                        style={{
                          backgroundColor: step.cardBg,
                          border: `2px solid ${step.borderColor}`,
                        }}
                      >
                        <Image
                          src={step.image}
                          alt={step.imageAlt}
                          fill
                          sizes="(max-width: 768px) 100vw, 240px"
                          className={step.isContain ? 'object-contain p-2.5' : 'object-cover'}
                        />
                        <svg
                          viewBox="0 0 300 28"
                          preserveAspectRatio="none"
                          className="absolute -bottom-px left-0 right-0 w-full h-5 pointer-events-none"
                          aria-hidden="true"
                        >
                          <path
                            d="M0,14 Q150,30 300,6 L300,28 L0,28 Z"
                            fill={step.cardBg}
                          />
                        </svg>
                      </div>
                    </div>
                  ) : (
                    /* Collapsed Step Card */
                    <div className="my-auto py-2 lg:py-4 flex lg:flex-col items-center lg:items-start justify-between gap-2 relative z-10">
                      <h3 className="text-base sm:text-lg lg:text-xl font-black text-[#016986] tracking-tight leading-snug">
                        {step.title}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0180a1]">
                        <span>View step</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  )}

                  {/* Decorative Soft Curved Bottom Wave on Collapsed Cards */}
                  {!isActive && (
                    <svg
                      viewBox="0 0 400 32"
                      preserveAspectRatio="none"
                      className="hidden lg:block absolute -bottom-px left-0 right-0 w-full h-6 pointer-events-none"
                      aria-hidden="true"
                    >
                      <path
                        d="M0,18 Q200,0 400,20 L400,32 L0,32 Z"
                        fill={step.cardBg}
                      />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom USP Strip & CTA */}
        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-4 py-2 rounded-full bg-[#fef9c3] border border-[#fde047] text-[#016986] text-xs font-extrabold shadow-2xs">
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#0180a1]" />
              <span>FSSAI Certified</span>
            </span>
            <span className="text-[#0180a1]/30">•</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0180a1]" />
              <span>100% Human-Grade &amp; 0% Preservatives</span>
            </span>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs sm:text-sm font-bold transition-all shadow-sm active:scale-95"
          >
            <span>Explore Our Meals</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
