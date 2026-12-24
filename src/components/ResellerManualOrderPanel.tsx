import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  CheckCircle2,
  TrendingUp,
  Search,
  ArrowLeft,
} from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  deriveCityZoneFromDistrict,
  normalizeBdMobileNumber,
} from '../utils/businessRules';

export interface ManualCartItem {
  id: number;
  sourceProductId: number;
  title: string;
  titleBn?: string | null;
  imageUrl?: string | null;
  sku?: string | null;
  selectedVariant: string;
  quantity: number;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
  sellingPriceBdt: number;
  profitPerUnitBdt: number;
  totalProfitBdt: number;
  lineSubtotalBdt: number;
  stockQuantity: number;
  resellPermitted: boolean;
  isOutOfStock: boolean;
  isAvailable: boolean;
}

export interface ManualCartPayload {
  items: ManualCartItem[];
  subtotalBdt: number;
  totalProfitBdt: number;
  hasStockoutBlocker: boolean;
  walletBalanceBdt: number;
  deliveryCharges: {
    insideDhakaBdt: number;
    outsideDhakaBdt: number;
  };
}

interface CustomerReportData {
  phone: string;
  totalOrders: number;
  deliveredCount: number;
  returnedCount: number;
  cancelledCount: number;
  activeCount: number;
  successRatePercent: number;
  orderLevel: string;
  orderLevelBn: string;
  isHighRisk: boolean;
  riskWarningBn: string | null;
  duplicateActiveOrders: { orderNumber: string; productId: number; status: string }[];
}

interface ResellerManualOrderPanelProps {
  open: boolean;
  cartData: ManualCartPayload | null;
  apiPrefix: string;
  authToken: string;
  onClose: () => void;
  onCartUpdated: (next: ManualCartPayload) => void;
  onOrderCreated: (result: any) => void;
}

type Step = 'CART' | 'WARNING' | 'REPORT' | 'CHECKOUT' | 'SUCCESS';

