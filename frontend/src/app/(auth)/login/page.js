'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Phone, Mail, Lock, Eye, EyeOff, ArrowLeft, ShieldCheck, Loader2, User, CheckCircle2, Sparkles
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  sendOtpService,
  verifyOtpService,
  loginWithPasswordService,
  registerWithPasswordService,
  googleAuthService
} from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/account';

  const { isAuthenticated, setUser } = useAuthStore();

  const [authMode, setAuthMode] = useState('sms'); // 'sms' | 'password'
  const [isRegister, setIsRegister] = useState(false);

  // SMS Flow
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'name'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

  // Password Flow
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registerName, setRegisterName] = useState('');

  // Name step for new user
  const [name, setName] = useState('');
  const [tempAuth, setTempAuth] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const phoneInputRef = useRef(null);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [isAuthenticated, redirectUrl, router]);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const t = setInterval(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [resendCountdown]);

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

  // ── SMS Handlers ───────────────────────────────────────────────────────────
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
        setError(res.error || 'Failed to send SMS code. Please try again.');
        return;
      }
      setStep('otp');
      setResendCountdown(30);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      setError(err?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySmsOtp = async (e) => {
    e?.preventDefault();
    const code = otp.join('');
    if (code.length < 4) {
      setError('Enter the full 6-digit verification code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtpService({ phone: phone.replace(/\D/g, '').slice(-10), otp: code });
      if (!res.success) {
        setError(res.error || 'Invalid code.');
        setOtp(['', '', '', '', '', '']);
        otpRefs.current[0]?.focus();
        return;
      }
      if (res.isNewUser || !res.user?.name) {
        setTempAuth({ user: res.user, token: res.token });
        setStep('name');
      } else {
        setUser(res.user, res.token);
        router.push(redirectUrl);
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
        setError(res.error || 'Failed to resend SMS code');
      }
    } catch (err) {
      setError(err?.message || 'Failed to resend SMS code');
    } finally {
      setResendLoading(false);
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
        if (res.isNewUser || !res.user?.name) {
          setTempAuth({ user: res.user, token: res.token });
          setStep('name');
        } else {
          setUser(res.user, res.token);
          router.push(redirectUrl);
        }
      } else {
        const res = await loginWithPasswordService({ email, password });
        if (!res.success) {
          setError(res.error || 'Invalid email or password');
          return;
        }
        setUser(res.user, res.token);
        router.push(redirectUrl);
      }
    } catch (err) {
      setError(err?.message || 'Login failed.');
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
      if (data.isNewUser || !data.user?.name) {
        setTempAuth({ user: data.user, token: data.token });
        setStep('name');
      } else {
        setUser(data.user, data.token);
        router.push(redirectUrl);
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
      setError('Google Sign-In is not configured.');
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

  // ── Save Name (New User) ───────────────────────────────────────────────────
  const handleSaveName = async (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Please enter at least 2 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/auth/profile', {
        method: 'PUT',
        token: tempAuth?.token,
        body: JSON.stringify({ name: clean }),
      });
      setUser(data.user, tempAuth.token);
      router.push(redirectUrl);
    } catch (err) {
      setError(err.message || 'Failed to save name');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* ── FLOW 1: SMS OTP (PRIMARY) ────────────────────────────────── */}
      {authMode === 'sms' && (
        <div>
          {step === 'phone' && (
            <div>
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-peach-50 text-peach-700 text-xs font-bold uppercase tracking-wider mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-peach-600" />
                  <span>Welcome to Praso</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-plum-900 tracking-tight mb-1">
                  Sign in or Register
                </h1>
                <p className="text-sm text-gray-500">
                  Enter your mobile number to get a fast, one-time SMS verification code.
                </p>
              </div>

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
                      className="flex-1 px-3 py-3.5 text-sm font-semibold text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300 tracking-wider"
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
              <div className="relative my-6 flex items-center">
                <div className="flex-1 border-t border-gray-200" />
                <span className="px-3 text-[11px] text-gray-400 font-semibold uppercase tracking-wider">or continue with</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>

              {/* Google Button */}
              <button
                type="button"
                onClick={triggerGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 border border-gray-200 rounded-xl py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 active:scale-98 transition-all cursor-pointer shadow-xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Sign in with Google</span>
              </button>

              <div className="mt-5 text-center">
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
                className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-plum-900 mb-5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Change mobile number
              </button>

              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-bold text-plum-900">Enter SMS Code</p>
                  <p className="text-xs text-gray-500">Sent to +91 {phone}</p>
                </div>
              </div>
              <p className="text-sm text-gray-500 mb-6">
                Enter the 6-digit verification code received on your phone.
              </p>

              {/* OTP Inputs */}
              <div className="flex gap-2.5 mb-5 justify-center" onPaste={handleOtpPaste}>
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
                    className={`w-12 h-14 text-center text-xl font-black border rounded-xl focus:outline-none transition-all ${
                      digit
                        ? 'border-teal-600 bg-teal-50/50 text-teal-900'
                        : 'border-gray-200 bg-white text-gray-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                    }`}
                    aria-label={`Digit ${i + 1}`}
                  />
                ))}
              </div>

              {error && <p className="text-xs text-red-500 font-medium text-center mb-4">{error}</p>}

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

              <div className="text-center mt-5">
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
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-plum-900 mb-5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Mobile SMS OTP
          </button>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-black text-plum-900 tracking-tight mb-1">
              {isRegister ? 'Create an Account' : 'Email Sign In'}
            </h1>
            <p className="text-sm text-gray-500">
              {isRegister
                ? 'Enter your email & password to sign up.'
                : 'Sign in with your registered email and password.'}
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-plum-900 focus:outline-none focus:border-teal-700 focus:ring-1 focus:ring-teal-700/20"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                <span className="pl-4 text-gray-400"><Mail className="w-4 h-4" /></span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="you@gmail.com"
                  className="flex-1 px-3 py-3.5 text-sm font-medium text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-plum-900/70 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                <span className="pl-4 text-gray-400"><Lock className="w-4 h-4" /></span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  placeholder="Minimum 6 characters"
                  className="flex-1 px-3 py-3.5 text-sm font-medium text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="px-4 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={loading || !email.includes('@') || password.length < 6}
              className="w-full bg-peach-500 hover:bg-peach-600 active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-peach-500/25"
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

          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-gray-200" />
            <span className="px-3 text-[11px] text-gray-400 font-medium">or</span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          <button
            type="button"
            onClick={triggerGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 border border-gray-200 rounded-xl py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all cursor-pointer shadow-xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Sign in with Google</span>
          </button>
        </div>
      )}

      {/* ── FLOW 3: NAME STEP (NEW USERS) ───────────────────────────── */}
      {step === 'name' && (
        <div>
          <div className="w-12 h-12 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-plum-900 tracking-tight mb-1">
            You&apos;re in! 🎉
          </h1>
          <p className="text-sm text-gray-500 mb-6">
            Welcome to the pack! What should we call you?
          </p>

          <form onSubmit={handleSaveName} className="space-y-4">
            <div>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700/20 bg-white">
                <span className="pl-4 text-gray-400"><User className="w-4 h-4" /></span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(''); }}
                  placeholder="Your name"
                  className="flex-1 px-3 py-3.5 text-sm font-semibold text-plum-900 bg-transparent focus:outline-none placeholder:text-gray-300"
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

      <p className="text-xs text-gray-400 text-center mt-6">
        By continuing you agree to Praso&apos;s{' '}
        <Link href="/terms-conditions" className="underline hover:text-gray-600">
          Terms of Service
        </Link>{' '}
        &amp;{' '}
        <Link href="/privacy-policy" className="underline hover:text-gray-600">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-butter-50/40 flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-10 border border-plum-900/10 shadow-xl">
        <Suspense fallback={<div className="py-12 text-center text-sm text-gray-400">Loading…</div>}>
          <LoginContent />
        </Suspense>
      </div>
    </div>
  );
}
