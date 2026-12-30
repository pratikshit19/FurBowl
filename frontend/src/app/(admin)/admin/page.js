'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  ArrowRight,
  Package,
  TicketPercent,
  Settings,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

function formatINR(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const json = await apiFetch('/admin/overview');
      setData(json);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#016986] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
        <span className="text-sm font-medium">Loading store metrics…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center">
        <p className="text-sm text-red-700 font-medium mb-3">{error}</p>
        <button
          type="button"
          onClick={loadOverview}
          className="px-4 py-2 rounded-xl bg-[#0180a1] text-white text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const series = data?.dailySeries || [];
  const maxRevenue = Math.max(1, ...series.map((d) => d.revenue));
  const recentOrders = data?.recentOrders || [];
  const topProducts = data?.topProducts || [];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Store Performance</h2>
          <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
            Live snapshot of sales, orders, inventory health, and customers from PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#0180a1]/20 text-xs font-semibold text-[#016986] hover:bg-[#f3fafc] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#0180a1]" />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#0f4c5c]/70">Total Revenue</span>
            <div className="w-9 h-9 rounded-xl bg-[#fef9c3] border border-[#fde047] flex items-center justify-center text-[#0180a1]">
              <IndianRupee className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#016986]">{formatINR(stats.totalRevenue)}</div>
          <p className="text-xs text-[#0f4c5c]/65 mt-1">
            Paid online: {formatINR(stats.paidRevenue)} • Avg order {formatINR(stats.averageOrderValue)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#0f4c5c]/70">Orders</span>
            <div className="w-9 h-9 rounded-xl bg-[#e0f5f9] border border-[#98d5e7] flex items-center justify-center text-[#0180a1]">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#016986]">{stats.totalOrders || 0}</div>
          <p className="text-xs text-[#0f4c5c]/65 mt-1">
            <span className="font-semibold text-[#0180a1]">{stats.pendingOrders || 0}</span> pending / processing
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#0f4c5c]/70">Customers</span>
            <div className="w-9 h-9 rounded-xl bg-[#fef9c3] border border-[#fde047] flex items-center justify-center text-[#0180a1]">
              <Users className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#016986]">{stats.customerCount || 0}</div>
          <p className="text-xs text-[#0f4c5c]/65 mt-1">
            {stats.activeProductCount || 0} active products • {stats.activeCoupons || 0} active coupons
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#0f4c5c]/70">Inventory Alerts</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
              (stats.lowStockCount || 0) > 0 ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-[#e0f5f9] border-[#98d5e7] text-[#0180a1]'
            }`}>
              <AlertTriangle className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#016986]">{stats.lowStockCount || 0}</div>
          <p className="text-xs text-[#0f4c5c]/65 mt-1">
            {stats.outOfStockCount || 0} out-of-stock pack variants
          </p>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { href: '/admin/products', title: 'Edit Products & Prices', desc: 'Update prices, variants & photos', icon: Package },
          { href: '/admin/orders', title: 'Manage Orders', desc: 'Track status & dispatch updates', icon: ShoppingBag },
          { href: '/admin/coupons', title: 'Discounts & Offers', desc: 'Create promo codes cleanly', icon: TicketPercent },
          { href: '/admin/settings', title: 'Store Settings', desc: 'Shipping, contact & payment setup', icon: Settings },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="bg-white hover:bg-[#fefce8] rounded-2xl p-4 border border-[#0180a1]/12 hover:border-[#0180a1]/40 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#016986]">
                  <Icon className="w-4 h-4 text-[#0180a1] shrink-0" />
                  <span className="truncate">{card.title}</span>
                </div>
                <p className="text-[11px] text-[#0f4c5c]/65 mt-0.5 truncate">{card.desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#0180a1] shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          );
        })}
      </div>

      {/* Chart + Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 14-Day Revenue Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#016986]">Last 14 Days Revenue</h3>
              <p className="text-xs text-[#0f4c5c]/65">Daily order totals excluding cancelled/returned orders</p>
            </div>
          </div>

          <div className="h-48 flex items-end gap-1.5 sm:gap-2 pt-4">
            {series.map((day) => {
              const heightPct = day.revenue > 0 ? Math.max(8, Math.round((day.revenue / maxRevenue) * 100)) : 4;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 group min-w-0">
                  <div className="relative w-full h-36 flex items-end justify-center">
                    <div
                      title={`${day.label}: ${formatINR(day.revenue)} (${day.orders} orders)`}
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[28px] rounded-t-md transition-all ${
                        day.revenue > 0 ? 'bg-[#0180a1] group-hover:bg-[#15aec0]' : 'bg-[#0180a1]/12'
                      }`}
                    />
                  </div>
                  <span className="text-[9px] sm:text-[10px] text-[#0f4c5c]/65 truncate w-full text-center">
                    {day.label.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Status Breakdown & Top Products */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
            <h3 className="text-base font-bold text-[#016986] mb-3">Orders by Status</h3>
            <div className="space-y-2">
              {Object.entries(data?.statusBreakdown || {}).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between text-xs py-1 border-b border-[#0180a1]/8 last:border-0">
                  <span className="font-medium text-[#016986]">{status}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#f3fafc] text-[#0180a1] font-semibold">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#0180a1]/12 shadow-2xs">
            <h3 className="text-base font-bold text-[#016986] mb-3">Top Recipes</h3>
            {topProducts.length === 0 ? (
              <p className="text-xs text-[#0f4c5c]/60">No completed order items yet.</p>
            ) : (
              <div className="space-y-2.5">
                {topProducts.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#016986] truncate">{item.name}</span>
                    <span className="shrink-0 text-[#0180a1] font-semibold">
                      {item.units}x • {formatINR(item.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-[#0180a1]/12 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#0180a1]/10 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#016986]">Recent Orders</h3>
          <Link href="/admin/orders" className="text-xs font-semibold text-[#0180a1] hover:underline">
            View all →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#0f4c5c]/65">
            No orders placed yet. Orders placed at checkout will appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/8">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fffdf2]">
                    <td className="px-4 py-3 font-semibold text-[#016986]">{order.orderNumber}</td>
                    <td className="px-4 py-3 text-[#0f4c5c]">
                      {order.user?.name || order.user?.email || order.guestEmail || order.guestPhone || 'Guest'}
                    </td>
                    <td className="px-4 py-3 text-[#0f4c5c]/75">
                      {order.items?.length || 0} item(s)
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#016986]">{formatINR(order.total)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        order.paymentStatus === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#fef9c3] text-[#016986]'
                      }`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e0f5f9] text-[#016986]">
                        {order.fulfillmentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
