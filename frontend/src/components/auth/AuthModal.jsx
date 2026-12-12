'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  X,
  User,
  Package,
  Heart,
  LogOut,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Pencil,
  Mail,
  Lock,
  Eye,
  EyeOff,
  PawPrint,
} from 'lucide-react';
import useAuthModalStore from '@/store/authModalStore';
import useAuthStore from '@/store/authStore';
import { apiFetch } from '@/lib/api';
import AuthFlow from './AuthFlow';

export default function AuthModal() {
  const { isOpen, closeAuthModal } = useAuthModalStore();
  const { isAuthenticated, user, logout } = useAuthStore();

  // Profile editing state for logged-in user
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileDogName, setProfileDogName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen || !isAuthenticated || !user) {
      setIsEditingProfile(false);
      setProfileError('');
      setProfileSuccess(false);
    }
  }, [isOpen, isAuthenticated, user]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && isOpen) closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeAuthModal]);

  if (!isOpen) return null;

  const openEditProfile = () => {
    setProfileName(user?.name || '');
    setProfileDogName(user?.dogName || '');
    setProfileEmail(user?.email || '');
    setProfilePhone(user?.phone?.replace(/^\+91/, '').trim() || '');
    setProfilePassword('');
    setShowProfilePassword(false);
    setProfileError('');
    setProfileSuccess(false);
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async (e) => {
    e?.preventDefault();
    setProfileError('');
    const n = profileName.trim();
    const d = profileDogName.trim();
    const em = profileEmail.trim();
    const ph = profilePhone.replace(/\D/g, '').slice(-10);
    const pw = profilePassword.trim();

    if (!n) {
      setProfileError('Please enter your name');
      return;
    }
    if (em && !em.includes('@')) {
      setProfileError('Invalid email address');
      return;
    }
    if (ph && ph.length !== 10) {
      setProfileError('Enter a valid 10-digit phone number');
      return;
    }
    if (pw && pw.length < 6) {
      setProfileError('Password must be at least 6 characters');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = { name: n, email: em || null, phone: ph || null, dogName: d || null };
      if (pw) payload.password = pw;
      const data = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (data.token) {
        useAuthStore.getState().setUser(data.user, data.token);
      } else {
        useAuthStore
          .getState()
          .updateUser(data.user || { name: n, email: em || null, phone: ph || null, dogName: d || null });
      }
      setProfilePassword('');
      setProfileSuccess(true);
      setTimeout(() => {
        setIsEditingProfile(false);
        setProfileSuccess(false);
      }, 900);
    } catch (err) {
      setProfileError(err.message || 'Could not update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={closeAuthModal} />

      {/* Sheet / Modal */}
      <div className="relative w-full sm:max-w-md bg-white sm:rounded-2xl rounded-t-3xl p-5 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl z-10 border border-[#003a6c]/10 animate-fade-in max-h-[95dvh] overflow-y-auto">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-[#003a6c]/45 hover:bg-[#f4fafc] hover:text-[#003a6c] transition-all cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {Boolean(isAuthenticated && user) ? (
          isEditingProfile ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setIsEditingProfile(false);
                  setProfileError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#003a6c]/60 hover:text-[#003a6c] mb-5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-lg font-bold text-[#003a6c] mb-1">Edit Profile</h3>
              <p className="text-xs text-[#003a6c]/65 mb-5">Update your account information</p>

              <form onSubmit={handleSaveProfile} className="space-y-3">
                {[
                  {
                    label: 'Full Name *',
                    value: profileName,
                    onChange: setProfileName,
                    type: 'text',
                    icon: <User className="w-3.5 h-3.5" />,
                    placeholder: 'Your name',
                  },
                  {
                    label: "Pup's Name",
                    value: profileDogName,
                    onChange: setProfileDogName,
                    type: 'text',
                    icon: <PawPrint className="w-3.5 h-3.5" />,
                    placeholder: 'Bruno, Max...',
                  },
                  {
                    label: 'Email',
                    value: profileEmail,
                    onChange: setProfileEmail,
                    type: 'email',
                    icon: <Mail className="w-3.5 h-3.5" />,
                    placeholder: 'you@example.com',
                  },
                  {
                    label: 'Mobile Number',
                    value: profilePhone,
                    onChange: (v) => setProfilePhone(v.replace(/\D/g, '').slice(-10)),
                    type: 'tel',
                    prefix: '+91',
                    placeholder: '10-digit number',
                    maxLength: 10,
                  },
                ].map(({ label, value, onChange, type, icon, prefix, placeholder, maxLength }) => (
                  <div key={label}>
                    <label className="block text-[11px] font-semibold text-[#003a6c]/65 uppercase tracking-wider mb-1">
                      {label}
                    </label>
                    <div className="relative flex items-center border border-[#003a6c]/15 rounded-xl focus-within:border-[#0180a1] focus-within:ring-1 focus-within:ring-[#0180a1]/20 transition-all overflow-hidden bg-white">
                      {(icon || prefix) && (
                        <span className="pl-3 pr-1 text-[#003a6c]/45 text-xs font-semibold shrink-0">
                          {prefix || icon}
                        </span>
                      )}
                      <input
                        type={type}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        className="flex-1 px-3 py-2.5 text-sm text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                      />
                    </div>
                  </div>
                ))}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-[#003a6c]/65 uppercase tracking-wider">
                      Password
                    </label>
                    <span className="text-[10px] text-[#003a6c]/45">Optional</span>
                  </div>
                  <div className="relative flex items-center border border-[#003a6c]/15 rounded-xl focus-within:border-[#0180a1] focus-within:ring-1 focus-within:ring-[#0180a1]/20 transition-all bg-white">
                    <span className="pl-3 pr-1 text-[#003a6c]/45">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type={showProfilePassword ? 'text' : 'password'}
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      placeholder="Min 6 characters to set or update password"
                      className="flex-1 px-3 py-2.5 text-sm text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowProfilePassword((p) => !p)}
                      className="px-3 text-[#003a6c]/45 hover:text-[#003a6c] cursor-pointer"
                    >
                      {showProfilePassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {profileSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-[#f4fafc] text-[#0180a1] border border-[#0180a1]/25 rounded-xl text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Saved!
                  </div>
                )}
                {profileError && (
                  <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">
                    {profileError}
                  </div>
                )}

                <div className="pt-1 space-y-2">
                  <button
                    type="submit"
                    disabled={savingProfile || profileSuccess}
                    className="w-full py-3 bg-[#0180a1] hover:bg-[#003a6c] text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : profileSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Saved!
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileError('');
                    }}
                    className="w-full py-2.5 text-xs font-semibold text-[#003a6c]/60 hover:text-[#003a6c] rounded-xl hover:bg-[#f4fafc] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-[#003a6c]/10">
                <div className="w-12 h-12 rounded-full bg-[#f4fafc] text-[#0180a1] flex items-center justify-center text-lg font-bold shrink-0 border border-[#0180a1]/25">
                  {user?.name ? user.name[0].toUpperCase() : <User className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-[#003a6c] truncate">
                    {user?.name ? `Hi, ${user.name.split(' ')[0]}!` : 'My Account'}
                  </p>
                  <p className="text-xs text-[#003a6c]/60 truncate">
                    {user?.phone ? `+91 ${user.phone}` : user?.email || 'Praso Member'}
                  </p>
                  {user?.email && user?.phone && (
                    <p className="text-[11px] text-[#003a6c]/50 truncate">{user.email}</p>
                  )}
                  {user?.dogName && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0180a1] mt-0.5">
                      <PawPrint className="w-2.5 h-2.5" /> {user.dogName}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                {[
                  { label: 'My Account Dashboard', icon: <User className="w-4 h-4" />, href: '/account' },
                  { label: 'Edit Profile', icon: <Pencil className="w-4 h-4" />, onClick: openEditProfile },
                  { label: 'My Orders & Tracking', icon: <Package className="w-4 h-4" />, href: '/track-order' },
                  { label: 'Wishlist', icon: <Heart className="w-4 h-4" />, href: '/wishlist' },
                ].map(({ label, icon, onClick, href }) =>
                  href ? (
                    <Link
                      key={label}
                      href={href}
                      onClick={closeAuthModal}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#003a6c] hover:bg-[#f4fafc] transition-colors"
                    >
                      <span className="text-[#0180a1]">{icon}</span> {label}
                    </Link>
                  ) : (
                    <button
                      key={label}
                      type="button"
                      onClick={onClick}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#003a6c] hover:bg-[#f4fafc] transition-colors cursor-pointer text-left"
                    >
                      <span className="text-[#0180a1]">{icon}</span> {label}
                    </button>
                  )
                )}

                <div className="pt-2 mt-2 border-t border-[#003a6c]/10">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      closeAuthModal();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Log Out
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          <AuthFlow
            eyebrow="Praso Member"
            headingSize="modal"
            showLegalFooter
            onLegalLinkClick={closeAuthModal}
            onSuccess={closeAuthModal}
          />
        )}
      </div>
    </div>
  );
}
