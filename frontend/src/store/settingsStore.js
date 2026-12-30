import { create } from 'zustand';
import { apiFetch } from '@/lib/api';

export const DEFAULT_STORE_SETTINGS = {
  storeName: 'Praso',
  tagline: 'Real Food. Pure Love.',
  supportEmail: 'support.praso@gmail.com',
  supportPhone: '+91 8076400762',
  whatsappNumber: '918076400762',
  announcementText: 'Free Shipping available',
  freeShippingEnabled: true,
  freeShippingThreshold: 499,
  flatShippingFee: 49,
  codEnabled: true,
  razorpayEnabled: true,
  gstNumber: '',
  address: '',
};

let inflightFetch = null;

function normalizeSettings(raw) {
  if (!raw) return DEFAULT_STORE_SETTINGS;
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...raw,
    freeShippingEnabled: raw.freeShippingEnabled !== false,
    freeShippingThreshold: Number(raw.freeShippingThreshold ?? DEFAULT_STORE_SETTINGS.freeShippingThreshold),
    flatShippingFee: Number(raw.flatShippingFee ?? DEFAULT_STORE_SETTINGS.flatShippingFee),
    codEnabled: raw.codEnabled !== false,
    razorpayEnabled: raw.razorpayEnabled !== false,
  };
}

const useSettingsStore = create((set, get) => ({
  settings: DEFAULT_STORE_SETTINGS,
  loaded: false,

  setSettings: (next) => {
    set({ settings: normalizeSettings(next), loaded: true });
  },

  fetchSettings: async (force = false) => {
    if (get().loaded && !force) return get().settings;
    if (inflightFetch && !force) return inflightFetch;

    inflightFetch = (async () => {
      try {
        const data = await apiFetch('/admin/public-settings', { cache: 'no-store' });
        if (data?.settings) {
          const normalized = normalizeSettings(data.settings);
          set({ settings: normalized, loaded: true });
          return normalized;
        }
      } catch {
        // Keep safe defaults if API is temporarily unreachable
      } finally {
        inflightFetch = null;
      }
      return get().settings;
    })();

    return inflightFetch;
  },
}));

export default useSettingsStore;
