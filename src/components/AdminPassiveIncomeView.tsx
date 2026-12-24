import React, { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp,
  Users,
  ShieldAlert,
  Save,
  RotateCcw,
  RefreshCw,
  Eye,
  Ban,
  XCircle,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  DEFAULT_PASSIVE_INCOME_CHART,
  type PassiveIncomeBand,
  type PassiveIncomeChartConfig,
  type PassiveIncomeTeamMemberSafe,
} from '../utils/businessRules';

interface AdminPassiveIncomeViewProps {
  token: string | null;
  canApprove: boolean;
  canEdit: boolean;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

interface AdminEarner {
  uid: string;
  fullName: string;
  shopName: string;
  role: string;
  accountStatus: string;
  referralCode: string | null;
  referredByUid: string | null;
  deliveredOrdersCount: number;
  teamSize: number;
  totalEarnedBdt: number;
  commissionsCount: number;
  passiveFraudNote: string | null;
}

interface AdminCommissionRow {
  id: number;
  orderId: number;
  orderNumber: string;
  beneficiaryUid: string;
  beneficiaryShopName: string;
  orderOwnerShopName: string;
  level: number;
  orderSubtotalBdt: number;
  bandLabel: string;
  amountBdt: number;
  status: string;
  statusLabelBn: string;
  cancelReason: string | null;
  createdAt: string;
}

export const AdminPassiveIncomeView: React.FC<AdminPassiveIncomeViewProps> = ({
  token,
  canApprove,
  canEdit,
  onFeedback,
}) => {
  const [loading, setLoading] = useState(true);
  const [savingChart, setSavingChart] = useState(false);
  const [summary, setSummary] = useState({
    totalCommissionPaidBdt: 0,
    totalCommissionReversedBdt: 0,
    activeReferrersCount: 0,
    totalReferredMembersCount: 0,
    suspiciousGroupsCount: 0,
  });
  const [bands, setBands] = useState<PassiveIncomeBand[]>(
    DEFAULT_PASSIVE_INCOME_CHART.bands.map((b) => ({ ...b }))
  );
  const [topEarners, setTopEarners] = useState<AdminEarner[]>([]);
  const [commissions, setCommissions] = useState<AdminCommissionRow[]>([]);
  const [suspiciousGroups, setSuspiciousGroups] = useState<
    Array<{ deviceId: string; count: number; shops: string[] }>
  >([]);
  const [commFilter, setCommFilter] = useState<'ALL' | 'CREDITED' | 'REVERSED' | 'CANCELLED_FRAUD'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Team modal state
  const [teamModal, setTeamModal] = useState<{
    loading: boolean;
    user: any | null;
    levels: Record<1 | 2 | 3 | 4, PassiveIncomeTeamMemberSafe[]>;
    totalMembers: number;
  } | null>(null);

  // Confirm cancel commission modal
  const [cancelTarget, setCancelTarget] = useState<AdminCommissionRow | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  // Confirm suspend user modal
  const [suspendTarget, setSuspendTarget] = useState<AdminEarner | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendSubmitting, setSuspendSubmitting] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/passive-income', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data?.error || 'প্যাসিভ ইনকাম তথ্য লোড করা যায়নি।');
      } else {
        setSummary(data.summary);
        setBands(data.chart?.bands || DEFAULT_PASSIVE_INCOME_CHART.bands);
        setTopEarners(data.topEarners || []);
        setCommissions(data.commissions || []);
        setSuspiciousGroups(data.suspiciousDeviceGroups || []);
      }
    } catch {
      onFeedback('error', 'সার্ভারের সাথে সংযোগ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [token, onFeedback]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleBandField = (
    idx: number,
    field: 'minBdt' | 'maxBdt' | 'level1Bdt' | 'level2Bdt' | 'level3Bdt' | 'level4Bdt',
    rawVal: string
  ) => {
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

  const handleSaveChart = async () => {
    if (!token) return;
    setSavingChart(true);
    try {
      const chart: PassiveIncomeChartConfig = { bands };
      const res = await fetch('/api/admin/passive-income/chart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ chart }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data?.error || 'চার্ট সংরক্ষণ করা যায়নি।');
      } else {
        setBands(data.chart.bands);
        onFeedback('success', 'কমিশন চার্ট সংরক্ষিত হয়েছে (ভবিষ্যৎ ডেলিভারিতে প্রযোজ্য)।');
      }
    } catch {
      onFeedback('error', 'নেটওয়ার্ক ত্রুটির কারণে চার্ট সংরক্ষণ করা যায়নি।');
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
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data?.error || 'টিম লোড করা যায়নি।');
        setTeamModal(null);
      } else {
        setTeamModal({
          loading: false,
          user: data.user,
          levels: data.team.levels,
          totalMembers: data.team.totalTeamMembers,
        });
      }
    } catch {
      setTeamModal(null);
    }
  };

  const handleConfirmCancelCommission = async () => {
    if (!token || !cancelTarget) return;
    if (cancelReason.trim().length < 3) {
      onFeedback('error', 'বাতিল করার কারণ অবশ্যই লিখতে হবে।');
      return;
    }
    setCancelSubmitting(true);
    try {
      const res = await fetch(`/api/admin/passive-income/commissions/${cancelTarget.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data?.error || 'কমিশন বাতিল করা যায়নি।');
      } else {
        onFeedback('success', 'কমিশন বাতিল করে লেজার সমন্বয় করা হয়েছে।');
        setCancelTarget(null);
        setCancelReason('');
        void loadOverview();
      }
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleConfirmSuspendUser = async () => {
    if (!token || !suspendTarget) return;
    if (suspendReason.trim().length < 3) {
      onFeedback('error', 'সাসপেন্ড করার কারণ অবশ্যই লিখতে হবে।');
      return;
    }
    setSuspendSubmitting(true);
    try {
      const res = await fetch(`/api/admin/passive-income/users/${encodeURIComponent(suspendTarget.uid)}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: suspendReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data?.error || 'অ্যাকাউন্ট সাসপেন্ড করা যায়নি।');
      } else {
        onFeedback('success', `${suspendTarget.shopName} সাসপেন্ড করা হয়েছে।`);
        setSuspendTarget(null);
        setSuspendReason('');
        void loadOverview();
      }
    } finally {
      setSuspendSubmitting(false);
    }
  };

  const filteredCommissions = commissions.filter((c) => {
    if (commFilter !== 'ALL' && c.status !== commFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      c.orderNumber.toLowerCase().includes(q) ||
      c.beneficiaryShopName.toLowerCase().includes(q) ||
      c.orderOwnerShopName.toLowerCase().includes(q)
    );
  });

  return (
    <div data-testid="admin-passive-income-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">প্যাসিভ ইনকাম ও রেফারেল গভর্নেন্স</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ৪-লেভেল কমিশন চার্ট, টপ আর্নার্স, টিম ভিউ ও অ্যান্টি-ফ্রড নিয়ন্ত্রণ
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="px-3.5 h-10 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">মোট পরিশোধিত কমিশন</div>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
            ৳{summary.totalCommissionPaidBdt}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">রিভার্স / বাতিল কমিশন</div>
          <div className="text-xl font-bold font-mono text-red-700 mt-1">
            ৳{summary.totalCommissionReversedBdt}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">সক্রিয় রেফারার (কোডপ্রাপ্ত)</div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            {summary.activeReferrersCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">মোট রেফারকৃত সদস্য</div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            {summary.totalReferredMembersCount}
          </div>
        </div>
      </div>

      {/* Anti-fraud device overlap warning */}
      {suspiciousGroups.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700" />
            <span>সন্দেহজনক একই ডিভাইস সিগন্যাল ({suspiciousGroups.length} গ্রুপ)</span>
          </div>
          <div className="space-y-1 text-xs text-amber-800">
            {suspiciousGroups.map((g) => (
              <div key={g.deviceId}>
                ডিভাইস <span className="font-mono font-bold">{g.deviceId}</span>: {g.shops.join(', ')} ({g.count}টি অ্যাকাউন্ট)
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Commission Chart Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">কমিশন চার্ট এডিটর (ফ্ল্যাট ৳)</h3>
            <p className="text-[11px] text-slate-500">
              চার্ট পরিবর্তন শুধুমাত্র ভবিষ্যতের ডেলিভারি অর্ডারে প্রযোজ্য হবে; পুরোনো এন্ট্রি অপরিবর্তিত থাকবে।
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBands(DEFAULT_PASSIVE_INCOME_CHART.bands.map((b) => ({ ...b })))}
              className="px-3 h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্ট</span>
            </button>
            {(canEdit || canApprove) && (
              <button
                type="button"
                disabled={savingChart}
                data-testid="admin-save-passive-chart"
                onClick={() => void handleSaveChart()}
                className="px-4 h-10 rounded-xl bg-[#990000] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-800 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingChart ? 'সংরক্ষণ হচ্ছে...' : 'চার্ট সংরক্ষণ করুন'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-left">
                <th className="py-2 pr-2 font-semibold">সর্বনিম্ন (৳)</th>
                <th className="py-2 px-2 font-semibold">সর্বোচ্চ (৳ / খালি = +)</th>
                <th className="py-2 px-2 font-semibold">লেভেল 1</th>
                <th className="py-2 px-2 font-semibold">লেভেল 2</th>
                <th className="py-2 px-2 font-semibold">লেভেল 3</th>
                <th className="py-2 pl-2 font-semibold">লেভেল 4</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bands.map((b, idx) => (
                <tr key={b.id}>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={b.minBdt}
                      onChange={(e) => handleBandField(idx, 'minBdt', e.target.value)}
                      className="w-24 h-10 px-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="+"
                      value={b.maxBdt === null ? '' : b.maxBdt}
                      onChange={(e) => handleBandField(idx, 'maxBdt', e.target.value)}
                      className="w-28 h-10 px-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                    />
                  </td>
                  {(['level1Bdt', 'level2Bdt', 'level3Bdt', 'level4Bdt'] as const).map((lk) => (
                    <td key={lk} className="py-2 px-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        data-testid={`chart-band-${idx}-${lk}`}
                        value={b[lk]}
                        onChange={(e) => handleBandField(idx, lk, e.target.value)}
                        className="w-20 h-10 px-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Earners & Team View */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">টপ আর্নার্স ও টিম তালিকা</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {topEarners.map((u) => (
            <div
              key={u.uid}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 truncate">{u.shopName}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">
                    {u.role}
                  </span>
                  {u.accountStatus === 'SUSPENDED' && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold">
                      সাসপেন্ড
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">
                  কোড: <span className="font-mono font-semibold text-slate-700">{u.referralCode || 'চালু হয়নি'}</span> •
                  ডেলিভারি: <span className="font-mono">{u.deliveredOrdersCount}</span> •
                  টিম: <span className="font-mono">{u.teamSize}</span> •
                  আয়: <span className="font-mono font-bold text-emerald-700">৳{u.totalEarnedBdt}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleViewTeam(u.uid)}
                  className="px-3 h-9 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>টিম</span>
                </button>
                {canApprove && u.accountStatus !== 'SUSPENDED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSuspendTarget(u);
                      setSuspendReason('');
                    }}
                    className="px-3 h-9 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>সাসপেন্ড</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Commission Ledger & Cancel Action */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#111827]" />
            <h3 className="text-sm font-bold text-slate-900">সাম্প্রতিক কমিশন লেনদেন</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="অর্ডার বা শপ খুঁজুন..."
              className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
            />
            {(['ALL', 'CREDITED', 'REVERSED', 'CANCELLED_FRAUD'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCommFilter(st)}
                className={`px-3 h-9 rounded-lg text-xs font-semibold border cursor-pointer ${
                  commFilter === st
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {st === 'ALL' ? 'সব' : st === 'CREDITED' ? 'জমা' : st === 'REVERSED' ? 'রিভার্সড' : 'বাতিল'}
              </button>
            ))}
          </div>
        </div>

        {filteredCommissions.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
            কোনো কমিশন রেকর্ড পাওয়া যায়নি।
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCommissions.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold font-mono text-slate-900">#{c.orderNumber}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold">
                      L{c.level}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                        c.status === 'CREDITED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {c.statusLabelBn}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    প্রাপক: <span className="font-semibold">{c.beneficiaryShopName}</span> • অর্ডারকারী:{' '}
                    {c.orderOwnerShopName} • স্ল্যাব: <span className="font-mono">{c.bandLabel}</span>
                  </div>
                  {c.cancelReason && (
                    <div className="text-[11px] text-red-700 font-semibold">কারণ: {c.cancelReason}</div>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold font-mono text-emerald-700">৳{c.amountBdt}</span>
                  {canApprove && c.status === 'CREDITED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelTarget(c);
                        setCancelReason('');
                      }}
                      className="px-3 h-9 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>বাতিল</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Team View Modal */}
      {teamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                টিম ভিউ {teamModal.user ? `— ${teamModal.user.fullName} (${teamModal.totalMembers} জন)` : ''}
              </h3>
              <button
                type="button"
                onClick={() => setTeamModal(null)}
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {teamModal.loading ? (
              <div className="py-10 text-center text-xs text-slate-500">লোড হচ্ছে...</div>
            ) : (
              <div className="space-y-4">
                {([1, 2, 3, 4] as const).map((lvl) => (
                  <div key={lvl} className="space-y-2">
                    <div className="text-xs font-bold text-slate-800">
                      লেভেল {lvl} ({teamModal.levels[lvl]?.length || 0} জন)
                    </div>
                    {(teamModal.levels[lvl] || []).length === 0 ? (
                      <div className="text-[11px] text-slate-400">কোনো সদস্য নেই</div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {teamModal.levels[lvl].map((m) => (
                          <div key={m.uid} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                            <div className="font-bold text-slate-900">{m.shopName}</div>
                            <div className="text-[11px] text-slate-500">
                              ডেলিভারি: {m.deliveredOrdersCount} • {m.status}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cancel Commission Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>কমিশন বাতিল নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs text-slate-600">
              অর্ডার <span className="font-mono font-bold">#{cancelTarget.orderNumber}</span> (লেভেল {cancelTarget.level}) এর{' '}
              <span className="font-mono font-bold">৳{cancelTarget.amountBdt}</span> কমিশন রিভার্স করে প্রাপকের ওয়ালেট থেকে কেটে নেওয়া হবে।
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বাতিল করার কারণ *</label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="যেমন: ভুয়া বা সেলফ অর্ডার শনাক্ত হয়েছে"
                className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 h-10 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={cancelSubmitting}
                onClick={() => void handleConfirmCancelCommission()}
                className="px-4 h-10 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {cancelSubmitting ? 'প্রসেস হচ্ছে...' : 'কমিশন বাতিল করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Account Confirmation Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
            <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
              <Ban className="w-4 h-4" />
              <span>অ্যাকাউন্ট সাসপেন্ড নিশ্চিতকরণ</span>
            </div>
            <p className="text-xs text-slate-600">
              <span className="font-bold">{suspendTarget.shopName}</span> অ্যাকাউন্টটি সাসপেন্ড করলে কারণটি ইউজারের প্যাসিভ ইনকাম পেজে দেখানো হবে।
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">সাসপেন্ড করার কারণ *</label>
              <textarea
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="যেমন: একাধিক ফেক অ্যাকাউন্ট ও সেলফ-রেফারেল"
                className="w-full p-3 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="px-4 h-10 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={suspendSubmitting}
                onClick={() => void handleConfirmSuspendUser()}
                className="px-4 h-10 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {suspendSubmitting ? 'প্রসেস হচ্ছে...' : 'সাসপেন্ড নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
