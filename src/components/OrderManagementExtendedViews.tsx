import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  ClipboardList,
  Copy,
  Eye,
  Lock,
  PackageCheck,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Split,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  ORDER_MAIN_FLOW_STATUSES,
  ORDER_SIDE_STATUSES,
  SalesDashboardPeriod,
  computePartialOrderSettlement,
  getAllowedNextStatuses,
  getOrderStatusLabelBn,
  normalizeOrderStatusKey,
} from '../utils/businessRules';

const ALL_ORDER_STATUS_OPTIONS = [
  ...ORDER_MAIN_FLOW_STATUSES,
  ...ORDER_SIDE_STATUSES,
] as const;

export function getStatusBadgeClass(rawStatus?: string | null): string {
  const st = normalizeOrderStatusKey(rawStatus);
  switch (st) {
    case 'PLACED':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'CONFIRMED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'PROCESSING':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'SHIPPED':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'IN_COURIER':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'OUT_FOR_DELIVERY':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'DELIVERED':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'ON_HOLD':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'RETURNED':
    case 'RETURN_REQUESTED':
    case 'RETURN_RECEIVED':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'PARTIAL_DELIVERED':
    case 'PARTIAL_RETURNED':
      return 'bg-cyan-50 text-cyan-800 border-cyan-200';
    case 'REDELIVERY':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getSourceBadgeClass(orderSourceType?: string): string {
  if (orderSourceType === 'RESELL_ORDER') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (orderSourceType === 'MARKETPLACE') {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

interface OrderStatusActionPanelProps {
  order: any;
  token: string;
  apiBasePrefix: string;
  portalMode: 'seller' | 'reseller';
  onOrderUpdated: (updatedOrder: any) => Promise<void> | void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const OrderStatusActionPanel: React.FC<OrderStatusActionPanelProps> = ({
  order,
  token,
  apiBasePrefix,
  portalMode,
  onOrderUpdated,
  onNotify,
}) => {
  const canManageStatus =
    order?.canManageStatus !== undefined
      ? Boolean(order.canManageStatus)
      : !(order?.orderType === 'MANUAL_RESELL' && portalMode === 'reseller');
  const currentStatus = normalizeOrderStatusKey(order?.orderStatus);
  const allowedNext = useMemo(
    () =>
      Array.isArray(order?.allowedNextStatuses)
        ? order.allowedNextStatuses
        : getAllowedNextStatuses(currentStatus, order?.preHoldStatus),
    [order?.allowedNextStatuses, currentStatus, order?.preHoldStatus]
  );

  const itemsSnapshot = useMemo(() => {
    try {
      const parsed = JSON.parse(order?.itemsSnapshotJson || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [order?.itemsSnapshotJson]);

  const [submitting, setSubmitting] = useState(false);
  const [courierPartnerInput, setCourierPartnerInput] = useState(
    String(order?.courierPartner || 'Steadfast Courier')
  );
  const [courierTrackingInput, setCourierTrackingInput] = useState(
    String(order?.courierTrackingId || '')
  );
  const [statusNote, setStatusNote] = useState('');
  const [sellableReturn, setSellableReturn] = useState(true);
  const [showPartialBox, setShowPartialBox] = useState(false);
  const [partialMode, setPartialMode] = useState<'PARTIAL_DELIVERED' | 'PARTIAL_RETURNED'>(
    'PARTIAL_DELIVERED'
  );
  const [partialQtyMap, setPartialQtyMap] = useState<Record<string, number>>({});
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [loadingDuplicates, setLoadingDuplicates] = useState(false);

  useEffect(() => {
    setCourierPartnerInput(String(order?.courierPartner || 'Steadfast Courier'));
    setCourierTrackingInput(String(order?.courierTrackingId || ''));
    const initMap: Record<string, number> = {};
    itemsSnapshot.forEach((it, idx) => {
      initMap[String(idx)] = Math.max(1, Number(it?.quantity || 1));
    });
    setPartialQtyMap(initMap);
    setShowPartialBox(false);
    setStatusNote('');
  }, [order?.id, order?.courierPartner, order?.courierTrackingId, itemsSnapshot]);

  useEffect(() => {
    const phone = String(order?.customerPhone || '').trim();
    if (!phone || !token) {
      setDuplicates([]);
      return;
    }
    let cancelled = false;
    setLoadingDuplicates(true);
    fetch(
      `${apiBasePrefix}/orders/duplicate-check?phone=${encodeURIComponent(phone)}&excludeOrderId=${order.id}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.duplicates)) {
          setDuplicates(data.duplicates);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDuplicates(false);
      });
    return () => {
      cancelled = true;
    };
  }, [order?.id, order?.customerPhone, apiBasePrefix, token]);

  const partialPreview = useMemo(
    () =>
      computePartialOrderSettlement({
        items: itemsSnapshot,
        partialDeliveredQtyMap: partialQtyMap,
        shippingChargeBdt: Number(order?.shippingChargeBdt || 0),
        discountBdt: Number(order?.discountBdt || 0),
        advanceDeliveryPaidBdt: Number(order?.advanceDeliveryPaidBdt || 0),
      }),
    [
      itemsSnapshot,
      partialQtyMap,
      order?.shippingChargeBdt,
      order?.discountBdt,
      order?.advanceDeliveryPaidBdt,
    ]
  );

  const runTransition = async (payload: {
    nextStatus?: string;
    action?: 'CHANGE' | 'HOLD' | 'RESUME' | 'REDELIVERY';
    sellableReturn?: boolean;
    partialDeliveredQtyMap?: Record<string, number>;
  }) => {
    if (!canManageStatus) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBasePrefix}/orders/${order.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...payload,
          note: statusNote.trim() || undefined,
          courierPartner: courierPartnerInput.trim() || undefined,
          courierTrackingId: courierTrackingInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
        return;
      }
      onNotify(
        'success',
        `অর্ডার স্ট্যাটাস "${getOrderStatusLabelBn(data.order?.orderStatus)}" এ আপডেট হয়েছে।`
      );
      setStatusNote('');
      setShowPartialBox(false);
      await onOrderUpdated(data.order);
    } catch {
      onNotify('error', 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveTracking = async () => {
    if (!canManageStatus) return;
    if (!courierTrackingInput.trim()) {
      onNotify('error', 'কুরিয়ার ট্র্যাকিং আইডি লিখুন।');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBasePrefix}/orders/${order.id}/tracking`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courierPartner: courierPartnerInput.trim(),
          courierTrackingId: courierTrackingInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify('error', data.error || 'ট্র্যাকিং আইডি সংরক্ষণ করা যায়নি।');
        return;
      }
      onNotify('success', 'কুরিয়ার ট্র্যাকিং আইডি আপডেট হয়েছে।');
      await onOrderUpdated(data.order);
    } catch {
      onNotify('error', 'ট্র্যাকিং আইডি আপডেট করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const nextMainFlowSteps = ORDER_MAIN_FLOW_STATUSES.filter((st) =>
    allowedNext.includes(st)
  );
  const canHold = currentStatus !== 'ON_HOLD' && allowedNext.includes('ON_HOLD');
  const canResume = currentStatus === 'ON_HOLD';
  const canRedelivery = allowedNext.includes('REDELIVERY');
  const canCancel = allowedNext.includes('CANCELLED');
  const canReturn = allowedNext.includes('RETURNED');
  const canReturnReceived = allowedNext.includes('RETURN_RECEIVED');
  const canPartial =
    allowedNext.includes('PARTIAL_DELIVERED') || allowedNext.includes('PARTIAL_RETURNED');

  const isDispatched = Boolean(order?.courierDispatchedAt) ||
    ['SHIPPED', 'IN_COURIER', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED', 'REDELIVERY'].includes(
      currentStatus
    );

  return (
    <div
      data-testid="order-status-action-panel"
      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4 print:hidden"
    >
      {/* Header & Source Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            অর্ডার স্ট্যাটাস ও কুরিয়ার নিয়ন্ত্রণ
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
              currentStatus
            )}`}
          >
            {getOrderStatusLabelBn(currentStatus)}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getSourceBadgeClass(
              order?.orderSourceType
            )}`}
          >
            {order?.orderSourceLabelBn || 'নিজের স্টোর'}
          </span>
          {order?.isFulfillmentForReseller && order?.resellerStoreName && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
              রিসেলার শপ: {order.resellerStoreName}
            </span>
          )}
        </div>
        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
          {Number(order?.advanceDeliveryPaidBdt || 0) > 0 && (
            <span className="font-semibold text-indigo-700">
              অগ্রিম পেইড: ৳{Number(order.advanceDeliveryPaidBdt).toLocaleString()}
            </span>
          )}
          <span className="font-bold text-slate-900">
            COD বকেয়া: ৳
            {Math.max(
              0,
              Number(order?.codDueBdt ?? Number(order?.totalAmountBdt || 0) - Number(order?.advanceDeliveryPaidBdt || 0))
            ).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Duplicate Active Orders Check */}
      {!loadingDuplicates && duplicates.length > 0 && (
        <div
          data-testid="duplicate-active-orders-alert"
          className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-950"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              ডুপ্লিকেট অর্ডার সতর্কতা: এই মোবাইল নম্বরে আরও {duplicates.length}টি চলমান অর্ডার রয়েছে
            </div>
            <div className="flex flex-wrap gap-1.5">
              {duplicates.map((d) => (
                <span
                  key={d.orderId}
                  className="px-2 py-0.5 rounded bg-white border border-amber-200 font-mono text-[11px] font-semibold"
                >
                  #{d.orderNumber} ({d.orderStatusLabelBn} • ৳{d.totalAmountBdt})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Linear Progress Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {ORDER_MAIN_FLOW_STATUSES.map((step, idx) => {
          const curIdx = ORDER_MAIN_FLOW_STATUSES.indexOf(currentStatus as any);
          const isCurrent = currentStatus === step;
          const isDone = curIdx >= 0 && idx < curIdx;
          return (
            <div
              key={step}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold text-center transition ${
                isCurrent
                  ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                  : isDone
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}
            >
              {getOrderStatusLabelBn(step)}
            </div>
          );
        })}
      </div>

      {/* Permission Guard for Placing Reseller */}
      {!canManageStatus ? (
        <div
          data-testid="reseller-readonly-order-banner"
          className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-2.5 text-xs text-slate-700"
        >
          <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-slate-900">
              স্ট্যাটাস ও ট্র্যাকিং শুধুমাত্র ফুলফিলমেন্ট সেলার আপডেট করতে পারবেন
            </div>
            <p className="text-slate-600">
              আপনি রিসেল অর্ডারটি ট্র্যাক করতে পারবেন এবং কুরিয়ার ট্র্যাকিং আইডি দেখতে পারবেন, তবে রিসেল অর্ডারের স্ট্যাটাস পরিবর্তন করতে পারবেন না।
            </p>
            {order?.courierTrackingId && (
              <div className="pt-1 font-mono font-bold text-indigo-700">
                কুরিয়ার ট্র্যাকিং: {order.courierPartner || 'Courier'} • {order.courierTrackingId}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Courier Tracking Editor */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                কুরিয়ার পার্টনার
              </label>
              <select
                value={courierPartnerInput}
                onChange={(e) => setCourierPartnerInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
              >
                <option value="Steadfast Courier">Steadfast Courier</option>
                <option value="Pathao Courier">Pathao Courier</option>
                <option value="RedX">RedX</option>
                <option value="Paperfly">Paperfly</option>
                <option value="CarryBee">CarryBee</option>
                <option value="Sundarban Courier">Sundarban Courier</option>
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                কুরিয়ার ট্র্যাকিং আইডি
              </label>
              <input
                type="text"
                data-testid="order-courier-tracking-input"
                value={courierTrackingInput}
                onChange={(e) => setCourierTrackingInput(e.target.value)}
                placeholder="যেমন: SF-8829102"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                data-testid="save-courier-tracking-btn"
                disabled={submitting}
                onClick={handleSaveTracking}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>ট্র্যাকিং সেভ করুন</span>
              </button>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="স্ট্যাটাস পরিবর্তনের নোট (ঐচ্ছিক)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white"
            />
          </div>

          {/* Forward-Only Next Status Buttons */}
          {nextMainFlowSteps.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500">
                পরবর্তী ধাপে এগিয়ে নিন (শুধুমাত্র সামনের ধাপ)
              </div>
              <div className="flex flex-wrap gap-2">
                {nextMainFlowSteps.map((st, idx) => (
                  <button
                    key={st}
                    type="button"
                    data-testid={`transition-status-btn-${st}`}
                    disabled={submitting}
                    onClick={() => runTransition({ nextStatus: st, action: 'CHANGE' })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60 ${
                      idx === 0
                        ? 'bg-red-600 hover:bg-red-700 text-white shadow-2xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>{getOrderStatusLabelBn(st)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Side Statuses: Hold / Resume / Redelivery / Partial / Return / Cancel */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            {canHold && (
              <button
                type="button"
                data-testid="order-hold-btn"
                disabled={submitting}
                onClick={() => runTransition({ action: 'HOLD', nextStatus: 'ON_HOLD' })}
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>হোল্ড করুন</span>
              </button>
            )}

            {canResume && (
              <button
                type="button"
                data-testid="order-resume-btn"
                disabled={submitting}
                onClick={() =>
                  runTransition({
                    action: 'RESUME',
                    nextStatus: order?.preHoldStatus || 'CONFIRMED',
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>
                  রিজিউম ({getOrderStatusLabelBn(order?.preHoldStatus || 'CONFIRMED')})
                </span>
              </button>
            )}

            {canRedelivery && (
              <button
                type="button"
                data-testid="order-redelivery-btn"
                disabled={submitting}
                onClick={() => runTransition({ action: 'REDELIVERY', nextStatus: 'REDELIVERY' })}
                className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>পুনরায় ডেলিভারি</span>
              </button>
            )}

            {canPartial && (
              <button
                type="button"
                data-testid="order-partial-toggle-btn"
                onClick={() => setShowPartialBox((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Split className="w-3.5 h-3.5" />
                <span>আংশিক ডেলিভারি / রিটার্ন</span>
              </button>
            )}

            {canReturn && (
              <button
                type="button"
                data-testid="order-returned-btn"
                disabled={submitting}
                onClick={() => runTransition({ nextStatus: 'RETURNED', action: 'CHANGE' })}
                className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>রিটার্ন মার্ক করুন</span>
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                data-testid="order-cancel-btn"
                disabled={submitting}
                onClick={() =>
                  runTransition({
                    nextStatus: 'CANCELLED',
                    action: 'CHANGE',
                    sellableReturn: isDispatched ? sellableReturn : true,
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                title={
                  isDispatched
                    ? 'কুরিয়ারে পাঠানোর পর ক্যানসেল করলে অগ্রিম ডেলিভারি চার্জ ফেরত হবে না'
                    : 'কুরিয়ারের আগে ক্যানসেল করলে স্টক ও অগ্রিম ডেলিভারি চার্জ ফেরত যাবে'
                }
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>ক্যানসেল</span>
              </button>
            )}
          </div>

          {/* Return Received Box with Sellable Stock Toggle */}
          {canReturnReceived && (
            <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-orange-950 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="return-sellable-checkbox"
                  checked={sellableReturn}
                  onChange={(e) => setSellableReturn(e.target.checked)}
                  className="w-4 h-4 accent-orange-600 rounded"
                />
                <span>পণ্য বিক্রয়যোগ্য (Sellable) — স্টকে ফিরিয়ে নিন</span>
              </label>
              <button
                type="button"
                data-testid="order-return-received-btn"
                disabled={submitting}
                onClick={() =>
                  runTransition({
                    nextStatus: 'RETURN_RECEIVED',
                    action: 'CHANGE',
                    sellableReturn,
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>রিটার্ন রিসিভড নিশ্চিত করুন</span>
              </button>
            </div>
          )}

          {/* Partial Delivery / Return Per-Item Qty Editor */}
          {showPartialBox && canPartial && (
            <div
              data-testid="partial-delivery-editor"
              className="rounded-xl bg-cyan-50/50 border border-cyan-200 p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-cyan-950">
                  প্রতি পণ্যের ডেলিভারি পরিমাণ লিখুন
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPartialMode('PARTIAL_DELIVERED')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      partialMode === 'PARTIAL_DELIVERED'
                        ? 'bg-cyan-700 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    আংশিক ডেলিভারি
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartialMode('PARTIAL_RETURNED')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      partialMode === 'PARTIAL_RETURNED'
                        ? 'bg-cyan-700 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    আংশিক রিটার্ন
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {itemsSnapshot.map((it, idx) => {
                  const orderedQty = Math.max(1, Number(it?.quantity || 1));
                  const val =
                    partialQtyMap[String(idx)] !== undefined
                      ? partialQtyMap[String(idx)]
                      : orderedQty;
                  return (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-cyan-100 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 truncate">
                          {it?.title || 'Product'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          সাইজ: {it?.selectedVariant || it?.variant || 'Standard'} • অর্ডার:{' '}
                          {orderedQty} টি
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-600">
                          ডেলিভারি হয়েছে:
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={orderedQty}
                          value={val}
                          onChange={(e) => {
                            const nextVal = Math.max(
                              0,
                              Math.min(orderedQty, Math.floor(Number(e.target.value) || 0))
                            );
                            setPartialQtyMap((prev) => ({ ...prev, [String(idx)]: nextVal }));
                          }}
                          className="w-16 px-2 py-1 rounded border border-slate-300 text-xs font-mono font-bold text-center"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-white p-2.5 rounded-lg border border-cyan-100">
                <div>
                  <span className="text-slate-500">সমন্বিত সাবটোটাল:</span>{' '}
                  <strong className="font-mono text-slate-900">
                    ৳{partialPreview.deliveredSubtotalBdt.toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">সমন্বিত COD:</span>{' '}
                  <strong className="font-mono text-slate-900">
                    ৳{partialPreview.adjustedCodDueBdt.toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">সমন্বিত প্রফিট:</span>{' '}
                  <strong className="font-mono text-emerald-700">
                    ৳{partialPreview.deliveredProfitBdt.toLocaleString()}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sellableReturn}
                    onChange={(e) => setSellableReturn(e.target.checked)}
                    className="w-4 h-4 accent-cyan-700"
                  />
                  <span>ফেরত আসা পণ্য স্টকে ফিরিয়ে নিন (Sellable)</span>
                </label>
                <button
                  type="button"
                  data-testid="submit-partial-settlement-btn"
                  disabled={submitting}
                  onClick={() =>
                    runTransition({
                      nextStatus: partialMode,
                      action: 'CHANGE',
                      sellableReturn,
                      partialDeliveredQtyMap: partialQtyMap,
                    })
                  }
                  className="px-3.5 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  আংশিক হিসাব সেভ করুন
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ActiveOrdersTrackingViewProps {
  orders: any[];
  onViewOrder: (order: any) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ActiveOrdersTrackingView: React.FC<ActiveOrdersTrackingViewProps> = ({
  orders,
  onViewOrder,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders || []).filter((o) => {
      const st = normalizeOrderStatusKey(o?.orderStatus);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(o?.orderNumber || '').toLowerCase().includes(q) ||
        String(o?.customerPhone || '').toLowerCase().includes(q) ||
        String(o?.customerName || '').toLowerCase().includes(q) ||
        String(o?.courierTrackingId || '').toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  return (
    <div data-testid="active-orders-tracking-view" className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-red-600" />
            <span>অ্যাক্টিভ অর্ডার ও লাইভ ট্র্যাকিং</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            প্রতিটি অর্ডারের বর্তমান অবস্থান, কুরিয়ার ট্র্যাকিং আইডি এবং স্ট্যাটাস অনুযায়ী ফিল্টার করুন।
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="অর্ডার নম্বর বা মোবাইল..."
              className="w-full sm:w-56 pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white"
            />
          </div>
          <select
            data-testid="active-orders-status-dropdown"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
          >
            <option value="ALL">সব স্ট্যাটাস ({orders.length})</option>
            {ALL_ORDER_STATUS_OPTIONS.map((st) => {
              const cnt = orders.filter(
                (o) => normalizeOrderStatusKey(o?.orderStatus) === st
              ).length;
              return (
                <option key={st} value={st}>
                  {getOrderStatusLabelBn(st)} ({cnt})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
          এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filtered.map((ord) => {
            const st = normalizeOrderStatusKey(ord.orderStatus);
            const curIdx = ORDER_MAIN_FLOW_STATUSES.indexOf(st as any);
            const codDue = Math.max(
              0,
              Number(ord.totalAmountBdt || 0) - Number(ord.advanceDeliveryPaidBdt || 0)
            );
            return (
              <div
                key={ord.id}
                data-testid={`active-order-card-${ord.id}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        #{ord.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${getSourceBadgeClass(
                          ord.orderSourceType
                        )}`}
                      >
                        {ord.orderSourceLabelBn || 'নিজের স্টোর'}
                      </span>
                      {ord.isFulfillmentForReseller && ord.resellerStoreName && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {ord.resellerStoreName}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-700 mt-1">
                      {ord.customerName} · <span className="font-mono">{ord.customerPhone}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${getStatusBadgeClass(
                      st
                    )}`}
                  >
                    {getOrderStatusLabelBn(st)}
                  </span>
                </div>

                {/* Progress Steps Highlight */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {ORDER_MAIN_FLOW_STATUSES.map((step, idx) => {
                    const isCur = st === step;
                    const isDone = curIdx >= 0 && idx < curIdx;
                    return (
                      <div
                        key={step}
                        className={`px-2 py-1 rounded text-[10px] font-semibold whitespace-nowrap border ${
                          isCur
                            ? 'bg-red-600 text-white border-red-600'
                            : isDone
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        {getOrderStatusLabelBn(step)}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
                  <div className="space-y-0.5">
                    <div className="text-slate-600">
                      মোট: <strong className="font-mono text-slate-900">৳{Number(ord.totalAmountBdt || 0).toLocaleString()}</strong>{' '}
                      • COD: <strong className="font-mono text-slate-900">৳{codDue.toLocaleString()}</strong>
                      {ord.isResellOrder && (
                        <span className="ml-2 text-emerald-700 font-bold">
                          • লাভ: ৳{Number(ord.totalResellerProfitBdt || 0).toLocaleString()}
                        </span>
                      )}
                    </div>
                    {ord.courierTrackingId && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-700 font-bold">
                        <span>
                          ট্র্যাকিং: {ord.courierPartner || 'Courier'} • {ord.courierTrackingId}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(String(ord.courierTrackingId));
                            onNotify('success', 'ট্র্যাকিং আইডি কপি হয়েছে।');
                          }}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewOrder(ord)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>বিস্তারিত</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface OrderReportViewProps {
  token: string;
  apiBasePrefix: string;
}

export const OrderReportView: React.FC<OrderReportViewProps> = ({ token, apiBasePrefix }) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<{
    rows: any[];
    totals: {
      totalOrders: number;
      deliveredOrders: number;
      returnedOrders: number;
      cancelledOrders: number;
      salesBdt: number;
      profitBdt: number;
      successRatePercent: number;
    };
  }>({
    rows: [],
    totals: {
      totalOrders: 0,
      deliveredOrders: 0,
      returnedOrders: 0,
      cancelledOrders: 0,
      salesBdt: 0,
      profitBdt: 0,
      successRatePercent: 0,
    },
  });

  const loadReport = async (f = fromDate, t = toDate) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (f) qs.set('from', f);
      if (t) qs.set('to', t);
      const res = await fetch(`${apiBasePrefix}/orders/report?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport('', '');
  }, [apiBasePrefix, token]);

  return (
    <div data-testid="order-report-view" className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-red-600" />
            <span>অর্ডার রিপোর্ট (তারিখ অনুযায়ী)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            প্রতিদিনের মোট অর্ডার, ডেলিভারি, রিটার্ন, ক্যানসেল, প্রফিট এবং সাকসেস রেট দেখুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50"
            />
            <span className="text-slate-400">—</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-slate-50"
            />
          </div>
          <button
            type="button"
            data-testid="order-report-filter-btn"
            onClick={() => loadReport(fromDate, toDate)}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
          >
            রিপোর্ট দেখুন
          </button>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                loadReport('', '');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              রিসেট
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">তারিখ</th>
              <th className="py-3 px-4 text-right">মোট অর্ডার</th>
              <th className="py-3 px-4 text-right">ডেলিভারি</th>
              <th className="py-3 px-4 text-right">রিটার্ন</th>
              <th className="py-3 px-4 text-right">ক্যানসেল</th>
              <th className="py-3 px-4 text-right">প্রফিট</th>
              <th className="py-3 px-4 text-right">সাকসেস রেট</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  রিপোর্ট লোড হচ্ছে...
                </td>
              </tr>
            ) : report.rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  নির্বাচিত তারিখে কোনো অর্ডার পাওয়া যায়নি।
                </td>
              </tr>
            ) : (
              report.rows.map((r) => (
                <tr key={r.date} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900">{r.date}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    {r.totalOrders}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                    {r.deliveredOrders}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-orange-700">
                    {r.returnedOrders}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                    {r.cancelledOrders}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    ৳{Number(r.profitBdt || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-indigo-700">
                    {r.successRatePercent}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {report.rows.length > 0 && (
            <tfoot>
              <tr
                data-testid="order-report-totals-row"
                className="bg-slate-900 text-white font-bold"
              >
                <td className="py-3 px-4">মোট (Total)</td>
                <td className="py-3 px-4 text-right font-mono">{report.totals.totalOrders}</td>
                <td className="py-3 px-4 text-right font-mono">{report.totals.deliveredOrders}</td>
                <td className="py-3 px-4 text-right font-mono">{report.totals.returnedOrders}</td>
                <td className="py-3 px-4 text-right font-mono">{report.totals.cancelledOrders}</td>
                <td className="py-3 px-4 text-right font-mono">
                  ৳{Number(report.totals.profitBdt || 0).toLocaleString()}
                </td>
                <td className="py-3 px-4 text-right font-mono">
                  {report.totals.successRatePercent}%
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

interface SalesDashboardViewProps {
  token: string;
  apiBasePrefix: string;
}

export const SalesDashboardView: React.FC<SalesDashboardViewProps> = ({ token, apiBasePrefix }) => {
  const [period, setPeriod] = useState<SalesDashboardPeriod>('all');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<{
    totalOrders: number;
    totalSalesBdt: number;
    totalProfitBdt: number;
    deliveryRatePercent: number;
    counts: { delivered: number; returned: number; cancelled: number; pending: number };
    dailySeries: { date: string; orders: number; salesBdt: number; profitBdt: number }[];
    statusBreakdown: { key: string; labelBn: string; count: number }[];
  }>({
    totalOrders: 0,
    totalSalesBdt: 0,
    totalProfitBdt: 0,
    deliveryRatePercent: 0,
    counts: { delivered: 0, returned: 0, cancelled: 0, pending: 0 },
    dailySeries: [],
    statusBreakdown: [],
  });

  const loadSummary = async (p: SalesDashboardPeriod) => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBasePrefix}/sales-dashboard?period=${p}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary(period);
  }, [period, apiBasePrefix, token]);

  const periodOptions: Array<{ key: SalesDashboardPeriod; label: string }> = [
    { key: 'today', label: 'আজ' },
    { key: 'yesterday', label: 'গতকাল' },
    { key: 'weekly', label: 'সাপ্তাহিক' },
    { key: 'monthly', label: 'মাসিক' },
    { key: 'all', label: 'সব' },
  ];

  const maxDailySales = Math.max(
    1,
    ...(summary.dailySeries || []).map((d) => Number(d.salesBdt || 0))
  );

  return (
    <div data-testid="sales-dashboard-view" className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-red-600" />
            <span>সেলস ড্যাশবোর্ড</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            আপনার নিজের প্রকৃত অর্ডার থেকে হিসাবকৃত সেলস, প্রফিট এবং ডেলিভারি রেট।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {periodOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              data-testid={`sales-period-btn-${opt.key}`}
              onClick={() => setPeriod(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                period === opt.key
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Main KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500">মোট অর্ডার</div>
          <div
            data-testid="sales-kpi-total-orders"
            className="text-2xl font-extrabold font-mono text-slate-900 mt-1"
          >
            {loading ? '...' : summary.totalOrders}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500">মোট সেলস</div>
          <div
            data-testid="sales-kpi-total-sales"
            className="text-2xl font-extrabold font-mono text-slate-900 mt-1"
          >
            {loading ? '...' : `৳${Number(summary.totalSalesBdt || 0).toLocaleString()}`}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500">মোট প্রফিট</div>
          <div
            data-testid="sales-kpi-total-profit"
            className="text-2xl font-extrabold font-mono text-emerald-700 mt-1"
          >
            {loading ? '...' : `৳${Number(summary.totalProfitBdt || 0).toLocaleString()}`}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500">ডেলিভারি রেট</div>
          <div
            data-testid="sales-kpi-delivery-rate"
            className="text-2xl font-extrabold font-mono text-indigo-700 mt-1"
          >
            {loading ? '...' : `${summary.deliveryRatePercent}%`}
          </div>
        </div>
      </div>

      {/* Status Breakdown Counts + Daily Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">অর্ডার স্ট্যাটাস বিভাজন</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs font-semibold text-emerald-700">ডেলিভারি</div>
              <div className="text-lg font-extrabold font-mono text-emerald-900 mt-0.5">
                {summary.counts.delivered}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs font-semibold text-amber-700">পেন্ডিং</div>
              <div className="text-lg font-extrabold font-mono text-amber-900 mt-0.5">
                {summary.counts.pending}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200">
              <div className="text-xs font-semibold text-orange-700">রিটার্ন</div>
              <div className="text-lg font-extrabold font-mono text-orange-900 mt-0.5">
                {summary.counts.returned}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-xs font-semibold text-rose-700">ক্যানসেল</div>
              <div className="text-lg font-extrabold font-mono text-rose-900 mt-0.5">
                {summary.counts.cancelled}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">দৈনিক সেলস ও প্রফিট চার্ট</h3>
          {summary.dailySeries.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              এই সময়ে কোনো অর্ডার ডাটা নেই।
            </div>
          ) : (
            <div className="space-y-2.5">
              {summary.dailySeries.slice(-10).map((d) => {
                const widthPct = Math.max(6, Math.round((d.salesBdt / maxDailySales) * 100));
                return (
                  <div key={d.date} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-slate-700">{d.date}</span>
                      <span className="font-mono text-slate-600">
                        {d.orders} অর্ডার • ৳{d.salesBdt.toLocaleString()} (লাভ ৳
                        {d.profitBdt.toLocaleString()})
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-red-600"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
