'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  HelpCircle,
  ChevronDown,
  MessageCircle,
  Info,
  Leaf,
  Package,
  ShieldCheck,
} from 'lucide-react';
import ScrollReveal from '@/components/common/ScrollReveal';

export const FAQ_CATEGORIES = [
  {
    id: 'about',
    label: 'About Praso',
    badge: 'ABOUT PRASO',
    icon: Info,
    image: '/images/why-furbowl/human-grade.jpg',
    description: '100% human-grade fresh meals compared to dry kibble.',
    faqs: [
      {
        id: 'about-1',
        question: 'What is Praso fresh dog food?',
        answer:
          'Praso is 100% human-grade, ready-to-eat fresh dog food gently steam-cooked with real whole meats, paneer, eggs, fresh farm vegetables, and superfoods. Each meal contains 0% preservatives and is sealed fresh in easy 100g packets.',
      },
      {
        id: 'about-2',
        question: 'How is Praso different from regular dry kibble?',
        answer:
          'Commercial dry kibble is heavily processed at high heat (~200°C) with fillers and artificial preservatives. Praso is gently steamed using identifiable whole foods so your dog gets natural moisture (~72%), better digestion, firmer stools, and a shinier coat.',
      },
      {
        id: 'about-3',
        question: 'Is Praso good for everyday feeding?',
        answer:
          'Yes! Praso recipes are balanced for everyday nutrition across puppies, adults, and senior dogs. Serve it as a full daily meal or mix it over regular food as a fresh topper.',
      },
    ],
  },
  {
    id: 'ingredients',
    label: 'Ingredients & Recipes',
    badge: 'INGREDIENTS & RECIPES',
    icon: Leaf,
    image: '/images/why-furbowl/fresh-ingredients.jpg',
    description: '7 fresh meat, egg, vegetarian paneer & broth recipes.',
    faqs: [
      {
        id: 'ing-1',
        question: 'What ingredients do you use?',
        answer:
          'We use clean human-grade ingredients: real chicken, pasture lamb, farm eggs, fresh paneer, moong dal, pumpkin, carrots, green peas, sweet potato, steamed rice, flaxseed, and gentle canine vitamins & minerals.',
      },
      {
        id: 'ing-2',
        question: 'Which recipes can I choose from?',
        answer:
          'We offer 7 fresh recipes: Chicken Harvest, Chicken Rice Feast, Egg & Rice Feast, Lamb & Lentil, Paneer Rice Feast, Paneer Delight (100% Veg), plus our slow-simmered Chicken Broth.',
      },
      {
        id: 'ing-3',
        question: 'Are there vegetarian options?',
        answer:
          'Yes! Our Paneer Rice Feast, Paneer Delight (packed with 20% fresh paneer & moong dal), and Egg & Rice Feast are crafted specifically for vegetarian and eggitarian homes.',
      },
    ],
  },
  {
    id: 'packs',
    label: 'Packs & Shipping',
    badge: 'PACKS & SHIPPING',
    icon: Package,
    image: '/images/products/bundles/bundle-x7.png',
    isContain: true,
    description: 'Pack of 1, 6, 10 & 14 bundles with up to 40% OFF.',
    faqs: [
      {
        id: 'packs-1',
        question: 'What pack sizes are available?',
        answer:
          'You can order single 100g packs, 7-day curated trial boxes, or Value Bundles in Pack of 6 (33% OFF), Pack of 10 (38% OFF), and Pack of 14 (40% OFF).',
      },
      {
        id: 'packs-2',
        question: 'Do you offer free shipping?',
        answer:
          'Yes! Free Shipping is available on eligible orders across India and applied automatically at checkout.',
      },
      {
        id: 'packs-3',
        question: 'Can I mix different flavours?',
        answer:
          'Absolutely! Our Trial Packs blend multiple chicken, lamb, egg, and paneer recipes so your pup gets tasty variety without tummy upset.',
      },
    ],
  },
  {
    id: 'feeding',
    label: 'Feeding & Storage',
    badge: 'FEEDING & STORAGE',
    icon: ShieldCheck,
    image: '/images/why-furbowl/no-preservatives.jpg',
    description: 'No freezer required before opening, simple tear & pour.',
    faqs: [
      {
        id: 'feed-1',
        question: 'Do I need to freeze Praso packets before opening?',
        answer:
          'No freezer needed! Thanks to gentle airtight retort sealing, unopened Praso packets stay fresh safely in a cool, dry cupboard at room temperature.',
      },
      {
        id: 'feed-2',
        question: 'How should I switch my dog from kibble to Praso?',
        answer:
          'Take 5–7 days: start with 25% Praso mixed into their usual food for Days 1–2, move to 50/50 on Days 3–4, 75% Praso on Days 5–6, and a full 100% Praso bowl by Day 7.',
      },
      {
        id: 'feed-3',
        question: 'How long does an opened pack stay fresh?',
        answer:
          'Once torn open, refrigerate any leftover portion in a covered container and serve within 24–48 hours.',
      },
    ],
  },
];

