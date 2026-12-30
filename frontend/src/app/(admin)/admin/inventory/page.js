'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Boxes, Check, Loader2, AlertCircle, Search, Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export default function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ totalSkus: 0, outOfStock: 0, lowStock: 0, totalUnits: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [edits, setEdits] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/admin/inventory');
      setItems(data.items || []);
      setSummary(data.summary || { totalSkus: 0, outOfStock: 0, lowStock: 0, totalUnits: 0 });
      const initialEdits = {};
      for (const v of data.items || []) {
        initialEdits[v.id] = {
          stockQuantity: v.stockQuantity,
          lowStockThreshold: v.lowStockThreshold,
          isActive: v.isActive,
        };
      }
      setEdits(initialEdits);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const updateRowField = (id, field, val) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: val },
    }));
  };

  const handleSaveRow = async (variantId) => {
    setSavingId(variantId);
    setError('');
    try {
      const payload = edits[variantId];
      await apiFetch(`/admin/inventory/${variantId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setToast('Stock updated!');
      setTimeout(() => setToast(''), 2500);
      await loadInventory();
    } catch (err) {
      setError(err.message || 'Failed to update stock');
    } finally {
      setSavingId(null);
    }
  };

  const filtered = items.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.sku?.toLowerCase().includes(q) ||
      item.name?.toLowerCase().includes(q) ||
      item.product?.name?.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filter === 'LOW') return item.stockQuantity > 0 && item.stockQuantity <= item.lowStockThreshold;
    if (filter === 'OUT') return item.stockQuantity <= 0;
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Inventory Management</h2>
        <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
          Track unit counts per SKU pack, adjust stock quickly, and configure low-stock alerts.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total SKUs', value: summary.totalSkus, tone: 'bg-white border-[#0180a1]/15' },
          { label: 'Units In Stock', value: summary.totalUnits, tone: 'bg-[#e0f5f9]/70 border-[#98d5e7]' },
          { label: 'Low Stock Alerts', value: summary.lowStock, tone: 'bg-[#fef9c3]/80 border-[#fde047]' },
          { label: 'Out of Stock', value: summary.outOfStock, tone: 'bg-red-50/70 border-red-200' },
        ].map((card) => (
          <div key={card.label} className={`rounded-2xl p-4 border ${card.tone}`}>
            <p className="text-xs font-medium text-[#0f4c5c]/75">{card.label}</p>
            <p className="text-2xl font-bold text-[#016986] mt-1">{card.value}</p>
          </div>
        ))}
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

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#0180a1]/12 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#0180a1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product or SKU…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5">
          {[
            { id: 'ALL', label: 'All SKUs' },
            { id: 'LOW', label: 'Low Stock' },
            { id: 'OUT', label: 'Out of Stock' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0180a1] text-white'
                  : 'bg-[#f3fafc] text-[#016986] hover:bg-[#e0f5f9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading inventory…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center">
          <Boxes className="w-10 h-10 text-[#0180a1]/40 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#016986]">No matching SKU variants.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[11px] border-b border-[#0180a1]/12">
                <tr>
                  <th className="px-4 py-3">Product / Variant</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Stock Quantity</th>
                  <th className="px-4 py-3">Alert Threshold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/10">
                {filtered.map((item) => {
                  const rowEdit = edits[item.id] || {
                    stockQuantity: item.stockQuantity,
                    lowStockThreshold: item.lowStockThreshold,
                    isActive: item.isActive,
                  };
                  const isDirty =
                    Number(rowEdit.stockQuantity) !== item.stockQuantity ||
                    Number(rowEdit.lowStockThreshold) !== item.lowStockThreshold ||
                    Boolean(rowEdit.isActive) !== item.isActive;

                  return (
                    <tr key={item.id} className="hover:bg-[#fffdf2]/75">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-[200px]">
                          <div className="relative w-10 h-10 rounded-lg bg-[#fffdf2] border border-[#0180a1]/12 overflow-hidden shrink-0">
                            {item.product?.images?.[0]?.url && (
                              <Image
                                src={item.product.images[0].url}
                                alt={item.product.name}
                                fill
                                sizes="40px"
                                className="object-contain p-0.5"
                              />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[#016986]">{item.product?.name}</p>
                            <p className="text-[11px] text-[#0f4c5c]/65">{item.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[#0f4c5c]/80">{item.sku}</td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateRowField(
                                item.id,
                                'stockQuantity',
                                Math.max(0, Number(rowEdit.stockQuantity) - 10)
                              )
                            }
                            className="px-2 py-1 rounded bg-[#f3fafc] hover:bg-[#e0f5f9] text-xs font-semibold text-[#016986] cursor-pointer"
                          >
                            -10
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={rowEdit.stockQuantity}
                            onChange={(e) => updateRowField(item.id, 'stockQuantity', e.target.value)}
                            className="w-18 px-2 py-1 rounded-lg border border-[#0180a1]/25 text-center text-xs font-semibold text-[#016986]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateRowField(item.id, 'stockQuantity', Number(rowEdit.stockQuantity) + 10)
                            }
                            className="px-2 py-1 rounded bg-[#f3fafc] hover:bg-[#e0f5f9] text-xs font-semibold text-[#016986] cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          value={rowEdit.lowStockThreshold}
                          onChange={(e) => updateRowField(item.id, 'lowStockThreshold', e.target.value)}
                          className="w-16 px-2 py-1 rounded-lg border border-[#0180a1]/20 text-center text-xs text-[#016986]"
                        />
                      </td>
                      <td className="px-4 py-3">
                        {Number(rowEdit.stockQuantity) <= 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700">
                            Out of Stock
                          </span>
                        ) : Number(rowEdit.stockQuantity) <= Number(rowEdit.lowStockThreshold) ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#fef9c3] text-[#016986]">
                            Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={!isDirty || savingId === item.id}
                          onClick={() => handleSaveRow(item.id)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            isDirty
                              ? 'bg-[#0180a1] hover:bg-[#15aec0] text-white cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {savingId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>Save</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
