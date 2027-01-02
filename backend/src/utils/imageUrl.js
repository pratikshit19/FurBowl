const LEGACY_PRODUCT_IMAGE_REWRITES = {
  '/images/products/product boxes/egg&ricefeast-front.png': '/images/products/product boxes/eggricefeast-front.png',
  '/images/products/product boxes/egg&ricefeast-back.png': '/images/products/product boxes/eggricefeast-back.png',
  '/images/products/product boxes/paneer&ricefeast-front.png': '/images/products/product boxes/paneerricefeast-front.png',
  '/images/products/product boxes/paneer&ricefeast-back.png': '/images/products/product boxes/paneerricefeast-back.png',
  '/images/products/product boxes/lam&lentil-front.png': '/images/products/product boxes/lamblentil-front.png',
  '/images/products/product boxes/lam&lentil-back.png': '/images/products/product boxes/lamblentil-back.png',
};

export function normalizeProductImageUrl(url) {
  if (!url || typeof url !== 'string') return url;
  return LEGACY_PRODUCT_IMAGE_REWRITES[url] || url;
}

export function normalizeProductMedia(product) {
  if (!product || typeof product !== 'object') return product;
  return {
    ...product,
    images: Array.isArray(product.images)
      ? product.images.map((img) => ({
          ...img,
          url: normalizeProductImageUrl(img.url),
        }))
      : product.images,
  };
}
