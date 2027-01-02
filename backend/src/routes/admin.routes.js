import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../config/database.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { restoreOrderStockAndCoupon } from '../services/orders.js';
import { normalizeProductImageUrl, normalizeProductMedia } from '../utils/imageUrl.js';
import {
  DEFAULT_PACK_BUNDLES,
  ensurePackBundlesSeeded,
  formatPackBundle,
} from './pack.routes.js';

const router = Router();

const uploadsDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif'].includes(ext) ? ext : '.png';
    const baseName = path
      .basename(file.originalname || 'photo', ext)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'photo';
    cb(null, `${baseName}-${Date.now()}-${Math.floor(Math.random() * 1000)}${safeExt}`);
  },
});

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      return cb(Object.assign(new Error('Only image files are allowed.'), { statusCode: 400 }));
    }
    cb(null, true);
  },
});

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function calcDiscountPercent(mrp, sellingPrice) {
  const m = Number(mrp) || 0;
  const s = Number(sellingPrice) || 0;
  if (m <= 0 || s >= m) return 0;
  return Math.round(((m - s) / m) * 100 * 100) / 100;
}

async function ensureStoreSettingsTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "store_settings" (
      "id" TEXT NOT NULL DEFAULT 'default',
      "store_name" TEXT NOT NULL DEFAULT 'Praso',
      "tagline" TEXT NOT NULL DEFAULT 'Real Food. Pure Love.',
      "support_email" TEXT NOT NULL DEFAULT 'support.praso@gmail.com',
      "support_phone" TEXT NOT NULL DEFAULT '+91 8076400762',
      "whatsapp_number" TEXT NOT NULL DEFAULT '918076400762',
      "announcement_text" TEXT NOT NULL DEFAULT 'Free Shipping available',
      "free_shipping_enabled" BOOLEAN NOT NULL DEFAULT true,
      "free_shipping_threshold" DECIMAL(10,2) NOT NULL DEFAULT 0,
      "flat_shipping_fee" DECIMAL(10,2) NOT NULL DEFAULT 0,
      "cod_enabled" BOOLEAN NOT NULL DEFAULT true,
      "razorpay_enabled" BOOLEAN NOT NULL DEFAULT true,
      "gst_number" TEXT,
      "address" TEXT,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id")
    )
  `);
}

async function upsertStoreSetting(data = {}) {
  const args = {
    where: { id: 'default' },
    update: data,
    create: { id: 'default', ...data },
  };
  try {
    return await prisma.storeSetting.upsert(args);
  } catch (error) {
    if (error?.code === 'P2021') {
      await ensureStoreSettingsTable();
      return prisma.storeSetting.upsert(args);
    }
    throw error;
  }
}

// Public storefront settings endpoint (no auth required)
router.get('/public-settings', async (req, res, next) => {
  try {
    const settings = await upsertStoreSetting();
    res.json({
      settings: {
        ...settings,
        freeShippingThreshold: Number(settings.freeShippingThreshold),
        flatShippingFee: Number(settings.flatShippingFee),
      },
    });
  } catch (error) {
    next(error);
  }
});

// All routes below require authenticated ADMIN user
router.use(authenticate, requireAdmin);

// ─── 1. OVERVIEW ANALYTICS (/api/v1/admin/overview) ─────────────────────────

router.get('/overview', async (req, res, next) => {
  try {
    const now = new Date();
    const fourteenDaysAgo = new Date(now);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [
      orders,
      recentOrders,
      customerCount,
      productCount,
      activeProductCount,
      categoryCount,
      variants,
      activeCoupons,
      orderItemsGrouped,
    ] = await Promise.all([
      prisma.order.findMany({
        select: {
          id: true,
          total: true,
          paymentStatus: true,
          fulfillmentStatus: true,
          createdAt: true,
        },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: { select: { productNameSnapshot: true, variantNameSnapshot: true, quantity: true, total: true } },
        },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.category.count({ where: { isActive: true } }),
      prisma.productVariant.findMany({
        where: { isActive: true },
        select: { id: true, stockQuantity: true, lowStockThreshold: true },
      }),
      prisma.coupon.count({ where: { isActive: true } }),
      prisma.orderItem.groupBy({
        by: ['productNameSnapshot'],
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { total: 'desc' } },
        take: 5,
      }),
    ]);

    const nonCancelledOrders = orders.filter(
      (o) => o.fulfillmentStatus !== 'CANCELLED' && o.fulfillmentStatus !== 'RETURNED'
    );
    const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const paidRevenue = orders
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const pendingOrders = orders.filter(
      (o) => o.fulfillmentStatus === 'PENDING' || o.fulfillmentStatus === 'PROCESSING'
    ).length;

    const lowStockCount = variants.filter(
      (v) => v.stockQuantity <= v.lowStockThreshold
    ).length;
    const outOfStockCount = variants.filter((v) => v.stockQuantity <= 0).length;

    // Build 14-day revenue/order daily trend
    const dailyMap = new Map();
    for (let i = 0; i < 14; i++) {
      const d = new Date(fourteenDaysAgo);
      d.setDate(fourteenDaysAgo.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        revenue: 0,
        orders: 0,
      });
    }

    for (const order of nonCancelledOrders) {
      const key = new Date(order.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.revenue += Number(order.total || 0);
        entry.orders += 1;
      }
    }

    const statusBreakdown = {
      PENDING: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      RETURNED: 0,
    };
    for (const order of orders) {
      if (statusBreakdown[order.fulfillmentStatus] !== undefined) {
        statusBreakdown[order.fulfillmentStatus] += 1;
      }
    }

    res.json({
      stats: {
        totalRevenue,
        paidRevenue,
        totalOrders: orders.length,
        pendingOrders,
        averageOrderValue:
          nonCancelledOrders.length > 0 ? Math.round(totalRevenue / nonCancelledOrders.length) : 0,
        customerCount,
        productCount,
        activeProductCount,
        categoryCount,
        lowStockCount,
        outOfStockCount,
        activeCoupons,
      },
      dailySeries: Array.from(dailyMap.values()),
      statusBreakdown,
      topProducts: orderItemsGrouped.map((item) => ({
        name: item.productNameSnapshot,
        units: item._sum.quantity || 0,
        revenue: Number(item._sum.total || 0),
      })),
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
});

// ─── 2. PRODUCTS (/api/v1/admin/products) ───────────────────────────────────

router.get('/products', async (req, res, next) => {
  try {
    const { search, categoryId } = req.query;
    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { slug: { contains: String(search), mode: 'insensitive' } },
      ];
    }
    if (categoryId && categoryId !== 'all') {
      where.categoryId = String(categoryId);
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { orderBy: { sortOrder: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { reviews: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({
      products: products.map((p) => ({
        ...normalizeProductMedia(p),
        variants: p.variants.map((v) => ({
          ...v,
          weightValue: Number(v.weightValue),
          mrp: Number(v.mrp),
          sellingPrice: Number(v.sellingPrice),
          discountPercent: Number(v.discountPercent),
        })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const {
      name,
      slug,
      categoryId,
      shortDescription,
      description,
      ingredients,
      suitableFor,
      dietChangeGuide,
      foodType = 'WET',
      isVeg = false,
      isFeatured = false,
      isActive = true,
      sortOrder = 0,
      imageUrl,
      galleryImages,
      variants = [],
    } = req.body;

    if (!name || !categoryId) {
      return res.status(400).json({ error: 'Product name and category are required.' });
    }

    let candidateSlug = slugify(slug || name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: candidateSlug } });
    if (existingSlug) {
      candidateSlug = `${candidateSlug}-${Date.now().toString().slice(-4)}`;
    }

    const cleanVariants = (variants.length > 0
      ? variants
      : [
          {
            name: 'Pack of 1 (100g)',
            sku: `PR-${candidateSlug.toUpperCase().slice(0, 8)}-${Date.now().toString().slice(-4)}`,
            weightValue: 100,
            weightUnit: 'g',
            mrp: 150,
            sellingPrice: 120,
            stockQuantity: 100,
            lowStockThreshold: 10,
            isActive: true,
          },
        ]
    ).map((v, idx) => {
      const mrp = Number(v.mrp) || 0;
      const sellingPrice = Number(v.sellingPrice) || 0;
      return {
        sku: v.sku?.trim() || `PR-${candidateSlug.toUpperCase().slice(0, 8)}-${idx + 1}-${Date.now().toString().slice(-3)}`,
        name: v.name?.trim() || `Pack ${idx + 1}`,
        weightValue: Number(v.weightValue) || 100,
        weightUnit: v.weightUnit?.trim() || 'g',
        mrp,
        sellingPrice,
        discountPercent: calcDiscountPercent(mrp, sellingPrice),
        stockQuantity: parseInt(v.stockQuantity, 10) || 0,
        lowStockThreshold: parseInt(v.lowStockThreshold, 10) || 10,
        isActive: v.isActive !== undefined ? Boolean(v.isActive) : true,
        sortOrder: idx + 1,
      };
    });

    const normalizedImages = [];
    const primaryClean = normalizeProductImageUrl(imageUrl ? String(imageUrl).trim() : '');
    if (primaryClean) {
      normalizedImages.push({
        url: primaryClean,
        altText: name.trim(),
        isPrimary: true,
        sortOrder: 1,
      });
    }
    if (Array.isArray(galleryImages)) {
      galleryImages.forEach((url, idx) => {
        const clean = normalizeProductImageUrl(String(url || '').trim());
        if (clean && clean !== primaryClean) {
          normalizedImages.push({
            url: clean,
            altText: `${name.trim()} - Photo ${idx + 2}`,
            isPrimary: normalizedImages.length === 0,
            sortOrder: normalizedImages.length + 1,
          });
        }
      });
    }

    const created = await prisma.product.create({
      data: {
        name: name.trim(),
        slug: candidateSlug,
        categoryId,
        shortDescription: shortDescription || null,
        description: description || null,
        ingredients: ingredients || null,
        suitableFor: suitableFor || null,
        dietChangeGuide: dietChangeGuide || null,
        foodType,
        isVeg: Boolean(isVeg),
        isFeatured: Boolean(isFeatured),
        isActive: Boolean(isActive),
        sortOrder: parseInt(sortOrder, 10) || 0,
        ...(normalizedImages.length > 0
          ? {
              images: {
                create: normalizedImages,
              },
            }
          : {}),
        variants: {
          create: cleanVariants,
        },
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { orderBy: { sortOrder: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    res.status(201).json({ product: created });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A product slug or variant SKU already exists.' });
    }
    next(error);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: true, images: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const {
      name,
      slug,
      categoryId,
      shortDescription,
      description,
      ingredients,
      suitableFor,
      dietChangeGuide,
      foodType,
      isVeg,
      isFeatured,
      isActive,
      sortOrder,
      imageUrl,
      galleryImages,
      variants,
      deletedVariantIds,
    } = req.body;

    const productUpdate = {};
    if (name !== undefined) productUpdate.name = String(name).trim();
    if (slug !== undefined && slug.trim()) productUpdate.slug = slugify(slug);
    if (categoryId !== undefined) productUpdate.categoryId = categoryId;
    if (shortDescription !== undefined) productUpdate.shortDescription = shortDescription;
    if (description !== undefined) productUpdate.description = description;
    if (ingredients !== undefined) productUpdate.ingredients = ingredients;
    if (suitableFor !== undefined) productUpdate.suitableFor = suitableFor;
    if (dietChangeGuide !== undefined) productUpdate.dietChangeGuide = dietChangeGuide;
    if (foodType !== undefined) productUpdate.foodType = foodType;
    if (isVeg !== undefined) productUpdate.isVeg = Boolean(isVeg);
    if (isFeatured !== undefined) productUpdate.isFeatured = Boolean(isFeatured);
    if (isActive !== undefined) productUpdate.isActive = Boolean(isActive);
    if (sortOrder !== undefined) productUpdate.sortOrder = parseInt(sortOrder, 10) || 0;

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: productUpdate,
      });

      if (Array.isArray(galleryImages)) {
        const primaryClean = normalizeProductImageUrl(
          String(imageUrl !== undefined ? imageUrl : existing.images.find((i) => i.isPrimary)?.url || existing.images[0]?.url || '').trim()
        );
        const allUrls = [];
        if (primaryClean) allUrls.push(primaryClean);
        for (const u of galleryImages) {
          const clean = normalizeProductImageUrl(String(u || '').trim());
          if (clean && !allUrls.includes(clean)) allUrls.push(clean);
        }
        await tx.productImage.deleteMany({ where: { productId: id } });
        for (let idx = 0; idx < allUrls.length; idx++) {
          await tx.productImage.create({
            data: {
              productId: id,
              url: allUrls[idx],
              altText: `${productUpdate.name || existing.name}${idx === 0 ? '' : ` - Photo ${idx + 1}`}`,
              isPrimary: idx === 0,
              sortOrder: idx + 1,
            },
          });
        }
      } else if (imageUrl !== undefined) {
        const cleanUrl = normalizeProductImageUrl(String(imageUrl || '').trim());
        const primaryImg = existing.images.find((img) => img.isPrimary) || existing.images[0];
        if (cleanUrl) {
          if (primaryImg) {
            await tx.productImage.update({
              where: { id: primaryImg.id },
              data: { url: cleanUrl, altText: productUpdate.name || existing.name },
            });
          } else {
            await tx.productImage.create({
              data: {
                productId: id,
                url: cleanUrl,
                altText: productUpdate.name || existing.name,
                isPrimary: true,
                sortOrder: 1,
              },
            });
          }
        }
      }

      if (Array.isArray(deletedVariantIds) && deletedVariantIds.length > 0) {
        for (const vId of deletedVariantIds) {
          const orderRefCount = await tx.orderItem.count({ where: { variantId: vId } });
          if (orderRefCount > 0) {
            await tx.productVariant.update({
              where: { id: vId },
              data: { isActive: false },
            });
          } else {
            await tx.cartItem.deleteMany({ where: { variantId: vId } });
            await tx.productVariant.deleteMany({ where: { id: vId, productId: id } });
          }
        }
      }

      if (Array.isArray(variants)) {
        for (let idx = 0; idx < variants.length; idx++) {
          const v = variants[idx];
          const mrp = Number(v.mrp) || 0;
          const sellingPrice = Number(v.sellingPrice) || 0;
          const discountPercent = calcDiscountPercent(mrp, sellingPrice);
          const payload = {
            name: String(v.name || `Option ${idx + 1}`).trim(),
            sku: String(v.sku || `PR-${existing.slug.toUpperCase().slice(0, 8)}-${idx + 1}`).trim(),
            weightValue: Number(v.weightValue) || 100,
            weightUnit: String(v.weightUnit || 'g').trim(),
            mrp,
            sellingPrice,
            discountPercent,
            stockQuantity: Math.max(0, parseInt(v.stockQuantity, 10) || 0),
            lowStockThreshold: Math.max(0, parseInt(v.lowStockThreshold, 10) || 10),
            isActive: v.isActive !== undefined ? Boolean(v.isActive) : true,
            sortOrder: v.sortOrder !== undefined ? parseInt(v.sortOrder, 10) : idx + 1,
          };

          if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: payload,
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                ...payload,
              },
            });
          }
        }
      }
    });

    const updated = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { orderBy: { sortOrder: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    res.json({
      product: {
        ...updated,
        variants: updated.variants.map((v) => ({
          ...v,
          weightValue: Number(v.weightValue),
          mrp: Number(v.mrp),
          sellingPrice: Number(v.sellingPrice),
          discountPercent: Number(v.discountPercent),
        })),
      },
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Duplicate slug or SKU detected.' });
    }
    next(error);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { variants: { select: { id: true } } },
    });
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const variantIds = product.variants.map((v) => v.id);
    const hasOrders = variantIds.length > 0
      ? await prisma.orderItem.count({ where: { variantId: { in: variantIds } } })
      : 0;

    if (hasOrders > 0) {
      await prisma.$transaction([
        prisma.product.update({ where: { id }, data: { isActive: false } }),
        prisma.productVariant.updateMany({ where: { productId: id }, data: { isActive: false } }),
      ]);
      return res.json({
        deactivated: true,
        message: 'Product has existing orders so it was archived (deactivated) instead of hard deleted.',
      });
    }

    await prisma.cartItem.deleteMany({ where: { productId: id } });
    await prisma.product.delete({ where: { id } });
    res.json({ deleted: true, message: 'Product deleted permanently.' });
  } catch (error) {
    next(error);
  }
});

// Sync missing official catalog products & default variants (never overwrites existing prices)
router.post('/products/sync-defaults', async (req, res, next) => {
  try {
    const mealsCat = await prisma.category.upsert({
      where: { slug: 'meals' },
      update: {},
      create: { name: 'Meals', slug: 'meals', description: 'Complete fresh meals for dogs.', sortOrder: 1, isActive: true },
    });
    const brothCat = await prisma.category.upsert({
      where: { slug: 'broth' },
      update: {},
      create: { name: 'Broth', slug: 'broth', description: 'Nourishing slow-simmered broth.', sortOrder: 2, isActive: true },
    });

    const DEFAULT_CATALOG = [
      { slug: 'chicken-harvest', altSlug: 'chicken-vegetables', name: 'Chicken Harvest', categoryId: mealsCat.id, foodType: 'WET', isVeg: false, sortOrder: 1, mrp: 150, pack1: 120, pack6: 600, pack10: 930, pack14: 1260, imageUrl: '/images/products/product boxes/chickenharvest-front.png', shortDescription: 'Whole chicken, liver, heart & gizzard with pumpkin, carrot, peas & sweet potato.' },
      { slug: 'chicken-homestyle', altSlug: 'chicken-rice-vegetables', name: 'Chicken Rice Feast', categoryId: mealsCat.id, foodType: 'WET', isVeg: false, sortOrder: 2, mrp: 150, pack1: 120, pack6: 600, pack10: 930, pack14: 1260, imageUrl: '/images/products/product boxes/chickenricefeast-front.png', shortDescription: 'Whole chicken, liver & heart with gentle cooked rice, vegetables & flaxseed.' },
      { slug: 'golden-egg-quinoa', altSlug: 'egg-superfood', name: 'Egg & Rice Feast', categoryId: mealsCat.id, foodType: 'WET', isVeg: true, sortOrder: 3, mrp: 160, pack1: 110, pack6: 630, pack10: 990, pack14: 1345, imageUrl: '/images/products/product boxes/eggricefeast-front.png', shortDescription: 'Egg, rice, carrots, peas, corn, vegetable oils, vitamins & minerals.' },
      { slug: 'paneer-rice-feast', altSlug: 'paneer-vegetables', name: 'Paneer Rice Feast', categoryId: mealsCat.id, foodType: 'WET', isVeg: true, sortOrder: 4, mrp: 160, pack1: 130, pack6: 630, pack10: 990, pack14: 1345, imageUrl: '/images/products/product boxes/paneerricefeast-front.png', shortDescription: 'Fresh paneer & split yellow mung dal cooked with rice, pumpkin & green beans.' },
      { slug: 'lamb-lentil-harvest', altSlug: 'lamb-lentils', name: 'Lamb & Lentil', categoryId: mealsCat.id, foodType: 'WET', isVeg: false, sortOrder: 5, mrp: 190, pack1: 150, pack6: 750, pack10: 1180, pack14: 1595, imageUrl: '/images/products/product boxes/lamblentil-front.png', shortDescription: 'Tender lamb paired with cooked lentils, carrots, peas & sweet potato.' },
      { slug: 'paneer-greens', altSlug: 'paneer-delight', name: 'Paneer Delight', categoryId: mealsCat.id, foodType: 'WET', isVeg: true, sortOrder: 6, mrp: 160, pack1: 130, pack6: 630, pack10: 990, pack14: 1345, imageUrl: '/images/products/product boxes/paneerdelight-front.png', shortDescription: 'High-protein vegetarian meal with 20% fresh paneer, moong dal, oats & veggies.' },
      { slug: 'golden-chicken-broth', altSlug: 'chicken-broth', name: 'Chicken Broth', categoryId: brothCat.id, foodType: 'BROTH', isVeg: false, sortOrder: 7, mrp: 140, pack1: 110, pack6: 550, pack10: 870, pack14: 1175, imageUrl: '/images/products/product boxes/chickenbroth-front.png', shortDescription: 'Slow-simmered chicken broth with carrots, potatoes, peas, minerals & vitamins.' },
    ];

    let createdCount = 0;
    for (const item of DEFAULT_CATALOG) {
      const exists = await prisma.product.findFirst({
        where: { slug: { in: [item.slug, item.altSlug] } },
      });
      if (exists) continue;

      const prefix = item.slug.replace(/[^a-z]/g, '').slice(0, 6).toUpperCase();
      await prisma.product.create({
        data: {
          categoryId: item.categoryId,
          name: item.name,
          slug: item.slug,
          shortDescription: item.shortDescription,
          description: item.shortDescription,
          foodType: item.foodType,
          isVeg: item.isVeg,
          isFeatured: true,
          isActive: true,
          sortOrder: item.sortOrder,
          images: {
            create: { url: item.imageUrl, altText: item.name, isPrimary: true, sortOrder: 1 },
          },
          variants: {
            create: [
              { sku: `PR-${prefix}-P1`, name: 'Pack of 1 (100g)', weightValue: 100, weightUnit: 'g', mrp: item.mrp, sellingPrice: item.pack1, discountPercent: calcDiscountPercent(item.mrp, item.pack1), stockQuantity: 100, lowStockThreshold: 15, sortOrder: 1 },
              { sku: `PR-${prefix}-P6`, name: 'Pack of 6 (6 x 100g)', weightValue: 600, weightUnit: 'g', mrp: item.mrp * 6, sellingPrice: item.pack6, discountPercent: calcDiscountPercent(item.mrp * 6, item.pack6), stockQuantity: 100, lowStockThreshold: 10, sortOrder: 2 },
              { sku: `PR-${prefix}-P10`, name: 'Pack of 10 (10 x 100g)', weightValue: 1000, weightUnit: 'g', mrp: item.mrp * 10, sellingPrice: item.pack10, discountPercent: calcDiscountPercent(item.mrp * 10, item.pack10), stockQuantity: 100, lowStockThreshold: 10, sortOrder: 3 },
              { sku: `PR-${prefix}-P14`, name: 'Pack of 14 (14 x 100g)', weightValue: 1400, weightUnit: 'g', mrp: item.mrp * 14, sellingPrice: item.pack14, discountPercent: calcDiscountPercent(item.mrp * 14, item.pack14), stockQuantity: 100, lowStockThreshold: 10, sortOrder: 4 },
            ],
          },
        },
      });
      createdCount += 1;
    }

    res.json({ createdCount, message: `Synced ${createdCount} new product(s) to PostgreSQL.` });
  } catch (error) {
    next(error);
  }
});

// ─── 3. CATEGORIES (/api/v1/admin/categories) ───────────────────────────────

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: { select: { products: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    res.json({
      categories: categories.map((c) => ({
        ...c,
        productCount: c._count.products,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const { name, slug, description, imageUrl, sortOrder = 0, isActive = true } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const created = await prisma.category.create({
      data: {
        name: String(name).trim(),
        slug: slugify(slug || name),
        description: description || null,
        imageUrl: imageUrl || null,
        sortOrder: parseInt(sortOrder, 10) || 0,
        isActive: Boolean(isActive),
      },
    });
    res.status(201).json({ category: created });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A category with this slug already exists.' });
    }
    next(error);
  }
});

router.patch('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, imageUrl, sortOrder, isActive } = req.body;
    const data = {};
    if (name !== undefined) data.name = String(name).trim();
    if (slug !== undefined && String(slug).trim()) data.slug = slugify(slug);
    if (description !== undefined) data.description = description;
    if (imageUrl !== undefined) data.imageUrl = imageUrl;
    if (sortOrder !== undefined) data.sortOrder = parseInt(sortOrder, 10) || 0;
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await prisma.category.update({
      where: { id },
      data,
    });
    res.json({ category: updated });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Category slug already exists.' });
    }
    next(error);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const productCount = await prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(400).json({
        error: `Cannot delete: ${productCount} product(s) still belong to this category. Reassign them first.`,
      });
    }
    await prisma.category.delete({ where: { id } });
    res.json({ deleted: true });
  } catch (error) {
    next(error);
  }
});

// ─── 4. ORDERS (/api/v1/admin/orders) ───────────────────────────────────────

router.get('/orders', async (req, res, next) => {
  try {
    const { status, paymentStatus, search } = req.query;
    const where = {};
    if (status && status !== 'ALL') {
      where.fulfillmentStatus = String(status).toUpperCase();
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      where.paymentStatus = String(paymentStatus).toUpperCase();
    }
    if (search) {
      const q = String(search).trim();
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { guestEmail: { contains: q, mode: 'insensitive' } },
        { guestPhone: { contains: q, mode: 'insensitive' } },
        { trackingNumber: { contains: q, mode: 'insensitive' } },
        { user: { name: { contains: q, mode: 'insensitive' } } },
        { user: { phone: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });

    res.json({
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        shippingAmount: Number(o.shippingAmount),
        taxAmount: Number(o.taxAmount),
        total: Number(o.total),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/orders/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { fulfillmentStatus, paymentStatus, trackingNumber, trackingUrl, notes } = req.body;
    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const data = {};
    if (fulfillmentStatus !== undefined) data.fulfillmentStatus = fulfillmentStatus;
    if (paymentStatus !== undefined) data.paymentStatus = paymentStatus;
    if (trackingNumber !== undefined) data.trackingNumber = trackingNumber || null;
    if (trackingUrl !== undefined) data.trackingUrl = trackingUrl || null;
    if (notes !== undefined) data.notes = notes || null;

    const transitioningToCancelled =
      fulfillmentStatus === 'CANCELLED' && existing.fulfillmentStatus !== 'CANCELLED';

    const updated = await prisma.$transaction(async (tx) => {
      if (transitioningToCancelled) {
        await restoreOrderStockAndCoupon(tx, existing);
      }
      return tx.order.update({
        where: { id },
        data,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
        },
      });
    });
    res.json({ order: updated });
  } catch (error) {
    next(error);
  }
});

// ─── 5. CUSTOMERS (/api/v1/admin/customers) ─────────────────────────────────

router.get('/customers', async (req, res, next) => {
  try {
    const { search } = req.query;
    const where = {};
    if (search) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { dogName: { contains: q, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dogName: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        lastOrderDate: true,
        lastOrderStatus: true,
        mostOrderedProduct: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
        orders: {
          where: { fulfillmentStatus: { notIn: ['CANCELLED', 'RETURNED'] } },
          select: { total: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    res.json({
      customers: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        dogName: u.dogName,
        role: u.role,
        emailVerified: u.emailVerified,
        phoneVerified: u.phoneVerified,
        lastOrderDate: u.lastOrderDate,
        lastOrderStatus: u.lastOrderStatus,
        mostOrderedProduct: u.mostOrderedProduct,
        createdAt: u.createdAt,
        orderCount: u._count.orders,
        addressCount: u._count.addresses,
        totalSpent: u.orders.reduce((sum, o) => sum + Number(o.total || 0), 0),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/customers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, name, dogName } = req.body;

    if (id === req.userId && role && role !== 'ADMIN') {
      return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    }

    const data = {};
    if (role !== undefined && ['ADMIN', 'CUSTOMER'].includes(role)) data.role = role;
    if (name !== undefined) data.name = name;
    if (dogName !== undefined) data.dogName = dogName;

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, phone: true, dogName: true, role: true },
    });
    res.json({ customer: updated });
  } catch (error) {
    next(error);
  }
});

// ─── 6. INVENTORY (/api/v1/admin/inventory) ─────────────────────────────────

router.get('/inventory', async (req, res, next) => {
  try {
    const variants = await prisma.productVariant.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
            isVeg: true,
            category: { select: { name: true } },
            images: { select: { url: true }, orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
      orderBy: [{ stockQuantity: 'asc' }, { product: { name: 'asc' } }],
    });

    const formatted = variants.map((v) => ({
      ...v,
      weightValue: Number(v.weightValue),
      mrp: Number(v.mrp),
      sellingPrice: Number(v.sellingPrice),
      isLowStock: v.stockQuantity <= v.lowStockThreshold,
    }));

    res.json({
      items: formatted,
      summary: {
        totalSkus: formatted.length,
        outOfStock: formatted.filter((v) => v.stockQuantity <= 0).length,
        lowStock: formatted.filter((v) => v.stockQuantity > 0 && v.stockQuantity <= v.lowStockThreshold).length,
        totalUnits: formatted.reduce((sum, v) => sum + v.stockQuantity, 0),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/inventory/:variantId', async (req, res, next) => {
  try {
    const { variantId } = req.params;
    const { stockQuantity, lowStockThreshold, isActive } = req.body;
    const data = {};
    if (stockQuantity !== undefined) data.stockQuantity = Math.max(0, parseInt(stockQuantity, 10) || 0);
    if (lowStockThreshold !== undefined) data.lowStockThreshold = Math.max(0, parseInt(lowStockThreshold, 10) || 0);
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await prisma.productVariant.update({
      where: { id: variantId },
      data,
    });
    res.json({
      variant: {
        ...updated,
        weightValue: Number(updated.weightValue),
        mrp: Number(updated.mrp),
        sellingPrice: Number(updated.sellingPrice),
      },
    });
  } catch (error) {
    next(error);
  }
});

// ─── 7. COUPONS (/api/v1/admin/coupons) ─────────────────────────────────────

router.get('/coupons', async (req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      coupons: coupons.map((c) => ({
        ...c,
        value: Number(c.value),
        minOrderValue: c.minOrderValue !== null ? Number(c.minOrderValue) : null,
        maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
        ordersUsed: c._count.orders,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const {
      code,
      type = 'PERCENTAGE',
      value,
      minOrderValue,
      maxDiscount,
      usageLimit,
      validFrom,
      validUntil,
      isActive = true,
    } = req.body;

    if (!code || !String(code).trim() || value === undefined || Number(value) <= 0) {
      return res.status(400).json({ error: 'Valid coupon code and discount value are required.' });
    }

    const fromDate = validFrom ? new Date(validFrom) : new Date();
    const untilDate = validUntil
      ? new Date(validUntil)
      : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const created = await prisma.coupon.create({
      data: {
        code: String(code).toUpperCase().trim(),
        type: type === 'FLAT' ? 'FLAT' : 'PERCENTAGE',
        value: Number(value),
        minOrderValue: minOrderValue ? Number(minOrderValue) : null,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
        validFrom: fromDate,
        validUntil: untilDate,
        isActive: Boolean(isActive),
      },
    });
    res.status(201).json({ coupon: created });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A coupon with this code already exists.' });
    }
    next(error);
  }
});

router.patch('/coupons/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      code,
      type,
      value,
      minOrderValue,
      maxDiscount,
      usageLimit,
      validFrom,
      validUntil,
      isActive,
    } = req.body;

    const data = {};
    if (code !== undefined && String(code).trim()) data.code = String(code).toUpperCase().trim();
    if (type !== undefined) data.type = type === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
    if (value !== undefined) data.value = Number(value);
    if (minOrderValue !== undefined) data.minOrderValue = minOrderValue ? Number(minOrderValue) : null;
    if (maxDiscount !== undefined) data.maxDiscount = maxDiscount ? Number(maxDiscount) : null;
    if (usageLimit !== undefined) data.usageLimit = usageLimit ? parseInt(usageLimit, 10) : null;
    if (validFrom !== undefined && validFrom) data.validFrom = new Date(validFrom);
    if (validUntil !== undefined && validUntil) data.validUntil = new Date(validUntil);
    if (isActive !== undefined) data.isActive = Boolean(isActive);

    const updated = await prisma.coupon.update({ where: { id }, data });
    res.json({ coupon: updated });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Coupon code already exists.' });
    }
    next(error);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const orderCount = await prisma.order.count({ where: { couponId: id } });
    if (orderCount > 0) {
      await prisma.coupon.update({ where: { id }, data: { isActive: false } });
      return res.json({ deactivated: true, message: 'Coupon was used on existing orders so it was deactivated.' });
    }
    await prisma.coupon.delete({ where: { id } });
    res.json({ deleted: true });
  } catch (error) {
    next(error);
  }
});

// ─── 8. STORE SETTINGS (/api/v1/admin/settings) ─────────────────────────────

router.get('/settings', async (req, res, next) => {
  try {
    const settings = await upsertStoreSetting();
    res.json({
      settings: {
        ...settings,
        freeShippingThreshold: Number(settings.freeShippingThreshold),
        flatShippingFee: Number(settings.flatShippingFee),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const {
      storeName,
      tagline,
      supportEmail,
      supportPhone,
      whatsappNumber,
      announcementText,
      freeShippingEnabled,
      freeShippingThreshold,
      flatShippingFee,
      codEnabled,
      razorpayEnabled,
      gstNumber,
      address,
    } = req.body;

    const data = {};
    if (storeName !== undefined) data.storeName = String(storeName).trim() || 'Praso';
    if (tagline !== undefined) data.tagline = String(tagline).trim();
    if (supportEmail !== undefined) data.supportEmail = String(supportEmail).trim();
    if (supportPhone !== undefined) data.supportPhone = String(supportPhone).trim();
    if (whatsappNumber !== undefined) data.whatsappNumber = String(whatsappNumber).trim();
    if (announcementText !== undefined) data.announcementText = String(announcementText).trim();
    if (freeShippingEnabled !== undefined) data.freeShippingEnabled = Boolean(freeShippingEnabled);
    if (freeShippingThreshold !== undefined) data.freeShippingThreshold = Number(freeShippingThreshold) || 0;
    if (flatShippingFee !== undefined) data.flatShippingFee = Number(flatShippingFee) || 0;
    if (codEnabled !== undefined) data.codEnabled = Boolean(codEnabled);
    if (razorpayEnabled !== undefined) data.razorpayEnabled = Boolean(razorpayEnabled);
    if (gstNumber !== undefined) data.gstNumber = gstNumber ? String(gstNumber).trim() : null;
    if (address !== undefined) data.address = address ? String(address).trim() : null;

    const updated = await upsertStoreSetting(data);

    res.json({
      settings: {
        ...updated,
        freeShippingThreshold: Number(updated.freeShippingThreshold),
        flatShippingFee: Number(updated.flatShippingFee),
      },
    });
  } catch (error) {
    next(error);
  }
});

// ─── 9. DIRECT PHOTO UPLOAD (/api/v1/admin/upload) ──────────────────────────

router.post('/upload', (req, res, next) => {
  uploadMiddleware.single('photo')(req, res, (err) => {
    if (err) {
      return res.status(err.statusCode || 400).json({ error: err.message || 'Image upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload.' });
    }
    return res.status(201).json({
      url: `/api/v1/uploads/${req.file.filename}`,
      filename: req.file.filename,
    });
  });
});

// ─── 10. PACKS & BUNDLES (/api/v1/admin/packs) ─────────────────────────────

router.get('/packs', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const { type } = req.query;
    const where = {};
    if (type && type !== 'ALL') {
      where.type = String(type).toUpperCase();
    }
    const packs = await prisma.packBundle.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ packs: packs.map(formatPackBundle) });
  } catch (error) {
    next(error);
  }
});

router.post('/packs/sync-defaults', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    let createdCount = 0;
    for (const pack of DEFAULT_PACK_BUNDLES) {
      const existing = await prisma.packBundle.findUnique({ where: { slug: pack.slug } });
      if (!existing) {
        await prisma.packBundle.create({ data: pack });
        createdCount += 1;
      }
    }
    res.json({ createdCount, message: `Synced ${createdCount} pack(s) to PostgreSQL.` });
  } catch (error) {
    next(error);
  }
});

router.post('/packs', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const {
      title,
      shortName,
      slug,
      type = 'VALUE_BUNDLE',
      subtitle,
      description,
      packCount = 6,
      sizeLabel,
      badge,
      isSuperSaver = false,
      isFeaturedOnHome = false,
      mrp,
      sellingPrice,
      imageUrl,
      ingredientsSummary,
      breakdown,
      isActive = true,
      sortOrder = 0,
    } = req.body;

    if (!title || !sellingPrice) {
      return res.status(400).json({ error: 'Pack title and selling price are required.' });
    }

    let candidateSlug = slugify(slug || title);
    const existingSlug = await prisma.packBundle.findUnique({ where: { slug: candidateSlug } });
    if (existingSlug) {
      candidateSlug = `${candidateSlug}-${Date.now().toString().slice(-4)}`;
    }

    const cleanPrice = Number(sellingPrice) || 0;
    const cleanMrp = Number(mrp) || cleanPrice;

    const created = await prisma.packBundle.create({
      data: {
        slug: candidateSlug,
        type: String(type).toUpperCase() === 'TRIAL_PACK' ? 'TRIAL_PACK' : 'VALUE_BUNDLE',
        title: String(title).trim(),
        shortName: shortName ? String(shortName).trim() : String(title).trim(),
        subtitle: subtitle ? String(subtitle).trim() : null,
        description: description ? String(description).trim() : null,
        packCount: Math.max(1, parseInt(packCount, 10) || 6),
        sizeLabel: sizeLabel ? String(sizeLabel).trim() : `${parseInt(packCount, 10) || 6} × 100g`,
        badge: badge ? String(badge).trim() : null,
        isSuperSaver: Boolean(isSuperSaver),
        isFeaturedOnHome: Boolean(isFeaturedOnHome),
        mrp: cleanMrp,
        sellingPrice: cleanPrice,
        imageUrl: normalizeProductImageUrl(imageUrl ? String(imageUrl).trim() : null),
        ingredientsSummary: ingredientsSummary ? String(ingredientsSummary).trim() : null,
        breakdown: Array.isArray(breakdown) ? breakdown : [],
        isActive: Boolean(isActive),
        sortOrder: parseInt(sortOrder, 10) || 0,
      },
    });

    res.status(201).json({ pack: formatPackBundle(created) });
  } catch (error) {
    next(error);
  }
});

router.patch('/packs/:id', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const { id } = req.params;
    const existing = await prisma.packBundle.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Pack or bundle not found.' });
    }

    const {
      title,
      shortName,
      slug,
      type,
      subtitle,
      description,
      packCount,
      sizeLabel,
      badge,
      isSuperSaver,
      isFeaturedOnHome,
      mrp,
      sellingPrice,
      imageUrl,
      ingredientsSummary,
      breakdown,
      isActive,
      sortOrder,
    } = req.body;

    const data = {};
    if (title !== undefined) data.title = String(title).trim();
    if (shortName !== undefined) data.shortName = shortName ? String(shortName).trim() : null;
    if (slug !== undefined && String(slug).trim()) data.slug = slugify(slug);
    if (type !== undefined) data.type = String(type).toUpperCase() === 'TRIAL_PACK' ? 'TRIAL_PACK' : 'VALUE_BUNDLE';
    if (subtitle !== undefined) data.subtitle = subtitle ? String(subtitle).trim() : null;
    if (description !== undefined) data.description = description ? String(description).trim() : null;
    if (packCount !== undefined) data.packCount = Math.max(1, parseInt(packCount, 10) || 1);
    if (sizeLabel !== undefined) data.sizeLabel = sizeLabel ? String(sizeLabel).trim() : null;
    if (badge !== undefined) data.badge = badge ? String(badge).trim() : null;
    if (isSuperSaver !== undefined) data.isSuperSaver = Boolean(isSuperSaver);
    if (isFeaturedOnHome !== undefined) data.isFeaturedOnHome = Boolean(isFeaturedOnHome);
    if (mrp !== undefined) data.mrp = Number(mrp) || 0;
    if (sellingPrice !== undefined) data.sellingPrice = Number(sellingPrice) || 0;
    if (imageUrl !== undefined) data.imageUrl = normalizeProductImageUrl(imageUrl ? String(imageUrl).trim() : null);
    if (ingredientsSummary !== undefined) data.ingredientsSummary = ingredientsSummary ? String(ingredientsSummary).trim() : null;
    if (breakdown !== undefined) data.breakdown = Array.isArray(breakdown) ? breakdown : [];
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (sortOrder !== undefined) data.sortOrder = parseInt(sortOrder, 10) || 0;

    const updated = await prisma.packBundle.update({
      where: { id },
      data,
    });

    res.json({ pack: formatPackBundle(updated) });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A pack with this slug already exists.' });
    }
    next(error);
  }
});

router.delete('/packs/:id', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const { id } = req.params;
    const existing = await prisma.packBundle.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Pack or bundle not found.' });
    }
    await prisma.packBundle.delete({ where: { id } });
    res.json({ deleted: true });
  } catch (error) {
    next(error);
  }
});

export default router;
