import Link from 'next/link';
import ShopCatalogVisual from '@/components/product/ShopCatalogVisual';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Shop Fresh Dog Food',
  description:
    'Shop all 7 Praso products — Chicken Harvest, Chicken Rice Feast, Egg & Rice Feast, Paneer Rice Feast, Lamb & Lentil, Paneer Delight, and Chicken Broth. Made with real, human-grade ingredients.',
};

const PLACEHOLDER_PRODUCTS = [
  // ─── All 7 Official Box Products ───
  {
    id: 'chicken-vegetables',
    name: 'Chicken Harvest',
    slug: 'chicken-vegetables',
    shortDescription: 'Whole chicken, liver, heart, gizzard, pumpkin, carrot, peas & sweet potato.',
    isVeg: false,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/chickenharvest-front.png', altText: 'Chicken Harvest' }],
    variants: [{ mrp: 150, sellingPrice: 120, size: '100g Packet' }],
  },
  {
    id: 'chicken-rice-vegetables',
    name: 'Chicken Rice Feast',
    slug: 'chicken-rice-vegetables',
    shortDescription: 'Whole chicken, liver, heart, rice, pumpkin, peas, carrot & sweet potato.',
    isVeg: false,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/chickenricefeast-front.png', altText: 'Chicken Rice Feast' }],
    variants: [{ mrp: 150, sellingPrice: 120, size: '100g Packet' }],
  },
  {
    id: 'egg-superfood',
    name: 'Egg & Rice Feast',
    slug: 'egg-superfood',
    shortDescription: 'Egg, rice, carrots, peas, corn, vegetable oils, vitamins & minerals.',
    isVeg: true,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/eggricefeast-front.png', altText: 'Egg & Rice Feast' }],
    variants: [{ mrp: 160, sellingPrice: 110, size: '100g Packet' }],
  },
  {
    id: 'paneer-vegetables',
    name: 'Paneer Rice Feast',
    slug: 'paneer-vegetables',
    shortDescription: 'Paneer, split yellow mung dal, brown & white rice, pumpkin, carrots & green beans.',
    isVeg: true,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/paneerricefeast-front.png', altText: 'Paneer Rice Feast' }],
    variants: [{ mrp: 160, sellingPrice: 130, size: '150g Packet' }],
  },
  {
    id: 'lamb-lentils',
    name: 'Lamb & Lentil',
    slug: 'lamb-lentils',
    shortDescription: 'Lamb, lentils, carrots, peas, sweet potato, vitamins & minerals.',
    isVeg: false,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/lamblentil-front.png', altText: 'Lamb & Lentil' }],
    variants: [{ mrp: 190, sellingPrice: 150, size: '100g Packet' }],
  },
  {
    id: 'paneer-delight',
    name: 'Paneer Delight',
    slug: 'paneer-greens',
    shortDescription: 'Paneer (20%), split yellow moong dal, pea protein isolate, rice, oats & garden veggies.',
    isVeg: true,
    isFeatured: true,
    foodType: 'WET',
    category: { slug: 'meals' },
    images: [{ url: '/images/products/product boxes/paneerdelight-front.png', altText: 'Paneer Delight' }],
    variants: [{ mrp: 160, sellingPrice: 130, size: '100g Packet' }],
  },
  {
    id: 'chicken-broth',
    name: 'Chicken Broth',
    slug: 'golden-chicken-broth',
    shortDescription: 'Chicken, chicken broth, carrots, potatoes, peas, minerals & vitamins.',
    isVeg: false,
    isFeatured: true,
    foodType: 'BROTH',
    category: { slug: 'broth' },
    images: [{ url: '/images/products/product boxes/chickenbroth-front.png', altText: 'Chicken Broth' }],
    variants: [{ mrp: 140, sellingPrice: 110, size: '100g Packet' }],
  },

  // ─── Official Curated 7-Day Packs (Multiples of 7, 100g each) ───
  {
    id: 'all-recipes-trial-pack',
    name: 'All Recipes Wet Dog Food Pack – 7 x 100g',
    slug: 'all-recipes-trial-pack',
    shortDescription: 'Complete 7-day variety pack (Chicken, Lamb, Egg & Paneer). ⭐ Best discovery pack.',
    isVeg: false,
    isFeatured: true,
    foodType: 'TRIAL_PACK',
    category: { slug: 'trial-packs' },
    images: [{ url: '/images/products/bundles/bundle-x7.png', altText: 'All Recipes Pack – 7 x 100g' }],
    variants: [{ mrp: 839, sellingPrice: 699, size: '7 x 100g' }],
  },
  {
    id: 'chicken-lovers-trial-pack',
    name: 'Chicken Wet Dog Food Pack – 7 x 100g',
    slug: 'chicken-lovers-trial-pack',
    shortDescription: '4x Chicken Veg + 3x Chicken Rice. 7-day feast for dogs who love poultry.',
    isVeg: false,
    isFeatured: true,
    foodType: 'TRIAL_PACK',
    category: { slug: 'trial-packs' },
    images: [{ url: '/images/products/bundles/chickenharvest-chickenricefeast-trial-pack.png', altText: 'Chicken Lovers Pack – 7 x 100g' }],
    variants: [{ mrp: 779, sellingPrice: 649, size: '7 x 100g' }],
  },
  {
    id: 'meat-lovers-trial-pack',
    name: 'Chicken & Lamb Wet Dog Food Pack – 7 x 100g',
    slug: 'meat-lovers-trial-pack',
    shortDescription: '2x Chicken Veg + 2x Chicken Rice + 3x Lamb & Lentils. 7-day protein power pack.',
    isVeg: false,
    isFeatured: true,
    foodType: 'TRIAL_PACK',
    category: { slug: 'trial-packs' },
    images: [{ url: '/images/products/bundles/chickenharvest-chickenfeast-lamblentil-trial-pack.png', altText: 'Chicken & Lamb Pack – 7 x 100g' }],
    variants: [{ mrp: 839, sellingPrice: 699, size: '7 x 100g' }],
  },
  {
    id: 'chicken-egg-trial-pack',
    name: 'Chicken & Egg Wet Dog Food Pack – 7 x 100g',
    slug: 'chicken-egg-trial-pack',
    shortDescription: '2x Chicken Veg + 2x Chicken Rice + 3x Egg SuperFood. 7-day coat shine & stamina.',
    isVeg: false,
    isFeatured: false,
    foodType: 'TRIAL_PACK',
    category: { slug: 'trial-packs' },
    images: [{ url: '/images/products/bundles/chickenharvest-chickenfeast-eggricefeast.png', altText: 'Chicken & Egg Pack – 7 x 100g' }],
    variants: [{ mrp: 779, sellingPrice: 649, size: '7 x 100g' }],
  },
  {
    id: 'meat-veggie-variety-pack',
    name: 'Meat & Veggie Wet Dog Food Pack – 7 x 100g',
    slug: 'meat-veggie-variety-pack',
    shortDescription: '2x Chicken Veg + 1x Chicken Rice + 2x Lamb + 1x Egg + 1x Paneer.',
    isVeg: false,
    isFeatured: false,
    foodType: 'TRIAL_PACK',
    category: { slug: 'trial-packs' },
    images: [{ url: '/images/products/bundles/2chickenharvest-2lamblentil-3different.png', altText: 'Meat & Veggie Pack – 7 x 100g' }],
    variants: [{ mrp: 839, sellingPrice: 699, size: '7 x 100g' }],
  },
];

