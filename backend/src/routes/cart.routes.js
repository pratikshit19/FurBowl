import { Router } from 'express';
import prisma from '../config/database.js';
import { verifyAccessToken } from '../utils/token.js';

const router = Router();

// Middleware to authenticate user via Bearer token or cookie
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : req.cookies?.refreshToken; // fallback to cookie if access token not directly passed

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = verifyAccessToken(token);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

/**
 * Format CartItem record for frontend consumption
 */
const formatCartItem = (item) => ({
  id: item.id,
  productId: item.productId,
  variantId: item.variantId,
  productName: item.product.name,
  variantName: item.variant.name,
  slug: item.product.slug,
  imageUrl: item.product.images?.[0]?.url || null,
  isVeg: item.product.isVeg,
  price: Number(item.variant.sellingPrice),
  mrp: Number(item.variant.mrp),
  quantity: item.quantity,
  isSubscription: item.isSubscription,
});

const CART_ITEM_INCLUDE = {
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      isVeg: true,
      images: { select: { url: true }, take: 1 },
    },
  },
  variant: {
    select: {
      id: true,
      name: true,
      sellingPrice: true,
      mrp: true,
    },
  },
};

const SLUG_ALIAS_GROUPS = [
  ['chicken-vegetables', 'chicken-harvest'],
  ['chicken-rice-vegetables', 'chicken-homestyle'],
  ['egg-superfood', 'golden-egg-quinoa'],
  ['paneer-vegetables', 'paneer-rice-feast'],
  ['paneer-delight', 'paneer-greens'],
  ['lamb-lentils', 'lamb-lentil-harvest'],
  ['chicken-broth', 'golden-chicken-broth'],
];

const UUID_PREFIX_REGEX = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

function getSlugCandidates(requestedSlug) {
  const clean = String(requestedSlug || '').toLowerCase().trim();
  if (!clean) return [];
  const group = SLUG_ALIAS_GROUPS.find((g) => g.includes(clean));
  return group || [clean];
}

function resolveActiveProductAndVariant(allVariants, { productId, variantId, slug }) {
  const variantById = new Map(allVariants.map((v) => [v.id, v]));
  const variantBySku = new Map(allVariants.map((v) => [v.sku.toLowerCase(), v]));
  const variantByProductId = new Map();
  const variantBySlug = new Map();
  for (const v of allVariants) {
    if (!variantByProductId.has(v.productId)) {
      variantByProductId.set(v.productId, v);
    }
    const productSlug = v.product.slug.toLowerCase();
    if (!variantBySlug.has(productSlug)) {
      variantBySlug.set(productSlug, v);
    }
  }

  // 1. Exact active variant UUID
  if (variantId && variantById.has(variantId)) {
    const matched = variantById.get(variantId);
    return { product: matched.product, variant: matched };
  }

  // 2. Exact active SKU
  if (variantId) {
    const skuMatch = variantBySku.get(String(variantId).toLowerCase());
    if (skuMatch) return { product: skuMatch.product, variant: skuMatch };
  }

  // 3. Exact active product UUID
  if (productId && variantByProductId.has(productId)) {
    const matched = variantByProductId.get(productId);
    return { product: matched.product, variant: matched };
  }

  // 4. Slug or storefront alias resolution
  const slugCandidates = getSlugCandidates(slug);
  for (const candidate of slugCandidates) {
    if (variantBySlug.has(candidate)) {
      const matched = variantBySlug.get(candidate);
      return { product: matched.product, variant: matched };
    }
  }

  // 5. Fallback alias extraction from synthetic productId / variantId (e.g. variant-chicken-vegetables)
  const syntheticSources = [productId, variantId].filter(Boolean).map((v) => String(v).toLowerCase());
  for (const source of syntheticSources) {
    for (const [dbSlug, v] of variantBySlug.entries()) {
      if (source === dbSlug || source.includes(dbSlug)) {
        return { product: v.product, variant: v };
      }
    }
    for (const group of SLUG_ALIAS_GROUPS) {
      for (const alias of group) {
        if (source === alias || source.includes(alias)) {
          const matchedSlug = group.find((c) => variantBySlug.has(c));
          if (matchedSlug) {
            const v = variantBySlug.get(matchedSlug);
            return { product: v.product, variant: v };
          }
        }
      }
    }
  }

  return null;
}

