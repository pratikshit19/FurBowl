'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, Utensils } from 'lucide-react';

export default function WhyFurBowlSection({ asPageHero = false }) {
  const HeadingTag = asPageHero ? 'h1' : 'h2';

  return (
    <section
      id="why-furbowl-section"
      className="relative overflow-hidden bg-gradient-to-br from-[#fffdf0] via-[#fef9d7]/85 to-[#f3fafc] border-b border-[#003a6c]/10"
    >
      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 text-left">
            {/* Pill Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fef9c3] border border-[#fde047]/70 text-[#016986] text-xs font-extrabold uppercase tracking-wider mb-5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#15aec0]" />
              <span>WHY PRASO?</span>
            </div>

            {/* Headline */}
            <HeadingTag className="text-4xl sm:text-5xl lg:text-[3.4rem] font-black tracking-tight leading-[1.05] text-[#016986]">
              Fresh Food, <span className="text-[#15aec0]">Made</span>
              <br />
              <span className="inline-block bg-[#fef08a] text-[#016986] px-2.5 py-0.5 rounded-lg border border-[#fde047]/70 mt-1">the Praso Way.</span>
            </HeadingTag>

            {/* Subtitle */}
            <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-[17px] text-[#0f4c5c]/80 font-normal leading-relaxed max-w-xl">
              Every bowl is crafted with real meat, human-grade produce, and scientifically balanced nutrients — pure wellness in every bite.
            </p>

            {/* CTA Buttons */}
            <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#0180a1] hover:bg-[#15aec0] text-white font-bold text-sm transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                <span>Explore Our Meals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/shop?tab=trial-packs"
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#fef9c3] hover:bg-[#fef08a] text-[#016986] border border-[#fde047] font-bold text-sm transition-all shadow-xs active:scale-95"
              >
                <span>Try the 7-Day Trial Pack</span>
              </Link>
            </div>

            {/* 3 Trust Checkmarks */}
            <div className="mt-7 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 max-w-md text-xs sm:text-[13px] font-semibold text-[#003a6c]/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#15aec0] shrink-0" />
                <span>100% Human-Grade Kitchens</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#15aec0] shrink-0" />
                <span>Vet-Formulated Nutrition</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#15aec0] shrink-0" />
                <span>0% Preservatives</span>
              </div>
            </div>
          </div>

          {/* Right Hero Framed Card */}
          <div className="lg:col-span-6 relative pt-4 sm:pt-6 px-1 sm:px-3">
            {/* Top-Left Floating Callout Card */}
            <div className="relative sm:absolute sm:-top-1 sm:left-0 z-20 mb-3 sm:mb-0 inline-flex items-center gap-2.5 bg-white rounded-2xl px-3.5 py-2.5 shadow-[0_10px_28px_rgba(0,58,108,0.12)] border border-[#fde047]/70">
              <span className="w-8 h-8 rounded-full bg-[#fef9c3] border border-[#fde047]/70 flex items-center justify-center shrink-0">
                <Leaf className="w-4 h-4 text-[#0180a1]" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[#003a6c] leading-tight">100% Human-Grade</p>
                <p className="text-[11px] text-[#003a6c]/65 leading-tight">Zero meat meals or fillers</p>
              </div>
            </div>

            {/* Top-Right Teal Floating Badge */}
            <div className="hidden sm:flex items-center gap-2.5 absolute top-8 -right-1 lg:-right-3 z-20 bg-[#0180a1] text-white rounded-2xl px-3.5 py-2.5 shadow-[0_12px_28px_rgba(1,128,161,0.25)] border border-white/20">
              <ShieldCheck className="w-4 h-4 text-[#fef08a] shrink-0" />
              <div>
                <p className="text-xs font-extrabold leading-tight">0% Preservatives</p>
                <p className="text-[10.5px] text-white/85 leading-tight">Gently steam-cooked</p>
              </div>
            </div>

            {/* Framed Dog Image */}
            <div className="relative rounded-3xl overflow-hidden border-[6px] sm:border-[8px] border-[#fef9c3]/80 shadow-[0_20px_48px_rgba(0,58,108,0.12)] bg-[#f3fafc] aspect-[4/3]">
              <Image
                src="/images/why-praso-hero-dog.jpg"
                alt="Happy smiling dog enjoying fresh human-grade Praso nutrition"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[center_25%]"
              />

              {/* Bottom Overlay Standard Card */}
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 bg-white/95 backdrop-blur-md rounded-2xl p-3 sm:p-4 shadow-lg border border-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#e2f5f9] flex items-center justify-center shrink-0">
                    <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-[#0180a1]" />
                  </span>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0180a1]">
                      REAL BOWL STANDARD
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#003a6c] leading-snug">
                      Chicken Harvest &amp; Garden Veggies
                    </p>
                    <p className="text-[10.5px] sm:text-[11px] text-[#003a6c]/65 font-medium">
                      72% Natural Moisture • High Bio-Available Protein
                    </p>
                  </div>
                </div>
                <span className="self-start sm:self-center shrink-0 inline-flex items-center px-3 py-1 rounded-full bg-[#003a6c] text-white text-[11px] font-bold">
                  FSSAI Certified
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
