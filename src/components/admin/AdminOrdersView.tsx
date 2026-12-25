import React, { useMemo, useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  MessageCircle,
  Package,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
  MapPin,
  Receipt,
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

interface AdminOrdersViewProps {
  token: string;
  orders: any[];
  stores: any[];
  users: any[];
  onRefresh: () => void | Promise<void>;
  onOpenCustomerReport?: (order: any) => void;
  onShowNotice?: (type: 'success' | 'error', text: string) => void;
  resolveOrderItemDetails?: (item: any) => any;
}

export interface OrderStatusTabDef {
  key: string;
  labelBn: string;
  matches: (rawStatus: string) => boolean;
}

function normStatus(raw: string | null | undefined): string {
  const s = String(raw || 'PLACED').trim().toUpperCase();
  if (!s || s === 'PENDING' || s === 'NEW') return 'PLACED';
  if (s === 'HANDED_TO_COURIER') return 'SHIPPED';
  if (s === 'COMPLETED') return 'DELIVERED';
  if (s === 'CANCELED') return 'CANCELLED';
  return s;
}

const ORDER_STATUS_TABS: OrderStatusTabDef[] = [
  { key: 'ALL', labelBn: 'সব', matches: () => true },
  { key: 'PLACED', labelBn: 'অপেক্ষমাণ', matches: (s) => normStatus(s) === 'PLACED' },
  { key: 'CONFIRMED', labelBn: 'নিশ্চিত', matches: (s) => normStatus(s) === 'CONFIRMED' },
  { key: 'PROCESSING', labelBn: 'প্রসেসিং', matches: (s) => normStatus(s) === 'PROCESSING' },
  { key: 'SHIPPED', labelBn: 'কুরিয়ারে দেওয়া', matches: (s) => normStatus(s) === 'SHIPPED' },
  { key: 'IN_COURIER', labelBn: 'কুরিয়ারে আছে', matches: (s) => normStatus(s) === 'IN_COURIER' },
  { key: 'OUT_FOR_DELIVERY', labelBn: 'ডেলিভারি চেষ্টায়', matches: (s) => normStatus(s) === 'OUT_FOR_DELIVERY' },
  { key: 'DELIVERED', labelBn: 'ডেলিভার্ড', matches: (s) => normStatus(s) === 'DELIVERED' },
  { key: 'PARTIAL_DELIVERED', labelBn: 'আংশিক ডেলিভারি', matches: (s) => normStatus(s) === 'PARTIAL_DELIVERED' },
  { key: 'ON_HOLD', labelBn: 'হোল্ডে', matches: (s) => normStatus(s) === 'ON_HOLD' },
  { key: 'REDELIVERY', labelBn: 'পুনরায় ডেলিভারি', matches: (s) => normStatus(s) === 'REDELIVERY' },
  {
    key: 'RETURNED',
    labelBn: 'রিটার্ন',
    matches: (s) => normStatus(s) === 'RETURNED' || normStatus(s) === 'RETURN_REQUESTED',
  },
  { key: 'RETURN_RECEIVED', labelBn: 'রিটার্ন রিসিভড', matches: (s) => normStatus(s) === 'RETURN_RECEIVED' },
  { key: 'PARTIAL_RETURNED', labelBn: 'আংশিক রিটার্ন', matches: (s) => normStatus(s) === 'PARTIAL_RETURNED' },
  { key: 'CANCELLED', labelBn: 'বাতিল', matches: (s) => normStatus(s) === 'CANCELLED' },
  { key: 'FAKE_ORDER', labelBn: 'ফেক অর্ডার', matches: (s) => normStatus(s) === 'FAKE_ORDER' },
];

const CHANGEABLE_STATUSES: Array<{ value: string; labelBn: string }> = [
  { value: 'PLACED', labelBn: 'অপেক্ষমাণ' },
  { value: 'CONFIRMED', labelBn: 'নিশ্চিত' },
  { value: 'PROCESSING', labelBn: 'প্রসেসিং' },
  { value: 'SHIPPED', labelBn: 'কুরিয়ারে দেওয়া' },
  { value: 'IN_COURIER', labelBn: 'কুরিয়ারে আছে' },
  { value: 'OUT_FOR_DELIVERY', labelBn: 'ডেলিভারি চেষ্টায়' },
  { value: 'DELIVERED', labelBn: 'ডেলিভার্ড' },
  { value: 'PARTIAL_DELIVERED', labelBn: 'আংশিক ডেলিভারি' },
  { value: 'ON_HOLD', labelBn: 'হোল্ডে' },
  { value: 'REDELIVERY', labelBn: 'পুনরায় ডেলিভারি' },
  { value: 'RETURNED', labelBn: 'রিটার্ন' },
  { value: 'RETURN_RECEIVED', labelBn: 'রিটার্ন রিসিভড' },
  { value: 'PARTIAL_RETURNED', labelBn: 'আংশিক রিটার্ন' },
  { value: 'CANCELLED', labelBn: 'বাতিল' },
  { value: 'FAKE_ORDER', labelBn: 'ফেক অর্ডার' },
];

const COURIER_OPTIONS = [
  'Steadfast Courier',
  'Pathao Courier',
  'RedX',
  'Paperfly',
  'SA Paribahan',
  'Sundarban Courier',
  'eCourier',
  'অন্যান্য কুরিয়ার',
];

function getOrderStatusMetaBn(rawStatus: string | null | undefined): {
  labelBn: string;
  classes: string;
} {
  const s = normStatus(rawStatus);
  switch (s) {
    case 'PLACED':
      return { labelBn: 'অপেক্ষমাণ', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 'CONFIRMED':
      return { labelBn: 'নিশ্চিত', classes: 'bg-sky-50 text-sky-800 border-sky-200' };
    case 'PROCESSING':
      return { labelBn: 'প্রসেসিং', classes: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
    case 'SHIPPED':
      return { labelBn: 'কুরিয়ারে দেওয়া', classes: 'bg-blue-50 text-blue-800 border-blue-200' };
    case 'IN_COURIER':
      return { labelBn: 'কুরিয়ারে আছে', classes: 'bg-blue-50 text-blue-800 border-blue-200' };
    case 'OUT_FOR_DELIVERY':
      return { labelBn: 'ডেলিভারি চেষ্টায়', classes: 'bg-cyan-50 text-cyan-800 border-cyan-200' };
    case 'DELIVERED':
      return { labelBn: 'ডেলিভার্ড', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'PARTIAL_DELIVERED':
      return { labelBn: 'আংশিক ডেলিভারি', classes: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'ON_HOLD':
      return { labelBn: 'হোল্ডে', classes: 'bg-orange-50 text-orange-800 border-orange-200' };
    case 'REDELIVERY':
      return { labelBn: 'পুনরায় ডেলিভারি', classes: 'bg-violet-50 text-violet-800 border-violet-200' };
    case 'RETURN_REQUESTED':
      return { labelBn: 'রিটার্ন অনুরোধ', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 'RETURNED':
      return { labelBn: 'রিটার্ন', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'RETURN_RECEIVED':
      return { labelBn: 'রিটার্ন রিসিভড', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'PARTIAL_RETURNED':
      return { labelBn: 'আংশিক রিটার্ন', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'CANCELLED':
      return { labelBn: 'বাতিল', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'FAKE_ORDER':
      return { labelBn: 'ফেক অর্ডার', classes: 'bg-slate-200 text-slate-800 border-slate-300' };
    case 'LOST':
      return { labelBn: 'লস্ট', classes: 'bg-rose-100 text-rose-800 border-rose-300' };
    default:
      return { labelBn: 'অপেক্ষমাণ', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

function getPaymentStatusBn(raw: string | null | undefined): { labelBn: string; classes: string } {
  const s = String(raw || '').toUpperCase();
  if (s === 'PAID') return { labelBn: 'পরিশোধিত', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (s === 'REFUNDED') return { labelBn: 'রিফান্ড হয়েছে', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (s === 'PARTIAL_REFUND') return { labelBn: 'আংশিক রিফান্ড', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
  if (s === 'PARTIAL') return { labelBn: 'আংশিক পরিশোধ', classes: 'bg-sky-50 text-sky-800 border-sky-200' };
  return { labelBn: 'অপরিশোধিত (COD)', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
}

type OrderSourceKey = 'MARKETPLACE' | 'STOREFRONT' | 'RESELL' | 'MANUAL';

function resolveOrderSource(order: any): {
  key: OrderSourceKey;
  labelBn: string;
  classes: string;
} {
  const t = String(order?.orderType || '').toUpperCase();
  let meta: any = {};
  try {
    meta = JSON.parse(order?.customerRequestJson || '{}');
  } catch {
    meta = {};
  }
  const ch = String(meta?.sourceChannel || meta?.orderSource || '').toUpperCase();

  if (t.includes('MANUAL') || ch.includes('MANUAL')) {
    return { key: 'MANUAL', labelBn: 'ম্যানুয়াল', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (t.includes('RESELL') || ch.includes('RESELL')) {
    return { key: 'RESELL', labelBn: 'রিসেল', classes: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  }
  if (t.includes('MARKETPLACE') || ch.includes('MARKETPLACE')) {
    return { key: 'MARKETPLACE', labelBn: 'মার্কেটপ্লেস', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  return { key: 'STOREFRONT', labelBn: 'স্টোরফ্রন্ট', classes: 'bg-slate-100 text-slate-700 border-slate-200' };
}

function normalizePhoneDigits(phone: string | null | undefined): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

function parseJsonSafe<T>(raw: any, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw === 'object') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  token,
  orders,
  stores,
  onRefresh,
  onOpenCustomerReport,
  onShowNotice,
  resolveOrderItemDetails,
}) => {
  const [statusTab, setStatusTab] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | '7D' | '30D'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [nextStatusInput, setNextStatusInput] = useState<string>('CONFIRMED');
  const [courierPartnerInput, setCourierPartnerInput] = useState<string>('');
  const [courierTrackingInput, setCourierTrackingInput] = useState<string>('');
  const [courierReasonInput, setCourierReasonInput] = useState<string>('');
  const [savingCourier, setSavingCourier] = useState(false);
  const [printingInvoice, setPrintingInvoice] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const storeById = useMemo(() => {
    const map = new Map<number, any>();
    for (const s of stores || []) map.set(Number(s.id), s);
    return map;
  }, [stores]);

  // Real duplicate-mobile count map (normalized last 10 digits)
  const phoneOrdersMap = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const ord of orders || []) {
      const key = normalizePhoneDigits(ord.customerPhone);
      if (key.length < 7) continue;
      const list = map.get(key) || [];
      list.push(ord);
      map.set(key, list);
    }
    return map;
  }, [orders]);

  // Keep selectedOrder synced when parent orders refresh
  useEffect(() => {
    if (!selectedOrder) return;
    const fresh = (orders || []).find((o) => Number(o.id) === Number(selectedOrder.id));
    if (fresh) {
      setSelectedOrder(fresh);
    }
  }, [orders, selectedOrder?.id]);

  // Hydrate drawer form when opening an order
  useEffect(() => {
    if (!selectedOrder) return;
    setNextStatusInput(normStatus(selectedOrder.orderStatus));
    setCourierPartnerInput(selectedOrder.courierPartner || '');
    setCourierTrackingInput(selectedOrder.courierTrackingId || '');
    setCourierReasonInput('');
  }, [selectedOrder?.id]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tab of ORDER_STATUS_TABS) {
      counts[tab.key] = (orders || []).filter((o) => tab.matches(o.orderStatus)).length;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const activeTabDef = ORDER_STATUS_TABS.find((t) => t.key === statusTab) || ORDER_STATUS_TABS[0];
    const q = search.trim().toLowerCase();
    const now = Date.now();

    return (orders || []).filter((o) => {
      if (!activeTabDef.matches(o.orderStatus)) return false;

      if (sourceFilter !== 'ALL') {
        const src = resolveOrderSource(o);
        if (src.key !== sourceFilter) return false;
      }

      if (dateRange !== 'ALL' && o.createdAt) {
        const createdMs = new Date(o.createdAt).getTime();
        if (Number.isFinite(createdMs)) {
          const diffDays = (now - createdMs) / (1000 * 60 * 60 * 24);
          if (dateRange === 'TODAY') {
            const todayStr = new Date().toISOString().slice(0, 10);
            const ordStr = new Date(createdMs).toISOString().slice(0, 10);
            if (ordStr !== todayStr) return false;
          } else if (dateRange === '7D' && diffDays > 7) {
            return false;
          } else if (dateRange === '30D' && diffDays > 30) {
            return false;
          }
        }
      }

      if (q) {
        const hay = [
          o.orderNumber,
          o.customerName,
          o.customerPhone,
          o.courierTrackingId,
          o.courierPartner,
          o.district,
          o.thanaArea,
          storeById.get(Number(o.storeId))?.storeName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusTab, sourceFilter, dateRange, search, storeById]);

  useEffect(() => {
    setPage(1);
  }, [statusTab, sourceFilter, dateRange, search]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const duplicateCountTotal = useMemo(() => {
    let cnt = 0;
    phoneOrdersMap.forEach((list) => {
      if (list.length > 1) cnt += 1;
    });
    return cnt;
  }, [phoneOrdersMap]);

  const executePrivilegedAction = async (orderId: number, payload: Record<string, any>) => {
    const res = await fetch(`/api/admin/orders/${orderId}/privileged-action`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        workflowMode: 'PRIVILEGED_OVERRIDE',
        ...payload,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error || 'কাজটি সম্পন্ন করা যায়নি।');
    }
    if (json.order) {
      setSelectedOrder(json.order);
    }
    await onRefresh();
    return json;
  };

  const handleRequestStatusChange = () => {
    if (!selectedOrder) return;
    if (normStatus(nextStatusInput) === normStatus(selectedOrder.orderStatus)) {
      onShowNotice?.('error', 'একটি নতুন স্ট্যাটাস নির্বাচন করুন।');
      return;
    }
    const targetLabel =
      CHANGEABLE_STATUSES.find((s) => s.value === nextStatusInput)?.labelBn || nextStatusInput;
    setConfirmState({
      open: true,
      title: 'অর্ডার স্ট্যাটাস পরিবর্তন',
      targetName: `অর্ডার #${selectedOrder.orderNumber}`,
      description: `আপনি কি নিশ্চিত যে এই অর্ডারের স্ট্যাটাস "${getOrderStatusMetaBn(selectedOrder.orderStatus).labelBn}" থেকে "${targetLabel}"-এ পরিবর্তন করতে চান?`,
      confirmLabel: 'স্ট্যাটাস আপডেট করুন',
      tone: nextStatusInput === 'CANCELLED' || nextStatusInput === 'FAKE_ORDER' ? 'danger' : 'primary',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'পরিবর্তনের কারণ (অডিট লগের জন্য)',
      reasonPlaceholder: 'যেমন: কাস্টমার ফোনে নিশ্চিত করেছেন / পার্সেল বাতিল...',
      onConfirm: async (reason) => {
        await executePrivilegedAction(selectedOrder.id, {
          mutationType: nextStatusInput === 'CANCELLED' ? 'CANCEL_ORDER' : 'CHANGE_STATUS',
          nextStatus: nextStatusInput,
          auditReason: reason,
        });
        onShowNotice?.('success', `অর্ডার #${selectedOrder.orderNumber} এর স্ট্যাটাস "${targetLabel}"-এ আপডেট হয়েছে।`);
      },
    });
  };

  const handleSaveCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    if (!courierPartnerInput.trim()) {
      onShowNotice?.('error', 'কুরিয়ার প্রতিষ্ঠান নির্বাচন করুন।');
      return;
    }
    const reason = courierReasonInput.trim() || `কুরিয়ার অ্যাসাইন: ${courierPartnerInput.trim()}`;
    if (reason.length < 5) {
      onShowNotice?.('error', 'কারণ কমপক্ষে ৫ অক্ষরের হতে হবে।');
      return;
    }
    setSavingCourier(true);
    try {
      await executePrivilegedAction(selectedOrder.id, {
        mutationType: 'ASSIGN_COURIER',
        courierPartner: courierPartnerInput.trim(),
        courierTrackingId: courierTrackingInput.trim(),
        auditReason: reason,
      });
      setCourierReasonInput('');
      onShowNotice?.('success', `অর্ডার #${selectedOrder.orderNumber} এ কুরিয়ার তথ্য সংরক্ষিত হয়েছে।`);
    } catch (err: any) {
      onShowNotice?.('error', err?.message || 'কুরিয়ার তথ্য সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingCourier(false);
    }
  };

  const handlePrintInvoice = () => {
    setPrintingInvoice(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintingInvoice(false), 300);
    }, 100);
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'অর্ডার নম্বর',
        'উৎস',
        'তারিখ',
        'কাস্টমার',
        'মোবাইল',
        'জেলা',
        'স্ট্যাটাস',
        'পেমেন্ট স্ট্যাটাস',
        'মোট টাকা',
        'রিফান্ড টাকা',
        'কুরিয়ার',
        'ট্র্যাকিং আইডি',
      ],
      filteredOrders.map((o) => [
        o.orderNumber,
        resolveOrderSource(o).labelBn,
        formatBnDate(o.createdAt),
        o.customerName,
        o.customerPhone,
        o.district || '',
        getOrderStatusMetaBn(o.orderStatus).labelBn,
        getPaymentStatusBn(o.paymentStatus).labelBn,
        o.totalAmountBdt || 0,
        o.refundAmountBdt || 0,
        o.courierPartner || '',
        o.courierTrackingId || '',
      ])
    );
  };

  const selectedItems = useMemo(() => {
    if (!selectedOrder) return [];
    const parsed = parseJsonSafe<any[]>(selectedOrder.itemsSnapshotJson, []);
    const arr = Array.isArray(parsed) ? parsed : [];
    return arr.map((item) => (resolveOrderItemDetails ? resolveOrderItemDetails(item) : item));
  }, [selectedOrder, resolveOrderItemDetails]);

  const selectedTimeline = useMemo(() => {
    if (!selectedOrder) return [];
    const parsed = parseJsonSafe<any[]>(selectedOrder.timelineJson, []);
    return Array.isArray(parsed) ? [...parsed].reverse() : [];
  }, [selectedOrder]);

  const selectedDuplicates = useMemo(() => {
    if (!selectedOrder) return [];
    const key = normalizePhoneDigits(selectedOrder.customerPhone);
    if (key.length < 7) return [];
    return (phoneOrdersMap.get(key) || []).filter((o) => Number(o.id) !== Number(selectedOrder.id));
  }, [selectedOrder, phoneOrdersMap]);

  return (
    <div className="space-y-4">
      {/* Header Summary Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-lg font-bold text-slate-900">সব অর্ডার ব্যবস্থাপনা</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            মোট <strong className="text-slate-900 tabular-nums">{orders.length}</strong> টি অর্ডার •
            ডুপ্লিকেট মোবাইল নম্বর{' '}
            <strong className="text-amber-700 tabular-nums">{duplicateCountTotal}</strong> টি
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV ডাউনলোড</span>
          </button>
        </div>
      </div>

      {/* 15-Status Horizontal Scrollable Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 print:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ORDER_STATUS_TABS.map((tab) => {
            const count = tabCounts[tab.key] || 0;
            const active = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`shrink-0 h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{tab.labelBn}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[11px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 print:hidden">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="অর্ডার আইডি, মোবাইল, কাস্টমার বা ট্র্যাকিং আইডি খুঁজুন..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          >
            <option value="ALL">সব উৎস</option>
            <option value="MARKETPLACE">মার্কেটপ্লেস</option>
            <option value="STOREFRONT">স্টোরফ্রন্ট</option>
            <option value="RESELL">রিসেল</option>
            <option value="MANUAL">ম্যানুয়াল</option>
          </select>
        </div>
        <div className="md:col-span-4 flex items-center gap-1.5">
          {(
            [
              { key: 'ALL', label: 'সব সময়' },
              { key: 'TODAY', label: 'আজ' },
              { key: '7D', label: '৭ দিন' },
              { key: '30D', label: '৩০ দিন' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setDateRange(item.key)}
              className={`flex-1 h-10 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                dateRange === item.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List (Desktop Table + Mobile Cards) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden print:hidden">
        {paginatedOrders.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              icon={ShoppingBag}
              title="কোনো অর্ডার পাওয়া যায়নি"
              description="আপনার নির্বাচিত স্ট্যাটাস, উৎস বা তারিখের সাথে মিলিয়ে কোনো অর্ডার নেই।"
              actionLabel={
                statusTab !== 'ALL' || sourceFilter !== 'ALL' || dateRange !== 'ALL' || search
                  ? 'ফিল্টার রিসেট করুন'
                  : undefined
              }
              onAction={() => {
                setStatusTab('ALL');
                setSourceFilter('ALL');
                setDateRange('ALL');
                setSearch('');
              }}
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <th className="py-3 px-4">অর্ডার ও তারিখ</th>
                    <th className="py-3 px-3">উৎস</th>
                    <th className="py-3 px-3">কাস্টমার ও মোবাইল</th>
                    <th className="py-3 px-3">কুরিয়ার ও ট্র্যাকিং</th>
                    <th className="py-3 px-3 text-right">মোট টাকা</th>
                    <th className="py-3 px-3">স্ট্যাটাস</th>
                    <th className="py-3 px-4 text-right">বিস্তারিত</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedOrders.map((ord) => {
                    const st = getOrderStatusMetaBn(ord.orderStatus);
                    const pm = getPaymentStatusBn(ord.paymentStatus);
                    const src = resolveOrderSource(ord);
                    const phoneKey = normalizePhoneDigits(ord.customerPhone);
                    const dupCount = phoneKey.length >= 7 ? (phoneOrdersMap.get(phoneKey)?.length || 0) : 0;
                    const testFlag = isTestRecord(ord.customerName, ord.orderNumber);

                    return (
                      <tr
                        key={ord.id}
                        onClick={() => setSelectedOrder(ord)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 align-top">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <CopyIdButton value={ord.orderNumber} length={14} title="অর্ডার নম্বর কপি করুন" />
                            {testFlag && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-bold">
                                TEST
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">{formatBnDate(ord.createdAt)}</p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-semibold ${src.classes}`}>
                            {src.labelBn}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-semibold text-slate-900">{ord.customerName || '—'}</p>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="font-mono text-[11px] text-slate-600">{ord.customerPhone || '—'}</span>
                            {dupCount > 1 && (
                              <span
                                title={`এই নম্বরে মোট ${dupCount}টি অর্ডার আছে`}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold"
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                <span>ডুপ্লিকেট ({dupCount})</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[200px]">
                            {ord.district || '—'}
                          </p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          {ord.courierPartner || ord.courierTrackingId ? (
                            <div>
                              <p className="font-medium text-slate-800">{ord.courierPartner || 'নির্ধারিত'}</p>
                              {ord.courierTrackingId && (
                                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                                  {ord.courierTrackingId}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">অ্যাসাইন হয়নি</span>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-right">
                          <p className="font-bold text-slate-900 tabular-nums">{formatBnMoney(ord.totalAmountBdt)}</p>
                          <span className={`inline-flex mt-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold ${pm.classes}`}>
                            {pm.labelBn}
                          </span>
                          {Number(ord.refundAmountBdt || 0) > 0 && (
                            <p className="text-[10px] font-semibold text-rose-600 mt-0.5">
                              রিফান্ড: {formatBnMoney(ord.refundAmountBdt)}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-semibold ${st.classes}`}>
                            {st.labelBn}
                          </span>
                        </td>
                        <td className="py-3 px-4 align-top text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(ord);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>দেখুন</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {paginatedOrders.map((ord) => {
                const st = getOrderStatusMetaBn(ord.orderStatus);
                const src = resolveOrderSource(ord);
                const phoneKey = normalizePhoneDigits(ord.customerPhone);
                const dupCount = phoneKey.length >= 7 ? (phoneOrdersMap.get(phoneKey)?.length || 0) : 0;

                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrder(ord)}
                    className="w-full text-left p-4 hover:bg-slate-50 transition-colors cursor-pointer space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-900">#{ord.orderNumber}</span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${src.classes}`}>
                            {src.labelBn}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 mt-1">{ord.customerName}</p>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-[11px] font-mono text-slate-600">{ord.customerPhone}</span>
                          {dupCount > 1 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              ডুপ্লিকেট ({dupCount})
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatBnMoney(ord.totalAmountBdt)}
                        </p>
                        <span className={`inline-flex mt-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${st.classes}`}>
                          {st.labelBn}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatBnDate(ord.createdAt)}</span>
                      <span>{ord.courierPartner ? `${ord.courierPartner}` : 'কুরিয়ার অ্যাসাইন হয়নি'}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredOrders.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Order Detail Slide-Over Drawer */}
      {selectedOrder && (
        <div
          className={`fixed inset-0 z-50 flex justify-end ${printingInvoice ? 'static bg-white' : 'bg-slate-900/50 backdrop-blur-xs'}`}
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50/70 print:hidden">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 font-mono">
                    #{selectedOrder.orderNumber}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${getOrderStatusMetaBn(selectedOrder.orderStatus).classes}`}
                  >
                    {getOrderStatusMetaBn(selectedOrder.orderStatus).labelBn}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${resolveOrderSource(selectedOrder).classes}`}
                  >
                    {resolveOrderSource(selectedOrder).labelBn}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  তৈরি: {formatBnDate(selectedOrder.createdAt)} • স্টোর:{' '}
                  {storeById.get(Number(selectedOrder.storeId))?.storeName || 'প্রধান স্টোর'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrintInvoice}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>ইনভয়েস</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body (Also acts as Printable Invoice!) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* Print-only Invoice Header */}
              <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">Zavora Express</h1>
                    <p className="text-xs text-slate-600 mt-0.5">অর্ডার ইনভয়েস</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-mono font-bold">#{selectedOrder.orderNumber}</p>
                    <p className="text-slate-600">{formatBnDate(selectedOrder.createdAt)}</p>
                  </div>
                </div>
              </div>

              {/* Duplicate Mobile Warning */}
              {selectedDuplicates.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 print:hidden">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900">
                    <p className="font-bold">ডুপ্লিকেট মোবাইল সতর্কতা</p>
                    <p className="mt-0.5 text-amber-800">
                      এই নম্বরে ({selectedOrder.customerPhone}) আরও{' '}
                      <strong>{selectedDuplicates.length}</strong> টি অর্ডার রয়েছে:{' '}
                      <span className="font-mono">
                        {selectedDuplicates
                          .slice(0, 5)
                          .map((d) => `#${d.orderNumber}`)
                          .join(', ')}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Customer & Address Card */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>কাস্টমার ও ডেলিভারি ঠিকানা</span>
                  </h4>
                  <div className="flex items-center gap-1.5 print:hidden">
                    {onOpenCustomerReport && (
                      <button
                        type="button"
                        onClick={() => onOpenCustomerReport(selectedOrder)}
                        className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                      >
                        কাস্টমার রিপোর্ট
                      </button>
                    )}
                    {selectedOrder.customerPhone && (
                      <a
                        href={`https://wa.me/88${String(selectedOrder.customerPhone).replace(/\D/g, '').slice(-11)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-7 px-2 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>হোয়াটসঅ্যাপ</span>
                      </a>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">নাম</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{selectedOrder.customerName || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> মোবাইল
                    </p>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5">{selectedOrder.customerPhone || '—'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> ঠিকানা
                    </p>
                    <p className="text-slate-800 mt-0.5 leading-relaxed">
                      {[selectedOrder.shippingAddress, selectedOrder.thanaArea, selectedOrder.district]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                  </div>
                  {selectedOrder.customerNotes && (
                    <div className="sm:col-span-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <p className="text-slate-500 text-[11px]">কাস্টমার নোট</p>
                      <p className="text-slate-800 mt-0.5">{selectedOrder.customerNotes}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-slate-500" />
                    <span>অর্ডারের পণ্যসমূহ ({selectedItems.length})</span>
                  </h4>
                </div>
                {selectedItems.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">কোনো পণ্যের বিবরণ সংরক্ষিত নেই।</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedItems.map((it: any, idx: number) => {
                      const title = it.productTitle || it.productName || it.title || it.name || 'পণ্য';
                      const qty = Number(it.quantity || 1);
                      const unitPrice = Number(it.unitSellingPriceBdt ?? it.unitPrice ?? it.sellingPriceBdt ?? it.price ?? 0);
                      const lineTotal = Number(it.lineTotalBdt ?? it.lineTotal ?? unitPrice * qty);
                      return (
                        <div key={idx} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{title}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              পরিমাণ: <strong className="text-slate-700">{qty}</strong>
                              {it.variantLabel || it.variant ? ` • ${it.variantLabel || it.variant}` : ''}
                              {it.sku ? ` • SKU: ${it.sku}` : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-slate-900 tabular-nums">{formatBnMoney(lineTotal)}</p>
                            <p className="text-[11px] text-slate-500 tabular-nums">{formatBnMoney(unitPrice)} / পিস</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Amounts Breakdown */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>সাবটোটাল</span>
                    <span className="tabular-nums font-medium">{formatBnMoney(selectedOrder.subtotalBdt)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ডেলিভারি চার্জ</span>
                    <span className="tabular-nums font-medium">{formatBnMoney(selectedOrder.shippingChargeBdt)}</span>
                  </div>
                  {Number(selectedOrder.discountBdt || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>ছাড়</span>
                      <span className="tabular-nums font-medium">-{formatBnMoney(selectedOrder.discountBdt)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5" /> সর্বমোট
                    </span>
                    <span className="tabular-nums">{formatBnMoney(selectedOrder.totalAmountBdt)}</span>
                  </div>
                  {Number(selectedOrder.refundAmountBdt || 0) > 0 && (
                    <div className="flex justify-between text-xs font-bold text-rose-600 pt-1">
                      <span>রিফান্ডকৃত টাকা</span>
                      <span className="tabular-nums">{formatBnMoney(selectedOrder.refundAmountBdt)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Action: Status Change */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3 print:hidden">
                <h4 className="text-xs font-bold text-slate-900">স্ট্যাটাস পরিবর্তন করুন</h4>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={nextStatusInput}
                    onChange={(e) => setNextStatusInput(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    {CHANGEABLE_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.labelBn}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleRequestStatusChange}
                    className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    স্ট্যাটাস আপডেট
                  </button>
                </div>
              </div>

              {/* Admin Action: Courier Assignment */}
              <form
                onSubmit={handleSaveCourier}
                className="rounded-xl border border-slate-200 p-4 space-y-3 print:hidden"
              >
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-slate-500" />
                  <span>কুরিয়ার অ্যাসাইন ও ট্র্যাকিং আইডি</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">কুরিয়ার প্রতিষ্ঠান</label>
                    <select
                      value={courierPartnerInput}
                      onChange={(e) => setCourierPartnerInput(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900"
                    >
                      <option value="">নির্বাচন করুন...</option>
                      {COURIER_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700">ট্র্যাকিং আইডি</label>
                    <input
                      type="text"
                      value={courierTrackingInput}
                      onChange={(e) => setCourierTrackingInput(e.target.value)}
                      placeholder="যেমন: SF-BD-123456"
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-mono text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">মন্তব্য (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={courierReasonInput}
                    onChange={(e) => setCourierReasonInput(e.target.value)}
                    placeholder="কুরিয়ার অ্যাসাইনের সংক্ষিপ্ত নোট..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingCourier}
                    className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingCourier ? 'সংরক্ষণ হচ্ছে...' : 'কুরিয়ার সংরক্ষণ করুন'}
                  </button>
                </div>
              </form>

              {/* Status Timeline */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3 print:hidden">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>অর্ডার টাইমলাইন</span>
                </h4>
                {selectedTimeline.length === 0 ? (
                  <p className="text-xs text-slate-500">এখনো কোনো টাইমলাইন লগ নেই।</p>
                ) : (
                  <div className="space-y-3">
                    {selectedTimeline.map((entry: any, i: number) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900">
                              {entry.statusLabelBn || getOrderStatusMetaBn(entry.status).labelBn}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {formatBnDate(entry.timestamp)}
                            </span>
                          </div>
                          {entry.note && <p className="text-slate-600 mt-0.5 leading-relaxed">{entry.note}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
