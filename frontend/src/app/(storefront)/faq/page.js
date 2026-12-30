import Image from 'next/image';
import ComprehensiveFAQSection from '@/components/faq/ComprehensiveFAQSection';

export const metadata = {
  title: 'Frequently Asked Questions | Praso',
  description: 'Answers to common questions about Praso dog food, ingredients, feeding, packs, and delivery.',
};

export default function FAQPage() {
  return (
    <div className="bg-[#fffdf2] min-h-screen">
      {/* Lively Visual Header Banner */}
      <div className="bg-gradient-to-br from-[#fef9c3]/85 via-[#fffdf2] to-[#e0f5f9]/85 border-b border-[#003a6c]/10 py-10 sm:py-14">
        <div className="container-main max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 text-center md:text-left">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#003a6c] bg-[#fef08a] border border-[#facc15] px-3.5 py-1 rounded-full mb-3 shadow-2xs">
                Got Questions?
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#016986] tracking-tight mb-3">
                Frequently Asked Questions
              </h1>
              <p className="text-[#003a6c]/75 text-sm sm:text-base font-medium max-w-xl mx-auto md:mx-0">
                Quick, honest answers about our fresh meals, ingredients, packs of 6 / 10 / 14, and pantry storage.
              </p>
            </div>

            <div className="md:col-span-4 flex justify-center">
              <div className="relative w-48 h-40 sm:w-56 sm:h-44 rounded-3xl overflow-hidden bg-white border-2 border-[#fde047] shadow-md">
                <Image
                  src="/images/home/puppy-trial-tasting.jpg"
                  alt="Curious happy puppy"
                  fill
                  className="object-cover"
                  sizes="240px"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ComprehensiveFAQSection />
    </div>
  );
}
