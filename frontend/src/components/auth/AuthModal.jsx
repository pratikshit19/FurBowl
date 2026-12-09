'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X, User, Package, Heart, LogOut, ArrowLeft, Loader2, CheckCircle2,
  Pencil, Mail, Lock, Eye, EyeOff, PawPrint, ShieldCheck, Phone, Sparkles
} from 'lucide-react';
import useAuthModalStore from '@/store/authModalStore';
import useAuthStore from '@/store/authStore';
import {
  sendOtpService,
  verifyOtpService,
  loginWithPasswordService,
  registerWithPasswordService,
  googleAuthService
} from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';

export default function AuthModal() {
  const { isOpen, closeAuthModal } = useAuthModalStore();
  const { isAuthenticated, user, token, setUser, updateUser, logout } = useAuthStore();

  // Mode: 'sms' (default primary) or 'password'
  const [authMode, setAuthMode] = useState('sms');
  const [isRegister, setIsRegister] = useState(false);

  // Steps for SMS flow: 'phone' -> 'otp' -> 'name' (if new user)
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');

  // Fields for Password flow
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registerName, setRegisterName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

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

  const phoneInputRef = useRef(null);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated || !user) {
      setAuthMode('sms');
      setIsRegister(false);
      setStep('phone');
      setPhone('');
      setOtp(['', '', '', '', '', '']);
      setName('');
      setEmail('');
      setPassword('');
      setRegisterName('');
      setError('');
      setLoading(false);
      setIsEditingProfile(false);
      setProfileError('');
      setProfileSuccess(false);
    }
  }, [isOpen, isAuthenticated, user]);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const t = setInterval(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [resendCountdown]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && isOpen) closeAuthModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeAuthModal]);

  // Load Google SDK if client id exists
  useEffect(() => {
    if (typeof window === 'undefined' || document.getElementById('google-gsi-client')) return;
    const s = document.createElement('script');
    s.id = 'google-gsi-client';
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    document.body.appendChild(s);
  }, []);

  if (!isOpen) return null;

  // ── OTP box helpers ────────────────────────────────────────────────────────
  const handleOtpChange = (i, val) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[i] = digit;
    setOtp(next);
    setError('');
    if (digit && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (digits.length >= 4) {
      const next = ['', '', '', '', '', ''];
      digits.split('').forEach((d, idx) => { if (idx < 6) next[idx] = d; });
      setOtp(next);
      otpRefs.current[Math.min(digits.length, 5)]?.focus();
    }
    e.preventDefault();
  };

  // ── SMS OTP Handlers ───────────────────────────────────────────────────────
  const handleSendSmsOtp = async (e) => {
    e?.preventDefault();
    const clean = phone.replace(/\D/g, '').slice(-10);
    if (clean.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await sendOtpService(clean);
      if (!res.success) {
        setError(res.error || 'Failed to send OTP via SMS. Please try again.');
        return;
      }
      setStep('otp');
      setResendCountdown(30);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySmsOtp = async (e) => {
    e?.preventDefault();
    const code = otp.join('');
    if (code.length < 4) {
      setError('Please enter the full 6-digit code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtpService({ phone: phone.replace(/\D/g, '').slice(-10), otp: code });
      if (!res.success) {
        setError(res.error || 'Invalid OTP code. Please try again.');
        setOtp(['', '', '', '', '', '']);
        otpRefs.current[0]?.focus();
        return;
      }
      setUser(res.user, res.token);
      if (res.isNewUser || !res.user?.name) {
        setStep('name');
      } else {
        closeAuthModal();
      }
    } catch (err) {
      setError(err?.message || 'Verification failed.');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendSmsOtp = async () => {
    if (resendCountdown > 0 || resendLoading) return;
    setResendLoading(true);
    setError('');
    try {
      const res = await sendOtpService(phone.replace(/\D/g, '').slice(-10));
      if (res.success) {
        setResendCountdown(30);
        setOtp(['', '', '', '', '', '']);
        otpRefs.current[0]?.focus();
      } else {
        setError(res.error || 'Failed to resend code');
      }
    } catch (err) {
      setError(err?.message || 'Failed to resend SMS code');
    } finally {
      setResendLoading(false);
    }
  };

  const handleSaveName = async (e) => {
    e?.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify({ name: name.trim() }) });
      if (data?.user?.name) updateUser({ name: data.user.name });
      closeAuthModal();
    } catch (err) {
      setError(err.message || 'Could not save name');
    } finally {
      setLoading(false);
    }
  };

  // ── Email/Password Handlers ────────────────────────────────────────────────
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const res = await registerWithPasswordService({
          email,
          password,
          name: registerName || undefined,
        });
        if (!res.success) {
          setError(res.error || 'Registration failed');
          return;
        }
        setUser(res.user, res.token);
        if (res.isNewUser || !res.user?.name) setStep('name');
        else closeAuthModal();
      } else {
        const res = await loginWithPasswordService({ email, password });
        if (!res.success) {
          setError(res.error || 'Invalid email or password');
          return;
        }
        setUser(res.user, res.token);
        closeAuthModal();
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Google OAuth Handlers ──────────────────────────────────────────────────
  const handleGoogleSuccess = async (payload) => {
    setLoading(true);
    setError('');
    try {
      const data = await googleAuthService(payload);
      if (!data.success) {
        setError(data.error || 'Google sign-in failed');
        return;
      }
      setUser(data.user, data.token);
      if (data.isNewUser || !data.user?.name) {
        setStep('name');
      } else {
        closeAuthModal();
      }
    } catch (err) {
      setError(err?.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const triggerGoogleLogin = () => {
    setError('');
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError('Google Sign-In is not configured yet.');
      return;
    }
    if (window.google?.accounts?.oauth2) {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'email profile openid',
        callback: (r) => r.access_token ? handleGoogleSuccess({ accessToken: r.access_token }) : setError('Google login cancelled.'),
      });
      client.requestAccessToken();
    } else if (window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (r) => handleGoogleSuccess({ credential: r.credential }),
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.prompt();
    } else {
      setError('Google SDK loading... please try again in a moment.');
    }
  };

  // ── Profile Edit for Logged-in User ─────────────────────────────────────────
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
    const n = profileName.trim(), d = profileDogName.trim(), em = profileEmail.trim();
    const ph = profilePhone.replace(/\D/g, ''), pw = profilePassword.trim();
    if (!n) { setProfileError('Please enter your name'); return; }
    if (em && !em.includes('@')) { setProfileError('Invalid email address'); return; }
    if (ph && ph.length !== 10) { setProfileError('Enter a valid 10-digit phone number'); return; }
    if (pw && pw.length < 6) { setProfileError('Password must be at least 6 characters'); return; }
    setSavingProfile(true);
    try {
      const payload = { name: n, email: em || null, phone: ph || null, dogName: d || null };
      if (pw) payload.password = pw;
      const data = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) });
      if (data.token) useAuthStore.getState().setUser(data.user, data.token);
      else updateUser(data.user || { name: n, email: em || null, phone: ph || null, dogName: d || null });
      setProfilePassword('');
      setProfileSuccess(true);
      setTimeout(() => { setIsEditingProfile(false); setProfileSuccess(false); }, 1000);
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
      <div className="relative w-full sm:max-w-md bg-white sm:rounded-2xl rounded-t-3xl p-6 sm:p-8 shadow-2xl z-10 border border-plum-900/10 animate-fade-in max-h-[95dvh] overflow-y-auto">

        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-all cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ── ALREADY LOGGED IN ──────────────────────────────────────────────── */}
        {Boolean(isAuthenticated && user) ? (
          isEditingProfile ? (
            <div>
              <button
                onClick={() => { setIsEditingProfile(false); setProfileError(''); }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 mb-5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Edit Profile</h3>
              <p className="text-xs text-gray-500 mb-5">Update your account information</p>

              <form onSubmit={handleSaveProfile} className="space-y-3">
                {[
                  { label: 'Full Name *', value: profileName, onChange: setProfileName, type: 'text', icon: <User className="w-3.5 h-3.5" />, placeholder: 'Your name' },
                  { label: "Pup's Name", value: profileDogName, onChange: setProfileDogName, type: 'text', icon: <PawPrint className="w-3.5 h-3.5" />, placeholder: 'Bruno, Max...' },
                  { label: 'Email', value: profileEmail, onChange: setProfileEmail, type: 'email', icon: <Mail className="w-3.5 h-3.5" />, placeholder: 'you@gmail.com' },
                  { label: 'Mobile Number', value: profilePhone, onChange: (v) => setProfilePhone(v.replace(/\D/g, '')), type: 'tel', prefix: '+91', placeholder: '10-digit number', maxLength: 10 },
                ].map(({ label, value, onChange, type, icon, prefix, placeholder, maxLength }) => (
                  <div key={label}>
                    <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">{label}</label>
                    <div className="relative flex items-center border border-gray-200 rounded-xl focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600/20 transition-all overflow-hidden bg-white">
                      {(icon || prefix) && (
                        <span className="pl-3 pr-1 text-gray-400 text-xs font-semibold shrink-0">{prefix || icon}</span>
                      )}
                      <input
                        type={type}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        className="flex-1 px-3 py-2.5 text-sm text-gray-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                      />
                    </div>
                  </div>
                ))}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Password</label>
                    <span className="text-[10px] text-gray-400">Optional</span>
                  </div>
                  <div className="relative flex items-center border border-gray-200 rounded-xl focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600/20 transition-all bg-white">
                    <span className="pl-3 pr-1 text-gray-400"><Lock className="w-3.5 h-3.5" /></span>
                    <input
                      type={showProfilePassword ? 'text' : 'password'}
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      placeholder="Min 6 characters to update password"
                      className="flex-1 px-3 py-2.5 text-sm text-gray-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowProfilePassword(p => !p)}
                      className="px-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showProfilePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {profileSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-xl text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Saved!
                  </div>
                )}
                {profileError && (
                  <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">{profileError}</div>
                )}

                <div className="pt-1 space-y-2">
                  <button
                    type="submit"
                    disabled={savingProfile || profileSuccess}
                    className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingProfile ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : profileSuccess ? <><CheckCircle2 className="w-4 h-4" />Saved!</> : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsEditingProfile(false); setProfileError(''); }}
                    className="w-full py-2.5 text-xs font-semibold text-gray-500 hover:text-gray-800 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-gray-100">
                <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center text-lg font-bold shrink-0 border border-teal-200">
                  {user?.name ? user.name[0].toUpperCase() : <User className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-gray-900 truncate">
                    {user?.name ? `Hi, ${user.name.split(' ')[0]}!` : 'My Account'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.phone ? `+91 ${user.phone}` : (user?.email || 'Praso Member')}
                  </p>
                  {user?.dogName && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700 mt-0.5">
                      <PawPrint className="w-2.5 h-2.5" /> {user.dogName}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                {[
                  { label: 'Edit Profile', icon: <Pencil className="w-4 h-4" />, onClick: openEditProfile },
                  { label: 'My Orders & Tracking', icon: <Package className="w-4 h-4" />, href: '/track-order' },
                  { label: 'Wishlist', icon: <Heart className="w-4 h-4" />, href: '/wishlist' },
                ].map(({ label, icon, onClick, href }) =>
                  href ? (
                    <Link
                      key={label}
                      href={href}
                      onClick={closeAuthModal}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-gray-400">{icon}</span> {label}
                    </Link>
                  ) : (
                    <button
                      key={label}
                      type="button"
                      onClick={onClick}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer text-left"
                    >
                      <span className="text-gray-400">{icon}</span> {label}
                    </button>
                  )
                )}

                <div className="pt-2 mt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => { logout(); closeAuthModal(); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Log Out
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          /* ── NOT LOGGED IN FLOW ─────────────────────────────────────────── */
          <div>
            {/* Header Brand Badge */}
            <div className="flex items-center justify-between mb-5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-peach-50 text-peach-700 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-peach-600" />
                <span>Praso Member</span>
              </div>
            </div>

            {/* ── FLOW 1: SMS OTP (PRIMARY) ────────────────────────────────── */}
            {authMode === 'sms' && (
              <div>
                {step === 'phone' && (
                  <div>
                    <h2 className="text-2xl font-black text-plum-900 tracking-tight mb-1">
                      Sign in or Register
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mb-5 leading-relaxed">
                      Enter your mobile number to receive a one-time SMS verification code.
                    </p>

                    <form onSubmit={handleSendSmsOtp} className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1.5">
                          Mobile Number
                        </label>
                        <div
                          className={`flex items-center border rounded-xl overflow-hidden transition-all bg-white ${
                            error
                              ? 'border-red-400 ring-2 ring-red-100'
                              : 'border-plum-900/15 focus-within:border-teal-700 focus-within:ring-2 focus-within:ring-teal-700/15'
                          }`}
                        >
                          <span className="pl-3.5 pr-2 py-3 text-sm font-bold text-plum-900/70 border-r border-gray-200 select-none flex items-center gap-1">
                            <span>🇮🇳</span>
                            <span>+91</span>
                          </span>
                          <input
                            ref={phoneInputRef}
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value.replace(/\D/g, ''));
                              setError('');
                            }}
                            placeholder="Enter 10-digit mobile"
                            className="flex-1 px-3 py-3 text-sm font-semibold text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300 tracking-wider"
                            autoFocus
                            required
                          />
                        </div>
                        {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
                      </div>

                      <button
                        type="submit"
                        disabled={loading || phone.replace(/\D/g, '').length !== 10}
                        className="w-full bg-peach-500 hover:bg-peach-600 active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-peach-500/25"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Sending SMS Code…</span>
                          </>
                        ) : (
                          <>
                            <span>Send SMS Code</span>
                            <ArrowLeft className="w-4 h-4 rotate-180" />
                          </>
                        )}
                      </button>
                    </form>

                    {/* Divider */}
                    <div className="relative my-5 flex items-center">
                      <div className="flex-1 border-t border-gray-200" />
                      <span className="px-3 text-[11px] text-gray-400 font-semibold uppercase tracking-wider">or continue with</span>
                      <div className="flex-1 border-t border-gray-200" />
                    </div>

                    {/* Google OAuth Button */}
                    <button
                      type="button"
                      onClick={triggerGoogleLogin}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2.5 border border-gray-200 rounded-xl py-3 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 active:scale-98 transition-all cursor-pointer shadow-xs"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>Sign in with Google</span>
                    </button>

                    {/* Switch to Email / Password */}
                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('password');
                          setError('');
                        }}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Sign in with Email &amp; Password instead</span>
                      </button>
                    </div>
                  </div>
                )}

                {step === 'otp' && (
                  <div>
                    <button
                      onClick={() => {
                        setStep('phone');
                        setError('');
                        setOtp(['', '', '', '', '', '']);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-plum-900 mb-4 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Change number
                    </button>

                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-9 h-9 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-base font-bold text-plum-900">Enter SMS Code</p>
                        <p className="text-xs text-gray-500">Sent to +91 {phone}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                      Enter the 6-digit code received on your mobile.
                    </p>

                    {/* OTP Inputs */}
                    <div className="flex gap-2 sm:gap-2.5 mb-4 justify-center" onPaste={handleOtpPaste}>
                      {otp.map((digit, i) => (
                        <input
                          key={i}
                          ref={(el) => (otpRefs.current[i] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(i, e.target.value)}
                          onKeyDown={(e) => handleOtpKey(i, e)}
                          autoFocus={i === 0}
                          className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-lg font-black border rounded-xl focus:outline-none transition-all ${
                            digit
                              ? 'border-teal-600 bg-teal-50/50 text-teal-900'
                              : 'border-gray-200 bg-white text-gray-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                          }`}
                          aria-label={`Digit ${i + 1}`}
                        />
                      ))}
                    </div>

                    {error && <p className="text-xs text-red-500 font-medium text-center mb-3">{error}</p>}

                    <button
                      onClick={handleVerifySmsOtp}
                      disabled={loading || otp.join('').length < 4}
                      className="w-full bg-peach-500 hover:bg-peach-600 active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-peach-500/25"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verifying…</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify &amp; Continue</span>
                        </>
                      )}
                    </button>

                    <div className="text-center mt-4">
                      {resendCountdown > 0 ? (
                        <p className="text-xs text-gray-400">
                          Resend SMS in <span className="font-bold text-gray-700">{resendCountdown}s</span>
                        </p>
                      ) : (
                        <button
                          onClick={handleResendSmsOtp}
                          disabled={resendLoading}
                          className="text-xs font-bold text-teal-700 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {resendLoading ? 'Sending…' : "Didn't receive SMS? Resend OTP"}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── FLOW 2: EMAIL & PASSWORD OPTION ─────────────────────────── */}
            {authMode === 'password' && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('sms');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-plum-900 mb-4 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Mobile SMS OTP
                </button>

                <h2 className="text-2xl font-black text-plum-900 tracking-tight mb-1">
                  {isRegister ? 'Create Account' : 'Email Sign In'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-5">
                  {isRegister
                    ? 'Enter your email & password to sign up.'
                    : 'Sign in with your email and password.'}
                </p>

                <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                  {isRegister && (
                    <div>
                      <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={registerName}
                        onChange={(e) => setRegisterName(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-medium text-plum-900 focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700/20"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                      <span className="pl-3.5 text-gray-400"><Mail className="w-4 h-4" /></span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError(''); }}
                        placeholder="you@gmail.com"
                        className="flex-1 px-3 py-2.5 text-sm font-medium text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1">
                      Password
                    </label>
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                      <span className="pl-3.5 text-gray-400"><Lock className="w-4 h-4" /></span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setError(''); }}
                        placeholder="Minimum 6 characters"
                        className="flex-1 px-3 py-2.5 text-sm font-medium text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(p => !p)}
                        className="px-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

                  <button
                    type="submit"
                    disabled={loading || !email.includes('@') || password.length < 6}
                    className="w-full bg-peach-500 hover:bg-peach-600 active:scale-98 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-peach-500/25"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Please wait…</span>
                      </>
                    ) : (
                      <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                    )}
                  </button>
                </form>

                <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                  <span>{isRegister ? 'Already have an account?' : 'Need an account?'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(!isRegister);
                      setError('');
                    }}
                    className="font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    {isRegister ? 'Sign in here' : 'Register here'}
                  </button>
                </div>

                <div className="relative my-4 flex items-center">
                  <div className="flex-1 border-t border-gray-200" />
                  <span className="px-3 text-[11px] text-gray-400 font-medium">or</span>
                  <div className="flex-1 border-t border-gray-200" />
                </div>

                <button
                  type="button"
                  onClick={triggerGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2.5 border border-gray-200 rounded-xl py-2.5 text-xs sm:text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all cursor-pointer shadow-xs"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>
            )}

            {/* ── FLOW 3: NAME PROMPT FOR NEW USERS ───────────────────────── */}
            {step === 'name' && (
              <div>
                <div className="w-11 h-11 bg-teal-50 rounded-full flex items-center justify-center mb-3 text-teal-700">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-black text-plum-900 tracking-tight mb-1">
                  You&apos;re in! 🎉
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-5">
                  Welcome to Praso! What should we call you?
                </p>

                <form onSubmit={handleSaveName} className="space-y-4">
                  <div>
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                      <span className="pl-3.5 text-gray-400"><User className="w-4 h-4" /></span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => { setName(e.target.value); setError(''); }}
                        placeholder="Your name"
                        className="flex-1 px-3 py-3 text-sm font-semibold text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                        autoFocus
                        required
                      />
                    </div>
                    {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
                  </div>
                  <button
                    type="submit"
                    disabled={loading || !name.trim()}
                    className="w-full bg-plum-950 hover:bg-plum-900 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving…</> : 'Start Shopping 🐾'}
                  </button>
                </form>
              </div>
            )}

            <p className="text-[11px] text-gray-400 text-center mt-5">
              By continuing you agree to our{' '}
              <Link href="/terms-conditions" onClick={closeAuthModal} className="underline hover:text-gray-600">
                Terms of Service
              </Link>{' '}
              &amp;{' '}
              <Link href="/privacy-policy" onClick={closeAuthModal} className="underline hover:text-gray-600">
                Privacy Policy
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
