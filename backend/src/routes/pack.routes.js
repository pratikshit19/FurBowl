import { Router } from 'express';
import prisma from '../config/database.js';
import { normalizeProductImageUrl } from '../utils/imageUrl.js';

const router = Router();

export const DEFAULT_PACK_BUNDLES = [
  // 5 Official Trial Packs (7 x 100g)
  {
    slug: 'all-recipes-trial-pack',
    type: 'TRIAL_PACK',
    title: 'All Recipes Wet Dog Food Pack – 7 x 100g',
    shortName: 'All Recipes 7-Day Pack',
    subtitle: '5 Flavours • 7 Packets (1 Week)',
    description: 'Complete 7-day tasting discovery pack for pups to taste every single recipe across the week.',
    packCount: 7,
    sizeLabel: '7 × 100g',
    badge: 'Best 7-Day Discovery',
    isSuperSaver: true,
    isFeaturedOnHome: false,
    mrp: 839,
    sellingPrice: 699,
    imageUrl: '/images/products/bundles/bundle-x7.png',
    ingredientsSummary: 'Chicken • Lamb • Egg • Paneer • Pumpkin • Carrot',
    breakdown: [
      { name: 'Chicken Harvest', count: 2 },
      { name: 'Chicken Rice Feast', count: 2 },
      { name: 'Lamb & Lentil', count: 1 },
      { name: 'Egg & Rice Feast', count: 1 },
      { name: 'Paneer Rice Feast', count: 1 },
    ],
    sortOrder: 1,
  },
  {
    slug: 'chicken-lovers-trial-pack',
    type: 'TRIAL_PACK',
    title: 'Chicken Wet Dog Food Pack – 7 x 100g',
    shortName: 'Chicken Lovers 7-Day Pack',
    subtitle: '4 Chicken Harvest + 3 Chicken Rice Feast',
    description: 'A full 7-day poultry feast for dogs who love classic chicken recipes.',
    packCount: 7,
    sizeLabel: '7 × 100g',
    badge: 'Chicken Lovers',
    isSuperSaver: false,
    isFeaturedOnHome: false,
    mrp: 779,
    sellingPrice: 649,
    imageUrl: '/images/products/bundles/chickenharvest-chickenricefeast-trial-pack.png',
    ingredientsSummary: 'Whole Chicken • Chicken Liver • Pumpkin • Carrot • Green Peas',
    breakdown: [
      { name: 'Chicken Harvest', count: 4 },
      { name: 'Chicken Rice Feast', count: 3 },
    ],
    sortOrder: 2,
  },
  {
    slug: 'meat-lovers-trial-pack',
    type: 'TRIAL_PACK',
    title: 'Chicken & Lamb Wet Dog Food Pack – 7 x 100g',
    shortName: 'Chicken & Lamb 7-Day Pack',
    subtitle: '2 Chicken Harvest + 2 Chicken Rice Feast + 3 Lamb & Lentil',
    description: '7-day chicken & lamb power pack pairing high protein poultry with rich iron pasture lamb.',
    packCount: 7,
    sizeLabel: '7 × 100g',
    badge: 'Meat-Focused',
    isSuperSaver: false,
    isFeaturedOnHome: false,
    mrp: 839,
    sellingPrice: 699,
    imageUrl: '/images/products/bundles/chickenharvest-chickenfeast-lamblentil-trial-pack.png',
    ingredientsSummary: 'Chicken • Lamb • Liver • Pumpkin • Carrot • Lentils',
    breakdown: [
      { name: 'Chicken Harvest', count: 2 },
      { name: 'Chicken Rice Feast', count: 2 },
      { name: 'Lamb & Lentil', count: 3 },
    ],
    sortOrder: 3,
  },
  {
    slug: 'chicken-egg-trial-pack',
    type: 'TRIAL_PACK',
    title: 'Chicken & Egg Wet Dog Food Pack – 7 x 100g',
    shortName: 'Chicken & Egg 7-Day Pack',
    subtitle: '2 Chicken Harvest + 2 Chicken Rice Feast + 3 Egg & Rice Feast',
    description: 'Familiar chicken favourites balanced with egg & rice for a week of radiant fur & stamina.',
    packCount: 7,
    sizeLabel: '7 × 100g',
    badge: 'Familiar + Variety',
    isSuperSaver: false,
    isFeaturedOnHome: false,
    mrp: 779,
    sellingPrice: 649,
    imageUrl: '/images/products/bundles/chickenharvest-chickenfeast-eggricefeast.png',
    ingredientsSummary: 'Chicken • Egg • Pumpkin • Carrot • Green Peas • Rice',
    breakdown: [
      { name: 'Chicken Harvest', count: 2 },
      { name: 'Chicken Rice Feast', count: 2 },
      { name: 'Egg & Rice Feast', count: 3 },
    ],
    sortOrder: 4,
  },
  {
    slug: 'meat-veggie-variety-pack',
    type: 'TRIAL_PACK',
    title: 'Meat & Veggie Wet Dog Food Pack – 7 x 100g',
    shortName: 'Meat & Veggie 7-Day Variety',
    subtitle: '2 Chicken Harvest + 1 Chicken Rice Feast + 2 Lamb & Lentil + 1 Egg & Rice Feast + 1 Paneer Rice Feast',
    description: 'Complete 7-day culinary tasting across all poultry, meat, egg and garden paneer recipes.',
    packCount: 7,
    sizeLabel: '7 × 100g',
    badge: 'Ultimate Variety',
    isSuperSaver: false,
    isFeaturedOnHome: false,
    mrp: 839,
    sellingPrice: 699,
    imageUrl: '/images/products/bundles/2chickenharvest-2lamblentil-3different.png',
    ingredientsSummary: 'Chicken • Lamb • Egg • Paneer • Pumpkin • Carrot',
    breakdown: [
      { name: 'Chicken Harvest', count: 2 },
      { name: 'Chicken Rice Feast', count: 1 },
      { name: 'Lamb & Lentil', count: 2 },
      { name: 'Egg & Rice Feast', count: 1 },
      { name: 'Paneer Rice Feast', count: 1 },
    ],
    sortOrder: 5,
  },

  // 3 Official Value Bundles (Pack of 6, 10, 14)
  {
    slug: 'plan-pack-of-6',
    type: 'VALUE_BUNDLE',
    title: 'Pack of 6',
    shortName: '6 Pack',
    subtitle: '6 × 100g • Starter Value Bundle',
    description: 'Six fresh, human-grade meal packets to kickstart clean daily feeding.',
    packCount: 6,
    sizeLabel: '6 × 100g',
    badge: 'Starter Bundle',
    isSuperSaver: false,
    isFeaturedOnHome: true,
    mrp: 900,
    sellingPrice: 600,
    imageUrl: '/images/products/bundles/bundle-x7.png',
    ingredientsSummary: 'Chicken • Lamb • Egg • Paneer',
    breakdown: [
      { name: 'Chicken Harvest', count: 2 },
      { name: 'Chicken Rice Feast', count: 2 },
      { name: 'Egg & Rice Feast', count: 1 },
      { name: 'Paneer Rice Feast', count: 1 },
    ],
    sortOrder: 6,
  },
  {
    slug: 'plan-pack-of-10',
    type: 'VALUE_BUNDLE',
    title: 'Pack of 10',
    shortName: '10 Pack',
    subtitle: '10 × 100g • Routine Value Bundle',
    description: 'Ten balanced fresh meals for smoother digestion and lasting daily energy.',
    packCount: 10,
    sizeLabel: '10 × 100g',
    badge: 'Popular Routine Bundle',
    isSuperSaver: true,
    isFeaturedOnHome: true,
    mrp: 1500,
    sellingPrice: 930,
    imageUrl: '/images/products/bundles/bundle-x14.png',
    ingredientsSummary: 'Chicken • Lamb • Egg • Paneer',
    breakdown: [
      { name: 'Chicken Harvest', count: 3 },
      { name: 'Chicken Rice Feast', count: 2 },
      { name: 'Lamb & Lentil', count: 2 },
      { name: 'Egg & Rice Feast', count: 2 },
      { name: 'Paneer Delight', count: 1 },
    ],
    sortOrder: 7,
  },
  {
    slug: 'plan-pack-of-14',
    type: 'VALUE_BUNDLE',
    title: 'Pack of 14',
    shortName: '14 Pack',
    subtitle: '14 × 100g • 2-Week Complete Bundle',
    description: 'Full 14-pack supply at our best value for happiest daily bowls.',
    packCount: 14,
    sizeLabel: '14 × 100g',
    badge: 'Best Value Bundle',
    isSuperSaver: true,
    isFeaturedOnHome: true,
    mrp: 2100,
    sellingPrice: 1260,
    imageUrl: '/images/products/bundles/bundle-x21.png',
    ingredientsSummary: 'All 7 Fresh Recipes',
    breakdown: [
      { name: 'Chicken Harvest', count: 4 },
      { name: 'Chicken Rice Feast', count: 3 },
      { name: 'Lamb & Lentil', count: 3 },
      { name: 'Egg & Rice Feast', count: 2 },
      { name: 'Paneer Delight', count: 2 },
    ],
    sortOrder: 8,
  },
];

