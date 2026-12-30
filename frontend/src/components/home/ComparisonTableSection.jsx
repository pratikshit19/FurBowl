'use client';

import { Check, X, ShieldCheck, Leaf } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    standard: 'Ingredients',
    praso: '100% Human-Grade Meat & Veggies',
    kibble: 'Rendered Meat Meals & Fillers',
  },
  {
    standard: 'Preservatives',
    praso: '0% Preservatives or Colours',
    kibble: 'BHA / BHT & Artificial Dyes',
  },
  {
    standard: 'Cooking',
    praso: 'Gentle Small-Batch Steam',
    kibble: '200°C High-Heat Extrusion',
  },
  {
    standard: 'Moisture',
    praso: '~72% Natural Hydration',
    kibble: '~8% Dehydrated Pellets',
  },
];

export default function ComparisonTableSection({ onDarkBg = false }) {
  return (
    <div className={onDarkBg ? 'relative z-20 py-8 sm:py-10 lg:py-12' : 'bg-white py-10 sm:py-14'}>
      <div className="w-full max-w-2xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-5 sm:mb-6">
          <span
            className={`inline-block text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.18em] px-3 py-0.5 rounded-full mb-2 ${
              onDarkBg
                ? 'bg-[#fef9c3] text-[#003a6c] shadow-sm'
                : 'text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/65'
            }`}
          >
            THE HONEST DIFFERENCE
          </span>
          <h2
            className={`text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight ${
              onDarkBg ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]' : 'text-[#003a6c]'
            }`}
          >
            Praso Fresh Meals vs. Dry Kibble
          </h2>

          {/* Prominent Visual USP Badges */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fef9c3] text-[#003a6c] border border-[#fde047]/80 text-[11px] sm:text-xs font-extrabold shadow-xs">
              <Leaf className="w-3.5 h-3.5 text-[#0180a1]" />
              <span>100% Human-Grade</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fef9c3] text-[#003a6c] border border-[#fde047]/80 text-[11px] sm:text-xs font-extrabold shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0180a1]" />
              <span>0% Preservatives</span>
            </span>
          </div>
        </div>

        {/* Desktop & Tablet Structured Table */}
        <div
          className={`hidden md:block rounded-xl overflow-hidden ${
            onDarkBg
              ? 'border border-white/55 bg-white/90 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.35)]'
              : 'border border-[#003a6c]/12 bg-white shadow-[0_10px_30px_rgba(0,58,108,0.08)]'
          }`}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="w-[24%] bg-[#016986] text-white text-[11px] font-extrabold uppercase tracking-wider px-4 py-3">
                  Standard
                </th>
                <th className="w-[39%] bg-[#15aec0] text-white text-[11px] font-extrabold uppercase tracking-wider px-4 py-3">
                  Praso Fresh Meals
                </th>
                <th className="w-[37%] bg-[#016986]/85 text-white/95 text-[11px] font-extrabold uppercase tracking-wider px-4 py-3">
                  Traditional Kibble
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#003a6c]/10 text-xs">
              {COMPARISON_ROWS.map((row, idx) => (
                <tr key={row.standard} className={idx % 2 === 1 ? 'bg-[#fffdf2]/90' : 'bg-white/85'}>
                  <td className="px-4 py-3 font-bold text-[#003a6c] align-middle">
                    {row.standard}
                  </td>
                  <td className="px-4 py-3 bg-[#f0fafb]/90 border-x border-[#15aec0]/15 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-[#0180a1] text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span className="text-[#003a6c] font-semibold leading-snug">
                        {row.praso}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full bg-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                        <X className="w-2.5 h-2.5 stroke-[2.5]" />
                      </span>
                      <span className="text-[#003a6c]/65 font-normal leading-snug">
                        {row.kibble}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Responsive Comparison Cards (< md) */}
        <div className="md:hidden space-y-2">
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.standard}
              className={`rounded-xl overflow-hidden ${
                onDarkBg
                  ? 'border border-white/55 bg-white/92 backdrop-blur-md shadow-md'
                  : 'border border-[#003a6c]/12 bg-white shadow-xs'
              }`}
            >
              <div className="bg-[#0180a1] text-white px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider">
                {row.standard}
              </div>
              <div className="p-2.5 bg-[#f0fafb]/95 border-b border-[#15aec0]/15 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-[#0180a1] text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
                <p className="text-[11px] font-semibold text-[#003a6c] leading-snug">
                  <span className="text-[#0180a1] font-extrabold uppercase text-[9px] mr-1.5">Praso:</span>
                  {row.praso}
                </p>
              </div>
              <div className="p-2.5 bg-[#fffdf5]/95 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                  <X className="w-2.5 h-2.5 stroke-[2.5]" />
                </span>
                <p className="text-[11px] text-[#003a6c]/65 leading-snug">
                  <span className="text-slate-400 font-bold uppercase text-[9px] mr-1.5">Kibble:</span>
                  {row.kibble}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
