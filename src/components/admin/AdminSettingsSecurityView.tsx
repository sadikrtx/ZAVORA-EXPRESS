import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  Monitor,
  Settings,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ConfirmActionModal, ConfirmDialogState, getHumanRoleLabelBn } from './adminSharedUi';

interface SecuritySettingsPayload {
  maintenance: {
    enabled: boolean;
    messageBn: string;
    updatedAt?: string;
    updatedBy?: string;
  };
  twoFactor: {
    enabled: boolean;
    enabledAt: string | null;
  };
  currentSession: {
    uid: string;
    email: string;
    role: string;
    ipAddress: string;
    userAgent: string;
  };
}

interface AdminSettingsSecurityViewProps {
  token: string;
  onOpenMarketplaceDesign: () => void;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
}

export const AdminSettingsSecurityView: React.FC<AdminSettingsSecurityViewProps> = ({
  token,
  onOpenMarketplaceDesign,
  onFeedback,
}) => {
  const [settings, setSettings] = useState<SecuritySettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  // 2FA setup state
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [disablePw, setDisablePw] = useState('');
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  // Maintenance state
  const [maintMsg, setMaintMsg] = useState('');
  const [maintBusy, setMaintBusy] = useState(false);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const notify = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    onFeedback?.(type, text);
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/security/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.maintenance) {
        setSettings(json);
        setMaintMsg(json.maintenance.messageBn || '');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify('error', 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('error', 'নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মেলেনি।');
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch('/api/admin/security/change-password', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('success', 'আপনার অ্যাডমিন পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।');
    } catch {
      notify('error', 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setPwBusy(false);
    }
  };

  const handleStart2fa = async () => {
    setTwoFaBusy(true);
    try {
      const res = await fetch('/api/admin/security/2fa/setup', {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || '2FA সেটআপ শুরু করা যায়নি।');
        return;
      }
      setSetupSecret(json.secret || null);
      setTotpCode('');
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaBusy(true);
    try {
      const res = await fetch('/api/admin/security/2fa/enable', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ code: totpCode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || 'কোড যাচাই ব্যর্থ হয়েছে।');
        return;
      }
      setSetupSecret(null);
      setTotpCode('');
      notify('success', 'টু-ফ্যাক্টর যাচাইকরণ (2FA) সফলভাবে চালু হয়েছে।');
      await loadSettings();
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaBusy(true);
    try {
      const res = await fetch('/api/admin/security/2fa/disable', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ password: disablePw }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || '2FA বন্ধ করা যায়নি।');
        return;
      }
      setDisablePw('');
      notify('success', 'টু-ফ্যাক্টর যাচাইকরণ (2FA) বন্ধ করা হয়েছে।');
      await loadSettings();
    } finally {
      setTwoFaBusy(false);
    }
  };

  const toggleMaintenance = async (nextEnabled: boolean) => {
    setMaintBusy(true);
    try {
      const res = await fetch('/api/admin/security/maintenance', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ enabled: nextEnabled, messageBn: maintMsg }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || 'মেইনটেন্যান্স মোড আপডেট করা যায়নি।');
        return;
      }
      notify(
        'success',
        nextEnabled ? 'মেইনটেন্যান্স মোড চালু করা হয়েছে।' : 'মেইনটেন্যান্স মোড বন্ধ করা হয়েছে।'
      );
      await loadSettings();
    } finally {
      setMaintBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#990000]" />
            সেটিংস ও নিরাপত্তা
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            পাসওয়ার্ড পরিবর্তন, টু-ফ্যাক্টর যাচাইকরণ (2FA), সেশন তথ্য এবং মেইনটেন্যান্স মোড।
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenMarketplaceDesign}
          className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
        >
          মার্কেটপ্লেস ডিজাইন খুলুন
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Password Change */}
        <form onSubmit={handlePasswordChange} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#990000]" />
            <h3 className="text-sm font-bold text-slate-900">নিজের পাসওয়ার্ড পরিবর্তন করুন</h3>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">বর্তমান পাসওয়ার্ড</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">নতুন পাসওয়ার্ড</label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="কমপক্ষে ৮ অক্ষর"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">নিশ্চিত করুন</label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={pwBusy}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {pwBusy ? 'পরিবর্তন হচ্ছে...' : 'পাসওয়ার্ড আপডেট করুন'}
          </button>
        </form>

        {/* Two-Factor Authentication */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#990000]" />
              <h3 className="text-sm font-bold text-slate-900">টু-ফ্যাক্টর যাচাইকরণ (2FA)</h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                settings?.twoFactor.enabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {settings?.twoFactor.enabled ? 'চালু' : 'বন্ধ'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Google Authenticator বা যেকোনো TOTP অ্যাপের মাধ্যমে অ্যাকাউন্টের অতিরিক্ত নিরাপত্তা নিশ্চিত করুন।
          </p>

          {settings?.twoFactor.enabled ? (
            <form onSubmit={handleDisable2fa} className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-semibold text-slate-600">
                2FA বন্ধ করতে বর্তমান পাসওয়ার্ড দিন
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  required
                  value={disablePw}
                  onChange={(e) => setDisablePw(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={twoFaBusy}
                  className="h-9 px-3.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              </div>
            </form>
          ) : setupSecret ? (
            <form onSubmit={handleEnable2fa} className="space-y-3 pt-2 border-t border-slate-100">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs">
                <div className="text-slate-500 mb-1">আপনার অথেনটিকেটর অ্যাপে এই কী-টি যোগ করুন:</div>
                <code className="font-mono text-xs font-bold text-slate-900 break-all">{setupSecret}</code>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="৬ সংখ্যার কোড"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={twoFaBusy}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  যাচাই ও চালু করুন
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              disabled={twoFaBusy || loading}
              onClick={handleStart2fa}
              className="h-9 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              2FA সেটআপ শুরু করুন
            </button>
          )}
        </div>

        {/* Maintenance Mode */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#990000]" />
              <h3 className="text-sm font-bold text-slate-900">মেইনটেন্যান্স মোড</h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                settings?.maintenance.enabled
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {settings?.maintenance.enabled ? 'চালু আছে' : 'সাইট স্বাভাবিক'}
            </span>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">ক্রেতাদের জন্য বার্তা (বাংলা)</label>
            <textarea
              rows={2}
              value={maintMsg}
              onChange={(e) => setMaintMsg(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <button
            type="button"
            disabled={maintBusy || loading}
            onClick={() => {
              const nextEnabled = !settings?.maintenance.enabled;
              setConfirmState({
                open: true,
                title: nextEnabled ? 'মেইনটেন্যান্স মোড চালু করুন' : 'মেইনটেন্যান্স মোড বন্ধ করুন',
                targetName: 'Zavora Express মার্কেটপ্লেস',
                description: nextEnabled
                  ? 'চালু করলে রক্ষণাবেক্ষণ বার্তা প্রদর্শিত হবে। অ্যাডমিন প্যানেল চালু থাকবে।'
                  : 'বন্ধ করলে সাইট পুনরায় সবার জন্য স্বাভাবিক অবস্থায় ফিরবে।',
                confirmLabel: nextEnabled ? 'চালু করুন' : 'বন্ধ করুন',
                tone: nextEnabled ? 'amber' : 'primary',
                onConfirm: async () => toggleMaintenance(nextEnabled),
              });
            }}
            className={`h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              settings?.maintenance.enabled
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
            }`}
          >
            {settings?.maintenance.enabled ? 'মেইনটেন্যান্স মোড বন্ধ করুন' : 'মেইনটেন্যান্স মোড চালু করুন'}
          </button>
        </div>

        {/* Active Session & Immutable Audit Note */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-[#990000]" />
            <h3 className="text-sm font-bold text-slate-900">বর্তমান সেশন তথ্য</h3>
          </div>
          {loading || !settings ? (
            <p className="text-xs text-slate-400">লোড হচ্ছে...</p>
          ) : (
            <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div>
                <span className="text-slate-400">ইমেইল:</span>{' '}
                <strong className="text-slate-900">{settings.currentSession.email}</strong>
              </div>
              <div>
                <span className="text-slate-400">ভূমিকা:</span>{' '}
                <strong className="text-slate-900">{getHumanRoleLabelBn(settings.currentSession.role)}</strong>
              </div>
              <div>
                <span className="text-slate-400">IP ঠিকানা:</span> {settings.currentSession.ipAddress}
              </div>
              <div className="truncate">
                <span className="text-slate-400">ব্রাউজার:</span> {settings.currentSession.userAgent}
              </div>
            </div>
          )}
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 flex items-start gap-2 text-xs text-emerald-900">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>
              সিস্টেম অডিট লগ সম্পূর্ণ অপরিবর্তনীয় — স্বয়ংক্রিয় ৭-দিনের ডিলিট স্থায়ীভাবে বন্ধ রয়েছে।
            </span>
          </div>
        </div>
      </div>

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
