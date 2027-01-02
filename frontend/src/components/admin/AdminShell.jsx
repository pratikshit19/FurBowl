'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Layers,
  FolderTree,
  ShoppingBag,
  Users,
  Boxes,
  TicketPercent,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Lock,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { apiFetch } from '@/lib/api';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/packs', label: 'Packs & Bundles', icon: Layers },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

function AdminLoginCard({ currentUser, onAuthenticated, onLogout }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (data?.user?.role !== 'ADMIN') {
        setError('This account does not have Administrator access.');
        return;
      }
      onAuthenticated(data.user, data.token);
    } catch (err) {
      setError(err?.message || 'Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#0180a1]/15 shadow-xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <Link href="/" className="mb-3">
            <Image
              src="/images/praso_logo.png"
              alt="Praso"
              width={140}
              height={64}
              unoptimized
              className="h-11 w-auto object-contain"
            />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#0180a1] bg-[#fef9c3] border border-[#fde047] px-3 py-1 rounded-full mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Praso Admin Portal</span>
          </span>
          <h1 className="text-2xl font-bold text-[#016986] tracking-tight">
            Admin Sign In
          </h1>
          <p className="text-xs text-[#0f4c5c]/70 mt-1">
            Sign in with your Praso administrator credentials to manage products, orders, and settings.
          </p>
        </div>

        {currentUser && currentUser.role !== 'ADMIN' && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#fef9c3]/80 border border-[#fde047] text-xs text-[#016986] flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Signed in as {currentUser.email || currentUser.phone}</p>
              <p className="text-[#0f4c5c]/75 mt-0.5">This is a customer account. Sign out or enter admin credentials below.</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="shrink-0 text-[11px] font-semibold underline text-[#0180a1] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#016986] mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@praso.in"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0180a1]/25 bg-white text-sm text-[#016986] focus:border-[#0180a1] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#016986] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#0180a1]/25 bg-white text-sm text-[#016986] focus:border-[#0180a1] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#0180a1] hover:bg-[#15aec0] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in…</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Sign In to Admin</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#0180a1]/10 text-center">
          <Link href="/" className="text-xs font-semibold text-[#0180a1] hover:underline">
            ← Back to Praso Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const { user, setUser, logout } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    useAuthStore.persist.rehydrate();
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    async function verifySession() {
      const currentToken = useAuthStore.getState().token;
      if (!currentToken) {
        if (!cancelled) setVerifying(false);
        return;
      }
      try {
        const data = await apiFetch('/auth/me');
        if (data?.user && !cancelled) {
          useAuthStore.getState().updateUser(data.user);
        }
      } catch {
        // leave current store state
      } finally {
        if (!cancelled) setVerifying(false);
      }
    }

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  if (!hydrated || verifying) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-[#016986]">
          <Loader2 className="w-7 h-7 animate-spin text-[#0180a1]" />
          <p className="text-xs font-medium">Loading Praso Admin…</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <AdminLoginCard
        currentUser={user}
        onAuthenticated={(u, t) => setUser(u, t)}
        onLogout={logout}
      />
    );
  }

  const activeNav = ADMIN_NAV.find((item) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-[#0180a1]/10 flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <Image
            src="/images/praso_logo.png"
            alt="Praso"
            width={110}
            height={50}
            unoptimized
            className="h-8 w-auto object-contain"
          />
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#fef08a] text-[#016986]">
            Admin
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#016986] hover:bg-[#f3fafc] cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin navigation">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                isActive
                  ? 'bg-[#0180a1] text-white font-semibold shadow-xs'
                  : 'text-[#016986]/80 hover:bg-[#fef9c3]/70 hover:text-[#016986] font-medium'
              }`}
            >
              <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[#fef08a]' : 'text-[#0180a1]'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Quick Links */}
      <div className="p-3 border-t border-[#0180a1]/10 space-y-2">
        <Link
          href="/shop"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#f3fafc] hover:bg-[#e0f5f9] text-xs font-semibold text-[#016986] transition-colors"
        >
          <span>View Live Store</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#0180a1]" />
        </Link>

        <div className="px-3.5 py-2 rounded-xl bg-white border border-[#fde047]/70 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#016986] truncate">{user.name || 'Praso Admin'}</p>
            <p className="text-[11px] text-[#0f4c5c]/65 truncate">{user.email || user.phone}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#0180a1]/12 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full z-10 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-[#0180a1]/10 px-4 sm:px-6 lg:px-8 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#016986] hover:bg-[#f3fafc] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-[#016986] truncate">
              {activeNav?.label || 'Admin'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/products"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fef9c3] border border-[#fde047] text-xs font-semibold text-[#016986] hover:bg-[#fef08a] transition-colors"
            >
              <Package className="w-3.5 h-3.5 text-[#0180a1]" />
              <span>Manage Products</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0180a1] hover:underline px-2 py-1"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
