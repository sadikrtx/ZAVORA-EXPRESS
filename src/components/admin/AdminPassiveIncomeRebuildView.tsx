import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Download,
  Eye,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_PASSIVE_INCOME_CHART,
  type PassiveIncomeBand,
  type PassiveIncomeChartConfig,
  type PassiveIncomeTeamMemberSafe,
} from '../../utils/businessRules';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminPassiveIncomeRebuildViewProps {
  token: string | null;
  canApprove: boolean;
  canEdit: boolean;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export const AdminPassiveIncomeRebuildView: React.FC<AdminPassiveIncomeRebuildViewProps> = ({
  token,
  canApprove,
  canEdit,
  onFeedback,
}) => {
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [savingChart, setSavingChart] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'RESELLERS' | 'HISTORY' | 'BANDS'>('RESELLERS');

  const [summary, setSummary] = useState({
    totalCommissionPaidBdt: 0,
    totalCommissionReversedBdt: 0,
    activeReferrersCount: 0,
    totalReferredMembersCount: 0,
    suspiciousGroupsCount: 0,
    totalResellersCount: 0,
    resellersWithCodeCount: 0,
    resellersWithoutCodeCount: 0,
    referralActivationRate: 0,
    sellerExcludedCount: 0,
  });
  const [bands, setBands] = useState<PassiveIncomeBand[]>(
    DEFAULT_PASSIVE_INCOME_CHART.bands.map((b) => ({ ...b }))
  );
  const [resellers, setResellers] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [suspiciousGroups, setSuspiciousGroups] = useState<
    Array<{ deviceId: string; count: number; shops: string[] }>
  >([]);

  const [search, setSearch] = useState('');
  const [commStatusFilter, setCommStatusFilter] = useState<'ALL' | 'CREDITED' | 'REVERSED' | 'CANCELLED_FRAUD'>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [teamModal, setTeamModal] = useState<{
    loading: boolean;
    user: any | null;
    levels: Record<1 | 2 | 3 | 4, PassiveIncomeTeamMemberSafe[]>;
    totalMembers: number;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/passive-income', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json?.error || 'প্যাসিভ ইনকাম তথ্য লোড করা যায়নি।');
        return;
      }
      if (json.summary) {
        setSummary((prev) => ({ ...prev, ...json.summary }));
      }
      if (Array.isArray(json.chart?.bands)) {
        setBands(json.chart.bands);
      }
      // Strictly exclude any seller even defensively on the client
      const onlyResellers = (Array.isArray(json.topEarners) ? json.topEarners : []).filter(
        (u: any) => String(u.role || '').toLowerCase() === 'reseller'
      );
      setResellers(onlyResellers);
      setCommissions(Array.isArray(json.commissions) ? json.commissions : []);
      setSuspiciousGroups(Array.isArray(json.suspiciousDeviceGroups) ? json.suspiciousDeviceGroups : []);
      setHasLoaded(true);
    } catch {
      onFeedback('error', 'সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [token, onFeedback]);

  const isInitialLoading = loading && !hasLoaded;

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleBandField = (
    idx: number,
    field: 'minBdt' | 'maxBdt' | 'level1Bdt' | 'level2Bdt' | 'level3Bdt' | 'level4Bdt',
    rawVal: string
  ) => {
    setSavedNotice(null);
    setBands((prev) =>
      prev.map((b, i) => {
        if (i !== idx) return b;
        if (field === 'maxBdt') {
          return { ...b, maxBdt: rawVal.trim() === '' ? null : Math.max(0, Math.round(Number(rawVal) || 0)) };
        }
        return { ...b, [field]: Math.max(0, Math.round(Number(rawVal) || 0)) };
      })
    );
  };

  const handleSaveBands = async () => {
    if (!token) return;
    setSavingChart(true);
    setSavedNotice(null);
    try {
      const chart: PassiveIncomeChartConfig = { bands };
      const res = await fetch('/api/admin/passive-income/chart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chart }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'কমিশন ব্যান্ড সংরক্ষণ করা যায়নি।');
      if (Array.isArray(json.chart?.bands)) setBands(json.chart.bands);
      const msg = 'কমিশন ব্যান্ড সংরক্ষিত হয়েছে — শুধুমাত্র ভবিষ্যৎ ডেলিভারি অর্ডারে প্রযোজ্য।';
      setSavedNotice(msg);
      onFeedback('success', msg);
    } catch (err: any) {
      onFeedback('error', err?.message || 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingChart(false);
    }
  };

  const handleViewTeam = async (uid: string) => {
    if (!token) return;
    setTeamModal({ loading: true, user: null, levels: { 1: [], 2: [], 3: [], 4: [] }, totalMembers: 0 });
    try {
      const res = await fetch(`/api/admin/passive-income/users/${encodeURIComponent(uid)}/team`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'টিম লোড করা যায়নি।');
      setTeamModal({
        loading: false,
        user: json.user,
        levels: json.team?.levels || { 1: [], 2: [], 3: [], 4: [] },
        totalMembers: Number(json.team?.totalTeamMembers || 0),
      });
    } catch (err: any) {
      onFeedback('error', err?.message || 'টিম লোড করা যায়নি।');
      setTeamModal(null);
    }
  };

  const handleCancelCommission = (row: any) => {
    setConfirmState({
      open: true,
      title: 'প্যাসিভ কমিশন বাতিল করুন',
      targetName: `অর্ডার #${row.orderNumber} • ${row.beneficiaryShopName} • ${formatBnMoney(row.amountBdt)}`,
      description: 'বাতিল করলে এই কমিশনটি লেজার থেকে রিভার্স হবে এবং ভবিষ্যতে পুনরায় ক্রেডিট হবে না।',
      confirmLabel: 'কমিশন বাতিল করুন',
      tone: 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'বাতিলের কারণ',
      reasonPlaceholder: 'যেমন: একই ডিভাইস থেকে সন্দেহজনক রেফারেল...',
      onConfirm: async (reason) => {
        const res = await fetch(`/api/admin/passive-income/commissions/${row.id}/cancel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'কমিশন বাতিল করা যায়নি।');
        onFeedback('success', `অর্ডার #${row.orderNumber} এর কমিশন বাতিল করা হয়েছে।`);
        await loadData();
      },
    });
  };

  const handleSuspendReseller = (earner: any) => {
    setConfirmState({
      open: true,
      title: 'রিসেলারের প্যাসিভ সুবিধা স্থগিত',
      targetName: `${earner.shopName} (${earner.fullName})`,
      description: 'সন্দেহজনক কার্যক্রমের কারণে এই রিসেলারের অ্যাকাউন্ট স্থগিত করতে চান?',
      confirmLabel: 'স্থগিত করুন',
      tone: 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'কারণ',
      reasonPlaceholder: 'স্থগিত করার কারণ লিখুন...',
      onConfirm: async (reason) => {
        const res = await fetch(`/api/admin/passive-income/users/${encodeURIComponent(earner.uid)}/suspend`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'স্থগিত করা যায়নি।');
        onFeedback('success', `${earner.shopName} স্থগিত করা হয়েছে।`);
        await loadData();
      },
    });
  };

  const filteredResellers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resellers;
    return resellers.filter((u) =>
      [u.shopName, u.fullName, u.referralCode].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [resellers, search]);

  const filteredCommissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return commissions.filter((c) => {
      if (commStatusFilter !== 'ALL' && c.status !== commStatusFilter) return false;
      if (q) {
        const hay = [c.orderNumber, c.beneficiaryShopName, c.orderOwnerShopName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [commissions, commStatusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [subTab, search, commStatusFilter]);

  const activeList = subTab === 'HISTORY' ? filteredCommissions : filteredResellers;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = activeList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-passive-commissions-${new Date().toISOString().slice(0, 10)}.csv`,
      ['অর্ডার নম্বর', 'সুবিধাভোগী রিসেলার', 'অর্ডারের দোকান', 'লেভেল', 'টাকা', 'স্ট্যাটাস', 'তারিখ'],
      filteredCommissions.map((c) => [
        c.orderNumber,
        c.beneficiaryShopName,
        c.orderOwnerShopName,
        `L${c.level}`,
        c.amountBdt,
        c.statusLabelBn || c.status,
        formatBnDate(c.createdAt),
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Honest Role Note */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">প্যাসিভ ইনকাম ও রেফারেল</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            শুধুমাত্র <strong>রিসেলার</strong> অ্যাকাউন্ট এখানে তালিকাভুক্ত — সেলার ({summary.sellerExcludedCount} জন) আলাদা রাখা হয়েছে।
          </p>
        </div>

        <div className="flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 self-start lg:self-auto">
          {(
            [
              { id: 'RESELLERS', label: 'রিসেলার টিম', count: resellers.length },
              { id: 'HISTORY', label: 'পেআউট ইতিহাস', count: commissions.length },
              { id: 'BANDS', label: 'কমিশন ব্যান্ড', count: null },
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

      {/* Honest Referral Activation & Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">রেফারেল সক্রিয় অবস্থা</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-20 bg-slate-200 rounded" />
              <div className="h-3 w-28 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-lg font-bold text-slate-900 tabular-nums mt-1">
                {hasLoaded ? `${summary.resellersWithCodeCount} / ${summary.totalResellersCount}` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {!hasLoaded
                  ? '—'
                  : summary.resellersWithCodeCount === 0
                  ? 'কোনো রিসেলারের কোড এখনো সক্রিয় হয়নি'
                  : `${summary.referralActivationRate}% রিসেলারের কোড সক্রিয়`}
              </p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-emerald-700">মোট কমিশন প্রদান</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-24 bg-slate-200 rounded" />
              <div className="h-3 w-20 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-lg font-bold text-emerald-700 tabular-nums mt-1">
                {hasLoaded ? formatBnMoney(summary.totalCommissionPaidBdt) : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                রিভার্স: {hasLoaded ? formatBnMoney(summary.totalCommissionReversedBdt) : '—'}
              </p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">রেফার করা সদস্য</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-12 bg-slate-200 rounded" />
              <div className="h-3 w-24 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p className="text-lg font-bold text-slate-900 tabular-nums mt-1">
                {hasLoaded ? summary.totalReferredMembersCount : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">শুধুমাত্র রিসেলার নেটওয়ার্ক</p>
            </>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold text-slate-500">একই ডিভাইস সতর্কতা</p>
          {isInitialLoading ? (
            <div className="mt-1.5 space-y-1.5 animate-pulse">
              <div className="h-6 w-16 bg-slate-200 rounded" />
              <div className="h-3 w-28 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              <p
                className={`text-lg font-bold tabular-nums mt-1 ${
                  !hasLoaded
                    ? 'text-slate-900'
                    : suspiciousGroups.length > 0
                    ? 'text-rose-700'
                    : 'text-emerald-700'
                }`}
              >
                {hasLoaded ? `${suspiciousGroups.length} টি গ্রুপ` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {!hasLoaded
                  ? '—'
                  : suspiciousGroups.length > 0
                  ? 'যাচাই প্রয়োজন'
                  : 'কোনো সন্দেহজনক সিগন্যাল নেই'}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Same-Device Fraud Flag Card */}
      {suspiciousGroups.length > 0 ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>সতর্কতা: একই ডিভাইস থেকে একাধিক অ্যাকাউন্ট শনাক্ত হয়েছে ({suspiciousGroups.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {suspiciousGroups.map((g, idx) => (
              <div key={idx} className="bg-white rounded-lg border border-rose-200 p-3 text-xs">
                <p className="font-mono font-bold text-rose-700">
                  ডিভাইস {g.deviceId} • {g.count} টি অ্যাকাউন্ট
                </p>
                <p className="text-slate-700 mt-1">{g.shops.join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-800 font-medium">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>একই ডিভাইস ফ্রড ফ্ল্যাগ: বর্তমানে কোনো সন্দেহজনক রেফারেল গ্রুপ নেই।</span>
        </div>
      )}

      {/* Sub-tab content */}
      {subTab === 'BANDS' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">৪-লেভেল কমিশন ব্যান্ড এডিটর</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                পরিবর্তনগুলো শুধুমাত্র ভবিষ্যৎ ডেলিভারি হওয়া অর্ডারে কার্যকর হবে।
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                disabled={savingChart}
                onClick={handleSaveBands}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingChart ? 'সংরক্ষণ হচ্ছে...' : 'কমিশন ব্যান্ড সংরক্ষণ'}</span>
              </button>
            )}
          </div>

          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
              {savedNotice}
            </div>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                  <th className="py-2.5 px-3">সর্বনিম্ন (৳)</th>
                  <th className="py-2.5 px-3">সর্বোচ্চ (৳)</th>
                  <th className="py-2.5 px-3">লেভেল ১ (৳)</th>
                  <th className="py-2.5 px-3">লেভেল ২ (৳)</th>
                  <th className="py-2.5 px-3">লেভেল ৩ (৳)</th>
                  <th className="py-2.5 px-3">লেভেল ৪ (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bands.map((b, idx) => (
                  <tr key={idx}>
                    {(['minBdt', 'maxBdt', 'level1Bdt', 'level2Bdt', 'level3Bdt', 'level4Bdt'] as const).map(
                      (field) => (
                        <td key={field} className="p-2">
                          <input
                            type="number"
                            disabled={!canEdit}
                            value={field === 'maxBdt' ? (b.maxBdt ?? '') : b[field]}
                            placeholder={field === 'maxBdt' ? 'সীমাহীন' : '0'}
                            onChange={(e) => handleBandField(idx, field, e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs tabular-nums bg-white disabled:bg-slate-50"
                          />
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-3 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  subTab === 'HISTORY'
                    ? 'অর্ডার নম্বর বা রিসেলার খুঁজুন...'
                    : 'রিসেলারের নাম, দোকান বা রেফারেল কোড...'
                }
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>

            {subTab === 'HISTORY' && (
              <select
                value={commStatusFilter}
                onChange={(e) => setCommStatusFilter(e.target.value as any)}
                className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              >
                <option value="ALL">সব স্ট্যাটাস</option>
                <option value="CREDITED">জমা হয়েছে</option>
                <option value="REVERSED">রিভার্স হয়েছে</option>
                <option value="CANCELLED_FRAUD">ফ্রড বাতিল</option>
              </select>
            )}

            <button
              type="button"
              onClick={loadData}
              className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>রিফ্রেশ</span>
            </button>

            {subTab === 'HISTORY' && (
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredCommissions.length === 0}
                className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            )}
          </div>

          {loading ? (
            <p className="p-10 text-center text-xs text-slate-500">লোড হচ্ছে...</p>
          ) : pageRows.length === 0 ? (
            <div className="p-6">
              <EmptyStateCard
                icon={subTab === 'HISTORY' ? TrendingUp : Users}
                title={
                  subTab === 'HISTORY'
                    ? 'কোনো প্যাসিভ ইনকাম পেআউট ইতিহাস নেই'
                    : 'কোনো রিসেলার পাওয়া যায়নি'
                }
                description={
                  subTab === 'HISTORY'
                    ? 'রেফারেল নেটওয়ার্কের অর্ডার ডেলিভারি হলে কমিশন পেআউট এখানে দেখা যাবে।'
                    : 'ফিল্টারের সাথে মিলিয়ে কোনো রিসেলার অ্যাকাউন্ট নেই।'
                }
              />
            </div>
          ) : subTab === 'RESELLERS' ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="py-3 px-4">রিসেলার ও দোকান</th>
                      <th className="py-3 px-3">রেফারেল কোড</th>
                      <th className="py-3 px-3 text-right">ডেলিভার্ড অর্ডার</th>
                      <th className="py-3 px-3 text-right">টিম সদস্য</th>
                      <th className="py-3 px-3 text-right">মোট আয়</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageRows.map((u: any) => (
                      <tr key={u.uid} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{u.shopName}</p>
                          <p className="text-[11px] text-slate-500">{u.fullName}</p>
                        </td>
                        <td className="py-3 px-3">
                          {u.referralCode ? (
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                              {u.referralCode}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">সক্রিয় হয়নি</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                          {u.deliveredOrdersCount || 0}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700">{u.teamSize || 0}</td>
                        <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-900">
                          {formatBnMoney(u.totalEarnedBdt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleViewTeam(u.uid)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>টিম</span>
                            </button>
                            {canApprove && (
                              <button
                                type="button"
                                onClick={() => handleSuspendReseller(u)}
                                className="h-8 px-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                                title="স্থগিত করুন"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={safePage}
                totalPages={totalPages}
                totalItems={activeList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="py-3 px-4">অর্ডার ও তারিখ</th>
                      <th className="py-3 px-3">সুবিধাভোগী</th>
                      <th className="py-3 px-3">লেভেল</th>
                      <th className="py-3 px-3 text-right">কমিশন</th>
                      <th className="py-3 px-3">স্ট্যাটাস</th>
                      <th className="py-3 px-4 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageRows.map((c: any) => (
                      <tr key={c.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <p className="font-mono font-semibold text-slate-900">#{c.orderNumber}</p>
                          <p className="text-[11px] text-slate-500">{formatBnDate(c.createdAt)}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900">{c.beneficiaryShopName}</p>
                          <p className="text-[11px] text-slate-500">অর্ডার: {c.orderOwnerShopName}</p>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700">লেভেল {c.level}</td>
                        <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-900">
                          {formatBnMoney(c.amountBdt)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              c.status === 'CREDITED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {c.statusLabelBn || c.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canApprove && c.status === 'CREDITED' && (
                            <button
                              type="button"
                              onClick={() => handleCancelCommission(c)}
                              className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>বাতিল</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={safePage}
                totalPages={totalPages}
                totalItems={activeList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      )}

      {/* Team Modal */}
      {teamModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTeamModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">৪-লেভেল রেফারেল টিম</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {teamModal.user?.fullName || ''} • মোট সদস্য: {teamModal.totalMembers}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamModal(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {teamModal.loading ? (
                <p className="text-xs text-slate-500 text-center py-8">লোড হচ্ছে...</p>
              ) : (
                ([1, 2, 3, 4] as const).map((lvl) => {
                  const members = teamModal.levels[lvl] || [];
                  return (
                    <div key={lvl} className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
                        লেভেল {lvl} ({members.length} জন)
                      </div>
                      {members.length === 0 ? (
                        <p className="p-3 text-xs text-slate-400">এই লেভেলে এখনো কোনো সদস্য নেই।</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {members.map((m) => (
                            <div key={m.uid} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                              <div>
                                <p className="font-semibold text-slate-900">{m.shopName || m.uid}</p>
                                <p className="text-[11px] text-slate-500">{m.status}</p>
                              </div>
                              <span className="text-[11px] text-slate-600 tabular-nums">
                                ডেলিভার্ড: {m.deliveredOrdersCount || 0}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
