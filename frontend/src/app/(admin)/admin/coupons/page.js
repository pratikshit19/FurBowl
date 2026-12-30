'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
  TicketPercent,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

function toInputDate(val) {
  if (!val) return '';
  return new Date(val).toISOString().slice(0, 10);
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    type: 'PERCENTAGE',
    value: 15,
    minOrderValue: '',
    maxDiscount: '',
    usageLimit: '',
    validFrom: toInputDate(new Date()),
    validUntil: toInputDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
    isActive: true,
  });

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/admin/coupons');
      setCoupons(data.coupons || []);
    } catch (err) {
      setError(err.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({
      code: '',
      type: 'PERCENTAGE',
      value: 15,
      minOrderValue: '',
      maxDiscount: '',
      usageLimit: '',
      validFrom: toInputDate(new Date()),
      validUntil: toInputDate(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      code: c.code || '',
      type: c.type || 'PERCENTAGE',
      value: c.value || 10,
      minOrderValue: c.minOrderValue ?? '',
      maxDiscount: c.maxDiscount ?? '',
      usageLimit: c.usageLimit ?? '',
      validFrom: toInputDate(c.validFrom),
      validUntil: toInputDate(c.validUntil),
      isActive: c.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch(editingId ? `/admin/coupons/${editingId}` : '/admin/coupons', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      showToast(editingId ? 'Coupon updated!' : 'Coupon created!');
      await loadCoupons();
    } catch (err) {
      setError(err.message || 'Failed to save coupon');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete coupon "${c.code}"?`)) return;
    setError('');
    try {
      const data = await apiFetch(`/admin/coupons/${c.id}`, { method: 'DELETE' });
      showToast(data?.message || 'Coupon removed.');
      await loadCoupons();
    } catch (err) {
      setError(err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Discounts &amp; Coupons</h2>
          <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
            Create promo codes, minimum spend rules, and expiration dates stored in PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Coupon</span>
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading coupons…</span>
        </div>
      ) : coupons.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center">
          <TicketPercent className="w-10 h-10 text-[#0180a1]/40 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#016986]">No coupons yet.</p>
          <p className="text-xs text-[#0f4c5c]/65 mt-1">Click &ldquo;New Coupon&rdquo; to launch your first offer.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-[#0180a1]/15 p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="px-3 py-1 rounded-lg bg-[#fef9c3] border border-[#fde047] font-mono text-sm font-bold text-[#016986]">
                    {c.code}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                      c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>

                <p className="text-lg font-bold text-[#0180a1]">
                  {c.type === 'PERCENTAGE' ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`}
                </p>

                <div className="mt-2 space-y-1 text-xs text-[#0f4c5c]/75">
                  <p>Min order: {c.minOrderValue ? `₹${c.minOrderValue}` : 'None'}</p>
                  <p>
                    Used: {c.usedCount} {c.usageLimit ? `/ ${c.usageLimit}` : 'times'}
                  </p>
                  <p>Valid until: {toInputDate(c.validUntil)}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#0180a1]/10 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f3fafc] hover:bg-[#e0f5f9] text-xs font-semibold text-[#016986] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0180a1]" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Delete coupon"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-[#0180a1]/20 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#0180a1]/10 mb-4">
              <h3 className="text-lg font-bold text-[#016986]">
                {editingId ? 'Edit Coupon' : 'Create Coupon'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5 text-[#016986]" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#016986] mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="PRASO15"
                  className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm font-mono uppercase text-[#016986]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Discount Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Value *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Min Order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderValue}
                    onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Usage Limit</label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimit}
                    onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Valid From</label>
                  <input
                    type="date"
                    required
                    value={form.validFrom}
                    onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-xs text-[#016986]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">Valid Until</label>
                  <input
                    type="date"
                    required
                    value={form.validUntil}
                    onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-xs text-[#016986]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#016986] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span>Coupon Active</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#0180a1]/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#0180a1]/20 text-xs font-semibold text-[#016986] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Coupon</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