export default function ComprehensiveFAQSection() {
  const [openId, setOpenId] = useState('about-1');
  const [activeCategory, setActiveCategory] = useState('all');

  const visibleCategories =
    activeCategory === 'all'
      ? FAQ_CATEGORIES
      : FAQ_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <section
      id="faq-section"
      className="py-12 sm:py-16 bg-[#fffdf2] relative overflow-hidden"
      aria-labelledby="faq-section-heading"
    >
      <div className="container-main max-w-5xl mx-auto px-4 sm:px-6">
        {/* Visual Trust Highlights Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {[
            { num: '100%', text: 'Human-Grade Food', bg: 'bg-[#fef9c3] border-[#fde047]' },
            { num: '0%', text: 'Preservatives', bg: 'bg-[#e0f5f9] border-[#98d5e7]' },
            { num: 'No Fridge', text: 'Pantry Friendly', bg: 'bg-white border-[#003a6c]/12' },
            { num: 'Up to 40%', text: 'Off Value Packs', bg: 'bg-[#fef9c3]/75 border-[#fde047]' },
          ].map((pill) => (
            <div
              key={pill.text}
              className={`rounded-2xl border p-3.5 text-center shadow-2xs ${pill.bg}`}
            >
              <div className="text-lg sm:text-xl font-black text-[#003a6c]">{pill.num}</div>
              <div className="text-[11px] sm:text-xs font-bold text-[#003a6c]/75">{pill.text}</div>
            </div>
          ))}
        </div>

        {/* Category Filter Tabs */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#003a6c] bg-[#fef9c3] border border-[#fde047] px-3.5 py-1 rounded-full mb-3">
            <HelpCircle className="w-3.5 h-3.5 text-[#0180a1]" />
            <span>Browse By Topic</span>
          </div>

          <h2
            id="faq-section-heading"
            className="text-2xl sm:text-3xl font-black text-[#016986] tracking-tight mb-5"
          >
            Everything Dog Parents Ask
          </h2>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[#0180a1] text-white shadow-sm'
                  : 'bg-white border border-[#0180a1]/18 text-[#016986]/80 hover:bg-[#fef9c3]'
              }`}
            >
              All Topics
            </button>
            {FAQ_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0180a1] text-white shadow-sm'
                      : 'bg-white border border-[#003a6c]/12 text-[#003a6c]/75 hover:bg-[#fef9c3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Category Blocks */}
        <div className="space-y-8 sm:space-y-10">
          {visibleCategories.map((category, catIdx) => {
            const IconComponent = category.icon;
            return (
              <ScrollReveal key={category.id} delay={catIdx * 60}>
                <div
                  id={category.id}
                  className="bg-white rounded-3xl border border-[#003a6c]/10 p-4 sm:p-6 shadow-sm"
                >
                  {/* Visual Category Banner Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-[#003a6c]/10">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-[#003a6c]/10 ${
                          category.isContain ? 'bg-[#fefce8] p-1' : 'bg-[#f3fafc]'
                        }`}
                      >
                        <Image
                          src={category.image}
                          alt={category.label}
                          fill
                          sizes="56px"
                          className={category.isContain ? 'object-contain p-1' : 'object-cover'}
                        />
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-[#0180a1] uppercase">
                          <IconComponent className="w-3 h-3" />
                          <span>{category.badge}</span>
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-[#003a6c]">
                          {category.label}
                        </h3>
                        <p className="text-xs text-[#003a6c]/65 font-medium">{category.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Clean Playful Accordions */}
                  <div className="divide-y divide-[#003a6c]/10">
                    {category.faqs.map((faq) => {
                      const isOpen = openId === faq.id;
                      return (
                        <div
                          key={faq.id}
                          className={`rounded-xl transition-colors duration-200 ${
                            isOpen ? 'bg-[#fefce8]/75 my-1 px-3' : 'hover:bg-[#fffdf2] px-2'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenId(isOpen ? null : faq.id)}
                            aria-expanded={isOpen}
                            aria-controls={`faq-answer-${faq.id}`}
                            id={`faq-question-${faq.id}`}
                            className="w-full flex items-center justify-between gap-4 py-4 text-left cursor-pointer"
                          >
                            <span className="font-extrabold text-sm sm:text-base text-[#003a6c] leading-snug">
                              {faq.question}
                            </span>

                            <div
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                                isOpen
                                  ? 'bg-[#0180a1] border-[#0180a1] text-white rotate-180'
                                  : 'border-[#003a6c]/15 text-[#003a6c]/70 bg-white'
                              }`}
                            >
                              <ChevronDown className="w-4 h-4 stroke-[2.5]" />
                            </div>
                          </button>

                          <div
                            id={`faq-answer-${faq.id}`}
                            role="region"
                            aria-labelledby={`faq-question-${faq.id}`}
                            className={`overflow-hidden transition-all duration-300 ease-out ${
                              isOpen ? 'max-h-96 opacity-100 pb-4' : 'max-h-0 opacity-0'
                            }`}
                          >
                            <p className="text-xs sm:text-sm text-[#003a6c]/80 leading-relaxed font-medium pr-6">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Playful Help Footer Card */}
        <div className="mt-10 bg-gradient-to-r from-[#fef9c3] via-[#fffdf2] to-[#e0f5f9] border border-[#fde047] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left shadow-xs">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-white shadow-sm hidden sm:block shrink-0">
              <Image src="/images/home/pack/luna.jpg" alt="Happy Praso dog" fill className="object-cover" />
            </div>
            <div>
              <h4 className="font-black text-base sm:text-lg text-[#003a6c] mb-0.5">
                Not sure which recipe suits your pup best?
              </h4>
              <p className="text-xs sm:text-sm text-[#003a6c]/75 font-medium">
                Try our 2-step Meal Finder or message our team anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/find-food"
              className="inline-flex items-center gap-1.5 bg-white border border-[#003a6c]/15 hover:bg-[#fef08a] text-[#003a6c] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full transition-colors"
            >
              Meal Finder
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 bg-[#0180a1] hover:bg-[#15aec0] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full shadow-sm transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat With Us</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
