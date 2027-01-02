'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Layers,
  Upload,
  Database,
  AlertCircle,
  Check,
  Home,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const BUNDLE_QUICK_IMAGES = [
  { label: '7-Pack Bundle', url: '/images/products/bundles/bundle-x7.png' },
  { label: '10-Pack Bundle', url: '/images/products/bundles/bundle-x14.png' },
  { label: '14-Pack Bundle', url: '/images/products/bundles/bundle-x21.png' },
  { label: 'Chicken Trial Pack', url: '/images/products/bundles/chickenharvest-chickenricefeast-trial-pack.png' },
  { label: 'Chicken & Lamb Pack', url: '/images/products/bundles/chickenharvest-chickenfeast-lamblentil-trial-pack.png' },
  { label: 'Chicken & Egg Pack', url: '/images/products/bundles/chickenharvest-chickenfeast-eggricefeast.png' },
  { label: 'Meat & Veggie Pack', url: '/images/products/bundles/2chickenharvest-2lamblentil-3different.png' },
];

const EMPTY_FORM = {
  type: 'VALUE_BUNDLE',
  title: '',
  shortName: '',
  slug: '',
  subtitle: '',
  description: '',
  packCount: 6,
  sizeLabel: '6 × 100g',
  badge: '',
  isSuperSaver: false,
  isFeaturedOnHome: true,
  mrp: 900,
  sellingPrice: 600,
  imageUrl: '/images/products/bundles/bundle-x7.png',
  ingredientsSummary: '',
  breakdown: [],
  isActive: true,
  sortOrder: 0,
};