export async function ensurePackBundlesTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "pack_bundles" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "type" TEXT NOT NULL DEFAULT 'VALUE_BUNDLE',
      "title" TEXT NOT NULL,
      "short_name" TEXT,
      "subtitle" TEXT,
      "description" TEXT,
      "pack_count" INTEGER NOT NULL DEFAULT 6,
      "size_label" TEXT,
      "badge" TEXT,
      "is_super_saver" BOOLEAN NOT NULL DEFAULT false,
      "is_featured_on_home" BOOLEAN NOT NULL DEFAULT false,
      "mrp" DECIMAL(10,2) NOT NULL,
      "selling_price" DECIMAL(10,2) NOT NULL,
      "image_url" TEXT,
      "ingredients_summary" TEXT,
      "breakdown" JSONB,
      "is_active" BOOLEAN NOT NULL DEFAULT true,
      "sort_order" INTEGER NOT NULL DEFAULT 0,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "pack_bundles_pkey" PRIMARY KEY ("id")
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "pack_bundles_slug_key" ON "pack_bundles"("slug")
  `);
}

let seededOnce = false;

export async function ensurePackBundlesSeeded() {
  await ensurePackBundlesTable();
  if (seededOnce) return;
  const count = await prisma.packBundle.count();
  if (count === 0) {
    for (const pack of DEFAULT_PACK_BUNDLES) {
      await prisma.packBundle.upsert({
        where: { slug: pack.slug },
        update: {},
        create: pack,
      });
    }
  }
  seededOnce = true;
}

export function formatPackBundle(pack) {
  return {
    ...pack,
    mrp: Number(pack.mrp),
    sellingPrice: Number(pack.sellingPrice),
    price: Number(pack.sellingPrice),
    originalPrice: Number(pack.mrp),
    imageUrl: normalizeProductImageUrl(pack.imageUrl),
    image: normalizeProductImageUrl(pack.imageUrl),
  };
}

// GET /api/v1/packs — List active trial packs & value bundles
router.get('/', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const { type, featured } = req.query;
    const where = { isActive: true };
    if (type) where.type = String(type).toUpperCase();
    if (featured === 'true') where.isFeaturedOnHome = true;

    const packs = await prisma.packBundle.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    res.json({ packs: packs.map(formatPackBundle) });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/packs/:slug — Fetch single active pack or bundle by slug/id
router.get('/:slug', async (req, res, next) => {
  try {
    await ensurePackBundlesSeeded();
    const param = String(req.params.slug || '').trim();
    const pack = await prisma.packBundle.findFirst({
      where: {
        isActive: true,
        OR: [{ slug: param }, { id: param }],
      },
    });
    if (!pack) {
      return res.status(404).json({ error: 'Pack not found' });
    }
    res.json({ pack: formatPackBundle(pack) });
  } catch (error) {
    next(error);
  }
});

export default router;
