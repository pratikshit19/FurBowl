import { Router } from 'express';
import prisma from '../config/database.js';
import { verifyAccessToken } from '../utils/token.js';
import { normalizeProductMedia } from '../utils/imageUrl.js';

const router = Router();

// GET /api/v1/products — List products with filtering, search, pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      search,
      category,
      foodType,
      lifeStage,
      isVeg,
      minPrice,
      maxPrice,
      sort = 'sortOrder',
      order = 'asc',
      page = 1,
      limit = 12,
      featured,
    } = req.query;

    const where = { isActive: true };

    // Search by name or description
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { shortDescription: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Filter by category slug
    if (category) {
      where.category = { slug: category };
    }

    // Filter by food type
    if (foodType) {
      where.foodType = foodType.toUpperCase();
    }

    // Filter by veg/non-veg
    if (isVeg !== undefined) {
      where.isVeg = isVeg === 'true';
    }

    // Filter by featured
    if (featured === 'true') {
      where.isFeatured = true;
    }

    // Filter by life stage
    if (lifeStage) {
      where.lifeStages = { array_contains: [lifeStage] };
    }

    // Price filtering (on variants)
    const variantFilter = {};
    if (minPrice || maxPrice) {
      variantFilter.sellingPrice = {};
      if (minPrice) variantFilter.sellingPrice.gte = parseFloat(minPrice);
      if (maxPrice) variantFilter.sellingPrice.lte = parseFloat(maxPrice);
    }

    // Sorting
    const sortMap = {
      name: { name: order },
      price: { variants: { _min: { sellingPrice: order } } },
      newest: { createdAt: 'desc' },
      sortOrder: { sortOrder: order },
    };
    const orderBy = sortMap[sort] || sortMap.sortOrder;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: {
            where: { isActive: true, ...variantFilter },
            orderBy: { sortOrder: 'asc' },
          },
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          _count: { select: { reviews: { where: { isApproved: true, isVisible: true } } } },
        },
        orderBy,
        skip,
        take,
      }),
      prisma.product.count({ where }),
    ]);

    // Calculate average rating for each product
    const productsWithRating = await Promise.all(
      products.map(async (product) => {
        const avgRating = await prisma.review.aggregate({
          where: { productId: product.id, isApproved: true, isVisible: true },
          _avg: { rating: true },
        });
        return {
          ...normalizeProductMedia(product),
          averageRating: avgRating._avg.rating || 0,
          reviewCount: product._count.reviews,
        };
      })
    );

    res.json({
      products: productsWithRating,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/products/featured — Get featured products
router.get('/featured', async (req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { sortOrder: 'asc' },
    });

    res.json({ products: products.map(normalizeProductMedia) });
  } catch (error) {
    next(error);
  }
});

// Map storefront URL aliases to database slugs bidirectionally
const SLUG_ALIAS_GROUPS = [
  ['chicken-vegetables', 'chicken-harvest'],
  ['chicken-rice-vegetables', 'chicken-homestyle'],
  ['egg-superfood', 'golden-egg-quinoa'],
  ['paneer-vegetables', 'paneer-rice-feast'],
  ['paneer-delight', 'paneer-greens'],
  ['lamb-lentils', 'lamb-lentil-harvest'],
  ['chicken-broth', 'golden-chicken-broth'],
];

function getSlugCandidates(requestedSlug) {
  const clean = String(requestedSlug || '').trim();
  const group = SLUG_ALIAS_GROUPS.find((g) => g.includes(clean));
  return group || [clean];
}

function formatReview(review) {
  return {
    id: review.id,
    productId: review.productId,
    rating: review.rating,
    title: review.title || null,
    body: review.body || '',
    authorName: review.authorName || review.user?.name || 'Pet Parent',
    dogInfo: review.dogInfo || null,
    isVerifiedPurchase: Boolean(review.isVerifiedPurchase),
    createdAt: review.createdAt,
  };
}

function getOptionalUserId(req) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return null;
    const decoded = verifyAccessToken(token);
    return decoded?.userId || null;
  } catch {
    return null;
  }
}

async function findActiveProductBySlugOrId(slugOrId) {
  const candidates = getSlugCandidates(slugOrId);
  return prisma.product.findFirst({
    where: {
      isActive: true,
      OR: [{ id: slugOrId }, { slug: { in: candidates } }],
    },
    select: { id: true },
  });
}

// GET /api/v1/products/:slug — Get single product by slug
router.get('/:slug', async (req, res, next) => {
  try {
    const candidates = getSlugCandidates(req.params.slug);
    const product = await prisma.product.findFirst({
      where: {
        slug: { in: candidates },
        isActive: true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        images: { orderBy: { sortOrder: 'asc' } },
        reviews: {
          where: { isApproved: true, isVisible: true },
          include: {
            user: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Get review stats
    const reviewStats = await prisma.review.aggregate({
      where: { productId: product.id, isApproved: true, isVisible: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    // Get related products (same category, excluding current)
    const related = await prisma.product.findMany({
      where: {
        isActive: true,
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      include: {
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
      take: 4,
    });

    const normalizedProduct = normalizeProductMedia(product);
    res.json({
      product: {
        ...normalizedProduct,
        reviews: (product.reviews || []).map(formatReview),
        averageRating: reviewStats._avg.rating || 0,
        reviewCount: reviewStats._count.rating,
      },
      relatedProducts: related.map(normalizeProductMedia),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/products/:slug/reviews — Get reviews for a product
router.get('/:slug/reviews', async (req, res, next) => {
  try {
    const product = await findActiveProductBySlugOrId(req.params.slug);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const reviews = await prisma.review.findMany({
      where: { productId: product.id, isApproved: true, isVisible: true },
      include: {
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: product.id, isApproved: true, isVisible: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    res.json({
      reviews: reviews.map(formatReview),
      averageRating: stats._avg.rating || 0,
      reviewCount: stats._count.rating || 0,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/products/:slug/reviews — Post a review for a product
router.post('/:slug/reviews', async (req, res, next) => {
  try {
    const { rating, title, body, authorName, dogInfo } = req.body;
    const numRating = parseInt(rating, 10);

    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Please select a valid rating between 1 and 5 stars.' });
    }

    const product = await findActiveProductBySlugOrId(req.params.slug);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Determine user (authenticated or shared guest reviewer account)
    let userId = getOptionalUserId(req) || req.userId;
    if (!userId) {
      const guestUser = await prisma.user.findFirst({
        where: { email: 'guest@praso.in' },
      });
      if (guestUser) {
        userId = guestUser.id;
      } else {
        const existingUser = await prisma.user.findFirst();
        if (existingUser) {
          userId = existingUser.id;
        } else {
          const newUser = await prisma.user.create({
            data: {
              email: 'guest@praso.in',
              name: authorName?.trim() || 'Pet Parent',
              passwordHash: 'guest_account',
            },
          });
          userId = newUser.id;
        }
      }
    }

    const cleanAuthor = authorName?.trim() || null;
    const cleanDogInfo = dogInfo?.trim() || null;

    const review = await prisma.review.create({
      data: {
        productId: product.id,
        userId,
        authorName: cleanAuthor,
        dogInfo: cleanDogInfo,
        rating: numRating,
        title: title?.trim() || null,
        body: body?.trim() || '',
        isVerifiedPurchase: true,
        isApproved: true,
        isVisible: true,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: product.id, isApproved: true, isVisible: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    res.status(201).json({
      message: 'Review submitted successfully',
      review: formatReview(review),
      averageRating: stats._avg.rating || numRating,
      reviewCount: stats._count.rating || 1,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
