import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { DEFAULT_WALLET_SETTINGS, sanitizeWalletSettingsConfig } from '../../utils/businessRules';
import { formatBnDate, formatBnMoney, getHumanPlanLabelBn } from './adminNavConfig';
import {
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminPackagesCommissionViewProps {
  token: string;
  onNavigateIntegrations: () => void;
  onRefreshConsole: () => Promise<void> | void;
  onFeedback: (type: 'success' | 'error', text: string) => void;
  users?: any[];
}

function getTargetRoleLabelBn(role?: string | null): string {
  const r = String(role || 'ALL').toUpperCase();
  if (r === 'SELLER') return 'শুধু সেলার';
  if (r === 'RESELLER') return 'শুধু রিসেলার';
  return 'সেলার ও রিসেলার';
}

function getPurchaseStatusMetaBn(status?: string | null): { label: string; classes: string } {
  const s = String(status || '').toUpperCase();
  if (s === 'PAID') return { label: 'পরিশোধিত', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (s === 'PENDING') return { label: 'অপেক্ষমাণ', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
  if (s === 'CANCELLED') return { label: 'বাতিল', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
  return { label: 'অজানা', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
}

export const AdminPackagesCommissionView: React.FC<AdminPackagesCommissionViewProps> = ({
  token,
  onNavigateIntegrations,
  onRefreshConsole,
  onFeedback,
  users = [],
}) => {
  const [subTab, setSubTab] = useState<'PLANS' | 'COMMISSION' | 'PAYMENTS'>('PLANS');
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const [planDrafts, setPlanDrafts] = useState<Record<string, any>>({});
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [revenue, setRevenue] = useState({
    totalRevenueBdt: 0,
    monthRevenueBdt: 0,
    paidCount: 0,
    pendingCount: 0,
    manualCount: 0,
    cancelledCount: 0,
  });
  const [payverifyConfigured, setPayverifyConfigured] = useState(false);
  const [payverifyInfo, setPayverifyInfo] = useState<any>({});
  const [webhookLogs, setWebhookLogs] = useState<any[]>([]);

  // Commission rules (future-only) from wallet-settings
  const [walletSettings, setWalletSettings] = useState<any>(DEFAULT_WALLET_SETTINGS);
  const [sellerCommPct, setSellerCommPct] = useState('');
  const [minWithdrawBdt, setMinWithdrawBdt] = useState('');
  const [withdrawTimingText, setWithdrawTimingText] = useState('');
  const [savingComm, setSavingComm] = useState(false);

  // Filters for payments
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'CANCELLED'>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  // Manual activation modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manUid, setManUid] = useState('');
  const [manPlanId, setManPlanId] = useState('plan_starter');
  const [manDays, setManDays] = useState('30');
  const [manReason, setManReason] = useState('');
  const [manBusy, setManBusy] = useState(false);

  // Create custom plan modal (empty fields, NO fake pre-fills!)
  const [createOpen, setCreateOpen] = useState(false);
  const [newNameBn, setNewNameBn] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newOwnLimit, setNewOwnLimit] = useState('');
  const [newImportLimit, setNewImportLimit] = useState('');
  const [newCommPct, setNewCommPct] = useState('');
  const [creatingPlan, setCreatingPlan] = useState(false);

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
      const [pkgRes, wsRes] = await Promise.all([
        fetch('/api/admin/packages/overview', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/wallet-settings', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const pkgJson = await pkgRes.json().catch(() => ({}));
      if (!pkgRes.ok) throw new Error(pkgJson?.error || 'প্যাকেজ তথ্য লোড করা যায়নি।');

      const list = Array.isArray(pkgJson.plans) ? pkgJson.plans : [];
      setPlans(list);
      const drafts: Record<string, any> = {};
      for (const p of list) {
        drafts[p.id] = { ...p };
      }
      setPlanDrafts(drafts);
      setPurchases(Array.isArray(pkgJson.purchases) ? pkgJson.purchases : []);
      if (pkgJson.revenue) setRevenue(pkgJson.revenue);
      const configured = Boolean(pkgJson.payverifyConfigured ?? pkgJson.payverify?.isConfigured);
      setPayverifyConfigured(configured);
      setPayverifyInfo(pkgJson.payverify || {});
      setWebhookLogs(Array.isArray(pkgJson.webhookLogs) ? pkgJson.webhookLogs : []);

      if (wsRes.ok) {
        const wsJson = await wsRes.json().catch(() => ({}));
        const cfg = sanitizeWalletSettingsConfig(wsJson?.walletSettings || DEFAULT_WALLET_SETTINGS);
        setWalletSettings(cfg);
        setSellerCommPct(String(cfg.sellerCommissionPercent ?? 0));
        setMinWithdrawBdt(String(cfg.minWithdrawBdt ?? 0));
        setWithdrawTimingText(cfg.withdrawTimingTextBn || '');
      }
      setHasLoaded(true);
    } catch (err: any) {
      onFeedback('error', err?.message || 'তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [token, onFeedback]);

  const isInitialLoading = loading && !hasLoaded;

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const totalVendorSubs = useMemo(
    () => plans.reduce((s, p) => s + Number(p.subscriberCounts?.vendorCount || 0), 0),
    [plans]
  );
  const starterSubs = useMemo(() => {
    const st = plans.find((p) => String(p.id).toLowerCase().includes('starter'));
    return Number(st?.subscriberCounts?.vendorCount || 0);
  }, [plans]);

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
    try {
      const res = await fetch(`/api/admin/packages/${planId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          nameBn: d.nameBn,
          nameEn: d.nameEn,
          targetRole: d.targetRole || 'ALL',
          monthlyPriceBdt: Number(d.monthlyPriceBdt) || 0,
          durationDays: Number(d.durationDays) || 30,
          maxOwnProducts: Number(d.maxOwnProducts) || 0,
          maxImportedProducts: Number(d.maxImportedProducts) || 0,
          maxStores: Number(d.maxStores) || 1,
          commissionRatePercent: Number(d.commissionRatePercent) || 0,
          gracePeriodDays: Number(d.gracePeriodDays) || 0,
          allowCustomDomain: Boolean(d.allowCustomDomain),
          isActive: Boolean(d.isActive),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সংরক্ষণ করা যায়নি।');
      onFeedback('success', `"${d.nameBn || getHumanPlanLabelBn(planId)}" প্যাকেজ সংরক্ষিত হয়েছে।`);
      await loadAll();
      await onRefreshConsole();
    } catch (err: any) {
      onFeedback('error', err?.message || 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingPlanId(null);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameBn.trim() || !newNameEn.trim()) {
      onFeedback('error', 'বাংলা ও ইংরেজি নাম উভয়ই দিন।');
      return;
    }
    setCreatingPlan(true);
    try {
      const res = await fetch('/api/admin/plans', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          nameBn: newNameBn.trim(),
          nameEn: newNameEn.trim(),
          monthlyPriceBdt: Math.max(0, Number(newPrice) || 0),
          maxOwnProducts: Math.max(0, Number(newOwnLimit) || 0),
          maxImportedProducts: Math.max(0, Number(newImportLimit) || 0),
          commissionRatePercent: Math.max(0, Math.min(100, Number(newCommPct) || 0)),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'প্যাকেজ তৈরি করা যায়নি।');
      onFeedback('success', 'নতুন প্যাকেজ তৈরি হয়েছে।');
      setCreateOpen(false);
      setNewNameBn('');
      setNewNameEn('');
      setNewPrice('');
      setNewOwnLimit('');
      setNewImportLimit('');
      setNewCommPct('');
      await loadAll();
    } catch (err: any) {
      onFeedback('error', err?.message || 'প্যাকেজ তৈরি ব্যর্থ।');
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleSaveCommissionRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingComm(true);
    try {
      const nextCfg = {
        ...walletSettings,
        sellerCommissionPercent: Math.max(0, Math.min(100, Number(sellerCommPct) || 0)),
        minWithdrawBdt: Math.max(0, Math.round(Number(minWithdrawBdt) || 0)),
        withdrawTimingTextBn: withdrawTimingText.trim(),
      };
      const res = await fetch('/api/admin/wallet-settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ walletSettings: nextCfg }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'কমিশন নিয়ম সংরক্ষণ করা যায়নি।');
      onFeedback('success', 'কমিশন ও উত্তোলন নিয়ম সংরক্ষিত হয়েছে (ভবিষ্যৎ অর্ডারে প্রযোজ্য)।');
      await loadAll();
      await onRefreshConsole();
    } catch (err: any) {
      onFeedback('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingComm(false);
    }
  };

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manUid.trim() || manReason.trim().length < 5) {
      onFeedback('error', 'ব্যবহারকারী নির্বাচন করুন ও কমপক্ষে ৫ অক্ষরের কারণ লিখুন।');
      return;
    }
    setManBusy(true);
    try {
      const res = await fetch('/api/admin/packages/manual-activate', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          userUid: manUid.trim(),
          planId: manPlanId,
          durationDays: Math.max(1, Number(manDays) || 30),
          reason: manReason.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সক্রিয় করা যায়নি।');
      onFeedback('success', 'প্যাকেজ ম্যানুয়ালি সক্রিয় করা হয়েছে।');
      setManualOpen(false);
      setManUid('');
      setManReason('');
      await loadAll();
      await onRefreshConsole();
    } catch (err: any) {
      onFeedback('error', err?.message || 'সক্রিয় করা যায়নি।');
    } finally {
      setManBusy(false);
    }
  };

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter((p) => {
      if (statusFilter !== 'ALL' && String(p.status).toUpperCase() !== statusFilter) return false;
      if (q) {
        const hay = [p.invoiceNumber, p.userName, p.userEmail, p.planNameBn]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [purchases, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPurchases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagePurchases = filteredPurchases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const vendorUsers = useMemo(
    () =>
      (users || []).filter((u) => {
        const r = String(u.role || '').toLowerCase();
        return r === 'seller' || r === 'reseller';
      }),
    [users]
  );

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-package-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ইনভয়েস', 'ব্যবহারকারী', 'প্যাকেজ', 'টাকা', 'মাধ্যম', 'স্ট্যাটাস', 'তারিখ'],
      filteredPurchases.map((p) => [
        p.invoiceNumber,
        p.userName,
        p.planNameBn || getHumanPlanLabelBn(p.planId),
        p.amountBdt,
        p.paymentMethod === 'ADMIN_MANUAL' ? 'ম্যানুয়াল' : 'PayVerify',
        getPurchaseStatusMetaBn(p.status).label,
        formatBnDate(p.createdAt),
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Unified Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">প্যাকেজ ও কমিশন</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            সেলার ও রিসেলার প্ল্যান, বাস্তব সাবস্ক্রাইবার সংখ্যা, পেমেন্ট যাচাই এবং কমিশন নিয়ম — সব এক জায়গায়।
          </p>
        </div>

        <div className="flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 self-start lg:self-auto">
          {(
            [
              { id: 'PLANS', label: 'প্যাকেজসমূহ', count: plans.length },
              { id: 'COMMISSION', label: 'কমিশন নিয়ম', count: null },
              { id: 'PAYMENTS', label: 'পেমেন্ট ও কেনাকাটা', count: purchases.length },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                subTab === t.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{t.label}</span>
              {t.count !== null &&
                (isInitialLoading ? (
                  <span className="inline-block w-4 h-3.5 rounded bg-slate-200 animate-pulse" />
                ) : (
                  <span className="tabular-nums">({hasLoaded ? t.count : '—'})</span>
                ))}
            </button>
          ))}
        </div>
      </div>

      {/* Honest PayVerify Status Banner */}
      {payverifyConfigured ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>PayVerify সক্রিয় ও কনফিগার করা আছে ({payverifyInfo.apiBaseUrl || 'https://payverify.bd'})।</span>
          </div>
          <button
            type="button"
            onClick={onNavigateIntegrations}
            className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer self-start"
          >
            <span>ইন্টিগ্রেশন দেখুন</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-bold">PayVerify এখনো কনফিগার করা হয়নি</p>
              <p className="text-amber-800 mt-0.5">
                স্বয়ংক্রিয় প্যাকেজ পেমেন্ট চালু করতে ইন্টিগ্রেশন প্যানেলে API কী ও Webhook Secret সেট করুন।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateIntegrations}
            className="h-9 px-3.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <span>সেটআপ করতে যান</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Real KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">মোট প্যাকেজ আয় (বাস্তব)</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-24 bg-slate-200 rounded" />
              <div className="h-3 w-20 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {hasLoaded ? formatBnMoney(revenue.totalRevenueBdt) : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                এই মাস: {hasLoaded ? formatBnMoney(revenue.monthRevenueBdt) : '—'}
              </p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">সেলার ও রিসেলার সাবস্ক্রাইবার</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-16 bg-slate-200 rounded" />
              <div className="h-3 w-24 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {hasLoaded ? `${totalVendorSubs} জন` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                স্টার্টার প্ল্যানে: {hasLoaded ? `${starterSubs} জন` : '—'}
              </p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-emerald-700">সফল পেমেন্ট</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-12 bg-slate-200 rounded" />
              <div className="h-3 w-20 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
                {hasLoaded ? revenue.paidCount : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ম্যানুয়াল: {hasLoaded ? revenue.manualCount : '—'}
              </p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-amber-700">অপেক্ষমাণ পেমেন্ট</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-12 bg-slate-200 rounded" />
              <div className="h-3 w-16 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-xl font-bold text-amber-700 tabular-nums mt-1">
                {hasLoaded ? revenue.pendingCount : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                বাতিল: {hasLoaded ? revenue.cancelledCount : '—'}
              </p>
            </>
          )}
        </div>
      </div>

      {isInitialLoading ? (
        <div
          aria-label="প্যাকেজ তথ্য লোড হচ্ছে"
          className="grid grid-cols-1 xl:grid-cols-2 gap-4"
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 animate-pulse"
            >
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-9 bg-slate-100 rounded-lg" />
                <div className="h-9 bg-slate-100 rounded-lg" />
                <div className="h-9 bg-slate-100 rounded-lg" />
                <div className="h-9 bg-slate-100 rounded-lg" />
              </div>
              <div className="h-9 bg-slate-100 rounded-lg w-28 ml-auto" />
            </div>
          ))}
        </div>
      ) : subTab === 'PLANS' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">সেলার ও রিসেলার প্ল্যান এডিটর</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadAll}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>রিফ্রেশ</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন প্ল্যান</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {plans.map((plan) => {
              const d = planDrafts[plan.id] || plan;
              const sc = plan.subscriberCounts || {
                sellerCount: 0,
                resellerCount: 0,
                vendorCount: 0,
                totalCount: 0,
              };
              return (
                <div
                  key={plan.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-base font-bold text-slate-900">
                          {d.nameBn || getHumanPlanLabelBn(plan.id)}
                        </h4>
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                          {getTargetRoleLabelBn(d.targetRole)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        সাবস্ক্রাইবার:{' '}
                        <strong className="text-slate-900 tabular-nums">{sc.vendorCount}</strong> জন
                        {' '}(সেলার: {sc.sellerCount}, রিসেলার: {sc.resellerCount})
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(d.isActive)}
                        onChange={(e) => updateDraft(plan.id, 'isActive', e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>সক্রিয়</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">প্ল্যানের নাম (বাংলা)</label>
                      <input
                        type="text"
                        value={d.nameBn || ''}
                        onChange={(e) => updateDraft(plan.id, 'nameBn', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">প্রযোজ্য ভূমিকা</label>
                      <select
                        value={d.targetRole || 'ALL'}
                        onChange={(e) => updateDraft(plan.id, 'targetRole', e.target.value)}
                        className="w-full h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="ALL">সেলার ও রিসেলার</option>
                        <option value="SELLER">শুধু সেলার</option>
                        <option value="RESELLER">শুধু রিসেলার</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">মূল্য (৳)</label>
                      <input
                        type="number"
                        min="0"
                        value={d.monthlyPriceBdt ?? 0}
                        onChange={(e) => updateDraft(plan.id, 'monthlyPriceBdt', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">মেয়াদ (দিন)</label>
                      <input
                        type="number"
                        min="1"
                        value={d.durationDays ?? 30}
                        onChange={(e) => updateDraft(plan.id, 'durationDays', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">নিজস্ব পণ্য সীমা</label>
                      <input
                        type="number"
                        min="0"
                        value={d.maxOwnProducts ?? 0}
                        onChange={(e) => updateDraft(plan.id, 'maxOwnProducts', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">ইমপোর্ট পণ্য সীমা</label>
                      <input
                        type="number"
                        min="0"
                        value={d.maxImportedProducts ?? 0}
                        onChange={(e) => updateDraft(plan.id, 'maxImportedProducts', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">স্টোর সীমা</label>
                      <input
                        type="number"
                        min="1"
                        value={d.maxStores ?? 1}
                        onChange={(e) => updateDraft(plan.id, 'maxStores', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">কমিশন (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={d.commissionRatePercent ?? 0}
                        onChange={(e) => updateDraft(plan.id, 'commissionRatePercent', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">গ্রেস পিরিয়ড (দিন)</label>
                      <input
                        type="number"
                        min="0"
                        value={d.gracePeriodDays ?? 0}
                        onChange={(e) => updateDraft(plan.id, 'gracePeriodDays', e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(d.allowCustomDomain)}
                        onChange={(e) => updateDraft(plan.id, 'allowCustomDomain', e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>কাস্টম ডোমেইন সুবিধা</span>
                    </label>
                    <button
                      type="button"
                      disabled={savingPlanId === plan.id}
                      onClick={() => handleSavePlan(plan.id)}
                      className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingPlanId === plan.id ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : subTab === 'COMMISSION' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 font-medium">
            কমিশন নিয়মের যেকোনো পরিবর্তন <strong>শুধুমাত্র ভবিষ্যৎ অর্ডারে</strong> কার্যকর হবে। পূর্ববর্তী সম্পন্ন অর্ডারের হিসাব পরিবর্তিত হবে না।
          </div>
          <form
            onSubmit={handleSaveCommissionRules}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 max-w-2xl"
          >
            <h3 className="text-sm font-bold text-slate-900">প্ল্যাটফর্ম কমিশন ও উত্তোলন নিয়ম</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">ডিফল্ট সেলার কমিশন (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={sellerCommPct}
                  onChange={(e) => setSellerCommPct(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">সর্বনিম্ন উত্তোলন পরিমাণ (৳)</label>
                <input
                  type="number"
                  min="0"
                  value={minWithdrawBdt}
                  onChange={(e) => setMinWithdrawBdt(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-800">পেআউট সময়সূচি বার্তা</label>
                <input
                  type="text"
                  value={withdrawTimingText}
                  onChange={(e) => setWithdrawTimingText(e.target.value)}
                  placeholder="যেমন: প্রতি ২৪–৪৮ ঘণ্টার মধ্যে উত্তোলন সম্পন্ন হয়"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingComm}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingComm ? 'সংরক্ষণ হচ্ছে...' : 'নিয়ম সংরক্ষণ করুন'}</span>
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
              প্যাকেজভিত্তিক কমিশন হার
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {plans.map((p) => (
                <div key={p.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{p.nameBn || getHumanPlanLabelBn(p.id)}</p>
                    <p className="text-[11px] text-slate-500">{getTargetRoleLabelBn(p.targetRole)}</p>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">{p.commissionRatePercent ?? 0}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ইনভয়েস নম্বর, নাম বা ইমেইল খুঁজুন..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">সব স্ট্যাটাস</option>
              <option value="PAID">পরিশোধিত</option>
              <option value="PENDING">অপেক্ষমাণ</option>
              <option value="CANCELLED">বাতিল</option>
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredPurchases.length === 0}
              className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="h-10 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>ম্যানুয়াল সক্রিয়</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {pagePurchases.length === 0 ? (
              <div className="p-6">
                <EmptyStateCard
                  icon={CreditCard}
                  title="কোনো প্যাকেজ পেমেন্ট রেকর্ড নেই"
                  description="প্যাকেজ কেনাকাটা বা ম্যানুয়াল অ্যাক্টিভেশন করলে সেটি এখানে দেখাবে।"
                  actionLabel="ম্যানুয়াল প্যাকেজ সক্রিয় করুন"
                  onAction={() => setManualOpen(true)}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                        <th className="py-3 px-4">ইনভয়েস ও তারিখ</th>
                        <th className="py-3 px-3">ব্যবহারকারী</th>
                        <th className="py-3 px-3">প্যাকেজ</th>
                        <th className="py-3 px-3 text-right">পরিমাণ</th>
                        <th className="py-3 px-3">মাধ্যম</th>
                        <th className="py-3 px-4">স্ট্যাটাস</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagePurchases.map((p) => {
                        const st = getPurchaseStatusMetaBn(p.status);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4">
                              <p className="font-mono font-semibold text-slate-900">{p.invoiceNumber}</p>
                              <p className="text-[11px] text-slate-500">{formatBnDate(p.createdAt)}</p>
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-slate-900">{p.userName}</p>
                              <p className="text-[11px] text-slate-500">{p.userEmail}</p>
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-800">
                              {p.planNameBn || getHumanPlanLabelBn(p.planId)}
                            </td>
                            <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-900">
                              {formatBnMoney(p.amountBdt)}
                            </td>
                            <td className="py-3 px-3 text-slate-700">
                              {p.paymentMethod === 'ADMIN_MANUAL' ? 'ম্যানুয়াল' : 'PayVerify'}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${st.classes}`}>
                                {st.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={filteredPurchases.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>

          {webhookLogs.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
                PayVerify ওয়েবহুক লগ ({webhookLogs.length})
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {webhookLogs.slice(0, 15).map((l: any) => (
                  <div key={l.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-700">{l.invoiceNumber || '—'}</span>
                    <span className="text-slate-600">{l.reason || l.eventType}</span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      {l.verified ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Plan Activate Modal */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !manBusy && setManualOpen(false)}
        >
          <form
            onSubmit={handleManualActivate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">ম্যানুয়াল প্যাকেজ সক্রিয়</h3>
              <button type="button" onClick={() => setManualOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-800">ব্যবহারকারী *</label>
                <select
                  value={manUid}
                  onChange={(e) => setManUid(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  <option value="">নির্বাচন করুন...</option>
                  {vendorUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.fullName} ({String(u.role).toLowerCase() === 'seller' ? 'সেলার' : 'রিসেলার'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">প্যাকেজ *</label>
                  <select
                    value={manPlanId}
                    onChange={(e) => setManPlanId(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameBn || getHumanPlanLabelBn(p.id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">মেয়াদ (দিন)</label>
                  <input
                    type="number"
                    min="1"
                    value={manDays}
                    onChange={(e) => setManDays(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800">কারণ *</label>
                <textarea
                  rows={2}
                  value={manReason}
                  onChange={(e) => setManReason(e.target.value)}
                  placeholder="অডিট লগের জন্য কারণ লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setManualOpen(false)} className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                বাতিল
              </button>
              <button type="submit" disabled={manBusy} className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                {manBusy ? 'সক্রিয় হচ্ছে...' : 'সক্রিয় করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create New Plan Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !creatingPlan && setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreatePlan}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">নতুন প্যাকেজ তৈরি</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-800">নাম (বাংলা) *</label>
                <input type="text" value={newNameBn} onChange={(e) => setNewNameBn(e.target.value)} placeholder="যেমন: বিজনেস প্ল্যান" className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800">নাম (ইংরেজি) *</label>
                <input type="text" value={newNameEn} onChange={(e) => setNewNameEn(e.target.value)} placeholder="e.g. Business" className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">মূল্য (৳)</label>
                  <input type="number" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="মূল্য..." className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">কমিশন (%)</label>
                  <input type="number" min="0" max="100" value={newCommPct} onChange={(e) => setNewCommPct(e.target.value)} placeholder="কমিশন..." className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">নিজস্ব পণ্য সীমা</label>
                  <input type="number" min="0" value={newOwnLimit} onChange={(e) => setNewOwnLimit(e.target.value)} placeholder="সীমা..." className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">ইমপোর্ট পণ্য সীমা</label>
                  <input type="number" min="0" value={newImportLimit} onChange={(e) => setNewImportLimit(e.target.value)} placeholder="সীমা..." className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm" />
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
                বাতিল
              </button>
              <button type="submit" disabled={creatingPlan} className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                {creatingPlan ? 'তৈরি হচ্ছে...' : 'তৈরি করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
