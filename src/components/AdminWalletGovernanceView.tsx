import React, { useMemo, useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Copy,
  Check,
  Eye,
  Plus,
  Minus,
  Download,
  Sliders,
  X,
  CreditCard,
  ShieldAlert,
} from 'lucide-react';
import {
  formatBdt,
  LanguageCode,
  DEFAULT_WALLET_SETTINGS,
  WalletSettingsConfig,
  sanitizeWalletSettingsConfig,
  normalizeWithdrawalStatus,
  getWithdrawalStatusLabelBn,
  getPayoutMethodLabelBn,
  getLedgerEntryMetaBn,
  maskPayoutAccountNumber,
} from '../utils/businessRules';

interface AdminWalletGovernanceViewProps {
  lang?: LanguageCode;
  token: string;
  withdrawals: any[];
  topupRequests: any[];
  walletSummaries: any[];
  walletSettings?: WalletSettingsConfig | null;
  users: any[];
  canViewFinance: boolean;
  canApprove: boolean;
  canEdit: boolean;
  canExport: boolean;
  onRefresh: () => Promise<void> | void;
  onFeedback: (type: 'success' | 'error', text: string) => void;
  onExportCsv?: (filename: string, rows: any[]) => void;
}

type AdminWalletSubSection = 'WITHDRAW_QUEUE' | 'TOPUP_QUEUE' | 'ALL_WALLETS' | 'SETTINGS';

