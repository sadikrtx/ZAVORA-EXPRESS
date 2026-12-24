import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  ArrowLeft,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Phone,
  MapPin,
  Plus,
  Minus,
  AlertTriangle,
  CreditCard,
  Building2,
  Lock,
  Trash2,
  Mail,
} from 'lucide-react';
import { LanguageCode, formatBdt, formatNumber, formatResellerWhatsAppUrl, formatResellerTelUrl, calculateOrderCheckoutSummary, validateCheckoutSubmission, canDeleteCheckoutItem } from '../utils/businessRules';
import { t } from '../locales/translations';
import { ProductVisual } from './ProductVisual';

interface FullCheckoutViewProps {
  storeSlug: string;
  lang: LanguageCode;
  initialProductId?: number;
  initialVariant?: string;
  initialQuantity?: number;
  onNavigateBack: () => void;
  onOrderConfirmed?: (receiptData: any) => void;
}

export const FullCheckoutView: React.FC<FullCheckoutViewProps> = ({
  storeSlug,
  lang,
  initialProductId,
  initialVariant,
  initialQuantity = 1,
  onNavigateBack,
  onOrderConfirmed,
}) => {
  const i18n = t(lang);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [store, setStore] = useState<any | null>(null);
  const [products, setProducts] = useState<any[]>([]);

  // Checkout Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [cityZone, setCityZone] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'>('INSIDE_DHAKA');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD'>('COD');
  const [advanceTrxId, setAdvanceTrxId] = useState('');

  // Cart / Items
  const [checkoutItems, setCheckoutItems] = useState<
    Array<{ product: any; quantity: number; variant: string }>
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<any | null>(null);

  const fetchDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/stores/${encodeURIComponent(storeSlug)}/checkout-details`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load checkout details.');
      } else {
        setStore(data.store);
        setProducts(data.products || []);

        // Load initial product if specified, or restore cart from localStorage
        if (initialProductId && data.products) {
          const match = data.products.find((p: any) => p.id === initialProductId);
          if (match) {
            let parsedVars: string[] = ['Standard'];
            try {
              parsedVars = JSON.parse(match.variantsJson || '["Standard"]');
            } catch {
              // fallback
            }
            const chosenVar = initialVariant || parsedVars[0] || 'Standard';
            setCheckoutItems([{ product: match, quantity: initialQuantity, variant: chosenVar }]);
          }
        } else {
          // Restore from localStorage storefront cart
          try {
            const savedCart = localStorage.getItem(`cart_${storeSlug}`);
            if (savedCart) {
              const parsed = JSON.parse(savedCart);
              if (Array.isArray(parsed) && parsed.length > 0) {
                const hydrated = parsed
                  .map((ci: any) => {
                    const p = data.products.find((item: any) => item.id === ci.productId);
                    return p ? { product: p, quantity: ci.quantity || 1, variant: ci.variant || 'Standard' } : null;
                  })
                  .filter(Boolean);
                setCheckoutItems(hydrated as any);
              }
            }
          } catch {
            // ignore
          }
        }
      }
    } catch {
      setError('Network error loading checkout page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [storeSlug]);

  const updateQuantity = (idx: number, delta: number) => {
    setCheckoutItems((prev) => {
      const copy = [...prev];
      const nextQty = copy[idx].quantity + delta;
      if (nextQty <= 0) {
        if (copy.length <= 1) {
          copy[idx] = { ...copy[idx], quantity: 1 };
          return copy;
        }
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], quantity: nextQty };
      }
      return copy;
    });
  };

  const removeCheckoutItem = (idx: number) => {
    setCheckoutItems((prev) => {
      if (!canDeleteCheckoutItem(prev.length)) return prev;
      return prev.filter((_, i) => i !== idx);
    });
  };

  const subtotalBdt = useMemo(() => {
    return checkoutItems.reduce(
      (sum, item) => sum + Number(item.product.sellingPriceBdt || 0) * item.quantity,
      0
    );
  }, [checkoutItems]);

  const summary = useMemo(() => {
    return calculateOrderCheckoutSummary({
      subtotalBdt,
      cityZone,
      store: store || {},
    });
  }, [subtotalBdt, cityZone, store]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    const validation = validateCheckoutSubmission({
      customerName,
      customerPhone,
      shippingAddress,
      cartItems: checkoutItems,
    });

    if (!validation.valid) {
      setCheckoutError(lang === 'bn' ? validation.errorBn! : validation.errorEn!);
      return;
    }

    if (!summary.valid) {
      setCheckoutError(summary.errorMessageBn || 'Minimum order value requirement not met.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/stores/${encodeURIComponent(storeSlug)}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: shippingAddress.trim(),
          cityZone,
          customerNotes: customerNotes.trim(),
          paymentMethod,
          advanceTrxId: advanceTrxId.trim(),
          items: checkoutItems.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
            variant: item.variant,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Failed to place order.');
      } else {
        setConfirmedReceipt(data);
        localStorage.removeItem(`cart_${storeSlug}`);
        if (onOrderConfirmed) {
          onOrderConfirmed(data);
        }
      }
    } catch {
      setCheckoutError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center gap-3 shadow-xs">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold text-slate-700">
            {lang === 'bn' ? 'ডেলিভারি ও চেকআউট পেজ লোড হচ্ছে...' : 'Loading Checkout Page...'}
          </span>
        </div>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            {lang === 'bn' ? 'চেকআউট পেজ পাওয়া যায়নি' : 'Checkout Unavailable'}
          </h2>
          <p className="text-xs text-slate-600">{error || 'Storefront offline or disabled.'}</p>
          <button
            onClick={onNavigateBack}
            className="w-full py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            ← {lang === 'bn' ? 'স্টোরে ফিরে যান' : 'Back to Store'}
          </button>
        </div>
      </div>
    );
  }

  // Order Confirmed Screen
  if (confirmedReceipt) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 flex justify-center">
        <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {lang === 'bn' ? 'আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে!' : 'Order Placed Successfully!'}
            </h1>
            <p className="text-xs text-slate-600">
              {lang === 'bn'
                ? `ধন্যবাদ, ${confirmedReceipt.customerName}! আমাদের প্রতিনিধি শিগগিরই আপনার সাথে যোগাযোগ করবেন।`
                : `Thank you, ${confirmedReceipt.customerName}! Our delivery representative will contact you shortly.`}
            </p>
            <div className="inline-block px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-xl font-mono text-sm font-bold text-indigo-700 mt-2">
              {lang === 'bn' ? 'ট্র্যাকিং নম্বর' : 'Tracking ID'}: {confirmedReceipt.orderNumber}
            </div>
          </div>

          {/* Receipt Breakdown */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex justify-between pb-2 border-b border-slate-200 font-semibold text-slate-700">
              <span>{lang === 'bn' ? 'কাস্টমার তথ্য' : 'Customer Info'}</span>
              <span>{confirmedReceipt.customerPhone}</span>
            </div>
            <div className="text-slate-600">
              <span className="font-semibold text-slate-800">{lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Address'}: </span>
              {confirmedReceipt.shippingAddress} ({confirmedReceipt.cityZone})
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 uppercase text-[11px] font-mono">
                {lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্টসমূহ' : 'Purchased Products'}
              </div>
              {(confirmedReceipt.items || []).map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-slate-800">
                  <span>
                    {item.title} x {item.quantity} {item.variant ? `(${item.variant})` : ''}
                  </span>
                  <span className="font-mono font-bold">{formatBdt(item.lineTotalBdt, lang)}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-slate-900">
              <span>{lang === 'bn' ? 'মোট দেয় মূল্য' : 'Total Payable'}</span>
              <span className="font-mono text-indigo-600 tabular-nums">
                {formatBdt(confirmedReceipt.totalAmountBdt, lang)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onNavigateBack}
              className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-2xl cursor-pointer"
            >
              {lang === 'bn' ? 'আরও কেনাকাটা করুন' : 'Continue Shopping'}
            </button>
            <a
              href={formatResellerWhatsAppUrl(
                store.whatsappNumber || store.contactPhone,
                `Order #${confirmedReceipt.orderNumber}`,
                '',
                confirmedReceipt.totalAmountBdt
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপে আপডেট পান' : 'WhatsApp Support'}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Store Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateBack}
              data-testid="back-to-store-btn"
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              {store.logoUrl ? (
                <img src={store.logoUrl} alt={store.name} className="w-8 h-8 rounded-lg object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                  {store.name.charAt(0)}
                </div>
              )}
              <div>
                <h1 className="text-sm font-bold text-slate-900 leading-tight">{store.name}</h1>
                <div className="text-[10px] font-mono text-emerald-600 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 inline" />
                  <span>{lang === 'bn' ? 'নিরাপদ এনক্রিপ্টেড চেকআউট' : 'Secure Encrypted Checkout'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Call & WhatsApp Header Direct Action */}
          <div className="flex items-center gap-2">
            {store.contactPhone && (
              <a
                href={formatResellerTelUrl(store.contactPhone)}
                data-testid="checkout-header-call-btn"
                className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'কল করুন' : 'Call'}</span>
              </a>
            )}
            {store.whatsappNumber && (
              <a
                href={formatResellerWhatsAppUrl(store.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="checkout-header-wa-btn"
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main Full-Page Checkout Container */}
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="mb-6">
          <h2 className="text-xl font-extrabold text-slate-900">
            {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি চেকআউট' : 'Cash On Delivery Checkout'}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {lang === 'bn'
              ? 'পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন। অনুগ্রহ করে সঠিক ডেলিভারি তথ্য প্রদান করুন।'
              : 'Pay cash upon product delivery. Please provide accurate delivery information.'}
          </p>
        </div>

        {checkoutError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center justify-between">
            <span>{checkoutError}</span>
            <button onClick={() => setCheckoutError(null)} className="underline cursor-pointer">
              {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
            </button>
          </div>
        )}

        {checkoutItems.length === 0 ? (
          <div
            data-testid="full-checkout-empty-cart"
            className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto shadow-xs"
          >
            <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'bn' ? 'আপনার কার্ট খালি আছে' : 'Your cart is empty'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'bn'
                  ? 'অর্ডার কনফার্ম করার আগে স্টোর থেকে অন্তত একটি পণ্য কার্টে যোগ করুন।'
                  : 'Please add at least one product from the store before proceeding to checkout.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateBack}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              {lang === 'bn' ? 'স্টোরে ফিরে যান' : 'Back to Store'}
            </button>
          </div>
        ) : (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column (7 Cols): Customer & Delivery Information */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Customer Information Form */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? '১. কাস্টমার ও ডেলিভারি তথ্য' : '1. Delivery & Customer Information'}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'আপনার নাম *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'bn' ? 'যেমন: সুমি আক্তার' : 'e.g. Sumi Akter'}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="017XXXXXXXX"
                    maxLength={11}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-xs text-slate-900 font-mono tracking-wider focus:bg-white focus:outline-none ${
                      customerPhone && (!/^01[3-9]/.test(customerPhone) || customerPhone.length < 11)
                        ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:border-rose-600'
                        : 'border-slate-300 bg-slate-50 focus:border-indigo-600'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'ডেলিভারি এলাকা নির্বাচন করুন *' : 'Delivery Location Zone *'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCityZone('INSIDE_DHAKA')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                      cityZone === 'INSIDE_DHAKA'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">
                        {lang === 'bn' ? 'ঢাকা সিটির ভেতরে' : 'Inside Dhaka City'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {lang === 'bn'
                          ? `চার্জ: ${formatBdt(store.deliveryInsideDhakaBdt || 70, lang)}`
                          : `Charge: ${formatBdt(store.deliveryInsideDhakaBdt || 70, lang)}`}
                      </div>
                    </div>
                    {cityZone === 'INSIDE_DHAKA' && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setCityZone('OUTSIDE_DHAKA')}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                      cityZone === 'OUTSIDE_DHAKA'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">
                        {lang === 'bn' ? 'ঢাকা সিটির বাইরে' : 'Outside Dhaka City'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {lang === 'bn'
                          ? `চার্জ: ${formatBdt(store.deliveryOutsideDhakaBdt || 130, lang)}`
                          : `Charge: ${formatBdt(store.deliveryOutsideDhakaBdt || 130, lang)}`}
                      </div>
                    </div>
                    {cityZone === 'OUTSIDE_DHAKA' && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'সম্পূর্ণ ডেলিভারি ঠিকানা (বাসা/রোড/থানা/জেলা) *' : 'Full Shipping Address *'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: বাসা ১০, রোড ৪, সেক্টর ৭, উত্তরা, ঢাকা'
                      : 'e.g. House 10, Road 4, Sector 7, Uttara, Dhaka'
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'বিশেষ বার্তা বা নোট (ঐচ্ছিক)' : 'Delivery Notes (Optional)'}
                </label>
                <input
                  type="text"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: বৈকাল ৪টার পর ডেলিভারি দিলে ভালো হয়'
                      : 'e.g. Please deliver after 4 PM'
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            {/* 2. Payment Method & Advance Delivery Fee Section */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? '২. পেমেন্ট পদ্ধতি ও অগ্রিম পেমেন্ট সেটিংস' : '2. Payment & Advance Settings'}
                </h3>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <Truck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950">
                  <div className="font-bold">
                    {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি (পণ্য দেখে মূল্য পরিশোধ)' : 'Cash On Delivery'}
                  </div>
                  <div className="text-emerald-800 mt-0.5 leading-relaxed">
                    {lang === 'bn'
                      ? 'পণ্য ডেলিভারি ম্যানের কাছ থেকে বুঝে পেয়ে টাকা পরিশোধ করুন।'
                      : 'Pay full cash when product is physically handed to you.'}
                  </div>
                </div>
              </div>

              {/* Advance Delivery Charge Requirement Notice (if enabled by Reseller) */}
              {store.advancePaymentRequired && summary.advanceRequiredBdt > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? `অর্ডার কনফার্মেশনের জন্য ৳${summary.advanceRequiredBdt} অগ্রিম পেমেন্ট প্রযোজ্য`
                        : `৳${summary.advanceRequiredBdt} Advance Delivery Charge Required`}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {lang === 'bn'
                      ? `ক্যাশ অন ডেলিভারিতে ভুয়া অর্ডার প্রতিরোধে নিচের নম্বরে ৳${summary.advanceRequiredBdt} সেন্ড মানি বা ক্যাশ ইন করে TrxID প্রদান করুন:`
                      : `Please send ৳${summary.advanceRequiredBdt} advance delivery charge to confirm COD:`}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    {store.advanceBkashNumber && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200">
                        <span className="font-bold text-pink-600">bKash Personal: </span>
                        <span>{store.advanceBkashNumber}</span>
                      </div>
                    )}
                    {store.advanceNagadNumber && (
                      <div className="p-2.5 rounded-xl bg-white border border-amber-200">
                        <span className="font-bold text-orange-600">Nagad Personal: </span>
                        <span>{store.advanceNagadNumber}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      {lang === 'bn' ? 'পেমেন্ট ট্রানজ্যাকশন আইডি (TrxID) *' : 'Advance Payment TrxID *'}
                    </label>
                    <input
                      type="text"
                      value={advanceTrxId}
                      onChange={(e) => setAdvanceTrxId(e.target.value)}
                      placeholder="e.g. BKS9048172A"
                      className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (5 Cols): Product Summary Card (প্রোডাক্ট সামারি) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5 sticky top-20">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'bn' ? 'প্রোডাক্ট সামারি' : 'Product Order Summary'}
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {checkoutItems.length} {lang === 'bn' ? 'টি আইটেম' : 'Items'}
                </span>
              </div>

              {/* Items List with Variation & Small Image Preview */}
              <div className="space-y-4 max-h-80 overflow-y-auto pr-1 divide-y divide-slate-100">
                {checkoutItems.map((ci, idx) => {
                  const canDelete = canDeleteCheckoutItem(checkoutItems.length);
                  return (
                    <div key={idx} className="pt-3 first:pt-0 flex gap-3 items-center">
                      {/* Small Image Preview */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                        <ProductVisual
                          src={ci.product.imageUrl}
                          alt={ci.product.title}
                          category={ci.product.category}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-900 truncate">{ci.product.title}</h4>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => removeCheckoutItem(idx)}
                              title={lang === 'bn' ? 'প্রোডাক্ট ডিলিট করুন' : 'Remove item'}
                              className="p-1 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-2">
                          <span>SKU: {ci.product.sku}</span>
                        </div>

                        {/* Variation Preview Badge */}
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-mono font-bold">
                            {lang === 'bn' ? 'ভেরিয়েশন: ' : 'Variant: '}{ci.variant}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center border border-slate-300 rounded-lg bg-slate-50">
                            <button
                              type="button"
                              disabled={!canDelete && ci.quantity <= 1}
                              onClick={() => updateQuantity(idx, -1)}
                              className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-mono font-bold text-slate-900">
                              {formatNumber(ci.quantity, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(idx, 1)}
                              className="p-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                            {formatBdt(ci.product.sellingPriceBdt * ci.quantity, lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Price Calculation Breakdown */}
              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'bn' ? 'প্রোডাক্ট মোট (Subtotal)' : 'Subtotal'}</span>
                  <span className="font-mono tabular-nums">{formatBdt(summary.subtotalBdt, lang)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>
                    {lang === 'bn'
                      ? cityZone === 'INSIDE_DHAKA'
                        ? 'ডেলিভারি চার্জ (ঢাকার ভেতরে)'
                        : 'ডেলিভারি চার্জ (ঢাকার বাইরে)'
                      : 'Delivery Charge'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {summary.deliveryChargeBdt === 0
                      ? lang === 'bn'
                        ? 'ফ্রি ডেলিভারি'
                        : 'FREE'
                      : formatBdt(summary.deliveryChargeBdt, lang)}
                  </span>
                </div>

                {summary.advanceRequiredBdt > 0 && (
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>{lang === 'bn' ? 'অগ্রিম পেমেন্ট' : 'Advance Payment Required'}</span>
                    <span className="font-mono tabular-nums">
                      -{formatBdt(summary.advanceRequiredBdt, lang)}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline text-sm font-extrabold text-slate-900">
                  <span>{lang === 'bn' ? 'সর্বমোট দেয় মূল্য' : 'Total Payable'}</span>
                  <span className="text-lg font-mono font-extrabold text-indigo-600 tabular-nums">
                    {formatBdt(summary.totalPayableBdt, lang)}
                  </span>
                </div>

                {summary.advanceRequiredBdt > 0 && (
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 flex justify-between text-xs font-bold text-slate-800">
                    <span>{lang === 'bn' ? 'ক্যাশ অন ডেলিভারিতে বাকি' : 'Cash on Delivery Remaining'}</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {formatBdt(summary.cashOnDeliveryRemainingBdt, lang)}
                    </span>
                  </div>
                )}
              </div>

              {/* Submit Order Button */}
              <button
                type="submit"
                disabled={submitting || checkoutItems.length === 0}
                data-testid="place-order-submit-btn"
                className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? lang === 'bn'
                      ? 'অর্ডার প্রসেস হচ্ছে...'
                      : 'Processing Order...'
                    : lang === 'bn'
                    ? 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)'
                    : 'Confirm Cash On Delivery Order'}
                </span>
              </button>

              <p className="text-[11px] text-center text-slate-500 leading-relaxed">
                {lang === 'bn' ? (
                  <>
                    অর্ডার নিশ্চিত করলে আপনি আমাদের{' '}
                    <a href="/policy/terms" className="text-[#990000] font-semibold hover:underline">
                      শর্তাবলি
                    </a>
                    ,{' '}
                    <a href="/policy/delivery" className="text-[#990000] font-semibold hover:underline">
                      ডেলিভারি নীতি
                    </a>{' '}
                    ও{' '}
                    <a href="/policy/return-refund" className="text-[#990000] font-semibold hover:underline">
                      রিটার্ন ও রিফান্ড নীতি
                    </a>{' '}
                    মেনে নিচ্ছেন।
                  </>
                ) : (
                  <>
                    By confirming, you agree to our{' '}
                    <a href="/policy/terms" className="text-[#990000] font-semibold hover:underline">
                      Terms
                    </a>
                    ,{' '}
                    <a href="/policy/delivery" className="text-[#990000] font-semibold hover:underline">
                      Delivery Policy
                    </a>{' '}
                    and{' '}
                    <a href="/policy/return-refund" className="text-[#990000] font-semibold hover:underline">
                      Return Policy
                    </a>
                    .
                  </>
                )}
              </p>

              {/* Direct Storekeeper Contact Footer */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-4 text-xs font-medium text-slate-600">
                {store.contactPhone && (
                  <a
                    href={formatResellerTelUrl(store.contactPhone)}
                    className="flex items-center gap-1 hover:text-indigo-600"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{store.contactPhone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </form>
        )}
      </div>

      <footer
        data-testid="full-checkout-footer"
        className="max-w-6xl mx-auto px-4 mt-10 pt-5 border-t border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        {(store.contactPhone || store.contactEmail || store.storeAddress) && (
          <div data-testid="footer-contact-block" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-bold text-slate-800">
              {lang === 'bn' ? 'যোগাযোগ:' : 'Contact:'}
            </span>
            {store.contactPhone && (
              <a
                href={formatResellerTelUrl(store.contactPhone)}
                className="inline-flex items-center gap-1 font-mono hover:text-indigo-700"
              >
                <Phone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{store.contactPhone}</span>
              </a>
            )}
            {store.contactEmail && (
              <a
                href={`mailto:${store.contactEmail}`}
                className="inline-flex items-center gap-1 font-mono hover:text-indigo-700"
              >
                <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{store.contactEmail}</span>
              </a>
            )}
            {store.storeAddress && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{store.storeAddress}</span>
              </span>
            )}
          </div>
        )}
        <div className="text-[11px] text-slate-500">
          © {new Date().getFullYear()} {store.name}. Powered by ZAVORA Express
        </div>
      </footer>
    </div>
  );
};
