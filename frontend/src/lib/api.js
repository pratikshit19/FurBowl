export const CLOUD_API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
export const LOCAL_API_URL = 'http://localhost:5000/api/v1';

export function getApiBaseUrl() {
  if (CLOUD_API_URL.startsWith('/')) {
    return CLOUD_API_URL;
  }
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return LOCAL_API_URL;
  }
  return CLOUD_API_URL;
}

const SKIP_REFRESH_ENDPOINTS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/verify-otp',
  '/auth/verify-email-otp',
  '/auth/reset-password',
  '/auth/google',
]);

let refreshPromise = null;

async function attemptTokenRefresh(baseUrls) {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    for (const base of baseUrls) {
      try {
        const res = await fetch(`${base}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) {
          if (res.status === 401) return null;
          continue;
        }
        const data = await res.json().catch(() => null);
        if (data?.token && data?.user) {
          const { default: useAuthStore } = await import('@/store/authStore');
          useAuthStore.getState().setUser(data.user, data.token);
          return data.token;
        }
      } catch (_) {}
    }
    return null;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function getStoredToken() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('furbowl-auth');
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed?.state?.token || null;
    }
  } catch (_) {}
  return null;
}

/**
 * Centralized API client for making requests to the backend.
 * Supports automatic token refresh on 401 and timeout resilience.
 */
export async function apiFetch(endpoint, options = {}) {
  const isStandaloneNextDev =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    window.location.port === '3000';
  const baseUrls = CLOUD_API_URL.startsWith('/')
    ? (isStandaloneNextDev ? [CLOUD_API_URL, LOCAL_API_URL] : [CLOUD_API_URL])
    : (isStandaloneNextDev ? [LOCAL_API_URL, CLOUD_API_URL] : [CLOUD_API_URL]);

  const execute = async (overrideToken) => {
    const authToken = overrideToken || options.token || getStoredToken();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers,
      },
      credentials: 'include',
      ...options,
    };

    if (options.body instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    let lastError = null;

    for (const base of baseUrls) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        controller.abort(new DOMException('Request timed out', 'AbortError'));
      }, 30000);

      try {
        const response = await fetch(`${base}${endpoint}`, {
          ...config,
          signal: options.signal || controller.signal,
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({
            error: 'An unexpected error occurred',
          }));
          throw new ApiError(error.error || 'Request failed', response.status, error);
        }

        if (response.status === 204) return null;
        return response.json();
      } catch (err) {
        if (err instanceof ApiError) throw err;
        lastError =
          err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort')
            ? new Error('Request timed out. Please try again.')
            : err;
      } finally {
        clearTimeout(timer);
      }
    }

    throw lastError || new Error('Failed to connect to API server');
  };

  try {
    return await execute();
  } catch (err) {
    const shouldRefresh =
      err instanceof ApiError &&
      err.status === 401 &&
      !options._retried &&
      !SKIP_REFRESH_ENDPOINTS.has(endpoint.split('?')[0]);

    if (shouldRefresh && typeof window !== 'undefined') {
      const newToken = await attemptTokenRefresh(baseUrls);
      if (newToken) {
        return apiFetch(endpoint, { ...options, token: newToken, _retried: true });
      }
      // Refresh failed: clear expired local session cleanly
      if (getStoredToken()) {
        const { default: useAuthStore } = await import('@/store/authStore');
        useAuthStore.getState().logout();
      }
    }
    throw err;
  }
}

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// ─── API Methods ────────────────────────────────────────────────────────────

export const api = {
  // Products
  getProducts: (params) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/products${query ? `?${query}` : ''}`);
  },
  getFeaturedProducts: () => apiFetch('/products/featured'),
  getProduct: (slug) => apiFetch(`/products/${slug}`),

  // Packs & Bundles (Trial Packs + Value Bundles)
  getPacks: (params) => {
    const query = params ? new URLSearchParams(params).toString() : '';
    return apiFetch(`/packs${query ? `?${query}` : ''}`);
  },
  getPack: (slug) => apiFetch(`/packs/${slug}`),

  // Categories
  getCategories: () => apiFetch('/categories'),

  // Cart
  getCart: () => apiFetch('/cart'),
  addToCart: (data) => apiFetch('/cart/items', { method: 'POST', body: JSON.stringify(data) }),
  updateCartItem: (id, data) => apiFetch(`/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  removeCartItem: (id) => apiFetch(`/cart/items/${id}`, { method: 'DELETE' }),
  clearCart: () => apiFetch('/cart', { method: 'DELETE' }),
  syncCart: (items) => apiFetch('/cart/sync', { method: 'POST', body: JSON.stringify({ items }) }),
  applyCoupon: (code) => apiFetch('/cart/apply-coupon', { method: 'POST', body: JSON.stringify({ code }) }),
  removeCoupon: () => apiFetch('/cart/coupon', { method: 'DELETE' }),

  // Auth
  sendOtp: (phone) => apiFetch('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) => apiFetch('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  sendEmailOtp: (email) => apiFetch('/auth/send-email-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyEmailOtp: (email, otp) => apiFetch('/auth/verify-email-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  forgotPassword: (email) => apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (data) => apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  googleAuth: (payload) => apiFetch('/auth/google', { method: 'POST', body: JSON.stringify(payload) }),
  refresh: () => apiFetch('/auth/refresh', { method: 'POST' }),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),
  getMe: () => apiFetch('/auth/me'),
  updateProfile: (data) => apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // Orders
  createOrder: (data) => apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) }),
  getOrders: (params) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/orders${query ? `?${query}` : ''}`);
  },
  getOrder: (orderNumber) => apiFetch(`/orders/${orderNumber}`),
  cancelOrder: (id) => apiFetch(`/orders/${id}/cancel`, { method: 'POST' }),

  // Payments
  createRazorpayOrder: (data) => apiFetch('/payments/create-razorpay-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (data) => apiFetch('/payments/verify', { method: 'POST', body: JSON.stringify(data) }),

  // Reviews
  getProductReviews: (productId) => apiFetch(`/products/${productId}/reviews`),
  submitReview: (productId, data) => apiFetch(`/products/${productId}/reviews`, { method: 'POST', body: JSON.stringify(data) }),

  // User
  getProfile: () => apiFetch('/users/profile'),
  updateProfile: (data) => apiFetch('/users/profile', { method: 'PATCH', body: JSON.stringify(data) }),
  getAddresses: () => apiFetch('/users/addresses'),
  addAddress: (data) => apiFetch('/users/addresses', { method: 'POST', body: JSON.stringify(data) }),
  updateAddress: (id, data) => apiFetch(`/users/addresses/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAddress: (id) => apiFetch(`/users/addresses/${id}`, { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => apiFetch('/users/wishlist'),
  addToWishlist: (productId) => apiFetch(`/users/wishlist/${productId}`, { method: 'POST' }),
  removeFromWishlist: (productId) => apiFetch(`/users/wishlist/${productId}`, { method: 'DELETE' }),

  // Blog
  getBlogs: (params) => {
    const query = new URLSearchParams(params).toString();
    return apiFetch(`/blogs${query ? `?${query}` : ''}`);
  },
  getBlog: (slug) => apiFetch(`/blogs/${slug}`),

  // Quiz
  submitQuiz: (answers) => apiFetch('/quiz/recommend', { method: 'POST', body: JSON.stringify({ answers }) }),

  // Contact
  submitContact: (data) => apiFetch('/contact', { method: 'POST', body: JSON.stringify(data) }),
  subscribeNewsletter: (email) => apiFetch('/contact/newsletter', { method: 'POST', body: JSON.stringify({ email, consent: true }) }),

  // Content
  getBanners: () => apiFetch('/banners'),
  getFaqs: () => apiFetch('/faqs'),

  // Health
  health: () => fetch(`${getApiBaseUrl().replace('/v1', '')}/health`).then((r) => r.json()),
};

export { ApiError };
export default api;
