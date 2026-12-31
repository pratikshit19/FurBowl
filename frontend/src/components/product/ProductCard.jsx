'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, X } from 'lucide-react';
import { formatPrice } from '@/lib/constants';
import useCartStore from '@/store/cartStore';
import useWishlistStore from '@/store/wishlistStore';

const emptySubscribe = () => () => {};

export default function ProductCard({ product, priority = false }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [showPackModal, setShowPackModal] = useState(false);

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const { toggleItem, isWishlisted } = useWishlistStore();
  const wishlisted = isWishlisted(product.id || product.slug);

  const primaryImage = product.images?.[0];
  const imageUrl = primaryImage?.url || '';

  const primaryVariant = product.variants?.[0];
  const allOutOfStock =
    Array.isArray(product.variants) &&
    product.variants.length > 0 &&
    product.variants.every((v) => v.stockQuantity !== undefined && Number(v.stockQuantity) <= 0);
  const singleOutOfStock =
    (!product.variants || product.variants.length <= 1) &&
    primaryVariant?.stockQuantity !== undefined &&
    Number(primaryVariant.stockQuantity) <= 0;
  const isOutOfStock = allOutOfStock || singleOutOfStock;

  // Find this product's primary variant in the cart
  const cartItem = items.find(
    (i) => (primaryVariant?.id ? i.variantId === primaryVariant.id : i.productId === product.id) && !i.isSubscription
  );
  const currentQty = cartItem?.quantity || 0;

  const hasDiscount =
    primaryVariant &&
    Number(primaryVariant.mrp) > Number(primaryVariant.sellingPrice);
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(primaryVariant.mrp) - Number(primaryVariant.sellingPrice)) /
          Number(primaryVariant.mrp)) *
          100
      )
    : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.variants && product.variants.length > 1) {
      setShowPackModal(true);
      return;
    }
    if (!primaryVariant) return;
    addItem(product, primaryVariant, 1);
  };

  const handleIncrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem) {
      if (primaryVariant) addItem(product, primaryVariant, 1);
    } else {
      updateQuantity(cartItem.id, currentQty + 1);
    }
  };

  const handleDecrement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem) return;
    if (currentQty <= 1) {
      removeItem(cartItem.id);
    } else {
      updateQuantity(cartItem.id, currentQty - 1);
    }
  };

  return (
    <div className="group relative flex flex-col justify-between bg-white rounded-md overflow-hidden border border-[#003a6c]/10 hover:border-[#0180a1]/40 shadow-xs hover:shadow-md transition-all duration-300 transform hover:-translate-y-0.5 h-full">
      {/* Image & Badges Container */}
      <Link
        href={`/shop/${product.slug}`}
        className="relative block aspect-[4/3] bg-[#f4fafc] overflow-hidden p-2.5 sm:p-3 flex items-center justify-center border-b border-[#003a6c]/5"
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={primaryImage?.altText || product.name}
            fill
            priority={priority}
            className="object-contain p-2 group-hover:scale-105 transition-transform duration-500 ease-out filter drop-shadow-sm"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-plum-900/15">
            <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2.25 2.25 0 012.828 0L16 16m-2-2l1.586-1.586a2.25 2.25 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* Discount Badge */}
        {isOutOfStock ? (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-stone-700 text-white text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-sm shadow-sm tracking-wide">
            Out of Stock
          </div>
        ) : hasDiscount && discountPercent > 0 && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-[#0180a1] text-white text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-sm shadow-sm tracking-wide">
            {discountPercent}% OFF
          </div>
        )}

        {/* Broth / Special Badge */}
        {product.foodType === 'BROTH' && (
          <div className="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 bg-[#15aec0] text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-sm shadow-sm">
            Bone Broth
          </div>
        )}

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleItem(product);
          }}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            wishlisted
              ? 'bg-[#f4fafc] text-[#0180a1] shadow-sm ring-1 ring-[#0180a1]/40'
              : 'bg-white/85 backdrop-blur-xs text-[#003a6c]/45 hover:text-[#0180a1] hover:bg-white shadow-2xs'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${wishlisted ? 'fill-[#0180a1] text-[#0180a1] scale-110' : ''}`} />
        </button>
      </Link>

      {/* Info Body */}
      <div className="px-2.5 sm:px-4 pt-3 sm:pt-4 pb-2.5 sm:pb-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Product Title */}
          <Link href={`/shop/${product.slug}`}>
            <h3 className="font-bold text-[#003a6c] text-xs sm:text-base leading-snug mb-1 group-hover:text-[#0180a1] transition-colors line-clamp-2 min-h-[34px] sm:min-h-[44px]">
              {product.name}
            </h3>
          </Link>

          {/* Description */}
          {product.shortDescription && (
            <p className="text-[11px] sm:text-xs text-[#003a6c]/60 line-clamp-2 leading-relaxed font-normal mb-2 min-h-[30px] sm:min-h-[34px]">
              {product.shortDescription}
            </p>
          )}
        </div>

        {/* Price */}
        <div className="border-t border-[#003a6c]/5 pt-2 mt-1">
          {primaryVariant ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-lg font-bold text-[#003a6c] leading-none">
                {formatPrice(primaryVariant.sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-[10px] sm:text-xs text-[#003a6c]/35 line-through font-normal">
                  {formatPrice(primaryVariant.mrp)}
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-[#003a6c]/35 font-normal">Price unavailable</span>
          )}
        </div>
      </div>

      {/* Edge-to-Edge Action Button Footer */}
      {isHydrated && currentQty > 0 ? (
        <div className="flex items-center justify-between bg-[#003a6c] text-white rounded-none h-9 sm:h-10 w-full overflow-hidden font-bold text-xs select-none">
          <button
            type="button"
            onClick={handleDecrement}
            className="w-10 h-full flex items-center justify-center hover:bg-[#0180a1] active:scale-90 transition-all cursor-pointer rounded-none"
            aria-label="Decrease quantity"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" />
            </svg>
          </button>
          <span className="flex-1 text-center font-extrabold text-xs">
            {currentQty}
          </span>
          <button
            type="button"
            onClick={handleIncrement}
            className="w-10 h-full flex items-center justify-center hover:bg-[#0180a1] active:scale-90 transition-all cursor-pointer rounded-none"
            aria-label="Increase quantity"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className={`w-full flex items-center justify-center gap-1.5 py-2.5 h-9 sm:h-10 rounded-none text-xs sm:text-sm font-bold transition-all ${
            isOutOfStock
              ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
              : 'active:scale-98 bg-[#0180a1] hover:bg-[#003a6c] text-white cursor-pointer'
          }`}
        >
          <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
        </button>
      )}

      {showPackModal && product.variants && product.variants.length > 1 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-plum-950/60 backdrop-blur-xs"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowPackModal(false);
          }}
        >
          <div
            className="relative z-10 w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl border border-[#fde047]/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-plum-900/10">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#003a6c] bg-[#fef9c3] px-2.5 py-0.5 rounded-full">
                  Choose Pack Size
                </span>
                <h4 className="text-sm font-extrabold text-[#003a6c] mt-1">{product.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowPackModal(false)}
                className="w-7 h-7 rounded-full bg-plum-900/5 hover:bg-plum-900/10 flex items-center justify-center cursor-pointer"
                aria-label="Close pack options"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mt-3.5">
              {product.variants.map((v) => {
                const vOut = v.stockQuantity !== undefined && Number(v.stockQuantity) <= 0;
                return (
                  <button
                    key={v.id || v.name}
                    type="button"
                    disabled={vOut}
                    onClick={() => {
                      if (vOut) return;
                      addItem(product, v, 1);
                      setShowPackModal(false);
                    }}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all ${
                      vOut
                        ? 'border-stone-200 bg-stone-50 opacity-65 cursor-not-allowed'
                        : 'border-plum-900/15 hover:border-[#0180a1] bg-white hover:bg-white cursor-pointer'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-extrabold text-[#003a6c] block">{v.name || v.size}</span>
                      {v.subtitle && <span className="text-[10px] text-[#003a6c]/60">{v.subtitle}</span>}
                    </div>
                    <span className={`text-xs font-black ${vOut ? 'text-stone-500' : 'text-[#0180a1]'}`}>
                      {vOut ? 'Out of Stock' : formatPrice(v.sellingPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
