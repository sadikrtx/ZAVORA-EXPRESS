import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Eye,
  RefreshCw,
  Search,
  Send,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  getLedgerEntryMetaBn,
  getPayoutMethodLabelBn,
  getWithdrawalStatusLabelBn,
  maskPayoutAccountNumber,
  normalizeWithdrawalStatus,
} from '../../utils/businessRules';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  AnimatedCounter,
  ConfirmActionModal,
  ConfirmDialogState,
  CopyIdButton,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  isTestRecord,
} from './adminSharedUi';

interface AdminWithdrawalsViewProps {
  token: string;
  withdrawals: any[];
  walletSummaries: any[];
  users: any[];
  canApprove: boolean;
  onRefresh: () => Promise<void> | void;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

function getWithdrawalBadgeClasses(status: string): string {
  const st = normalizeWithdrawalStatus(status);
  if (st === 'COMPLETED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (st === 'SENT') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (st === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

export const AdminWithdrawalsView: React.FC<AdminWithdrawalsViewProps> = ({
  token,
  withdrawals = [],
  walletSummaries = [],
  users = [],
  canApprove,
  onRefresh,
  onFeedback,
}) => {
  const [subTab, setSubTab] = useState<'QUEUE' | 'HISTORY' | 'WALLETS'>('QUEUE');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'seller' | 'reseller'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'SENT' | 'COMPLETED' | 'REJECTED'>('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | '7D' | '30D'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Approve / Paid modal with optional TrxID
  const [payModal, setPayModal] = useState<{ item: any; targetStatus: 'SENT' | 'COMPLETED' } | null>(null);
  const [payTrxId, setPayTrxId] = useState('');
  const [payNote, setPayNote] = useState('');
  const [payBusy, setPayBusy] = useState(false);

  // Ledger Drawer for wallet user
  const [ledgerDrawer, setLedgerDrawer] = useState<{
    loading: boolean;
    user: any | null;
    summary: any | null;
    error?: string;
  } | null>(null);

  const userByUid = useMemo(() => {
    const m = new Map<string, any>();
    for (const u of users || []) m.set(u.uid, u);
    return m;
  }, [users]);

  const walletByUid = useMemo(() => {
    const m = new Map<string, any>();
    for (const w of walletSummaries || []) m.set(w.uid, w);
    return m;
  }, [walletSummaries]);

  // Normalized withdrawals with honest role & wallet balance check
  const enrichedWithdrawals = useMemo(() => {
    return (withdrawals || []).map((w) => {
      const owner = userByUid.get(w.resellerUid);
      const wallet = walletByUid.get(w.resellerUid);
      const rawRole = String(w.userRole || owner?.role || 'reseller').toLowerCase();
      const role = rawRole === 'seller' ? 'seller' : 'reseller';
      const currentBalance = Number(
        w.walletBalanceBdt ??
          wallet?.withdrawableBalanceBdt ??
          wallet?.currentBalanceBdt ??
          wallet?.availableBalanceBdt ??
          owner?.walletBalanceBdt ??
          0
      );
      const amount = Math.round(Number(w.amountBdt || 0));
      const statusNorm = normalizeWithdrawalStatus(w.status);
      // For pending requests, withdrawal amount may already be deducted from balance upon request (if ledgerEntryId exists)
      const alreadyReserved = Boolean(w.ledgerEntryId);
      const balanceOk = alreadyReserved ? currentBalance >= 0 : currentBalance >= amount;

      return {
        ...w,
        role,
        displayName: w.fullName || owner?.fullName || w.resellerName || 'ব্যবহারকারী',
        displayEmail: w.email || owner?.email || '',
        displayShop: w.shopName || owner?.sellerStoreName || owner?.resellerStoreName || w.resellerName || '',
        amountBdt: amount,
        statusNorm,
        currentBalanceBdt: Math.round(currentBalance),
        alreadyReserved,
        balanceOk,
      };
    });
  }, [withdrawals, userByUid, walletByUid]);

  // Totals that strictly add up!
  const totals = useMemo(() => {
    const pendingItems = enrichedWithdrawals.filter((w) => w.statusNorm === 'PENDING');
    const sentItems = enrichedWithdrawals.filter((w) => w.statusNorm === 'SENT');
    const completedItems = enrichedWithdrawals.filter((w) => w.statusNorm === 'COMPLETED');
    const rejectedItems = enrichedWithdrawals.filter((w) => w.statusNorm === 'REJECTED');

    const sum = (arr: any[]) => arr.reduce((s, x) => s + Number(x.amountBdt || 0), 0);
    const pendingBdt = sum(pendingItems);
    const sentBdt = sum(sentItems);
    const completedBdt = sum(completedItems);
    const rejectedBdt = sum(rejectedItems);

    return {
      totalCount: enrichedWithdrawals.length,
      totalBdt: pendingBdt + sentBdt + completedBdt + rejectedBdt,
      pendingCount: pendingItems.length,
      pendingBdt,
      sentCount: sentItems.length,
      sentBdt,
      completedCount: completedItems.length,
      completedBdt,
      rejectedCount: rejectedItems.length,
      rejectedBdt,
    };
  }, [enrichedWithdrawals]);

  const filteredWithdrawals = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return enrichedWithdrawals.filter((w) => {
      if (subTab === 'QUEUE' && !['PENDING', 'SENT'].includes(w.statusNorm)) return false;
      if (subTab === 'HISTORY' && !['COMPLETED', 'REJECTED'].includes(w.statusNorm)) return false;
      if (statusFilter !== 'ALL' && w.statusNorm !== statusFilter) return false;
      if (roleFilter !== 'ALL' && w.role !== roleFilter) return false;
      if (dateRange !== 'ALL' && w.createdAt) {
        const ms = new Date(w.createdAt).getTime();
        if (Number.isFinite(ms)) {
          const days = (now - ms) / (1000 * 60 * 60 * 24);
          if (dateRange === 'TODAY') {
            if (new Date(ms).toISOString().slice(0, 10) !== new Date().toISOString().slice(0, 10)) return false;
          } else if (dateRange === '7D' && days > 7) return false;
          else if (dateRange === '30D' && days > 30) return false;
        }
      }
      if (q) {
        const hay = [
          w.id,
          w.displayName,
          w.displayEmail,
          w.displayShop,
          w.payoutMethod,
          w.accountDetails,
          w.trxId,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedWithdrawals, subTab, statusFilter, roleFilter, dateRange, search]);

  const filteredWallets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (walletSummaries || []).filter((wt) => {
      const r = String(wt.role || '').toLowerCase() === 'seller' ? 'seller' : 'reseller';
      if (roleFilter !== 'ALL' && r !== roleFilter) return false;
      if (q) {
        const hay = [wt.fullName, wt.email, wt.shopName, wt.uid].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [walletSummaries, roleFilter, search]);

  useEffect(() => {
    setPage(1);
    setStatusFilter('ALL');
  }, [subTab]);

  useEffect(() => {
    setPage(1);
  }, [roleFilter, statusFilter, dateRange, search]);

  const activeList = subTab === 'WALLETS' ? filteredWallets : filteredWithdrawals;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = activeList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleOpenLedger = async (uid: string) => {
    setLedgerDrawer({ loading: true, user: null, summary: null });
    try {
      const res = await fetch(`/api/admin/wallets/${encodeURIComponent(uid)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLedgerDrawer({
          loading: false,
          user: null,
          summary: null,
          error: json?.error || 'লেজার লোড করা যায়নি।',
        });
        return;
      }
      setLedgerDrawer({
        loading: false,
        user: json.user,
        summary: json.walletSummary,
      });
    } catch {
      setLedgerDrawer({
        loading: false,
        user: null,
        summary: null,
        error: 'সার্ভারের সাথে সংযোগ করা যায়নি।',
      });
    }
  };

  const handleSubmitPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    setPayBusy(true);
    try {
      const res = await fetch(`/api/admin/withdrawals/${payModal.item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: payModal.targetStatus,
          trxId: payTrxId.trim() || undefined,
          adminNote: payNote.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || 'উত্তোলন আপডেট করা যায়নি।');
      }
      onFeedback(
        'success',
        `উত্তোলন #${payModal.item.id} (${formatBnMoney(payModal.item.amountBdt)}) "${getWithdrawalStatusLabelBn(payModal.targetStatus)}" হয়েছে।`
      );
      setPayModal(null);
      setPayTrxId('');
      setPayNote('');
      await onRefresh();
    } catch (err: any) {
      onFeedback('error', err?.message || 'উত্তোলন আপডেট ব্যর্থ।');
    } finally {
      setPayBusy(false);
    }
  };

  const handleRejectWithdrawal = (item: any) => {
    setConfirmState({
      open: true,
      title: 'উত্তোলন অনুরোধ বাতিল করুন',
      targetName: `#${item.id} • ${item.displayShop} • ${formatBnMoney(item.amountBdt)}`,
      description: 'বাতিল করলে টাকাটি (যদি ইতিমধ্যে কাটা হয়ে থাকে) ব্যবহারকারীর ওয়ালেটে স্বয়ংক্রিয়ভাবে ফেরত দেওয়া হবে।',
      confirmLabel: 'বাতিল ও ফেরত দিন',
      tone: 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'বাতিলের কারণ',
      reasonPlaceholder: 'যেমন: অ্যাকাউন্ট নম্বর সঠিক নয় / তথ্য অসম্পূর্ণ...',
      onConfirm: async (reason) => {
        const res = await fetch(`/api/admin/withdrawals/${item.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: 'REJECTED',
            rejectionReason: reason,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'বাতিল করা যায়নি।');
        onFeedback('success', `উত্তোলন #${item.id} বাতিল করা হয়েছে।`);
        await onRefresh();
      },
    });
  };

  const handleExportCsv = () => {
    if (subTab === 'WALLETS') {
      downloadBanglaCsv(
        `zavora-wallets-${new Date().toISOString().slice(0, 10)}.csv`,
        ['নাম', 'ইমেইল', 'দোকান', 'ভূমিকা', 'ব্যবহারযোগ্য ব্যালেন্স', 'অপেক্ষমাণ টাকা', 'মোট উত্তোলন'],
        filteredWallets.map((wt) => [
          wt.fullName,
          wt.email,
          wt.shopName,
          wt.role === 'seller' ? 'সেলার' : 'রিসেলার',
          wt.withdrawableBalanceBdt ?? wt.currentBalanceBdt ?? wt.availableBalanceBdt ?? 0,
          wt.pendingProfitBdt ?? wt.pendingSettlementBdt ?? 0,
          wt.totalWithdrawnBdt || 0,
        ])
      );
    } else {
      downloadBanglaCsv(
        `zavora-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`,
        ['আইডি', 'দোকান', 'নাম', 'ভূমিকা', 'পরিমাণ', 'পদ্ধতি', 'অ্যাকাউন্ট', 'ব্যালেন্স যাচাই', 'স্ট্যাটাস', 'TrxID', 'তারিখ'],
        filteredWithdrawals.map((w) => [
          w.id,
          w.displayShop,
          w.displayName,
          w.role === 'seller' ? 'সেলার' : 'রিসেলার',
          w.amountBdt,
          getPayoutMethodLabelBn(w.payoutMethod),
          w.accountDetails || '',
          w.balanceOk ? 'সঠিক' : 'ঘাটতি',
          getWithdrawalStatusLabelBn(w.statusNorm),
          w.trxId || '',
          formatBnDate(w.createdAt),
        ])
      );
    }
  };

  const ledgerRows: any[] = Array.isArray(ledgerDrawer?.summary?.statementRows)
    ? ledgerDrawer!.summary.statementRows
    : Array.isArray(ledgerDrawer?.summary?.ledger)
      ? ledgerDrawer!.summary.ledger
      : Array.isArray(ledgerDrawer?.summary?.ledgerEntries)
        ? ledgerDrawer!.summary.ledgerEntries
        : [];

  return (
    <div className="space-y-4">
      {/* Header & Sub-tab switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">উত্তোলন</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            সেলার ও রিসেলারের উত্তোলন অনুরোধ, ব্যালেন্স যাচাই এবং প্রতিটি ইউজারের ওয়ালেট ও লেজার।
          </p>
        </div>

        <div className="flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 self-start lg:self-auto">
          {(
            [
              { id: 'QUEUE', label: `উত্তোলন কিউ (${totals.pendingCount + totals.sentCount})` },
              { id: 'HISTORY', label: `ইতিহাস (${totals.completedCount + totals.rejectedCount})` },
              { id: 'WALLETS', label: `ওয়ালেট ও লেজার (${walletSummaries.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === tab.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Totals That Strictly Add Up (Premium Fintech Glass Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 zavora-glass-stagger">
        <div className="zavora-glass-card zavora-glass-card-hover p-4">
          <p className="text-[11px] font-semibold text-amber-300">অপেক্ষমাণ</p>
          <p className="text-xl font-extrabold zavora-kpi-num-amber mt-1">
            <AnimatedCounter value={totals.pendingBdt} formatter={(n) => formatBnMoney(n)} />
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{totals.pendingCount} টি অনুরোধ</p>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4">
          <p className="text-[11px] font-semibold text-sky-300">পাঠানো হয়েছে</p>
          <p className="text-xl font-extrabold zavora-kpi-num-violet mt-1">
            <AnimatedCounter value={totals.sentBdt} formatter={(n) => formatBnMoney(n)} />
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{totals.sentCount} টি অনুরোধ</p>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4">
          <p className="text-[11px] font-semibold text-emerald-300">পরিশোধিত</p>
          <p className="text-xl font-extrabold zavora-kpi-num-emerald mt-1">
            <AnimatedCounter value={totals.completedBdt} formatter={(n) => formatBnMoney(n)} />
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{totals.completedCount} টি অনুরোধ</p>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4">
          <p className="text-[11px] font-semibold text-rose-300">বাতিল</p>
          <p className="text-xl font-extrabold text-rose-200 tabular-nums mt-1">
            <AnimatedCounter value={totals.rejectedBdt} formatter={(n) => formatBnMoney(n)} />
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">{totals.rejectedCount} টি অনুরোধ</p>
        </div>
        <div
          className="rounded-[22px] p-4 col-span-2 lg:col-span-1 border border-emerald-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_18px_40px_-18px_rgba(16,185,129,0.5)]"
          style={{
            background:
              'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(14, 165, 233, 0.18) 52%, rgba(99, 102, 241, 0.28) 100%)',
            backdropFilter: 'blur(22px)',
          }}
        >
          <p className="text-[11px] font-semibold text-emerald-100">মোট (সকল যোগফল)</p>
          <p className="text-xl font-extrabold zavora-kpi-num mt-1">
            <AnimatedCounter value={totals.totalBdt} formatter={(n) => formatBnMoney(n)} />
          </p>
          <p className="text-[11px] text-slate-200/80 tabular-nums mt-0.5">{totals.totalCount} টি অনুরোধ</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === 'WALLETS'
                ? 'নাম, ইমেইল বা দোকান খুঁজুন...'
                : 'আইডি, দোকান, অ্যাকাউন্ট বা TrxID খুঁজুন...'
            }
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as any)}
          className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800"
        >
          <option value="ALL">সব ভূমিকা</option>
          <option value="seller">শুধু সেলার</option>
          <option value="reseller">শুধু রিসেলার</option>
        </select>

        {subTab !== 'WALLETS' && (
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800"
          >
            <option value="ALL">সব সময়</option>
            <option value="TODAY">আজ</option>
            <option value="7D">গত ৭ দিন</option>
            <option value="30D">গত ৩০ দিন</option>
          </select>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={activeList.length === 0}
            className="h-10 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {subTab === 'WALLETS' ? (
          pageItems.length === 0 ? (
            <div className="p-6">
              <EmptyStateCard
                icon={Wallet}
                title="কোনো ওয়ালেট পাওয়া যায়নি"
                description="নির্বাচিত ফিল্টারের সাথে মিলিয়ে কোনো সেলার বা রিসেলারের ওয়ালেট নেই।"
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="py-3 px-4">ব্যবহারকারী ও দোকান</th>
                      <th className="py-3 px-3">ভূমিকা</th>
                      <th className="py-3 px-3 text-right">ব্যবহারযোগ্য ব্যালেন্স</th>
                      <th className="py-3 px-3 text-right">অপেক্ষমাণ টাকা</th>
                      <th className="py-3 px-3 text-right">মোট উত্তোলন</th>
                      <th className="py-3 px-4 text-right">লেজার</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {pageItems.map((wt: any) => {
                      const isSeller = String(wt.role || '').toLowerCase() === 'seller';
                      return (
                        <tr key={wt.uid} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{wt.shopName || wt.fullName}</p>
                            <p className="text-[11px] text-slate-500">{wt.fullName} • {wt.email}</p>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                isSeller
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isSeller ? 'সেলার' : 'রিসেলার'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums">
                            {formatBnMoney(wt.withdrawableBalanceBdt ?? wt.currentBalanceBdt ?? wt.availableBalanceBdt ?? 0)}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-700 tabular-nums">
                            {formatBnMoney(wt.pendingProfitBdt ?? wt.pendingSettlementBdt ?? 0)}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-700 tabular-nums">
                            {formatBnMoney(wt.totalWithdrawnBdt)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenLedger(wt.uid)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>লেজার দেখুন</span>
                            </button>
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
                totalItems={activeList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )
        ) : pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              icon={ArrowUpRight}
              title={
                subTab === 'QUEUE'
                  ? 'কোনো অপেক্ষমাণ উত্তোলন অনুরোধ নেই'
                  : 'কোনো উত্তোলন ইতিহাস নেই'
              }
              description="নতুন উত্তোলন অনুরোধ এলে সেটি এখানে ব্যালেন্স যাচাইসহ দেখাবে।"
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <th className="py-3 px-4">অনুরোধ ও তারিখ</th>
                    <th className="py-3 px-3">আবেদনকারী</th>
                    <th className="py-3 px-3">পদ্ধতি ও অ্যাকাউন্ট</th>
                    <th className="py-3 px-3 text-right">পরিমাণ ও ব্যালেন্স যাচাই</th>
                    <th className="py-3 px-3">স্ট্যাটাস</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pageItems.map((w: any) => {
                    const testFlag = isTestRecord(w.displayName, w.displayShop);
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 align-top">
                          <CopyIdButton value={`WD-${w.id}`} length={10} title="আইডি কপি" />
                          <p className="text-[11px] text-slate-500 mt-1">{formatBnDate(w.createdAt)}</p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-900">{w.displayShop}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                                w.role === 'seller'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {w.role === 'seller' ? 'সেলার' : 'রিসেলার'}
                            </span>
                            {testFlag && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                                TEST
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{w.displayName}</p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-semibold text-slate-800">{getPayoutMethodLabelBn(w.payoutMethod)}</p>
                          <p className="font-mono text-[11px] text-slate-600 mt-0.5">
                            {w.accountDetails || maskPayoutAccountNumber(w.maskedAccount || '') || '—'}
                          </p>
                          {w.trxId && (
                            <p className="font-mono text-[10px] text-emerald-700 mt-0.5">TrxID: {w.trxId}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-right">
                          <p className="font-bold text-slate-900 tabular-nums">{formatBnMoney(w.amountBdt)}</p>
                          <div className="mt-1 flex items-center justify-end gap-1">
                            {w.balanceOk ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                {w.alreadyReserved ? 'সংরক্ষিত' : 'পর্যাপ্ত'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                ঘাটতি
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                            বর্তমান: {formatBnMoney(w.currentBalanceBdt)}
                          </p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${getWithdrawalBadgeClasses(w.statusNorm)}`}>
                            {getWithdrawalStatusLabelBn(w.statusNorm)}
                          </span>
                          {w.rejectionReason && (
                            <p className="text-[11px] text-rose-600 mt-1 max-w-[180px]">{w.rejectionReason}</p>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top text-right">
                          {canApprove && ['PENDING', 'SENT'].includes(w.statusNorm) ? (
                            <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                              {w.statusNorm === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayModal({ item: w, targetStatus: 'SENT' });
                                    setPayTrxId('');
                                    setPayNote('');
                                  }}
                                  className="h-8 px-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>পাঠানো</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setPayModal({ item: w, targetStatus: 'COMPLETED' });
                                  setPayTrxId(w.trxId || '');
                                  setPayNote('');
                                }}
                                className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>পরিশোধিত</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectWithdrawal(w)}
                                className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>বাতিল</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenLedger(w.resellerUid)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              লেজার
                            </button>
                          )}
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
              totalItems={activeList.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Mark Sent / Completed Modal */}
      {payModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !payBusy && setPayModal(null)}
        >
          <form
            onSubmit={handleSubmitPay}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {payModal.targetStatus === 'COMPLETED' ? 'উত্তোলন পরিশোধ নিশ্চিত করুন' : 'টাকা পাঠানো হয়েছে চিহ্নিত করুন'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  #{payModal.item.id} • {payModal.item.displayShop} • {formatBnMoney(payModal.item.amountBdt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">ট্রানজেকশন আইডি (TrxID)</label>
                <input
                  type="text"
                  value={payTrxId}
                  onChange={(e) => setPayTrxId(e.target.value)}
                  placeholder="পেমেন্ট রেফারেন্স বা TrxID লিখুন..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">মন্তব্য (ঐচ্ছিক)</label>
                <textarea
                  rows={2}
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="সংক্ষিপ্ত নোট..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={payBusy}
                onClick={() => setPayModal(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={payBusy}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {payBusy ? 'সংরক্ষণ হচ্ছে...' : 'নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Ledger Slide-Over Drawer */}
      {ledgerDrawer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
          onClick={() => setLedgerDrawer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
          >
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-base font-bold text-slate-900">ওয়ালেট ও লেজার বিবরণ</h3>
                {ledgerDrawer.user && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {ledgerDrawer.user.shopName} ({ledgerDrawer.user.role === 'seller' ? 'সেলার' : 'রিসেলার'})
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLedgerDrawer(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {ledgerDrawer.loading ? (
                <p className="text-xs text-slate-500 text-center py-8">লেজার লোড হচ্ছে...</p>
              ) : ledgerDrawer.error ? (
                <EmptyStateCard icon={AlertTriangle} title="ত্রুটি" description={ledgerDrawer.error} />
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-[10px] text-slate-500">ব্যবহারযোগ্য</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatBnMoney(
                          ledgerDrawer.summary?.withdrawableBalanceBdt ??
                            ledgerDrawer.summary?.currentBalanceBdt ??
                            ledgerDrawer.summary?.availableBalanceBdt ??
                            0
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-[10px] text-slate-500">অপেক্ষমাণ</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatBnMoney(
                          ledgerDrawer.summary?.pendingProfitBdt ??
                            ledgerDrawer.summary?.pendingSettlementBdt ??
                            0
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-[10px] text-slate-500">মোট উত্তোলন</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatBnMoney(ledgerDrawer.summary?.totalWithdrawnBdt)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
                      লেজার লেনদেন ({ledgerRows.length})
                    </div>
                    {ledgerRows.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500">এখনো কোনো লেজার এন্ট্রি নেই।</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {ledgerRows.map((entry: any) => {
                          const meta = getLedgerEntryMetaBn(entry.entryType, Number(entry.amountBdt || 0));
                          const amt = Number(entry.amountBdt || 0);
                          return (
                            <div key={entry.id} className="p-3 flex items-start justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900">{meta.labelBn}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{entry.description}</p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {entry.transactionCode} • {formatBnDate(entry.createdAt)}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className={`font-bold tabular-nums ${amt >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                  {amt >= 0 ? '+' : ''}
                                  {formatBnMoney(amt)}
                                </p>
                                <p className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                                  ব্যালেন্স: {formatBnMoney(entry.runningBalanceAfterBdt ?? entry.balanceAfterBdt ?? 0)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
