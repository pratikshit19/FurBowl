'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Check,
  Heart,
  Minus,
  Plus,
  ChevronDown,
  ShieldCheck,
  Snowflake,
  Calendar,
  Package,
  X,
} from 'lucide-react';
import ProductGallery from '@/components/product/ProductGallery';
import ProductReviews from '@/components/product/ProductReviews';
import api from '@/lib/api';
import useCartStore from '@/store/cartStore';
import useWishlistStore from '@/store/wishlistStore';
import { formatPrice, SUBSCRIPTION_DISCOUNT_PERCENT } from '@/lib/constants';

/* ─── Visual Ingredients Mapping ─────────────────────────────────────────── */
const INGREDIENT_DEFINITIONS = [
  {
    match: /lamb/i,
    name: 'Lamb',
    badge: 'Iron & Muscle',
    benefit: 'High bioavailable iron & B-vitamins',
    image: '/images/ingredients/transparent/lamb_clean.png',
  },
  {
    match: /chicken/i,
    name: 'Chicken',
    badge: 'Primary Protein',
    benefit: 'Lean muscle building & vital amino acids',
    image: '/images/ingredients/transparent/chicken_clean.png',
  },
  {
    match: /pumpkin/i,
    name: 'Pumpkin',
    badge: 'Digestive Health',
    benefit: 'Gentle soluble fiber for smooth digestion',
    image: '/images/home/fresh-pumpkin.jpg',
  },
  {
    match: /carrot/i,
    name: 'Carrots',
    badge: 'Vision & Immunity',
    benefit: 'Rich in beta-carotene & antioxidants',
    image: '/images/home/ingredient-veggies.jpg',
  },
  {
    match: /pea/i,
    name: 'Peas',
    badge: 'Plant Nutrition',
    benefit: 'Natural lutein, zinc & healthy energy',
    image: '/images/home/ingredient-veggies.jpg',
  },
  {
    match: /lentil/i,
    name: 'Lentils',
    badge: 'Gentle Fiber',
    benefit: 'Low glycemic plant fiber & iron',
    image: '/images/home/ingredient-grains.jpg',
  },
  {
    match: /flaxseed/i,
    name: 'Flaxseed',
    badge: 'Omega-3 & 6',
    benefit: 'Nourishes sensitive skin & shiny fur',
    image: '/images/ingredients/flaxseed-3d.jpg',
  },
  {
    match: /broth/i,
    name: 'Bone Broth',
    badge: 'Joint Collagen',
    benefit: 'Glucosamine & chondroitin for healthy joints',
    image: '/images/ingredients/bonebroth-3d.jpg',
  },
  {
    match: /sweet potato/i,
    name: 'Sweet Potato',
    badge: 'Low-GI Energy',
    benefit: 'Slow-burning sustained stamina & potassium',
    image: '/images/home/ingredient-superfoods.jpg',
  },
  {
    match: /rice/i,
    name: 'Rice',
    badge: 'Gentle Energy',
    benefit: 'Soothes delicate tummies, easy daily fuel',
    image: '/images/home/ingredient-grains.jpg',
  },
  {
    match: /egg/i,
    name: 'Eggs',
    badge: 'Complete Protein',
    benefit: 'Full bioavailable amino acid spectrum',
    image: '/images/products/product boxes/eggricefeast-front.png',
  },
  {
    match: /paneer/i,
    name: 'Paneer',
    badge: 'Pure Veg Protein',
    benefit: 'Gentle vegetarian protein & bone calcium',
    image: '/images/products/product boxes/paneerdelight-front.png',
  },
  {
    match: /spinach|greens|broccoli|zucchini|beans/i,
    name: 'Greens',
    badge: 'Vitamins & Minerals',
    benefit: 'Vibrant phytonutrients & cellular protection',
    image: '/images/home/ingredient-veggies.jpg',
  },
];

