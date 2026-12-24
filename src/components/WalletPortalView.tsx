import React, { useMemo, useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  CreditCard,
  Printer,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Star,
  Copy,
  Check,
  TrendingUp,
  RotateCcw,
  ShoppingBag,
  AlertTriangle,
  X,
  QrCode,
  Receipt,
} from 'lucide-react';
import {
  WalletSummarySnapshot,
  WalletStatementFilterCategory,
  WalletStatementDateRange,
  SalesDashboardPeriod,
  filterWalletStatementRows,
  computeWalletSalesAndProfitByPeriod,
  getPayoutMethodLabelBn,
  getWithdrawalStatusLabelBn,
  normalizeWithdrawalStatus,
  formatBdt,
  LanguageCode,
} from '../utils/businessRules';

export interface ConfiguredTopupMethodItem {
  method: 'BKASH' | 'NAGAD' | 'ROCKET';
  labelBn: string;
  number: string;
  qrUrl: string;
}

export interface PayoutAccountMaskedItem {
  id: number;
  method: 'BKASH' | 'NAGAD' | 'ROCKET' | 'BANK';
  methodLabelBn?: string;
  maskedAccount: string;
  accountName?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  isDefault: boolean;
}

export interface WalletPortalViewProps {
  lang?: LanguageCode;
  token: string;
  apiBasePrefix: string;
  portalRole: 'seller' | 'reseller';
  shopName: string;
  userUid: string;
  walletSummary: WalletSummarySnapshot;
  walletSettings: {
    minWithdrawBdt: number;
    withdrawTimingTextBn: string;
    configuredTopupMethods: ConfiguredTopupMethodItem[];
  };
  payoutAccounts: PayoutAccountMaskedItem[];
  withdrawals: any[];
  topupRequests: any[];
  orders: any[];
  onRefresh: () => Promise<void>;
  onOpenOrderById?: (orderId: number) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type WalletSubTab = 'statement' | 'sales' | 'withdrawals' | 'topups' | 'accounts';

export const WalletPortalView: React.FC<WalletPortalViewProps> = ({
  lang = 'bn',
  token,
  apiBasePrefix,
  portalRole,
  shopName,
  userUid,
  walletSummary,
  walletSettings,
  payoutAccounts,
  withdrawals,
  topupRequests,
  orders,
  onRefresh,
  onOpenOrderById,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<WalletSubTab>('statement');
  const [stmtCategory, setStmtCategory] = useState<WalletStatementFilterCategory>('ALL');
  const [stmtRange, setStmtRange] = useState<WalletStatementDateRange>('ALL');
  const [salesPeriod, setSalesPeriod] = useState<SalesDashboardPeriod>('all');
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Bottom-sheet modals
  const [showWithdrawSheet, setShowWithdrawSheet] = useState(false);
  const [withdrawAmountInput, setWithdrawAmountInput] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [withdrawIdempKey, setWithdrawIdempKey] = useState('');

  const [showTopupSheet, setShowTopupSheet] = useState(false);
  const [topupMethod, setTopupMethod] = useState<'BKASH' | 'NAGAD' | 'ROCKET'>('BKASH');
  const [topupAmountInput, setTopupAmountInput] = useState('');
  const [topupSenderInput, setTopupSenderInput] = useState('');
  const [topupTrxInput, setTopupTrxInput] = useState('');
  const [topupIdempKey, setTopupIdempKey] = useState('');
  const [topupBusy, setTopupBusy] = useState(false);
  const [copiedNum, setCopiedNum] = useState<string | null>(null);

  const [showAccountSheet, setShowAccountSheet] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<number | null>(null);
  const [accMethod, setAccMethod] = useState<'BKASH' | 'NAGAD' | 'ROCKET' | 'BANK'>('BKASH');
  const [accNumber, setAccNumber] = useState('');
  const [accName, setAccName] = useState('');
  const [accBankName, setAccBankName] = useState('');
  const [accBranchName, setAccBranchName] = useState('');
  const [accIsDefault, setAccIsDefault] = useState(true);
  const [accBusy, setAccBusy] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState<PayoutAccountMaskedItem | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const minWithdraw = Math.max(10, Number(walletSettings?.minWithdrawBdt ?? 100));
  const timingTextBn =
    walletSettings?.withdrawTimingTextBn || 'সাধারণত ২৪ ঘণ্টার মধ্যে পাঠানো হয়';
  const configuredChannels = walletSettings?.configuredTopupMethods || [];

  const filteredStatement = useMemo(
    () =>
      filterWalletStatementRows(walletSummary.statementRows || [], {
        category: stmtCategory,
        dateRange: stmtRange,
      }),
    [walletSummary.statementRows, stmtCategory, stmtRange]
  );

  const salesMetrics = useMemo(
    () =>
      computeWalletSalesAndProfitByPeriod(orders || [], {
        period: salesPeriod,
        viewerUid: userUid,
        viewerRole: portalRole,
      }),
    [orders, salesPeriod, userUid, portalRole]
  );

  const openWithdrawModal = () => {
    const defAcc = payoutAccounts.find((a) => a.isDefault) || payoutAccounts[0] || null;
    setSelectedAccountId(defAcc ? defAcc.id : null);
    setWithdrawAmountInput('');
    setWithdrawIdempKey(`wdr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setShowWithdrawSheet(true);
  };

  const openTopupModal = () => {
    if (configuredChannels.length > 0) {
      setTopupMethod(configuredChannels[0].method);
    }
    setTopupAmountInput('');
    setTopupSenderInput('');
    setTopupTrxInput('');
    setTopupIdempKey(`topup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setShowTopupSheet(true);
  };

  const openAddAccountModal = () => {
    setEditingAccountId(null);
    setAccMethod('BKASH');
    setAccNumber('');
    setAccName('');
    setAccBankName('');
    setAccBranchName('');
    setAccIsDefault(payoutAccounts.length === 0);
    setShowAccountSheet(true);
  };

  const openEditAccountModal = async (acc: PayoutAccountMaskedItem) => {
    setAccBusy(true);
    setEditingAccountId(acc.id);
    setAccMethod(acc.method);
    setAccName(acc.accountName || '');
    setAccBankName(acc.bankName || '');
    setAccBranchName(acc.branchName || '');
    setAccIsDefault(Boolean(acc.isDefault));
    setAccNumber('');
    setShowAccountSheet(true);
    try {
      const res = await fetch(`${apiBasePrefix}/payout-accounts/${acc.id}`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.payoutAccount?.accountNumber) {
        setAccNumber(String(data.payoutAccount.accountNumber));
      }
    } catch {
      onNotify('error', 'অ্যাকাউন্টের সম্পূর্ণ নম্বর লোড করা যায়নি।');
    } finally {
      setAccBusy(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accBusy) return;
    setAccBusy(true);
    try {
      const url = editingAccountId
        ? `${apiBasePrefix}/payout-accounts/${editingAccountId}`
        : `${apiBasePrefix}/payout-accounts`;
      const method = editingAccountId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify({
          method: accMethod,
          accountNumber: accNumber.trim(),
          accountName: accName.trim() || null,
          bankName: accMethod === 'BANK' ? accBankName.trim() : null,
          branchName: accMethod === 'BANK' ? accBranchName.trim() : null,
          isDefault: accIsDefault,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'অ্যাকাউন্ট সংরক্ষণ করা যায়নি।');
        return;
      }
      onNotify(
        'success',
        editingAccountId ? 'পেমেন্ট অ্যাকাউন্ট আপডেট হয়েছে।' : 'নতুন পেমেন্ট অ্যাকাউন্ট যোগ হয়েছে।'
      );
      setShowAccountSheet(false);
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা! অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setAccBusy(false);
    }
  };

  const handleSetDefaultAccount = async (acc: PayoutAccountMaskedItem) => {
    try {
      const res = await fetch(`${apiBasePrefix}/payout-accounts/${acc.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ isDefault: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'প্রধান অ্যাকাউন্ট সেট করা যায়নি।');
        return;
      }
      onNotify('success', 'প্রধান পেমেন্ট অ্যাকাউন্ট আপডেট হয়েছে।');
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা।');
    }
  };

  const handleDeleteAccount = async (acc: PayoutAccountMaskedItem) => {
    try {
      const res = await fetch(`${apiBasePrefix}/payout-accounts/${acc.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'অ্যাকাউন্ট মুছে ফেলা যায়নি।');
        return;
      }
      setConfirmDeleteAccount(null);
      onNotify('success', 'পেমেন্ট অ্যাকাউন্ট মুছে ফেলা হয়েছে।');
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা।');
    }
  };

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawBusy) return;
    const amt = Math.floor(Number(withdrawAmountInput) || 0);
    if (amt < minWithdraw) {
      onNotify('error', `সর্বনিম্ন উত্তোলনযোগ্য পরিমাণ ৳${minWithdraw}।`);
      return;
    }
    if (amt > walletSummary.withdrawableBalanceBdt) {
      onNotify(
        'error',
        `উত্তোলনযোগ্য ব্যালেন্স (৳${walletSummary.withdrawableBalanceBdt}) এর চেয়ে বেশি তোলা যাবে না।`
      );
      return;
    }
    if (!selectedAccountId) {
      onNotify('error', 'অনুগ্রহ করে একটি সেভ করা পেমেন্ট অ্যাকাউন্ট নির্বাচন করুন।');
      return;
    }

    setWithdrawBusy(true);
    try {
      const res = await fetch(`${apiBasePrefix}/withdrawals`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          amountBdt: amt,
          payoutAccountId: selectedAccountId,
          idempotencyKey: withdrawIdempKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'উত্তোলন রিকোয়েস্ট জমা দেওয়া যায়নি।');
        return;
      }
      onNotify('success', 'টাকা উত্তোলনের রিকোয়েস্ট সফলভাবে জমা হয়েছে।');
      setShowWithdrawSheet(false);
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা।');
    } finally {
      setWithdrawBusy(false);
    }
  };

  const handleSubmitTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topupBusy) return;
    const amt = Math.floor(Number(topupAmountInput) || 0);
    if (amt < 10) {
      onNotify('error', 'সঠিক টাকার পরিমাণ দিন (সর্বনিম্ন ৳10)।');
      return;
    }
    if (topupSenderInput.trim().length < 11) {
      onNotify('error', 'যে নম্বর থেকে টাকা পাঠিয়েছেন তার ১১ সংখ্যার নম্বর দিন।');
      return;
    }
    if (topupTrxInput.trim().length < 4) {
      onNotify('error', 'সঠিক TrxID দিন।');
      return;
    }

