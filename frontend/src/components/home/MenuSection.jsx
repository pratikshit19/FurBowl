'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Check, ArrowRight } from 'lucide-react';
import useCartStore from '@/store/cartStore';

/* ─── Value Bundles (Pack of 6, 10, 14) ──────────────────────────────────── */
const PACKS = [
  {
    id: 'plan-pack-6',
    slug: 'plan-pack-of-6',
    title: 'Pack of 6',
    subtitle: '6 × 100g • Starter Value Bundle',
    description: 'Six fresh, human-grade meal packets to kickstart clean daily feeding.',
    packOf: 'Pack of 6',
    packCount: 6,
    size: '6 × 100g',
    discount: '33% OFF',
    isSuperSaver: false,
    price: 600,
    originalPrice: 900,
    image: '/images/products/bundles/bundle-x7.png',
  },
  {
    id: 'plan-pack-10',
    slug: 'plan-pack-of-10',
    title: 'Pack of 10',
    subtitle: '10 × 100g • Routine Value Bundle',
    description: 'Ten balanced fresh meals for smoother digestion and lasting daily energy.',
    packOf: 'Pack of 10',
    packCount: 10,
    size: '10 × 100g',
    discount: '38% OFF',
    isSuperSaver: true,
    price: 930,
    originalPrice: 1500,
    image: '/images/products/bundles/bundle-x14.png',
  },
  {
    id: 'plan-pack-14',
    slug: 'plan-pack-of-14',
    title: 'Pack of 14',
    subtitle: '14 × 100g • 2-Week Complete Bundle',
    description: 'Full 14-pack supply at our deepest 40% value savings for happiest bowls.',
    packOf: 'Pack of 14',
    packCount: 14,
    size: '14 × 100g',
    discount: '40% OFF',
    isSuperSaver: true,
    price: 1260,
    originalPrice: 2100,
    image: '/images/products/bundles/bundle-x21.png',
  },
];