function applyFiltersAndSort(items, searchParams) {
  let filtered = [...items];

  // Category filter
  if (searchParams?.category) {
    const cat = searchParams.category.toLowerCase();
    if (cat === 'meals') {
      filtered = filtered.filter(
        (p) => p.foodType === 'WET' || p.category?.slug === 'meals'
      );
    } else if (cat === 'trial-packs') {
      filtered = filtered.filter(
        (p) => p.foodType === 'TRIAL_PACK' || p.category?.slug === 'trial-packs' || p.slug.includes('pack')
      );
    } else if (cat === 'broth') {
      filtered = filtered.filter(
        (p) => p.foodType === 'BROTH' || p.category?.slug === 'broth' || p.slug.includes('broth')
      );
    }
  }

  // Veg / Non-Veg filter
  if (searchParams?.isVeg === 'true') {
    filtered = filtered.filter((p) => p.isVeg === true);
  } else if (searchParams?.isVeg === 'false') {
    filtered = filtered.filter((p) => p.isVeg === false);
  }

  // Search filter
  if (searchParams?.search) {
    const query = searchParams.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.shortDescription && p.shortDescription.toLowerCase().includes(query))
    );
  }

  // Sorting
  if (searchParams?.sort) {
    if (searchParams.sort === 'price_asc') {
      filtered.sort((a, b) => {
        const priceA = Number(a.variants?.[0]?.sellingPrice || 0);
        const priceB = Number(b.variants?.[0]?.sellingPrice || 0);
        return priceA - priceB;
      });
    } else if (searchParams.sort === 'price_desc') {
      filtered.sort((a, b) => {
        const priceA = Number(a.variants?.[0]?.sellingPrice || 0);
        const priceB = Number(b.variants?.[0]?.sellingPrice || 0);
        return priceB - priceA;
      });
    } else if (searchParams.sort === 'newest') {
      filtered.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    }
  }

  return filtered;
}