const MEAL_BOX_IMAGE_MAP = {
  'chicken-vegetables': '/images/products/product boxes/chickenharvest-front.png',
  'chicken-rice-vegetables': '/images/products/product boxes/chickenricefeast-front.png',
  'egg-superfood': '/images/products/product boxes/eggricefeast-front.png',
  'paneer-vegetables': '/images/products/product boxes/paneerricefeast-front.png',
  'lamb-lentils': '/images/products/product boxes/lamblentil-front.png',
  'paneer-delight': '/images/products/product boxes/paneerdelight-front.png',
  'chicken-broth': '/images/products/product boxes/chickenbroth-front.png',
};

// Brand-wide universal quality guarantees (applicable to all Praso meals)
const BRAND_GUARANTEES = [
  '100% Human-Grade Food',
  'Gently Steam-Cooked Fresh',
  'Nutritionally Balanced',
  'Zero Preservatives or Fillers',
];

function getVisualIngredients(ingredientsText, productName = '') {
  const text = `${ingredientsText || ''} ${productName || ''}`;
  const matched = [];
  const added = new Set();

  for (const def of INGREDIENT_DEFINITIONS) {
    if (def.match.test(text) && !added.has(def.name)) {
      matched.push(def);
      added.add(def.name);
    }
  }

  if (matched.length === 0) {
    return INGREDIENT_DEFINITIONS.slice(0, 4);
  }
  return matched;
}

