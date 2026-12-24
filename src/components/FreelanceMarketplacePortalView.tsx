import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Briefcase,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Store,
  X,
} from 'lucide-react';
import {
  FREELANCE_CATEGORIES,
  getFreelanceApprovalLabelBn,
  getFreelanceOrderStatusLabelBn,
} from '../utils/businessRules';

interface FreelanceMarketplacePortalViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string;
}

interface FreelanceServiceRow {
  id: number;
  ownerUid: string;
  shopName: string;
  category: string;
  titleBn: string;
  descriptionBn: string;
  priceBdt: number;
  deliveryDays: number;
  approvalStatus: string;
  approvalLabelBn?: string;
  rejectionReason?: string | null;
}

interface FreelanceOrderRow {
  id: number;
  orderNumber: string;
  serviceTitleBn: string;
  buyerName: string;
  priceBdt: number;
  paymentMethod: string;
  status: string;
  statusLabelBn?: string;
  adminNote?: string | null;
  createdAt?: string;
}

export const FreelanceMarketplacePortalView: React.FC<FreelanceMarketplacePortalViewProps> = ({
  apiPrefix,
  token,
}) => {
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<FreelanceServiceRow[]>([]);
  const [myServices, setMyServices] = useState<FreelanceServiceRow[]>([]);
  const [myOrders, setMyOrders] = useState<FreelanceOrderRow[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [tab, setTab] = useState<'BROWSE' | 'POST' | 'MY'>('BROWSE');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Post form
  const [postCategory, setPostCategory] = useState<string>(FREELANCE_CATEGORIES[0]);
  const [titleBn, setTitleBn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [priceBdt, setPriceBdt] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('3');
  const [posting, setPosting] = useState(false);

  // Order modal
  const [orderingService, setOrderingService] = useState<FreelanceServiceRow | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'COD_REQUEST' | 'WALLET'>('COD_REQUEST');
  const [briefNote, setBriefNote] = useState('');
  const [ordering, setOrdering] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/freelance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'ফ্রিল্যান্সিং সার্ভিস লোড করা যায়নি।');
      setServices(Array.isArray(json.services) ? json.services : []);
      setMyServices(Array.isArray(json.myServices) ? json.myServices : []);
      setMyOrders(Array.isArray(json.myOrders) ? json.myOrders : []);
      setWalletBalance(Number(json.withdrawableBalanceBdt || 0));
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'ফ্রিল্যান্সিং তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredServices = useMemo(
    () => services.filter((s) => categoryFilter === 'ALL' || s.category === categoryFilter),
    [services, categoryFilter]
  );

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setPosting(true);
    try {
      const res = await fetch(`${apiPrefix}/freelance/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          category: postCategory,
          titleBn: titleBn.trim(),
          descriptionBn: descriptionBn.trim(),
          priceBdt: Number(priceBdt),
          deliveryDays: Number(deliveryDays) || 3,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'সার্ভিস পোস্ট করা যায়নি।');
      setTitleBn('');
      setDescriptionBn('');
      setPriceBdt('');
      setDeliveryDays('3');
      setNotice({
        type: 'success',
        text: 'আপনার সার্ভিসটি অ্যাডমিন অনুমোদনের জন্য পাঠানো হয়েছে।',
      });
      setTab('MY');
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'সার্ভিস পোস্ট করা যায়নি।' });
    } finally {
      setPosting(false);
    }
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingService) return;
    setOrdering(true);
    setNotice(null);
    try {
      const res = await fetch(`${apiPrefix}/freelance/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: orderingService.id,
          paymentMethod,
          briefNote: briefNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'অর্ডার জমা দেওয়া যায়নি।');
      setOrderingService(null);
      setBriefNote('');
      setNotice({
        type: 'success',
        text: `অর্ডার #${json.order.orderNumber} সফলভাবে জমা হয়েছে।`,
      });
      setTab('MY');
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'অর্ডার জমা দেওয়া যায়নি।' });
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div data-testid="freelance-marketplace-view" className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            ফ্রিল্যান্সিং মার্কেটপ্লেস
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            ডিজাইন, মার্কেটিং, ওয়েবসাইট ও ভিডিও সার্ভিস দিন অথবা অর্ডার করুন।
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
          {(
            [
              { key: 'BROWSE', label: 'সার্ভিস তালিকা' },
              { key: 'POST', label: 'সার্ভিস দিন' },
              { key: 'MY', label: 'আমার সার্ভিস/অর্ডার' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                tab === item.key ? 'bg-white text-[#990000] shadow-xs' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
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
      ) : tab === 'BROWSE' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-[#990000] text-white border-[#990000]'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              সবগুলো
            </button>
            {FREELANCE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategoryFilter(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  categoryFilter === c
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {filteredServices.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2.5">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                এখনো কোনো অনুমোদিত সার্ভিস নেই
              </div>
              <p className="text-xs text-slate-500">
                আপনার কোনো ডিজাইন, মার্কেটিং বা ওয়েবসাইট দক্ষতা থাকলে এখনই সার্ভিস পোস্ট করুন।
              </p>
              <button
                type="button"
                onClick={() => setTab('POST')}
                className="px-4 h-9 rounded-xl bg-[#990000] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>সার্ভিস পোস্ট করুন</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.map((svc) => (
                <div
                  key={svc.id}
                  data-testid={`freelance-service-card-${svc.id}`}
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {svc.category}
                      </span>
                      <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {svc.deliveryDays} দিন
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">{svc.titleBn}</h3>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {svc.descriptionBn}
                    </p>
                    <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" />
                      <span>{svc.shopName}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="font-mono text-base font-extrabold text-slate-900">
                      ৳{svc.priceBdt}
                    </div>
                    <button
                      type="button"
                      data-testid={`freelance-order-btn-${svc.id}`}
                      onClick={() => setOrderingService(svc)}
                      className="px-3.5 h-9 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold cursor-pointer"
                    >
                      অর্ডার করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'POST' ? (
        <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">নতুন সার্ভিস পোস্ট করুন</h2>
          <p className="text-xs text-slate-500">
            সার্ভিসটি জমা দেওয়ার পর অ্যাডমিন অনুমোদন করলে মার্কেটপ্লেসে প্রদর্শিত হবে।
          </p>
          <form onSubmit={handlePost} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি *</label>
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {FREELANCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সার্ভিসের শিরোনাম *
              </label>
              <input
                type="text"
                required
                data-testid="freelance-title-input"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="যেমন: প্রফেশনাল লোগো ও ব্যানার ডিজাইন"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বিস্তারিত বিবরণ *
              </label>
              <textarea
                rows={4}
                required
                data-testid="freelance-desc-input"
                value={descriptionBn}
                onChange={(e) => setDescriptionBn(e.target.value)}
                placeholder="আপনি কী কী কাজ করে দেবেন তা স্পষ্টভাবে লিখুন..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">মূল্য (৳) *</label>
                <input
                  type="number"
                  required
                  min={50}
                  inputMode="numeric"
                  data-testid="freelance-price-input"
                  value={priceBdt}
                  onChange={(e) => setPriceBdt(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ডেলিভারি সময় (দিন) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={90}
                  inputMode="numeric"
                  value={deliveryDays}
                  onChange={(e) => setDeliveryDays(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={posting}
              data-testid="freelance-post-submit-btn"
              className="w-full h-11 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {posting ? 'জমা হচ্ছে...' : 'অনুমোদনের জন্য জমা দিন'}
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              আমার পোস্ট করা সার্ভিস ({myServices.length})
            </h2>
            {myServices.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                আপনি এখনো কোনো সার্ভিস পোস্ট করেননি।
              </div>
            ) : (
              <div className="space-y-2.5">
                {myServices.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{s.titleBn}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          s.approvalStatus === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : s.approvalStatus === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {s.approvalLabelBn || getFreelanceApprovalLabelBn(s.approvalStatus)}
                      </span>
                    </div>
                    <div className="text-slate-500">
                      {s.category} · <span className="font-mono">৳{s.priceBdt}</span> · {s.deliveryDays} দিন
                    </div>
                    {s.rejectionReason && (
                      <div className="text-[11px] text-rose-700">কারণ: {s.rejectionReason}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              সার্ভিস অর্ডার ট্র্যাকিং ({myOrders.length})
            </h2>
            {myOrders.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                এখনো কোনো ফ্রিল্যান্সিং অর্ডার নেই।
              </div>
            ) : (
              <div className="space-y-2.5">
                {myOrders.map((o) => (
                  <div key={o.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {o.statusLabelBn || getFreelanceOrderStatusLabelBn(o.status)}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800">{o.serviceTitleBn}</div>
                    <div className="text-slate-500">
                      <span className="font-mono font-bold text-slate-800">৳{o.priceBdt}</span> ·{' '}
                      {o.paymentMethod === 'WALLET' ? 'ওয়ালেট পেমেন্ট' : 'COD অনুরোধ'}
                    </div>
                    {o.adminNote && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                        নোট: {o.adminNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Modal */}
      {orderingService && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">সার্ভিস অর্ডার করুন</h3>
                <p className="text-xs text-slate-500 mt-0.5">{orderingService.titleBn}</p>
              </div>
              <button
                type="button"
                onClick={() => setOrderingService(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmOrder} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between text-sm">
                <span className="text-slate-600">মূল্য</span>
                <span className="font-mono font-extrabold text-slate-900">
                  ৳{orderingService.priceBdt}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  পেমেন্ট পদ্ধতি
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD_REQUEST')}
                    className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      paymentMethod === 'COD_REQUEST'
                        ? 'border-[#990000] bg-rose-50 text-[#990000]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    COD অনুরোধ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('WALLET')}
                    className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      paymentMethod === 'WALLET'
                        ? 'border-[#990000] bg-rose-50 text-[#990000]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    ওয়ালেট (৳{walletBalance})
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  কাজের বিবরণ / নির্দেশনা
                </label>
                <textarea
                  rows={3}
                  value={briefNote}
                  onChange={(e) => setBriefNote(e.target.value)}
                  placeholder="আপনার প্রয়োজন সংক্ষেপে লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={ordering}
                className="w-full h-11 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {ordering ? 'অর্ডার হচ্ছে...' : 'অর্ডার নিশ্চিত করুন'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
