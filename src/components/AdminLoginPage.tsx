import React, { useEffect, useState } from 'react';
import { Lock, Mail, Eye, EyeOff, ArrowLeft, ShieldCheck, UserPlus } from 'lucide-react';
import { ZavoraLogo } from './ZavoraLogo';
import { setRoleToken } from '../utils/roleSession';

interface AdminLoginPageProps {
  onAdminAuthenticated: (payload: { token: string; user: any }) => void;
  onGoHome: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onAdminAuthenticated,
  onGoHome,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorGateLink, setErrorGateLink] = useState<{ url: string; label: string } | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);
  const [restrictedEmail, setRestrictedEmail] = useState(false);
  const [mode, setMode] = useState<'login' | 'setup'>('login');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/setup-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const needed = Boolean(data.setupRequired);
        setSetupRequired(needed);
        setRestrictedEmail(Boolean(data.restrictedEmail));
        if (needed) setMode('setup');
      })
      .catch(() => {
        // Keep standard login view on transient failure
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorGateLink(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('ইমেইল এবং পাসওয়ার্ড দিন।');
      return;
    }

    if (mode === 'setup') {
      if (password.length < 8) {
        setError('কমপক্ষে ৮ অক্ষরের শক্তিশালী পাসওয়ার্ড দিন।');
        return;
      }
      if (password !== confirmPassword) {
        setError('পাসওয়ার্ড দুটি মিলছে না।');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'setup' ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const payload =
        mode === 'setup'
          ? { email: trimmedEmail, password, fullName: fullName.trim() }
          : { email: trimmedEmail, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.token || !data?.user) {
        setError(
          data?.error ||
            (mode === 'setup'
              ? 'সুপার অ্যাডমিন সেটআপ সম্পন্ন করা যায়নি।'
              : 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।')
        );
        if (data?.gateUrl && data?.gateLabel) {
          setErrorGateLink({ url: data.gateUrl, label: data.gateLabel });
        }
        return;
      }

      setRoleToken('admin', data.token);
      onAdminAuthenticated({ token: data.token, user: data.user });
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="admin-login-page"
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center px-4 py-8 sm:py-12"
    >
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <ZavoraLogo variant="auth" onClick={onGoHome} />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-[#061A40] text-xs font-bold">
              {mode === 'setup' ? (
                <UserPlus className="w-3.5 h-3.5 text-[#EA580C]" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" />
              )}
              <span>
                {mode === 'setup' ? 'প্রথমবার সুপার অ্যাডমিন সেটআপ' : 'অ্যাডমিন প্যানেল লগইন'}
              </span>
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">
                {mode === 'setup'
                  ? 'সুপার অ্যাডমিন অ্যাকাউন্ট তৈরি/ক্লেইম করুন'
                  : 'অ্যাডমিন অ্যাকাউন্টে প্রবেশ করুন'}
              </h1>
              <p className="text-xs text-[#64748B]">
                {mode === 'setup'
                  ? restrictedEmail
                    ? 'একবার সেটআপ সম্পন্ন হলে এই ফর্মটি স্থায়ীভাবে বন্ধ হয়ে যাবে। অনুমোদিত অ্যাডমিন ইমেইল দিয়ে পাসওয়ার্ড সেট করুন।'
                    : 'একবার সেটআপ সম্পন্ন হলে এই ফর্মটি স্থায়ীভাবে বন্ধ হয়ে যাবে।'
                  : 'শুধুমাত্র অনুমোদিত ZAVORA Express অ্যাডমিনদের জন্য সংরক্ষিত প্রবেশাধিকার'}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              data-testid="admin-login-error"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium space-y-2"
            >
              <p>{error}</p>
              {errorGateLink && (
                <a
                  href={errorGateLink.url}
                  data-testid="admin-login-gate-link"
                  className="inline-flex items-center gap-1 underline font-bold text-red-800 hover:text-red-900"
                >
                  {errorGateLink.label} →
                </a>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'setup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-setup-name"
                  className="block text-xs font-semibold text-[#334155]"
                >
                  পূর্ণ নাম
                </label>
                <input
                  id="admin-setup-name"
                  data-testid="admin-setup-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Zavora Express Admin"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#061A40]/15 focus:border-[#061A40]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-[#334155]"
              >
                অ্যাডমিন ইমেইল *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-email"
                  data-testid="admin-login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@zavora.com"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#061A40]/15 focus:border-[#061A40]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-[#334155]"
              >
                {mode === 'setup' ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *' : 'পাসওয়ার্ড *'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-password"
                  data-testid="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#061A40]/15 focus:border-[#061A40]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'setup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-setup-confirm"
                  className="block text-xs font-semibold text-[#334155]"
                >
                  পাসওয়ার্ড নিশ্চিত করুন *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-setup-confirm"
                    data-testid="admin-setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#061A40]/15 focus:border-[#061A40]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              data-testid="admin-login-submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#061A40] hover:bg-[#0F2B5E] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'যাচাই করা হচ্ছে...'
                : mode === 'setup'
                ? 'সুপার অ্যাডমিন সেটআপ সম্পন্ন করুন'
                : 'লগইন করুন'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#E2E8F0] flex flex-col items-center gap-2">
            {setupRequired && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode((prev) => (prev === 'setup' ? 'login' : 'setup'));
                }}
                className="text-xs font-semibold text-[#061A40] hover:underline cursor-pointer"
              >
                {mode === 'setup'
                  ? 'ইতিমধ্যে পাসওয়ার্ড আছে? লগইন করুন'
                  : 'প্রথমবার সুপার অ্যাডমিন সেটআপ করুন'}
              </button>
            )}
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>হোমে ফিরে যান</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
