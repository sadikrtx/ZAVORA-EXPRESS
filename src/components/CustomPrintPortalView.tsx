import React, { useEffect, useState, useCallback } from 'react';
import {
  Printer,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  CUSTOM_PRINT_PRODUCT_TYPES,
  CustomPrintPricesConfig,
  CustomPrintProductTypeKey,
  getCustomPrintStatusLabelBn,
  getCustomPrintTypeLabelBn,
} from '../utils/businessRules';

interface CustomPrintPortalViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string;
}

interface CustomPrintOrderRow {
  id: number;
  orderNumber: string;
  productType: string;
  productTypeLabelBn?: string;
  designImageUrl: string;
  quantity: number;
  sizeOrColor: string;
  customerName: string;
  customerPhone: string;
  unitPriceBdt: number;
  sellingPriceBdt: number;
  profitBdt: number;
  advanceDeliveryBdt: number;
  totalAmountBdt: number;
  status: string;
  statusLabelBn?: string;
  adminNote?: string | null;
  createdAt?: string;
}

export const CustomPrintPortalView: React.FC<CustomPrintPortalViewProps> = ({
  apiPrefix,
  token,
}) => {
  const [loading, setLoading] = useState(true);
  const [pricesConfig, setPricesConfig] = useState<CustomPrintPricesConfig | null>(null);
  const [isConfigured, setIsConfigured] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [orders, setOrders] = useState<CustomPrintOrderRow[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form
  const [productType, setProductType] = useState<CustomPrintProductTypeKey>('TSHIRT');
  const [designImageUrl, setDesignImageUrl] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [sizeOrColor, setSizeOrColor] = useState('');
  const [sellingPriceBdt, setSellingPriceBdt] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/custom-print`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'তথ্য লোড করা যায়নি।');
      setPricesConfig(json.pricesConfig || null);
      setIsConfigured(Boolean(json.isConfigured));
      setWalletBalance(Number(json.withdrawableBalanceBdt || 0));
      setOrders(Array.isArray(json.orders) ? json.orders : []);
      if (json.pricesConfig?.prices) {
        const firstActive = CUSTOM_PRINT_PRODUCT_TYPES.find(
          (t) => Number(json.pricesConfig.prices[t.key] || 0) > 0
        );
        if (firstActive) {
          setProductType(firstActive.key);
        }
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'কাস্টম প্রিন্ট তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unitPrice = Number(pricesConfig?.prices?.[productType] || 0);
  const qtyNum = Math.max(1, Math.round(Number(quantity) || 1));
  const sellingNum = Number(sellingPriceBdt) > 0 ? Math.round(Number(sellingPriceBdt)) : unitPrice;
  const totalCost = unitPrice * qtyNum;
  const profitBdt = Math.max(0, (sellingNum - unitPrice) * qtyNum);
  const advanceDelivery = Number(pricesConfig?.advanceDeliveryBdt || 0);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice({ type: 'error', text: 'শুধুমাত্র ইমেজ ফাইল আপলোড করুন।' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setNotice({ type: 'error', text: 'ছবির আকার সর্বোচ্চ 2MB হতে পারবে।' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDesignImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${apiPrefix}/custom-print/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productType,
          designImageUrl,
          quantity: qtyNum,
          sizeOrColor: sizeOrColor.trim() || 'Standard',
          sellingPriceBdt: sellingNum,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'অর্ডার জমা দেওয়া যায়নি।');
      setNotice({ type: 'success', text: `কাস্টম প্রিন্ট অর্ডার #${json.order.orderNumber} সফলভাবে জমা হয়েছে।` });
      setDesignImageUrl('');
      setQuantity('1');
      setSizeOrColor('');
      setSellingPriceBdt('');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'অর্ডার জমা দেওয়া যায়নি।' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="custom-print-view" className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-900">কাস্টমাইজ প্রিন্ট</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          টি-শার্ট, মগ, ক্যাপ ও ব্যাগে নিজস্ব ডিজাইন প্রিন্ট করে সরাসরি কাস্টমারকে পাঠান।
        </p>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>লোড হচ্ছে...</span>
        </div>
      ) : !isConfigured ? (
        <div
          data-testid="custom-print-coming-soon"
          className="bg-white border border-dashed border-amber-300 rounded-2xl p-10 text-center space-y-2.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <Printer className="w-6 h-6 text-amber-600" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">শীঘ্রই আসছে</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            কাস্টমাইজ প্রিন্টের মূল্য তালিকা অ্যাডমিন এখনো নির্ধারণ করেননি। মূল্য যুক্ত করা হলে আপনি এখান থেকেই সরাসরি অর্ডার করতে পারবেন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Order Form */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">নতুন প্রিন্ট অর্ডার</h2>
              <span className="text-[11px] font-semibold text-slate-500 font-mono">
                ওয়ালেট: ৳{walletBalance}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  প্রোডাক্ট ধরন *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CUSTOM_PRINT_PRODUCT_TYPES.map((t) => {
                    const p = Number(pricesConfig?.prices?.[t.key] || 0);
                    const disabled = p <= 0;
                    const active = productType === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => setProductType(t.key)}
                        className={`p-2.5 rounded-xl border text-center transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'border-[#990000] bg-rose-50 text-[#990000]'
                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{t.labelBn}</div>
                        <div className="text-[11px] font-mono mt-0.5">
                          {p > 0 ? `৳${p}` : 'শীঘ্রই আসছে'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ডিজাইন ছবি আপলোড বা ইমেজ লিংক *
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="h-10 px-3 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>ছবি আপলোড</span>
                    <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                  </label>
                  <input
                    type="text"
                    value={designImageUrl.startsWith('data:') ? '' : designImageUrl}
                    onChange={(e) => setDesignImageUrl(e.target.value)}
                    placeholder={
                      designImageUrl.startsWith('data:')
                        ? 'ছবি আপলোড হয়েছে ✓'
                        : 'অথবা https://... ছবির লিংক'
                    }
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                {designImageUrl && (
                  <img
                    src={designImageUrl}
                    alt="Design Preview"
                    className="mt-2 h-24 w-24 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">পরিমাণ *</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    সাইজ / কালার *
                  </label>
                  <input
                    type="text"
                    required
                    value={sizeOrColor}
                    onChange={(e) => setSizeOrColor(e.target.value)}
                    placeholder="যেমন: L, Black"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  কাস্টমারের কাছে বিক্রয় মূল্য (প্রতি পিস ৳)
                </label>
                <input
                  type="number"
                  min={unitPrice}
                  inputMode="numeric"
                  value={sellingPriceBdt}
                  onChange={(e) => setSellingPriceBdt(e.target.value)}
                  placeholder={`সর্বনিম্ন ৳${unitPrice}`}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    কাস্টমারের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  rows={2}
                  required
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>

              {/* Price & Profit Summary */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">প্রিন্ট খরচ (৳{unitPrice} x {qtyNum})</span>
                  <span className="font-mono font-bold text-slate-900">৳{totalCost}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">আপনার লাভ</span>
                  <span className="font-mono font-bold text-emerald-700">৳{profitBdt}</span>
                </div>
                {advanceDelivery > 0 && (
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-700 font-semibold">
                      অগ্রিম ডেলিভারি চার্জ (ওয়ালেট থেকে কাটা হবে)
                    </span>
                    <span className="font-mono font-bold text-[#990000]">৳{advanceDelivery}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || unitPrice <= 0}
                data-testid="custom-print-submit-btn"
                className="w-full h-11 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'অর্ডার জমা হচ্ছে...' : 'কাস্টম প্রিন্ট অর্ডার করুন'}</span>
              </button>
            </form>
          </div>

          {/* Orders Queue */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              আমার কাস্টম প্রিন্ট অর্ডার ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center space-y-2">
                <Printer className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-sm font-semibold text-slate-700">
                  এখনো কোনো প্রিন্ট অর্ডার নেই
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex gap-3 items-start"
                  >
                    <img
                      src={ord.designImageUrl}
                      alt={ord.orderNumber}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          {ord.orderNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {ord.statusLabelBn || getCustomPrintStatusLabelBn(ord.status)}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {ord.productTypeLabelBn || getCustomPrintTypeLabelBn(ord.productType)} · {ord.quantity} পিস · {ord.sizeOrColor}
                      </div>
                      <div className="text-slate-500">
                        খরচ: <span className="font-mono font-semibold text-slate-800">৳{ord.totalAmountBdt}</span> · লাভ:{' '}
                        <span className="font-mono font-semibold text-emerald-700">৳{ord.profitBdt}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString('bn-BD') : ''}
                      </div>
                      {ord.adminNote && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 mt-1">
                          নোট: {ord.adminNote}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
