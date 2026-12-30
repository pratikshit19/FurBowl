import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Leaf, ShieldCheck, Utensils } from 'lucide-react';
import ScrollReveal from '@/components/common/ScrollReveal';

export default function AboutSection() {
  return (
    <section className="section-padding bg-[#fffdf2]" aria-labelledby="about-heading">
      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          {/* Left — Visual Photo Mosaic & Quote */}
          <ScrollReveal delay={0} className="order-2 lg:order-1">
            <div className="relative">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-lg border-2 border-[#fde047]/70">
                <Image
                  src="/images/home/about-dog-parent.png"
                  alt="Dog parent with happy dog"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 520px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#003a6c]/90 via-[#003a6c]/20 to-transparent flex items-end p-5 sm:p-6">
                  <blockquote className="text-white text-sm sm:text-base md:text-lg font-bold leading-snug drop-shadow">
                    &ldquo;We couldn&apos;t find packaged dog food we trusted like home-cooked food. So we made Praso.&rdquo;
                    <span className="block text-[#fef08a] text-xs font-extrabold mt-2 uppercase tracking-wider">
                      — The Praso Kitchen Team
                    </span>
                  </blockquote>
                </div>
              </div>

              {/* Colorful Stat Strip */}
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { value: '7', label: 'Fresh Recipes', bg: 'bg-[#fef9c3] border-[#fde047]' },
                  { value: '100%', label: 'Human-Grade', bg: 'bg-[#e0f5f9] border-[#98d5e7]' },
                  { value: '0%', label: 'Preservatives', bg: 'bg-white border-[#003a6c]/12' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-2xl p-3.5 sm:p-4 text-center border shadow-2xs ${stat.bg}`}
                  >
                    <div className="text-xl sm:text-2xl font-black text-[#003a6c]">{stat.value}</div>
                    <div className="text-[11px] sm:text-xs text-[#003a6c]/75 font-bold mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Right — Visual Story */}
          <ScrollReveal delay={100} className="order-1 lg:order-2">
            <div>
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/80 px-3.5 py-1 rounded-full mb-3 shadow-2xs">
                About Praso
              </span>

              <h2
                id="about-heading"
                className="text-3xl sm:text-4xl font-black text-[#016986] mb-5 leading-tight tracking-tight"
              >
                Real Food. Happy Tails. Zero Guesswork.
              </h2>

              <div className="space-y-4 text-[#003a6c]/80 leading-relaxed text-sm sm:text-base font-medium">
                <p>
                  Dogs aren&apos;t meant to live on dry brown pellets full of mystery fillers. At Praso, we cook real meats, fresh paneer, eggs, and farm vegetables into ready-to-eat 100g bowls that look and smell like real home food.
                </p>
                <p>
                  Every batch starts with ingredients clean enough for your own plate — gently steamed, sealed fresh with zero preservatives, and ready to tear and pour in seconds.
                </p>
              </div>

              {/* 3 Compact Visual Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 my-6">
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#003a6c]/10">
                  <Leaf className="w-4 h-4 text-[#0180a1] shrink-0" />
                  <span className="text-xs font-bold text-[#003a6c]">Whole Farm Cuts</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#003a6c]/10">
                  <ShieldCheck className="w-4 h-4 text-[#0180a1] shrink-0" />
                  <span className="text-xs font-bold text-[#003a6c]">No Chemical BHA</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#003a6c]/10">
                  <Utensils className="w-4 h-4 text-[#0180a1] shrink-0" />
                  <span className="text-xs font-bold text-[#003a6c]">Ready in 10 Seconds</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 bg-[#0180a1] hover:bg-[#15aec0] text-white px-6 py-3 rounded-full text-sm font-bold transition-colors shadow-sm"
                >
                  <span>Explore Fresh Meals</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/why-praso"
                  className="inline-flex items-center gap-2 bg-[#fef9c3] hover:bg-[#fef08a] border border-[#fde047] text-[#003a6c] px-6 py-3 rounded-full text-sm font-bold transition-colors"
                >
                  <span>Why Praso</span>
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
