'use client';

import Image from 'next/image';
import {
  Check,
  X,
  Leaf,
  ShieldCheck,
  Flame,
  Droplets,
  CheckCircle2,
} from 'lucide-react';

const COMPARISON_ROWS = [
  {
    standard: 'Ingredients',
    icon: Leaf,
    prasoIcon: Check,
    praso: '100% Human-Grade Meat & Veggies',
    kibble: 'Rendered Meat Meals & Fillers',
  },
  {
    standard: 'Preservatives',
    icon: ShieldCheck,
    prasoIcon: Check,
    praso: '0% Preservatives or Colours',
    kibble: 'BHA / BHT & Artificial Dyes',
  },
  {
    standard: 'Cooking',
    icon: Flame,
    prasoIcon: Flame,
    praso: 'Gentle Small-Batch Steam',
    kibble: '200°C High-Heat Extrusion',
  },
  {
    standard: 'Moisture',
    icon: Droplets,
    prasoIcon: Droplets,
    praso: '~72% Natural Hydration',
    kibble: '~8% Dehydrated Pellets',
  },
];

export default function ComparisonSection() {
  return (
    <section
      id="comparison-section"
      className="py-0 bg-transparent"
    >
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Main Rounded Teal Banner (Exact section height, borderless, separated from viewport edges) */}
        <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-r from-[#01495e] via-[#015f7a] to-[#016f8e] shadow-[0_18px_44px_rgba(1,95,122,0.22)]">
          {/* Full-Bleed Seam-Free Fresh Meal + Dog Backdrop Covering Entire Card */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
            <Image
              src="/images/home/fresh-dog-bowl.jpg"
              alt="Happy golden retriever behind fresh Praso bowl"
              fill
              sizes="(max-width: 1380px) 100vw, 1380px"
              className="object-cover -scale-x-100 object-[50%_20%] opacity-90"
            />
            <div
              className="hidden lg:block absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(1,70,90,0.97) 0%, rgba(1,73,94,0.88) 26%, rgba(1,80,102,0.14) 44%, rgba(1,95,122,0.18) 56%, rgba(1,105,134,0.84) 72%, rgba(1,105,134,0.94) 100%)',
              }}
            />
            <div
              className="lg:hidden absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(1,70,90,0.92) 0%, rgba(1,80,102,0.22) 32%, rgba(1,95,122,0.45) 50%, rgba(1,105,134,0.92) 72%, rgba(1,111,142,0.96) 100%)',
              }}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center relative z-10">
            {/* 1. LEFT COLUMN: Title & 3 Key Benefits */}
            <div className="lg:col-span-4 px-6 pt-6 pb-3 sm:px-8 sm:pt-7 lg:py-7 lg:pr-2 text-center lg:text-left">
              <span className="inline-block text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-[#016986] bg-[#fef08a] px-3.5 py-1 rounded-full mb-3 shadow-xs">
                THE HONEST DIFFERENCE
              </span>

              <h2 className="text-2xl sm:text-3xl lg:text-[2.05rem] font-black text-white tracking-tight leading-[1.12]">
                Praso Fresh Meals
                <br />
                vs. Dry Kibble
              </h2>

              <ul className="mt-3.5 sm:mt-4 space-y-1.5 inline-flex flex-col items-start text-left">
                {['Real ingredients', 'More nutrition', 'Better digestion'].map((point) => (
                  <li key={point} className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white/95">
                    <CheckCircle2 className="w-4 h-4 text-[#fef08a] shrink-0 stroke-[2.4]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 2. CENTER COLUMN: Grounded Praso Bowl */}
            <div className="lg:col-span-3 flex items-end justify-center relative pt-1 pb-0 lg:py-0 lg:self-end">
              <div className="relative w-44 h-32 sm:w-64 sm:h-44 lg:w-[270px] lg:h-[195px] drop-shadow-[0_18px_24px_rgba(0,0,0,0.5)]">
                <Image
                  src="/images/home/praso bowl.png"
                  alt="Fresh Praso meal in bowl"
                  fill
                  sizes="(max-width: 1024px) 256px, 270px"
                  className="object-contain object-bottom"
                />
              </div>
            </div>

            {/* 3. RIGHT COLUMN: Crisp White Rounded Comparison Table */}
            <div className="lg:col-span-5 p-3.5 sm:p-4 lg:py-4 lg:pr-4 lg:pl-0">
              {/* Desktop & Tablet Table Card */}
              <div className="hidden sm:block rounded-2xl bg-white overflow-hidden shadow-xl border border-white/90">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#0180a1]/12">
                      <th className="w-[27%] px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-[#016986] text-center">
                        Standard
                      </th>
                      <th className="w-[38%] px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-white bg-[#0180a1] text-center">
                        Praso Fresh Meals
                      </th>
                      <th className="w-[35%] px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-[#016986]/80 text-center">
                        Traditional Kibble
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#0180a1]/10 text-[11px] leading-snug">
                    {COMPARISON_ROWS.map((row) => {
                      const RowIcon = row.icon;
                      const PrasoIcon = row.prasoIcon;
                      return (
                        <tr key={row.standard}>
                          <td className="px-3 py-2.5 font-extrabold text-[#016986] align-middle">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full border border-[#0180a1]/30 bg-[#f3fafc] text-[#0180a1] flex items-center justify-center shrink-0">
                                <RowIcon className="w-3 h-3 stroke-[2.2]" />
                              </span>
                              <span>{row.standard}</span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 bg-[#f0fafb] border-x border-[#15aec0]/15 align-middle">
                            <div className="flex items-start gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-[#0180a1] text-white flex items-center justify-center shrink-0 mt-0.5">
                                <PrasoIcon className="w-2.5 h-2.5 stroke-[2.8]" />
                              </span>
                              <span className="font-bold text-[#016986]">
                                {row.praso}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 align-middle">
                            <div className="flex items-start gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-slate-200/80 text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                                <X className="w-2.5 h-2.5 stroke-[2.5]" />
                              </span>
                              <span className="font-medium text-[#0f4c5c]/65">
                                {row.kibble}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Unified Compact Comparison Table (< sm) */}
              <div className="sm:hidden rounded-2xl bg-white overflow-hidden shadow-xl border border-white/90">
                {/* Top 2-Column Header */}
                <div className="grid grid-cols-2 border-b border-[#0180a1]/15 text-[10px] font-black uppercase tracking-wider text-center">
                  <div className="bg-[#0180a1] text-white py-2.5 px-2">
                    Praso Fresh Meals
                  </div>
                  <div className="bg-[#f3fafc] text-[#016986]/80 py-2.5 px-2">
                    Traditional Kibble
                  </div>
                </div>

                {/* 4 Compact Rows */}
                <div className="divide-y divide-[#0180a1]/12">
                  {COMPARISON_ROWS.map((row) => {
                    const RowIcon = row.icon;
                    const PrasoIcon = row.prasoIcon;
                    return (
                      <div key={row.standard}>
                        {/* Compact Feature Strip */}
                        <div className="bg-[#fefce8]/90 px-3 py-1 flex items-center justify-center gap-1.5 border-b border-[#fde047]/40">
                          <RowIcon className="w-3 h-3 text-[#0180a1]" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#016986]">
                            {row.standard}
                          </span>
                        </div>

                        {/* Side-by-Side Values */}
                        <div className="grid grid-cols-2 divide-x divide-[#0180a1]/10 text-[11px] leading-snug">
                          <div className="p-2.5 bg-[#f0fafb]/80 flex items-start gap-1.5">
                            <span className="w-3.5 h-3.5 rounded-full bg-[#0180a1] text-white flex items-center justify-center shrink-0 mt-0.5">
                              <PrasoIcon className="w-2 h-2 stroke-[3]" />
                            </span>
                            <span className="font-bold text-[#016986]">{row.praso}</span>
                          </div>
                          <div className="p-2.5 bg-white flex items-start gap-1.5">
                            <span className="w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center shrink-0 mt-0.5">
                              <X className="w-2 h-2 stroke-[2.8]" />
                            </span>
                            <span className="font-medium text-[#0f4c5c]/65">{row.kibble}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