export default function MenuSection() {
  const [addedSlug, setAddedSlug] = useState(null);
  const scrollRef = useRef(null);
  const addItem = useCartStore((state) => state.addItem);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const card = scrollRef.current.querySelector('[data-product-card]');
      const cardWidth = card ? card.offsetWidth + 24 : scrollRef.current.clientWidth * 0.8;
      const scrollAmount = direction === 'left' ? -cardWidth : cardWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleQuickAdd = (e, item) => {
    e.preventDefault();
    e.stopPropagation();

    addItem(
      {
        id: item.id,
        name: item.title,
        slug: item.slug,
        isVeg: false,
        images: [{ url: item.image, altText: item.title }],
      },
      {
        id: `variant-${item.id}`,
        mrp: item.originalPrice,
        sellingPrice: item.price,
        size: item.size,
      },
      1
    );

    setAddedSlug(item.id);
    setTimeout(() => setAddedSlug(null), 1800);
  };

  return (
    <section id="menu-section" className="py-12 sm:py-16 bg-gradient-to-b from-[#fef8d4]/60 via-[#fffdf5] to-[#fffdf2] relative select-none">
      <div className="container-main max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ─── Header ─── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10 gap-4">
          <div>
            <div className="inline-flex flex-wrap items-center gap-2 mb-2.5">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/70 px-3 py-0.5 rounded-full">
                100% Human-Grade • 0% Preservatives
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#016986] tracking-tight">
              Fresh Dog Food Packs
            </h2>
          </div>

          <Link
            href="/shop?tab=multi-packs"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-700 hover:text-teal-800 transition-colors group self-start sm:self-end"
          >
            <span>View All Bundles</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* ─── Carousel Slider with Side Arrows ─── */}
        <div className="relative group/carousel">

          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={() => scroll('left')}
            aria-label="Previous packs"
            className="hidden sm:flex absolute -left-4 md:-left-6 lg:-left-12 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-xl bg-white border border-plum-900/10 shadow-sm hover:shadow-md items-center justify-center text-plum-900 hover:text-teal-700 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={() => scroll('right')}
            aria-label="Next packs"
            className="hidden sm:flex absolute -right-4 md:-right-6 lg:-right-12 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-xl bg-white border border-plum-900/10 shadow-sm hover:shadow-md items-center justify-center text-plum-900 hover:text-teal-700 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 stroke-[2.5]" />
          </button>

          {/* Horizontal Scroll Track */}
          <div
            ref={scrollRef}
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            className="flex gap-4 sm:gap-5 lg:gap-6 overflow-x-auto pb-4 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-pl-4 sm:scroll-pl-0 scroll-smooth no-scrollbar [&::-webkit-scrollbar]:hidden snap-x snap-mandatory items-stretch"
          >
            {PACKS.map((item) => (
              <div
                key={item.id}
                data-product-card
                className="w-[82vw] max-w-[320px] sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3rem)/3)] shrink-0 snap-start rounded-xl bg-white border border-plum-900/10 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden group hover:-translate-y-1"
              >
                <Link
                  href={`/shop/${item.slug}`}
                  className="flex-1 flex flex-col justify-between focus:outline-none group/link"
                >
                  {/* Upper Image Area */}
                  <div className="relative w-full h-[220px] sm:h-[240px] lg:h-[250px] bg-gradient-to-b from-[#fff9db]/75 via-[#fffdf8] to-white flex items-center justify-center overflow-hidden border-b border-plum-900/5">
                    {/* Top-Left Discount Badge */}
                    <div className="absolute top-2.5 left-2.5 z-20">
                      <span className="text-[10.5px] sm:text-[11px] font-extrabold tracking-wider text-[#003a6c] bg-[#fef08a] border border-[#fde047] px-2.5 py-0.5 rounded-sm shadow-xs uppercase">
                        {item.discount}
                      </span>
                    </div>

                    {/* Top-Right SUPER SAVER Ribbon */}
                    {item.isSuperSaver && (
                      <div className="absolute top-0 right-3 z-20">
                        <div className="relative bg-[#15aec0] text-white text-[8px] sm:text-[8.5px] font-bold uppercase tracking-wider px-2 pt-1 pb-1.5 shadow-xs text-center flex flex-col items-center leading-none">
                          <span>SUPER</span>
                          <span className="mt-0.5">•SAVER•</span>
                          <div
                            className="absolute -bottom-1 left-0 right-0 h-1 bg-[#15aec0]"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Product Mockup */}
                    <div className="relative w-full h-full p-3.5 sm:p-4 flex items-center justify-center">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 300px, (max-width: 1024px) 380px, 420px"
                        className="object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    {/* Pack Pill */}
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
                      <span className="text-[11px] sm:text-xs font-bold text-[#003a6c] bg-[#fef9c3]/95 backdrop-blur-xs px-3.5 py-0.5 rounded-full shadow-xs border border-[#fde047]/70">
                        {item.packOf}
                      </span>
                    </div>
                  </div>

                  {/* Lower Details Area */}
                  <div className="px-4 pt-4 pb-3 sm:px-4.5 sm:pt-4.5 sm:pb-3.5 lg:px-5 lg:pt-5 lg:pb-4 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      <h3 className="font-extrabold text-base sm:text-lg text-plum-900 group-hover/link:text-teal-700 transition-colors leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-xs sm:text-[13px] text-teal-700 font-bold mt-1 line-clamp-1">
                        {item.subtitle}
                      </p>

                      <p className="text-[11px] sm:text-xs text-plum-900/60 font-medium mt-1.5 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="flex items-baseline gap-2 mt-3 mb-1">
                        <span className="text-base sm:text-lg lg:text-xl font-black text-plum-900">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs sm:text-sm text-plum-900/40 line-through font-normal">
                          ₹{item.originalPrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Edge-to-Edge Add to Cart Button */}
                <button
                  type="button"
                  onClick={(e) => handleQuickAdd(e, item)}
                  className={`w-full py-2.5 sm:py-3 rounded-none text-xs sm:text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${
                    addedSlug === item.id
                      ? 'bg-[#016986] text-white'
                      : 'bg-[#0180a1] hover:bg-[#15aec0] text-white'
                  }`}
                >
                  {addedSlug === item.id ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <span>ADD TO CART</span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