    setTopupBusy(true);
    try {
      const res = await fetch(`${apiBasePrefix}/topup-requests`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          amountBdt: amt,
          method: topupMethod,
          senderNumber: topupSenderInput.trim(),
          trxId: topupTrxInput.trim(),
          idempotencyKey: topupIdempKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'টপ-আপ রিকোয়েস্ট জমা দেওয়া যায়নি।');
        return;
      }
      onNotify(
        'success',
        'টপ-আপ রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন যাচাই করে অনুমোদন করলে ওয়ালেটে যোগ হবে।'
      );
      setShowTopupSheet(false);
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা।');
    } finally {
      setTopupBusy(false);
    }
  };

  const handleExportStatementCsv = () => {
    const header = 'Date,Type,OrderNumber,AmountBDT,RunningBalanceBDT,Note';
    const lines = filteredStatement.map((row) =>
      [
        new Date(row.createdAt).toISOString(),
        `"${row.labelBn.replace(/"/g, '""')}"`,
        row.orderNumber || '',
        row.amountBdt,
        row.runningBalanceAfterBdt,
        `"${(row.description || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zavora-wallet-statement-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeTopupChannel =
    configuredChannels.find((c) => c.method === topupMethod) || configuredChannels[0] || null;

  return (
    <div data-testid="wallet-portal-view" className="space-y-5">
      {/* Header & Primary Action Buttons */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
            <Wallet className="w-3.5 h-3.5 text-[#990000]" />
            <span>
              {portalRole === 'seller' ? 'সেলার ওয়ালেট ও পেআউট' : 'রিসেলার ওয়ালেট ও লাভ'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            {shopName || 'আমার ওয়ালেট'}
          </h2>
          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span>সর্বনিম্ন উত্তোলন: ৳{minWithdraw}</span>
            <span>•</span>
            <span>{timingTextBn}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            data-testid="wallet-open-withdraw-btn"
            onClick={openWithdrawModal}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-2xs"
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>টাকা উত্তোলন</span>
          </button>
          <button
            type="button"
            data-testid="wallet-open-topup-btn"
            onClick={openTopupModal}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-2xs"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>ওয়ালেটে টাকা যোগ</span>
          </button>
          <button
            type="button"
            data-testid="wallet-open-add-account-btn"
            onClick={openAddAccountModal}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>অ্যাকাউন্ট যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* 5 Exact Ledger-Derived Balance Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div
          data-testid="wallet-kpi-current-balance"
          className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-1.5"
        >
          <div className="text-[11px] font-semibold text-slate-500">বর্তমান ব্যালেন্স</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-900">
            {formatBdt(walletSummary.currentBalanceBdt, lang)}
          </div>
          <div className="text-[11px] text-slate-400">লেজার ভিত্তিক মোট স্থিতি</div>
        </div>

        <div
          data-testid="wallet-kpi-withdrawable-balance"
          className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 shadow-2xs space-y-1.5"
        >
          <div className="text-[11px] font-bold text-emerald-800">উত্তোলনযোগ্য ব্যালেন্স</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-emerald-700">
            {formatBdt(walletSummary.withdrawableBalanceBdt, lang)}
          </div>
          <div className="text-[11px] text-emerald-700/80">
            {walletSummary.pendingWithdrawTotalBdt > 0
              ? `হোল্ড: ৳${walletSummary.pendingWithdrawTotalBdt}`
              : 'এখনই তোলা যাবে'}
          </div>
        </div>

        <div
          data-testid="wallet-kpi-pending-profit"
          className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 shadow-2xs space-y-1.5"
        >
          <div className="text-[11px] font-bold text-amber-800">অপেক্ষমাণ লাভ</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-amber-700">
            {formatBdt(walletSummary.pendingProfitBdt, lang)}
          </div>
          <div className="text-[11px] text-amber-700/80">ডেলিভারির পর যুক্ত হবে</div>
        </div>

        <div
          data-testid="wallet-kpi-total-profit"
          className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-1.5"
        >
          <div className="text-[11px] font-semibold text-slate-500">মোট লাভ</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-indigo-700">
            {formatBdt(walletSummary.totalProfitBdt, lang)}
          </div>
          <div className="text-[11px] text-slate-400">সর্বমোট অর্জিত নিট আয়</div>
        </div>

        <div
          data-testid="wallet-kpi-total-withdrawn"
          className="col-span-2 sm:col-span-1 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-1.5"
        >
          <div className="text-[11px] font-semibold text-slate-500">মোট উত্তোলন</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono text-slate-900">
            {formatBdt(walletSummary.totalWithdrawnBdt, lang)}
          </div>
          <div className="text-[11px] text-slate-400">সফলভাবে সম্পন্ন পেআউট</div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-2xs">
        {(
          [
            { key: 'statement', label: 'ব্যালেন্স স্টেটমেন্ট', count: walletSummary.statementRows.length },
            { key: 'sales', label: 'বিক্রয় ও লাভ' },
            { key: 'withdrawals', label: 'উত্তোলন ইতিহাস', count: withdrawals.length },
            { key: 'topups', label: 'টপ-আপ ইতিহাস', count: topupRequests.length },
            { key: 'accounts', label: 'পেমেন্ট অ্যাকাউন্টস', count: payoutAccounts.length },
          ] as { key: WalletSubTab; label: string; count?: number }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            data-testid={`wallet-tab-${tab.key}`}
            onClick={() => setSubTab(tab.key)}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
              subTab === tab.key
                ? 'bg-[#990000] text-white shadow-2xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                  subTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: STATEMENT */}
      {subTab === 'statement' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'সব' },
                  { id: 'CREDIT', label: 'জমা' },
                  { id: 'DEBIT', label: 'কাটা' },
                  { id: 'PROFIT', label: 'লাভ' },
                  { id: 'WITHDRAW', label: 'উত্তোলন' },
                ] as { id: WalletStatementFilterCategory; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStmtCategory(f.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    stmtCategory === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                {(
                  [
                    { id: 'TODAY', label: 'আজ' },
                    { id: 'WEEK', label: 'এই সপ্তাহ' },
                    { id: 'MONTH', label: 'এই মাস' },
                    { id: 'ALL', label: 'সব' },
                  ] as { id: WalletStatementDateRange; label: string }[]
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setStmtRange(d.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      stmtRange === d.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট</span>
              </button>
              <button
                type="button"
                onClick={handleExportStatementCsv}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ডাউনলোড</span>
              </button>
            </div>
          </div>

          {filteredStatement.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              নির্বাচিত ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredStatement.map((row) => {
                const isCredit = row.amountBdt >= 0;
                return (
                  <div
                    key={row.id}
                    data-testid={`statement-row-${row.id}`}
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/40 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            isCredit
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="w-3 h-3" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          {row.labelBn}
                        </span>
                        {row.orderId && row.orderNumber && (
                          <button
                            type="button"
                            onClick={() => onOpenOrderById?.(row.orderId!)}
                            className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-mono font-bold hover:underline cursor-pointer"
                          >
                            #{row.orderNumber}
                          </button>
                        )}
                        <span className="text-[11px] font-mono text-slate-400">
                          {new Date(row.createdAt).toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 break-words">{row.description}</p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div
                        className={`text-sm sm:text-base font-extrabold font-mono ${
                          isCredit ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isCredit ? '+' : ''}
                        {formatBdt(row.amountBdt, lang)}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        ব্যালেন্স: ৳{row.runningBalanceAfterBdt.toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SALES & PROFIT */}
      {subTab === 'sales' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">বিক্রয় ও লাভের হিসাব</h3>
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'today', label: 'আজ' },
                  { id: 'yesterday', label: 'গতকাল' },
                  { id: 'weekly', label: 'সাপ্তাহিক' },
                  { id: 'monthly', label: 'মাসিক' },
                  { id: 'all', label: 'সব' },
                ] as { id: SalesDashboardPeriod; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSalesPeriod(p.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    salesPeriod === p.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShoppingBag className="w-3.5 h-3.5 text-[#990000]" />
                <span>মোট বিক্রি</span>
              </div>
              <div className="text-xl font-extrabold font-mono text-slate-900">
                {formatBdt(salesMetrics.totalSalesBdt, lang)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>ডেলিভারি</span>
              </div>
              <div className="text-xl font-extrabold font-mono text-emerald-700">
                {salesMetrics.deliveredCount} টি
              </div>
            </div>

            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-rose-800">
                <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                <span>রিটার্ন</span>
              </div>
              <div className="text-xl font-extrabold font-mono text-rose-700">
                {salesMetrics.returnedCount} টি
              </div>
            </div>

            <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-indigo-800">
                <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                <span>মোট লাভ</span>
              </div>
              <div className="text-xl font-extrabold font-mono text-indigo-700">
                {formatBdt(salesMetrics.totalProfitBdt, lang)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WITHDRAWALS HISTORY */}
      {subTab === 'withdrawals' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">উত্তোলন ইতিহাস</h3>
            <button
              type="button"
              onClick={openWithdrawModal}
              className="px-3 py-1.5 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
            >
              নতুন উত্তোলন
            </button>
          </div>

          {withdrawals.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              এখনও কোনো টাকা উত্তোলনের রিকোয়েস্ট নেই।
            </div>
          ) : (
            <div className="space-y-2.5">
              {withdrawals.map((w: any) => {
                const nSt = normalizeWithdrawalStatus(w.status);
                const statusBadge =
                  nSt === 'COMPLETED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : nSt === 'SENT'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : nSt === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';
                return (
                  <div
                    key={w.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold font-mono text-slate-900">
                            {formatBdt(w.amountBdt, lang)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${statusBadge}`}
                          >
                            {getWithdrawalStatusLabelBn(w.status)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 font-mono">
                          {getPayoutMethodLabelBn(w.payoutMethod)} • {w.maskedAccount || w.accountDetails}
                        </div>
                      </div>
                      <div className="text-right text-[11px] font-mono text-slate-500">
                        <div>#{w.id}</div>
                        <div>
                          {w.createdAt ? new Date(w.createdAt).toLocaleDateString('en-GB') : ''}
                        </div>
                      </div>
                    </div>
                    {w.trxId && (
                      <div className="text-[11px] font-mono text-emerald-700">
                        TrxID: {w.trxId}
                      </div>
                    )}
                    {nSt === 'REJECTED' && (w.rejectionReason || w.adminNote) && (
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                        বাতিলের কারণ: {w.rejectionReason || w.adminNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TOP-UP HISTORY */}
      {subTab === 'topups' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">টপ-আপ রিকোয়েস্ট ইতিহাস</h3>
            <button
              type="button"
              onClick={openTopupModal}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              টাকা যোগ করুন
            </button>
          </div>

          {topupRequests.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              এখনও কোনো টপ-আপ রিকোয়েস্ট নেই।
            </div>
          ) : (
            <div className="space-y-2.5">
              {topupRequests.map((tr: any) => {
                const badge =
                  tr.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : tr.status === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';
                const label =
                  tr.status === 'APPROVED'
                    ? 'অনুমোদিত'
                    : tr.status === 'REJECTED'
                    ? 'বাতিল'
                    : 'অপেক্ষমাণ';
                return (
                  <div
                    key={tr.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold font-mono text-slate-900">
                          {formatBdt(tr.amountBdt, lang)}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${badge}`}>
                          {label}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        {getPayoutMethodLabelBn(tr.method)} • TrxID: {tr.trxId}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      প্রেরক নম্বর: {tr.senderNumber}
                    </div>
                    {tr.status === 'REJECTED' && tr.rejectionReason && (
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                        বাতিলের কারণ: {tr.rejectionReason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PAYOUT ACCOUNTS */}
      {subTab === 'accounts' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">সেভ করা পেমেন্ট অ্যাকাউন্টস</h3>
              <p className="text-xs text-slate-500">
                নিরাপত্তার জন্য তালিকাতে অ্যাকাউন্ট নম্বরের শেষ ৩ সংখ্যা ছাড়া বাকি অংশ লুকানো থাকে।
              </p>
            </div>
            <button
              type="button"
              onClick={openAddAccountModal}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#990000] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন অ্যাকাউন্ট</span>
            </button>
          </div>

          {payoutAccounts.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-xs text-slate-500">
                এখনও কোনো পেমেন্ট অ্যাকাউন্ট যোগ করা হয়নি।
              </p>
              <button
                type="button"
                onClick={openAddAccountModal}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                প্রথম অ্যাকাউন্ট যোগ করুন
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {payoutAccounts.map((acc) => (
                <div
                  key={acc.id}
                  data-testid={`payout-account-card-${acc.id}`}
                  className={`p-4 rounded-xl border space-y-3 ${
                    acc.isDefault
                      ? 'border-[#990000]/40 bg-red-50/20'
                      : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {getPayoutMethodLabelBn(acc.method)}
                        </span>
                        {acc.isDefault && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#990000] text-white text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5" /> প্রধান
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-mono font-bold text-slate-900 mt-1">
                        {acc.maskedAccount}
                      </div>
                      {acc.accountName && (
                        <div className="text-xs text-slate-600">{acc.accountName}</div>
                      )}
                      {acc.method === 'BANK' && acc.bankName && (
                        <div className="text-[11px] text-slate-500">
                          {acc.bankName}
                          {acc.branchName ? ` — ${acc.branchName}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="সম্পাদনা"
                        onClick={() => openEditAccountModal(acc)}
                        className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="মুছুন"
                        onClick={() => setConfirmDeleteAccount(acc)}
                        className="p-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {!acc.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAccount(acc)}
                      className="text-xs font-bold text-[#990000] hover:underline cursor-pointer"
                    >
                      প্রধান অ্যাকাউন্ট হিসেবে সেট করুন
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BOTTOM-SHEET: WITHDRAW */}
      {showWithdrawSheet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">টাকা উত্তোলন করুন</h3>
                <p className="text-xs text-slate-500 mt-0.5">{timingTextBn}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowWithdrawSheet(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-900">উত্তোলনযোগ্য ব্যালেন্স</span>
              <span className="text-base font-extrabold font-mono text-emerald-700">
                {formatBdt(walletSummary.withdrawableBalanceBdt, lang)}
              </span>
            </div>

            <form onSubmit={handleSubmitWithdraw} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    টাকার পরিমাণ (সর্বনিম্ন ৳{minWithdraw})
                  </label>
                  {walletSummary.withdrawableBalanceBdt >= minWithdraw && (
                    <button
                      type="button"
                      onClick={() =>
                        setWithdrawAmountInput(String(walletSummary.withdrawableBalanceBdt))
                      }
                      className="text-[11px] font-bold text-[#990000] hover:underline cursor-pointer"
                    >
                      সর্বোচ্চ: ৳{walletSummary.withdrawableBalanceBdt}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  min={minWithdraw}
                  value={withdrawAmountInput}
                  onChange={(e) => setWithdrawAmountInput(e.target.value)}
                  placeholder={`যেমন: ${minWithdraw}`}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-mono font-bold focus:outline-none focus:border-[#990000]"
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">পেমেন্ট অ্যাকাউন্ট নির্বাচন করুন</label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowWithdrawSheet(false);
                      openAddAccountModal();
                    }}
                    className="text-xs font-bold text-[#990000] hover:underline cursor-pointer"
                  >
                    + নতুন অ্যাকাউন্ট
                  </button>
                </div>

                {payoutAccounts.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center space-y-2">
                    <p className="text-xs text-slate-600">কোনো পেমেন্ট অ্যাকাউন্ট সেভ করা নেই।</p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowWithdrawSheet(false);
                        openAddAccountModal();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      অ্যাকাউন্ট যোগ করুন
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {payoutAccounts.map((acc) => (
                      <label
                        key={acc.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition ${
                          selectedAccountId === acc.id
                            ? 'border-[#990000] bg-red-50/30'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="withdrawAccount"
                            checked={selectedAccountId === acc.id}
                            onChange={() => setSelectedAccountId(acc.id)}
                            className="accent-[#990000]"
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{getPayoutMethodLabelBn(acc.method)}</span>
                              {acc.isDefault && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px]">
                                  প্রধান
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-mono text-slate-600">
                              {acc.maskedAccount} {acc.accountName ? `• ${acc.accountName}` : ''}
                            </div>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={withdrawBusy || payoutAccounts.length === 0}
                className="w-full min-h-[46px] rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                {withdrawBusy ? 'প্রসেস হচ্ছে...' : 'উত্তোলন রিকোয়েস্ট পাঠান'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BOTTOM-SHEET: TOP-UP */}
      {showTopupSheet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">ওয়ালেটে টাকা যোগ করুন</h3>
              <button
                type="button"
                onClick={() => setShowTopupSheet(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {configuredChannels.length === 0 ? (
              <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" />
                <div className="text-sm font-bold text-amber-900">
                  ওয়ালেট টপ-আপ মাধ্যম এখনও চালু করা হয়নি
                </div>
                <p className="text-xs text-amber-800">
                  অ্যাডমিন পেমেন্ট নম্বর সেট করার পর এখান থেকে টাকা যোগ করার আবেদন করতে পারবেন।
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitTopup} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    পেমেন্ট মাধ্যম নির্বাচন করুন
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {configuredChannels.map((ch) => (
                      <button
                        key={ch.method}
                        type="button"
                        onClick={() => setTopupMethod(ch.method)}
                        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          topupMethod === ch.method
                            ? 'border-[#990000] bg-red-50/40 text-[#990000]'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {getPayoutMethodLabelBn(ch.method)}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTopupChannel && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-slate-500">
                          নিচের Zavora {getPayoutMethodLabelBn(activeTopupChannel.method)} নম্বরে Send Money করুন
                        </div>
                        <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5">
                          {activeTopupChannel.number}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(activeTopupChannel.number);
                          setCopiedNum(activeTopupChannel.number);
                          setTimeout(() => setCopiedNum(null), 1800);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedNum === activeTopupChannel.number ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>কপি</span>
                          </>
                        )}
                      </button>
                    </div>
                    {activeTopupChannel.qrUrl && (
                      <div className="pt-2 border-t border-slate-200 flex flex-col items-center gap-1.5">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>QR কোড স্ক্যান করেও পাঠাতে পারেন</span>
                        </div>
                        <img
                          src={activeTopupChannel.qrUrl}
                          alt="Zavora Top-up QR"
                          className="w-36 h-36 object-contain rounded-xl border border-slate-200 bg-white p-1"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">টাকার পরিমাণ</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={10}
                    value={topupAmountInput}
                    onChange={(e) => setTopupAmountInput(e.target.value)}
                    placeholder="যেমন: 1000"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-mono font-bold focus:outline-none focus:border-[#990000]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    যে নম্বর থেকে টাকা পাঠিয়েছেন
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={topupSenderInput}
                    onChange={(e) => setTopupSenderInput(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#990000]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Transaction ID (TrxID)
                  </label>
                  <input
                    type="text"
                    value={topupTrxInput}
                    onChange={(e) => setTopupTrxInput(e.target.value)}
                    placeholder="যেমন: TRX882910"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#990000]"
                    required
                  />
                </div>

                <p className="text-[11px] text-slate-500">
                  রিকোয়েস্ট জমা দেওয়ার পর অ্যাডমিন যাচাই করে অনুমোদন দিলে ব্যালেন্স ওয়ালেটে যোগ হবে।
                </p>

                <button
                  type="submit"
                  disabled={topupBusy}
                  className="w-full min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {topupBusy ? 'জমা হচ্ছে...' : 'টপ-আপ রিকোয়েস্ট জমা দিন'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM-SHEET: ADD / EDIT PAYOUT ACCOUNT */}
      {showAccountSheet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingAccountId ? 'পেমেন্ট অ্যাকাউন্ট সম্পাদনা' : 'নতুন পেমেন্ট অ্যাকাউন্ট যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAccountSheet(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">পেমেন্ট মেথড</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['BKASH', 'NAGAD', 'ROCKET', 'BANK'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAccMethod(m)}
                      className={`min-h-[42px] px-2 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        accMethod === m
                          ? 'border-[#990000] bg-red-50/40 text-[#990000]'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {getPayoutMethodLabelBn(m)}
                    </button>
                  ))}
                </div>
              </div>

              {accMethod === 'BANK' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">ব্যাংকের নাম</label>
                    <input
                      type="text"
                      value={accBankName}
                      onChange={(e) => setAccBankName(e.target.value)}
                      placeholder="যেমন: Dutch-Bangla Bank"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">ব্রাঞ্চের নাম</label>
                    <input
                      type="text"
                      value={accBranchName}
                      onChange={(e) => setAccBranchName(e.target.value)}
                      placeholder="যেমন: Dhanmondi"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {accMethod === 'BANK' ? 'অ্যাকাউন্ট নম্বর' : 'মোবাইল নম্বর (১১ সংখ্যা)'}
                </label>
                <input
                  type={accMethod === 'BANK' ? 'text' : 'tel'}
                  inputMode="numeric"
                  value={accNumber}
                  onChange={(e) => setAccNumber(e.target.value)}
                  placeholder={accMethod === 'BANK' ? 'Account Number' : '01XXXXXXXXX'}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#990000]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  অ্যাকাউন্ট হোল্ডারের নাম {accMethod !== 'BANK' ? '(ঐচ্ছিক)' : ''}
                </label>
                <input
                  type="text"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder="অ্যাকাউন্টধারীর পূর্ণ নাম"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                  required={accMethod === 'BANK'}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accIsDefault}
                  onChange={(e) => setAccIsDefault(e.target.checked)}
                  className="accent-[#990000] w-4 h-4"
                />
                <span>প্রধান (Default) অ্যাকাউন্ট হিসেবে সেট করুন</span>
              </label>

              <button
                type="submit"
                disabled={accBusy}
                className="w-full min-h-[46px] rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                {accBusy ? 'সংরক্ষণ হচ্ছে...' : 'অ্যাকাউন্ট সংরক্ষণ করুন'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE PAYOUT ACCOUNT */}
      {confirmDeleteAccount && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">অ্যাকাউন্ট মুছে ফেলবেন?</h3>
            <p className="text-xs text-slate-600">
              {getPayoutMethodLabelBn(confirmDeleteAccount.method)} ({confirmDeleteAccount.maskedAccount})
              অ্যাকাউন্টটি আপনার তালিকা থেকে মুছে ফেলা হবে। পুরোনো উত্তোলনের ইতিহাস অপরিবর্তিত থাকবে।
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleDeleteAccount(confirmDeleteAccount)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, মুছুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE STATEMENT VIEW MODAL (In-App Print without window.open) */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Receipt className="w-4 h-4 text-[#990000]" />
                <span>ওয়ালেট স্টেটমেন্ট প্রিন্ট ভিউ</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-base font-extrabold text-slate-900">Zavora Express — ওয়ালেট স্টেটমেন্ট</div>
                  <div className="text-xs text-slate-600 mt-0.5">শপ: {shopName}</div>
                </div>
                <div className="text-right text-xs font-mono text-slate-600">
                  <div>বর্তমান ব্যালেন্স: {formatBdt(walletSummary.currentBalanceBdt, lang)}</div>
                  <div>উত্তোলনযোগ্য: {formatBdt(walletSummary.withdrawableBalanceBdt, lang)}</div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {filteredStatement.map((r) => (
                  <div
                    key={r.id}
                    className="py-2 border-b border-slate-100 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {r.labelBn} {r.orderNumber ? `(#${r.orderNumber})` : ''}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(r.createdAt).toLocaleString('en-GB')} • {r.description}
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div className={r.amountBdt >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                        {r.amountBdt >= 0 ? '+' : ''}
                        {formatBdt(r.amountBdt, lang)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ব্যালেন্স: ৳{r.runningBalanceAfterBdt}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
