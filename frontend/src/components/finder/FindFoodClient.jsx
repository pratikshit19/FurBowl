'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Zap,
  HeartHandshake,
  Utensils,
  Sofa,
  PawPrint,
  RotateCcw,
  Star,
  ArrowRight,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { MOCKUP_RECIPES } from '@/lib/constants';
import ScrollReveal from '@/components/common/ScrollReveal';
import useAuthStore from '@/store/authStore';

const PROTEIN_OPTIONS = [
  {
    id: 'chicken',
    label: 'Fresh Chicken',
    image: '/images/ingredients/transparent/chicken_clean.png',
    alt: 'Fresh chicken pieces',
    desc: 'Light, tender & loved by almost every dog',
    highlight: 'Most Popular',
  },
  {
    id: 'egg',
    label: 'Farm Egg',
    image: '/images/ingredients/transparent/egg_clean.png',
    alt: 'Farm fresh egg',
    desc: 'Soft whole protein for shiny coats & energy',
    highlight: 'Coat & Energy',
  },
  {
    id: 'lamb',
    label: 'Tender Lamb',
    image: '/images/ingredients/transparent/lamb_clean.png',
    alt: 'Tender lamb cuts',
    desc: 'Rich savoury taste great for fussy eaters',
    highlight: 'Hearty Taste',
  },
  {
    id: 'paneer',
    label: 'Fresh Paneer',
    image: '/images/ingredients/transparent/paneer_clean.png',
    alt: 'Fresh cottage cheese paneer cubes',
    desc: '100% vegetarian, soft & gentle on the tummy',
    highlight: '100% Veg',
  },
];

const VIBE_OPTIONS = [
  {
    id: 'zoomies',
    label: 'Playful & Always Moving',
    icon: Zap,
    desc: 'Loves runs, fetch and long outdoor walks',
    tag: 'Extra Energy',
  },
  {
    id: 'tummy',
    label: 'Sensitive Tummy',
    icon: HeartHandshake,
    desc: 'Does best with simple, light & gentle meals',
    tag: 'Easy to Digest',
  },
  {
    id: 'picky',
    label: 'Fussy Eater',
    icon: Utensils,
    desc: 'Sniffs dry food and walks away unless it smells fresh',
    tag: 'Rich Flavour',
  },
  {
    id: 'chill',
    label: 'Calm & Easygoing',
    icon: Sofa,
    desc: 'Relaxed indoor days or senior pups needing light care',
    tag: 'Everyday Balance',
  },
];