// GET /api/v1/cart — Fetch user's cart items
router.get('/', authenticate, async (req, res, next) => {
  try {
    const cartItems = await prisma.cartItem.findMany({
      where: {
        userId: req.userId,
        product: { isActive: true },
        variant: { isActive: true },
      },
      include: CART_ITEM_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });

    res.json({
      items: cartItems.map(formatCartItem),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/cart/items — Add or increment item in cart
router.post('/items', authenticate, async (req, res, next) => {
  try {
    const { productId, variantId, slug, quantity = 1, isSubscription = false } = req.body;

    if (!slug && (!productId || !variantId)) {
      return res.status(400).json({ error: 'productId and variantId (or slug) are required' });
    }

    const allVariants = await prisma.productVariant.findMany({
      where: { isActive: true, product: { isActive: true } },
      include: { product: { select: { id: true, name: true, slug: true } } },
      orderBy: { sortOrder: 'asc' },
    });

    const resolved = resolveActiveProductAndVariant(allVariants, { productId, variantId, slug });
    if (!resolved) {
      return res.status(409).json({ error: 'Product is no longer available' });
    }

    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    // Check if item already exists for this user
    const existing = await prisma.cartItem.findFirst({
      where: {
        userId: req.userId,
        variantId: resolved.variant.id,
        isSubscription: Boolean(isSubscription),
      },
    });

    let savedItem;
    if (existing) {
      savedItem = await prisma.cartItem.update({
        where: { id: existing.id },
        data: {
          productId: resolved.product.id,
          quantity: existing.quantity + qty,
        },
        include: CART_ITEM_INCLUDE,
      });
    } else {
      savedItem = await prisma.cartItem.create({
        data: {
          userId: req.userId,
          productId: resolved.product.id,
          variantId: resolved.variant.id,
          quantity: qty,
          isSubscription: Boolean(isSubscription),
        },
        include: CART_ITEM_INCLUDE,
      });
    }

    res.status(200).json({
      item: formatCartItem(savedItem),
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/cart/items/:id — Update item quantity (or remove if <= 0)
router.patch('/items/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    let existing = await prisma.cartItem.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      const uuidMatch = id.match(UUID_PREFIX_REGEX);
      if (uuidMatch) {
        existing = await prisma.cartItem.findFirst({
          where: { userId: req.userId, variantId: uuidMatch[1] },
        });
      }
    }

    if (!existing) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    const qty = parseInt(quantity, 10);
    if (qty <= 0) {
      await prisma.cartItem.delete({ where: { id: existing.id } });
      return res.json({ message: 'Item removed', deletedId: id });
    }

    const updated = await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: qty },
      include: CART_ITEM_INCLUDE,
    });

    res.json({ item: formatCartItem(updated) });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/cart/items/:id — Remove item
router.delete('/items/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.cartItem.findFirst({
      where: { id, userId: req.userId },
    });

    if (!existing) {
      // If id is in the frontend format (e.g. <variantUuid>-sub-timestamp), extract leading UUID
      const uuidMatch = id.match(UUID_PREFIX_REGEX);
      const variantCandidate = uuidMatch ? uuidMatch[1] : null;
      const byVariant = variantCandidate
        ? await prisma.cartItem.findFirst({
            where: { userId: req.userId, variantId: variantCandidate },
          })
        : null;
      if (byVariant) {
        await prisma.cartItem.delete({ where: { id: byVariant.id } });
        return res.json({ message: 'Item removed', deletedId: id });
      }
      return res.status(404).json({ error: 'Cart item not found' });
    }

    await prisma.cartItem.delete({ where: { id } });
    res.json({ message: 'Item removed', deletedId: id });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/cart — Clear user's entire cart
router.delete('/', authenticate, async (req, res, next) => {
  try {
    await prisma.cartItem.deleteMany({
      where: { userId: req.userId },
    });
    res.json({ message: 'Cart cleared' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/cart/sync — Sync / merge local cart with database
router.post('/sync', authenticate, async (req, res, next) => {
  try {
    const { items = [] } = req.body;

    const allVariants = await prisma.productVariant.findMany({
      where: { isActive: true, product: { isActive: true } },
      include: { product: { select: { id: true, name: true, slug: true } } },
      orderBy: { sortOrder: 'asc' },
    });

    // For each incoming item, resolve against active DB products/variants and upsert
    for (const item of items) {
      const resolved = resolveActiveProductAndVariant(allVariants, item);
      if (!resolved) continue;

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const existing = await prisma.cartItem.findFirst({
        where: {
          userId: req.userId,
          variantId: resolved.variant.id,
          isSubscription: Boolean(item.isSubscription),
        },
      });

      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: {
            productId: resolved.product.id,
            quantity: Math.max(existing.quantity, qty),
          },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            userId: req.userId,
            productId: resolved.product.id,
            variantId: resolved.variant.id,
            quantity: qty,
            isSubscription: Boolean(item.isSubscription),
          },
        });
      }
    }

    // Return the full updated cart
    const cartItems = await prisma.cartItem.findMany({
      where: {
        userId: req.userId,
        product: { isActive: true },
        variant: { isActive: true },
      },
      include: CART_ITEM_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });

    res.json({
      items: cartItems.map(formatCartItem),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
