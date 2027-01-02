'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
  Database,
  AlertCircle,
  Package,
  Upload,
  ImagePlus,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const EMPTY_VARIANT = {
  name: 'Pack of 1 (100g)',
  sku: '',
  weightValue: 100,
  weightUnit: 'g',
  mrp: 150,
  sellingPrice: 120,
  stockQuantity: 100,
  lowStockThreshold: 10,
  isActive: true,
};

const QUICK_IMAGES = [
  { label: 'Chicken Harvest', url: '/images/products/product boxes/chickenharvest-front.png' },
  { label: 'Chicken Rice Feast', url: '/images/products/product boxes/chickenricefeast-front.png' },
  { label: 'Egg & Rice Feast', url: '/images/products/product boxes/eggricefeast-front.png' },
  { label: 'Paneer Rice Feast', url: '/images/products/product boxes/paneerricefeast-front.png' },
  { label: 'Lamb & Lentil', url: '/images/products/product boxes/lamblentil-front.png' },
  { label: 'Paneer Delight', url: '/images/products/product boxes/paneerdelight-front.png' },
  { label: 'Chicken Broth', url: '/images/products/product boxes/chickenbroth-front.png' },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deletedVariantIds, setDeletedVariantIds] = useState([]);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    categoryId: '',
    foodType: 'WET',
    isVeg: false,
    isFeatured: false,
    isActive: true,
    shortDescription: '',
    description: '',
    ingredients: '',
    suitableFor: 'Puppy & Adult Dogs – All Breeds',
    imageUrl: '/images/products/product boxes/chickenharvest-front.png',
    galleryImages: [],
    variants: [{ ...EMPTY_VARIANT }],
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodJson, catJson] = await Promise.all([
        apiFetch('/admin/products'),
        apiFetch('/admin/categories'),
      ]);
      setProducts(prodJson.products || []);
      setCategories(catJson.categories || []);
    } catch (err) {
      setError(err.message || 'Failed to load products');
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
      const data = await apiFetch('/admin/products/sync-defaults', { method: 'POST' });
      showToast(data?.message || 'Catalog synced!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setDeletedVariantIds([]);
    setForm({
      name: '',
      slug: '',
      categoryId: categories[0]?.id || '',
      foodType: 'WET',
      isVeg: false,
      isFeatured: false,
      isActive: true,
      shortDescription: '',
      description: '',
      ingredients: '',
      suitableFor: 'Puppy & Adult Dogs – All Breeds',
      imageUrl: '/images/products/product boxes/chickenharvest-front.png',
      galleryImages: [],
      variants: [{ ...EMPTY_VARIANT }],
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setDeletedVariantIds([]);
    const imgs = Array.isArray(product.images) ? product.images : [];
    const primaryUrl = imgs[0]?.url || '';
    const extraUrls = imgs.slice(1).map((img) => img.url).filter(Boolean);
    setForm({
      name: product.name || '',
      slug: product.slug || '',
      categoryId: product.categoryId || product.category?.id || categories[0]?.id || '',
      foodType: product.foodType || 'WET',
      isVeg: Boolean(product.isVeg),
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
      shortDescription: product.shortDescription || '',
      description: product.description || '',
      ingredients: product.ingredients || '',
      suitableFor: product.suitableFor || '',
      imageUrl: primaryUrl,
      galleryImages: extraUrls,
      variants:
        product.variants && product.variants.length > 0
          ? product.variants.map((v) => ({
              id: v.id,
              name: v.name,
              sku: v.sku,
              weightValue: Number(v.weightValue),
              weightUnit: v.weightUnit,
              mrp: Number(v.mrp),
              sellingPrice: Number(v.sellingPrice),
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isActive: v.isActive !== false,
            }))
          : [{ ...EMPTY_VARIANT }],
    });
    setModalOpen(true);
  };

  const handlePhotoUpload = async (file, asGallery = false) => {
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
        if (asGallery) {
          setForm((prev) => ({
            ...prev,
            galleryImages: [...(prev.galleryImages || []), data.url],
          }));
        } else {
          setForm((prev) => ({ ...prev, imageUrl: data.url }));
        }
        showToast('Photo uploaded!');
      }
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const updateVariantField = (idx, field, value) => {
    setForm((prev) => {
      const nextVariants = [...prev.variants];
      nextVariants[idx] = { ...nextVariants[idx], [field]: value };
      return { ...prev, variants: nextVariants };
    });
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { ...EMPTY_VARIANT, name: `Pack Option ${prev.variants.length + 1}` },
      ],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => {
      const target = prev.variants[idx];
      if (target?.id) {
        setDeletedVariantIds((d) => [...d, target.id]);
      }
      return {
        ...prev,
        variants: prev.variants.filter((_, i) => i !== idx),
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        deletedVariantIds,
      };
      const endpoint = editingId ? `/admin/products/${editingId}` : '/admin/products';
      const method = editingId ? 'PATCH' : 'POST';
      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      setModalOpen(false);
      showToast(editingId ? 'Product updated in PostgreSQL!' : 'New product created!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? Products with past orders will be archived.`)) {
      return;
    }
    try {
      const data = await apiFetch(`/admin/products/${product.id}`, { method: 'DELETE' });
      showToast(data?.message || 'Product removed.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.slug?.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Products &amp; Pricing</h2>
          <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
            Edit prices, pack sizes, descriptions, and images — updates reflect immediately on praso.in/shop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncDefaults}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#fef9c3] hover:bg-[#fef08a] border border-[#fde047] text-xs font-semibold text-[#016986] transition-colors cursor-pointer disabled:opacity-60"
          >
            {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#0180a1]" />}
            <span>Sync Praso Defaults</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#0180a1]/12 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#0180a1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or slug…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] focus:border-[#0180a1] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] bg-white focus:border-[#0180a1] focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Products List */}
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading products…</span>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-[#0180a1]/40 mx-auto" />
          <h3 className="text-base font-bold text-[#016986]">No products found in PostgreSQL</h3>
          <p className="text-xs text-[#0f4c5c]/70 max-w-md mx-auto">
            Click &ldquo;Sync Praso Defaults&rdquo; above to populate all 7 official Praso recipes, or click &ldquo;Add Product&rdquo; to create one manually.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[11px] border-b border-[#0180a1]/12">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Pack Prices (MRP → Selling)</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/10">
                {filteredProducts.map((product) => {
                  const totalStock = (product.variants || []).reduce(
                    (sum, v) => sum + (v.stockQuantity || 0),
                    0
                  );
                  return (
                    <tr key={product.id} className="hover:bg-white/75">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="relative w-12 h-12 rounded-xl bg-white border border-[#0180a1]/12 shrink-0 overflow-hidden p-1">
                            {product.images?.[0]?.url ? (
                              <Image
                                src={product.images[0].url}
                                alt={product.name}
                                fill
                                unoptimized
                                sizes="48px"
                                className="object-contain p-0.5"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-[#0180a1]/40 m-auto" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[#016986]">{product.name}</p>
                            <p className="text-[11px] text-[#0f4c5c]/60">/{product.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[#016986]">
                        {product.category?.name || '—'}
                        <span className="block text-[10px] text-[#0f4c5c]/55">
                          {product.foodType} • {product.isVeg ? 'Veg' : 'Non-Veg'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {(product.variants || []).map((v) => (
                            <span
                              key={v.id}
                              className="inline-flex items-center gap-1 text-[11px] bg-[#f3fafc] border border-[#0180a1]/15 px-2 py-0.5 rounded-lg"
                            >
                              <span className="text-[#0f4c5c]/75">{v.name}:</span>
                              <span className="line-through text-[#0f4c5c]/40">₹{v.mrp}</span>
                              <span className="font-semibold text-[#016986]">₹{v.sellingPrice}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#016986]">
                        {totalStock} units
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            product.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {product.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#fef9c3] hover:bg-[#fef08a] border border-[#fde047] text-xs font-semibold text-[#016986] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#0180a1]" />
                            <span>Edit Product</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-[#0180a1]/20 p-5 sm:p-7">
            <div className="flex items-center justify-between pb-4 border-b border-[#0180a1]/10 mb-5">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-[#016986]">
                  {editingId ? `Edit Product — ${form.name}` : 'Add New Product'}
                </h3>
                <p className="text-xs text-[#0f4c5c]/65">
                  Changes save straight to PostgreSQL via Express API.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#f3fafc] text-[#016986] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Category *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Food Type</label>
                  <select
                    value={form.foodType}
                    onChange={(e) => setForm({ ...form, foodType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    <option value="WET">Fresh Wet Meal</option>
                    <option value="BROTH">Bone / Chicken Broth</option>
                    <option value="DRY">Dry Food / Topper</option>
                    <option value="TREAT">Treats</option>
                  </select>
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
                  <span>Visible on Storefront (Active)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  <span>Featured Product</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isVeg}
                    onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                  />
                  <span>100% Vegetarian</span>
                </label>
              </div>

              {/* Descriptions & Image */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Short Description</label>
                  <input
                    type="text"
                    value={form.shortDescription}
                    onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1.5">Product Photos</label>
                  <div className="flex flex-col sm:flex-row gap-3 items-start p-3.5 rounded-2xl border border-[#0180a1]/20 bg-[#f3fafc]/40">
                    {/* Live Preview */}
                    <div className="relative w-20 h-20 rounded-xl bg-white border border-[#0180a1]/15 shrink-0 overflow-hidden flex items-center justify-center p-1">
                      {form.imageUrl ? (
                        <Image
                          src={form.imageUrl}
                          alt={form.name || 'Product preview'}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-contain p-1"
                        />
                      ) : (
                        <Package className="w-6 h-6 text-[#0180a1]/35" />
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors">
                          {uploadingPhoto ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{uploadingPhoto ? 'Uploading…' : 'Upload Main Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingPhoto}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handlePhotoUpload(file, false);
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#fef9c3] border border-[#0180a1]/25 text-[#016986] text-xs font-semibold cursor-pointer transition-colors">
                          <ImagePlus className="w-3.5 h-3.5 text-[#0180a1]" />
                          <span>Add Gallery Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingPhoto}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handlePhotoUpload(file, true);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={form.imageUrl}
                        onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                        placeholder="/api/v1/uploads/... or /images/products/..."
                        className="w-full px-3 py-1.5 rounded-xl border border-[#0180a1]/25 bg-white text-xs text-[#016986]"
                      />

                      {Array.isArray(form.galleryImages) && form.galleryImages.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {form.galleryImages.map((gUrl, gIdx) => (
                            <div
                              key={`${gUrl}-${gIdx}`}
                              className="relative w-12 h-12 rounded-lg bg-white border border-[#0180a1]/20 overflow-hidden group"
                            >
                              <Image
                                src={gUrl}
                                alt={`Gallery ${gIdx + 1}`}
                                fill
                                unoptimized
                                sizes="48px"
                                className="object-contain p-0.5"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    galleryImages: prev.galleryImages.filter((_, i) => i !== gIdx),
                                  }))
                                }
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] cursor-pointer"
                                title="Remove photo"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {QUICK_IMAGES.map((img) => (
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
              </div>

              {/* Variants & Pricing Table */}
              <div className="pt-2 border-t border-[#0180a1]/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-[#016986]">Pack Options &amp; Pricing</h4>
                    <p className="text-[11px] text-[#0f4c5c]/65">
                      Update MRP, Selling Price (e.g. ₹999 → ₹899), SKU, or Stock Quantity.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#e0f5f9] hover:bg-[#cfeaf3] text-[#016986] text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Pack</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {form.variants.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="p-3.5 rounded-2xl bg-white border border-[#0180a1]/15 grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
                    >
                      <div className="col-span-2">
                        <label className="block text-[10px] font-semibold text-[#016986] mb-1">Pack Name</label>
                        <input
                          type="text"
                          required
                          value={v.name}
                          onChange={(e) => updateVariantField(idx, 'name', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#0180a1]/25 text-xs text-[#016986]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-[#016986] mb-1">MRP (₹)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={v.mrp}
                          onChange={(e) => updateVariantField(idx, 'mrp', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#0180a1]/25 text-xs text-[#016986]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-[#0180a1] mb-1">Selling Price (₹)</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={v.sellingPrice}
                          onChange={(e) => updateVariantField(idx, 'sellingPrice', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border-2 border-[#0180a1]/45 text-xs font-semibold text-[#016986] bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-[#016986] mb-1">Stock</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={v.stockQuantity}
                          onChange={(e) => updateVariantField(idx, 'stockQuantity', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#0180a1]/25 text-xs text-[#016986]"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-semibold text-[#016986] mb-1">SKU</label>
                          <input
                            type="text"
                            value={v.sku}
                            onChange={(e) => updateVariantField(idx, 'sku', e.target.value)}
                            placeholder="Auto"
                            className="w-full px-2 py-1.5 rounded-lg border border-[#0180a1]/25 text-[11px] text-[#016986]"
                          />
                        </div>
                        {form.variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeVariantRow(idx)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer mt-4"
                            title="Remove pack"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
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
                  <span>{editingId ? 'Save Changes' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
