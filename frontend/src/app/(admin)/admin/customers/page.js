'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Users, Loader2, AlertCircle, Check, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const data = await apiFetch(`/admin/customers${q}`);
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const toggleRole = async (c) => {
    const nextRole = c.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
    if (
      !window.confirm(
        `Change ${c.name || c.email || c.phone} role from ${c.role} to ${nextRole}?`
      )
    ) {
      return;
    }
    setError('');
    try {
      await apiFetch(`/admin/customers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setToast(`Updated role to ${nextRole}.`);
      setTimeout(() => setToast(''), 2500);
      await loadCustomers();
    } catch (err) {
      setError(err.message || 'Role update failed');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#016986]">Customers</h2>
        <p className="text-xs sm:text-sm text-[#0f4c5c]/70">
          View registered pet parents, their dog profiles, order counts, lifetime spend, and roles.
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

      <div className="bg-white rounded-2xl p-3.5 border border-[#0180a1]/12">
        <div className="relative">
          <Search className="w-4 h-4 text-[#0180a1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, phone, or dog name…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#0180a1]/20 text-sm text-[#016986] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#016986]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0180a1]" />
          <span className="text-sm font-medium">Loading customers…</span>
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 p-10 text-center">
          <Users className="w-10 h-10 text-[#0180a1]/40 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#016986]">No customers found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#0180a1]/12 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f3fafc] text-[#016986] uppercase text-[11px] border-b border-[#0180a1]/12">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Dog Name</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0180a1]/10">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fffdf2]/75">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#016986]">{c.name || 'Unnamed User'}</p>
                      <p className="text-[11px] text-[#0f4c5c]/65">
                        {c.email || 'No email'} {c.phone ? `• +91 ${c.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#016986] font-medium">
                      {c.dogName || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#016986]">
                      {c.orderCount}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#0180a1]">
                      ₹{Number(c.totalSpent || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#0f4c5c]/70 whitespace-nowrap">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          c.role === 'ADMIN'
                            ? 'bg-[#fef08a] text-[#016986]'
                            : 'bg-[#e0f5f9] text-[#016986]'
                        }`}
                      >
                        {c.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleRole(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#0180a1]/20 hover:bg-[#f3fafc] text-[11px] font-semibold text-[#016986] cursor-pointer"
                      >
                        <Shield className="w-3 h-3 text-[#0180a1]" />
                        <span>{c.role === 'ADMIN' ? 'Set Customer' : 'Make Admin'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
