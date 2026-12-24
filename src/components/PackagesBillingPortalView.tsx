import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Crown,
  Globe,
  RefreshCw,
  Receipt,
  Loader2,
  X,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';

interface PackagesBillingPortalViewProps {
  apiPrefix: '/api/seller' | '/api/reseller';
  token: string;
  onOpenCustomDomain?: () => void;
}

interface PlanItem {
  id: string;
  nameEn: string;
  nameBn: string;
  monthlyPriceBdt: number;
  durationDays: number;
  maxOwnProducts: number;
  maxImportedProducts: number;
  commissionRatePercent: number;
  allowCustomDomain: boolean;
  gracePeriodDays: number;
  features: string[];
  sortOrder: number;
  targetRole: string;
  isActive: boolean;
}

interface PurchaseItem {
  id: number;
  invoiceNumber: string;
  planId: string;
  planNameEn: string;
  planNameBn: string;
  amountBdt: number;
  durationDays: number;
  purchaseType: string;
  paymentMethod: string;
  paymentProvider?: string | null;
  status: string;
  paidAt?: string | null;
  newExpiresAt?: string | null;
  createdAt: string;
  receipt?: any;
}

const formatDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const pct = (used: number, max: number) => {
  if (!max || max <= 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / max) * 100));
};

export const PackagesBillingPortalView: React.FC<PackagesBillingPortalViewProps> = ({
  apiPrefix,
  token,
  onOpenCustomDomain,
}) => {
  const [loading, setLoading] = useState(true);
  const [currentPlan, setCurrentPlan] = useState<PlanItem | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [usage, setUsage] = useState({ ownProductsCount: 0, importedCount: 0 });
  const [planExpiresAt, setPlanExpiresAt] = useState<string | null>(null);
  const [planGraceEndsAt, setPlanGraceEndsAt] = useState<string | null>(null);
  const [inGracePeriod, setInGracePeriod] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [payverifyConfigured, setPayverifyConfigured] = useState(false);

  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PurchaseItem | null>(null);
  const [pollingInvoice, setPollingInvoice] = useState<string | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/packages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'প্যাকেজ তথ্য লোড করা যায়নি।');
      setCurrentPlan(data.currentPlan || null);
      setPlans(Array.isArray(data.plans) ? data.plans : []);
      setPurchases(Array.isArray(data.purchases) ? data.purchases : []);
      if (data.usage) setUsage(data.usage);
      setPlanExpiresAt(data.planExpiresAt || null);
      setPlanGraceEndsAt(data.planGraceEndsAt || null);
      setInGracePeriod(Boolean(data.inGracePeriod));
      setDaysRemaining(Number(data.daysRemaining || 0));
      setPayverifyConfigured(Boolean(data.payverifyConfigured));
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle return query parameters (?payment=cancelled|pending&invoice=...) honestly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get('payment');
    const invoice = params.get('invoice');
    if (!paymentState || !invoice) return;

    if (paymentState === 'cancelled') {
      fetch(`${apiPrefix}/packages/cancel`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ invoiceNumber: invoice }),
      }).finally(() => {
        setFeedback({
          type: 'warning',
          text: `পেমেন্ট বাতিল হয়েছে (ইনভয়েস #${invoice})। আপনার বর্তমান প্যাকেজে কোনো পরিবর্তন হয়নি। পুনরায় চেষ্টা করলে নতুন পেমেন্ট সেশন তৈরি হবে।`,
        });
        loadData();
      });
      return;
    }

    if (paymentState === 'pending' || paymentState === 'success') {
      setPollingInvoice(invoice);
      setFeedback({
        type: 'warning',
        text: `পেমেন্ট যাচাই চলছে (ইনভয়েস #${invoice})। শুধুমাত্র PayVerify-এর ভেরিফায়েড ওয়েবহুক নিশ্চিত হলেই প্যাকেজ সক্রিয় হবে।`,
      });
    }
  }, [apiPrefix, authHeaders, loadData]);

  // Poll invoice status read-only while pending
  useEffect(() => {
    if (!pollingInvoice) return;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch(
          `${apiPrefix}/packages/status?invoice=${encodeURIComponent(pollingInvoice)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        if (data?.status === 'PAID') {
          setPollingInvoice(null);
          setFeedback({
            type: 'success',
            text: `পেমেন্ট সফলভাবে যাচাই হয়েছে! আপনার ${data.planNameBn || ''} প্যাকেজ সক্রিয় হয়েছে (ইনভয়েস #${pollingInvoice})।`,
          });
          loadData();
        } else if (data?.status === 'CANCELLED' || data?.status === 'FAILED' || attempts >= 12) {
          setPollingInvoice(null);
        }
      } catch {
        if (attempts >= 12) setPollingInvoice(null);
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [pollingInvoice, apiPrefix, token, loadData]);

  const handleStartCheckout = async (plan: PlanItem) => {
    setBusyPlanId(plan.id);
    setFeedback(null);
    try {
      const returnBaseUrl = `${window.location.origin}${window.location.pathname}`;
      const res = await fetch(`${apiPrefix}/packages/checkout`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ planId: plan.id, returnBaseUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'পেমেন্ট সেশন তৈরি করা যায়নি।');
      }
      if (data?.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
      } else {
        throw new Error('PayVerify থেকে চেকআউট লিংক পাওয়া যায়নি।');
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'পেমেন্ট শুরু করা যায়নি।' });
    } finally {
      setBusyPlanId(null);
    }
  };

  const getCtaLabel = (plan: PlanItem) => {
    if (plan.monthlyPriceBdt <= 0) return currentPlan?.id === plan.id ? 'বর্তমান প্যাকেজ' : 'Free প্যাকেজ';
    if (!currentPlan || currentPlan.id === 'plan_free') return 'কিনুন';
    if (currentPlan.id === plan.id) return 'রিনিউ করুন';
    return 'আপগ্রেড করুন';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#990000]" />
            প্যাকেজ ও বিলিং
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            PayVerify ভেরিফায়েড পেমেন্টের মাধ্যমে প্যাকেজ কিনুন, আপগ্রেড বা রিনিউ করুন। শুধুমাত্র যাচাইকৃত ওয়েবহুক থেকেই প্ল্যান সক্রিয় হয়।
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {/* Grace Period Warning Banner */}
      {inGracePeriod && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <div className="font-bold">প্যাকেজের মেয়াদ শেষ — গ্রেস পিরিয়ড চলছে!</div>
            <p className="text-xs sm:text-sm">
              আপনার স্টোর এখনো চালু আছে ({formatDate(planGraceEndsAt)} পর্যন্ত)। এই সময়ের মধ্যে রিনিউ না করলে অ্যাকাউন্ট Free প্যাকেজে ডাউনগ্রেড হবে এবং অতিরিক্ত প্রোডাক্ট লুকানো হবে (মুছে যাবে না)।
            </p>
          </div>
        </div>
      )}

      {/* PayVerify Not Configured Honest Notice */}
      {!loading && !payverifyConfigured && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-3 text-slate-700 text-xs sm:text-sm">
          <ShieldCheck className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
          <div>
            অনলাইন PayVerify পেমেন্ট গেটওয়ে এখনো কনফিগার করা হয়নি। জরুরি প্যাকেজ সক্রিয় করতে অ্যাডমিনের সাথে যোগাযোগ করুন।
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Current Plan & Usage Card */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#990000]" />
          প্যাকেজ তথ্য লোড হচ্ছে...
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2">
              <div className="text-xs font-semibold text-slate-500">বর্তমান প্যাকেজ</div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-2xl font-bold text-slate-900">{currentPlan?.nameBn || 'Free'}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  কমিশন {currentPlan?.commissionRatePercent ?? 8}%
                </span>
              </div>
              <div className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {currentPlan?.id === 'plan_free' || !planExpiresAt
                  ? 'মেয়াদ: সীমাহীন (Free প্ল্যান)'
                  : `মেয়াদ শেষ: ${formatDate(planExpiresAt)}${daysRemaining > 0 ? ` (${daysRemaining} দিন বাকি)` : ''}`}
              </div>
              <div className="pt-2 flex flex-wrap gap-2">
                {currentPlan?.allowCustomDomain ? (
                  <button
                    type="button"
                    onClick={onOpenCustomDomain}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    কাস্টম ডোমেইন চালু আছে
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-xs">
                    <Globe className="w-3.5 h-3.5" />
                    কাস্টম ডোমেইন পেতে Pro বা VIP নিন
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>নিজস্ব প্রোডাক্ট</span>
                  <span>
                    {usage.ownProductsCount} / {currentPlan?.maxOwnProducts ?? 10}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      usage.ownProductsCount >= (currentPlan?.maxOwnProducts ?? 10)
                        ? 'bg-[#990000]'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${pct(usage.ownProductsCount, currentPlan?.maxOwnProducts ?? 10)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  সীমা পূর্ণ হলে নতুন পণ্য যোগ করা বন্ধ থাকবে; আগের কোনো পণ্য মুছে যাবে না।
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>ইমপোর্ট / রিসেল লিংক</span>
                  <span>
                    {usage.importedCount} / {currentPlan?.maxImportedProducts ?? 3}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      usage.importedCount >= (currentPlan?.maxImportedProducts ?? 3)
                        ? 'bg-[#990000]'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${pct(usage.importedCount, currentPlan?.maxImportedProducts ?? 3)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  মেয়াদ শেষ হওয়ার আগে রিনিউ করলে বর্তমান মেয়াদের সাথেই নতুন দিন যুক্ত হবে।
                </p>
              </div>
            </div>
          </div>

          {/* Package Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {plans.map((p) => {
              const isCurrent = currentPlan?.id === p.id;
              const isPopular = p.id === 'plan_pro';
              const isPaid = p.monthlyPriceBdt > 0;
              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4 ${
                    isCurrent
                      ? 'border-[#990000] ring-1 ring-[#990000]/20'
                      : isPopular
                      ? 'border-slate-900'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-slate-900 text-base">{p.nameBn}</h4>
                      {isCurrent ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#990000] text-white">
                          সক্রিয়
                        </span>
                      ) : isPopular ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white">
                          জনপ্রিয়
                        </span>
                      ) : null}
                    </div>
                    <div>
                      <span className="text-2xl font-extrabold text-slate-900">৳{p.monthlyPriceBdt.toLocaleString('en-US')}</span>
                      <span className="text-xs text-slate-500"> / {p.durationDays} দিন</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        নিজস্ব প্রোডাক্ট: <strong>{p.maxOwnProducts}টি</strong>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ইমপোর্ট/রিসেল: <strong>{p.maxImportedProducts}টি</strong>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        কমিশন: <strong>{p.commissionRatePercent}%</strong>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${p.allowCustomDomain ? 'text-emerald-600' : 'text-slate-300'}`} />
                        কাস্টম ডোমেইন: <strong>{p.allowCustomDomain ? 'হ্যাঁ' : 'না'}</strong>
                      </li>
                      {p.features.slice(0, 3).map((f, idx) => (
                        <li key={idx} className="flex items-center gap-1.5 text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={!isPaid || busyPlanId === p.id}
                    onClick={() => handleStartCheckout(p)}
                    className={`w-full h-10 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                      !isPaid
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : 'bg-[#990000] hover:bg-[#7d0000] text-white disabled:opacity-60'
                    }`}
                  >
                    {busyPlanId === p.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isPaid ? (
                      <CreditCard className="w-4 h-4" />
                    ) : null}
                    {getCtaLabel(p)}
                    {isPaid && <ExternalLink className="w-3.5 h-3.5 opacity-80" />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Purchase History & Receipts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#990000]" />
              পেমেন্ট ও ইনভয়েস ইতিহাস ({purchases.length})
            </h3>
            {purchases.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">এখনো কোনো প্যাকেজ ক্রয়ের রেকর্ড নেই।</div>
            ) : (
              <div className="space-y-2.5">
                {purchases.map((pr) => {
                  const badge =
                    pr.status === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : pr.status === 'PENDING'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : pr.status === 'CANCELLED'
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : 'bg-red-50 text-red-700 border-red-200';
                  return (
                    <div
                      key={pr.id}
                      className="rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 text-sm">{pr.planNameBn}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge}`}>
                            {pr.status}
                          </span>
                          <span className="font-mono text-xs text-slate-500">#{pr.invoiceNumber}</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          ৳{pr.amountBdt.toLocaleString('en-US')} • {pr.paymentProvider || pr.paymentMethod} • {pr.durationDays} দিন • তারিখ: {formatDate(pr.paidAt || pr.createdAt)}
                        </div>
                      </div>
                      {pr.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(pr)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-center"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          রসিদ দেখুন
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">পেমেন্ট রসিদ</h3>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">ইনভয়েস</span><span className="font-mono font-semibold">{selectedReceipt.invoiceNumber}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">প্যাকেজ</span><span className="font-semibold">{selectedReceipt.planNameBn}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">পরিমাণ</span><span className="font-bold text-slate-900">৳{selectedReceipt.amountBdt.toLocaleString('en-US')}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">পদ্ধতি</span><span>{selectedReceipt.paymentProvider || selectedReceipt.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">পরিশোধের তারিখ</span><span>{formatDate(selectedReceipt.paidAt)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">মেয়াদ শেষ</span><span>{formatDate(selectedReceipt.newExpiresAt)}</span></div>
              {selectedReceipt.receipt?.trxId && (
                <div className="flex justify-between"><span className="text-slate-500">TrxID</span><span className="font-mono text-xs">{selectedReceipt.receipt.trxId}</span></div>
              )}
              <div className="pt-2 border-t border-slate-100 text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                সার্ভার-ভেরিফায়েড রসিদ
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