export default function AdminPacksPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const json = await apiFetch('/admin/packs');
      setPacks(json.packs || []);
    } catch (err) {
      setError(err.message || 'Failed to load packs and bundles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSyncDefaults = async () => {
    setSyncing(true);
    setError('');
    try {
      const data = await apiFetch('/admin/packs/sync-defaults', { method: 'POST' });
      showToast(data?.message || 'Packs synced!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const openCreateModal = (defaultType = 'VALUE_BUNDLE') => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      type: defaultType,
      packCount: defaultType === 'TRIAL_PACK' ? 7 : 6,
      sizeLabel: defaultType === 'TRIAL_PACK' ? '7 × 100g' : '6 × 100g',
      isFeaturedOnHome: defaultType === 'VALUE_BUNDLE',
    });
    setModalOpen(true);
  };

  const openEditModal = (pack) => {
    setEditingId(pack.id);
    setForm({
      type: pack.type || 'VALUE_BUNDLE',
      title: pack.title || '',
      shortName: pack.shortName || '',
      slug: pack.slug || '',
      subtitle: pack.subtitle || '',
      description: pack.description || '',
      packCount: Number(pack.packCount) || 6,
      sizeLabel: pack.sizeLabel || `${pack.packCount || 6} × 100g`,
      badge: pack.badge || '',
      isSuperSaver: Boolean(pack.isSuperSaver),
      isFeaturedOnHome: Boolean(pack.isFeaturedOnHome),
      mrp: Number(pack.mrp) || 0,
      sellingPrice: Number(pack.sellingPrice) || 0,
      imageUrl: pack.imageUrl || '/images/products/bundles/bundle-x7.png',
      ingredientsSummary: pack.ingredientsSummary || '',
      breakdown: Array.isArray(pack.breakdown) ? pack.breakdown : [],
      isActive: pack.isActive !== false,
      sortOrder: Number(pack.sortOrder) || 0,
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = async (file) => {
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const data = await apiFetch('/admin/upload', {
        method: 'POST',
        body: fd,
      });
      if (data?.url) {
        setForm((prev) => ({ ...prev, imageUrl: data.url }));
        showToast('Pack photo uploaded!');
      }
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const endpoint = editingId ? `/admin/packs/${editingId}` : '/admin/packs';
      const method = editingId ? 'PATCH' : 'POST';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      showToast(editingId ? 'Pack updated in PostgreSQL!' : 'New pack created!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save pack');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pack) => {
    if (!window.confirm(`Delete "${pack.title}"? This removes it from the storefront.`)) {
      return;
    }
    try {
      await apiFetch(`/admin/packs/${pack.id}`, { method: 'DELETE' });
      showToast('Pack deleted.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete pack');
    }
  };

  const addBreakdownRow = () => {
    setForm((prev) => ({
      ...prev,
      breakdown: [...(prev.breakdown || []), { name: '', count: 1 }],
    }));
  };

  const updateBreakdownRow = (idx, field, value) => {
    setForm((prev) => {
      const next = [...(prev.breakdown || [])];
      next[idx] = { ...next[idx], [field]: field === 'count' ? Number(value) || 1 : value };
      return { ...prev, breakdown: next };
    });
  };

  const removeBreakdownRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      breakdown: (prev.breakdown || []).filter((_, i) => i !== idx),
    }));
  };

  const filtered = packs.filter((p) => {
    const matchesType = typeFilter === 'ALL' || p.type === typeFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.slug?.toLowerCase().includes(q) ||
      p.subtitle?.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const trialCount = packs.filter((p) => p.type === 'TRIAL_PACK').length;
  const bundleCount = packs.filter((p) => p.type === 'VALUE_BUNDLE').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Packs &amp; Bundles</h2>
          <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
            Manage all Value Bundles and Trial Packs — pricing, photos, and contents sync live across Homepage, Shop, and Checkout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncDefaults}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#fef9c3] border border-[#0180a1]/25 text-xs font-semibold text-[#016986] cursor-pointer disabled:opacity-60"
          >
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#0180a1]" />}
            <span>Sync Official Packs</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal(typeFilter === 'TRIAL_PACK' ? 'TRIAL_PACK' : 'VALUE_BUNDLE')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Pack / Bundle</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="inline-flex rounded-xl bg-[#f3fafc] p-1 border border-[#0180a1]/15">
          {[
            { id: 'ALL', label: `All (${packs.length})` },
            { id: 'TRIAL_PACK', label: `Trial Packs (${trialCount})` },
            { id: 'VALUE_BUNDLE', label: `Value Bundles (${bundleCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                typeFilter === tab.id
                  ? 'bg-[#0180a1] text-white shadow-xs'
                  : 'text-[#016986] hover:bg-white/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-[#0180a1]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packs or trial packs…"
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] focus:border-[#0180a1] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading packs &amp; bundles…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center space-y-3">
          <Layers className="w-10 h-10 text-[#0180a1]/40 mx-auto" />
          <h3 className="text-base font-bold text-[#016986]">No packs found</h3>
          <p className="text-xs text-[#0f4c5c]/70 max-w-md mx-auto">
            Click &ldquo;Sync Official Packs&rdquo; above or &ldquo;Add Pack / Bundle&rdquo; to create one.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[11px] border-b border-[#0180a1]/12">
                <tr>
                  <th className="px-4 py-3">Pack / Bundle</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Price (MRP → Selling)</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/10">
                {filtered.map((pack) => (
                  <tr key={pack.id} className="hover:bg-white/75">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="relative w-12 h-12 rounded-xl bg-white border border-[#0180a1]/12 shrink-0 overflow-hidden p-1">
                          {pack.imageUrl ? (
                            <Image
                              src={pack.imageUrl}
                              alt={pack.title}
                              fill
                              unoptimized
                              sizes="48px"
                              className="object-contain p-0.5"
                            />
                          ) : (
                            <Layers className="w-5 h-5 text-[#0180a1]/40 m-auto" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-[#016986]">{pack.title}</p>
                          <p className="text-[11px] text-[#0f4c5c]/60">/{pack.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          pack.type === 'TRIAL_PACK'
                            ? 'bg-[#fef9c3] text-[#003a6c] border border-[#fde047]'
                            : 'bg-[#e0f5f9] text-[#016986]'
                        }`}
                      >
                        {pack.type === 'TRIAL_PACK' ? 'Trial Pack' : 'Value Bundle'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#016986]">
                      {pack.sizeLabel || `${pack.packCount} × 100g`}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-baseline gap-1.5">
                        <span className="line-through text-[#0f4c5c]/45 text-xs">₹{pack.mrp}</span>
                        <span className="font-bold text-[#016986]">₹{pack.sellingPrice}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            pack.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {pack.isActive ? 'Active' : 'Hidden'}
                        </span>
                        {pack.isFeaturedOnHome && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0180a1]">
                            <Home className="w-3 h-3" /> Homepage
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(pack)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#fef9c3] hover:bg-[#fef08a] border border-[#fde047] text-xs font-semibold text-[#016986] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(pack)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                          title="Delete Pack"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-[#0180a1]/15">
            <div className="sticky top-0 bg-white z-10 px-5 sm:px-6 py-4 border-b border-[#0180a1]/10 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#016986]">
                {editingId ? 'Edit Pack / Bundle' : 'Create Pack / Bundle'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#016986] hover:bg-[#f3fafc] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Pack Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    <option value="VALUE_BUNDLE">Value Bundle (Homepage &amp; Shop)</option>
                    <option value="TRIAL_PACK">Trial Pack (7-Day Discovery)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Pack of 6"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Subtitle / Tagline</label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="e.g. 6 × 100g • Starter Value Bundle"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#016986] mb-1">Packet Count</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.packCount}
                      onChange={(e) => setForm({ ...form, packCount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#016986] mb-1">Size Label</label>
                    <input
                      type="text"
                      value={form.sizeLabel}
                      onChange={(e) => setForm({ ...form, sizeLabel: e.target.value })}
                      placeholder="6 × 100g"
                      className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#016986] mb-1">MRP (₹) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.mrp}
                      onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0180a1] mb-1">Selling Price (₹) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={form.sellingPrice}
                      onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#0180a1]/45 text-sm font-semibold text-[#016986]"
                    />
                  </div>
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-5 bg-white p-3.5 rounded-2xl border border-[#fde047]/70 text-xs font-semibold text-[#016986]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span>Active on Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeaturedOnHome}
                    onChange={(e) => setForm({ ...form, isFeaturedOnHome: e.target.checked })}
                  />
                  <span>Show on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isSuperSaver}
                    onChange={(e) => setForm({ ...form, isSuperSaver: e.target.checked })}
                  />
                  <span>Super Saver Ribbon</span>
                </label>
              </div>

              {/* Direct Photo Upload */}
              <div>
                <label className="block text-xs font-semibold text-[#016986] mb-1.5">Pack Photo</label>
                <div className="flex flex-col sm:flex-row gap-3 items-start p-3.5 rounded-2xl border border-[#0180a1]/20 bg-[#f3fafc]/40">
                  <div className="relative w-20 h-20 rounded-xl bg-white border border-[#0180a1]/15 shrink-0 overflow-hidden flex items-center justify-center p-1">
                    {form.imageUrl ? (
                      <Image
                        src={form.imageUrl}
                        alt={form.title || 'Pack preview'}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <Layers className="w-6 h-6 text-[#0180a1]/35" />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors">
                      {uploadingPhoto ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingPhoto ? 'Uploading…' : 'Upload Pack Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPhoto}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handlePhotoUpload(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder="/api/v1/uploads/... or /images/products/bundles/..."
                      className="w-full px-3 py-1.5 rounded-xl border border-[#0180a1]/25 bg-white text-xs text-[#016986]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {BUNDLE_QUICK_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: img.url })}
                      className="text-[10px] px-2 py-1 rounded-full bg-[#f3fafc] hover:bg-[#e0f5f9] text-[#016986] border border-[#0180a1]/20 cursor-pointer"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description & Included Breakdown */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#016986]">Included Recipes Breakdown (Optional)</label>
                    <button
                      type="button"
                      onClick={addBreakdownRow}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#e0f5f9] text-[#016986] text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Recipe
                    </button>
                  </div>
                  {(form.breakdown || []).length > 0 && (
                    <div className="space-y-2">
                      {form.breakdown.map((row, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Recipe name (e.g. Chicken Harvest)"
                            value={row.name || ''}
                            onChange={(e) => updateBreakdownRow(idx, 'name', e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-xl border border-[#0180a1]/25 text-xs text-[#016986]"
                          />
                          <input
                            type="number"
                            min="1"
                            value={row.count || 1}
                            onChange={(e) => updateBreakdownRow(idx, 'count', e.target.value)}
                            className="w-20 px-3 py-1.5 rounded-xl border border-[#0180a1]/25 text-xs text-[#016986]"
                          />
                          <button
                            type="button"
                            onClick={() => removeBreakdownRow(idx)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#0180a1]/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#0180a1]/20 text-xs sm:text-sm font-semibold text-[#016986] hover:bg-[#f3fafc] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Create Pack'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