async function getProducts(searchParams) {
  let productsList = PLACEHOLDER_PRODUCTS;
  let pagination = null;

  try {
    const params = new URLSearchParams();
    if (searchParams?.search) params.set('search', searchParams.search);
    if (searchParams?.category) params.set('category', searchParams.category);
    if (searchParams?.isVeg) params.set('isVeg', searchParams.isVeg);
    if (searchParams?.sort) {
      if (searchParams.sort === 'price_asc') { params.set('sort', 'price'); params.set('order', 'asc'); }
      else if (searchParams.sort === 'price_desc') { params.set('sort', 'price'); params.set('order', 'desc'); }
      else { params.set('sort', searchParams.sort); }
    }
    if (searchParams?.page) params.set('page', searchParams.page);

    const apiUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || apiUrl.startsWith('/')) throw new Error('No absolute SSR API URL');
    const res = await fetch(
      `${apiUrl}/products?limit=100&${params.toString()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.products && data.products.length > 0) {
        productsList = data.products;
        pagination = data.pagination || null;
        return { products: productsList, pagination };
      }
    }
  } catch {
    // API not connected or failed, proceed with fallback filter/sort
  }

  const filteredProducts = applyFiltersAndSort(productsList, searchParams);
  return { products: filteredProducts, pagination: null };
}

async function getPacks() {
  try {
    const apiUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || apiUrl.startsWith('/')) return [];
    const res = await fetch(`${apiUrl}/packs`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data?.packs) ? data.packs : [];
    }
  } catch {
    // fallback handled in ShopCatalogVisual
  }
  return [];
}

export default async function ShopPage({ searchParams }) {
  const params = await searchParams;
  const [{ products: dbProducts }, dbPacks] = await Promise.all([
    getProducts(params),
    getPacks(),
  ]);

  // Determine initial active tab from query parameters
  let initialTab = 'meals';
  if (params?.category === 'trial-packs' || params?.tab === 'trial-packs') {
    initialTab = 'trial-packs';
  } else if (params?.category === 'custom-box' || params?.tab === 'value-bundles' || params?.category === 'monthly-packs') {
    initialTab = 'multi-packs';
  }

  return (
    <div className="py-8 sm:py-12 bg-white">
      <div className="container-main">
        {/* Header & Breadcrumb */}
        <div className="mb-8 pt-2">
          <nav className="text-xs font-medium text-plum-900/50 uppercase tracking-widest mb-3" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-teal-600 transition-colors">Home</Link></li>
              <li aria-hidden="true"><span>/</span></li>
              <li className="text-plum-900 font-semibold" aria-current="page">All Products</li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-plum-900/10 pb-5">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#016986] tracking-tight mb-2">
                All Products
              </h1>
              <p className="text-sm sm:text-base text-plum-900/65 font-normal">
                100% human-grade, chef-crafted recipes gently cooked &amp; vacuum-sealed for fresh daily feeding.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#016986] bg-[#fef9c3] border border-[#fde047]/80 px-3.5 py-1.5 rounded-full shadow-xs">
                100% Human-Grade
              </span>
              <span className="text-xs font-semibold text-[#016986] bg-[#fef9c3] border border-[#fde047]/80 px-3.5 py-1.5 rounded-full shadow-xs">
                0% Preservatives
              </span>
            </div>
          </div>
        </div>

        {/* Visual Catalog (Fresh Meals, Curated Trial Packs & Multi-Pack Bundles) */}
        <ShopCatalogVisual initialTab={initialTab} dbProducts={dbProducts} dbPacks={dbPacks} />
      </div>
    </div>
  );
}
