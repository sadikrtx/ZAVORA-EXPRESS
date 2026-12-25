import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  PackageX,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  CopyIdButton,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  isTestRecord,
} from './adminSharedUi';
import {
  UNIFIED_LOSS_DAMAGE_EVENT,
  addUnifiedDamageRecord,
  addUnifiedLostRecord,
  deleteUnifiedDamageRecord,
  deleteUnifiedLostRecord,
  loadUnifiedLossDamageStore,
} from '../../utils/productCustomerLossDamageSync';
import { loadLossDamageWorkspace } from '../../utils/lossDamageStore';

interface AdminRefundsDisputesViewProps {
  token: string;
  onRefreshConsole: () => void | Promise<void>;
  onShowNotice?: (type: 'success' | 'error', text: string) => void;
}

interface RefundDisputeCase {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  district: string;
  orderTotalBdt: number;
  amountBdt: number;
  refundedAmountBdt: number;
  reason: string;
  evidence: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  requestedBy: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  resolveReason: string | null;
  ledgerAppliedOnce: boolean;
  ledgerTransactionCode: string | null;
  ledgerAmountBdt: number;
}

interface EligibleOrderOption {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmountBdt: number;
  orderStatus: string;
  paymentStatus: string;
  refundAmountBdt: number;
  hasLedgerRefund: boolean;
}

