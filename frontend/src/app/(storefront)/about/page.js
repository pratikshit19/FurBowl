import Image from 'next/image';
import Link from 'next/link';
import AboutSection from '@/components/home/AboutSection';
import ScrollReveal from '@/components/common/ScrollReveal';
import { ShieldCheck, Leaf, Heart, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'About Us | Praso Pet Food',
  description:
    'Our mission at Praso is to bring real, wholesome 100% human-grade nutrition with zero preservatives to every dog in India.',
};

const VISUAL_COMMITMENTS = [
  {
    badge: '01 • Pure Ingredients',
    title: 'Real Meat & Veggies You Can See',
    desc: 'Every packet is packed with visible pieces of chicken, lamb, egg, paneer, pumpkin and carrots — never ground mystery meal.',
    image: '/images/why-furbowl/human-grade.jpg',
    icon: Leaf,
  },
  {
    badge: '02 • Zero Chemicals',
    title: 'Gentle Steam, 0% Preservatives',
    desc: 'We lock in freshness using food-safe retort steaming and airtight pouches instead of artificial preservatives or colours.',
    image: '/images/why-furbowl/no-preservatives.jpg',
    icon: ShieldCheck,
  },
  {
    badge: '03 • Everyday Joy',
    title: 'Licked Clean at Every Meal',
    desc: 'Crafted across 7 delicious non-veg, veg & broth recipes so even fussy dogs look forward to every single mealtime.',
    image: '/images/why-furbowl/fresh-ingredients.jpg',
    icon: Heart,
  },
];

export default function AboutPage() {
  return (
    <div className="bg-[#fffdf2] min-h-screen">
      {/* Lively Visual Hero */}
      <section className="bg-gradient-to-br from-[#fef9c3]/85 via-[#fffdf2] to-[#e0f5f9]/75 border-b border-[#003a6c]/10 py-10 sm:py-16">
        <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 text-center lg:text-left">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#003a6c] bg-[#fef08a] border border-[#facc15] px-3.5 py-1 rounded-full mb-3 shadow-2xs">
                Our Story &amp; Kitchen
              </span>
              <h1 className="text-3xl sm:text-5xl font-black text-[#016986] tracking-tight leading-tight mb-4">
                Fresh Food Dogs Actually Love.
              </h1>
              <p className="text-sm sm:text-lg text-[#003a6c]/75 font-medium leading-relaxed max-w-xl mx-auto lg:mx-0 mb-6">
                Born in Indian kitchens for dog parents tired of dry pellets — Praso serves real, steam-cooked meals packed with warmth and honesty.
              </p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-2.5">
                <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#003a6c]/12 text-xs font-extrabold text-[#003a6c]">
                  100% Human-Grade
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#003a6c]/12 text-xs font-extrabold text-[#003a6c]">
                  0% Preservatives
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-[#0180a1] text-xs font-extrabold text-white">
                  7 Fresh Recipes
                </span>
              </div>
            </div>

            {/* Hero Dog Photo Card */}
            <div className="lg:col-span-5">
              <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden border-2 border-[#fde047] shadow-lg bg-white">
                <Image
                  src="/images/home/hero-golden-dog.jpg"
                  alt="Happy dog enjoying fresh Praso meal"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 440px"
                />
                <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xs rounded-2xl p-3 border border-[#003a6c]/10 flex items-center gap-3 shadow-sm">
                  <div className="relative w-12 h-10 shrink-0">
                    <Image src="/images/home/praso bowl.png" alt="Praso bowl" fill className="object-contain" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-black text-[#003a6c]">Tear. Pour. Tail Wags.</p>
                    <p className="text-[11px] font-medium text-[#003a6c]/65">100g ready-to-serve pouches</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AboutSection />

      {/* Photo-First Visual Commitments */}
      <section className="section-padding bg-gradient-to-b from-[#fef9c3]/45 to-[#fffdf2] border-t border-[#003a6c]/8">
        <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#003a6c] bg-[#fef9c3] border border-[#fde047] px-3.5 py-1 rounded-full mb-2.5">
              Kitchen Standards
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-[#016986] tracking-tight">
              What Makes Every Bowl Different
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VISUAL_COMMITMENTS.map((card, i) => {
              const Icon = card.icon;
              return (
                <ScrollReveal key={card.title} delay={i * 80} className="h-full">
                  <div className="rounded-3xl bg-white border border-[#003a6c]/10 overflow-hidden shadow-sm hover:shadow-md transition-all h-full flex flex-col">
                    <div className="relative h-48 w-full overflow-hidden">
                      <Image
                        src={card.image}
                        alt={card.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#fef08a] border border-[#facc15] text-[#003a6c] text-[11px] font-black shadow-xs">
                        {card.badge}
                      </span>
                    </div>
                    <div className="p-5 sm:p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-4 h-4 text-[#0180a1] shrink-0" />
                        <h3 className="font-extrabold text-base sm:text-lg text-[#003a6c] leading-snug">
                          {card.title}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-[#003a6c]/75 leading-relaxed font-medium">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="text-center mt-10">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#0180a1] hover:bg-[#15aec0] text-white font-bold px-8 py-4 rounded-full text-sm shadow-md transition-all"
            >
              <span>Shop Fresh Dog Meals</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
