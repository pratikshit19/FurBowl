'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  User,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  sendOtpService,
  verifyOtpService,
  sendEmailOtpService,
  verifyEmailOtpService,
  loginWithPasswordService,
  registerWithPasswordService,
  forgotPasswordService,
  resetPasswordService,
  requestGoogleCredential,
  googleAuthService,
  loadGoogleGsiScript,
} from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';

function normalizeIndianPhoneInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

/**
 * Shared Authentication Flow supporting:
 * 1. Mobile SMS OTP
 * 2. Google / Gmail OAuth
 * 3. Email (Passwordless Email OTP + Email & Password Sign In / Register + Forgot Password)
 */
export default function AuthFlow({
  eyebrow = 'Praso Member',
  headingSize = 'modal', // 'modal' | 'page'
  showLegalFooter = true,
  onLegalLinkClick,
  onSuccess,
}) {
  const { setUser } = useAuthStore();

  // Top-level auth channel: 'sms' | 'email'
  const [channel, setChannel] = useState('sms');

  // SMS state: 'phone' | 'otp'
  const [smsStep, setSmsStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [smsOtp, setSmsOtp] = useState(['', '', '', '', '', '']);
  const [smsCountdown, setSmsCountdown] = useState(0);

  // Email sub-mode: 'otp' | 'password' | 'forgot'
  const [emailMode, setEmailMode] = useState('otp');
  const [emailOtpStep, setEmailOtpStep] = useState('input'); // 'input' | 'verify'
  const [email, setEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState(['', '', '', '', '', '']);
  const [emailCountdown, setEmailCountdown] = useState(0);

  // Email & Password state
  const [isRegister, setIsRegister] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registerName, setRegisterName] = useState('');

  // Forgot Password state: 'request' | 'reset'
  const [forgotStep, setForgotStep] = useState('request');
  const [resetOtp, setResetOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // New user name completion step (replaces main form cleanly before setUser triggers redirect/account view)
  const [pendingAuth, setPendingAuth] = useState(null);
  const [displayName, setDisplayName] = useState('');

  // Shared request status (scoped per action so Google OAuth never shows "Sending Email Code...")
  const [loadingAction, setLoadingAction] = useState(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const isBusy = loadingAction !== null;

  const smsOtpRefs = useRef([]);
  const emailOtpRefs = useRef([]);
  const resetOtpRefs = useRef([]);

  useEffect(() => {
    loadGoogleGsiScript();
  }, []);

  useEffect(() => {
    if (smsCountdown <= 0) return;
    const t = setInterval(() => setSmsCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [smsCountdown]);

  useEffect(() => {
    if (emailCountdown <= 0) return;
    const t = setInterval(() => setEmailCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [emailCountdown]);

  const completeAuthResult = (res) => {
    if (res.isNewUser || !res.user?.name) {
      setPendingAuth({ user: res.user, token: res.token });
      setDisplayName(res.user?.name || '');
      setError('');
      setInfoMsg('');
      return;
    }
    setUser(res.user, res.token);
    onSuccess?.(res.user);
  };

  // Generic 6-digit OTP box handlers
  const handleOtpChange = (values, setValues, refs, i, val) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...values];
    next[i] = digit;
    setValues(next);
    setError('');
    if (digit && i < 5) refs.current[i + 1]?.focus();
  };

  const handleOtpKey = (values, refs, i, e) => {
    if (e.key === 'Backspace' && !values[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  };

  const handleOtpPaste = (setValues, refs, e) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (digits.length >= 4) {
      const next = ['', '', '', '', '', ''];
      digits.split('').forEach((d, idx) => {
        if (idx < 6) next[idx] = d;
      });
      setValues(next);
      refs.current[Math.min(digits.length, 5)]?.focus();
    }
    e.preventDefault();
  };

  // ── 1. MOBILE SMS OTP ────────────────────────────────────────────────────────
  const handleSendSmsOtp = async (e) => {
    e?.preventDefault();
    if (isBusy) return;
    const clean = normalizeIndianPhoneInput(phone);
    if (clean.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoadingAction('sms');
    setError('');
    setInfoMsg('');
    try {
      const res = await sendOtpService(clean);
      if (!res.success) {
        setError(res.error || 'Failed to send SMS code. Please try again.');
        return;
      }
      setPhone(clean);
      setSmsStep('otp');
      setSmsCountdown(30);
      if (res.devMode) {
        setInfoMsg('Dev mode active: check backend logs or use 123456.');
      }
      setTimeout(() => smsOtpRefs.current[0]?.focus(), 100);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleVerifySmsOtp = async (e) => {
    e?.preventDefault();
    if (isBusy) return;
    const code = smsOtp.join('');
    if (code.length < 4) {
      setError('Please enter the 6-digit verification code');
      return;
    }
    setLoadingAction('sms-verify');
    setError('');
    try {
      const res = await verifyOtpService({ phone, otp: code });
      if (!res.success) {
        setError(res.error || 'Invalid OTP code. Please try again.');
        setSmsOtp(['', '', '', '', '', '']);
        smsOtpRefs.current[0]?.focus();
        return;
      }
      completeAuthResult(res);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResendSmsOtp = async () => {
    if (smsCountdown > 0 || resendLoading) return;
    setResendLoading(true);
    setError('');
    try {
      const res = await sendOtpService(phone);
      if (res.success) {
        setSmsCountdown(30);
        setSmsOtp(['', '', '', '', '', '']);
        smsOtpRefs.current[0]?.focus();
      } else {
        setError(res.error || 'Failed to resend code');
      }
    } finally {
      setResendLoading(false);
    }
  };

  // ── 2. GOOGLE / GMAIL SIGN-IN ────────────────────────────────────────────────
  const handleGoogleSignIn = async () => {
    if (isBusy) return;
    setLoadingAction('google');
    setError('');
    setGoogleError('');
    setInfoMsg('');
    try {
      const credRes = await requestGoogleCredential();
      if (!credRes.success) {
        setGoogleError(credRes.error || 'Google sign-in could not complete.');
        return;
      }
      const data = await googleAuthService(credRes.payload);
      if (!data.success) {
        setGoogleError(data.error || 'Google sign-in failed.');
        return;
      }
      completeAuthResult(data);
    } finally {
      setLoadingAction(null);
    }
  };

  // ── 3A. EMAIL OTP ────────────────────────────────────────────────────────────
  const handleSendEmailOtp = async (e) => {
    e?.preventDefault();
    if (isBusy) return;
    setLoadingAction('email-otp');
    setError('');
    setInfoMsg('');
    try {
      const res = await sendEmailOtpService(email);
      if (!res.success) {
        setError(res.error || 'Could not send verification email.');
        return;
      }
      setEmailOtpStep('verify');
      setEmailCountdown(30);
      if (res.devMode) {
        setInfoMsg('Dev mode active: check backend logs for your 6-digit code.');
      }
      setTimeout(() => emailOtpRefs.current[0]?.focus(), 100);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e?.preventDefault();
    if (isBusy) return;
    const code = emailOtp.join('');
    if (code.length < 4) {
      setError('Please enter the 6-digit email code');
      return;
    }
    setLoadingAction('email-verify');
    setError('');
    try {
      const res = await verifyEmailOtpService({ email, otp: code });
      if (!res.success) {
        setError(res.error || 'Invalid or expired code.');
        setEmailOtp(['', '', '', '', '', '']);
        emailOtpRefs.current[0]?.focus();
        return;
      }
      completeAuthResult(res);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailCountdown > 0 || resendLoading) return;
    setResendLoading(true);
    setError('');
    try {
      const res = await sendEmailOtpService(email);
      if (res.success) {
        setEmailCountdown(30);
        setEmailOtp(['', '', '', '', '', '']);
        emailOtpRefs.current[0]?.focus();
      } else {
        setError(res.error || 'Failed to resend code.');
      }
    } finally {
      setResendLoading(false);
    }
  };

  // ── 3B. EMAIL & PASSWORD ─────────────────────────────────────────────────────
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    setError('');
    setInfoMsg('');
    setLoadingAction('password');
    try {
      const res = isRegister
        ? await registerWithPasswordService({ email, password, name: registerName || undefined })
        : await loginWithPasswordService({ email, password });

      if (!res.success) {
        setError(res.error || (isRegister ? 'Registration failed' : 'Invalid email or password'));
        return;
      }
      completeAuthResult(res);
    } finally {
      setLoadingAction(null);
    }
  };

  // ── 3C. FORGOT / RESET PASSWORD ──────────────────────────────────────────────
  const handleSendResetOtp = async (e) => {
    e?.preventDefault();
    if (isBusy) return;
    setLoadingAction('forgot');
    setError('');
    setInfoMsg('');
    try {
      const res = await forgotPasswordService(email);
      if (!res.success) {
        setError(res.error || 'Could not send reset code.');
        return;
      }
      setForgotStep('reset');
      setEmailCountdown(30);
      setInfoMsg(
        res.devMode
          ? 'Dev mode active: check backend logs for reset code.'
          : 'Enter the 6-digit reset code sent to your email.'
      );
      setTimeout(() => resetOtpRefs.current[0]?.focus(), 100);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    const code = resetOtp.join('');
    if (code.length < 4) {
      setError('Please enter the 6-digit reset code');
      return;
    }
    setLoadingAction('reset');
    setError('');
    try {
      const res = await resetPasswordService({ email, otp: code, newPassword });
      if (!res.success) {
        setError(res.error || 'Could not reset password.');
        return;
      }
      completeAuthResult(res);
    } finally {
      setLoadingAction(null);
    }
  };

  // ── 4. NEW USER NAME STEP ────────────────────────────────────────────────────
  const handleSaveName = async (e) => {
    e.preventDefault();
    const clean = displayName.trim();
    if (clean.length < 2) {
      setError('Please enter at least 2 characters');
      return;
    }
    setLoadingAction('name');
    setError('');
    try {
      const data = await apiFetch('/auth/profile', {
        method: 'PUT',
        token: pendingAuth?.token,
        body: JSON.stringify({ name: clean }),
      });
      const updatedUser = data?.user || { ...pendingAuth.user, name: clean };
      const updatedToken = data?.token || pendingAuth.token;
      setUser(updatedUser, updatedToken);
      setPendingAuth(null);
      onSuccess?.(updatedUser);
    } catch (err) {
      setError(err.message || 'Could not save your name.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSkipName = () => {
    if (!pendingAuth) return;
    setUser(pendingAuth.user, pendingAuth.token);
    const savedUser = pendingAuth.user;
    setPendingAuth(null);
    onSuccess?.(savedUser);
  };

  const titleClass =
    headingSize === 'page'
      ? 'text-2xl sm:text-3xl font-black text-[#003a6c] tracking-tight mb-1'
      : 'text-2xl font-black text-[#003a6c] tracking-tight mb-1';

  const switchChannel = (nextChannel) => {
    setChannel(nextChannel);
    setError('');
    setGoogleError('');
    setInfoMsg('');
  };

  // ── RENDER: NEW USER NAME STEP ───────────────────────────────────────────────
  if (pendingAuth) {
    return (
      <div>
        <div className="w-11 h-11 bg-[#f4fafc] border border-[#0180a1]/20 rounded-full flex items-center justify-center mb-3 text-[#0180a1]">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className={titleClass}>Welcome to Praso!</h2>
        <p className="text-xs sm:text-sm text-[#003a6c]/70 mb-5">
          You&apos;re verified. What should we call you?
        </p>

        <form onSubmit={handleSaveName} className="space-y-4">
          <div>
            <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15 bg-white">
              <span className="pl-3.5 text-[#003a6c]/45">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setError('');
                }}
                placeholder="Your full name"
                className="flex-1 px-3 py-3 text-sm font-semibold text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                autoFocus
                required
              />
            </div>
            {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isBusy || displayName.trim().length < 2}
            className="w-full bg-[#0180a1] hover:bg-[#003a6c] text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loadingAction === 'name' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <span>Start Shopping</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkipName}
            disabled={isBusy}
            className="w-full text-xs font-semibold text-[#003a6c]/60 hover:text-[#003a6c] py-1 cursor-pointer transition-colors"
          >
            Skip for now
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Eyebrow + Title */}
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#003a6c] mb-2">
          {eyebrow}
        </p>
        <h2 className={titleClass}>Sign in or Register</h2>
        <p className="text-xs sm:text-sm text-[#003a6c]/65 leading-relaxed">
          Choose mobile OTP, email, or Gmail to access your Praso account.
        </p>
      </div>

      {/* Primary Channel Switcher: Mobile OTP | Email */}
      <div className="grid grid-cols-2 rounded-lg border border-[#003a6c]/15 bg-[#f4fafc] p-0.5 mb-5">
        <button
          type="button"
          onClick={() => switchChannel('sms')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
            channel === 'sms'
              ? 'bg-[#0180a1] text-white shadow-xs'
              : 'text-[#003a6c]/75 hover:text-[#003a6c]'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Mobile OTP</span>
        </button>
        <button
          type="button"
          onClick={() => switchChannel('email')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
            channel === 'email'
              ? 'bg-[#0180a1] text-white shadow-xs'
              : 'text-[#003a6c]/75 hover:text-[#003a6c]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email</span>
        </button>
      </div>

      {/* ── CHANNEL 1: MOBILE SMS OTP ───────────────────────────────────────── */}
      {channel === 'sms' && smsStep === 'phone' && (
        <form onSubmit={handleSendSmsOtp} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-[#003a6c]/75 uppercase tracking-wider mb-1.5">
              Mobile Number
            </label>
            <div
              className={`flex items-center border rounded-xl overflow-hidden transition-all bg-white ${
                error
                  ? 'border-red-400 ring-2 ring-red-100'
                  : 'border-[#003a6c]/15 focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15'
              }`}
            >
              <span className="pl-3.5 pr-2.5 py-3 text-sm font-bold text-[#003a6c]/75 border-r border-[#003a6c]/10 select-none">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => {
                  setPhone(normalizeIndianPhoneInput(e.target.value));
                  setError('');
                }}
                placeholder="Enter 10-digit mobile"
                className="flex-1 px-3 py-3 text-sm font-semibold text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30 tracking-wider"
                autoFocus
                required
              />
            </div>
            {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
            {infoMsg && <p className="mt-1.5 text-xs text-[#0180a1] font-medium">{infoMsg}</p>}
          </div>

          <button
            type="submit"
            disabled={isBusy || phone.replace(/\D/g, '').length !== 10}
            className="w-full bg-[#0180a1] hover:bg-[#003a6c] active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {loadingAction === 'sms' ? (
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
      )}

      {channel === 'sms' && smsStep === 'otp' && (
        <div>
          <button
            type="button"
            onClick={() => {
              setSmsStep('phone');
              setError('');
              setInfoMsg('');
              setSmsOtp(['', '', '', '', '', '']);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003a6c]/60 hover:text-[#003a6c] mb-4 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Change number (+91 {phone})
          </button>

          <p className="text-sm font-bold text-[#003a6c] mb-1">Enter SMS Code</p>
          <p className="text-xs text-[#003a6c]/65 mb-4">
            Enter the 6-digit verification code sent to +91 {phone}.
          </p>

          <form onSubmit={handleVerifySmsOtp}>
            <div
              className="flex gap-1.5 sm:gap-2.5 mb-4 justify-center"
              onPaste={(e) => handleOtpPaste(setSmsOtp, smsOtpRefs, e)}
            >
              {smsOtp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (smsOtpRefs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(smsOtp, setSmsOtp, smsOtpRefs, i, e.target.value)}
                  onKeyDown={(e) => handleOtpKey(smsOtp, smsOtpRefs, i, e)}
                  autoFocus={i === 0}
                  className={`flex-1 max-w-[44px] sm:max-w-[48px] h-11 sm:h-14 text-center text-base sm:text-lg font-black border rounded-xl focus:outline-none transition-all ${
                    digit
                      ? 'border-[#0180a1] bg-[#f4fafc] text-[#003a6c]'
                      : 'border-[#003a6c]/15 bg-white text-[#003a6c] focus:border-[#0180a1] focus:ring-2 focus:ring-[#0180a1]/15'
                  }`}
                  aria-label={`SMS Digit ${i + 1}`}
                />
              ))}
            </div>

            {error && <p className="text-xs text-red-500 font-medium text-center mb-3">{error}</p>}
            {infoMsg && <p className="text-xs text-[#0180a1] font-medium text-center mb-3">{infoMsg}</p>}

            <button
              type="submit"
              disabled={isBusy || smsOtp.join('').length < 4}
              className="w-full bg-[#0180a1] hover:bg-[#003a6c] active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {loadingAction === 'sms-verify' ? (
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
          </form>

          <div className="text-center mt-4">
            {smsCountdown > 0 ? (
              <p className="text-xs text-[#003a6c]/55">
                Resend SMS in <span className="font-bold text-[#003a6c]">{smsCountdown}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResendSmsOtp}
                disabled={resendLoading}
                className="text-xs font-bold text-[#0180a1] hover:underline cursor-pointer disabled:opacity-50"
              >
                {resendLoading ? 'Sending…' : "Didn't receive SMS? Resend OTP"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── CHANNEL 2: EMAIL (OTP / PASSWORD / FORGOT PASSWORD) ─────────────── */}
      {channel === 'email' && (
        <div>
          {/* Email Sub-mode Tabs: Email Code vs Password */}
          {emailMode !== 'forgot' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-4 pb-2.5 border-b border-[#003a6c]/10">
              <button
                type="button"
                onClick={() => {
                  setEmailMode('otp');
                  setError('');
                  setInfoMsg('');
                }}
                className={`font-bold cursor-pointer transition-colors ${
                  emailMode === 'otp' ? 'text-[#0180a1]' : 'text-[#003a6c]/55 hover:text-[#003a6c]'
                }`}
              >
                Email Verification Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailMode('password');
                  setError('');
                  setInfoMsg('');
                }}
                className={`font-bold cursor-pointer transition-colors ${
                  emailMode === 'password' ? 'text-[#0180a1]' : 'text-[#003a6c]/55 hover:text-[#003a6c]'
                }`}
              >
                Email &amp; Password
              </button>
            </div>
          )}

          {/* 2A. Email OTP */}
          {emailMode === 'otp' && emailOtpStep === 'input' && (
            <form onSubmit={handleSendEmailOtp} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#003a6c]/75 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15 bg-white">
                  <span className="pl-3.5 text-[#003a6c]/45">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder="you@example.com"
                    className="flex-1 px-3 py-3 text-sm font-medium text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                    autoFocus
                  />
                </div>
                {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={isBusy || !email.includes('@')}
                className="w-full bg-[#0180a1] hover:bg-[#003a6c] active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {loadingAction === 'email-otp' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Email Code…</span>
                  </>
                ) : (
                  <>
                    <span>Send Email Code</span>
                    <ArrowLeft className="w-4 h-4 rotate-180" />
                  </>
                )}
              </button>
            </form>
          )}

          {emailMode === 'otp' && emailOtpStep === 'verify' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setEmailOtpStep('input');
                  setError('');
                  setInfoMsg('');
                  setEmailOtp(['', '', '', '', '', '']);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003a6c]/60 hover:text-[#003a6c] mb-4 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Change email ({email})
              </button>

              <p className="text-sm font-bold text-[#003a6c] mb-1">Enter Email Code</p>
              <p className="text-xs text-[#003a6c]/65 mb-4">
                Enter the 6-digit verification code sent to {email}.
              </p>

              <form onSubmit={handleVerifyEmailOtp}>
                <div
                  className="flex gap-1.5 sm:gap-2.5 mb-4 justify-center"
                  onPaste={(e) => handleOtpPaste(setEmailOtp, emailOtpRefs, e)}
                >
                  {emailOtp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => (emailOtpRefs.current[i] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) =>
                        handleOtpChange(emailOtp, setEmailOtp, emailOtpRefs, i, e.target.value)
                      }
                      onKeyDown={(e) => handleOtpKey(emailOtp, emailOtpRefs, i, e)}
                      autoFocus={i === 0}
                      className={`flex-1 max-w-[44px] sm:max-w-[48px] h-11 sm:h-14 text-center text-base sm:text-lg font-black border rounded-xl focus:outline-none transition-all ${
                        digit
                          ? 'border-[#0180a1] bg-[#f4fafc] text-[#003a6c]'
                          : 'border-[#003a6c]/15 bg-white text-[#003a6c] focus:border-[#0180a1] focus:ring-2 focus:ring-[#0180a1]/15'
                      }`}
                      aria-label={`Email OTP Digit ${i + 1}`}
                    />
                  ))}
                </div>

                {error && <p className="text-xs text-red-500 font-medium text-center mb-3">{error}</p>}
                {infoMsg && <p className="text-xs text-[#0180a1] font-medium text-center mb-3">{infoMsg}</p>}

                <button
                  type="submit"
                  disabled={isBusy || emailOtp.join('').length < 4}
                  className="w-full bg-[#0180a1] hover:bg-[#003a6c] active:scale-98 text-white py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  {loadingAction === 'email-verify' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying…</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verify &amp; Sign In</span>
                    </>
                  )}
                </button>
              </form>

              <div className="text-center mt-4">
                {emailCountdown > 0 ? (
                  <p className="text-xs text-[#003a6c]/55">
                    Resend code in <span className="font-bold text-[#003a6c]">{emailCountdown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendEmailOtp}
                    disabled={resendLoading}
                    className="text-xs font-bold text-[#0180a1] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {resendLoading ? 'Sending…' : "Didn't get the email? Resend code"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2B. Email & Password Sign In / Register */}
          {emailMode === 'password' && (
            <div>
              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                {isRegister && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#003a6c]/75 uppercase tracking-wider mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      className="w-full border border-[#003a6c]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#003a6c] focus:outline-none focus:border-[#0180a1] focus:ring-2 focus:ring-[#0180a1]/15"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-[#003a6c]/75 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15 bg-white">
                    <span className="pl-3.5 text-[#003a6c]/45">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError('');
                      }}
                      placeholder="you@example.com"
                      className="flex-1 px-3 py-2.5 text-sm font-medium text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#003a6c]/75 uppercase tracking-wider">
                      Password
                    </label>
                    {!isRegister && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('forgot');
                          setForgotStep('request');
                          setError('');
                          setInfoMsg('');
                        }}
                        className="text-[11px] font-bold text-[#0180a1] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15 bg-white">
                    <span className="pl-3.5 text-[#003a6c]/45">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Minimum 6 characters"
                      className="flex-1 px-3 py-2.5 text-sm font-medium text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="px-3 text-[#003a6c]/45 hover:text-[#003a6c] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

                <button
                  type="submit"
                  disabled={isBusy || !email.includes('@') || password.length < 6}
                  className="w-full bg-[#0180a1] hover:bg-[#003a6c] active:scale-98 text-white py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  {loadingAction === 'password' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Please wait…</span>
                    </>
                  ) : (
                    <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                  )}
                </button>
              </form>

              <div className="mt-4 flex items-center justify-between text-xs text-[#003a6c]/65">
                <span>{isRegister ? 'Already have an account?' : 'Need an account?'}</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setError('');
                  }}
                  className="font-bold text-[#0180a1] hover:underline cursor-pointer"
                >
                  {isRegister ? 'Sign in here' : 'Create one here'}
                </button>
              </div>
            </div>
          )}

          {/* 2C. Forgot / Reset Password */}
          {emailMode === 'forgot' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setEmailMode('password');
                  setForgotStep('request');
                  setError('');
                  setInfoMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#003a6c]/60 hover:text-[#003a6c] mb-4 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Email Sign In
              </button>

              <p className="text-sm font-bold text-[#003a6c] mb-1">Reset Password</p>
              <p className="text-xs text-[#003a6c]/65 mb-4">
                {forgotStep === 'request'
                  ? "We'll send a 6-digit verification code to your email."
                  : `Enter the code sent to ${email} and choose a new password.`}
              </p>

              {forgotStep === 'request' ? (
                <form onSubmit={handleSendResetOtp} className="space-y-4">
                  <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] focus-within:ring-2 focus-within:ring-[#0180a1]/15 bg-white">
                    <span className="pl-3.5 text-[#003a6c]/45">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError('');
                      }}
                      placeholder="you@example.com"
                      className="flex-1 px-3 py-3 text-sm font-medium text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                      autoFocus
                    />
                  </div>
                  {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

                  <button
                    type="submit"
                    disabled={isBusy || !email.includes('@')}
                    className="w-full bg-[#0180a1] hover:bg-[#003a6c] text-white py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loadingAction === 'forgot' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending Code…</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Send Reset Code</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div
                    className="flex gap-1.5 sm:gap-2.5 justify-center"
                    onPaste={(e) => handleOtpPaste(setResetOtp, resetOtpRefs, e)}
                  >
                    {resetOtp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => (resetOtpRefs.current[i] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) =>
                          handleOtpChange(resetOtp, setResetOtp, resetOtpRefs, i, e.target.value)
                        }
                        onKeyDown={(e) => handleOtpKey(resetOtp, resetOtpRefs, i, e)}
                        className={`flex-1 max-w-[44px] sm:max-w-[48px] h-11 sm:h-13 text-center text-base sm:text-lg font-black border rounded-xl focus:outline-none transition-all ${
                          digit
                            ? 'border-[#0180a1] bg-[#f4fafc] text-[#003a6c]'
                            : 'border-[#003a6c]/15 bg-white text-[#003a6c] focus:border-[#0180a1]'
                        }`}
                        aria-label={`Reset Digit ${i + 1}`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center border border-[#003a6c]/15 rounded-xl overflow-hidden focus-within:border-[#0180a1] bg-white">
                    <span className="pl-3.5 text-[#003a6c]/45">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="New password (min 6 chars)"
                      className="flex-1 px-3 py-2.5 text-sm font-medium text-[#003a6c] bg-transparent focus:outline-none placeholder:text-[#003a6c]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      className="px-3 text-[#003a6c]/45 hover:text-[#003a6c] cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
                  {infoMsg && <p className="text-xs text-[#0180a1] font-medium">{infoMsg}</p>}

                  <button
                    type="submit"
                    disabled={isBusy || resetOtp.join('').length < 4 || newPassword.length < 6}
                    className="w-full bg-[#0180a1] hover:bg-[#003a6c] text-white py-3 rounded-xl text-sm font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loadingAction === 'reset' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Updating Password…</span>
                      </>
                    ) : (
                      <span>Reset Password &amp; Sign In</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Divider */}
      <div className="relative my-5 flex items-center">
        <div className="flex-1 border-t border-[#003a6c]/10" />
        <span className="px-3 text-[11px] text-[#003a6c]/50 font-semibold uppercase tracking-wider">
          or continue with
        </span>
        <div className="flex-1 border-t border-[#003a6c]/10" />
      </div>

      {/* Google / Gmail Sign-In Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isBusy}
        className="w-full flex items-center justify-center gap-2.5 border border-[#003a6c]/15 bg-white rounded-xl py-3 text-xs sm:text-sm font-bold text-[#003a6c] hover:bg-[#f4fafc] active:scale-98 transition-all cursor-pointer shadow-xs disabled:opacity-50"
      >
        {loadingAction === 'google' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-[#0180a1]" />
            <span>Signing in with Google…</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Continue with Google (Gmail)</span>
          </>
        )}
      </button>
      {googleError && (
        <p className="mt-2 text-xs text-red-500 font-medium text-center">{googleError}</p>
      )}

      {showLegalFooter && (
        <p className="text-[11px] text-[#003a6c]/55 text-center mt-5">
          By continuing you agree to our{' '}
          <Link
            href="/terms-conditions"
            onClick={onLegalLinkClick}
            className="underline hover:text-[#0180a1]"
          >
            Terms of Service
          </Link>{' '}
          &amp;{' '}
          <Link
            href="/privacy-policy"
            onClick={onLegalLinkClick}
            className="underline hover:text-[#0180a1]"
          >
            Privacy Policy
          </Link>
        </p>
      )}
    </div>
  );
}