function getDisputeStatusMeta(status: string): { labelBn: string; classes: string } {
  const s = String(status || '').toUpperCase();
  if (s === 'APPROVED') {
    return { labelBn: 'অনুমোদিত', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (s === 'REJECTED') {
    return { labelBn: 'প্রত্যাখ্যাত', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  return { labelBn: 'অপেক্ষমাণ', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
}

export const AdminRefundsDisputesView: React.FC<AdminRefundsDisputesViewProps> = ({
  token,
  onRefreshConsole,
  onShowNotice,
}) => {
  const [section, setSection] = useState<'REFUNDS' | 'LOSS_DAMAGE'>('REFUNDS');

  // Refunds & Disputes state (real DB API)
  const [cases, setCases] = useState<RefundDisputeCase[]>([]);
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  // Create dispute modal state (empty defaults, NO fake pre-filled numbers)
  const [createOpen, setCreateOpen] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [amountInput, setAmountInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Loss / Damage separate real section state (strictly scrubbed of all legacy fake seeds)
  const [lossTick, setLossTick] = useState(0);
  const [lossFormOpen, setLossFormOpen] = useState(false);
  const [lossKind, setLossKind] = useState<'DAMAGE' | 'LOST'>('DAMAGE');
  const [lossProductTitle, setLossProductTitle] = useState('');
  const [lossOrderNumber, setLossOrderNumber] = useState('');
  const [lossQty, setLossQty] = useState('');
  const [lossAmount, setLossAmount] = useState('');
  const [lossNote, setLossNote] = useState('');
  const [lossFormError, setLossFormError] = useState<string | null>(null);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/refunds-disputes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || 'রিফান্ড ও ডিসপুট তথ্য লোড করা যায়নি।');
      }
      setCases(Array.isArray(json.cases) ? json.cases : []);
      setEligibleOrders(Array.isArray(json.eligibleOrders) ? json.eligibleOrders : []);
      setHasLoaded(true);
    } catch (err: any) {
      setError(err?.message || 'তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const isInitialLoading = loading && !hasLoaded;

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  useEffect(() => {
    const onUpdate = () => setLossTick((n) => n + 1);
    window.addEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onUpdate);
    return () => window.removeEventListener(UNIFIED_LOSS_DAMAGE_EVENT, onUpdate);
  }, []);

  const lossDamageData = useMemo(() => {
    void lossTick;
    const unified = loadUnifiedLossDamageStore();
    const ws = loadLossDamageWorkspace('super_admin_marketplace', 'Zavora Express');
    return {
      damageRecords: unified.damageRecords,
      lostRecords: unified.lostRecords,
      workspaceIncidents: ws.incidents,
    };
  }, [lossTick]);

  const totalLossEntries =
    lossDamageData.damageRecords.length +
    lossDamageData.lostRecords.length +
    lossDamageData.workspaceIncidents.length;

  const summary = useMemo(() => {
    return {
      total: cases.length,
      pending: cases.filter((c) => c.status === 'PENDING').length,
      approved: cases.filter((c) => c.status === 'APPROVED').length,
      rejected: cases.filter((c) => c.status === 'REJECTED').length,
      totalRefundedBdt: cases
        .filter((c) => c.status === 'APPROVED')
        .reduce((sum, c) => sum + Number(c.refundedAmountBdt || c.ledgerAmountBdt || 0), 0),
    };
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (q) {
        const hay = [
          c.orderNumber,
          c.customerName,
          c.customerPhone,
          c.reason,
          c.ledgerTransactionCode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cases, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCases = filteredCases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filteredEligibleOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return eligibleOrders
      .filter((o) => !o.hasLedgerRefund)
      .filter((o) => {
        if (!q) return true;
        return `${o.orderNumber} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(q);
      })
      .slice(0, 60);
  }, [eligibleOrders, orderSearch]);

  const selectedOrderObj = useMemo(
    () => eligibleOrders.find((o) => String(o.id) === selectedOrderId) || null,
    [eligibleOrders, selectedOrderId]
  );

  const handleCreateDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const ordId = Number(selectedOrderId);
    const amt = Math.floor(Number(amountInput));
    if (!ordId || !selectedOrderObj) {
      setCreateError('তালিকা থেকে একটি বাস্তব অর্ডার নির্বাচন করুন।');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setCreateError('রিফান্ডের পরিমাণ লিখুন (০ টাকার বেশি)।');
      return;
    }
    if (amt > selectedOrderObj.totalAmountBdt) {
      setCreateError(`পরিমাণ অর্ডারের মোট টাকা (${formatBnMoney(selectedOrderObj.totalAmountBdt)}) এর বেশি হতে পারবে না।`);
      return;
    }
    if (reasonInput.trim().length < 5) {
      setCreateError('ডিসপুট বা রিফান্ডের স্পষ্ট কারণ লিখুন (কমপক্ষে ৫ অক্ষর)।');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/admin/refunds-disputes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: ordId,
          amountBdt: amt,
          reason: reasonInput.trim(),
          evidence: evidenceInput.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || 'রিফান্ড অনুরোধ তৈরি করা যায়নি।');
      }
      setCreateOpen(false);
      setSelectedOrderId('');
      setAmountInput('');
      setReasonInput('');
      setEvidenceInput('');
      setOrderSearch('');
      await fetchCases();
      await onRefreshConsole();
      onShowNotice?.('success', `অর্ডার #${selectedOrderObj.orderNumber} এর রিফান্ড অনুরোধ তৈরি হয়েছে।`);
    } catch (err: any) {
      setCreateError(err?.message || 'সমস্যা হয়েছে।');
    } finally {
      setCreating(false);
    }
  };

  const handleResolveCase = (item: RefundDisputeCase, decision: 'APPROVE' | 'REJECT') => {
    const isApprove = decision === 'APPROVE';
    setConfirmState({
      open: true,
      title: isApprove ? 'রিফান্ড অনুমোদন নিশ্চিত করুন' : 'রিফান্ড প্রত্যাখ্যান করুন',
      targetName: `অর্ডার #${item.orderNumber} • ${formatBnMoney(item.amountBdt || item.orderTotalBdt)}`,
      description: isApprove
        ? 'অনুমোদন করলে লেজার ও ওয়ালেটে শুধুমাত্র একবারই রিফান্ড এন্ট্রি সমন্বয় হবে। দ্বিতীয়বার টাকা কাটা হবে না।'
        : 'প্রত্যাখ্যান করলে কোনো টাকা লেজার বা ওয়ালেট থেকে কাটা হবে না।',
      confirmLabel: isApprove ? 'অনুমোদন করুন' : 'প্রত্যাখ্যান করুন',
      tone: isApprove ? 'primary' : 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'সিদ্ধান্তের কারণ',
      reasonPlaceholder: isApprove
        ? 'যেমন: প্রমাণ যাচাই করে সম্পূর্ণ রিফান্ড অনুমোদিত...'
        : 'যেমন: পণ্যে কোনো সমস্যা পাওয়া যায়নি...',
      onConfirm: async (reason) => {
        const res = await fetch(`/api/admin/refunds-disputes/${item.orderId}/resolve`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            decision,
            reason,
            amountBdt: item.amountBdt > 0 ? item.amountBdt : undefined,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error || 'সিদ্ধান্ত সংরক্ষণ করা যায়নি।');
        }
        await fetchCases();
        await onRefreshConsole();
        onShowNotice?.(
          'success',
          isApprove
            ? `অর্ডার #${item.orderNumber} এর রিফান্ড অনুমোদিত হয়েছে ও লেজারে একবার সমন্বয় হয়েছে।`
            : `অর্ডার #${item.orderNumber} এর রিফান্ড অনুরোধ প্রত্যাখ্যান করা হয়েছে।`
        );
      },
    });
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-refunds-disputes-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'অর্ডার নম্বর',
        'কাস্টমার',
        'মোবাইল',
        'অর্ডারের মোট',
        'রিফান্ড পরিমাণ',
        'স্ট্যাটাস',
        'কারণ',
        'লেজার ট্রানজেকশন',
        'অনুরোধের তারিখ',
      ],
      filteredCases.map((c) => [
        c.orderNumber,
        c.customerName,
        c.customerPhone,
        c.orderTotalBdt,
        c.amountBdt,
        getDisputeStatusMeta(c.status).labelBn,
        c.reason,
        c.ledgerTransactionCode || '',
        formatBnDate(c.requestedAt),
      ])
    );
  };

  const handleAddRealLossEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setLossFormError(null);
    const qty = Math.floor(Number(lossQty));
    const amt = Math.floor(Number(lossAmount));
    if (!lossProductTitle.trim()) {
      setLossFormError('পণ্যের নাম লিখুন।');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setLossFormError('সঠিক পরিমাণ (পিস) দিন।');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setLossFormError('ক্ষতির পরিমাণ (টাকা) দিন।');
      return;
    }
    if (lossNote.trim().length < 5) {
      setLossFormError('ক্ষতি বা লোকসানের কারণ লিখুন।');
      return;
    }
    const unitPrice = Math.round(amt / qty);
    if (lossKind === 'DAMAGE') {
      addUnifiedDamageRecord({
        productId: '',
        productTitle: lossProductTitle.trim(),
        sku: '',
        variant: '',
        quantity: qty,
        unitPriceBdt: unitPrice,
        totalDamageBdt: amt,
        damageDate: new Date().toISOString().slice(0, 10),
        damageCategory: 'ম্যানুয়াল এন্ট্রি',
        note: lossNote.trim(),
        recoveryStatus: 'UNRECOVERED',
        recoveredAmountBdt: 0,
        recoveryNote: '',
        orderNumber: lossOrderNumber.trim() || undefined,
      });
    } else {
      addUnifiedLostRecord({
        productId: '',
        productTitle: lossProductTitle.trim(),
        sku: '',
        variant: '',
        quantity: qty,
        unitPriceBdt: unitPrice,
        totalLostBdt: amt,
        lostDate: new Date().toISOString().slice(0, 10),
        orderId: lossOrderNumber.trim() || '',
        orderNumber: lossOrderNumber.trim() || '',
        customerName: '',
        customerPhone: '',
        customerAddress: '',
        courierName: '',
        trackingId: '',
        customerDidNotReceive: true,
        note: lossNote.trim(),
        recoveryStatus: 'UNRECOVERED',
        recoveredAmountBdt: 0,
        recoveryNote: '',
      });
    }
    setLossProductTitle('');
    setLossOrderNumber('');
    setLossQty('');
    setLossAmount('');
    setLossNote('');
    setLossFormOpen(false);
    setLossTick((n) => n + 1);
    onShowNotice?.('success', 'বাস্তব ক্ষতি/লোকসান রেকর্ড যোগ করা হয়েছে।');
  };

  return (
    <div className="space-y-4">
      {/* Header & Section Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">রিফান্ড ও ডিসপুট</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            শুধুমাত্র বাস্তব অর্ডারভিত্তিক রিফান্ড ও ডিসপুট — প্রতিটি অর্ডারে লেজার সমন্বয় একবারই হয়।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setSection('REFUNDS')}
              className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                section === 'REFUNDS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>রিফান্ড ও ডিসপুট</span>
              {isInitialLoading ? (
                <span className="inline-block w-4 h-3.5 rounded bg-slate-200 animate-pulse" />
              ) : (
                <span className="tabular-nums">({hasLoaded ? cases.length : '—'})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSection('LOSS_DAMAGE')}
              className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'LOSS_DAMAGE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              পণ্য ক্ষতি ও লোকসান ({totalLossEntries})
            </button>
          </div>
        </div>
      </div>

      {section === 'REFUNDS' ? (
        <>
          {/* Real KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold text-slate-500">মোট কেস</p>
              {isInitialLoading ? (
                <div className="h-6 w-10 bg-slate-200 rounded animate-pulse mt-1.5" />
              ) : (
                <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {hasLoaded ? summary.total : '—'}
                </p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold text-amber-700">অপেক্ষমাণ</p>
              {isInitialLoading ? (
                <div className="h-6 w-10 bg-slate-200 rounded animate-pulse mt-1.5" />
              ) : (
                <p className="text-xl font-bold text-amber-700 tabular-nums mt-1">
                  {hasLoaded ? summary.pending : '—'}
                </p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold text-emerald-700">অনুমোদিত</p>
              {isInitialLoading ? (
                <div className="h-6 w-10 bg-slate-200 rounded animate-pulse mt-1.5" />
              ) : (
                <p className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
                  {hasLoaded ? summary.approved : '—'}
                </p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold text-rose-700">প্রত্যাখ্যাত</p>
              {isInitialLoading ? (
                <div className="h-6 w-10 bg-slate-200 rounded animate-pulse mt-1.5" />
              ) : (
                <p className="text-xl font-bold text-rose-700 tabular-nums mt-1">
                  {hasLoaded ? summary.rejected : '—'}
                </p>
              )}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
              <p className="text-[11px] font-semibold text-slate-500">মোট রিফান্ড</p>
              {isInitialLoading ? (
                <div className="h-6 w-20 bg-slate-200 rounded animate-pulse mt-1.5" />
              ) : (
                <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {hasLoaded ? formatBnMoney(summary.totalRefundedBdt) : '—'}
                </p>
              )}
            </div>
          </div>

          {/* Toolbar */}
          <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="অর্ডার নম্বর, কাস্টমার, মোবাইল বা ট্রানজেকশন কোড খুঁজুন..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'ALL', label: 'সব' },
                  { key: 'PENDING', label: 'অপেক্ষমাণ' },
                  { key: 'APPROVED', label: 'অনুমোদিত' },
                  { key: 'REJECTED', label: 'প্রত্যাখ্যাত' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`h-9 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    statusFilter === f.key
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={fetchCases}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>রিফ্রেশ</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredCases.length === 0}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateError(null);
                  setCreateOpen(true);
                }}
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>নতুন রিফান্ড অনুরোধ</span>
              </button>
            </div>
          </div>

          {/* Queue */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-xs text-slate-500">লোড হচ্ছে...</div>
            ) : error ? (
              <div className="p-6">
                <EmptyStateCard
                  icon={AlertTriangle}
                  title="তথ্য লোড করা যায়নি"
                  description={error}
                  actionLabel="আবার চেষ্টা করুন"
                  onAction={fetchCases}
                />
              </div>
            ) : paginatedCases.length === 0 ? (
              <div className="p-6">
                <EmptyStateCard
                  icon={RotateCcw}
                  title="কোনো রিফান্ড বা ডিসপুট অনুরোধ নেই"
                  description="সব অর্ডার স্বাভাবিক রয়েছে। কোনো বাস্তব অর্ডারে রিফান্ড বা ডিসপুট তৈরি হলে সেটি এখানে দেখাবে।"
                  actionLabel="নতুন রিফান্ড অনুরোধ তৈরি করুন"
                  onAction={() => setCreateOpen(true)}
                />
              </div>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                        <th className="py-3 px-4">অর্ডার ও কাস্টমার</th>
                        <th className="py-3 px-3">কারণ ও প্রমাণ</th>
                        <th className="py-3 px-3 text-right">রিফান্ড পরিমাণ</th>
                        <th className="py-3 px-3">স্ট্যাটাস ও লেজার</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {paginatedCases.map((item) => {
                        const st = getDisputeStatusMeta(item.status);
                        const testFlag = isTestRecord(item.customerName, item.orderNumber);
                        return (
                          <tr key={item.orderId} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 align-top">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <CopyIdButton value={item.orderNumber} length={14} />
                                {testFlag && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                                    TEST
                                  </span>
                                )}
                              </div>
                              <p className="font-semibold text-slate-900 mt-1">{item.customerName}</p>
                              <p className="text-[11px] font-mono text-slate-500">{item.customerPhone}</p>
                            </td>
                            <td className="py-3 px-3 align-top max-w-xs">
                              <p className="text-slate-800 leading-relaxed">{item.reason}</p>
                              {item.evidence && (
                                <div className="mt-1">
                                  {/^https?:\/\//i.test(item.evidence) ? (
                                    <a
                                      href={item.evidence}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] text-sky-700 hover:underline font-medium"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>প্রমাণ দেখুন</span>
                                    </a>
                                  ) : (
                                    <p className="text-[11px] text-slate-500">প্রমাণ: {item.evidence}</p>
                                  )}
                                </div>
                              )}
                              <p className="text-[11px] text-slate-400 mt-1">
                                অনুরোধ: {formatBnDate(item.requestedAt)}
                              </p>
                            </td>
                            <td className="py-3 px-3 align-top text-right">
                              <p className="font-bold text-slate-900 tabular-nums">
                                {formatBnMoney(item.amountBdt || item.orderTotalBdt)}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                                অর্ডার: {formatBnMoney(item.orderTotalBdt)}
                              </p>
                            </td>
                            <td className="py-3 px-3 align-top">
                              <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${st.classes}`}>
                                {st.labelBn}
                              </span>
                              <div className="mt-1.5">
                                {item.ledgerAppliedOnce ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>লেজারে একবার সমন্বয় হয়েছে</span>
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-500">লেজারে সমন্বয় বাকি</span>
                                )}
                                {item.ledgerTransactionCode && (
                                  <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                                    {item.ledgerTransactionCode}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top text-right">
                              {item.status === 'PENDING' && !item.ledgerAppliedOnce ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleResolveCase(item, 'APPROVE')}
                                    className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>অনুমোদন</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleResolveCase(item, 'REJECT')}
                                    className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>প্রত্যাখ্যান</span>
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  {item.resolvedAt ? formatBnDate(item.resolvedAt) : 'সম্পন্ন'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {paginatedCases.map((item) => {
                    const st = getDisputeStatusMeta(item.status);
                    return (
                      <div key={item.orderId} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CopyIdButton value={item.orderNumber} length={14} />
                            <p className="font-semibold text-slate-900 mt-1">{item.customerName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{item.customerPhone}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-slate-900 tabular-nums">
                              {formatBnMoney(item.amountBdt || item.orderTotalBdt)}
                            </p>
                            <span className={`inline-flex mt-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${st.classes}`}>
                              {st.labelBn}
                            </span>
                          </div>
                        </div>
                        <p className="text-slate-700 leading-relaxed">{item.reason}</p>
                        {item.ledgerAppliedOnce && (
                          <p className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            লেজারে একবার সমন্বয় হয়েছে {item.ledgerTransactionCode ? `(${item.ledgerTransactionCode})` : ''}
                          </p>
                        )}
                        {item.status === 'PENDING' && !item.ledgerAppliedOnce && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleResolveCase(item, 'APPROVE')}
                              className="flex-1 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                            >
                              অনুমোদন
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveCase(item, 'REJECT')}
                              className="flex-1 h-9 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                            >
                              প্রত্যাখ্যান
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <PaginationBar
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={filteredCases.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
        </>
      ) : (
        /* Separate clearly named Loss / Damage section (Zero fake seeded rows) */
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">পণ্য ক্ষতি ও লোকসান (পৃথক রেকর্ড)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                সব পূর্ববর্তী ভুয়া/ডেমো রেকর্ড মুছে ফেলা হয়েছে। এখানে শুধুমাত্র বাস্তব ক্ষতি বা লোকসান এন্ট্রি দেখায়।
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLossFormError(null);
                setLossFormOpen(true);
              }}
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>বাস্তব রেকর্ড যোগ করুন</span>
            </button>
          </div>

          {totalLossEntries === 0 ? (
            <EmptyStateCard
              icon={PackageX}
              title="কোনো পণ্য ক্ষতি বা লোকসানের রেকর্ড নেই"
              description="বর্তমানে কোনো বাস্তব ড্যামেজ বা লস্ট পণ্যের তথ্য নেই। প্রয়োজন হলে নতুন বাস্তব রেকর্ড যোগ করতে পারেন।"
              actionLabel="নতুন রেকর্ড যোগ করুন"
              onAction={() => setLossFormOpen(true)}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              {lossDamageData.damageRecords.map((r) => (
                <div key={r.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[10px]">
                        ক্ষতিগ্রস্ত পণ্য
                      </span>
                      <span className="font-bold text-slate-900">{r.productTitle}</span>
                      {r.orderNumber && <span className="font-mono text-slate-500">#{r.orderNumber}</span>}
                    </div>
                    <p className="text-slate-600 mt-1">{r.note}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      পরিমাণ: {r.quantity} টি • তারিখ: {formatBnDate(r.damageDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                    <span className="font-bold text-slate-900 tabular-nums">{formatBnMoney(r.totalDamageBdt)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteUnifiedDamageRecord(r.id);
                        setLossTick((n) => n + 1);
                      }}
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
              ))}
              {lossDamageData.lostRecords.map((r) => (
                <div key={r.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-[10px]">
                        হারানো পার্সেল
                      </span>
                      <span className="font-bold text-slate-900">{r.productTitle}</span>
                      {r.orderNumber && <span className="font-mono text-slate-500">#{r.orderNumber}</span>}
                    </div>
                    <p className="text-slate-600 mt-1">{r.note}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      পরিমাণ: {r.quantity} টি • তারিখ: {formatBnDate(r.lostDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                    <span className="font-bold text-slate-900 tabular-nums">{formatBnMoney(r.totalLostBdt)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteUnifiedLostRecord(r.id);
                        setLossTick((n) => n + 1);
                      }}
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Refund / Dispute Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateDispute}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">নতুন রিফান্ড / ডিসপুট অনুরোধ</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  বাস্তব অর্ডার নির্বাচন করুন <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="অর্ডার নম্বর বা মোবাইল দিয়ে খুঁজুন..."
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400"
                />
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900"
                >
                  <option value="">একটি অর্ডার বেছে নিন...</option>
                  {filteredEligibleOrders.map((o) => (
                    <option key={o.id} value={String(o.id)}>
                      #{o.orderNumber} — {o.customerName} ({formatBnMoney(o.totalAmountBdt)})
                    </option>
                  ))}
                </select>
                {selectedOrderObj && (
                  <p className="text-[11px] text-slate-500">
                    অর্ডারের সর্বোচ্চ রিফান্ড সীমা:{' '}
                    <strong className="text-slate-900">{formatBnMoney(selectedOrderObj.totalAmountBdt)}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  রিফান্ড পরিমাণ (টাকা) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="রিফান্ড পরিমাণ লিখুন..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  ডিসপুট / রিফান্ডের কারণ <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="কেন রিফান্ড বা ডিসপুট তৈরি করা হচ্ছে তা লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">প্রমাণ / লিংক / নোট (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={evidenceInput}
                  onChange={(e) => setEvidenceInput(e.target.value)}
                  placeholder="ছবির লিংক বা কুরিয়ার নোট..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              {createError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {createError}
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={creating}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {creating ? 'তৈরি হচ্ছে...' : 'অনুরোধ তৈরি করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Real Loss/Damage Modal */}
      {lossFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLossFormOpen(false)}
        >
          <form
            onSubmit={handleAddRealLossEntry}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">পণ্য ক্ষতি / লোকসান রেকর্ড</h3>
              <button
                type="button"
                onClick={() => setLossFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLossKind('DAMAGE')}
                  className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                    lossKind === 'DAMAGE' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  ক্ষতিগ্রস্ত পণ্য
                </button>
                <button
                  type="button"
                  onClick={() => setLossKind('LOST')}
                  className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                    lossKind === 'LOST' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  হারানো পার্সেল
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">পণ্যের নাম *</label>
                <input
                  type="text"
                  value={lossProductTitle}
                  onChange={(e) => setLossProductTitle(e.target.value)}
                  placeholder="বাস্তব পণ্যের নাম লিখুন..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">অর্ডার নম্বর (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={lossOrderNumber}
                  onChange={(e) => setLossOrderNumber(e.target.value)}
                  placeholder="যেমন: ZVR-..."
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-800">পরিমাণ (পিস) *</label>
                  <input
                    type="number"
                    min="1"
                    value={lossQty}
                    onChange={(e) => setLossQty(e.target.value)}
                    placeholder="পরিমাণ..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-800">ক্ষতির টাকা *</label>
                  <input
                    type="number"
                    min="1"
                    value={lossAmount}
                    onChange={(e) => setLossAmount(e.target.value)}
                    placeholder="টাকা..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-800">বিবরণ ও কারণ *</label>
                <textarea
                  rows={2}
                  value={lossNote}
                  onChange={(e) => setLossNote(e.target.value)}
                  placeholder="ঘটনার সংক্ষিপ্ত বিবরণ..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
                />
              </div>
              {lossFormError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {lossFormError}
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLossFormOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