export const AdminWalletGovernanceView: React.FC<AdminWalletGovernanceViewProps> = ({
  lang = 'bn',
  token,
  withdrawals = [],
  topupRequests = [],
  walletSummaries = [],
  walletSettings,
  users = [],
  canViewFinance,
  canApprove,
  canEdit,
  canExport,
  onRefresh,
  onFeedback,
  onExportCsv,
}) => {
  const [subSection, setSubSection] = useState<AdminWalletSubSection>('WITHDRAW_QUEUE');

  // Withdraw queue state
  const [wdFilter, setWdFilter] = useState<'ALL' | 'PENDING' | 'SENT' | 'COMPLETED' | 'REJECTED'>('ALL');
  const [wdSearch, setWdSearch] = useState('');
  const [wdModalMode, setWdModalMode] = useState<'SENT' | 'COMPLETED' | 'REJECTED' | 'RECEIPT' | null>(null);
  const [wdModalItem, setWdModalItem] = useState<any | null>(null);
  const [wdTrxId, setWdTrxId] = useState('');
  const [wdNote, setWdNote] = useState('');
  const [wdRejectReason, setWdRejectReason] = useState('');
  const [wdBusy, setWdBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Top-up queue state
  const [tuFilter, setTuFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [tuSearch, setTuSearch] = useState('');
  const [tuRejectItem, setTuRejectItem] = useState<any | null>(null);
  const [tuRejectReason, setTuRejectReason] = useState('');
  const [tuBusy, setTuBusy] = useState(false);

  // All wallets + read-only statement + adjust state
  const [walletRoleFilter, setWalletRoleFilter] = useState<'ALL' | 'seller' | 'reseller'>('ALL');
  const [walletSearch, setWalletSearch] = useState('');
  const [statementDetail, setStatementDetail] = useState<any | null>(null);
  const [statementLoading, setStatementLoading] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<any | null>(null);
  const [adjustType, setAdjustType] = useState<'ADD' | 'DEDUCT'>('ADD');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustBusy, setAdjustBusy] = useState(false);

  // Wallet & Commission Settings state
  const normalizedInitialSettings = useMemo(
    () => sanitizeWalletSettingsConfig(walletSettings || DEFAULT_WALLET_SETTINGS),
    [walletSettings]
  );
  const [minWithdrawBdt, setMinWithdrawBdt] = useState<string>(() =>
    String(normalizedInitialSettings.minWithdrawBdt)
  );
  const [withdrawTimingTextBn, setWithdrawTimingTextBn] = useState<string>(
    () => normalizedInitialSettings.withdrawTimingTextBn
  );
  const [sellerCommissionPercent, setSellerCommissionPercent] = useState<string>(() =>
    String(normalizedInitialSettings.sellerCommissionPercent)
  );
  const [bkashNumber, setBkashNumber] = useState<string>(() => normalizedInitialSettings.topupMethods.BKASH.number);
  const [bkashQrUrl, setBkashQrUrl] = useState<string>(() => normalizedInitialSettings.topupMethods.BKASH.qrUrl);
  const [nagadNumber, setNagadNumber] = useState<string>(() => normalizedInitialSettings.topupMethods.NAGAD.number);
  const [nagadQrUrl, setNagadQrUrl] = useState<string>(() => normalizedInitialSettings.topupMethods.NAGAD.qrUrl);
  const [rocketNumber, setRocketNumber] = useState<string>(() => normalizedInitialSettings.topupMethods.ROCKET.number);
  const [rocketQrUrl, setRocketQrUrl] = useState<string>(() => normalizedInitialSettings.topupMethods.ROCKET.qrUrl);
  const [settingsBusy, setSettingsBusy] = useState(false);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const userByUid = useMemo(() => {
    const map = new Map<string, any>();
    for (const u of users) {
      map.set(u.uid, u);
    }
    return map;
  }, [users]);

  const pendingWdCount = useMemo(
    () => withdrawals.filter((w) => ['PENDING', 'SENT'].includes(normalizeWithdrawalStatus(w.status))).length,
    [withdrawals]
  );
  const pendingTuCount = useMemo(
    () => topupRequests.filter((t) => String(t.status || '').toUpperCase() === 'PENDING').length,
    [topupRequests]
  );

  const totalPendingWdBdt = useMemo(
    () =>
      withdrawals
        .filter((w) => ['PENDING', 'SENT'].includes(normalizeWithdrawalStatus(w.status)))
        .reduce((sum, w) => sum + Number(w.amountBdt || 0), 0),
    [withdrawals]
  );

  const totalCompletedWdBdt = useMemo(
    () =>
      withdrawals
        .filter((w) => normalizeWithdrawalStatus(w.status) === 'COMPLETED')
        .reduce((sum, w) => sum + Number(w.amountBdt || 0), 0),
    [withdrawals]
  );

  const filteredWithdrawals = useMemo(() => {
    const q = wdSearch.trim().toLowerCase();
    return withdrawals.filter((w) => {
      const st = normalizeWithdrawalStatus(w.status);
      if (wdFilter !== 'ALL' && st !== wdFilter) return false;
      if (!q) return true;
      const u = userByUid.get(w.resellerUid);
      return (
        String(w.id).includes(q) ||
        String(w.shopName || '').toLowerCase().includes(q) ||
        String(u?.fullName || w.resellerName || '').toLowerCase().includes(q) ||
        String(u?.email || w.resellerEmail || '').toLowerCase().includes(q) ||
        String(w.trxId || '').toLowerCase().includes(q) ||
        String(w.payoutMethod || '').toLowerCase().includes(q)
      );
    });
  }, [withdrawals, wdFilter, wdSearch, userByUid]);

  const filteredTopups = useMemo(() => {
    const q = tuSearch.trim().toLowerCase();
    return topupRequests.filter((tr) => {
      const st = String(tr.status || 'PENDING').toUpperCase();
      if (tuFilter !== 'ALL' && st !== tuFilter) return false;
      if (!q) return true;
      return (
        String(tr.id).includes(q) ||
        String(tr.shopName || '').toLowerCase().includes(q) ||
        String(tr.userUid || '').toLowerCase().includes(q) ||
        String(tr.trxId || '').toLowerCase().includes(q) ||
        String(tr.senderNumber || '').toLowerCase().includes(q)
      );
    });
  }, [topupRequests, tuFilter, tuSearch]);

  const filteredWallets = useMemo(() => {
    const q = walletSearch.trim().toLowerCase();
    return walletSummaries.filter((w) => {
      if (walletRoleFilter !== 'ALL' && w.role !== walletRoleFilter) return false;
      if (!q) return true;
      return (
        String(w.shopName || '').toLowerCase().includes(q) ||
        String(w.fullName || '').toLowerCase().includes(q) ||
        String(w.email || '').toLowerCase().includes(q) ||
        String(w.uid || '').toLowerCase().includes(q)
      );
    });
  }, [walletSummaries, walletRoleFilter, walletSearch]);

  const handleCopyText = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(key);
    window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
  };

  const submitWithdrawalDecision = async () => {
    if (!wdModalItem || !wdModalMode || wdModalMode === 'RECEIPT') return;
    if (wdModalMode === 'REJECTED' && wdRejectReason.trim().length < 3) {
      onFeedback('error', 'বাতিল করার কারণ অবশ্যই লিখতে হবে (কমপক্ষে ৩ অক্ষর)।');
      return;
    }
    setWdBusy(true);
    try {
      const res = await fetch(`/api/admin/withdrawals/${wdModalItem.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          status: wdModalMode,
          trxId: wdTrxId.trim() || undefined,
          adminNote: wdNote.trim() || undefined,
          rejectionReason: wdModalMode === 'REJECTED' ? wdRejectReason.trim() : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json.error || 'উত্তোলন প্রসেস করা যায়নি।');
        return;
      }
      onFeedback(
        'success',
        `উত্তোলন #${wdModalItem.id} সফলভাবে "${getWithdrawalStatusLabelBn(wdModalMode)}" হিসেবে আপডেট হয়েছে।`
      );
      setWdModalItem(null);
      setWdModalMode(null);
      setWdTrxId('');
      setWdNote('');
      setWdRejectReason('');
      await onRefresh();
    } catch {
      onFeedback('error', 'নেটওয়ার্ক সমস্যার কারণে আপডেট ব্যর্থ হয়েছে।');
    } finally {
      setWdBusy(false);
    }
  };

  const submitTopupDecision = async (item: any, status: 'APPROVED' | 'REJECTED', reason?: string) => {
    if (status === 'REJECTED' && (!reason || reason.trim().length < 3)) {
      onFeedback('error', 'বাতিল করার কারণ অবশ্যই লিখতে হবে।');
      return;
    }
    setTuBusy(true);
    try {
      const res = await fetch(`/api/admin/topup-requests/${item.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          status,
          rejectionReason: status === 'REJECTED' ? reason?.trim() : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json.error || 'টপ-আপ আপডেট করা যায়নি।');
        return;
      }
      onFeedback(
        'success',
        status === 'APPROVED'
          ? `টপ-আপ #${item.id} (৳${item.amountBdt}) অনুমোদিত ও ওয়ালেটে যোগ হয়েছে।`
          : `টপ-আপ #${item.id} বাতিল করা হয়েছে।`
      );
      setTuRejectItem(null);
      setTuRejectReason('');
      await onRefresh();
    } catch {
      onFeedback('error', 'নেটওয়ার্ক সমস্যার কারণে টপ-আপ আপডেট ব্যর্থ হয়েছে।');
    } finally {
      setTuBusy(false);
    }
  };

  const openReadOnlyStatement = async (uid: string) => {
    setStatementLoading(true);
    setStatementDetail({ loading: true, uid });
    try {
      const res = await fetch(`/api/admin/wallets/${encodeURIComponent(uid)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json.error || 'স্টেটমেন্ট লোড করা যায়নি।');
        setStatementDetail(null);
        return;
      }
      setStatementDetail(json);
    } catch {
      onFeedback('error', 'নেটওয়ার্ক সমস্যার কারণে স্টেটমেন্ট লোড ব্যর্থ হয়েছে।');
      setStatementDetail(null);
    } finally {
      setStatementLoading(false);
    }
  };

  const submitWalletAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const amt = Math.floor(Number(adjustAmount) || 0);
    if (amt <= 0) {
      onFeedback('error', 'সঠিক টাকার পরিমাণ দিন।');
      return;
    }
    if (adjustReason.trim().length < 3) {
      onFeedback('error', 'অ্যাডমিন সমন্বয়ের কারণ অবশ্যই লিখতে হবে।');
      return;
    }
    setAdjustBusy(true);
    try {
      const res = await fetch(`/api/admin/wallets/${encodeURIComponent(adjustTarget.uid)}/adjust`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          type: adjustType,
          amountBdt: amt,
          reason: adjustReason.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json.error || 'ওয়ালেট সমন্বয় করা যায়নি।');
        return;
      }
      onFeedback(
        'success',
        `${adjustTarget.shopName} ওয়ালেটে ${adjustType === 'ADD' ? '+' : '-'}৳${amt} সমন্বয় সফল হয়েছে।`
      );
      setAdjustTarget(null);
      setAdjustAmount('');
      setAdjustReason('');
      await onRefresh();
    } catch {
      onFeedback('error', 'নেটওয়ার্ক সমস্যার কারণে সমন্বয় ব্যর্থ হয়েছে।');
    } finally {
      setAdjustBusy(false);
    }
  };

  const saveWalletGovernanceSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const minWd = Math.max(10, Math.floor(Number(minWithdrawBdt) || 100));
    const commPct = Math.min(50, Math.max(0, Number(sellerCommissionPercent) || 0));
    setSettingsBusy(true);
    try {
      const res = await fetch('/api/admin/wallet-settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          walletSettings: {
            minWithdrawBdt: minWd,
            withdrawTimingTextBn: withdrawTimingTextBn.trim() || DEFAULT_WALLET_SETTINGS.withdrawTimingTextBn,
            sellerCommissionPercent: commPct,
            topupMethods: {
              BKASH: { number: bkashNumber.trim(), qrUrl: bkashQrUrl.trim() },
              NAGAD: { number: nagadNumber.trim(), qrUrl: nagadQrUrl.trim() },
              ROCKET: { number: rocketNumber.trim(), qrUrl: rocketQrUrl.trim() },
            },
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFeedback('error', json.error || 'ওয়ালেট সেটিংস সংরক্ষণ করা যায়নি।');
        return;
      }
      onFeedback('success', 'ওয়ালেট, টপ-আপ অ্যাকাউন্ট ও কমিশন সেটিংস সংরক্ষিত হয়েছে।');
      await onRefresh();
    } catch {
      onFeedback('error', 'নেটওয়ার্ক সমস্যার কারণে সেটিংস সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSettingsBusy(false);
    }
  };

  if (!canViewFinance) {
    return (
      <div className="p-8 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <div className="text-sm font-bold text-rose-900">
          আর্থিক তথ্য দেখার অনুমতি আপনার অ্যাডমিন রোলে নেই (view_financial_data প্রয়োজন)।
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-testid="admin-wallet-governance-view">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">মোট সেলার ও রিসেলার ওয়ালেট</div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {walletSummaries.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">সক্রিয় লেজার-ভিত্তিক অ্যাকাউন্ট</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-800">অপেক্ষমাণ / প্রসেসিং উত্তোলন</div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-amber-700 mt-1">
            {formatBdt(totalPendingWdBdt, lang)}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">{pendingWdCount} টি রিকোয়েস্ট অপেক্ষায়</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-800">মোট সম্পন্ন উত্তোলন</div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-emerald-700 mt-1">
            {formatBdt(totalCompletedWdBdt, lang)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">সফল পেমেন্ট</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-indigo-200 shadow-2xs">
          <div className="text-[11px] font-bold text-indigo-800">টপ-আপ রিকোয়েস্ট (অপেক্ষমাণ)</div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-indigo-700 mt-1">
            {pendingTuCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            কমিশন: <span className="font-mono font-bold">{normalizedInitialSettings.sellerCommissionPercent}%</span> • ন্যূনতম:{' '}
            <span className="font-mono font-bold">{formatBdt(normalizedInitialSettings.minWithdrawBdt, lang)}</span>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 flex flex-wrap gap-1.5">
        {(
          [
            {
              id: 'WITHDRAW_QUEUE',
              label: 'উত্তোলন রিকোয়েস্ট',
              count: pendingWdCount,
              icon: ArrowUpRight,
            },
            {
              id: 'TOPUP_QUEUE',
              label: 'টপ-আপ রিকোয়েস্ট',
              count: pendingTuCount,
              icon: ArrowDownLeft,
            },
            {
              id: 'ALL_WALLETS',
              label: 'সেলার ও রিসেলার ওয়ালেট',
              count: walletSummaries.length,
              icon: Wallet,
            },
            {
              id: 'SETTINGS',
              label: 'ওয়ালেট ও কমিশন সেটিংস',
              icon: Settings,
            },
          ] as { id: AdminWalletSubSection; label: string; count?: number; icon: any }[]
        ).map((tab) => {
          const IconComp = tab.icon;
          const active = subSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubSection(tab.id)}
              data-testid={`admin-wallet-subtab-${tab.id}`}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-[#990000] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <IconComp className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          SUB-TAB 1: WITHDRAW QUEUE
      ===================================================================== */}
      {subSection === 'WITHDRAW_QUEUE' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'সব' },
                  { id: 'PENDING', label: 'অপেক্ষমাণ' },
                  { id: 'SENT', label: 'পাঠানো হয়েছে' },
                  { id: 'COMPLETED', label: 'সম্পন্ন' },
                  { id: 'REJECTED', label: 'বাতিল' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setWdFilter(f.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    wdFilter === f.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={wdSearch}
                  onChange={(e) => setWdSearch(e.target.value)}
                  placeholder="আইডি, শপ, নাম বা TrxID খুঁজুন..."
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-[#990000]"
                />
              </div>
              {canExport && onExportCsv && (
                <button
                  type="button"
                  onClick={() => onExportCsv('zavora-withdrawals.csv', filteredWithdrawals)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile-friendly Cards + Desktop Clean Table */}
          <div className="space-y-3 lg:hidden">
            {filteredWithdrawals.map((w) => {
              const st = normalizeWithdrawalStatus(w.status);
              const u = userByUid.get(w.resellerUid);
              const isActionable = st === 'PENDING' || st === 'SENT';
              const shownAccount = isActionable
                ? w.accountDetails || w.maskedAccount || '—'
                : w.maskedAccount || maskPayoutAccountNumber(w.accountDetails);
              return (
                <div
                  key={w.id}
                  data-testid={`admin-wd-card-${w.id}`}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-slate-500">#{w.id}</div>
                      <div className="text-sm font-bold text-slate-900">{w.shopName || u?.fullName || w.resellerUid}</div>
                      <div className="text-[11px] text-slate-500">{u?.email || ''}</div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        st === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st === 'SENT'
                          ? 'bg-blue-100 text-blue-800'
                          : st === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {getWithdrawalStatusLabelBn(st)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3">
                    <div>
                      <div className="text-[11px] text-slate-500">{getPayoutMethodLabelBn(w.payoutMethod)}</div>
                      <div className="text-xs font-mono font-bold text-slate-800 flex items-center gap-1.5">
                        <span>{shownAccount}</span>
                        {isActionable && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(`wd-${w.id}`, shownAccount)}
                            className="p-1 rounded bg-white border border-slate-200 text-slate-600 cursor-pointer"
                            title="কপি করুন"
                          >
                            {copiedId === `wd-${w.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">টাকা</div>
                      <div className="text-base font-extrabold font-mono text-slate-900">
                        {formatBdt(w.amountBdt, lang)}
                      </div>
                    </div>
                  </div>
                  {w.trxId && (
                    <div className="text-xs font-mono text-slate-600">TrxID: {w.trxId}</div>
                  )}
                  {w.rejectionReason && (
                    <div className="text-xs text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg">
                      কারণ: {w.rejectionReason}
                    </div>
                  )}
                  {isActionable && canApprove && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {st === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => {
                            setWdModalItem(w);
                            setWdModalMode('SENT');
                            setWdTrxId(w.trxId || '');
                            setWdNote('');
                          }}
                          className="min-h-[40px] px-2 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                        >
                          পাঠানো হয়েছে
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setWdModalItem(w);
                          setWdModalMode('COMPLETED');
                          setWdTrxId(w.trxId || '');
                          setWdNote('');
                        }}
                        className="min-h-[40px] px-2 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        সম্পন্ন
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWdModalItem(w);
                          setWdModalMode('REJECTED');
                          setWdRejectReason('');
                        }}
                        className="min-h-[40px] px-2 py-2 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 text-xs font-bold cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                  <th className="py-3.5 px-4">আইডি ও অ্যাকাউন্ট</th>
                  <th className="py-3.5 px-4">টাকা</th>
                  <th className="py-3.5 px-4">পেমেন্ট মাধ্যম ও নম্বর</th>
                  <th className="py-3.5 px-4">তারিখ</th>
                  <th className="py-3.5 px-4">স্ট্যাটাস</th>
                  <th className="py-3.5 px-4">TrxID / কারণ</th>
                  <th className="py-3.5 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredWithdrawals.map((w) => {
                  const st = normalizeWithdrawalStatus(w.status);
                  const u = userByUid.get(w.resellerUid);
                  const isActionable = st === 'PENDING' || st === 'SENT';
                  const shownAccount = isActionable
                    ? w.accountDetails || w.maskedAccount || '—'
                    : w.maskedAccount || maskPayoutAccountNumber(w.accountDetails);
                  return (
                    <tr key={w.id} data-testid={`admin-wd-row-${w.id}`} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-[#990000]">#{w.id}</div>
                        <div className="font-bold text-slate-900">{w.shopName || u?.fullName || w.resellerUid}</div>
                        <div className="text-[11px] text-slate-500">{u?.email || w.resellerEmail || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-sm text-slate-900">
                        {formatBdt(w.amountBdt, lang)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                          <span>{getPayoutMethodLabelBn(w.payoutMethod)}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-800 mt-0.5 flex items-center gap-1.5">
                          <span>{shownAccount}</span>
                          {isActionable && (
                            <button
                              type="button"
                              onClick={() => handleCopyText(`wd-tbl-${w.id}`, shownAccount)}
                              className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                              title="পূর্ণ নম্বর কপি করুন"
                            >
                              {copiedId === `wd-tbl-${w.id}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-slate-500" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] font-mono text-slate-500">
                        {w.createdAt ? new Date(w.createdAt).toLocaleString('bn-BD') : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            st === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : st === 'SENT'
                              ? 'bg-blue-100 text-blue-800'
                              : st === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {st === 'PENDING' && <Clock className="w-3 h-3" />}
                          {st === 'SENT' && <Send className="w-3 h-3" />}
                          {st === 'COMPLETED' && <CheckCircle2 className="w-3 h-3" />}
                          {st === 'REJECTED' && <XCircle className="w-3 h-3" />}
                          <span>{getWithdrawalStatusLabelBn(st)}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {w.trxId ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-800">
                            {w.trxId}
                          </span>
                        ) : w.rejectionReason ? (
                          <span className="text-[11px] text-rose-700">{w.rejectionReason}</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">অপেক্ষায়</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        {isActionable && canApprove ? (
                          <>
                            {st === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setWdModalItem(w);
                                  setWdModalMode('SENT');
                                  setWdTrxId(w.trxId || '');
                                  setWdNote('');
                                }}
                                data-testid={`admin-wd-sent-${w.id}`}
                                className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                              >
                                পাঠানো হয়েছে
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setWdModalItem(w);
                                setWdModalMode('COMPLETED');
                                setWdTrxId(w.trxId || '');
                                setWdNote('');
                              }}
                              data-testid={`admin-wd-complete-${w.id}`}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              সম্পন্ন
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWdModalItem(w);
                                setWdModalMode('REJECTED');
                                setWdRejectReason('');
                              }}
                              data-testid={`admin-wd-reject-${w.id}`}
                              className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                            >
                              বাতিল
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setWdModalItem(w);
                              setWdModalMode('RECEIPT');
                            }}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>রিসিপ্ট</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredWithdrawals.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                      কোনো উত্তোলন রিকোয়েস্ট পাওয়া যায়নি।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: TOP-UP QUEUE
      ===================================================================== */}
      {subSection === 'TOPUP_QUEUE' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'সব' },
                  { id: 'PENDING', label: 'অপেক্ষমাণ' },
                  { id: 'APPROVED', label: 'অনুমোদিত' },
                  { id: 'REJECTED', label: 'বাতিল' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTuFilter(f.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    tuFilter === f.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tuSearch}
                onChange={(e) => setTuSearch(e.target.value)}
                placeholder="শপ, TrxID বা প্রেরকের নম্বর..."
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-[#990000]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTopups.map((tr) => {
              const st = String(tr.status || 'PENDING').toUpperCase();
              const isPending = st === 'PENDING';
              return (
                <div
                  key={tr.id}
                  data-testid={`admin-topup-card-${tr.id}`}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-slate-500">
                        টপ-আপ #{tr.id} • {tr.userRole === 'seller' ? 'সেলার' : 'রিসেলার'}
                      </div>
                      <div className="text-sm font-bold text-slate-900">{tr.shopName || tr.userUid}</div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        st === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : st === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {st === 'APPROVED' ? 'অনুমোদিত' : st === 'REJECTED' ? 'বাতিল' : 'অপেক্ষমাণ'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500">টাকা</div>
                      <div className="font-mono font-extrabold text-emerald-700 text-sm">
                        {formatBdt(tr.amountBdt, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">মাধ্যম</div>
                      <div className="font-bold text-slate-800">{getPayoutMethodLabelBn(tr.method)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">প্রেরক</div>
                      <div className="font-mono font-bold text-slate-800">{tr.senderNumber}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-700">TrxID: {tr.trxId}</span>
                    <span className="text-[11px] text-slate-400">
                      {tr.createdAt ? new Date(tr.createdAt).toLocaleString('bn-BD') : ''}
                    </span>
                  </div>
                  {tr.note && <div className="text-xs text-slate-600">নোট: {tr.note}</div>}
                  {tr.rejectionReason && (
                    <div className="text-xs text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg">
                      কারণ: {tr.rejectionReason}
                    </div>
                  )}

                  {isPending && canApprove && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={tuBusy}
                        onClick={() => submitTopupDecision(tr, 'APPROVED')}
                        data-testid={`admin-topup-approve-${tr.id}`}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        অনুমোদন ও যোগ করুন
                      </button>
                      <button
                        type="button"
                        disabled={tuBusy}
                        onClick={() => {
                          setTuRejectItem(tr);
                          setTuRejectReason('');
                        }}
                        data-testid={`admin-topup-reject-${tr.id}`}
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                      >
                        বাতিল করুন
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {filteredTopups.length === 0 && (
              <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
                কোনো টপ-আপ রিকোয়েস্ট পাওয়া যায়নি।
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: ALL SELLER & RESELLER WALLETS + READ-ONLY STATEMENT + ADJUST
      ===================================================================== */}
      {subSection === 'ALL_WALLETS' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'সব' },
                  { id: 'seller', label: 'সেলার' },
                  { id: 'reseller', label: 'রিসেলার' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setWalletRoleFilter(r.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    walletRoleFilter === r.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={walletSearch}
                onChange={(e) => setWalletSearch(e.target.value)}
                placeholder="শপ, নাম বা ইমেইল খুঁজুন..."
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-[#990000]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWallets.map((w) => (
              <div
                key={w.uid}
                data-testid={`admin-wallet-card-${w.uid}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">{w.shopName}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          w.role === 'seller' ? 'bg-indigo-100 text-indigo-800' : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {w.role === 'seller' ? 'সেলার' : 'রিসেলার'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {w.fullName} • {w.email}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-emerald-800">বর্তমান ব্যালেন্স</div>
                    <div className="font-mono font-extrabold text-emerald-800 mt-0.5">
                      {formatBdt(w.currentBalanceBdt || 0, lang)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-500">উত্তোলনযোগ্য</div>
                    <div className="font-mono font-extrabold text-slate-900 mt-0.5">
                      {formatBdt(w.withdrawableBalanceBdt || 0, lang)}
                    </div>
                  </div>
                  <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-amber-800">অপেক্ষমাণ লাভ</div>
                    <div className="font-mono font-bold text-amber-800 mt-0.5">
                      {formatBdt(w.pendingProfitBdt || 0, lang)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-500">মোট লাভ</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {formatBdt(w.totalProfitBdt || 0, lang)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-500">মোট উত্তোলন</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {formatBdt(w.totalWithdrawnBdt || 0, lang)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[10px] text-slate-500">অপেক্ষমাণ উত্তোলন</div>
                    <div className="font-mono font-bold text-slate-700 mt-0.5">
                      {formatBdt(w.pendingWithdrawHoldBdt || 0, lang)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openReadOnlyStatement(w.uid)}
                    data-testid={`admin-wallet-statement-btn-${w.uid}`}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>স্টেটমেন্ট দেখুন</span>
                  </button>
                  {canApprove && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustTarget(w);
                        setAdjustType('ADD');
                        setAdjustAmount('');
                        setAdjustReason('');
                      }}
                      data-testid={`admin-wallet-adjust-btn-${w.uid}`}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>অ্যাডমিন সমন্বয়</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: WALLET & COMMISSION SETTINGS
      ===================================================================== */}
      {subSection === 'SETTINGS' && (
        <form
          onSubmit={saveWalletGovernanceSettings}
          className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-2xs"
          data-testid="admin-wallet-settings-form"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">ওয়ালেট, টপ-আপ ও কমিশন সেটিংস</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              এখানে সংরক্ষিত নিয়ম এবং টপ-আপ নম্বরই সেলার ও রিসেলার প্যানেলে সরাসরি প্রদর্শিত হবে।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                ন্যূনতম উত্তোলন (৳)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={10}
                value={minWithdrawBdt}
                onChange={(e) => setMinWithdrawBdt(e.target.value)}
                data-testid="settings-min-withdraw-input"
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                সেলার কমিশন (%)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={50}
                value={sellerCommissionPercent}
                onChange={(e) => setSellerCommissionPercent(e.target.value)}
                data-testid="settings-seller-commission-input"
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-[#990000]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                ডিফল্ট 0% — বাড়ালে সেলারের ডেলিভারি হওয়া অর্ডারে কমিশন স্বয়ংক্রিয়ভাবে কাটা হবে।
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                উত্তোলন সময় সংক্রান্ত তথ্য (বাংলা)
              </label>
              <input
                type="text"
                value={withdrawTimingTextBn}
                onChange={(e) => setWithdrawTimingTextBn(e.target.value)}
                data-testid="settings-withdraw-timing-input"
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#990000]"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Zavora টপ-আপ পেমেন্ট নম্বর ও QR</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                যে মাধ্যমগুলোতে নম্বর সেট করা থাকবে, শুধুমাত্র সেগুলোই টপ-আপ ফর্মে দেখাবে।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold text-pink-700">bKash (বিকাশ)</div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">নম্বর</label>
                  <input
                    type="text"
                    value={bkashNumber}
                    onChange={(e) => setBkashNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    data-testid="settings-bkash-number-input"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">QR ইমেজ URL (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={bkashQrUrl}
                    onChange={(e) => setBkashQrUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold text-orange-700">Nagad (নগদ)</div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">নম্বর</label>
                  <input
                    type="text"
                    value={nagadNumber}
                    onChange={(e) => setNagadNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    data-testid="settings-nagad-number-input"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">QR ইমেজ URL (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={nagadQrUrl}
                    onChange={(e) => setNagadQrUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold text-purple-700">Rocket (রকেট)</div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">নম্বর</label>
                  <input
                    type="text"
                    value={rocketNumber}
                    onChange={(e) => setRocketNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    data-testid="settings-rocket-number-input"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">QR ইমেজ URL (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={rocketQrUrl}
                    onChange={(e) => setRocketQrUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {(canApprove || canEdit) && (
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={settingsBusy}
                data-testid="settings-save-btn"
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {settingsBusy ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}
              </button>
            </div>
          )}
        </form>
      )}

      {/* =====================================================================
          MODAL: WITHDRAWAL PROCESS / REJECT / RECEIPT
      ===================================================================== */}
      {wdModalItem && wdModalMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[11px] font-mono text-slate-500">উত্তোলন রিকোয়েস্ট #{wdModalItem.id}</div>
                <h3 className="text-base font-bold text-slate-900">
                  {wdModalMode === 'SENT'
                    ? 'টাকা পাঠানো হয়েছে (SENT)'
                    : wdModalMode === 'COMPLETED'
                    ? 'উত্তোলন সম্পন্ন করুন (COMPLETED)'
                    : wdModalMode === 'REJECTED'
                    ? 'উত্তোলন বাতিল করুন (REJECTED)'
                    : 'উত্তোলন রিসিপ্ট'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWdModalItem(null);
                  setWdModalMode(null);
                }}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">দোকান / ইউজার</span>
                <span className="font-bold text-slate-900">{wdModalItem.shopName || wdModalItem.resellerUid}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">পরিমাণ</span>
                <span className="font-mono font-extrabold text-emerald-700 text-sm">
                  {formatBdt(wdModalItem.amountBdt, lang)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-slate-500">{getPayoutMethodLabelBn(wdModalItem.payoutMethod)}</span>
                <span className="font-mono font-bold text-slate-900">
                  {['PENDING', 'SENT'].includes(normalizeWithdrawalStatus(wdModalItem.status))
                    ? wdModalItem.accountDetails || wdModalItem.maskedAccount
                    : wdModalItem.maskedAccount || maskPayoutAccountNumber(wdModalItem.accountDetails)}
                </span>
              </div>
            </div>

            {(wdModalMode === 'SENT' || wdModalMode === 'COMPLETED') && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    TrxID / রেফারেন্স নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={wdTrxId}
                    onChange={(e) => setWdTrxId(e.target.value)}
                    placeholder="যেমন: 9K28X1A0..."
                    data-testid="admin-wd-trxid-input"
                    className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    অ্যাডমিন নোট (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={wdNote}
                    onChange={(e) => setWdNote(e.target.value)}
                    placeholder="নোট লিখুন..."
                    className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            )}

            {wdModalMode === 'REJECTED' && (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  বাতিল করলে হোল্ড করা {formatBdt(wdModalItem.amountBdt, lang)} স্বয়ংক্রিয়ভাবে ইউজারের ওয়ালেটে ফেরত যাবে।
                </div>
                <label className="block text-xs font-bold text-slate-700">
                  বাতিল করার কারণ <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  value={wdRejectReason}
                  onChange={(e) => setWdRejectReason(e.target.value)}
                  placeholder="সঠিক কারণ লিখুন..."
                  data-testid="admin-wd-reject-reason-input"
                  className="w-full p-3 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}

            {wdModalMode === 'RECEIPT' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 font-mono">
                <div>স্ট্যাটাস: {getWithdrawalStatusLabelBn(wdModalItem.status)}</div>
                <div>TrxID: {wdModalItem.trxId || 'নাই'}</div>
                {wdModalItem.rejectionReason && <div>কারণ: {wdModalItem.rejectionReason}</div>}
                <div>আপডেট: {wdModalItem.updatedAt ? new Date(wdModalItem.updatedAt).toLocaleString('bn-BD') : '—'}</div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setWdModalItem(null);
                  setWdModalMode(null);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                বন্ধ করুন
              </button>
              {wdModalMode !== 'RECEIPT' && (
                <button
                  type="button"
                  disabled={wdBusy}
                  onClick={submitWithdrawalDecision}
                  data-testid="admin-wd-confirm-btn"
                  className={`min-h-[42px] px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer disabled:opacity-50 ${
                    wdModalMode === 'REJECTED'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : wdModalMode === 'SENT'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {wdBusy ? 'প্রসেস হচ্ছে...' : 'নিশ্চিত করুন'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: TOP-UP REJECT REASON
      ===================================================================== */}
      {tuRejectItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">টপ-আপ রিকোয়েস্ট #{tuRejectItem.id} বাতিল</h3>
              <button
                type="button"
                onClick={() => setTuRejectItem(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                বাতিল করার কারণ <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                value={tuRejectReason}
                onChange={(e) => setTuRejectReason(e.target.value)}
                placeholder="যেমন: প্রদত্ত TrxID পাওয়া যায়নি..."
                data-testid="admin-topup-reject-reason-input"
                className="w-full p-3 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTuRejectItem(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                ফিরুন
              </button>
              <button
                type="button"
                disabled={tuBusy}
                onClick={() => submitTopupDecision(tuRejectItem, 'REJECTED', tuRejectReason)}
                data-testid="admin-topup-reject-confirm-btn"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                {tuBusy ? 'বাতিল হচ্ছে...' : 'বাতিল নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: READ-ONLY USER WALLET STATEMENT
      ===================================================================== */}
      {statementDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500">রিড-অনলি ওয়ালেট স্টেটমেন্ট</div>
                <h3 className="text-base font-bold text-slate-900">
                  {statementDetail.user?.shopName || statementDetail.uid}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStatementDetail(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {statementLoading || statementDetail.loading ? (
                <div className="py-10 text-center text-xs text-slate-500">লোড হচ্ছে...</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-[10px] text-emerald-800">বর্তমান ব্যালেন্স</div>
                      <div className="font-mono font-bold text-emerald-900">
                        {formatBdt(statementDetail.walletSummary?.currentBalanceBdt || 0, lang)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">উত্তোলনযোগ্য</div>
                      <div className="font-mono font-bold text-slate-900">
                        {formatBdt(statementDetail.walletSummary?.withdrawableBalanceBdt || 0, lang)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-[10px] text-amber-800">অপেক্ষমাণ লাভ</div>
                      <div className="font-mono font-bold text-amber-900">
                        {formatBdt(statementDetail.walletSummary?.pendingProfitBdt || 0, lang)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">মোট লাভ</div>
                      <div className="font-mono font-bold text-slate-900">
                        {formatBdt(statementDetail.walletSummary?.totalProfitBdt || 0, lang)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500">মোট উত্তোলন</div>
                      <div className="font-mono font-bold text-slate-900">
                        {formatBdt(statementDetail.walletSummary?.totalWithdrawnBdt || 0, lang)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(statementDetail.walletSummary?.statementRows || []).map((row: any) => {
                      const meta = getLedgerEntryMetaBn(row.entryType, row.amountBdt);
                      return (
                        <div
                          key={row.id}
                          className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900">{meta.labelBn}</div>
                            <div className="text-slate-600 truncate">{row.description}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {row.transactionCode} • {row.createdAt ? new Date(row.createdAt).toLocaleString('bn-BD') : ''}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-mono font-extrabold ${
                                row.amountBdt >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {row.amountBdt >= 0 ? '+' : ''}
                              {formatBdt(row.amountBdt, lang)}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              ব্যালেন্স: {formatBdt(row.runningBalanceAfterBdt ?? 0, lang)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {(statementDetail.walletSummary?.statementRows || []).length === 0 && (
                      <div className="py-8 text-center text-xs text-slate-400">
                        এখনো কোনো লেজার এন্ট্রি নেই।
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: ADMIN ADJUSTMENT (NEW LEDGER ENTRY ONLY)
      ===================================================================== */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={submitWalletAdjustment}
            className="bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4"
            data-testid="admin-wallet-adjust-modal"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[11px] font-bold text-slate-500">অ্যাডমিন লেজার সমন্বয়</div>
                <h3 className="text-base font-bold text-slate-900">{adjustTarget.shopName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
              <span className="text-slate-600">উত্তোলনযোগ্য ব্যালেন্স</span>
              <span className="font-mono font-bold text-slate-900">
                {formatBdt(adjustTarget.withdrawableBalanceBdt || 0, lang)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustType('ADD')}
                data-testid="admin-adjust-type-add"
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                  adjustType === 'ADD'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>যোগ করুন (ADD)</span>
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('DEDUCT')}
                data-testid="admin-adjust-type-deduct"
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                  adjustType === 'DEDUCT'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Minus className="w-3.5 h-3.5" />
                <span>কাটুন (DEDUCT)</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">টাকার পরিমাণ (৳)</label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                required
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="যেমন: 500"
                data-testid="admin-adjust-amount-input"
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                কারণ (বাধ্যতামূলক) <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="সমন্বয়ের কারণ লিখুন..."
                data-testid="admin-adjust-reason-input"
                className="w-full p-3 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={adjustBusy}
                data-testid="admin-adjust-submit-btn"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {adjustBusy ? 'সংরক্ষণ হচ্ছে...' : 'সমন্বয় সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
