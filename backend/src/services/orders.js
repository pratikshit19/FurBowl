import prisma from '../config/database.js';

const FREE_SHIPPING_THRESHOLD = 0;
const SHIPPING_FEE = 0;

const SLUG_ALIASES = {
  'paneer-vegetables': 'paneer-rice-feast',
  'lamb-lentils': 'lamb-lentil-harvest',
  'chicken-vegetables': 'chicken-harvest',
  'chicken-rice-vegetables': 'chicken-homestyle',
  'egg-superfood': 'golden-egg-quinoa',
  'paneer-delight': 'paneer-greens',
  'bone-broth': 'golden-chicken-broth',
  'chicken-broth': 'golden-chicken-broth',
};

// Server-side authoritative prices for pack/bundle items not yet stored as separate DB variants
const SERVER_BUNDLE_PRICES = {
  'all-recipes-trial-pack': 699,
  'chicken-lovers-trial-pack': 649,
  'meat-lovers-trial-pack': 699,
  'chicken-egg-trial-pack': 649,
  'meat-veggie-variety-pack': 699,
  'plan-pack-of-6': 600,
  'plan-pack-of-10': 930,
  'plan-pack-of-14': 1260,
  'pack-of-6': 600,
  'pack-of-10': 930,
  'pack-of-14': 1260,
};

const SERVER_RECIPE_PACK_PRICES = {
  'chicken-vegetables': { 1: 120, 6: 600, 10: 930, 14: 1260 },
  'chicken-harvest': { 1: 120, 6: 600, 10: 930, 14: 1260 },
  'chicken-rice-vegetables': { 1: 120, 6: 600, 10: 930, 14: 1260 },
  'chicken-homestyle': { 1: 120, 6: 600, 10: 930, 14: 1260 },
  'egg-superfood': { 1: 110, 6: 630, 10: 990, 14: 1345 },
  'golden-egg-quinoa': { 1: 110, 6: 630, 10: 990, 14: 1345 },
  'lamb-lentils': { 1: 150, 6: 750, 10: 1180, 14: 1595 },
  'lamb-lentil-harvest': { 1: 150, 6: 750, 10: 1180, 14: 1595 },
  'chicken-broth': { 1: 110, 6: 550, 10: 870, 14: 1175 },
  'golden-chicken-broth': { 1: 110, 6: 550, 10: 870, 14: 1175 },
  'paneer-delight': { 1: 130, 6: 630, 10: 990, 14: 1345 },
  'paneer-greens': { 1: 130, 6: 630, 10: 990, 14: 1345 },
  'paneer-vegetables': { 1: 130, 6: 630, 10: 990, 14: 1345 },
  'paneer-rice-feast': { 1: 130, 6: 630, 10: 990, 14: 1345 },
};

function resolveServerUnitPrice(item, matchedVariant, matchedExactDbVariant, packBundles = []) {
  if (matchedExactDbVariant && matchedVariant) {
    return Number(matchedVariant.sellingPrice);
  }
  const slugLower = String(item.slug || '').toLowerCase();
  const variantLower = String(item.variantId || '').toLowerCase();
  const productLower = String(item.productId || '').toLowerCase();

  for (const pack of packBundles) {
    const packSlug = String(pack.slug || '').toLowerCase();
    const packId = String(pack.id || '').toLowerCase();
    if (
      slugLower === packSlug ||
      productLower === packId ||
      variantLower.includes(packSlug) ||
      productLower.includes(packSlug)
    ) {
      return Number(pack.sellingPrice);
    }
  }

  for (const [key, bundlePrice] of Object.entries(SERVER_BUNDLE_PRICES)) {
    if (slugLower === key || variantLower.includes(key) || productLower.includes(key)) {
      return bundlePrice;
    }
  }

  const packMatch = variantLower.match(/-(6|10|14)$/) || productLower.match(/-pack-(6|10|14)$/);
  if (packMatch) {
    const count = Number(packMatch[1]);
    const recipePrices = SERVER_RECIPE_PACK_PRICES[slugLower] || SERVER_RECIPE_PACK_PRICES[matchedVariant?.product?.slug?.toLowerCase()];
    if (recipePrices && recipePrices[count]) {
      return recipePrices[count];
    }
  }

  return matchedVariant ? Number(matchedVariant.sellingPrice) : 0;
}

/** Restore reserved productVariant stock & coupon usage inside an active Prisma transaction. */
export async function restoreOrderStockAndCoupon(tx, order) {
  const quantities = new Map();
  for (const item of order.items || []) {
    if (!item.variantId) continue;
    quantities.set(item.variantId, (quantities.get(item.variantId) || 0) + (Number(item.quantity) || 0));
  }
  await Promise.all(
    [...quantities.entries()].map(([variantId, qty]) =>
      tx.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: { increment: qty } },
      }).catch(() => {})
    )
  );
  if (order.couponId) {
    await tx.coupon.updateMany({
      where: { id: order.couponId, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    }).catch(() => {});
  }
}

