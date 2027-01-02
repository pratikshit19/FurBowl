'use client';

import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, Check, Package, Star, ShieldCheck, Filter, Heart, X } from 'lucide-react';
import { MOCKUP_RECIPES } from '@/lib/constants';
import { TRIAL_PACKS, MULTI_PACK_SIZES } from '@/lib/praso-data';
import api from '@/lib/api';
import useCartStore from '@/store/cartStore';
import useWishlistStore from '@/store/wishlistStore';

const SLUG_ALIAS_MAP = {
  'chicken-vegetables': ['chicken-vegetables', 'chicken-harvest'],
  'chicken-rice-vegetables': ['chicken-rice-vegetables', 'chicken-homestyle'],
  'egg-superfood': ['egg-superfood', 'golden-egg-quinoa'],
  'paneer-vegetables': ['paneer-vegetables', 'paneer-rice-feast'],
  'paneer-delight': ['paneer-delight', 'paneer-greens'],
  'lamb-lentils': ['lamb-lentils', 'lamb-lentil-harvest'],
  'chicken-broth': ['chicken-broth', 'golden-chicken-broth'],
};

// Per-recipe official pricing matrix (Pack of 1, Pack of 6 -33%, Pack of 10 -38%, Pack of 14 -40%)
const RECIPE_PRICING_MATRIX = {
  'chicken-vegetables': {
    mrp: 150,
    pack1: 120,
    pack6: 600,
    pack10: 930,
    pack14: 1260,
  },
  'chicken-rice-vegetables': {
    mrp: 150,
    pack1: 120,
    pack6: 600,
    pack10: 930,
    pack14: 1260,
  },
  'egg-superfood': {
    mrp: 160,
    pack1: 110,
    pack6: 630,
    pack10: 990,
    pack14: 1345,
  },
  'lamb-lentils': {
    mrp: 190,
    pack1: 150,
    pack6: 750,
    pack10: 1180,
    pack14: 1595,
  },
  'chicken-broth': {
    mrp: 140,
    pack1: 110,
    pack6: 550,
    pack10: 870,
    pack14: 1175,
  },
  'paneer-delight': {
    mrp: 160,
    pack1: 130,
    pack6: 630,
    pack10: 990,
    pack14: 1345,
  },
  'paneer-vegetables': {
    mrp: 160,
    pack1: 130,
    pack6: 630,
    pack10: 990,
    pack14: 1345,
  },
};

function getPackOptionsForRecipe(recipe) {
  if (Array.isArray(recipe?.liveVariants) && recipe.liveVariants.length > 0) {
    return recipe.liveVariants.map((v, idx) => {
      const selling = Number(v.sellingPrice) || 0;
      const mrp = Number(v.mrp) || selling;
      const pct = mrp > selling ? Math.round(((mrp - selling) / mrp) * 100) : 0;
      return {
        variantId: v.id,
        count: idx + 1,
        title: v.name,
        label: idx === 0 ? 'Standard' : v.name,
        pouches: v.weightValue ? `${Number(v.weightValue)}${v.weightUnit || 'g'}` : '100g fresh pouch',
        size: v.weightValue ? `${Number(v.weightValue)}${v.weightUnit || 'g'}` : v.name,
        price: selling,
        mrp,
        discount: pct > 0 ? `${pct}% OFF` : 'FRESH',
        perMeal: `₹${selling.toLocaleString('en-IN')}`,
        stockQuantity: v.stockQuantity !== undefined ? Number(v.stockQuantity) : 100,
        badge: idx === 2 ? 'POPULAR' : idx === 3 ? 'BEST VALUE' : null,
      };
    });
  }

  const pricing = RECIPE_PRICING_MATRIX[recipe?.id] || {
    mrp: recipe?.mrp || 150,
    pack1: recipe?.price || 120,
    pack6: 600,
    pack10: 930,
    pack14: 1260,
  };
  return [
    {
      count: 1,
      title: 'Pack of 1',
      label: recipe?.weight || '100g Packet',
      pouches: recipe?.weight || '1 × 100g fresh pouch',
      size: recipe?.weight || '100g Packet',
      price: pricing.pack1,
      mrp: pricing.mrp,
      discount: `${Math.round(((pricing.mrp - pricing.pack1) / pricing.mrp) * 100)}% OFF`,
      perMeal: `₹${pricing.pack1}/pack`,
      badge: null,
    },
    {
      count: 6,
      title: 'Pack of 6',
      label: 'Starter Bundle',
      pouches: '6 × 100g fresh pouches',
      size: '6 × 100g',
      price: pricing.pack6,
      mrp: pricing.mrp * 6,
      discount: '33% OFF',
      perMeal: `₹${Math.round(pricing.pack6 / 6)}/pack`,
      badge: null,
    },
    {
      count: 10,
      title: 'Pack of 10',
      label: 'Routine Bundle',
      pouches: '10 × 100g fresh pouches',
      size: '10 × 100g',
      price: pricing.pack10,
      mrp: pricing.mrp * 10,
      discount: '38% OFF',
      perMeal: `₹${Math.round(pricing.pack10 / 10)}/pack`,
      badge: 'POPULAR',
    },
    {
      count: 14,
      title: 'Pack of 14',
      label: '2-Week Best Value',
      pouches: '14 × 100g fresh pouches',
      size: '14 × 100g',
      price: pricing.pack14,
      mrp: pricing.mrp * 14,
      discount: '40% OFF',
      perMeal: `₹${Math.round(pricing.pack14 / 14)}/pack`,
      badge: 'BEST VALUE',
    },
  ];
}