export default function FindFoodPage() {
  const { user } = useAuthStore();
  const [step, setStep] = useState(1);
  const [selectedProtein, setSelectedProtein] = useState('chicken');
  const [selectedVibe, setSelectedVibe] = useState('zoomies');

  const activeDogName = user?.dogName?.trim() || null;
  const dogDisplayName = activeDogName || 'Your Dog';

  const getResults = () => {
    if (selectedProtein === 'chicken') {
      const preferRice = selectedVibe === 'tummy' || selectedVibe === 'chill';
      return {
        title: `Great Chicken Picks for ${dogDisplayName}`,
        desc: preferRice
          ? `Soft steamed chicken with comforting rice & garden veggies — gentle on the stomach and zero artificial preservatives.`
          : `Wholesome real chicken breast & organs cooked with sweet potato, pumpkin & carrots for happy energy.`,
        topMatch: MOCKUP_RECIPES.find((r) => r.id === (preferRice ? 'chicken-rice-vegetables' : 'chicken-vegetables')),
        secondMatch: MOCKUP_RECIPES.find((r) => r.id === (preferRice ? 'chicken-vegetables' : 'chicken-rice-vegetables')),
        wildCard: MOCKUP_RECIPES.find((r) => r.id === 'chicken-broth'),
      };
    }
    if (selectedProtein === 'lamb') {
      return {
        title: `Rich & Hearty Picks for ${dogDisplayName}`,
        desc: `Warm, slow-cooked lamb with lentils and carrots — full of natural aroma even fussy dogs can’t resist.`,
        topMatch: MOCKUP_RECIPES.find((r) => r.id === 'lamb-lentils'),
        secondMatch: MOCKUP_RECIPES.find((r) => r.id === 'chicken-vegetables'),
        wildCard: MOCKUP_RECIPES.find((r) => r.id === 'chicken-broth'),
      };
    }
    if (selectedProtein === 'egg') {
      return {
        title: `Egg & Veggie Picks for ${dogDisplayName}`,
        desc: `Real whole eggs with steamed rice and garden vegetables — easy to digest and great for shiny fur.`,
        topMatch: MOCKUP_RECIPES.find((r) => r.id === 'egg-superfood'),
        secondMatch: MOCKUP_RECIPES.find((r) => r.id === 'paneer-vegetables'),
        wildCard: MOCKUP_RECIPES.find((r) => r.id === 'chicken-broth'),
      };
    }
    const highVeg = selectedVibe === 'zoomies';
    return {
      title: `Fresh Paneer Picks for ${dogDisplayName}`,
      desc: `100% vegetarian meals crafted with soft fresh paneer, moong dal, pumpkin and crunchy garden greens.`,
      topMatch: MOCKUP_RECIPES.find((r) => r.id === (highVeg ? 'paneer-delight' : 'paneer-vegetables')),
      secondMatch: MOCKUP_RECIPES.find((r) => r.id === (highVeg ? 'paneer-vegetables' : 'paneer-delight')),
      wildCard: MOCKUP_RECIPES.find((r) => r.id === 'egg-superfood'),
    };
  };

  const results = getResults();

  return (
    <div className="pt-8 pb-16 sm:pt-10 sm:pb-20 bg-[#fffdf2] min-h-[78vh]">
      <div className="container-main max-w-5xl mx-auto px-4 sm:px-6">
        {/* Soothing Header */}
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-9">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/80 px-3.5 py-1 rounded-full mb-3 shadow-2xs">
            <PawPrint className="w-3.5 h-3.5 text-[#0180a1]" />
            <span>Praso Meal Finder</span>
          </span>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#016986] tracking-tight mb-2.5 leading-tight">
            {step === 3
              ? `Here’s What ${dogDisplayName} Will Love`
              : `Find the Right Fresh Meal for ${activeDogName || 'Your Dog'}`}
          </h1>

          <p className="text-sm sm:text-base text-[#003a6c]/70 font-medium leading-relaxed max-w-lg mx-auto">
            {step === 3
              ? 'Made with 100% human-grade ingredients & zero preservatives — ready to tear, pour and serve.'
              : 'Just two quick picks and we’ll point you to the bowls that fit their taste and tummy.'}
          </p>
        </div>

        {/* Calm Step Pills */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 mb-7 sm:mb-9 flex-wrap">
          {[
            { num: 1, label: 'Favourite Food' },
            { num: 2, label: 'Daily Routine' },
            { num: 3, label: 'Your Picks' },
          ].map((s, idx) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div key={s.num} className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0180a1] text-white shadow-sm'
                      : done
                      ? 'bg-[#fef9c3] border border-[#fde047] text-[#016986]'
                      : 'bg-white border border-[#0180a1]/20 text-[#016986]/75 hover:bg-[#fefce8]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      active
                        ? 'bg-[#fef08a] text-[#003a6c]'
                        : done
                        ? 'bg-[#0180a1] text-white'
                        : 'bg-[#003a6c]/10 text-[#003a6c]'
                    }`}
                  >
                    {done ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>
                {idx < 2 && <span className="text-[#003a6c]/20 font-bold hidden sm:inline">—</span>}
              </div>
            );
          })}
        </div>

        {/* Step 1 & 2 Card */}
        {step < 3 && (
          <ScrollReveal delay={0}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl border border-[#003a6c]/10 p-6 sm:p-10 shadow-[0_12px_36px_rgba(0,58,108,0.05)]">
              <div className="lg:col-span-7">
                {step === 1 ? (
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#003a6c] mb-1.5">
                      Which flavour gets their tail wagging?
                    </h2>
                    <p className="text-xs sm:text-sm text-[#003a6c]/65 mb-6 font-medium">
                      Pick the ingredient {activeDogName || 'your pup'} enjoys most at mealtime.
                    </p>

                    <div className="grid grid-cols-2 gap-3.5 mb-7">
                      {PROTEIN_OPTIONS.map((item) => {
                        const isSelected = selectedProtein === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedProtein(item.id)}
                            className={`group relative flex flex-col items-center text-center p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? 'bg-[#fefce8] border-[#0180a1] shadow-md'
                                : 'bg-[#fffef9] border-[#003a6c]/10 hover:border-[#0180a1]/45 hover:bg-[#fefce8]/50'
                            }`}
                          >
                            <div
                              className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'bg-[#0180a1] text-white opacity-100'
                                  : 'border border-[#003a6c]/20 text-transparent opacity-0 group-hover:opacity-40'
                              }`}
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>

                            <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-2.5 flex items-center justify-center">
                              <div
                                className={`absolute inset-0 rounded-full transition-colors ${
                                  isSelected ? 'bg-[#fef08a]/70' : 'bg-[#f3fafc]'
                                }`}
                              />
                              <Image
                                src={item.image}
                                alt={item.alt}
                                fill
                                className="object-contain p-2 relative z-10 transition-transform duration-300 group-hover:scale-105"
                                sizes="80px"
                              />
                            </div>

                            <span className="font-extrabold text-sm text-[#003a6c] leading-tight">
                              {item.label}
                            </span>
                            <span className="text-[11px] text-[#003a6c]/65 font-medium mt-1 leading-snug">
                              {item.desc}
                            </span>
                            <span
                              className={`mt-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                isSelected
                                  ? 'bg-[#fef08a] text-[#003a6c]'
                                  : 'bg-[#003a6c]/5 text-[#003a6c]/65'
                              }`}
                            >
                              {item.highlight}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="bg-[#0180a1] hover:bg-[#15aec0] active:scale-95 text-white font-bold text-sm px-8 py-3.5 rounded-full shadow-sm transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#003a6c] mb-1.5">
                      What best describes {activeDogName || 'your dog'}?
                    </h2>
                    <p className="text-xs sm:text-sm text-[#003a6c]/65 mb-6 font-medium">
                      This helps us pick between lighter rice bowls and richer stews.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-7">
                      {VIBE_OPTIONS.map((vibe) => {
                        const isSelected = selectedVibe === vibe.id;
                        const Icon = vibe.icon;
                        return (
                          <button
                            key={vibe.id}
                            type="button"
                            onClick={() => setSelectedVibe(vibe.id)}
                            className={`group relative flex items-start gap-3.5 p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? 'bg-[#fefce8] border-[#0180a1] shadow-md'
                                : 'bg-[#fffef9] border-[#003a6c]/10 hover:border-[#0180a1]/45'
                            }`}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#0180a1] text-[#fef08a]'
                                  : 'bg-[#fef9c3] text-[#003a6c]'
                              }`}
                            >
                              <Icon className="w-5 h-5 stroke-[2.2]" />
                            </div>
                            <div className="flex-1 min-w-0 pr-5">
                              <div className="font-extrabold text-sm text-[#003a6c]">{vibe.label}</div>
                              <div className="text-[11px] text-[#003a6c]/65 mt-0.5 leading-snug">{vibe.desc}</div>
                              <span
                                className={`inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isSelected
                                    ? 'bg-[#fef08a] text-[#003a6c]'
                                    : 'bg-[#003a6c]/5 text-[#003a6c]/65'
                                }`}
                              >
                                {vibe.tag}
                              </span>
                            </div>

                            <div
                              className={`absolute top-3.5 right-3.5 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'bg-[#0180a1] text-white opacity-100'
                                  : 'border border-[#003a6c]/20 text-transparent opacity-0'
                              }`}
                            >
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="bg-[#fffdf2] border border-[#003a6c]/15 hover:bg-[#fef9c3] text-[#003a6c] font-bold text-sm px-5 py-3.5 rounded-full transition-all inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4 shrink-0" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="bg-[#0180a1] hover:bg-[#15aec0] active:scale-95 text-white font-bold text-sm px-8 py-3.5 rounded-full shadow-sm transition-all inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>Show Recommended Meals</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Calm Friendly Dog Illustration / Photo */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="relative w-56 sm:w-68 aspect-square flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#fef08a]/55 via-[#fef9c3]/70 to-[#e0f5f9] scale-105" />
                  <Image
                    src="/images/home/quiz-border-collie.jpg"
                    alt="Happy smiling dog"
                    fill
                    className="object-cover rounded-full p-2.5 relative z-10 shadow-md"
                  />
                </div>
                <p className="mt-3 text-xs font-bold text-[#003a6c]/60 text-center">
                  100% Human-Grade • Zero Preservatives
                </p>
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* Step 3: Warm Visual Result */}
        {step === 3 && (
          <ScrollReveal delay={0}>
            <div className="bg-white rounded-3xl border border-[#003a6c]/10 p-6 sm:p-10 shadow-[0_12px_36px_rgba(0,58,108,0.05)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left Summary */}
                <div className="lg:col-span-4 flex flex-col items-center lg:items-start text-center lg:text-left">
                  <div className="relative w-28 h-28 mb-4">
                    <Image
                      src="/images/home/bruno-passport-dog.jpg"
                      alt={activeDogName || 'Happy dog'}
                      fill
                      className="object-cover rounded-full border-4 border-[#fef08a] shadow-md"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-[#0180a1] text-white rounded-full p-1.5 shadow flex items-center justify-center">
                      <PawPrint className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#003a6c] bg-[#fef9c3] border border-[#fde047] px-3 py-1 rounded-full mb-2.5">
                    Tailored Match
                  </span>

                  <h2 className="text-2xl sm:text-3xl font-black text-[#003a6c] tracking-tight mb-2">
                    {results.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#003a6c]/70 leading-relaxed mb-6 font-medium">
                    {results.desc}
                  </p>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-[#0180a1] hover:text-[#003a6c] inline-flex items-center gap-1.5 cursor-pointer bg-[#f3fafc] px-4 py-2 rounded-full border border-[#0180a1]/20"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Start Over</span>
                  </button>
                </div>

                {/* Center Best Match Card */}
                <div className="lg:col-span-5">
                  {results.topMatch && (
                    <div className="bg-[#fefce8] rounded-2xl border-2 border-[#0180a1]/35 p-5 shadow-md relative overflow-hidden group hover:border-[#0180a1] transition-all">
                      <div className="flex items-center justify-between mb-3">
                        <span className="bg-[#0180a1] text-white text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-[#fef08a] text-[#fef08a] shrink-0" />
                          <span>Best Match</span>
                        </span>
                        <span className="text-sm font-black text-[#0180a1]">From ₹{results.topMatch.price}</span>
                      </div>

                      <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden mb-3 bg-white flex items-center justify-center p-3 border border-[#003a6c]/8">
                        <Image
                          src={results.topMatch.image}
                          alt={results.topMatch.name}
                          fill
                          className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <h3 className="text-xl sm:text-2xl font-black text-[#003a6c] mb-1">
                        {results.topMatch.name}
                      </h3>
                      <p className="text-xs text-[#003a6c]/70 mb-4 font-medium">
                        {results.topMatch.tags}
                      </p>

                      <Link
                        href={`/shop/${results.topMatch.slug}`}
                        className="w-full bg-[#0180a1] hover:bg-[#15aec0] text-white font-bold text-sm py-3 rounded-xl transition-all shadow-sm inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Choose Pack &amp; Order</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </Link>
                    </div>
                  )}
                </div>

                {/* Right Helpful Pairings */}
                <div className="lg:col-span-3 flex flex-col gap-3">
                  <span className="text-[11px] font-extrabold text-[#003a6c]/55 uppercase tracking-wider">
                    Also Great With It
                  </span>

                  {[
                    { recipe: results.secondMatch, tag: 'Great Alternative' },
                    { recipe: results.wildCard, tag: 'Tasty Meal Topper' },
                  ]
                    .filter((x) => Boolean(x.recipe))
                    .map(({ recipe, tag }) => (
                      <Link
                        key={recipe.slug}
                        href={`/shop/${recipe.slug}`}
                        className="bg-[#fffef7] rounded-xl border border-[#003a6c]/10 p-3 flex items-center gap-3 hover:border-[#0180a1] hover:shadow-sm transition-all group"
                      >
                        <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-white border border-[#003a6c]/8 p-1">
                          <Image
                            src={recipe.image}
                            alt={recipe.name}
                            fill
                            className="object-contain p-0.5"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-extrabold text-[#0180a1] uppercase">{tag}</div>
                          <div className="text-xs font-bold text-[#003a6c] truncate">{recipe.name}</div>
                          <div className="text-[11px] font-semibold text-[#003a6c]/55">From ₹{recipe.price}</div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#0180a1] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          </ScrollReveal>
        )}
      </div>
    </div>
  );
}
