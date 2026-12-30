'use client';

import { useState, useEffect, useCallback } from 'react';
import { Save, Loader2, Check, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import useSettingsStore from '@/store/settingsStore';

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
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
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/admin/settings');
      if (data?.settings) {
        setForm({
          storeName: data.settings.storeName || 'Praso',
          tagline: data.settings.tagline || '',
          supportEmail: data.settings.supportEmail || '',
          supportPhone: data.settings.supportPhone || '',
          whatsappNumber: data.settings.whatsappNumber || '',
          announcementText: data.settings.announcementText || '',
          freeShippingEnabled: Boolean(data.settings.freeShippingEnabled),
          freeShippingThreshold: data.settings.freeShippingThreshold ?? 499,
          flatShippingFee: data.settings.flatShippingFee ?? 49,
          codEnabled: Boolean(data.settings.codEnabled),
          razorpayEnabled: Boolean(data.settings.razorpayEnabled),
          gstNumber: data.settings.gstNumber || '',
          address: data.settings.address || '',
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      if (saved?.settings) {
        useSettingsStore.getState().setSettings(saved.settings);
        setForm({
          storeName: saved.settings.storeName || 'Praso',
          tagline: saved.settings.tagline || '',
          supportEmail: saved.settings.supportEmail || '',
          supportPhone: saved.settings.supportPhone || '',
          whatsappNumber: saved.settings.whatsappNumber || '',
          announcementText: saved.settings.announcementText || '',
          freeShippingEnabled: Boolean(saved.settings.freeShippingEnabled),
          freeShippingThreshold: saved.settings.freeShippingThreshold ?? 499,
          flatShippingFee: saved.settings.flatShippingFee ?? 49,
          codEnabled: Boolean(saved.settings.codEnabled),
          razorpayEnabled: Boolean(saved.settings.razorpayEnabled),
          gstNumber: saved.settings.gstNumber || '',
          address: saved.settings.address || '',
        });
      }
      setToast('Store settings saved to PostgreSQL!');
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
        <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
        <span className="text-sm font-medium">Loading store settings…</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Store Settings</h2>
        <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
          Configure store details, shipping thresholds, payment methods, and support contact info.
        </p>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Store Information */}
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-5 sm:p-6 space-y-4 shadow-2xs">
          <h3 className="text-base font-bold text-[#016986] border-b border-[#0180a1]/10 pb-2.5">
            Brand &amp; Support Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">Store Name</label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#016986] mb-1">
                Announcement Bar Message
              </label>
              <input
                type="text"
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">Support Email</label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">Support Phone</label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                placeholder="e.g. 07AAAAA0000A1Z5"
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#016986] mb-1">
                Registered Kitchen / Business Address
              </label>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street, City, State, PIN Code"
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>
          </div>
        </div>

        {/* Shipping & Payments */}
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-5 sm:p-6 space-y-4 shadow-2xs">
          <h3 className="text-base font-bold text-[#016986] border-b border-[#0180a1]/10 pb-2.5">
            Shipping &amp; Payment Configuration
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">
                Free Shipping Minimum Order (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.freeShippingThreshold}
                onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#016986] mb-1">
                Standard Shipping Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.flatShippingFee}
                onChange={(e) => setForm({ ...form, flatShippingFee: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2 text-xs font-semibold text-[#016986]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.freeShippingEnabled}
                onChange={(e) => setForm({ ...form, freeShippingEnabled: e.target.checked })}
              />
              <span>Enable Free Shipping</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.razorpayEnabled}
                onChange={(e) => setForm({ ...form, razorpayEnabled: e.target.checked })}
              />
              <span>Enable Razorpay Online Checkout</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.codEnabled}
                onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {toast && (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              <Check className="w-4 h-4" />
              <span>{toast}</span>
            </span>
          )}
          {error && (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving…' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
