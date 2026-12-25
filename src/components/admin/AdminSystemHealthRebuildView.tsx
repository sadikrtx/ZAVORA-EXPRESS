import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Search,
  Server,
  Sliders,
} from 'lucide-react';
import { formatBnDate } from './adminNavConfig';
import { ConfirmActionModal, ConfirmDialogState, EmptyStateCard } from './adminSharedUi';

interface SystemHealthPayload {
  checkedAt: string;
  database: { connected: boolean; latencyMs: number };
  runtime: {
    uptimeSeconds: number;
    nodeVersion: string;
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  counts: {
    users: number;
    sellers: number;
    resellers: number;
    customers: number;
    staff: number;
    stores: number;
    products: number;
    orders: number;
    auditLogs: number;
  };
  flags: { total: number; enabled: number; disabled: number };
  recentErrors: Array<{ id: number; action: string; details: string; actorEmail: string; createdAt?: string }>;
  envChecks: Array<{ key: string; labelBn: string; ok: boolean; fixBn: string }>;
}

interface AdminSystemHealthRebuildViewProps {
  token: string;
  features: any[];
  users: any[];
  canManageSubscriptions: boolean;
  onUpdateFeature: (key: string, payload: { globalEnabled?: boolean; allowedPlans?: string[] }) => Promise<void> | void;
  onApplyOverride: (payload: { key: string; uid: string; storeSlug: string; value: 'GRANT' | 'REVOKE' | 'CLEAR' }) => Promise<void> | void;
}

const PLAN_LABELS_BN: Record<string, string> = {
  plan_free: 'ফ্রি',
  plan_starter: 'স্টার্টার',
  plan_pro: 'প্রো',
  plan_vip: 'ভিআইপি',
};

function formatUptimeBn(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} দিন ${h} ঘণ্টা`;
  if (h > 0) return `${h} ঘণ্টা ${m} মিনিট`;
  return `${m} মিনিট ${s % 60} সেকেন্ড`;
}

export const AdminSystemHealthRebuildView: React.FC<AdminSystemHealthRebuildViewProps> = ({
  token,
  features,
  users,
  canManageSubscriptions,
  onUpdateFeature,
  onApplyOverride,
}) => {
  const [health, setHealth] = useState<SystemHealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [flagSearch, setFlagSearch] = useState('');
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Override state
  const [ovFeature, setOvFeature] = useState('');
  const [ovUid, setOvUid] = useState('');
  const [ovSlug, setOvSlug] = useState('');
  const [ovValue, setOvValue] = useState<'GRANT' | 'REVOKE' | 'CLEAR'>('GRANT');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('/api/admin/system-health', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সিস্টেম হেলথ তথ্য লোড করা যায়নি।');
      setHealth(json);
    } catch (err: any) {
      setErrorMsg(
        err?.name === 'AbortError'
          ? 'সার্ভার থেকে সাড়া পেতে বেশি সময় লাগছে।'
          : err?.message || 'সিস্টেম হেলথ লোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const realFeatures = useMemo(
    () =>
      (features || []).filter(
        (f) => !String(f.key || '').endsWith('_v1') && !String(f.key || '').startsWith('connector_')
      ),
    [features]
  );

  const filteredFeatures = useMemo(() => {
    const q = flagSearch.trim().toLowerCase();
    if (!q) return realFeatures;
    return realFeatures.filter(
      (f) =>
        String(f.nameBn || '').toLowerCase().includes(q) ||
        String(f.nameEn || '').toLowerCase().includes(q) ||
        String(f.descriptionBn || '').toLowerCase().includes(q)
    );
  }, [realFeatures, flagSearch]);

  const vendorOptions = useMemo(
    () =>
      (users || []).filter((u) => ['seller', 'reseller'].includes(String(u.role || '').toLowerCase())),
    [users]
  );

  useEffect(() => {
    if (!ovFeature && realFeatures.length > 0) setOvFeature(realFeatures[0].key);
    if (!ovUid && vendorOptions.length > 0) setOvUid(vendorOptions[0].uid);
  }, [ovFeature, ovUid, realFeatures, vendorOptions]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#990000]" />
            ফিচার ফ্ল্যাগ ও হেলথ
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            বাস্তব ডাটাবেস সংযোগ, সার্ভার আপটাইম, সাম্প্রতিক ত্রুটি ও মডিউল চালু/বন্ধ নিয়ন্ত্রণ।
          </p>
        </div>
        <button
          type="button"
          onClick={loadHealth}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {/* Real Runtime Health */}
      {errorMsg ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-3 text-xs text-rose-800">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={loadHealth}
            className="h-8 px-3 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              ডাটাবেস অবস্থা
            </div>
            <div className="text-base font-bold flex items-center gap-2">
              {loading ? (
                <span className="text-slate-400">যাচাই হচ্ছে...</span>
              ) : health?.database.connected ? (
                <span className="text-emerald-700">সচল ({health.database.latencyMs}ms)</span>
              ) : (
                <span className="text-rose-700">বিচ্ছিন্ন</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5" />
              সার্ভার আপটাইম
            </div>
            <div className="text-base font-bold text-slate-900">
              {loading || !health ? '—' : formatUptimeBn(health.runtime.uptimeSeconds)}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <div className="text-xs text-slate-500">মেমোরি ব্যবহার</div>
            <div className="text-base font-bold text-slate-900">
              {loading || !health ? '—' : `${health.runtime.heapUsedMb} / ${health.runtime.heapTotalMb} MB`}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              সক্রিয় ফিচার ফ্ল্যাগ
            </div>
            <div className="text-base font-bold text-slate-900">
              {realFeatures.filter((f) => f.globalEnabled).length} / {realFeatures.length}টি
            </div>
          </div>
        </div>
      )}

      {/* Env Readiness Checklist */}
      {health && health.envChecks.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">কনফিগারেশন প্রস্তুতি</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {health.envChecks.map((chk) => (
              <div
                key={chk.key}
                className={`rounded-lg border p-3 text-xs space-y-1 ${
                  chk.ok
                    ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {chk.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                  <span>{chk.labelBn}</span>
                </div>
                {!chk.ok && <p className="text-[11px] text-amber-800 leading-relaxed">{chk.fixBn}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Error Log Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">সাম্প্রতিক ত্রুটি ও ব্যর্থ প্রচেষ্টা</h3>
          <span className="text-[11px] text-slate-500">সর্বশেষ ২০০টি অডিট রেকর্ড থেকে</span>
        </div>
        {!health || health.recentErrors.length === 0 ? (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            সাম্প্রতিক লগে কোনো গুরুতর ত্রুটি বা ব্যর্থ কার্যক্রম পাওয়া যায়নি।
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {health.recentErrors.map((ev) => (
              <div key={ev.id} className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-rose-800 break-words">{ev.details}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{ev.actorEmail}</div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {ev.createdAt ? formatBnDate(ev.createdAt) : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feature Flags */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">প্ল্যাটফর্ম ফিচার ফ্ল্যাগ</h3>
            <p className="text-xs text-slate-500">যেকোনো মডিউল গ্লোবালি চালু/বন্ধ করার আগে নিশ্চিতকরণ চাওয়া হবে।</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={flagSearch}
              onChange={(e) => setFlagSearch(e.target.value)}
              placeholder="ফিচার খুঁজুন..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>

        {filteredFeatures.length === 0 ? (
          <EmptyStateCard title="কোনো ফিচার পাওয়া যায়নি" description="আপনার সার্চের সাথে কোনো ফিচার ফ্ল্যাগ মেলেনি।" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFeatures.map((f) => {
              let allowedPlans: string[] = [];
              try {
                allowedPlans = JSON.parse(f.allowedPlans || '[]');
              } catch {
                allowedPlans = [];
              }
              return (
                <div key={f.key} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900">{f.nameBn || f.nameEn}</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{f.descriptionBn || f.descriptionEn}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: f.globalEnabled ? 'ফিচার বন্ধ করুন' : 'ফিচার চালু করুন',
                          targetName: f.nameBn || f.nameEn,
                          description: f.globalEnabled
                            ? `বন্ধ করলে পুরো প্ল্যাটফর্মে "${f.nameBn || f.nameEn}" সাময়িকভাবে নিষ্ক্রিয় থাকবে।`
                            : `চালু করলে অনুমোদিত প্ল্যানের ব্যবহারকারীরা "${f.nameBn || f.nameEn}" ব্যবহার করতে পারবেন।`,
                          confirmLabel: f.globalEnabled ? 'বন্ধ নিশ্চিত করুন' : 'চালু নিশ্চিত করুন',
                          tone: f.globalEnabled ? 'danger' : 'primary',
                          onConfirm: async () => {
                            await onUpdateFeature(f.key, { globalEnabled: !f.globalEnabled });
                          },
                        })
                      }
                      className={`h-8 px-3 rounded-lg text-xs font-semibold shrink-0 border cursor-pointer ${
                        f.globalEnabled
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {f.globalEnabled ? 'চালু' : 'বন্ধ'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500 mr-1">প্ল্যান অ্যাক্সেস:</span>
                    {['plan_free', 'plan_starter', 'plan_pro', 'plan_vip'].map((pl) => {
                      const active = allowedPlans.includes(pl);
                      return (
                        <button
                          key={pl}
                          type="button"
                          onClick={() => {
                            const nextPlans = active
                              ? allowedPlans.filter((x) => x !== pl)
                              : [...allowedPlans, pl];
                            onUpdateFeature(f.key, { allowedPlans: nextPlans });
                          }}
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {PLAN_LABELS_BN[pl]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Individual Override */}
      {canManageSubscriptions && realFeatures.length > 0 && vendorOptions.length > 0 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!ovFeature || !ovUid) return;
            await onApplyOverride({ key: ovFeature, uid: ovUid, storeSlug: ovSlug.trim(), value: ovValue });
            setOvSlug('');
          }}
          className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900">নির্দিষ্ট সেলার বা রিসেলারের জন্য বিশেষ ফিচার অ্যাক্সেস</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">ফিচার</label>
              <select
                value={ovFeature}
                onChange={(e) => setOvFeature(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
              >
                {realFeatures.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.nameBn || f.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">বিক্রেতা</label>
              <select
                value={ovUid}
                onChange={(e) => setOvUid(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
              >
                {vendorOptions.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName || u.email} ({u.role === 'seller' ? 'সেলার' : 'রিসেলার'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">স্টোর স্লাগ (ঐচ্ছিক)</label>
              <input
                type="text"
                value={ovSlug}
                onChange={(e) => setOvSlug(e.target.value)}
                placeholder="উদাহরণ: my-store"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">সিদ্ধান্ত</label>
              <select
                value={ovValue}
                onChange={(e) => setOvValue(e.target.value as 'GRANT' | 'REVOKE' | 'CLEAR')}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="GRANT">বিশেষ অনুমতি দিন</option>
                <option value="REVOKE">অ্যাক্সেস বন্ধ করুন</option>
                <option value="CLEAR">প্ল্যান ডিফল্টে ফিরুন</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold cursor-pointer"
            >
              সংরক্ষণ করুন
            </button>
          </div>
        </form>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