const TABS = [
  { id: 'meals', label: 'All Products', count: 7 },
  { id: 'trial-packs', label: 'Trial Packs', count: 5 },
  { id: 'multi-packs', label: 'Value Bundles', count: 3 },
];

const POUCH_IMAGE_MAP = {
  'chicken-vegetables': '/images/products/product boxes/chickenharvest-front.png',
  'chicken-rice-vegetables': '/images/products/product boxes/chickenricefeast-front.png',
  'egg-superfood': '/images/products/product boxes/eggricefeast-front.png',
  'paneer-vegetables': '/images/products/product boxes/paneerricefeast-front.png',
  'lamb-lentils': '/images/products/product boxes/lamblentil-front.png',
  'paneer-delight': '/images/products/product boxes/paneerdelight-front.png',
  'chicken-broth': '/images/products/product boxes/chickenbroth-front.png',
};

const RECIPE_VISUALS = {
  'chicken-vegetables': {
    name: 'Chicken Harvest',
    subtitle: 'Whole chicken, liver, pumpkin & peas',
    isVeg: false,
    badge: 'BEST SELLER',
    isSuperSaver: true,
  },
  'chicken-rice-vegetables': {
    name: 'Chicken Rice Feast',
    subtitle: 'Slow-cooked chicken, rice & sweet potato',
    isVeg: false,
    badge: 'GENTLE BELLY',
    isSuperSaver: false,
  },
  'egg-superfood': {
    name: 'Egg & Rice Feast',
    subtitle: 'Egg, rice, carrots, peas & corn',
    isVeg: true,
    badge: 'SUPERFOOD',
    isSuperSaver: false,
  },
  'paneer-vegetables': {
    name: 'Paneer Rice Feast',
    subtitle: 'Paneer, mung dal, brown & white rice',
    isVeg: true,
    badge: '100% VEG',
    isSuperSaver: false,
  },
  'lamb-lentils': {
    name: 'Lamb & Lentil',
    subtitle: 'Lamb, lentils, carrots & sweet potato',
    isVeg: false,
    badge: 'HIGH PROTEIN',
    isSuperSaver: true,
  },
  'paneer-delight': {
    name: 'Paneer Delight',
    subtitle: 'Paneer (20%), moong dal, pea protein & oats',
    isVeg: true,
    badge: '100% VEG',
    isSuperSaver: false,
  },
  'chicken-broth': {
    name: 'Chicken Broth',
    subtitle: 'Chicken broth, carrots, potatoes & peas',
    isVeg: false,
    badge: 'HYDRATION',
    isSuperSaver: false,
  },
};

