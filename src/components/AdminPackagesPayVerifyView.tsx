import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crown,
  CreditCard,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Save,
  Loader2,
  ShieldCheck,
  Copy,
  X,
  UserPlus,
  Clock,
} from 'lucide-react';

interface AdminPackagesPayVerifyViewProps {
  token: string;
}

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const AdminPackagesPayVerifyView: React.FC<AdminPackagesPayVerifyViewProps> = ({ token }) => {
  const [subTab, setSubTab] = useState<'packages' | 'purchases' | 'payverify'>('packages');
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [revenue, setRevenue] = useState({
    totalRevenueBdt: 0,
    monthRevenueBdt: 0,
    paidCount: 0,
    pendingCount: 0,
    manualCount: 0,
    cancelledCount: 0,
  });
  const [payverify, setPayverify] = useState<any>({});
  const [webhookLogs, setWebhookLogs] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Plan edit drafts keyed by id
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
  const [planDrafts, setPlanDrafts] = useState<Record<string, any>>({});

  // Manual activate form
  const [manUid, setManUid] = useState('');
  const [manPlanId, setManPlanId] = useState('plan_pro');
  const [manDays, setManDays] = useState('30');
  const [manReason, setManReason] = useState('');
  const [activatingMan, setActivatingMan] = useState(false);

  // PayVerify settings form
  const [pvUrl, setPvUrl] = useState('https://payverify.bd');
  const [pvApiKey, setPvApiKey] = useState('');
  const [pvWebhookSecret, setPvWebhookSecret] = useState('');
  const [pvEnabled, setPvEnabled] = useState(false);
  const [pvSandbox, setPvSandbox] = useState(false);
  const [savingPv, setSavingPv] = useState(false);
  const [testingPv, setTestingPv] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/packages/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'তথ্য লোড করা যায়নি।');
      const list = Array.isArray(data.plans) ? data.plans : [];
      setPlans(list);
      const drafts: Record<string, any> = {};
      for (const p of list) {
        drafts[p.id] = {
          ...p,
          featuresText: Array.isArray(p.features) ? p.features.join('\n') : '',
        };
      }
      setPlanDrafts(drafts);
      setPurchases(Array.isArray(data.purchases) ? data.purchases : []);
      if (data.revenue) setRevenue(data.revenue);
      if (data.payverify) {
        setPayverify(data.payverify);
        setPvUrl(data.payverify.apiBaseUrl || 'https://payverify.bd');
        setPvEnabled(Boolean(data.payverify.isEnabled));
        setPvSandbox(Boolean(data.payverify.sandboxMode));
      }
      setWebhookLogs(Array.isArray(data.webhookLogs) ? data.webhookLogs : []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateDraft = (planId: string, field: string, value: any) => {
    setPlanDrafts((prev) => ({
      ...prev,
      [planId]: { ...prev[planId], [field]: value },
    }));
  };

  const handleSavePlan = async (planId: string) => {
    const d = planDrafts[planId];
    if (!d) return;
    setSavingPlanId(planId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/packages/${planId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          nameEn: d.nameEn,
          nameBn: d.nameBn,
          monthlyPriceBdt: Number(d.monthlyPriceBdt),
          durationDays: Number(d.durationDays),
          maxOwnProducts: Number(d.maxOwnProducts),
          maxImportedProducts: Number(d.maxImportedProducts),
          commissionRatePercent: Number(d.commissionRatePercent),
          gracePeriodDays: Number(d.gracePeriodDays),
          allowCustomDomain: Boolean(d.allowCustomDomain),
          isActive: Boolean(d.isActive),
          sortOrder: Number(d.sortOrder),
          targetRole: d.targetRole,
          features: String(d.featuresText || '')
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'সংরক্ষণ করা যায়নি।');
      setFeedback({ type: 'success', text: `"${d.nameBn}" প্যাকেজ সফলভাবে আপডেট হয়েছে।` });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সংরক্ষণ করা যায়নি।' });
    } finally {
      setSavingPlanId(null);
    }
  };

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!manUid.trim() || manReason.trim().length < 5) {
      setFeedback({ type: 'error', text: 'ইউজার UID এবং কমপক্ষে ৫ অক্ষরের কারণ লিখুন।' });
      return;
    }
    setActivatingMan(true);
    try {
      const res = await fetch('/api/admin/packages/manual-activate', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          userUid: manUid.trim(),
          planId: manPlanId,
          durationDays: Number(manDays) || 30,
          reason: manReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'ম্যানুয়াল অ্যাক্টিভেশন ব্যর্থ।');
      setManUid('');
      setManReason('');
      setFeedback({ type: 'success', text: 'প্যাকেজ ম্যানুয়ালি সক্রিয় করা হয়েছে ও অডিট লগে সংরক্ষিত হয়েছে।' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'ম্যানুয়াল অ্যাক্টিভেশন ব্যর্থ।' });
    } finally {
      setActivatingMan(false);
    }
  };

  const handleSavePayverify = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPv(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/payverify/settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          apiBaseUrl: pvUrl.trim(),
          storeApiKey: pvApiKey.trim() || undefined,
          webhookSecret: pvWebhookSecret.trim() || undefined,
          isEnabled: pvEnabled,
          sandboxMode: pvSandbox,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'PayVerify সেটিংস সংরক্ষণ করা যায়নি।');
      setPvApiKey('');
      setPvWebhookSecret('');
      setFeedback({ type: 'success', text: 'PayVerify সেটিংস এনক্রিপ্ট করে সংরক্ষিত হয়েছে।' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSavingPv(false);
    }
  };

  const handleTestPayverify = async () => {
    setTestingPv(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/payverify/test', {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      setFeedback({ type: data?.ok ? 'success' : 'error', text: data?.message || 'পরীক্ষা সম্পন্ন।' });
      await loadAll();
    } catch {
      setFeedback({ type: 'error', text: 'সংযোগ পরীক্ষা করা যায়নি।' });
    } finally {
      setTestingPv(false);
    }
  };

  const handleRunSweep = async () => {
    setSweeping(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/packages/run-lifecycle-sweep', {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'যাচাই ব্যর্থ হয়েছে।');
      setFeedback({
        type: 'success',
        text: `মেয়াদ যাচাই সম্পন্ন: রিমাইন্ডার ${data.remindersSent}, গ্রেস ${data.graceEntered}, ডাউনগ্রেড ${data.downgradedCount}, হাইড পণ্য ${data.hiddenProductsCount}।`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'যাচাই ব্যর্থ।' });
    } finally {
      setSweeping(false);
    }
  };

  const webhookUrl = `${window.location.origin}/api/webhooks/payverify`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#990000]" />
            প্যাকেজ ও PayVerify পেমেন্ট
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            প্যাকেজ সীমা এডিট, আসল আয়/ক্রয় তালিকা, ম্যানুয়াল অ্যাক্টিভেশন এবং PayVerify গেটওয়ে কনফিগার করুন।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={sweeping}
            onClick={handleRunSweep}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            {sweeping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
            মেয়াদ যাচাই চালান
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Revenue KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'মোট আয়', value: `৳${revenue.totalRevenueBdt.toLocaleString('en-US')}`, tone: 'text-slate-900' },
          { label: 'এই মাসের আয়', value: `৳${revenue.monthRevenueBdt.toLocaleString('en-US')}`, tone: 'text-emerald-700' },
          { label: 'পরিশোধিত', value: revenue.paidCount, tone: 'text-emerald-700' },
          { label: 'অপেক্ষমাণ', value: revenue.pendingCount, tone: 'text-amber-700' },
          { label: 'ম্যানুয়াল', value: revenue.manualCount, tone: 'text-blue-700' },
          { label: 'বাতিল', value: revenue.cancelledCount, tone: 'text-slate-600' },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
            <div className={`text-xl font-bold mt-0.5 ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'packages' as const, label: 'প্যাকেজ এডিটর' },
          { id: 'purchases' as const, label: `ক্রয় ও ম্যানুয়াল (${purchases.length})` },
          { id: 'payverify' as const, label: 'PayVerify সেটিংস' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
              subTab === t.id
                ? 'bg-[#990000] text-white border-[#990000]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PACKAGE EDITOR */}
      {subTab === 'packages' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {plans.map((p) => {
            const d = planDrafts[p.id];
            if (!d) return null;
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{d.nameBn}</h3>
                    <span className="font-mono text-[11px] text-slate-400">{p.id}</span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(d.isActive)}
                      onChange={(e) => updateDraft(p.id, 'isActive', e.target.checked)}
                      className="w-4 h-4 accent-[#990000]"
                    />
                    সক্রিয়
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">নাম (BN)</label>
                    <input type="text" value={d.nameBn || ''} onChange={(e) => updateDraft(p.id, 'nameBn', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">নাম (EN)</label>
                    <input type="text" value={d.nameEn || ''} onChange={(e) => updateDraft(p.id, 'nameEn', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">মূল্য (৳)</label>
                    <input type="number" min={0} value={d.monthlyPriceBdt} onChange={(e) => updateDraft(p.id, 'monthlyPriceBdt', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">মেয়াদ (দিন)</label>
                    <input type="number" min={1} value={d.durationDays} onChange={(e) => updateDraft(p.id, 'durationDays', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">নিজস্ব প্রোডাক্ট</label>
                    <input type="number" min={0} value={d.maxOwnProducts} onChange={(e) => updateDraft(p.id, 'maxOwnProducts', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">ইমপোর্ট/রিসেল</label>
                    <input type="number" min={0} value={d.maxImportedProducts} onChange={(e) => updateDraft(p.id, 'maxImportedProducts', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">কমিশন (%)</label>
                    <input type="number" min={0} max={100} value={d.commissionRatePercent} onChange={(e) => updateDraft(p.id, 'commissionRatePercent', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">গ্রেস (দিন)</label>
                    <input type="number" min={0} value={d.gracePeriodDays} onChange={(e) => updateDraft(p.id, 'gracePeriodDays', e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">রোল</label>
                    <select value={d.targetRole || 'ALL'} onChange={(e) => updateDraft(p.id, 'targetRole', e.target.value)} className="w-full h-9 px-2 rounded-lg border border-slate-300 bg-white">
                      <option value="ALL">সবাই</option>
                      <option value="SELLER">শুধু Seller</option>
                      <option value="RESELLER">শুধু Reseller</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(d.allowCustomDomain)}
                      onChange={(e) => updateDraft(p.id, 'allowCustomDomain', e.target.checked)}
                      className="w-4 h-4 accent-[#990000]"
                    />
                    কাস্টম ডোমেইন অনুমোদিত
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Sort Order:</span>
                    <input
                      type="number"
                      value={d.sortOrder ?? 0}
                      onChange={(e) => updateDraft(p.id, 'sortOrder', e.target.value)}
                      className="w-16 h-8 px-2 rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ফিচার তালিকা (প্রতি লাইনে একটি)</label>
                  <textarea
                    rows={3}
                    value={d.featuresText || ''}
                    onChange={(e) => updateDraft(p.id, 'featuresText', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingPlanId === p.id}
                  onClick={() => handleSavePlan(p.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {savingPlanId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  সংরক্ষণ করুন
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: PURCHASES & MANUAL ACTIVATION */}
      {subTab === 'purchases' && (
        <div className="space-y-5">
          <form onSubmit={handleManualActivate} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#990000]" />
              ম্যানুয়াল প্যাকেজ অ্যাক্টিভেশন / এক্সটেন্ড (অডিট লগে সংরক্ষিত)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">User UID *</label>
                <input type="text" value={manUid} onChange={(e) => setManUid(e.target.value)} placeholder="usr_..." className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">প্যাকেজ *</label>
                <select value={manPlanId} onChange={(e) => setManPlanId(e.target.value)} className="w-full h-9 px-2 rounded-lg border border-slate-300 bg-white">
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.nameBn} (৳{p.monthlyPriceBdt})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">দিন সংখ্যা</label>
                <input type="number" min={1} value={manDays} onChange={(e) => setManDays(e.target.value)} className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">কারণ *</label>
                <input type="text" value={manReason} onChange={(e) => setManReason(e.target.value)} placeholder="যেমন: ব্যাংক ট্রান্সফার যাচাইকৃত" className="w-full h-9 px-2.5 rounded-lg border border-slate-300" />
              </div>
            </div>
            <button
              type="submit"
              disabled={activatingMan}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60"
            >
              {activatingMan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              ম্যানুয়ালি সক্রিয় / এক্সটেন্ড করুন
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">প্যাকেজ ক্রয়ের তালিকা</h3>
            {purchases.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">এখনো কোনো ক্রয়ের রেকর্ড নেই।</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">ইনভয়েস</th>
                      <th className="py-2 pr-3 font-semibold">ইউজার</th>
                      <th className="py-2 pr-3 font-semibold">প্যাকেজ</th>
                      <th className="py-2 pr-3 font-semibold">টাকা</th>
                      <th className="py-2 pr-3 font-semibold">পদ্ধতি</th>
                      <th className="py-2 pr-3 font-semibold">স্ট্যাটাস</th>
                      <th className="py-2 font-semibold">তারিখ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono text-slate-700">{p.invoiceNumber}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-slate-900">{p.userName}</div>
                          <div className="text-[11px] text-slate-400">{p.userUid}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-800">{p.planNameBn}</td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">৳{Number(p.amountBdt || 0).toLocaleString('en-US')}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{p.paymentProvider || p.paymentMethod}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              p.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : p.status === 'PENDING'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-slate-500">{formatDateTime(p.paidAt || p.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PAYVERIFY SETTINGS & WEBHOOK LOG */}
      {subTab === 'payverify' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleSavePayverify} className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 h-fit">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#990000]" />
              PayVerify গেটওয়ে কনফিগারেশন
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              API কী এবং Webhook Secret সার্ভারে এনক্রিপ্টেড থাকে এবং কখনোই সম্পূর্ণ দেখানো হয় না।
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">PayVerify Base URL</label>
              <input type="url" value={pvUrl} onChange={(e) => setPvUrl(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store API Key {payverify.storeApiKeyMasked ? `(সংরক্ষিত: ${payverify.storeApiKeyMasked})` : ''}
              </label>
              <input
                type="password"
                autoComplete="off"
                value={pvApiKey}
                onChange={(e) => setPvApiKey(e.target.value)}
                placeholder="পরিবর্তন করতে নতুন API কী লিখুন"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Webhook Secret {payverify.webhookSecretMasked ? `(সংরক্ষিত: ${payverify.webhookSecretMasked})` : ''}
              </label>
              <input
                type="password"
                autoComplete="off"
                value={pvWebhookSecret}
                onChange={(e) => setPvWebhookSecret(e.target.value)}
                placeholder="HMAC-SHA256 যাচাইয়ের জন্য Webhook Secret"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pvEnabled} onChange={(e) => setPvEnabled(e.target.checked)} className="w-4 h-4 accent-[#990000]" />
                গেটওয়ে চালু
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={pvSandbox} onChange={(e) => setPvSandbox(e.target.checked)} className="w-4 h-4 accent-[#990000]" />
                Sandbox মোড
              </label>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
              <div className="text-[11px] font-semibold text-slate-600">Webhook URL (PayVerify ড্যাশবোর্ডে বসান):</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-[11px] break-all text-slate-800">{webhookUrl}</code>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(webhookUrl).catch(() => {})}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {payverify.lastTestMessage && (
              <div className={`text-xs rounded-lg p-2.5 border ${payverify.lastTestOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                সর্বশেষ পরীক্ষা: {payverify.lastTestMessage}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={savingPv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingPv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                সেটিংস সংরক্ষণ করুন
              </button>
              <button
                type="button"
                disabled={testingPv}
                onClick={handleTestPayverify}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
              >
                {testingPv ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                সংযোগ পরীক্ষা করুন
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Webhook যাচাই লগ ({webhookLogs.length})</h3>
            {webhookLogs.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">এখনো কোনো ওয়েবহুক কল আসেনি।</div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {webhookLogs.map((l) => (
                  <div key={l.id} className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-800">{l.invoiceNumber || '—'}</span>
                      <span className={l.verified ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {l.verified ? 'VERIFIED' : 'REJECTED'} • {l.eventType}
                      </span>
                    </div>
                    <div className="text-slate-600">{l.reason || ''}</div>
                    <div className="text-[11px] text-slate-400">{formatDateTime(l.createdAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
