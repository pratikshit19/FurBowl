import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Praso database...\n');

  // ─── Admin User ─────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { phone: '9999999999' },
    update: {},
    create: {
      phone: '9999999999',
      email: 'admin@praso.in',
      name: 'Praso Admin',
      passwordHash: adminPassword,
      role: 'ADMIN',
      phoneVerified: true,
      emailVerified: true,
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // ─── Categories ─────────────────────────────────────────────────────────
  const meals = await prisma.category.upsert({
    where: { slug: 'meals' },
    update: {},
    create: {
      name: 'Meals',
      slug: 'meals',
      description: 'Complete ready-to-eat fresh meals for your dog. Made with real ingredients, high protein, and no preservatives.',
      sortOrder: 1,
    },
  });

  const broth = await prisma.category.upsert({
    where: { slug: 'broth' },
    update: {},
    create: {
      name: 'Broth',
      slug: 'broth',
      description: 'Warm, nourishing bone broth — a hydrating supplement your dog will love.',
      sortOrder: 2,
    },
  });
  console.log('✅ Categories created: Meals, Broth');

  // ─── Products (7 Core Studio Box Lineup) ───────────────────────────────────

  // 1. Chicken Harvest
  const chickenHarvestData = {
    categoryId: meals.id,
    name: 'Chicken Harvest',
    slug: 'chicken-harvest',
    shortDescription: 'Whole chicken, liver, heart & gizzard with pumpkin, carrot, peas and sweet potato.',
    description: 'Chicken Harvest is a complete meal made with whole chicken, chicken liver, chicken heart and chicken gizzard, paired with pumpkin, peas, carrot, sweet potato, flax seeds, turmeric and chia seeds.',
    keyBenefits: [
      'Whole chicken and organ meats (liver, heart, gizzard)',
      'Pumpkin, peas, carrot & sweet potato for natural fibre',
      'Flax seeds and chia seeds for plant Omega-3 (ALA)',
      '100% human-grade ingredients',
      'Zero artificial preservatives',
    ],
    ingredients: 'Whole Chicken, Chicken Liver, Chicken Heart, Chicken Gizzard, Pumpkin, Peas, Carrot, Sweet Potato, Flax Seeds, Turmeric, Chia Seeds.',
    nutritionalInfo: {
      energy: '114 kcal / 100g',
      protein: '10.4 g',
      fat: '7.5 g',
      carbohydrates: '5.9 g',
      dietaryFibre: '1.9 g',
    },
    formulation: {
      protein: { min: 10.4, unit: '%' },
      fat: { min: 7.5, unit: '%' },
      fiber: { max: 1.9, unit: '%' },
      moisture: { max: 78, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: 'Up to 5 kg', daily: '1/2 – 1 pack' },
      { weight: '5 – 15 kg', daily: '1 – 1.5 packs' },
      { weight: '15 – 30 kg', daily: '1.5 – 2 packs' },
      { weight: '30 kg & above', daily: '2.5 – 3.5 packs' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days to help your pet adjust to the new food.',
    suitableFor: 'Puppy & Adult Dogs – All Breeds & Sizes',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: false,
    isFeatured: true,
    sortOrder: 1,
    metaTitle: 'Chicken Harvest | Fresh Dog Food | Praso',
    metaDescription: 'Wholesome Chicken Harvest fresh dog food with whole chicken, organ meats, pumpkin, peas & carrots. Shop Praso.',
  };
  const chickenHarvest = await prisma.product.upsert({
    where: { slug: 'chicken-harvest' },
    update: chickenHarvestData,
    create: chickenHarvestData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-CH-100G' },
    update: {},
    create: {
      productId: chickenHarvest.id,
      sku: 'FB-CH-100G',
      name: '100g',
      weightValue: 100,
      weightUnit: 'g',
      mrp: 99,
      sellingPrice: 89,
      discountPercent: 10.1,
      stockQuantity: 100,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-ch-1', url: '/images/products/product boxes/chickenharvest-front.png', altText: 'Praso Chicken Harvest - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-ch-2', url: '/images/products/product boxes/chickenharvest-sideways.png', altText: 'Praso Chicken Harvest - Side', sortOrder: 2, isPrimary: false },
    { id: 'img-ch-3', url: '/images/products/product boxes/chickenharvest-back.png', altText: 'Praso Chicken Harvest - Back', sortOrder: 3, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: chickenHarvest.id },
    });
  }

  // 2. Chicken Rice Feast
  const chickenRiceFeastData = {
    categoryId: meals.id,
    name: 'Chicken Rice Feast',
    slug: 'chicken-homestyle',
    shortDescription: 'Whole chicken, liver & heart with cooked rice, pumpkin, peas, carrot & flaxseed.',
    description: 'Chicken Rice Feast combines whole chicken, chicken liver and chicken heart with gentle cooked rice, pumpkin, peas, carrot, sweet potato, turmeric and flax seeds.',
    keyBenefits: [
      'Gentle on sensitive tummies',
      'Lean chicken & organ proteins',
      'Cooked rice for digestible energy',
      'Human-grade ingredients',
      'Zero fillers or preservatives',
    ],
    ingredients: 'Whole Chicken, Chicken Liver, Chicken Heart, Pumpkin, Rice, Peas, Carrot, Sweet Potato, Water, Turmeric, Flax Seeds.',
    nutritionalInfo: {
      energy: '112 kcal / 100g',
      protein: '9.9 g',
      fat: '7.3 g',
      carbohydrates: '6.3 g',
      dietaryFibre: '1.4 g',
    },
    formulation: {
      protein: { min: 9.9, unit: '%' },
      fat: { min: 7.3, unit: '%' },
      fiber: { max: 1.4, unit: '%' },
      moisture: { max: 77, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: 'Up to 5 kg', daily: '1/2 – 1 pack' },
      { weight: '5 – 15 kg', daily: '1 – 1.5 packs' },
      { weight: '15 – 30 kg', daily: '1.5 – 2 packs' },
      { weight: '30 kg & above', daily: '2.5 – 3.5 packs' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days.',
    suitableFor: 'Puppy & Adult Dogs – All Breeds & Sizes',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: false,
    isFeatured: true,
    sortOrder: 2,
    metaTitle: 'Chicken Rice Feast | Fresh Dog Food | Praso',
    metaDescription: 'Comforting Chicken Rice Feast fresh dog food with whole chicken, rice, peas & pumpkin. Shop Praso.',
  };
  const chickenHomestyle = await prisma.product.upsert({
    where: { slug: 'chicken-homestyle' },
    update: chickenRiceFeastData,
    create: chickenRiceFeastData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-CHS-100G' },
    update: {},
    create: {
      productId: chickenHomestyle.id,
      sku: 'FB-CHS-100G',
      name: '100g',
      weightValue: 100,
      weightUnit: 'g',
      mrp: 99,
      sellingPrice: 89,
      discountPercent: 10.1,
      stockQuantity: 100,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-chs-1', url: '/images/products/product boxes/chickenricefeast-front.png', altText: 'Praso Chicken Rice Feast - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-chs-2', url: '/images/products/product boxes/chickenricefeast-sideways.png', altText: 'Praso Chicken Rice Feast - Side', sortOrder: 2, isPrimary: false },
    { id: 'img-chs-3', url: '/images/products/product boxes/chickenricefeast-back.png', altText: 'Praso Chicken Rice Feast - Back', sortOrder: 3, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: chickenHomestyle.id },
    });
  }

  // 3. Egg & Rice Feast
  const eggRiceFeastData = {
    categoryId: meals.id,
    name: 'Egg & Rice Feast',
    slug: 'golden-egg-quinoa',
    shortDescription: 'Whole egg and rice meal with carrots, peas, corn, vegetable oils, vitamins & minerals.',
    description: 'Egg & Rice Feast combines digestible whole egg and rice with carrots, peas, corn, vegetable oils, and essential vitamins & minerals for balanced daily energy.',
    keyBenefits: [
      'Complete amino acid profile from whole egg',
      'Gentle rice for sustained energy',
      'Carrots, peas and corn for fibre & micronutrients',
      'Vegetable oils for healthy coat shine',
      'Fortified with vitamins & minerals',
    ],
    ingredients: 'Egg, Rice, Carrots, Peas, Corn, Vegetable Oils, Vitamins & Minerals.',
    nutritionalInfo: {
      energy: '109 kcal / 100g',
      protein: '8.1 g',
      fat: '5.6 g',
      carbohydrates: '7.1 g',
      dietaryFibre: '1.7 g',
      crudeProtein: '20%',
      crudeFat: '10%',
      crudeFiber: '3.5%',
      moisture: '10%',
    },
    formulation: {
      protein: { min: 20, unit: '%' },
      fat: { min: 10, unit: '%' },
      fiber: { max: 3.5, unit: '%' },
      moisture: { max: 10, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: '1 – 5 kg', daily: '50 – 100g' },
      { weight: '5 – 10 kg', daily: '100 – 180g' },
      { weight: '10 – 20 kg', daily: '180 – 320g' },
      { weight: '20 – 30 kg', daily: '320 – 450g' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days.',
    suitableFor: 'Puppy & Adult Dogs – All Breeds & Sizes',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: true,
    isFeatured: true,
    sortOrder: 3,
    metaTitle: 'Egg & Rice Feast | Vegetarian Dog Food | Praso',
    metaDescription: 'Wholesome Egg & Rice Feast dog food with carrots, peas, corn & vegetable oils. Shop Praso.',
  };
  const goldenEggQuinoa = await prisma.product.upsert({
    where: { slug: 'golden-egg-quinoa' },
    update: eggRiceFeastData,
    create: eggRiceFeastData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-GEQ-100G' },
    update: {},
    create: {
      productId: goldenEggQuinoa.id,
      sku: 'FB-GEQ-100G',
      name: '100g',
      weightValue: 100,
      weightUnit: 'g',
      mrp: 109,
      sellingPrice: 99,
      discountPercent: 9.2,
      stockQuantity: 90,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-geq-1', url: '/images/products/product boxes/egg&ricefeast-front.png', altText: 'Praso Egg & Rice Feast - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-geq-2', url: '/images/products/product boxes/egg&ricefeast-back.png', altText: 'Praso Egg & Rice Feast - Back', sortOrder: 2, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: goldenEggQuinoa.id },
    });
  }

  // 4. Paneer Delight
  const paneerDelightData = {
    categoryId: meals.id,
    name: 'Paneer Delight',
    slug: 'paneer-greens',
    shortDescription: 'High-protein vegetarian meal with 20% paneer, moong dal, pea protein isolate, rice & oats.',
    description: 'Paneer Delight is crafted from a 100kg batch formulation combining 20kg fresh paneer, 8kg split yellow moong dal, 5kg pea protein isolate (>=80% protein), white rice, rolled oats, pumpkin, carrots, green beans, sunflower oil, ground flaxseed and inactive nutritional yeast.',
    keyBenefits: [
      '20% fresh paneer & pea protein isolate (14% crude protein)',
      'Split yellow moong dal, white rice & rolled oats',
      'Pumpkin, carrots & green beans for natural dietary fibre',
      'Sunflower oil, ground flaxseed & nutritional yeast',
      'Zero preservatives or artificial colors',
    ],
    ingredients: 'Paneer (20.0%), Split yellow moong dal (dry, 8.0%), Pea protein isolate (>=80% protein, 5.0%), White rice (dry, 3.0%), Rolled oats (dry, 2.0%), Pumpkin (6.0%), Carrots (5.0%), Green beans (4.0%), Sunflower oil (1.0%), Ground flaxseed (0.5%), Inactive nutritional yeast (0.5%), Water (45.0%).',
    nutritionalInfo: {
      crudeProtein: '14%',
      crudeFat: '5%',
      crudeFiber: '2.5%',
      moisture: '78%',
    },
    formulation: {
      protein: { min: 14, unit: '%' },
      fat: { min: 5, unit: '%' },
      fiber: { max: 2.5, unit: '%' },
      moisture: { max: 78, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: '2 – 10 kg', daily: '100 – 180g' },
      { weight: '10 – 20 kg', daily: '180 – 250g' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days.',
    suitableFor: 'Puppy & Adult Dogs – All Breeds & Sizes',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: true,
    isFeatured: true,
    sortOrder: 4,
    metaTitle: 'Paneer Delight | Vegetarian Dog Food | Praso',
    metaDescription: 'High-protein vegetarian Paneer Delight dog food with 20% paneer, moong dal, pea protein isolate & garden veggies. Shop Praso.',
  };
  const paneerGreens = await prisma.product.upsert({
    where: { slug: 'paneer-greens' },
    update: paneerDelightData,
    create: paneerDelightData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-PG-100G' },
    update: {},
    create: {
      productId: paneerGreens.id,
      sku: 'FB-PG-100G',
      name: '100g',
      weightValue: 100,
      weightUnit: 'g',
      mrp: 109,
      sellingPrice: 99,
      discountPercent: 9.2,
      stockQuantity: 90,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-pg-1', url: '/images/products/product boxes/paneerdelight-front.png', altText: 'Praso Paneer Delight - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-pg-2', url: '/images/products/product boxes/paneerdelight-angle2.png', altText: 'Praso Paneer Delight - Angle', sortOrder: 2, isPrimary: false },
    { id: 'img-pg-3', url: '/images/products/product boxes/paneerdelight-back.png', altText: 'Praso Paneer Delight - Back', sortOrder: 3, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: paneerGreens.id },
    });
  }

  // 5. Paneer Rice Feast
  const paneerRiceFeastData = {
    categoryId: meals.id,
    name: 'Paneer Rice Feast',
    slug: 'paneer-rice-feast',
    shortDescription: 'Fresh paneer, split yellow mung dal, brown & white rice, pumpkin, carrots, green beans & ground flaxseed.',
    description: 'Paneer Rice Feast is a 100% vegetarian meal made with paneer, split yellow mung dal, brown rice and white rice alongside pumpkin, carrots, green beans, sunflower oil and ground flaxseed.',
    keyBenefits: [
      'Fresh paneer rich in natural calcium and protein',
      'Split yellow mung dal with brown & white rice',
      'Pumpkin, carrots & green beans for digestive fibre',
      'Ground flaxseed and sunflower oil for skin & coat',
      '150g net weight • Zero preservatives',
    ],
    ingredients: 'Paneer, Split yellow mung dal, Brown rice, White rice, Pumpkin, Carrots, Green beans, Sunflower oil, Ground flaxseed, Water.',
    nutritionalInfo: {
      protein: '10.2 g',
      fat: '8.4 g',
      dietaryFibre: '1.6 g',
      netWeight: '150g',
    },
    formulation: {
      protein: { min: 10.2, unit: 'g' },
      fat: { min: 8.4, unit: 'g' },
      fiber: { max: 1.6, unit: 'g' },
      moisture: { max: 76, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: 'Up to 5 kg', daily: '1/2 – 1 pack' },
      { weight: '5 – 15 kg', daily: '1 – 1.5 packs' },
      { weight: '15 – 30 kg', daily: '1.5 – 2 packs' },
      { weight: '30 kg & above', daily: '2.5 – 3.5 packs' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days.',
    suitableFor: 'Puppy & Adult Dogs – All Breeds & Sizes',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: true,
    isFeatured: true,
    sortOrder: 5,
    metaTitle: 'Paneer Rice Feast | Vegetarian Dog Food | Praso',
    metaDescription: '100% vegetarian Paneer Rice Feast dog food with paneer, mung dal, brown & white rice, pumpkin & carrots. Shop Praso.',
  };
  const paneerRiceFeast = await prisma.product.upsert({
    where: { slug: 'paneer-rice-feast' },
    update: paneerRiceFeastData,
    create: paneerRiceFeastData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-PRF-150G' },
    update: {},
    create: {
      productId: paneerRiceFeast.id,
      sku: 'FB-PRF-150G',
      name: '150g',
      weightValue: 150,
      weightUnit: 'g',
      mrp: 109,
      sellingPrice: 99,
      discountPercent: 9.2,
      stockQuantity: 90,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-prf-1', url: '/images/products/product boxes/paneer&ricefeast-front.png', altText: 'Praso Paneer Rice Feast - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-prf-2', url: '/images/products/product boxes/paneer&ricefeast-back.png', altText: 'Praso Paneer Rice Feast - Back', sortOrder: 2, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: paneerRiceFeast.id },
    });
  }

  // 6. Lamb & Lentil
  const lambLentilData = {
    categoryId: meals.id,
    name: 'Lamb & Lentil',
    slug: 'lamb-lentil-harvest',
    shortDescription: 'Rich lamb with lentils, carrots, peas, sweet potato, vitamins & minerals.',
    description: 'Lamb & Lentil pairs slow-cooked lamb with lentils, carrots, peas, and sweet potato fortified with essential vitamins and minerals for strength and daily vitality.',
    keyBenefits: [
      'Rich lamb protein & naturally occurring iron',
      'Lentils for soluble dietary fibre',
      'Carrots, peas & sweet potato for sustained energy',
      'Supports joint mobility & muscle building',
      'No artificial additives or preservatives',
    ],
    ingredients: 'Lamb, Lentils, Carrots, Peas, Sweet Potato, Vitamins, Minerals, Natural Flavor.',
    nutritionalInfo: {
      energy: '116 kcal / 100g',
      protein: '11.7 g',
      fat: '5.0 g',
      carbohydrates: '7.0 g',
      dietaryFibre: '2.5 g',
      crudeProtein: '24.0%',
      crudeFat: '14.0%',
      crudeFiber: '4.0%',
      moisture: '10.0%',
    },
    formulation: {
      protein: { min: 24, unit: '%' },
      fat: { min: 14, unit: '%' },
      fiber: { max: 4, unit: '%' },
      moisture: { max: 10, unit: '%' },
      ash: { max: 2, unit: '%' },
    },
    feedingGuide: [
      { weight: '1 – 5 kg', daily: '5 – 100g' },
      { weight: '5 – 10 kg', daily: '50 – 120g' },
      { weight: '10 – 20 kg', daily: '150 – 250g' },
      { weight: '20 – 30 kg', daily: '250 – 300g' },
      { weight: '30 – 40 kg', daily: '300 – 400g' },
    ],
    dietChangeGuide: 'Introduce Praso gradually over 7 days.',
    suitableFor: 'Adult & Senior Dogs – All Breeds',
    lifeStages: ['puppy', 'adult'],
    foodType: 'WET',
    isVeg: false,
    isFeatured: true,
    sortOrder: 6,
    metaTitle: 'Lamb & Lentil | Premium Dog Food | Praso',
    metaDescription: 'Hearty Lamb & Lentil fresh dog food with carrots, peas & sweet potato. High protein. Shop Praso.',
  };
  const lambLentilHarvest = await prisma.product.upsert({
    where: { slug: 'lamb-lentil-harvest' },
    update: lambLentilData,
    create: lambLentilData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-LLH-100G' },
    update: {},
    create: {
      productId: lambLentilHarvest.id,
      sku: 'FB-LLH-100G',
      name: '100g',
      weightValue: 100,
      weightUnit: 'g',
      mrp: 119,
      sellingPrice: 109,
      discountPercent: 8.4,
      stockQuantity: 75,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-llh-1', url: '/images/products/product boxes/lam&lentil-front.png', altText: 'Praso Lamb & Lentil - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-llh-2', url: '/images/products/product boxes/lam&lentil-back.png', altText: 'Praso Lamb & Lentil - Back', sortOrder: 2, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: lambLentilHarvest.id },
    });
  }

  // 7. Chicken Broth
  const chickenBrothData = {
    categoryId: broth.id,
    name: 'Chicken Broth',
    slug: 'golden-chicken-broth',
    shortDescription: 'Chicken & chicken broth simmered with carrots, potatoes, peas, minerals & vitamins.',
    description: 'Chicken Broth pairs wholesome chicken and slow-simmered chicken broth with carrots, potatoes, peas, minerals and vitamins for everyday hydration and delicious meal topping.',
    keyBenefits: [
      '10.2g protein and 115 kcal per 100g',
      'Carrots, potatoes and peas for natural nutrition',
      'Boosts daily hydration naturally',
      'Tempting aroma for picky eaters',
      'Enriched with essential minerals & vitamins',
    ],
    ingredients: 'Chicken, Chicken Broth, Carrots, Potatoes, Peas, Minerals, Vitamins.',
    nutritionalInfo: {
      energy: '115 kcal / 100g',
      protein: '10.2 g',
      fat: '5.5 g',
      carbohydrates: '9 g',
      dietaryFibre: '1.6 g',
      crudeProtein: '22%',
      crudeFat: '12%',
      crudeFiber: '3%',
      moisture: '10%',
    },
    formulation: {
      protein: { min: 22, unit: '%' },
      fat: { min: 12, unit: '%' },
      fiber: { max: 3, unit: '%' },
      moisture: { max: 10, unit: '%' },
      ash: { max: 1.5, unit: '%' },
    },
    feedingGuide: [
      { weight: '1 – 5 kg', daily: '50 – 100g' },
      { weight: '5 – 10 kg', daily: '100 – 180g' },
      { weight: '10 – 20 kg', daily: '180 – 320g' },
      { weight: '20 – 30 kg', daily: '320 – 450g' },
    ],
    dietChangeGuide: 'Can be poured over fresh food or served warm alone.',
    suitableFor: 'All Dogs & Puppies – Especially Picky Eaters & Seniors',
    lifeStages: ['puppy', 'adult'],
    foodType: 'BROTH',
    isVeg: false,
    isFeatured: true,
    sortOrder: 7,
    metaTitle: 'Chicken Broth | Fresh Dog Broth & Topper | Praso',
    metaDescription: 'Wholesome Chicken Broth with carrots, potatoes, peas, minerals & vitamins for daily hydration. Shop Praso.',
  };
  const goldenChickenBroth = await prisma.product.upsert({
    where: { slug: 'golden-chicken-broth' },
    update: chickenBrothData,
    create: chickenBrothData,
  });

  await prisma.productVariant.upsert({
    where: { sku: 'FB-GCB-100G' },
    update: { mrp: 149, sellingPrice: 129, discountPercent: 13.4, name: '250ml Packet' },
    create: {
      productId: goldenChickenBroth.id,
      sku: 'FB-GCB-100G',
      name: '250ml Packet',
      weightValue: 250,
      weightUnit: 'ml',
      mrp: 149,
      sellingPrice: 129,
      discountPercent: 13.4,
      stockQuantity: 80,
      sortOrder: 1,
    },
  });

  for (const img of [
    { id: 'img-gcb-1', url: '/images/products/product boxes/chickenbroth-front.png', altText: 'Praso Chicken Broth - Front', sortOrder: 1, isPrimary: true },
    { id: 'img-gcb-2', url: '/images/products/product boxes/chickenbroth-back.png', altText: 'Praso Chicken Broth - Back', sortOrder: 2, isPrimary: false },
  ]) {
    await prisma.productImage.upsert({
      where: { id: img.id },
      update: { url: img.url, altText: img.altText, sortOrder: img.sortOrder, isPrimary: img.isPrimary },
      create: { ...img, productId: goldenChickenBroth.id },
    });
  }

  console.log('✅ All 7 studio box products created/updated with variants and images');

  // ─── FAQs ───────────────────────────────────────────────────────────────
  const faqs = [
    {
      question: 'What is Praso?',
      answer: 'Praso is a fresh, ready-to-eat dog food brand made with real, human-grade ingredients. We believe your dog deserves real food — not processed kibble loaded with fillers and preservatives.',
      category: 'General',
      sortOrder: 1,
    },
    {
      question: 'Is Praso food cooked or raw?',
      answer: 'All Praso meals are fully cooked and ready to eat. Simply cut open the packet and serve — no cooking, no preparation needed.',
      category: 'General',
      sortOrder: 2,
    },
    {
      question: 'Is Praso suitable for puppies?',
      answer: 'Yes! All Praso meals are formulated for both puppy and adult dogs of all breeds and sizes. Adjust the portion size based on your dog\'s weight using our feeding guide.',
      category: 'Feeding',
      sortOrder: 3,
    },
    {
      question: 'How should I store Praso food?',
      answer: 'Store unopened packets in a cool, dry place. Once opened, refrigerate and consume within 24 hours for best freshness.',
      category: 'Storage',
      sortOrder: 4,
    },
    {
      question: 'Can I mix Praso with my dog\'s current food?',
      answer: 'Yes! We recommend transitioning gradually over 7 days. Start with 25% Praso mixed with 75% current food, increasing the ratio every 2 days until your dog is fully on Praso.',
      category: 'Feeding',
      sortOrder: 5,
    },
    {
      question: 'Does Praso contain any artificial preservatives?',
      answer: 'No. All Praso products are free from artificial colors, artificial flavors, and added preservatives. We use only real, natural ingredients.',
      category: 'Ingredients',
      sortOrder: 6,
    },
    {
      question: 'What is your return policy?',
      answer: 'We offer a 7-day return policy for unopened and undamaged products. If you\'re not satisfied with your purchase, contact us within 7 days of delivery for a refund or replacement.',
      category: 'Orders',
      sortOrder: 7,
    },
    {
      question: 'Do you offer free shipping?',
      answer: 'Yes! We offer free shipping on all orders above ₹499. Orders below ₹499 have a flat shipping fee of ₹49.',
      category: 'Shipping',
      sortOrder: 8,
    },
  ];

  for (const faq of faqs) {
    await prisma.fAQ.upsert({
      where: { id: faq.sortOrder.toString() },
      update: faq,
      create: { ...faq, id: faq.sortOrder.toString() },
    });
  }
  console.log('✅ FAQs created');

  // ─── Hero Banners ───────────────────────────────────────────────────────
  await prisma.heroBanner.upsert({
    where: { id: 'banner-1' },
    update: {
      desktopImageUrl: '/images/products/banners/cantpickone_carousel1.png',
      mobileImageUrl: '/images/products/banners/cantpickone_carousel1.png',
    },
    create: {
      id: 'banner-1',
      title: 'Can’t Pick Just One? Let them try them all.',
      subtitle: 'Real Human-Grade Ingredients. Try the trial pack.',
      ctaText: 'Try The Trial Pack',
      ctaLink: '/shop?tab=trial-packs',
      desktopImageUrl: '/images/products/banners/cantpickone_carousel1.png',
      mobileImageUrl: '/images/products/banners/cantpickone_carousel1.png',
      sortOrder: 1,
      isActive: true,
    },
  });

  await prisma.heroBanner.upsert({
    where: { id: 'banner-2' },
    update: {
      desktopImageUrl: '/images/products/banners/natural_carousel2.png',
      mobileImageUrl: '/images/products/banners/natural_carousel2.png',
    },
    create: {
      id: 'banner-2',
      title: '100% Natural. 0% Compromise.',
      subtitle: 'Fresh, ready-to-eat meals made with human-grade ingredients your dog will love.',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      desktopImageUrl: '/images/products/banners/natural_carousel2.png',
      mobileImageUrl: '/images/products/banners/natural_carousel2.png',
      sortOrder: 2,
      isActive: true,
    },
  });

  await prisma.heroBanner.upsert({
    where: { id: 'banner-3' },
    update: {
      desktopImageUrl: '/images/products/banners/freshmeals_carousel3.png',
      mobileImageUrl: '/images/products/banners/freshmeals_carousel3.png',
    },
    create: {
      id: 'banner-3',
      title: 'Fresh Meals for Happy Dogs',
      subtitle: 'Complete ready-to-eat nutrition across chicken, lamb, egg, paneer, and bone broth.',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      desktopImageUrl: '/images/products/banners/freshmeals_carousel3.png',
      mobileImageUrl: '/images/products/banners/freshmeals_carousel3.png',
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log('✅ Hero banners created');

  console.log('\n🎉 Seed complete!\n');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
