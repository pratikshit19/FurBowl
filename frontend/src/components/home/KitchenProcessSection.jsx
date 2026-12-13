'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Award, Flame, PackageCheck, Scale, ArrowRight } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    pill: 'FSSAI Certified',
    pillIcon: Award,
    eyebrow: 'HUMAN-GRADE KITCHEN STANDARDS',
    title: 'Sourced Fresh Daily',
    description:
      'Every morning begins with fresh boneless meats, farm-harvested vegetables, and wholesome paneer delivered straight to our certified culinary kitchen.',
  },
  {
    num: '02',
    pill: 'Zero Extrusion',
    pillIcon: Flame,
    eyebrow: 'NUTRIENT-LOCK STEAM TECHNOLOGY',
    title: 'Gently Cooked in Small Batches',
    description:
      'We slow-cook ingredients at gentle temperatures to kill pathogens while keeping proteins tender, aromas irresistible, and vitamins intact—without synthetic sprays.',
  },
  {
    num: '03',
    pill: '7 Signature Recipes',
    pillIcon: PackageCheck,
    eyebrow: 'TEAR, POUR & WATCH TAILS WAG',
    title: 'Portioned & Delivered Ready-to-Serve',
    description:
      'Sealed in convenient 100g daily meal packs calibrated by veterinary nutritionists. No thawing hassle, no messy prep—just pure goodness in every bowl.',
  },
];

export default function KitchenProcessSection() {
  const [weight, setWeight] = useState(15);

  // Calibrated ~2.12% body weight daily fresh portioning (33 kg -> 7 packs, ~1015 kcal)
  const packsPerDay = Math.max(1, Math.round((weight * 2.12) / 10));
  const dailyKcal = packsPerDay * 145;
  const sliderPercent = ((weight - 2) / (40 - 2)) * 100;

  return (
    <section
      id="how-its-made-section"
      className="py-12 sm:py-16 lg:py-20 bg-gradient-to-b from-[#fffdf4] via-[#fefcf0] to-[#fffef9] border-b border-[#003a6c]/8"
    >
      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-12">
          <span className="inline-block text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#0180a1] mb-2">
            HOW IT&apos;S MADE
          </span>
          <h2 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-black text-[#003a6c] tracking-tight leading-tight">
            From Kitchen to Bowl in 3 Simple Steps
          </h2>
          <p className="mt-2 sm:mt-2.5 text-xs sm:text-sm md:text-base text-[#003a6c]/70 font-medium">
            Crafted with the same care you put into your own family meals.
          </p>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-7 sm:mb-9">
          {STEPS.map((step) => {
            const PillIcon = step.pillIcon;
            return (
              <div
                key={step.num}
                className="rounded-2xl bg-white border border-[#003a6c]/10 p-5 sm:p-6 shadow-[0_6px_24px_rgba(0,58,108,0.04)] hover:shadow-[0_12px_30px_rgba(1,128,161,0.09)] transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className="text-3xl sm:text-4xl font-black text-[#003a6c]/15 tracking-tight leading-none">
                      {step.num}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fef9c3]/80 border border-[#fde047]/60 text-[#003a6c] text-[11px] font-bold">
                      <PillIcon className="w-3.5 h-3.5 text-[#0180a1]" />
                      <span>{step.pill}</span>
                    </span>
                  </div>

                  <p className="text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0180a1] mb-1.5">
                    {step.eyebrow}
                  </p>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#003a6c] tracking-tight leading-snug mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#003a6c]/70 leading-relaxed font-normal">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Praso Bowl Estimator */}
        <div className="rounded-2xl bg-white border border-[#003a6c]/12 shadow-[0_8px_28px_rgba(0,58,108,0.05)] p-5 sm:p-7 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Slider Side */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0180a1] mb-2">
                <Scale className="w-3.5 h-3.5" />
                <span>QUICK PRASO BOWL ESTIMATOR</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-[#003a6c] tracking-tight mb-4">
                How much fresh food does your pup need daily?
              </h3>

              <div className="flex items-center justify-between text-xs sm:text-sm font-bold mb-2.5">
                <span className="text-[#003a6c]/80">Your Dog&apos;s Weight:</span>
                <span className="text-[#0180a1] bg-[#e2f5f9] px-2.5 py-0.5 rounded-full font-extrabold">
                  {weight} kg
                </span>
              </div>

              <div className="relative py-1">
                <input
                  type="range"
                  min={2}
                  max={40}
                  step={1}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  aria-label="Your Dog's Weight in kg"
                  className="w-full h-2.5 rounded-full appearance-none cursor-pointer accent-[#0180a1] border border-[#003a6c]/20"
                  style={{
                    background: `linear-gradient(to right, #0180a1 0%, #15aec0 ${sliderPercent}%, #f3fafc ${sliderPercent}%, #f3fafc 100%)`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-medium text-[#003a6c]/50 mt-2">
                <span>2 kg (Toy Breed)</span>
                <span className="hidden sm:inline">15 kg (Medium)</span>
                <span>40 kg (Large Breed)</span>
              </div>
            </div>

            {/* Right Recommendation Box */}
            <div className="lg:col-span-5 rounded-xl bg-gradient-to-br from-[#fffdf2] to-[#f3fafc] border border-[#003a6c]/12 p-5 sm:p-6">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#003a6c]/60 mb-1.5">
                RECOMMENDED DAILY FEEDING
              </p>

              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-[#003a6c] tracking-tight">
                  {packsPerDay} × 100g
                </span>
                <span className="text-sm sm:text-base font-extrabold text-[#0180a1]">
                  {packsPerDay === 1 ? 'Pack / Day' : 'Packs / Day'}
                </span>
              </div>

              <p className="text-xs text-[#003a6c]/65 font-medium mt-1.5 mb-4">
                Split across 2 meals • ~{dailyKcal.toLocaleString('en-IN')} kcal balanced daily energy
              </p>

              <Link
                href="/shop?tab=trial-packs"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#003a6c] hover:bg-[#0180a1] text-white text-xs sm:text-sm font-bold transition-all shadow-sm active:scale-95"
              >
                <span>Start With 7-Day Trial</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
