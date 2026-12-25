import React, { useEffect, useState, useCallback } from 'react';
import {
  Palette,
  FileText,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Save,
  ExternalLink,
  ShieldCheck,
  Database,
  Loader2,
  Tag,
} from 'lucide-react';

interface BrandSettingsData {
  brandName: string;
  brandNameBn: string;
  taglineEn: string;
  taglineBn: string;
  logoUrl: string;
  faviconUrl: string;
  hotline: string;
  whatsapp: string;
  email: string;
  address: string;
  facebookUrl: string;
  youtubeUrl: string;
  telegramUrl: string;
  smsSenderId: string;
}

interface PolicyPageItem {
  slug: string;
  titleBn: string;
  titleEn: string;
  contentBn: string;
  updatedAt?: string;
}

interface CleanupReviewItem {
  id: number;
  entityType: string;
  entityId: string;
  label: string;
  reasonBn: string;
  tag: string;
  status: string;
  decidedAt?: string | null;
}

interface RealStats {
  users: number;
  stores: number;
  products: number;
  publishedProducts: number;
  orders: number;
  categories: number;
  externalSources: number;
  pendingCleanup: number;
}

interface ConfigHealthCheck {
  key: string;
  labelBn: string;
  ok: boolean;
  warningBn: string;
  fixGuidanceBn?: string;
  noteBn?: string;
}

interface AdminBrandPoliciesCleanupViewProps {
  token: string;
}

const ENTITY_TYPE_BN: Record<string, string> = {
  order: 'অর্ডার',
  user: 'ব্যবহারকারী',
  product: 'প্রোডাক্ট',
  external_source: 'বাইরের সোর্স',
};

