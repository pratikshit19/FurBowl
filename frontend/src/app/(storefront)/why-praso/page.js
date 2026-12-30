import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import WhyFurBowlSection from '@/components/home/WhyFurBowlSection';
import WhyFurBowl from '@/components/home/WhyFurBowl';
import ComparisonTableSection from '@/components/home/ComparisonTableSection';
import KitchenProcessSection from '@/components/home/KitchenProcessSection';
import IngredientsSection from '@/components/home/IngredientsSection';

export const metadata = {
  title: 'Why Praso | Honest Fresh Dog Food',
  description:
    'Fresh food, made the Praso way. Crafted with human-grade ingredients, real meat, vegetables, and 0% preservatives.',
};

export default function WhyPrasoPage() {
  return (
    <>
      {/* ═══ 1. WHY PRASO HERO SECTION ═══ */}
      <WhyFurBowlSection asPageHero />

      {/* ═══ 2. TRUST PILLARS ═══ */}
      <WhyFurBowl />

      {/* ═══ 3. PRASO VS DRY KIBBLE TABLE ═══ */}
      <ComparisonTableSection />

      {/* ═══ 4. 3 SIMPLE STEPS + DAILY BOWL ESTIMATOR ═══ */}
      <KitchenProcessSection />

      {/* ═══ 5. WHAT'S IN A PRASO BOWL ═══ */}
      <IngredientsSection />

      {/* ═══ 6. BOTTOM CTA ═══ */}
      <div className="section-padding bg-[#fffdf2] text-center border-t border-[#003a6c]/10">
        <div className="container-main max-w-2xl">
          <h2 className="text-3xl font-black text-[#016986] mb-4">
            Ready to Upgrade Your Dog&apos;s Bowl?
          </h2>
          <p className="text-[#0f4c5c]/80 mb-8 font-medium">
            Try our ready-to-eat packets today with Free Shipping available across India.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-[#0180a1] hover:bg-[#15aec0] text-white font-bold px-8 py-4 rounded-full transition-colors text-sm shadow-md"
          >
            <span>Shop All Fresh Meals</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </>
  );
}