export default function ShopCatalogVisual({ initialTab = 'meals', dbProducts = [], dbPacks = [] }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [dietFilter, setDietFilter] = useState('ALL'); // 'ALL' | 'VEG' | 'NON_VEG'
  const [addedSlug, setAddedSlug] = useState(null);
  const [selectedMealForOptions, setSelectedMealForOptions] = useState(null);
  const [addedPackKey, setAddedPackKey] = useState(null);
  const [clientDbProducts, setClientDbProducts] = useState(() =>
    Array.isArray(dbProducts) ? dbProducts : []
  );
  const [clientDbPacks, setClientDbPacks] = useState(() =>
    Array.isArray(dbPacks) ? dbPacks : []
  );

  useEffect(() => {
    const hasUuidRecords = Array.isArray(dbProducts) && dbProducts.some((p) => typeof p?.id === 'string' && p.id.length >= 32);
    if (hasUuidRecords) {
      setClientDbProducts(dbProducts);
      return;
    }
    let cancelled = false;
    api.getProducts({ limit: 100 })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.products) && res.products.length > 0) {
          setClientDbProducts(res.products);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dbProducts]);

  useEffect(() => {
    if (Array.isArray(dbPacks) && dbPacks.length > 0) {
      setClientDbPacks(dbPacks);
      return;
    }
    let cancelled = false;
    api.getPacks()
      .then((res) => {
        if (!cancelled && Array.isArray(res?.packs) && res.packs.length > 0) {
          setClientDbPacks(res.packs);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dbPacks]);

  const addItem = useCartStore((state) => state.addItem);
  const { toggleItem: toggleWishlist, isWishlisted } = useWishlistStore();

  const handleAddPackOption = (e, recipe, pack) => {
    e.preventDefault();
    e.stopPropagation();
    if (pack.stockQuantity !== undefined && pack.stockQuantity <= 0) return;
    addItem(
      {
        id: recipe.dbId || (pack.count === 1 ? recipe.id : `${recipe.id}-pack-${pack.count}`),
        name: pack.variantId ? recipe.name : pack.count === 1 ? recipe.name : `${recipe.name} (${pack.title})`,
        slug: recipe.slug,
        isVeg: recipe.isVeg ?? (recipe.slug.includes('paneer') || recipe.slug.includes('egg')),
        images: [{ url: recipe.image, altText: recipe.name }],
      },
      {
        id: pack.variantId || (pack.count === 1 ? `variant-${recipe.id}` : `variant-${recipe.id}-${pack.count}`),
        name: pack.title,
        mrp: pack.mrp,
        sellingPrice: pack.price,
        size: pack.size || `${pack.count} × 100g`,
      },
      1
    );
    setAddedPackKey(null);
    setSelectedMealForOptions(null);
    setAddedSlug(recipe.slug);
    setTimeout(() => setAddedSlug((prev) => (prev === recipe.slug ? null : prev)), 1800);
  };

  const handleQuickAddMeal = (e, recipe) => {
    e.preventDefault();
    e.stopPropagation();
    const firstVariant = recipe.liveVariants?.[0];
    addItem(
      {
        id: recipe.dbId || recipe.id,
        name: recipe.name,
        slug: recipe.slug,
        isVeg: recipe.isVeg ?? (recipe.slug.includes('paneer') || recipe.slug.includes('egg')),
        images: [{ url: recipe.image, altText: recipe.name }],
      },
      {
        id: firstVariant?.id || `variant-${recipe.id}`,
        name: firstVariant?.name,
        mrp: firstVariant ? Number(firstVariant.mrp) : recipe.price + 20,
        sellingPrice: firstVariant ? Number(firstVariant.sellingPrice) : recipe.price,
        size: recipe.weight,
      },
      1
    );
    setAddedSlug(recipe.slug);
    setTimeout(() => setAddedSlug(null), 1800);
  };

  const handleQuickAddPack = (e, pack) => {
    e.preventDefault();
    e.stopPropagation();
    const primaryImg =
      pack.image ||
      (pack.breakdown && pack.breakdown[0] && POUCH_IMAGE_MAP[pack.breakdown[0].mealId]) ||
      '/images/products/bundles/bundle-x7.png';

    addItem(
      {
        id: pack.id,
        name: pack.title,
        slug: pack.slug,
        isVeg: false,
        isBundle: true,
        images: [{ url: primaryImg, altText: pack.title }],
      },
      {
        id: `variant-${pack.id}`,
        mrp: pack.originalPrice,
        sellingPrice: pack.price,
        size: pack.size || `${pack.packCount} x 100g`,
      },
      1
    );
    setAddedSlug(pack.slug);
    setTimeout(() => setAddedSlug(null), 1800);
  };

  const filteredMeals = useMemo(() => {
    // Only merge real PostgreSQL records (UUID IDs) over mock recipes
    const validDbProducts = Array.isArray(clientDbProducts)
      ? clientDbProducts.filter((p) => typeof p?.id === 'string' && p.id.length >= 32)
      : [];
    const matchedDbIds = new Set();

    const merged = MOCKUP_RECIPES.map((recipe) => {
      const aliases = SLUG_ALIAS_MAP[recipe.id] || [recipe.slug, recipe.id];
      const dbMatch = validDbProducts.find(
        (p) => aliases.includes(p.slug) || p.name?.toLowerCase() === recipe.name.toLowerCase()
      );
      if (!dbMatch) return recipe;
      matchedDbIds.add(dbMatch.id);
      const activeVariants = (dbMatch.variants || []).filter((v) => v.isActive !== false);
      const firstVar = activeVariants[0];
      return {
        ...recipe,
        dbId: dbMatch.id,
        name: dbMatch.name || recipe.name,
        slug: dbMatch.slug || recipe.slug,
        shortDescription: dbMatch.shortDescription || recipe.description,
        isVeg: dbMatch.isVeg ?? recipe.isVeg,
        image: dbMatch.images?.[0]?.url || recipe.image,
        price: firstVar ? Number(firstVar.sellingPrice) : recipe.price,
        mrp: firstVar ? Number(firstVar.mrp) : recipe.mrp,
        liveVariants: activeVariants,
      };
    });

    const extraProducts = validDbProducts
      .filter((p) => !matchedDbIds.has(p.id))
      .map((p) => {
        const activeVariants = (p.variants || []).filter((v) => v.isActive !== false);
        const firstVar = activeVariants[0];
        return {
          id: p.slug,
          dbId: p.id,
          name: p.name,
          slug: p.slug,
          subtitle: p.shortDescription || '100% Human-Grade • Fresh Daily Meal',
          badge: p.isFeatured ? 'FEATURED' : 'FRESH',
          isVeg: Boolean(p.isVeg),
          weight: firstVar ? `${Number(firstVar.weightValue)}${firstVar.weightUnit || 'g'}` : '100g Packet',
          image: p.images?.[0]?.url || '/images/products/product boxes/chickenharvest-front.png',
          price: firstVar ? Number(firstVar.sellingPrice) : 120,
          mrp: firstVar ? Number(firstVar.mrp) : 150,
          liveVariants: activeVariants,
        };
      });

    return [...merged, ...extraProducts];
  }, [clientDbProducts]);

  const trialPacksList = useMemo(() => {
    const live = (clientDbPacks || []).filter((p) => p.type === 'TRIAL_PACK');
    if (live.length === 0) return TRIAL_PACKS;
    return live.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      shortName: p.shortName || p.title,
      packCount: Number(p.packCount) || 7,
      totalWeight: p.sizeLabel || `${(Number(p.packCount) || 7) * 100}g`,
      tagline: p.subtitle || `${p.packCount} Packets`,
      price: Number(p.sellingPrice),
      originalPrice: Number(p.mrp),
      flagship: Boolean(p.isSuperSaver),
      image: p.imageUrl || '/images/products/bundles/bundle-x7.png',
    }));
  }, [clientDbPacks]);

  const valueBundlesList = useMemo(() => {
    const live = (clientDbPacks || []).filter((p) => p.type === 'VALUE_BUNDLE');
    if (live.length === 0) return MULTI_PACK_SIZES;
    return live.map((p) => ({
      id: p.id,
      slug: p.slug,
      count: Number(p.packCount) || 6,
      title: p.title,
      popularFor: (p.subtitle || p.badge || 'Value Bundle').replace(/^\d+%\s*OFF\s*•\s*/i, ''),
      size: p.sizeLabel || `${p.packCount} × 100g`,
      isFlagship: Boolean(p.isSuperSaver),
      price: Number(p.sellingPrice),
      originalPrice: Number(p.mrp),
      image: p.imageUrl || '/images/products/bundles/bundle-x7.png',
    }));
  }, [clientDbPacks]);

  const dynamicTabs = [
    { id: 'meals', label: 'All Products', count: filteredMeals.length },
    { id: 'trial-packs', label: 'Trial Packs', count: trialPacksList.length },
    { id: 'multi-packs', label: 'Value Bundles', count: valueBundlesList.length },
  ];

  return (
    <div className="w-full">
      {/* Top Controls: Joined Segmented Category Tabs across mobile, tablet, and desktop */}
      <div className="mb-7 sm:mb-8">
        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-stretch rounded-md border border-plum-900/15 bg-white overflow-hidden divide-x divide-plum-900/10 shadow-2xs">
          {dynamicTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-none px-2 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold transition-colors duration-150 cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-center leading-tight ${isActive
                    ? 'bg-[#0180a1] text-white'
                    : 'bg-white text-[#003a6c]/75 hover:bg-[#f3fafc] hover:text-[#0180a1]'
                  }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] sm:text-[11px] font-medium ${isActive ? 'text-white/85' : 'text-plum-900/45'
                    }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: ALL PRODUCTS (ALL 7 RECIPES)                               */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeTab === 'meals' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5">
          {filteredMeals.map((recipe) => {
            const visual = RECIPE_VISUALS[recipe.id] || {
              name: recipe.name,
              subtitle: '100% Human-Grade • Fresh Daily Meal',
              isVeg: recipe.slug.includes('paneer') || recipe.slug.includes('egg'),
              badge: recipe.badge || 'FRESH',
              isSuperSaver: false,
            };

            return (
              <div
                key={recipe.id}
                className="rounded-lg bg-white border border-plum-900/10 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* ─── Clickable Card Area (Packet + Details) ─── */}
                <Link
                  href={`/shop/${recipe.slug}`}
                  className="flex-1 flex flex-col justify-between focus:outline-none group/link"
                >
                  {/* ─── Upper Image Area ─── */}
                  <div className="relative w-full h-[165px] sm:h-[240px] bg-gradient-to-b from-[#f4fafc] via-white to-white flex items-center justify-center overflow-hidden select-none border-b border-plum-900/5">

                    {/* Top-Left Badge */}
                    <div className="absolute top-2 sm:top-2.5 left-2 sm:left-2.5 z-20">
                      <span className="text-[9px] sm:text-[11px] font-extrabold tracking-wider text-[#003a6c] bg-[#fef08a] border border-[#fde047] px-1.5 sm:px-2.5 py-0.5 rounded-[3px] shadow-xs uppercase">
                        {visual.badge}
                      </span>
                    </div>

                    {/* Top-Right SUPER SAVER Ribbon Badge — Amber Gold */}
                    {visual.isSuperSaver && (
                      <div className="absolute top-0 right-2 sm:right-3 z-20">
                        <div className="relative bg-[#003a6c] text-white text-[7px] sm:text-[8.5px] font-bold uppercase tracking-wider px-1.5 sm:px-2 pt-1 pb-1.5 sm:pt-1.5 sm:pb-2 shadow-xs text-center flex flex-col items-center leading-none">
                          <span>SUPER</span>
                          <span className="mt-0.5">•SAVER•</span>
                          {/* Ribbon notch cut-out */}
                          <div
                            className="absolute -bottom-1 sm:-bottom-1.5 left-0 right-0 h-1 sm:h-1.5 bg-[#003a6c]"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Top-Right Wishlist Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleWishlist({
                          id: recipe.id,
                          name: visual.name,
                          slug: recipe.slug,
                          image: recipe.image,
                          price: recipe.price,
                          originalPrice: recipe.price + 20,
                          size: recipe.weight,
                        });
                      }}
                      aria-label={isWishlisted(recipe.id) ? "Remove from wishlist" : "Add to wishlist"}
                      title={isWishlisted(recipe.id) ? "In your Wishlist" : "Add to Wishlist"}
                      className={`absolute top-2 ${visual.isSuperSaver ? 'right-14 sm:right-16' : 'right-2'} z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${isWishlisted(recipe.id)
                          ? 'bg-coral-50 text-coral-600 shadow-sm ring-1 ring-coral-400/40'
                          : 'bg-white/85 backdrop-blur-xs text-plum-900/40 hover:text-coral-500 hover:bg-white shadow-2xs'
                        }`}
                    >
                      <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${isWishlisted(recipe.id) ? 'fill-coral-500 text-coral-500 scale-110' : ''}`} />
                    </button>

                    {/* Stand-Up Retort Packet / Product Mockup */}
                    <div className="relative w-full h-full p-2 sm:p-2.5 flex items-center justify-center">
                      <Image
                        src={recipe.image}
                        alt={visual.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-contain transition-transform duration-300 group-hover:scale-103"
                      />
                    </div>

                    {/* Bottom Center Unit Weight Pill */}
                    <div className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
                      <span className="text-[9px] sm:text-xs font-bold text-[#003a6c] bg-[#fef9c3]/95 backdrop-blur-xs px-2.5 sm:px-3 py-0.5 rounded-full shadow-xs border border-[#fde047]/70 flex items-center gap-1">
                        <span>{recipe.weight || '100g Packet'}</span>
                      </span>
                    </div>
                  </div>

                  {/* ─── Lower Details Area ─── */}
                  <div className="p-2.5 sm:px-4 sm:pt-3 sm:pb-2.5 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      {/* Title */}
                      <h3 className="font-bold text-xs sm:text-[14.5px] text-plum-900 group-hover/link:text-teal-600 transition-colors leading-snug line-clamp-1">
                        {visual.name}
                      </h3>

                      {/* Subtitle */}
                      <p className="text-[10px] sm:text-xs text-plum-900/60 font-medium mt-0.5 line-clamp-1">
                        {visual.subtitle}
                      </p>

                      {/* Unit Price */}
                      <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1 sm:mt-1.5 mb-0.5 flex-wrap">
                        <span className="text-xs sm:text-base font-extrabold text-plum-900">
                          ₹{(recipe.liveVariants?.[0] ? Number(recipe.liveVariants[0].sellingPrice) : RECIPE_PRICING_MATRIX[recipe.id]?.pack1 || recipe.price || 120).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] sm:text-xs text-plum-900/40 line-through font-normal">
                          ₹{(recipe.liveVariants?.[0] ? Number(recipe.liveVariants[0].mrp) : RECIPE_PRICING_MATRIX[recipe.id]?.mrp || recipe.mrp || 150).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Edge-to-Edge Add to Cart Button Footer */}
                {(() => {
                  const hasLiveVariants = Array.isArray(recipe.liveVariants) && recipe.liveVariants.length > 0;
                  const allOutOfStock = hasLiveVariants && recipe.liveVariants.every((v) => Number(v.stockQuantity ?? 1) <= 0);
                  const justAdded = addedSlug === recipe.slug;
                  return (
                    <button
                      type="button"
                      disabled={allOutOfStock}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (!allOutOfStock) setSelectedMealForOptions(recipe);
                      }}
                      className={`w-full py-2.5 sm:py-3 rounded-none text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${allOutOfStock
                          ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          : justAdded
                            ? 'bg-emerald-600 text-white cursor-pointer'
                            : 'bg-[#0180a1] hover:bg-[#15aec0] text-white cursor-pointer active:scale-98'
                        }`}
                    >
                      {allOutOfStock ? (
                        <span>Out of Stock</span>
                      ) : justAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: CURATED TRIAL PACKS                                         */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeTab === 'trial-packs' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
          {trialPacksList.map((pack) => {
            return (
              <div
                key={pack.id}
                className="rounded-lg bg-white border border-plum-900/10 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* ─── Clickable Card Area ─── */}
                <Link
                  href={`/shop/${pack.slug}`}
                  className="flex-1 flex flex-col justify-between focus:outline-none group/link"
                >
                  {/* Upper Image Area */}
                  <div className="relative w-full h-[165px] sm:h-[240px] bg-gradient-to-b from-[#f4fafc] via-white to-white flex items-center justify-center overflow-hidden select-none border-b border-plum-900/5">
                    {/* Top-Right SUPER SAVER Ribbon Badge */}
                    {pack.flagship && (
                      <div className="absolute top-0 right-2 sm:right-3 z-20">
                        <div className="relative bg-[#15aec0] text-white text-[7px] sm:text-[8.5px] font-bold uppercase tracking-wider px-1.5 sm:px-2 pt-1 pb-1.5 sm:pt-1.5 sm:pb-2 shadow-xs text-center flex flex-col items-center leading-none">
                          <span>SUPER</span>
                          <span className="mt-0.5">•SAVER•</span>
                          <div
                            className="absolute -bottom-1 sm:-bottom-1.5 left-0 right-0 h-1 sm:h-1.5 bg-[#15aec0]"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Top-Right Wishlist Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleWishlist({
                          id: pack.id,
                          name: pack.title,
                          slug: pack.slug,
                          image: pack.image || '/images/products/bundles/bundle-x7.png',
                          price: pack.price,
                          originalPrice: pack.originalPrice,
                          size: `Pack of ${pack.packCount}`,
                        });
                      }}
                      aria-label={isWishlisted(pack.id) ? "Remove from wishlist" : "Add to wishlist"}
                      title={isWishlisted(pack.id) ? "In your Wishlist" : "Add to Wishlist"}
                      className={`absolute top-2 ${pack.flagship ? 'right-14 sm:right-16' : 'right-2'} z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${isWishlisted(pack.id)
                          ? 'bg-coral-50 text-coral-600 shadow-sm ring-1 ring-coral-400/40'
                          : 'bg-white/85 backdrop-blur-xs text-plum-900/40 hover:text-coral-500 hover:bg-white shadow-2xs'
                        }`}
                    >
                      <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${isWishlisted(pack.id) ? 'fill-coral-500 text-coral-500 scale-110' : ''}`} />
                    </button>

                    {/* Trial Pack Studio Image */}
                    <div className="relative w-full h-full p-2 sm:p-2.5 flex items-center justify-center">
                      <Image
                        src={pack.image || '/images/products/bundles/bundle-x7.png'}
                        alt={pack.title}
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        className="object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    {/* Bottom Center Pack Pill */}
                    <div className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
                      <span className="text-[9px] sm:text-xs font-bold text-plum-900 bg-white/95 backdrop-blur-xs px-2 sm:px-3.5 py-0.5 rounded-full shadow-xs border border-plum-900/10">
                        Pack of {pack.packCount} • {pack.totalWeight}
                      </span>
                    </div>
                  </div>

                  {/* Lower Details Area */}
                  <div className="p-2.5 sm:px-4 sm:pt-3 sm:pb-2.5 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      <h3 className="font-bold text-xs sm:text-[15px] text-plum-900 group-hover/link:text-teal-600 transition-colors leading-snug line-clamp-1">
                        {pack.title}
                      </h3>
                      <p className="text-[10px] sm:text-xs text-plum-900/60 font-medium mt-0.5 line-clamp-1">
                        {pack.tagline}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-1 sm:gap-2 mt-1 sm:mt-1.5 mb-0.5">
                        <span className="text-sm sm:text-lg font-bold text-plum-900">
                          ₹{pack.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] sm:text-xs text-plum-900/40 line-through">
                          ₹{pack.originalPrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Edge-to-Edge Add to Cart Button Footer */}
                <button
                  type="button"
                  onClick={(e) => handleQuickAddPack(e, pack)}
                  className={`w-full py-2.5 sm:py-3 rounded-none text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-98 ${addedSlug === pack.slug
                      ? 'bg-[#016986] text-white'
                      : 'bg-[#0180a1] hover:bg-[#15aec0] text-white'
                    }`}
                >
                  {addedSlug === pack.slug ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Added</span>
                    </>
                  ) : (
                    <span>Add to Cart</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: VALUE MULTI-PACK BUNDLES                                   */}
      {/* ═════════════════════════════════════════════════════════════════ */}
      {activeTab === 'multi-packs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-5xl mx-auto">
          {valueBundlesList.map((pack) => {
            return (
              <div
                key={pack.id || pack.count}
                className="rounded-lg bg-white border border-plum-900/10 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden group hover:-translate-y-0.5"
              >
                <Link
                  href={`/shop/${pack.slug}`}
                  className="flex-1 flex flex-col justify-between focus:outline-none"
                >
                  {/* Upper Image Area */}
                  <div className="relative w-full h-[165px] sm:h-[240px] bg-gradient-to-b from-[#f4fafc] via-white to-white flex items-center justify-center overflow-hidden select-none border-b border-plum-900/5">
                    {/* Top-Right Ribbon if Flagship */}
                    {pack.isFlagship && (
                      <div className="absolute top-0 right-2 sm:right-3 z-20">
                        <div className="relative bg-[#15aec0] text-white text-[7px] sm:text-[8.5px] font-bold uppercase tracking-wider px-1.5 sm:px-2 pt-1 pb-1.5 sm:pt-1.5 sm:pb-2 shadow-xs text-center flex flex-col items-center leading-none">
                          <span>SUPER</span>
                          <span className="mt-0.5">•SAVER•</span>
                          <div
                            className="absolute -bottom-1 sm:-bottom-1.5 left-0 right-0 h-1 sm:h-1.5 bg-[#15aec0]"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Lineup Image */}
                    <div className="relative w-full h-full p-2 sm:p-2.5 flex items-center justify-center">
                      <Image
                        src={pack.image || '/images/products/bundles/bundle-x7.png'}
                        alt={`${pack.count} Pack Praso Meals`}
                        fill
                        sizes="240px"
                        className="object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    {/* Bottom Center Pack Pill */}
                    <div className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
                      <span className="text-[9px] sm:text-xs font-bold text-plum-900 bg-white/95 backdrop-blur-xs px-2 sm:px-3.5 py-0.5 rounded-full shadow-xs border border-plum-900/10">
                        Pack of {pack.count}
                      </span>
                    </div>
                  </div>

                  {/* Lower Details Area */}
                  <div className="p-2.5 sm:px-4 sm:pt-3 sm:pb-2.5 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      <h3 className="font-bold text-xs sm:text-[15px] text-plum-900 group-hover:text-teal-600 transition-colors leading-snug line-clamp-1">
                        {pack.title}
                      </h3>
                      <p className="text-[10px] sm:text-xs text-plum-900/60 font-medium mt-0.5 line-clamp-1">
                        {pack.popularFor}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-1 sm:gap-2 mt-1 sm:mt-1.5 mb-0.5">
                        <span className="text-sm sm:text-lg font-bold text-plum-900">
                          ₹{(pack.price || 600).toLocaleString('en-IN')}
                        </span>
                        {pack.originalPrice && (
                          <span className="text-[10px] sm:text-xs text-plum-900/40 line-through font-normal">
                            ₹{pack.originalPrice.toLocaleString('en-IN')}
                          </span>
                        )}
                        <span className="text-[10px] sm:text-xs text-plum-900/50 font-bold ml-auto">
                          {pack.count} x 100g
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Edge-to-Edge Action Button Footer */}
                <Link
                  href={`/shop/${pack.slug}`}
                  className="w-full py-2.5 sm:py-3 rounded-none text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-98 bg-[#0180a1] hover:bg-[#15aec0] text-white"
                >
                  <span>View Meals</span>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Fresh Meals Pack Options Modal ─── */}
      {selectedMealForOptions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/60 backdrop-blur-xs animate-fade-in">
          <div
            className="fixed inset-0"
            onClick={() => setSelectedMealForOptions(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-plum-900/10 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-plum-900/10">
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#f3fafc] p-1 border border-plum-900/10 shrink-0 overflow-hidden">
                  <Image
                    src={selectedMealForOptions.image}
                    alt={selectedMealForOptions.name}
                    fill
                    className="object-contain"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/50">
                    Fresh Meals Pack Options
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-plum-900 mt-1 leading-tight">
                    {selectedMealForOptions.name}
                  </h3>
                  <p className="text-xs text-plum-900/60 font-medium">
                    Select your pack size for fresh daily feeding:
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMealForOptions(null)}
                className="w-8 h-8 rounded-full bg-plum-900/5 hover:bg-plum-900/10 text-plum-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Close options"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Pack Cards List (Pack of 1, 6, 10, 14) */}
            <div className="space-y-3 my-5">
              {getPackOptionsForRecipe(selectedMealForOptions).map((pack) => {
                const key = `${selectedMealForOptions.id}-${pack.count}`;
                const isAdded = addedPackKey === key;
                const isOutOfStock = pack.stockQuantity !== undefined && pack.stockQuantity <= 0;
                const isLowStock = !isOutOfStock && pack.stockQuantity !== undefined && pack.stockQuantity <= 5;

                return (
                  <div
                    key={pack.count}
                    className={`relative p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isOutOfStock
                        ? 'bg-stone-50 border-stone-200 opacity-75'
                        : pack.badge === 'POPULAR'
                          ? 'bg-teal-50/40 border-teal-600/40 shadow-xs'
                          : pack.badge === 'BEST VALUE'
                            ? 'bg-[#f3fafc] border-[#003a6c]/30 shadow-xs'
                            : 'bg-white border-plum-900/15 hover:border-plum-900/30'
                      }`}
                  >
                    {pack.badge && !isOutOfStock && (
                      <span
                        className={`absolute -top-2.5 right-4 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider text-white shadow-2xs ${pack.badge === 'POPULAR' ? 'bg-[#0180a1]' : 'bg-[#15aec0]'
                          }`}
                      >
                        {pack.badge}
                      </span>
                    )}

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm sm:text-base text-plum-900">
                          {pack.title}
                        </span>
                        <span className="text-[11px] font-bold text-teal-800 bg-white border border-teal-200 px-2 py-0.2 rounded-full">
                          {pack.label}
                        </span>
                        {isLowStock && (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.2 rounded-full">
                            Only {pack.stockQuantity} left
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-plum-900/60 font-medium">
                        {pack.pouches} • <span className="font-bold text-plum-900/80">{pack.perMeal}</span>
                      </p>
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span className="text-base font-extrabold text-plum-900">
                          ₹{pack.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-plum-900/40 line-through">
                          ₹{pack.mrp.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          {pack.discount}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={(e) => handleAddPackOption(e, selectedMealForOptions, pack)}
                      className={`px-4 sm:px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-xs shrink-0 ${isOutOfStock
                          ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          : isAdded
                            ? 'bg-emerald-600 text-white cursor-pointer'
                            : 'bg-[#0180a1] hover:bg-[#15aec0] text-white active:scale-95 cursor-pointer'
                        }`}
                    >
                      {isOutOfStock ? (
                        <span>Out of Stock</span>
                      ) : isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <span>Add to Cart</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Modal Bottom Detail Link */}
            <div className="pt-3 border-t border-plum-900/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
              <span className="text-plum-900/60">
                100% gently steam-cooked • Single-serve packets
              </span>
              <Link
                href={`/shop/${selectedMealForOptions.slug}`}
                onClick={() => setSelectedMealForOptions(null)}
                className="font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 transition-colors"
              >
                <span>View Full Recipe Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