function orderNumber() {
  return `PR${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 900 + 100)}`;
}

export async function createOrderFromItems({ userId, items, address, couponCode, paymentMethod }) {
  if (!Array.isArray(items) || items.length === 0) throw Object.assign(new Error('Your cart is empty.'), { statusCode: 400 });
  if (!address?.fullName || !/^\d{10}$/.test(address.phone || '') || !address.addressLine1 || !address.city || !address.state || !/^\d{6}$/.test(address.pincode || '')) {
    throw Object.assign(new Error('Please provide a complete deliverable address.'), { statusCode: 400 });
  }
  // Fetch all active products, variants & pack bundles to resolve pricing & SKUs authoritatively
  const [allVariants, activePackBundles] = await Promise.all([
    prisma.productVariant.findMany({
      where: { isActive: true, product: { isActive: true } },
      include: { product: { select: { id: true, name: true, slug: true } } },
    }),
    prisma.packBundle.findMany({
      where: { isActive: true },
    }).catch(() => []),
  ]);

  const variantById = new Map(allVariants.map((v) => [v.id, v]));
  const variantBySku = new Map(allVariants.map((v) => [v.sku.toLowerCase(), v]));
  const variantByProductId = new Map();
  const variantByProductSlug = new Map();
  for (const v of allVariants) {
    if (!variantByProductId.has(v.productId)) {
      variantByProductId.set(v.productId, v);
    }
    const slugKey = v.product.slug.toLowerCase();
    if (!variantByProductSlug.has(slugKey)) {
      variantByProductSlug.set(slugKey, v);
    }
  }

  const resolvedItems = [];
  for (const item of items) {
    const quantity = Number.parseInt(item.quantity, 10);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw Object.assign(new Error('One or more cart quantities are invalid.'), { statusCode: 400 });
    }

    let matchedVariant = item.variantId ? variantById.get(item.variantId) : null;
    let matchedExactDbVariant = Boolean(matchedVariant);

    if (!matchedVariant && item.productId) {
      matchedVariant = variantByProductId.get(item.productId) || null;
    }

    if (!matchedVariant && item.variantId) {
      const vidLower = String(item.variantId).toLowerCase();
      matchedVariant = variantBySku.get(vidLower);
      if (matchedVariant) matchedExactDbVariant = true;

      if (!matchedVariant) {
        for (const [slug, variant] of variantByProductSlug.entries()) {
          if (vidLower.includes(slug)) {
            matchedVariant = variant;
            break;
          }
        }
      }

      if (!matchedVariant) {
        for (const [alias, canonicalSlug] of Object.entries(SLUG_ALIASES)) {
          if (vidLower.includes(alias)) {
            matchedVariant = variantByProductSlug.get(canonicalSlug);
            break;
          }
        }
      }
    }

    if (!matchedVariant && item.slug) {
      const sLower = String(item.slug).toLowerCase();
      matchedVariant = variantByProductSlug.get(sLower) || variantByProductSlug.get(SLUG_ALIASES[sLower]);
    }

    if (!matchedVariant && allVariants.length > 0) {
      matchedVariant = allVariants[0];
    }

    if (!matchedVariant) {
      throw Object.assign(new Error('A product in your cart is no longer available.'), { statusCode: 409 });
    }

    const unitPrice = resolveServerUnitPrice(item, matchedVariant, matchedExactDbVariant, activePackBundles);
    resolvedItems.push({
      variant: matchedVariant,
      quantity,
      isSubscription: Boolean(item.isSubscription),
      unitPrice,
    });
  }

  const quantities = new Map();
  for (const r of resolvedItems) {
    quantities.set(r.variant.id, (quantities.get(r.variant.id) || 0) + r.quantity);
  }

  for (const [variantId, qty] of quantities.entries()) {
    const variant = variantById.get(variantId);
    if (variant && variant.stockQuantity < qty) {
      throw Object.assign(new Error('One or more items are currently out of stock.'), { statusCode: 409 });
    }
  }

  const subtotal = resolvedItems.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);

  let coupon = null;
  let discount = 0;
  if (couponCode) {
    coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
    const now = new Date();
    if (!coupon || !coupon.isActive || coupon.validFrom > now || coupon.validUntil < now || (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) || (coupon.minOrderValue && subtotal < Number(coupon.minOrderValue))) {
      throw Object.assign(new Error('This coupon is no longer valid.'), { statusCode: 400 });
    }
    discount = coupon.type === 'PERCENTAGE' ? subtotal * Number(coupon.value) / 100 : Number(coupon.value);
    if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
    discount = Math.min(discount, subtotal);
  }
  let freeShippingEnabled = true;
  let freeShippingThreshold = FREE_SHIPPING_THRESHOLD;
  let shippingFee = SHIPPING_FEE;
  try {
    const storeSettings = await prisma.storeSetting.findUnique({ where: { id: 'default' } });
    if (storeSettings) {
      freeShippingEnabled = storeSettings.freeShippingEnabled !== false;
      freeShippingThreshold = Number(storeSettings.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD);
      shippingFee = Number(storeSettings.flatShippingFee ?? SHIPPING_FEE);
    }
  } catch {
    // Fallback to default shipping rules if store_settings is not yet initialized
  }
  const shipping = freeShippingEnabled && subtotal >= freeShippingThreshold ? 0 : shippingFee;
  const total = Math.max(0, subtotal - discount + shipping);

  const createdOrder = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber: orderNumber(),
        userId,
        shippingAddressSnapshot: address,
        billingAddressSnapshot: address,
        subtotal,
        discountAmount: discount,
        shippingAmount: shipping,
        taxAmount: 0,
        total,
        couponId: coupon?.id,
        couponCode: coupon?.code,
        paymentMethod,
        paymentStatus: paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING',
        items: {
          create: resolvedItems.map((r) => ({
            productId: r.variant.product.id,
            variantId: r.variant.id,
            productNameSnapshot: r.variant.product.name,
            variantNameSnapshot: r.variant.name,
            priceSnapshot: r.unitPrice,
            quantity: r.quantity,
            total: r.unitPrice * r.quantity,
            isSubscription: r.isSubscription,
          })),
        },
      },
      include: { items: true },
    });

    await Promise.all(
      [...quantities.entries()].map(([variantId, qty]) =>
        tx.productVariant.update({
          where: { id: variantId },
          data: { stockQuantity: { decrement: qty } },
        })
      )
    );

    if (coupon) await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    return created;
  });

  if (userId) {
    try {
      await computeAndSyncUserOrderStats(userId);
    } catch (statsErr) {
      console.error('Failed to sync order stats after order creation:', statsErr.message);
    }
  }

  return createdOrder;
}

