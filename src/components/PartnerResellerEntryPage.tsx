import React, { useState, useEffect } from 'react';
import {
  Store,
  Wallet,
  TrendingUp,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  Package,
  Share2,
  HelpCircle,
  Gift,
} from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  normalizeBdMobileNumber,
  validateEmailFormat,
  normalizeAppRole,
  normalizeReferralCode,
} from '../utils/businessRules';
import { ZavoraLogo } from './ZavoraLogo';
import { setRoleToken } from '../utils/roleSession';

function getOrCreateZavoraDeviceId(): string {
  try {
    const existing = localStorage.getItem('zavora_device_id');
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem('zavora_device_id', generated);
    return generated;
  } catch {
    return '';
  }
}

interface PartnerResellerEntryPageProps {
  currentUser: any | null;
  token: string | null;
  initialTab?: 'NEW_SIGNUP' | 'EXISTING_LOGIN';
  onAuthenticated: (token: string, user: any) => void;
  onGoHome: () => void;
  onOpenResellerDashboard?: () => void;
}

export const PartnerResellerEntryPage: React.FC<PartnerResellerEntryPageProps> = ({
  currentUser,
  token,
  initialTab,
  onAuthenticated,
  onGoHome,
  onOpenResellerDashboard,
}) => {
  const [entryTab, setEntryTab] = useState<'NEW_SIGNUP' | 'EXISTING_LOGIN'>(() => {
    if (initialTab) return initialTab;
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'login') return 'EXISTING_LOGIN';
    } catch {}
    return 'NEW_SIGNUP';
  });
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [mobile, setMobile] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shopName, setShopName] = useState(currentUser?.resellerStoreName || '');
  const [district, setDistrict] = useState(currentUser?.district || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [referralCode, setReferralCode] = useState<string>(() => {
    try {
      const fromQuery = new URLSearchParams(window.location.search).get('ref') || '';
      if (fromQuery.trim()) {
        const cleaned = normalizeReferralCode(fromQuery);
        sessionStorage.setItem('zavora_pending_ref_code', cleaned);
        return cleaned;
      }
      return sessionStorage.getItem('zavora_pending_ref_code') || '';
    } catch {
      return '';
    }
  });
  const [refStatus, setRefStatus] = useState<{
    checking: boolean;
    valid: boolean | null;
    shopName?: string;
    error?: string;
  }>({ checking: false, valid: null });
  const [allowSubmitWithoutInvalidRef, setAllowSubmitWithoutInvalidRef] = useState(false);

  // Existing customer login state inside /partner
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorGateLink, setErrorGateLink] = useState<{ url: string; label: string } | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const validateReferralCodeLive = async (rawCode: string) => {
    const clean = normalizeReferralCode(rawCode);
    if (!clean) {
      setRefStatus({ checking: false, valid: null });
      return;
    }
    setRefStatus({ checking: true, valid: null });
    try {
      const res = await fetch(`/api/public/referral/validate?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data?.valid) {
        setRefStatus({ checking: false, valid: true, shopName: data.shopName });
      } else {
        setRefStatus({
          checking: false,
          valid: false,
          error: data?.error || 'রেফারেল কোডটি সঠিক নয় বা এখনো সক্রিয় নয়।',
        });
      }
    } catch {
      setRefStatus({ checking: false, valid: null });
    }
  };

  useEffect(() => {
    if (referralCode) {
      void validateReferralCodeLive(referralCode);
    }
  }, []);

  const canonicalRole = normalizeAppRole(currentUser?.role);
  const isSignedIn = Boolean(token && currentUser);
  const isAlreadyApprovedReseller =
    isSignedIn && canonicalRole === 'reseller' && currentUser?.accountStatus === 'APPROVED';
  const isAlreadyPendingApplication =
    isSignedIn &&
    (currentUser?.resellerApplicationStatus === 'PENDING' ||
      (canonicalRole === 'reseller' && currentUser?.accountStatus === 'PENDING'));

  const handleExistingLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorGateLink(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('ইমেইল/মোবাইল এবং পাসওয়ার্ড দিন।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reseller/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          email: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token || !data?.user) {
        setErrorMsg(data?.error || 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।');
        if (data?.gateUrl && data?.gateLabel) {
          setErrorGateLink({ url: data.gateUrl, label: data.gateLabel });
        }
      } else {
        setRoleToken('reseller', data.token);
        onAuthenticated(data.token, data.user);
        if (onOpenResellerDashboard) {
          onOpenResellerDashboard();
        }
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = fullName.trim();
    const cleanShop = shopName.trim();
    const cleanAddr = address.trim();
    const cleanEmail = email.trim().toLowerCase();
    const normalizedMobile = normalizeBdMobileNumber(mobile);

    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('দয়া করে আপনার নাম লিখুন।');
      return;
    }
    if (!normalizedMobile) {
      setErrorMsg('সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }
    if (!isSignedIn) {
      if (!validateEmailFormat(cleanEmail)) {
        setErrorMsg('সঠিক ইমেইল ঠিকানা দিন।');
        return;
      }
      if (!password || password.length < 6) {
        setErrorMsg('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return;
      }
    }
    if (!cleanShop || cleanShop.length < 2) {
      setErrorMsg('দোকান বা পেজের নাম লিখুন।');
      return;
    }
    if (!district) {
      setErrorMsg('জেলা নির্বাচন করুন।');
      return;
    }
    if (!cleanAddr || cleanAddr.length < 4) {
      setErrorMsg('সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }

    setSubmitting(true);
    setAllowSubmitWithoutInvalidRef(false);
    const deviceId = getOrCreateZavoraDeviceId();
    const cleanedRef = normalizeReferralCode(referralCode);
    try {
      if (isSignedIn && token) {
        const res = await fetch('/api/reseller-entry/apply', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            fullName: cleanName,
            mobile: normalizedMobile,
            shopName: cleanShop,
            district,
            address: cleanAddr,
            referralCode: cleanedRef || undefined,
            deviceId: deviceId || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data?.error || 'আবেদন জমা দেওয়া যায়নি।');
          if (data?.code === 'INVALID_REFERRAL_CODE' || data?.code === 'SELF_REFERRAL_BLOCKED') {
            setAllowSubmitWithoutInvalidRef(true);
          }
        } else {
          try {
            sessionStorage.removeItem('zavora_pending_ref_code');
          } catch {}
          if (data.user) {
            onAuthenticated(token, data.user);
          }
          setSubmittedSuccess(true);
        }
      } else {
        const res = await fetch('/api/reseller-entry/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: cleanName,
            mobile: normalizedMobile,
            email: cleanEmail,
            password,
            shopName: cleanShop,
            district,
            address: cleanAddr,
            referralCode: cleanedRef || undefined,
            deviceId: deviceId || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data?.error || 'আবেদন জমা দেওয়া যায়নি।');
          if (data?.code === 'INVALID_REFERRAL_CODE' || data?.code === 'SELF_REFERRAL_BLOCKED') {
            setAllowSubmitWithoutInvalidRef(true);
          }
        } else {
          try {
            sessionStorage.removeItem('zavora_pending_ref_code');
          } catch {}
          setSubmittedSuccess(true);
        }
      }
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যার কারণে আবেদন সম্পন্ন হয়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="partner-reseller-entry-page"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col"
    >
      {/* Clean Top Bar with Zavora Branding Only */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <ZavoraLogo variant="compact" onClick={onGoHome} />
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>হোমে ফিরুন</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {submittedSuccess || isAlreadyPendingApplication ? (
          <div
            data-testid="partner-entry-success-screen"
            className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xs p-8 text-center space-y-5"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                আপনার আবেদন জমা হয়েছে। অনুমোদনের পর স্টোর চালু হবে।
              </h1>
              <p className="text-sm text-slate-600">
                Zavora অ্যাডমিন টিম আপনার তথ্য যাচাই করে অনুমোদন দিলে আপনার নিজস্ব স্টোর ও রিসেলার ড্যাশবোর্ড সক্রিয় হবে।
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={onGoHome}
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
              >
                হোমে ফিরুন
              </button>
            </div>
          </div>
        ) : isAlreadyApprovedReseller ? (
          <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-xs p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900">
                আপনার রিসেলার অ্যাকাউন্ট ইতিমধ্যেই অনুমোদিত
              </h1>
              <p className="text-sm text-slate-600">
                সরাসরি রিসেলার ড্যাশবোর্ডে প্রবেশ করে প্রোডাক্ট শেয়ার ও অর্ডার পরিচালনা করুন।
              </p>
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              {onOpenResellerDashboard && (
                <button
                  type="button"
                  onClick={onOpenResellerDashboard}
                  className="px-5 py-2.5 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-red-700 cursor-pointer"
                >
                  রিসেলার ড্যাশবোর্ডে যান
                </button>
              )}
              <button
                type="button"
                onClick={onGoHome}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                হোমে ফিরুন
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Hero Section + Signup Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Hero + How It Works + Benefits */}
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-2.5">
                  <span className="inline-block px-3 py-1 rounded-full bg-red-50 border border-red-200 text-[#DC2626] text-xs font-bold">
                    Zavora Express রিসেলার পার্টনার
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                    রিসেলিং শুরু করুন, বিনা পুঁজিতে
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    কোনো স্টক বা বিনিয়োগ ছাড়াই নিজের অনলাইন স্টোর ও ফেসবুক পেজে পণ্য বিক্রি করে নিয়মিত আয় করুন।
                  </p>
                </div>

                {/* How It Works in 3 Steps */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 shadow-2xs">
                  <h2 className="text-sm font-bold text-slate-900">কিভাবে কাজ করে (৩ ধাপে)</h2>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#DC2626] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-900">প্রোডাক্ট বাছাই করুন</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          ভেরিফাইড ক্যাটালগ থেকে পছন্দের পণ্য আপনার স্টোরে যুক্ত করুন।
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#DC2626] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-900">নিজের দামে বিক্রি করুন</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          স্টোর লিংক বা ফেসবুক পেজে শেয়ার করে ক্রেতার অর্ডার নিন।
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#DC2626] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <div>
                        <div className="text-xs font-bold text-slate-900">মুনাফা বুঝে নিন</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          ডেলিভারি সম্পন্ন হলে আপনার লাভ ওয়ালেটে যুক্ত হবে।
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Benefits */}
                <div className="space-y-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5 shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">বিনা পুঁজিতে ব্যবসা</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        অগ্রিম পণ্য কেনা বা গুদাম ভাড়ার ঝামেলা ছাড়াই সরাসরি অর্ডার নিন।
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5 shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">নিজের ব্র্যান্ডেড স্টোর</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        দোকানের নাম, লোগো ও স্বতন্ত্র স্টোর লিংকসহ পূর্ণাঙ্গ অনলাইন শপ।
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5 shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">উচ্চ কমিশন ও প্যাসিভ ইনকাম</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        প্রতিটি সফল ডেলিভারিতে স্বচ্ছ মুনাফা ও দ্রুত ওয়ালেট উত্তোলনের সুবিধা।
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Reseller Signup / Upgrade Form */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-7 space-y-5">
                {!isSignedIn && (
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEntryTab('NEW_SIGNUP');
                        setErrorMsg(null);
                        setErrorGateLink(null);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                        entryTab === 'NEW_SIGNUP'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      নতুন রিসেলার আবেদন
                    </button>
                    <button
                      type="button"
                      data-testid="reseller-login-tab-btn"
                      onClick={() => {
                        setEntryTab('EXISTING_LOGIN');
                        setErrorMsg(null);
                        setErrorGateLink(null);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                        entryTab === 'EXISTING_LOGIN'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      রিসেলার লগইন
                    </button>
                  </div>
                )}

                {isSignedIn && (
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold">লগইন করা অ্যাকাউন্ট:</span> {currentUser?.email}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white text-indigo-700 font-semibold border border-indigo-200">
                      রিসেলার আপগ্রেড আবেদন
                    </span>
                  </div>
                )}

                {errorMsg && (
                  <div
                    data-testid="partner-entry-error"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 space-y-2"
                  >
                    <p>{errorMsg}</p>
                    {errorGateLink && (
                      <a
                        href={errorGateLink.url}
                        data-testid="partner-entry-gate-link"
                        className="inline-flex items-center gap-1 underline font-bold text-red-800 hover:text-red-900"
                      >
                        {errorGateLink.label} →
                      </a>
                    )}
                  </div>
                )}

                {!isSignedIn && entryTab === 'EXISTING_LOGIN' ? (
                  <form onSubmit={handleExistingLoginSubmit} className="space-y-4" data-testid="reseller-login-form">
                    <p className="text-xs text-slate-600">
                      অনুমোদিত রিসেলার অ্যাকাউন্টের ইমেইল বা মোবাইল ও পাসওয়ার্ড দিয়ে সরাসরি রিসেলার ড্যাশবোর্ডে প্রবেশ করুন।
                    </p>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        ইমেইল বা মোবাইল নম্বর *
                      </label>
                      <input
                        type="text"
                        required
                        data-testid="reseller-login-identifier"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="name@example.com অথবা 017XXXXXXXX"
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        পাসওয়ার্ড *
                      </label>
                      <input
                        type="password"
                        required
                        data-testid="reseller-login-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="reseller-login-submit"
                      className="w-full h-11 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                      <span>রিসেলার ড্যাশবোর্ডে লগইন করুন</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4" data-testid="partner-entry-form">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          নাম *
                        </label>
                        <input
                          type="text"
                          required
                          data-testid="partner-entry-name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="আপনার পূর্ণ নাম"
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          মোবাইল নম্বর *
                        </label>
                        <input
                          type="tel"
                          required
                          data-testid="partner-entry-mobile"
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                    </div>

                    {!isSignedIn && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            ইমেইল *
                          </label>
                          <input
                            type="email"
                            required
                            data-testid="partner-entry-email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="reseller@example.com"
                            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            পাসওয়ার্ড *
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              data-testid="partner-entry-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="কমপক্ষে ৬ অক্ষর"
                              className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          দোকান/পেজের নাম *
                        </label>
                        <input
                          type="text"
                          required
                          data-testid="partner-entry-shop-name"
                          value={shopName}
                          onChange={(e) => setShopName(e.target.value)}
                          placeholder="যেমন: Trendy Mart BD"
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          জেলা *
                        </label>
                        <select
                          required
                          data-testid="partner-entry-district"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0F172A]"
                        >
                          <option value="">জেলা নির্বাচন করুন</option>
                          {BANGLADESH_DISTRICTS.map((dist) => (
                            <option key={dist} value={dist}>
                              {dist}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        ঠিকানা *
                      </label>
                      <textarea
                        required
                        rows={2}
                        data-testid="partner-entry-address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="বাড়ি/অফিস নম্বর, রোড, এলাকা লিখুন"
                        className="w-full p-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Gift className="w-3.5 h-3.5 text-[#DC2626]" />
                        <span>রেফারেল কোড (ঐচ্ছিক)</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          data-testid="partner-entry-referral-code"
                          value={referralCode}
                          onChange={(e) => {
                            const val = normalizeReferralCode(e.target.value);
                            setReferralCode(val);
                            setAllowSubmitWithoutInvalidRef(false);
                            setRefStatus({ checking: false, valid: null });
                          }}
                          onBlur={() => {
                            if (referralCode) void validateReferralCodeLive(referralCode);
                          }}
                          placeholder="যেমন: ZVAB12CD"
                          className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-mono uppercase focus:outline-none focus:border-[#0F172A]"
                        />
                        {referralCode && (
                          <button
                            type="button"
                            onClick={() => void validateReferralCodeLive(referralCode)}
                            className="px-3.5 h-11 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                          >
                            {refStatus.checking ? 'যাচাই...' : 'যাচাই করুন'}
                          </button>
                        )}
                      </div>
                      {refStatus.valid === true && (
                        <p data-testid="partner-ref-valid" className="text-xs font-semibold text-emerald-700">
                          ✓ রেফারার: {refStatus.shopName} (লেভেল 1 হিসেবে স্থায়ীভাবে যুক্ত হবে)
                        </p>
                      )}
                      {refStatus.valid === false && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-red-700">
                          <span data-testid="partner-ref-invalid">{refStatus.error}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setReferralCode('');
                              setRefStatus({ checking: false, valid: null });
                              setErrorMsg(null);
                              setAllowSubmitWithoutInvalidRef(false);
                              try {
                                sessionStorage.removeItem('zavora_pending_ref_code');
                              } catch {}
                            }}
                            className="underline font-bold cursor-pointer"
                          >
                            কোড বাদ দিন
                          </button>
                        </div>
                      )}
                      {allowSubmitWithoutInvalidRef && (
                        <button
                          type="button"
                          onClick={() => {
                            setReferralCode('');
                            setRefStatus({ checking: false, valid: null });
                            setErrorMsg(null);
                            setAllowSubmitWithoutInvalidRef(false);
                          }}
                          className="text-xs font-bold text-[#0F172A] underline cursor-pointer"
                        >
                          রেফারেল কোড ছাড়াই আবেদন করুন →
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="partner-entry-submit"
                      className="w-full h-12 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>রিসেলার আবেদন জমা দিন</span>
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Short FAQ Section */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#DC2626]" />
                <h2 className="text-base font-bold text-slate-900">সাধারণ জিজ্ঞাসা (FAQ)</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>রিসেলিং শুরু করতে কি টাকা লাগে?</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    না, কোনো অগ্রিম টাকা বা স্টক কেনা ছাড়াই আবেদন অনুমোদনের পর কাজ শুরু করতে পারবেন।
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>নিজের অনলাইন স্টোর কিভাবে পাবো?</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    আবেদন অনুমোদন হওয়ার সাথে সাথে আপনার দোকান/পেজের নামে স্বয়ংক্রিয় একটি স্টোর লিংক তৈরি হবে।
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>আয়ের টাকা কিভাবে তুলবো?</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    ওয়ালেট সেকশন থেকে bKash, Nagad বা ব্যাংক অ্যাকাউন্টের মাধ্যমে সরাসরি উত্তোলন করা যায়।
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