export const AdminBrandPoliciesCleanupView: React.FC<AdminBrandPoliciesCleanupViewProps> = ({
  token,
}) => {
  const [subTab, setSubTab] = useState<'BRAND' | 'POLICIES' | 'CLEANUP'>('CLEANUP');
  const [loading, setLoading] = useState(true);
  const [savingBrand, setSavingBrand] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [actingId, setActingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [brand, setBrand] = useState<BrandSettingsData>({
    brandName: 'ZAVORA Express',
    brandNameBn: 'জাভোরা এক্সপ্রেস',
    taglineEn: '',
    taglineBn: '',
    logoUrl: '',
    faviconUrl: '/favicon.svg',
    hotline: '',
    whatsapp: '',
    email: '',
    address: '',
    facebookUrl: '',
    youtubeUrl: '',
    telegramUrl: '',
    smsSenderId: 'ZAVORA',
  });
  const [policies, setPolicies] = useState<PolicyPageItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('privacy');
  const [cleanupQueue, setCleanupQueue] = useState<CleanupReviewItem[]>([]);
  const [stats, setStats] = useState<RealStats | null>(null);
  const [configChecks, setConfigChecks] = useState<ConfigHealthCheck[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [res, healthRes] = await Promise.all([
        fetch('/api/admin/brand-policies-cleanup', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/admin/config-health', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'তথ্য লোড করা যায়নি।');
      if (data.brand) setBrand({ ...brand, ...data.brand });
      if (Array.isArray(data.policies)) {
        setPolicies(data.policies);
        if (data.policies.length > 0 && !data.policies.some((p: PolicyPageItem) => p.slug === selectedSlug)) {
          setSelectedSlug(data.policies[0].slug);
        }
      }
      if (Array.isArray(data.cleanupQueue)) setCleanupQueue(data.cleanupQueue);
      if (data.stats) setStats(data.stats);
      if (healthRes.ok) {
        const hData = await healthRes.json();
        if (Array.isArray(hData.checks)) setConfigChecks(hData.checks);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'ডাটা লোড করতে সমস্যা হয়েছে।' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/brand', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(brand),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ব্র্যান্ড সেটিংস সেভ করা যায়নি।');
      if (data.brand) setBrand({ ...brand, ...data.brand });
      setFeedback({ type: 'success', text: 'ব্র্যান্ড তথ্য সফলভাবে সংরক্ষণ করা হয়েছে।' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সেভ করতে সমস্যা হয়েছে।' });
    } finally {
      setSavingBrand(false);
    }
  };

  const activePolicy = policies.find((p) => p.slug === selectedSlug) || null;

  const updatePolicyField = (field: keyof PolicyPageItem, value: string) => {
    setPolicies((prev) =>
      prev.map((p) => (p.slug === selectedSlug ? { ...p, [field]: value } : p))
    );
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePolicy) return;
    setSavingPolicy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/policies/${encodeURIComponent(activePolicy.slug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          titleBn: activePolicy.titleBn,
          titleEn: activePolicy.titleEn,
          contentBn: activePolicy.contentBn,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'নীতিমালা সেভ করা যায়নি।');
      setPolicies((prev) =>
        prev.map((p) => (p.slug === activePolicy.slug ? { ...p, ...data.policy } : p))
      );
      setFeedback({ type: 'success', text: `"${activePolicy.titleBn}" সফলভাবে আপডেট হয়েছে।` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'নীতিমালা সেভ করতে সমস্যা হয়েছে।' });
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleCleanupDecision = async (id: number, decision: 'KEEP' | 'TEST' | 'DELETE') => {
    setActingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/cleanup-review/${id}/decide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'সিদ্ধান্ত সংরক্ষণ করা যায়নি।');
      setConfirmDeleteId(null);
      setFeedback({
        type: 'success',
        text:
          decision === 'DELETE'
            ? 'নির্বাচিত আইটেমটি স্থায়ীভাবে মুছে ফেলা হয়েছে।'
            : decision === 'TEST'
            ? 'আইটেমটি TEST হিসেবে চিহ্নিত করে সংরক্ষণ করা হয়েছে।'
            : 'আইটেমটি নিরাপদে রাখা হয়েছে।',
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'কাজটি সম্পন্ন করা যায়নি।' });
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#111827]">
            ব্র্যান্ড, নীতিমালা ও পরিষ্কার পর্যালোচনা
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            একই ব্র্যান্ড সেটিংস, বাংলা নীতিমালা, SEO সাইটম্যাপ ও সন্দেহজনক ডেমো/TEST ডেটার মালিকানা সিদ্ধান্ত।
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Production Config Fail-Safe Status */}
      {configChecks.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#111827]">প্রোডাকশন কনফিগারেশন স্ট্যাটাস</h3>
            {configChecks.some((c) => !c.ok) ? (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                {configChecks.filter((c) => !c.ok).length}টি সেটিংস বাকি
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                সব প্রস্তুত
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {configChecks.map((chk) => (
              <div
                key={chk.key}
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  chk.ok
                    ? 'bg-emerald-50/40 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {chk.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                  <span>{chk.labelBn}</span>
                </div>
                {!chk.ok && chk.warningBn && (
                  <p className="text-[11px] text-amber-800 leading-snug">{chk.warningBn}</p>
                )}
                {!chk.ok && chk.fixGuidanceBn && (
                  <p className="text-[11px] font-medium text-amber-950 bg-amber-100/70 rounded-lg px-2 py-1 leading-snug">
                    সমাধান: {chk.fixGuidanceBn}
                  </p>
                )}
                {chk.ok && chk.noteBn && (
                  <p className="text-[11px] text-slate-600 leading-snug">{chk.noteBn}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real Database Counts (Consistency Check) */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'মোট অ্যাকাউন্ট', value: stats.users },
            { label: 'স্টোর সংখ্যা', value: stats.stores },
            { label: 'পাবলিশড প্রোডাক্ট', value: `${stats.publishedProducts} / ${stats.products}` },
            { label: 'মোট অর্ডার', value: stats.orders },
            { label: 'সক্রিয় ক্যাটাগরি', value: stats.categories },
            { label: 'বাইরের সোর্স', value: stats.externalSources },
            { label: 'পর্যালোচনা বাকি', value: stats.pendingCleanup },
            { label: 'নীতিমালা পেজ', value: policies.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-slate-200 rounded-xl p-4"
            >
              <div className="text-xs text-slate-500">{stat.label}</div>
              <div className="text-lg font-bold text-[#111827] mt-1">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'CLEANUP' as const,
            label: `পরিষ্কার পর্যালোচনা (${stats?.pendingCleanup ?? 0})`,
            icon: <Database className="w-4 h-4" />,
          },
          {
            id: 'BRAND' as const,
            label: 'ব্র্যান্ড ও SEO',
            icon: <Palette className="w-4 h-4" />,
          },
          {
            id: 'POLICIES' as const,
            label: 'নীতিমালা পেজসমূহ',
            icon: <FileText className="w-4 h-4" />,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#990000] text-white border-[#990000]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#990000]" />
          লোড হচ্ছে...
        </div>
      ) : (
        <>
          {/* TAB 1: CLEANUP REVIEW QUEUE */}
          {subTab === 'CLEANUP' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
                <ShieldCheck className="w-5 h-5 text-[#990000] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold text-[#111827]">পরিষ্কার পর্যালোচনা তালিকা</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    সন্দেহজনক বা TEST হিসেবে চিহ্নিত রেকর্ডগুলো স্বয়ংক্রিয়ভাবে মোছা হয়নি। আপনার সিদ্ধান্তে রাখুন, TEST চিহ্ন দিন, অথবা নিশ্চিত করে মুছুন।
                  </p>
                </div>
              </div>

              {cleanupQueue.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  পর্যালোচনার জন্য কোনো রেকর্ড নেই।
                </div>
              ) : (
                <div className="space-y-3">
                  {cleanupQueue.map((item) => {
                    const isPending = item.status === 'PENDING';
                    const isConfirming = confirmDeleteId === item.id;
                    const busy = actingId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {ENTITY_TYPE_BN[item.entityType] || item.entityType}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                item.tag === 'TEST'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {item.tag}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                item.status === 'PENDING'
                                  ? 'bg-slate-900 text-white'
                                  : item.status === 'DELETED'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {item.status === 'PENDING'
                                ? 'সিদ্ধান্ত বাকি'
                                : item.status === 'DELETED'
                                ? 'মুছে ফেলা হয়েছে'
                                : 'সংরক্ষিত'}
                            </span>
                          </div>
                          <div className="font-semibold text-sm text-[#111827] break-words">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500">{item.reasonBn}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            ID: {item.entityId}
                          </div>
                        </div>

                        {isPending && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isConfirming ? (
                              <>
                                <span className="text-xs text-rose-700 font-semibold">
                                  স্থায়ীভাবে মুছবেন?
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleCleanupDecision(item.id, 'DELETE')}
                                  className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                                >
                                  হ্যাঁ, মুছুন
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                                >
                                  বাতিল
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleCleanupDecision(item.id, 'KEEP')}
                                  className="px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                                >
                                  রাখুন
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleCleanupDecision(item.id, 'TEST')}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                                >
                                  <Tag className="w-3.5 h-3.5" />
                                  TEST চিহ্ন দিন
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  মুছুন
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BRAND SETTINGS & SEO */}
          {subTab === 'BRAND' && (
            <form onSubmit={handleSaveBrand} className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <h3 className="text-base font-bold text-[#111827] border-b border-slate-100 pb-3">
                  একক ব্র্যান্ড সেটিংস (ZAVORA)
                </h3>

                {(!brand.hotline.trim() || !brand.email.trim() || !brand.address.trim()) && (
                  <div
                    role="alert"
                    data-testid="brand-contact-missing-warning"
                    className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                  >
                    ফুটারে যোগাযোগের তথ্য দেখাতে হটলাইন/ইমেইল/ঠিকানা সেট করুন
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">ব্র্যান্ড নাম (English) *</span>
                    <input
                      type="text"
                      required
                      value={brand.brandName}
                      onChange={(e) => setBrand({ ...brand, brandName: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">ব্র্যান্ড নাম (বাংলা) *</span>
                    <input
                      type="text"
                      required
                      value={brand.brandNameBn}
                      onChange={(e) => setBrand({ ...brand, brandNameBn: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">ট্যাগলাইন (English)</span>
                    <input
                      type="text"
                      value={brand.taglineEn}
                      onChange={(e) => setBrand({ ...brand, taglineEn: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">ট্যাগলাইন (বাংলা)</span>
                    <input
                      type="text"
                      value={brand.taglineBn}
                      onChange={(e) => setBrand({ ...brand, taglineBn: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">হটলাইন নম্বর</span>
                    <input
                      type="text"
                      value={brand.hotline}
                      onChange={(e) => setBrand({ ...brand, hotline: e.target.value })}
                      placeholder="01XXXXXXXXX"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">WhatsApp নম্বর</span>
                    <input
                      type="text"
                      value={brand.whatsapp}
                      onChange={(e) => setBrand({ ...brand, whatsapp: e.target.value })}
                      placeholder="8801XXXXXXXXX"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">সাপোর্ট ইমেইল</span>
                    <input
                      type="email"
                      value={brand.email}
                      onChange={(e) => setBrand({ ...brand, email: e.target.value })}
                      placeholder="support@yourdomain.com"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">SMS Sender ID</span>
                    <input
                      type="text"
                      value={brand.smsSenderId}
                      onChange={(e) => setBrand({ ...brand, smsSenderId: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm sm:col-span-2">
                    <span className="font-medium text-slate-700">অফিসের ঠিকানা</span>
                    <input
                      type="text"
                      value={brand.address}
                      onChange={(e) => setBrand({ ...brand, address: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">লোগো URL (ঐচ্ছিক)</span>
                    <input
                      type="text"
                      value={brand.logoUrl}
                      onChange={(e) => setBrand({ ...brand, logoUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">Favicon URL</span>
                    <input
                      type="text"
                      value={brand.faviconUrl}
                      onChange={(e) => setBrand({ ...brand, faviconUrl: e.target.value })}
                      placeholder="/favicon.svg"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">Facebook URL</span>
                    <input
                      type="text"
                      value={brand.facebookUrl}
                      onChange={(e) => setBrand({ ...brand, facebookUrl: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">YouTube URL</span>
                    <input
                      type="text"
                      value={brand.youtubeUrl}
                      onChange={(e) => setBrand({ ...brand, youtubeUrl: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap gap-3 text-xs">
                    <a
                      href="/sitemap.xml"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#990000] font-semibold hover:underline"
                    >
                      sitemap.xml <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="/robots.txt"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#990000] font-semibold hover:underline"
                    >
                      robots.txt <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <button
                    type="submit"
                    disabled={savingBrand}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#990000] text-white text-sm font-semibold hover:bg-[#7f0000] disabled:opacity-50 cursor-pointer"
                  >
                    {savingBrand ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    সেভ করুন
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: POLICY EDITOR */}
          {subTab === 'POLICIES' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
                {policies.map((pol) => (
                  <button
                    key={pol.slug}
                    type="button"
                    onClick={() => setSelectedSlug(pol.slug)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                      selectedSlug === pol.slug
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {pol.titleBn}
                  </button>
                ))}
              </div>

              {activePolicy ? (
                <form onSubmit={handleSavePolicy} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1.5 text-sm">
                      <span className="font-medium text-slate-700">শিরোনাম (বাংলা) *</span>
                      <input
                        type="text"
                        required
                        value={activePolicy.titleBn}
                        onChange={(e) => updatePolicyField('titleBn', e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                      />
                    </label>
                    <label className="space-y-1.5 text-sm">
                      <span className="font-medium text-slate-700">Title (English)</span>
                      <input
                        type="text"
                        value={activePolicy.titleEn}
                        onChange={(e) => updatePolicyField('titleEn', e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-slate-700">নীতিমালার বিবরণ (বাংলা) *</span>
                    <textarea
                      required
                      rows={12}
                      value={activePolicy.contentBn}
                      onChange={(e) => updatePolicyField('contentBn', e.target.value)}
                      className="w-full p-3.5 rounded-lg border border-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <a
                      href={`/policy/${encodeURIComponent(activePolicy.slug)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#990000] hover:underline"
                    >
                      পাবলিক পেজ দেখুন <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="submit"
                      disabled={savingPolicy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#990000] text-white text-sm font-semibold hover:bg-[#7f0000] disabled:opacity-50 cursor-pointer"
                    >
                      {savingPolicy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      নীতিমালা সেভ করুন
                    </button>
                  </div>
                </form>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  কোনো নীতিমালা পাওয়া যায়নি।
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