export default function ProductDetail({ product }) {
  const defaultVariant = product.variants?.[0] || {
    id: `v-${product.slug || product.id}`,
    name: product.foodType === 'TRIAL_PACK' || product.foodType === 'MULTI_PACK' ? (product.name || 'Pack') : '100g Packet',
    mrp: product.price ? product.price + 20 : 199,
    sellingPrice: product.price || 179,
    stockQuantity: 100,
  };

  const availableVariants =
    product.variants && product.variants.length > 0
      ? product.variants
      : [defaultVariant];

  const [selectedVariantId, setSelectedVariantId] = useState(availableVariants[0].id);
  const selectedVariant = availableVariants.find((v) => v.id === selectedVariantId) || availableVariants[0] || defaultVariant;

  const [quantity, setQuantity] = useState(1);
  const [isSubscription, setIsSubscription] = useState(false);
  const [showPackModal, setShowPackModal] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [added, setAdded] = useState(false);
  const [wishlistToast, setWishlistToast] = useState('');
  const [reviews, setReviews] = useState(() => (Array.isArray(product.reviews) ? product.reviews : []));
  const [totalReviewCount, setTotalReviewCount] = useState(
    () => product.reviewCount ?? (Array.isArray(product.reviews) ? product.reviews.length : 0)
  );
  const [syncedAvgRating, setSyncedAvgRating] = useState(
    () => Number(product.averageRating) || 0
  );

  // Sync shared customer reviews directly from PostgreSQL on mount/product change
  useEffect(() => {
    const initialList = Array.isArray(product.reviews) ? product.reviews : [];
    setReviews(initialList);
    setTotalReviewCount(product.reviewCount ?? initialList.length);
    setSyncedAvgRating(Number(product.averageRating) || 0);

    const targetSlug = product.slug || product.id;
    if (!targetSlug) return;

    let cancelled = false;
    api.getProductReviews(targetSlug)
      .then((res) => {
        if (cancelled || !Array.isArray(res?.reviews)) return;
        setReviews(res.reviews);
        setTotalReviewCount(res.reviewCount ?? res.reviews.length);
        setSyncedAvgRating(Number(res.averageRating) || 0);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [product.slug, product.id, product.reviews, product.reviewCount, product.averageRating]);

  const reviewCount = Math.max(reviews.length, Number(totalReviewCount) || 0);
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
      : syncedAvgRating > 0
        ? Number(syncedAvgRating).toFixed(1)
        : '0.0';

  const handleAddReview = (newReview) => {
    setReviews((prev) => {
      if (newReview?.id && prev.some((r) => r.id === newReview.id)) return prev;
      return [newReview, ...prev];
    });
    setTotalReviewCount((c) => c + 1);

    const targetSlug = product.slug || product.id;
    if (targetSlug) {
      api.getProductReviews(targetSlug)
        .then((res) => {
          if (!Array.isArray(res?.reviews)) return;
          setReviews(res.reviews);
          setTotalReviewCount(res.reviewCount ?? res.reviews.length);
          setSyncedAvgRating(Number(res.averageRating) || 0);
        })
        .catch(() => {});
    }
  };

  // Accordion state
  const [expandedSection, setExpandedSection] = useState({
    delivery: false,
    ingredients: false,
    feeding: false,
    nutrition: false,
  });

  const toggleAccordion = (section) => {
    setExpandedSection((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const { addItem } = useCartStore();
  const { toggleItem, isWishlisted } = useWishlistStore();
  const wishlisted = isWishlisted(product.id || product.slug);

  const handleToggleWishlist = () => {
    const isAdded = toggleItem(product);
    setWishlistToast(isAdded ? 'Added to your Wishlist ❤️' : 'Removed from Wishlist');
    setTimeout(() => setWishlistToast(''), 3000);
  };

  // Pricing calculations using the product's actual variant data
  const baseSellingPrice = Number(selectedVariant.sellingPrice) || 99;
  const baseMrp = Number(selectedVariant.mrp) || Math.round(baseSellingPrice * 1.15);
  const subscriptionUnitPrice = Math.floor(baseSellingPrice * (1 - SUBSCRIPTION_DISCOUNT_PERCENT / 100));

  const finalUnitPrice = isSubscription ? subscriptionUnitPrice : baseSellingPrice;
  const totalSellingPrice = finalUnitPrice * quantity;
  const totalMrp = baseMrp * quantity;

  const hasDiscount = totalMrp > totalSellingPrice;
  const discountPercent = hasDiscount
    ? Math.round(((totalMrp - totalSellingPrice) / totalMrp) * 100)
    : 0;

  const allVariantsOutOfStock =
    availableVariants.length > 0 &&
    availableVariants.every((v) => v.stockQuantity !== undefined && Number(v.stockQuantity) <= 0);
  const selectedStock = selectedVariant?.stockQuantity !== undefined ? Number(selectedVariant.stockQuantity) : null;
  const singleVariantOutOfStock = availableVariants.length <= 1 && selectedStock !== null && selectedStock <= 0;
  const isOutOfStock = allVariantsOutOfStock || singleVariantOutOfStock;
  const maxSelectableQty =
    availableVariants.length <= 1 && selectedStock !== null && selectedStock > 0 ? selectedStock : 50;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (availableVariants.length > 1) {
      setShowPackModal(true);
      return;
    }
    setAddingToCart(true);
    try {
      addItem(product, selectedVariant, quantity, isSubscription);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch {
      // ignore
    } finally {
      setAddingToCart(false);
    }
  };

  const handleSelectPackAndAdd = (variant) => {
    if (variant.stockQuantity !== undefined && Number(variant.stockQuantity) <= 0) return;
    setSelectedVariantId(variant.id);
    addItem(product, variant, quantity, isSubscription);
    setAdded(true);
    setShowPackModal(false);
    setTimeout(() => setAdded(false), 2000);
  };

  const visualIngredients = getVisualIngredients(product.ingredients, product.name);

  // Use product's actual key benefits without truncating
  const keyBenefitsList = product.keyBenefits && product.keyBenefits.length > 0 ? product.keyBenefits : [];

  return (
    <div className="pt-2 pb-16 sm:py-8 lg:py-10 bg-white w-full overflow-x-clip">
      <div className="container-main w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-12 items-start w-full min-w-0">
          
          {/* ─── LEFT: Compact Product Gallery ────────────────────────────── */}
          <div className="w-full max-w-md lg:max-w-[480px] mx-auto min-w-0 lg:sticky lg:top-24 lg:self-start relative">
            <ProductGallery images={product.images} productName={product.name} />

            {/* Quick Wishlist Floating Button */}
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              className={`absolute top-2.5 right-2.5 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all shadow-xs active:scale-90 cursor-pointer ${
                wishlisted
                  ? 'bg-coral-500 text-white shadow-coral-500/30'
                  : 'bg-white/95 backdrop-blur-xs text-plum-900/60 hover:text-coral-500 hover:bg-white border border-plum-900/10'
              }`}
            >
              <Heart className={`w-4.5 h-4.5 transition-transform duration-200 ${wishlisted ? 'fill-white text-white scale-110' : ''}`} />
            </button>
          </div>

          {/* ─── RIGHT: Product Details ────────────────────────────────────── */}
          <div className="w-full min-w-0 max-w-full">
            
            {/* Category badge + Rating row + Product Badges */}
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('customer-reviews-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#f3fafc] hover:bg-[#e2f5f9] text-plum-900 border border-plum-900/10 text-xs font-bold transition-colors cursor-pointer"
                title="View or write customer reviews"
              >
                <span className={reviewCount > 0 ? 'text-[#0180a1] font-black' : 'text-plum-900/30 font-bold'}>★</span>
                <span>
                  {reviewCount > 0
                    ? `${averageRating} (${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'})`
                    : '0.0 (0 reviews)'}
                </span>
              </button>

              {product.proteinType && (
                <span className="text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200/60 px-2.5 py-0.5 rounded-full">
                  🥩 {product.proteinType}
                </span>
              )}

              {product.category?.name && (
                <span className="text-[11px] font-bold text-plum-900/70 bg-butter-300/40 border border-butter-300/60 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  {product.category.name}
                </span>
              )}

              {product.foodType === 'TRIAL_PACK' && !product.badge && (
                <span className="text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200/60 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Curated Trial Pack
                </span>
              )}

              {product.foodType === 'MULTI_PACK' && !product.badge && (
                <span className="text-[11px] font-bold text-[#003a6c] bg-[#f3fafc] border border-[#98d5e7] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Value Multi-Pack
                </span>
              )}
            </div>

            {/* Title + Human Grade Badge Row */}
            <div className="flex items-start justify-between gap-3 mb-2.5">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-plum-900 leading-tight tracking-tight break-words">
                {product.name}
              </h1>

              {/* Human Grade Cloche Badge */}
              <div className="flex flex-col items-center shrink-0 text-center pl-2 pt-0.5">
                <div className="w-10 h-10 rounded-full bg-[#fef9c3] border border-[#fde047]/80 flex items-center justify-center text-plum-900 mb-0.5 shadow-2xs">
                  <svg className="w-5 h-5 text-plum-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 4V2" />
                    <path d="M4 12a8 8 0 0 1 16 0H4z" />
                    <path d="M2 15h20" />
                    <path d="M5 18h14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" />
                  </svg>
                </div>
                <span className="text-[10px] font-extrabold text-plum-900 uppercase tracking-tight leading-none whitespace-nowrap">
                  Human Grade
                </span>
              </div>
            </div>

            {/* Whole Food Ingredients Strip (from fed data) */}
            {product.highlightIngredients && (
              <div className="text-xs text-plum-900/80 mb-3 bg-[#f3fafc] border border-plum-900/10 rounded-lg px-3 py-2 leading-relaxed">
                <strong className="text-plum-900 font-bold">Key Whole Foods: </strong>
                <span>{product.highlightIngredients}</span>
              </div>
            )}

            {/* Universal Praso Quality Guarantees: Universal, crisp, never truncated */}
            <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-2 py-2.5 my-3 border-y border-plum-900/10">
              {BRAND_GUARANTEES.map((guarantee, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs sm:text-[13px] text-plum-900 font-medium">
                  <Check className="w-4 h-4 text-teal-700 stroke-[3] shrink-0" />
                  <span className="leading-snug">{guarantee}</span>
                </div>
              ))}
            </div>

            {/* Pricing Section */}
            <div className="mb-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-normal text-plum-900 tracking-tight">
                  {formatPrice(totalSellingPrice)}
                </span>
                {hasDiscount && (
                  <span className="text-base text-plum-900/40 line-through font-normal">
                    {formatPrice(totalMrp)}
                  </span>
                )}
                {hasDiscount && (
                  <span className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200/60 px-2 py-0.5 rounded-md uppercase tracking-wide">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
            </div>

            {/* Pack selection modal appears ONLY when adding multi-variant product to cart */}
            {showPackModal && availableVariants.length > 1 && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/60 backdrop-blur-xs">
                <div className="fixed inset-0" onClick={() => setShowPackModal(false)} />
                <div className="relative z-10 w-full max-w-md bg-white rounded-2xl p-5 sm:p-6 shadow-2xl border border-[#fde047]/60 max-h-[88vh] overflow-y-auto">
                  <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-plum-900/10">
                    <div>
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/70 px-2.5 py-0.5 rounded-full">
                        Choose Your Pack
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-plum-900 mt-1">
                        {product.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPackModal(false)}
                      className="w-8 h-8 rounded-full bg-plum-900/5 hover:bg-plum-900/10 text-plum-900 flex items-center justify-center cursor-pointer"
                      aria-label="Close pack selector"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5 my-4">
                    {availableVariants.map((v) => {
                      const vUnitPrice = isSubscription
                        ? Math.floor(Number(v.sellingPrice) * (1 - SUBSCRIPTION_DISCOUNT_PERCENT / 100))
                        : Number(v.sellingPrice);
                      const vOut = v.stockQuantity !== undefined && Number(v.stockQuantity) <= 0;
                      const vLow = !vOut && v.stockQuantity !== undefined && Number(v.stockQuantity) <= 5;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={vOut}
                          onClick={() => handleSelectPackAndAdd(v)}
                          className={`w-full p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 text-left group ${
                            vOut
                              ? 'border-stone-200 bg-stone-50 opacity-65 cursor-not-allowed'
                              : 'border-plum-900/15 hover:border-[#0180a1] bg-white hover:bg-white cursor-pointer'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-extrabold text-[#003a6c]">
                                {v.name}
                              </span>
                              {v.badge && !vOut && (
                                <span className="text-[9px] font-extrabold text-[#003a6c] bg-[#fef9c3] border border-[#fde047]/70 px-2 py-0.5 rounded-full uppercase">
                                  {v.badge}
                                </span>
                              )}
                              {vLow && (
                                <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                  Only {v.stockQuantity} left
                                </span>
                              )}
                            </div>
                            {v.subtitle && (
                              <p className="text-[11px] text-[#003a6c]/65 mt-0.5">{v.subtitle}</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            {vOut ? (
                              <span className="text-xs font-bold text-stone-500 uppercase">Out of Stock</span>
                            ) : (
                              <>
                                <span className="block text-sm font-black text-[#003a6c]">
                                  {formatPrice(vUnitPrice * quantity)}
                                </span>
                                {v.mrp > vUnitPrice && (
                                  <span className="block text-[10px] text-[#003a6c]/40 line-through">
                                    {formatPrice(Number(v.mrp) * quantity)}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Trial Pack / Multi Pack Visual Contents Breakdown */}
            {(product.foodType === 'TRIAL_PACK' || product.foodType === 'MULTI_PACK' || product.breakdown) && (
              <div className="mb-5 p-4 bg-[#f4fafc] rounded-2xl border border-[#0180a1]/15 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#0180a1] shrink-0" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#003a6c]">What’s Inside</span>
                  </div>
                  {product.totalWeight && (
                    <span className="text-[11px] font-bold text-[#003a6c] bg-white border border-[#003a6c]/10 px-2.5 py-0.5 rounded-full">
                      {product.totalWeight}
                    </span>
                  )}
                </div>

                {product.breakdown && product.breakdown.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {product.breakdown.map((item, i) => {
                      const boxImg = MEAL_BOX_IMAGE_MAP[item.mealId];
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#003a6c]/10 shadow-2xs"
                        >
                          {boxImg ? (
                            <div className="relative w-11 h-11 rounded-lg bg-white border border-[#003a6c]/8 shrink-0 overflow-hidden p-1">
                              <Image
                                src={boxImg}
                                alt={item.name}
                                fill
                                sizes="44px"
                                className="object-contain p-0.5"
                              />
                            </div>
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <span className="inline-block text-[10px] font-black text-[#0180a1] bg-[#e0f5f9] px-1.5 py-0.5 rounded mb-0.5">
                              {item.count}x Pack
                            </span>
                            <p className="text-xs font-bold text-[#003a6c] truncate">{item.name}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Quantity Selector */}
            <div className="mb-5">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-bold text-plum-900">Quantity:</span>
                {selectedStock !== null && selectedStock > 0 && selectedStock <= 5 && (
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Only {selectedStock} left in stock
                  </span>
                )}
              </div>
              <div className="inline-flex items-center border border-plum-900/15 rounded-xl bg-white overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center text-plum-900 hover:text-teal-700 hover:bg-teal-50/60 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-normal text-plum-900" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(maxSelectableQty, quantity + 1))}
                  disabled={isOutOfStock || quantity >= maxSelectableQty}
                  className="w-10 h-10 flex items-center justify-center text-plum-900 hover:text-teal-700 hover:bg-teal-50/60 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Main Full-Width Solid ADD TO CART Button (Matching Cart Buttons) */}
            <button
              id="add-to-cart-btn"
              type="button"
              onClick={handleAddToCart}
              disabled={addingToCart || isOutOfStock}
              className={`w-full py-4 px-6 rounded-xl font-bold text-sm tracking-wider uppercase transition-all flex items-center justify-center gap-2 mb-6 shadow-md ${
                isOutOfStock
                  ? 'bg-stone-200 text-stone-500 cursor-not-allowed shadow-none'
                  : added
                  ? 'bg-[#016986] text-white shadow-[#016986]/20 cursor-pointer'
                  : 'bg-[#0180a1] hover:bg-[#15aec0] active:scale-[0.99] text-white shadow-[#0180a1]/25 cursor-pointer'
              }`}
            >
              {isOutOfStock ? (
                <span>Out of Stock</span>
              ) : addingToCart ? (
                'Adding…'
              ) : added ? (
                <span className="inline-flex items-center gap-2">
                  <Check className="w-5 h-5" />
                  <span>Added to Cart</span>
                </span>
              ) : (
                'ADD TO CART'
              )}
            </button>

            {/* Wishlist Feedback Toast */}
            {wishlistToast && (
              <div className="mb-5 inline-flex items-center gap-2 bg-coral-50 border border-coral-200 text-coral-700 text-xs font-bold px-3.5 py-2 rounded-md animate-fade-in shadow-xs">
                <Heart className="w-3.5 h-3.5 fill-coral-500 text-coral-500" />
                <span>{wishlistToast}</span>
                <Link href="/wishlist" className="underline hover:text-coral-900 ml-1 font-extrabold">
                  View Wishlist →
                </Link>
              </div>
            )}

            {/* ─── Collapsible Accordions ─── */}
            <div className="border-t border-plum-900/10 divide-y divide-plum-900/10">
              
              {/* 1. Delivery Details Accordion */}
              <div className="py-3.5">
                <button
                  type="button"
                  onClick={() => toggleAccordion('delivery')}
                  className="w-full flex items-center justify-between text-left font-bold text-sm text-plum-900 cursor-pointer"
                >
                  <span>Delivery Details</span>
                  <ChevronDown
                    className={`w-4 h-4 text-plum-900/60 transition-transform duration-200 ${
                      expandedSection.delivery ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {expandedSection.delivery && (
                  <div className="pt-3 space-y-3 text-xs text-plum-900/80 animate-fade-in">
                    <div className="flex items-start gap-2.5 p-3 bg-butter-50/70 rounded-xl border border-plum-900/10">
                      <Snowflake className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-plum-900">Refrigerated Fresh Delivery</p>
                        <p className="font-normal text-plum-900/70 mt-0.5">
                          Delivered cold in insulated, temperature-controlled packaging right to your doorstep.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 p-3 bg-butter-50/70 rounded-xl border border-plum-900/10">
                      <Calendar className="w-4 h-4 text-coral-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-plum-900">Shelf Life &amp; Storage</p>
                        <p className="font-normal text-plum-900/70 mt-0.5">
                          Keep refrigerated (up to 30 days unopened) or frozen (up to 6 months). Serve within 48 hours once opened.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Whole Food Ingredients Accordion */}
              {product.ingredients && (
                <div className="py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleAccordion('ingredients')}
                    className="w-full flex items-center justify-between text-left font-bold text-sm text-plum-900 cursor-pointer"
                  >
                    <span>Whole Food Ingredients</span>
                    <ChevronDown
                      className={`w-4 h-4 text-plum-900/60 transition-transform duration-200 ${
                        expandedSection.ingredients ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {expandedSection.ingredients && (
                    <div className="pt-3 space-y-4 text-xs text-plum-900/80 animate-fade-in">
                      {/* Visualized Ingredient Circle Avatars */}
                      <div className="flex flex-wrap items-start gap-3">
                        {visualIngredients.map((ing, idx) => (
                          <div key={idx} className="flex flex-col items-center text-center w-[64px]">
                            <div className="relative w-12 h-12 rounded-full overflow-hidden bg-butter-50 border border-plum-900/15 p-0.5 shadow-2xs flex items-center justify-center">
                              <div className="relative w-full h-full rounded-full overflow-hidden">
                                <Image src={ing.image} alt={ing.name} fill sizes="48px" className="object-cover" />
                              </div>
                            </div>
                            <span className="font-bold text-[10px] text-plum-900 mt-1 leading-tight">
                              {ing.name}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Ingredient Benefits from Laboratory / Master Recipe */}
                      {product.ingredientBenefits && product.ingredientBenefits.length > 0 && (
                        <div className="bg-white rounded-xl border border-plum-900/10 overflow-hidden shadow-2xs">
                          <div className="bg-plum-900/[0.04] px-3.5 py-2.5 border-b border-plum-900/10 flex items-center justify-between">
                            <p className="font-bold text-plum-900 text-xs">Ingredient Nutritional Contributions</p>
                            <span className="text-[10px] text-teal-800 font-semibold bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/50">
                              Master Recipe Specification
                            </span>
                          </div>
                          <div className="divide-y divide-plum-900/5 max-h-80 overflow-y-auto">
                            {product.ingredientBenefits.map((item, idx) => (
                              <div key={idx} className="p-3 text-xs flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 hover:bg-butter-50/40 transition-colors">
                                <span className="font-bold text-plum-900 sm:w-2/5 shrink-0 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-peach-500 shrink-0" />
                                  <span>{item.ingredient}</span>
                                </span>
                                <span className="text-plum-900/75 leading-relaxed sm:flex-1">{item.contribution}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recipe-Specific Key Benefits (fully rendered without truncation) */}
                      {product.keyBenefits && product.keyBenefits.length > 0 && (
                        <div className="bg-white rounded-xl p-3.5 border border-plum-900/10 space-y-2">
                          <p className="font-bold text-plum-900 text-xs">Recipe Key Benefits</p>
                          <ul className="space-y-1.5">
                            {product.keyBenefits.map((benefit, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs text-plum-900/85">
                                <Check className="w-3.5 h-3.5 text-teal-700 stroke-[3] shrink-0 mt-0.5" />
                                <span className="leading-snug">{benefit}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Nutritional Information Accordion */}
              {product.nutritionalInfo && (
                <div className="py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleAccordion('nutrition')}
                    className="w-full flex items-center justify-between text-left font-bold text-sm text-plum-900 cursor-pointer"
                  >
                    <span>Nutritional Information</span>
                    <ChevronDown
                      className={`w-4 h-4 text-plum-900/60 transition-transform duration-200 ${
                        expandedSection.nutrition ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {expandedSection.nutrition && (
                    <div className="pt-3 animate-fade-in space-y-2.5">
                      {product.keyFeatures && (
                        <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200/50 text-xs text-teal-900 font-medium">
                          <strong>Key Profile:</strong> {product.keyFeatures}
                        </div>
                      )}
                      <div className="overflow-hidden rounded-xl border border-plum-900/10">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-plum-900/[0.04]">
                              <th className="text-left px-3 py-2 font-bold text-plum-900">Nutrient (Per 100g wet food)</th>
                              <th className="text-right px-3 py-2 font-bold text-plum-900">Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(product.nutritionalInfo).map(([key, val], i) => (
                              <tr key={key} className={i % 2 === 0 ? 'bg-white' : 'bg-plum-900/[0.015]'}>
                                <td className="px-3 py-2 text-plum-900/70 capitalize font-medium">
                                  {key === 'dietaryFibre'
                                    ? 'Dietary Fibre'
                                    : key === 'carbohydrates'
                                    ? 'Carbohydrates'
                                    : key.replace(/([A-Z])/g, ' $1').trim()}
                                </td>
                                <td className="px-3 py-2 text-plum-900 font-bold text-right">{val}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-[11px] text-plum-900/50 leading-relaxed italic">
                        * Values per 100 g of wet food. Carbohydrates include total dietary fibre. Formulated to meet complete and balanced canine nutritional requirements.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* 4. Feeding & Portion Guide Accordion */}
              {product.feedingGuide && (
                <div className="py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleAccordion('feeding')}
                    className="w-full flex items-center justify-between text-left font-bold text-sm text-plum-900 cursor-pointer"
                  >
                    <span>Feeding Guide</span>
                    <ChevronDown
                      className={`w-4 h-4 text-plum-900/60 transition-transform duration-200 ${
                        expandedSection.feeding ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {expandedSection.feeding && (
                    <div className="pt-3 space-y-3 text-xs animate-fade-in">
                      <div className="overflow-hidden rounded-xl border border-plum-900/10">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-plum-900/[0.04]">
                              <th className="text-left px-3 py-2 font-bold text-plum-900">
                                Dog Weight
                              </th>
                              <th className="text-right px-3 py-2 font-bold text-plum-900">Daily Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {product.feedingGuide.map((row, i) => (
                              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-plum-900/[0.015]'}>
                                <td className="px-3 py-2 text-plum-900/70 font-medium">{row.weight}</td>
                                <td className="px-3 py-2 text-plum-900 font-bold text-right">{row.daily}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {product.suitableFor && (
                        <p className="text-xs text-plum-900/70 font-normal">
                          <strong className="font-bold text-plum-900">Suitable for:</strong> {product.suitableFor}
                        </p>
                      )}
                      {product.dietChangeGuide && (
                        <p className="text-xs text-[#003a6c] bg-[#f3fafc] p-2.5 rounded-lg border border-[#98d5e7] font-normal">
                          <strong className="font-bold text-[#003a6c]">Feeding tip:</strong> {product.dietChangeGuide}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ─── Real Customer Reviews Section ─── */}
            <ProductReviews
              productId={product.id}
              productSlug={product.slug}
              productName={product.name}
              reviews={reviews}
              onAddReview={handleAddReview}
            />

          </div>
        </div>
      </div>

      {/* ─── MOBILE STICKY BOTTOM BAR (Product-Specific) ───────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-plum-900/10 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] px-4 py-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3 max-w-md mx-auto">
          {/* Left: Product & variant name, price, MRP strikethrough, discount pill */}
          <div className="min-w-0 flex-1">
            <div className="text-xs text-plum-900/80 font-medium truncate underline underline-offset-2">
              {selectedVariant.name || product.name}
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base font-normal text-plum-900">
                {formatPrice(totalSellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-plum-900/40 line-through font-normal">
                  {formatPrice(totalMrp)}
                </span>
              )}
              {hasDiscount && (
                <span className="text-[10px] font-bold text-white bg-teal-700 px-1.5 py-0.2 rounded-sm uppercase">
                  {discountPercent}% off
                </span>
              )}
            </div>
          </div>

          {/* Right: Solid ADD TO CART Button (Matching Cart Buttons) */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={addingToCart}
            className="px-6 py-3 rounded-xl bg-[#0180a1] hover:bg-[#003a6c] active:scale-95 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-[#0180a1]/20 shrink-0 cursor-pointer"
          >
            {added ? 'ADDED ✓' : 'ADD TO CART'}
          </button>
        </div>
      </div>
    </div>
  );
}