export async function computeAndSyncUserOrderStats(userId) {
  if (!userId) return null;

  const orders = await prisma.order.findMany({
    where: {
      userId,
      OR: [
        { paymentStatus: 'PAID' },
        { paymentMethod: 'COD', fulfillmentStatus: { not: 'CANCELLED' } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: { items: true },
  });

  if (!orders || orders.length === 0) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        mostOrderedProduct: null,
        lastOrderDate: null,
        lastOrderSummary: null,
        lastOrderStatus: null,
      },
    }).catch(() => {});

    return {
      mostOrderedProduct: null,
      lastOrderDate: null,
      lastOrderSummary: null,
      lastOrderStatus: null,
      triedRecipes: [],
      recipesTriedCount: 0,
      totalOrders: 0,
    };
  }

  const productCounts = {};
  const triedRecipesSet = new Set();

  for (const order of orders) {
    for (const item of order.items) {
      const name = (item.productNameSnapshot || '').trim();
      if (name) {
        productCounts[name] = (productCounts[name] || 0) + (item.quantity || 1);
        triedRecipesSet.add(name);
      }
    }
  }

  let mostOrderedProduct = null;
  let maxCount = -1;
  for (const [name, count] of Object.entries(productCounts)) {
    if (count > maxCount) {
      maxCount = count;
      mostOrderedProduct = name;
    }
  }

  const latestOrder = orders[0];
  const lastOrderDate = latestOrder ? latestOrder.createdAt : null;
  const lastOrderStatus = latestOrder ? latestOrder.fulfillmentStatus : null;
  let lastOrderSummary = null;

  if (latestOrder) {
    const d = new Date(latestOrder.createdAt);
    const monthYear = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    let statusLabel = 'Fresh Order Placed';
    if (latestOrder.fulfillmentStatus === 'DELIVERED') {
      statusLabel = 'Delivered Fresh';
    } else if (latestOrder.fulfillmentStatus === 'SHIPPED') {
      statusLabel = 'Dispatched Fresh';
    } else if (latestOrder.fulfillmentStatus === 'PROCESSING') {
      statusLabel = 'Preparing Fresh';
    }
    lastOrderSummary = `${statusLabel} (${monthYear})`;
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      mostOrderedProduct,
      lastOrderDate,
      lastOrderSummary,
      lastOrderStatus,
    },
  }).catch((err) => {
    console.error('Failed to sync user order stats to Supabase:', err.message);
  });

  return {
    mostOrderedProduct,
    lastOrderDate,
    lastOrderSummary,
    lastOrderStatus,
    triedRecipes: Array.from(triedRecipesSet),
    recipesTriedCount: triedRecipesSet.size,
    totalOrders: orders.length,
  };
}
