'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ShoppingBag,
  Loader2,
  AlertCircle,
  Check,
  X,
  Truck,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const FULFILLMENT_STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'COD_PENDING', 'FAILED', 'REFUNDED'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [editForm, setEditForm] = useState({
    fulfillmentStatus: 'PENDING',
    paymentStatus: 'PENDING',
    trackingNumber: '',
    trackingUrl: '',
    notes: '',
  });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiFetch(`/admin/orders?${params.toString()}`);
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setEditForm({
      fulfillmentStatus: order.fulfillmentStatus || 'PENDING',
      paymentStatus: order.paymentStatus || 'PENDING',
      trackingNumber: order.trackingNumber || '',
      trackingUrl: order.trackingUrl || '',
      notes: order.notes || '',
    });
  };

  const handleSaveOrder = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/admin/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      setSelectedOrder(null);
      setToast(`Order ${selectedOrder.orderNumber} updated!`);
      setTimeout(() => setToast(''), 3000);
      await loadOrders();
    } catch (err) {
      setError(err.message || 'Failed to update order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Orders</h2>
        <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
          Review customer orders, mark fulfillment stages, update payment status, and attach courier tracking.
        </p>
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

      {/* Search & Status Tabs */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#0180a1]/12 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#0180a1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer name, phone, email, or tracking #…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...FULFILLMENT_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0180a1] text-white'
                  : 'bg-[#f3fafc] text-[#016986] hover:bg-[#e0f5f9]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading orders…</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center">
          <ShoppingBag className="w-10 h-10 text-[#0180a1]/40 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#016986]">No orders matching your filter.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[11px] border-b border-[#0180a1]/12">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/10">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fffdf2]/75">
                    <td className="px-4 py-3 font-semibold text-[#016986]">
                      {order.orderNumber}
                      <span className="block text-[10px] text-[#0f4c5c]/55">
                        {order.items?.length || 0} item(s) • {order.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#0f4c5c]/75 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-[#016986]">
                        {order.user?.name || order.shippingAddressSnapshot?.fullName || 'Guest'}
                      </p>
                      <p className="text-[11px] text-[#0f4c5c]/65">
                        {order.user?.phone || order.guestPhone || order.user?.email || order.guestEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#016986]">
                      ₹{Number(order.total || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          order.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#fef9c3] text-[#016986]'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e0f5f9] text-[#016986]">
                        {order.fulfillmentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderModal(order)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#fef9c3] hover:bg-[#fef08a] border border-[#fde047] text-xs font-semibold text-[#016986] cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5 text-[#0180a1]" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail & Dispatch Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-[#0180a1]/20 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#0180a1]/10 mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#016986]">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#0f4c5c]/65">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5 text-[#016986]" />
              </button>
            </div>

            {/* Line Items */}
            <div className="mb-4 rounded-2xl bg-[#fffdf2] border border-[#fde047]/70 p-4 space-y-2">
              <p className="text-xs font-bold text-[#016986] uppercase">Order Items</p>
              {(selectedOrder.items || []).map((item) => (
                <div key={item.id} className="flex justify-between text-xs text-[#016986]">
                  <span>
                    {item.quantity}x {item.productNameSnapshot} ({item.variantNameSnapshot})
                  </span>
                  <span className="font-semibold">₹{Number(item.total).toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#0180a1]/10 flex justify-between text-sm font-bold text-[#016986]">
                <span>Total Paid / Due</span>
                <span>₹{Number(selectedOrder.total).toLocaleString('en-IN')}</span>
              </div>
            </div>

            {selectedOrder.shippingAddressSnapshot && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#f3fafc] text-xs text-[#016986]">
                <p className="font-bold mb-1">Shipping Address</p>
                <p>
                  {selectedOrder.shippingAddressSnapshot.fullName} •{' '}
                  {selectedOrder.shippingAddressSnapshot.phone}
                </p>
                <p className="text-[#0f4c5c]/75">
                  {selectedOrder.shippingAddressSnapshot.addressLine1},{' '}
                  {selectedOrder.shippingAddressSnapshot.city},{' '}
                  {selectedOrder.shippingAddressSnapshot.state} -{' '}
                  {selectedOrder.shippingAddressSnapshot.pincode}
                </p>
              </div>
            )}

            <form onSubmit={handleSaveOrder} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">
                    Fulfillment Status
                  </label>
                  <select
                    value={editForm.fulfillmentStatus}
                    onChange={(e) => setEditForm({ ...editForm, fulfillmentStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    {FULFILLMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editForm.paymentStatus}
                    onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986] bg-white"
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">
                    Tracking Number
                  </label>
                  <input
                    type="text"
                    value={editForm.trackingNumber}
                    onChange={(e) => setEditForm({ ...editForm, trackingNumber: e.target.value })}
                    placeholder="BLU-12345678"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#016986] mb-1">
                    Tracking URL
                  </label>
                  <input
                    type="text"
                    value={editForm.trackingUrl}
                    onChange={(e) => setEditForm({ ...editForm, trackingUrl: e.target.value })}
                    placeholder="https://…"
                    className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#016986] mb-1">Internal Notes</label>
                <textarea
                  rows={2}
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#0180a1]/25 text-sm text-[#016986]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#0180a1]/10">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-xl border border-[#0180a1]/20 text-xs font-semibold text-[#016986] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