export const ResellerManualOrderPanel: React.FC<ResellerManualOrderPanelProps> = ({
  open,
  cartData,
  apiPrefix,
  authToken,
  onClose,
  onCartUpdated,
  onOrderCreated,
}) => {
  const [step, setStep] = useState<Step>('CART');
  const [removeConfirmId, setRemoveConfirmId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [walletNoticeOpen, setWalletNoticeOpen] = useState(false);

  // Step 3: Fraud/Return report state (mandatory before checkout)
  const [reportPhone, setReportPhone] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<CustomerReportData | null>(null);
  const [highRiskAck, setHighRiskAck] = useState(false);

  // Step 4: Checkout form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [thanaArea, setThanaArea] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<any>(null);
  const idempKeyRef = useRef<string>('');

  const items = cartData?.items || [];
  const subtotalBdt = cartData?.subtotalBdt || 0;
  const totalProfitBdt = cartData?.totalProfitBdt || 0;
  const hasStockoutBlocker = Boolean(cartData?.hasStockoutBlocker);
  const walletBalanceBdt = cartData?.walletBalanceBdt || 0;
  const insideCharge = cartData?.deliveryCharges?.insideDhakaBdt ?? 70;
  const outsideCharge = cartData?.deliveryCharges?.outsideDhakaBdt ?? 130;

  const cityZone = useMemo(() => deriveCityZoneFromDistrict(district), [district]);
  const deliveryChargePerOrder = cityZone === 'INSIDE_DHAKA' ? insideCharge : outsideCharge;
  // Minimum advance needed for warning step (use inside charge as minimum, exact computed on checkout)
  const minDeliveryNeeded = Math.min(insideCharge, outsideCharge);
  const isWalletInsufficientForMin = walletBalanceBdt < minDeliveryNeeded;
  const isWalletInsufficientForSelected = walletBalanceBdt < deliveryChargePerOrder;
  const totalCustomerPayable = subtotalBdt + deliveryChargePerOrder;

  if (!open) return null;

  const resetAndClose = () => {
    setErrorMsg(null);
    setRemoveConfirmId(null);
    setWalletNoticeOpen(false);
    if (step === 'SUCCESS') {
      setStep('CART');
      setOrderResult(null);
      setReportData(null);
      setReportPhone('');
      setHighRiskAck(false);
      setCustomerName('');
      setCustomerPhone('');
      setThanaArea('');
      setShippingAddress('');
      setNotes('');
      idempKeyRef.current = '';
    }
    onClose();
  };

  const handleQtyChange = async (item: ManualCartItem, delta: number) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;
    setErrorMsg(null);
    setUpdatingId(item.id);
    try {
      const res = await fetch(`${apiPrefix}/manual-cart/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ quantity: nextQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'পরিমাণ আপডেট করা যায়নি।');
        return;
      }
      onCartUpdated(data);
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemoveConfirmed = async (id: number) => {
    setErrorMsg(null);
    setUpdatingId(id);
    try {
      const res = await fetch(`${apiPrefix}/manual-cart/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'আইটেম সরানো যায়নি।');
        return;
      }
      setRemoveConfirmId(null);
      onCartUpdated(data);
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleFetchReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setHighRiskAck(false);
    const normalized = normalizeBdMobileNumber(reportPhone);
    if (!normalized) {
      setErrorMsg('সঠিক ১১ ডিজিটের মোবাইল নম্বর লিখুন (013-019 দিয়ে শুরু)।');
      return;
    }
    setReportLoading(true);
    try {
      const productIds = items.map((i) => i.sourceProductId).join(',');
      const res = await fetch(
        `${apiPrefix}/customer-report?phone=${encodeURIComponent(normalized)}&productIds=${encodeURIComponent(productIds)}`,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'রিপোর্ট লোড করা যায়নি।');
        return;
      }
      setReportData(data);
      setCustomerPhone(normalized);
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setReportLoading(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (isWalletInsufficientForSelected) {
      setErrorMsg(
        `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। প্রয়োজন ৳${deliveryChargePerOrder}, আছে ৳${walletBalanceBdt}।`
      );
      return;
    }
    if (!idempKeyRef.current) {
      idempKeyRef.current = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${apiPrefix}/manual-orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          idempotencyKey: idempKeyRef.current,
          acceptedDeliveryWarning: true,
          highRiskAcknowledged: highRiskAck,
          customerName,
          customerPhone,
          district,
          thanaArea,
          shippingAddress,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'অর্ডার নিশ্চিত করা যায়নি।');
        return;
      }
      setOrderResult(data);
      onCartUpdated({
        items: [],
        subtotalBdt: 0,
        totalProfitBdt: 0,
        hasStockoutBlocker: false,
        walletBalanceBdt: Number(data?.walletBalanceAfterBdt ?? walletBalanceBdt),
        deliveryCharges: cartData?.deliveryCharges || {
          insideDhakaBdt: insideCharge,
          outsideDhakaBdt: outsideCharge,
        },
      });
      onOrderCreated(data);
      setStep('SUCCESS');
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[125] bg-slate-900/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      data-testid="manual-order-panel"
    >
      <div className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {step !== 'CART' && step !== 'SUCCESS' && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep(
                    step === 'CHECKOUT' ? 'REPORT' : step === 'REPORT' ? 'WARNING' : 'CART'
                  );
                }}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-4 h-4 text-[#990000] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 truncate">
              {step === 'CART' && `অর্ডার তালিকা (${items.length})`}
              {step === 'WARNING' && 'অগ্রিম ডেলিভারি চার্জ সতর্কবার্তা'}
              {step === 'REPORT' && 'কাস্টমার ফ্রড ও রিটার্ন রিপোর্ট'}
              {step === 'CHECKOUT' && 'ম্যানুয়াল অর্ডার চেকআউট'}
              {step === 'SUCCESS' && 'অর্ডার সফল হয়েছে'}
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: CART */}
          {step === 'CART' && (
            <>
              {items.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <div className="text-sm font-bold text-slate-700">আপনার অর্ডার তালিকা খালি</div>
                  <div className="text-xs text-slate-500">
                    ক্যাটালগ থেকে প্রোডাক্ট নির্বাচন করে “অর্ডার তালিকায় যোগ করুন” বাটনে ক্লিক করুন।
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {hasStockoutBlocker && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        তালিকায় স্টক আউট বা অপ্রাপ্য পণ্য রয়েছে। চেকআউট করতে অনুগ্রহ করে সেই পণ্যটি সরিয়ে দিন।
                      </span>
                    </div>
                  )}

                  {items.map((item) => (
                    <div
                      key={item.id}
                      data-testid={`manual-cart-item-${item.id}`}
                      className={`p-3 rounded-xl border space-y-2.5 ${
                        !item.isAvailable
                          ? 'bg-rose-50/60 border-rose-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex gap-3">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.titleBn || item.title}
                            className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-lg bg-slate-100 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-bold text-slate-900 line-clamp-2">
                              {item.titleBn || item.title}
                            </div>
                            <button
                              type="button"
                              onClick={() => setRemoveConfirmId(item.id)}
                              className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            সাইজ: <span className="font-semibold text-slate-700">{item.selectedVariant}</span>
                          </div>
                          {!item.isAvailable && (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[11px] font-bold">
                              {!item.resellPermitted ? 'রিসেল বন্ধ হয়েছে' : `স্টক আউট (স্টক: ${item.stockQuantity})`}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 rounded-lg p-2 border border-slate-100">
                        <div>
                          <div className="text-slate-500">রিসেলার প্রাইস</div>
                          <div className="font-mono font-bold text-slate-900">
                            ৳{item.resellerPriceBdt.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">বিক্রয় মূল্য</div>
                          <div className="font-mono font-bold text-slate-900">
                            ৳{item.sellingPriceBdt.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-emerald-700 font-semibold">আমার লাভ</div>
                          <div className="font-mono font-extrabold text-emerald-700">
                            ৳{item.totalProfitBdt.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                          <button
                            type="button"
                            disabled={item.quantity <= 1 || updatingId === item.id}
                            onClick={() => handleQtyChange(item, -1)}
                            className="px-2.5 py-1.5 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-mono font-bold text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={updatingId === item.id || item.quantity >= item.stockQuantity}
                            onClick={() => handleQtyChange(item, 1)}
                            className="px-2.5 py-1.5 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-900">
                          মোট: ৳{item.lineSubtotalBdt.toLocaleString()}
                        </div>
                      </div>

                      {removeConfirmId === item.id && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-rose-800">তালিকা থেকে সরাবেন?</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRemoveConfirmId(null)}
                              className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
                            >
                              না
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveConfirmed(item.id)}
                              className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              হ্যাঁ, সরান
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">পণ্যের মোট দাম</span>
                      <span className="font-mono font-bold text-slate-900">
                        ৳{subtotalBdt.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-bold text-sm pt-1 border-t border-slate-200">
                      <span className="flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" />
                        মোট আমার লাভ
                      </span>
                      <span className="font-mono">৳{totalProfitBdt.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 2: ADVANCE DELIVERY CHARGE WARNING */}
          {step === 'WARNING' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>গুরুত্বপূর্ণ সতর্কবার্তা (অগ্রিম ডেলিভারি চার্জ)</span>
                </div>
                <ul className="space-y-1.5 text-xs text-amber-900 leading-relaxed list-disc pl-5">
                  <li>ডেলিভারি চার্জ আপনার ওয়ালেট থেকে অগ্রিম পরিশোধ করতে হবে।</li>
                  <li>কাস্টমার পণ্য নিতে অস্বীকৃতি জানালে বা রিটার্ন করলে ডেলিভারি চার্জ ফেরতযোগ্য নয়।</li>
                  <li>সফল ডেলিভারির পর কাস্টমারের কাছ থেকে ডেলিভারি চার্জ আদায় করে আপনার ওয়ালেটে ফেরত দেওয়া হবে।</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">ঢাকার ভিতরে ডেলিভারি চার্জ</span>
                  <span className="font-mono font-bold text-slate-900">৳{insideCharge}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">ঢাকার বাইরে ডেলিভারি চার্জ</span>
                  <span className="font-mono font-bold text-slate-900">৳{outsideCharge}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                  <span className="flex items-center gap-1.5 text-slate-800">
                    <Wallet className="w-4 h-4 text-[#990000]" />
                    বর্তমান ওয়ালেট ব্যালেন্স
                  </span>
                  <span
                    className={`font-mono ${
                      isWalletInsufficientForMin ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    ৳{walletBalanceBdt.toLocaleString()}
                  </span>
                </div>
              </div>

              {isWalletInsufficientForMin && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 space-y-2.5 text-xs">
                  <div className="font-bold text-rose-800">
                    ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। কমপক্ষে ৳{minDeliveryNeeded} প্রয়োজন (আপনার আছে ৳{walletBalanceBdt}, আরও ৳{Math.max(0, minDeliveryNeeded - walletBalanceBdt)} প্রয়োজন)।
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalletNoticeOpen(true)}
                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    ওয়ালেটে টাকা যোগ করুন
                  </button>
                  {walletNoticeOpen && (
                    <div className="p-2.5 rounded-lg bg-white border border-rose-200 text-slate-700 text-[11px]">
                      ওয়ালেট রিচার্জ ফিচারটি পরবর্তী আপডেটে (Prompt 10) চালু হবে। এখন ব্যালেন্স না থাকায় চেকআউট সম্পন্ন করা সম্ভব নয়।
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: MANDATORY CUSTOMER FRAUD / RETURN REPORT */}
          {step === 'REPORT' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                অর্ডার করার আগে কাস্টমারের ১১ ডিজিটের মোবাইল নম্বর দিয়ে Zavora-র পূর্ববর্তী অর্ডার ইতিহাস যাচাই করা বাধ্যতামূলক।
              </div>

              <form onSubmit={handleFetchReport} className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={reportPhone}
                  onChange={(e) => setReportPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="017XXXXXXXX"
                  maxLength={11}
                  data-testid="fraud-report-phone-input"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold focus:outline-none focus:border-[#990000]"
                />
                <button
                  type="submit"
                  disabled={reportLoading}
                  data-testid="fetch-fraud-report-btn"
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  {reportLoading ? 'খোঁজা হচ্ছে...' : 'রিপোর্ট দেখুন'}
                </button>
              </form>

              {reportData && (
                <div className="space-y-3" data-testid="fraud-report-result">
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        {reportData.isHighRisk ? (
                          <ShieldAlert className="w-4 h-4 text-rose-600" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        )}
                        <span>অর্ডার লেভেল: {reportData.orderLevelBn}</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-700">
                        সফলতার হার: {reportData.successRatePercent}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">মোট অর্ডার</div>
                        <div className="text-sm font-mono font-extrabold text-slate-900">
                          {reportData.totalOrders}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                        <div className="text-[11px] text-emerald-700">ডেলিভারি</div>
                        <div className="text-sm font-mono font-extrabold text-emerald-700">
                          {reportData.deliveredCount}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                        <div className="text-[11px] text-amber-800">রিটার্ন</div>
                        <div className="text-sm font-mono font-extrabold text-amber-800">
                          {reportData.returnedCount}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200">
                        <div className="text-[11px] text-rose-700">ক্যানসেল</div>
                        <div className="text-sm font-mono font-extrabold text-rose-700">
                          {reportData.cancelledCount}
                        </div>
                      </div>
                    </div>
                  </div>

                  {reportData.duplicateActiveOrders.length > 0 && (
                    <div
                      data-testid="duplicate-order-warning"
                      className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <div>
                        ডুপ্লিকেট অর্ডার সতর্কতা: এই নম্বরে একই পণ্যের চলমান অর্ডার রয়েছে (
                        {reportData.duplicateActiveOrders.map((d) => d.orderNumber).join(', ')})।
                      </div>
                    </div>
                  )}

                  {reportData.isHighRisk && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 space-y-2">
                      <div className="text-xs font-bold text-rose-800">
                        {reportData.riskWarningBn}
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-rose-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={highRiskAck}
                          onChange={(e) => setHighRiskAck(e.target.checked)}
                          className="rounded border-rose-400"
                        />
                        আমি ঝুঁকি জেনেই এগিয়ে যেতে চাই
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: CHECKOUT FORM */}
          {step === 'CHECKOUT' && (
            <form id="manual-order-checkout-form" onSubmit={handleSubmitOrder} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    কাস্টমারের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="কাস্টমারের পূর্ণ নাম"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={11}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:outline-none focus:border-[#990000]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">জেলা *</label>
                  <select
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    data-testid="manual-order-district-select"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:border-[#990000]"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">থানা/এলাকা *</label>
                  <input
                    type="text"
                    required
                    value={thanaArea}
                    onChange={(e) => setThanaArea(e.target.value)}
                    placeholder="যেমন: উত্তরা / টঙ্গী"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
                  />
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  ডেলিভারি এরিয়া: {cityZone === 'INSIDE_DHAKA' ? 'ঢাকার ভিতরে' : 'ঢাকার বাইরে'}
                </span>
                <span className="font-mono font-extrabold text-slate-900">
                  ৳{deliveryChargePerOrder}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  rows={2}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="বাসা/রোড নম্বর, বাজার, এলাকা"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="বিশেষ কোনো নির্দেশনা থাকলে লিখুন"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">পণ্যের দাম</span>
                  <span className="font-mono font-bold">৳{subtotalBdt.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">ডেলিভারি চার্জ</span>
                  <span className="font-mono font-bold">৳{deliveryChargePerOrder}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>সর্বমোট (কাস্টমার দিবে)</span>
                  <span className="font-mono">৳{totalCustomerPayable.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-amber-800 font-semibold">
                  <span>অগ্রিম (ডেলিভারি চার্জ, wallet থেকে কাটবে)</span>
                  <span className="font-mono">৳{deliveryChargePerOrder}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-extrabold text-sm pt-1 border-t border-slate-200">
                  <span>আপনার লাভ</span>
                  <span className="font-mono">৳{totalProfitBdt.toLocaleString()}</span>
                </div>
              </div>

              {isWalletInsufficientForSelected && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs font-bold text-rose-800">
                  ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। প্রয়োজন ৳{deliveryChargePerOrder}, আপনার আছে ৳{walletBalanceBdt}।
                </div>
              )}
            </form>
          )}

          {/* STEP 5: SUCCESS */}
          {step === 'SUCCESS' && orderResult && (
            <div className="py-6 text-center space-y-4" data-testid="manual-order-success">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">
                  আপনার রিসেল অর্ডারটি সফলভাবে সম্পন্ন হয়েছে!
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  অর্ডার নম্বর:{' '}
                  <strong className="font-mono text-slate-900">
                    {orderResult.order?.orderNumber}
                  </strong>
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">অগ্রিম ডেলিভারি চার্জ (কাটা হয়েছে)</span>
                  <span className="font-mono font-bold text-rose-700">
                    -৳{Number(orderResult.totalAdvanceDeliveryBdt || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">বর্তমান ওয়ালেট ব্যালেন্স</span>
                  <span className="font-mono font-bold text-slate-900">
                    ৳{Number(orderResult.walletBalanceAfterBdt || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">অর্ডারের ধরন</span>
                  <span className="font-bold text-emerald-700">রিসেল অর্ডার</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 shrink-0">
          {step === 'CART' && items.length > 0 && (
            <button
              type="button"
              disabled={hasStockoutBlocker}
              onClick={() => {
                setErrorMsg(null);
                setStep('WARNING');
              }}
              data-testid="manual-cart-proceed-btn"
              className="w-full py-3 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              চেকআউটে এগিয়ে যান
            </button>
          )}
          {step === 'WARNING' && (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('CART')}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
              >
                না
              </button>
              <button
                type="button"
                disabled={isWalletInsufficientForMin}
                onClick={() => {
                  setErrorMsg(null);
                  setStep('REPORT');
                }}
                data-testid="delivery-warning-accept-btn"
                className="flex-[1.5] py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, রাজি আছি
              </button>
            </div>
          )}
          {step === 'REPORT' && (
            <button
              type="button"
              disabled={!reportData || (reportData.isHighRisk && !highRiskAck)}
              onClick={() => {
                setErrorMsg(null);
                idempKeyRef.current = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
                setStep('CHECKOUT');
              }}
              data-testid="report-proceed-btn"
              className="w-full py-3 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              চেকআউট ফর্মে যান
            </button>
          )}
          {step === 'CHECKOUT' && (
            <button
              type="submit"
              form="manual-order-checkout-form"
              disabled={submitting || isWalletInsufficientForSelected}
              data-testid="manual-order-confirm-btn"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'অর্ডার হচ্ছে...' : 'অর্ডার নিশ্চিত করুন'}
            </button>
          )}
          {step === 'SUCCESS' && (
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              সম্পন্ন
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
