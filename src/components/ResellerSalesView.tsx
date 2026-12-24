import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  ShoppingCart,
  Heart,
  Settings,
  CreditCard,
  RefreshCw,
  Search,
  CheckCircle2,
  Phone,
  MapPin,
  Clock,
  Send,
  AlertTriangle,
  Sliders,
  DollarSign,
  TrendingUp,
  MessageSquare,
  FileText,
  X,
} from 'lucide-react';
import { LanguageCode, formatBdt, formatNumber, formatResellerTelUrl, formatResellerWhatsAppUrl, extractOrderNotesAndModeratorComments } from '../utils/businessRules';
import { t } from '../locales/translations';

interface ResellerSalesViewProps {
  lang: LanguageCode;
  token: string;
  apiBasePrefix?: string;
}

export const ResellerSalesView: React.FC<ResellerSalesViewProps> = ({ lang, token, apiBasePrefix = '/api/reseller' }) => {
  const [loading, setLoading] = useState(true);
  const [salesSubTab, setSalesSubTab] = useState<'ORDERS' | 'CART_LOGS' | 'WISHLIST_LOGS' | 'ORDER_SETTINGS' | 'ADVANCE_SETTINGS'>('ORDERS');
  const [data, setData] = useState<{
    orders: any[];
    cartActivities: any[];
    wishlistActivities: any[];
    store: any;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [viewNoteModal, setViewNoteModal] = useState<{
    title: string;
    type: 'NOTE' | 'COMMENT';
    content: string;
    orderNumber: string;
    orderId: number;
  } | null>(null);

  // Form State for Order & Advance Payment Settings
  const [advanceRequired, setAdvanceRequired] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState<number>(100);
  const [advanceBkash, setAdvanceBkash] = useState('');
  const [advanceNagad, setAdvanceNagad] = useState('');
  const [minOrderVal, setMinOrderVal] = useState<number>(0);
  const [autoSms, setAutoSms] = useState(true);
  const [orderNotes, setOrderNotes] = useState('');
  const [deliveryInside, setDeliveryInside] = useState<number>(70);
  const [deliveryOutside, setDeliveryOutside] = useState<number>(130);
  const [freeDeliveryMin, setFreeDeliveryMin] = useState<number>(2500);
  const [resellerPhone, setResellerPhone] = useState('');
  const [resellerWa, setResellerWa] = useState('');

  const fetchSalesData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBasePrefix}/sales`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.store) {
          setAdvanceRequired(Boolean(json.store.advancePaymentRequired));
          setAdvanceAmount(Number(json.store.advanceAmountBdt || 100));
          setAdvanceBkash(json.store.advanceBkashNumber || '');
          setAdvanceNagad(json.store.advanceNagadNumber || '');
          setMinOrderVal(Number(json.store.minOrderValueBdt || 0));
          setAutoSms(Boolean(json.store.autoConfirmSms));
          setOrderNotes(json.store.orderSettingsNotes || '');
          setDeliveryInside(Number(json.store.deliveryInsideDhakaBdt || 70));
          setDeliveryOutside(Number(json.store.deliveryOutsideDhakaBdt || 130));
          setFreeDeliveryMin(Number(json.store.freeDeliveryMinBdt || 2500));
          setResellerPhone(json.store.contactPhone || '');
          setResellerWa(json.store.whatsappNumber || '');
        }
      }
    } catch {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSalesData();
  }, [token]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);
    try {
      const res = await fetch(`${apiBasePrefix}/sales/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          advancePaymentRequired: advanceRequired,
          advanceAmountBdt: advanceAmount,
          advanceBkashNumber: advanceBkash,
          advanceNagadNumber: advanceNagad,
          minOrderValueBdt: minOrderVal,
          autoConfirmSms: autoSms,
          orderSettingsNotes: orderNotes,
          deliveryInsideDhakaBdt: deliveryInside,
          deliveryOutsideDhakaBdt: deliveryOutside,
          freeDeliveryMinBdt: freeDeliveryMin,
          contactPhone: resellerPhone,
          whatsappNumber: resellerWa,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setNotice({
          type: 'success',
          text: lang === 'bn' ? 'অর্ডার ও অ্যাডভান্স পেমেন্ট সেটিংস সফলভাবে সেভ হয়েছে।' : 'Sales & advance payment settings saved successfully.',
        });
        fetchSalesData();
      } else {
        const err = await res.json();
        setNotice({ type: 'error', text: err.error || 'Failed to save settings.' });
      }
    } catch {
      setNotice({ type: 'error', text: 'Network error saving settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!data?.orders) return [];
    if (!searchQuery.trim()) return data.orders;
    const q = searchQuery.toLowerCase();
    return data.orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
    );
  }, [data?.orders, searchQuery]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 flex items-center justify-center gap-3">
        <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
        <span className="text-sm font-semibold text-slate-700">
          {lang === 'bn' ? 'সেলস ড্যাশবোর্ড লোড হচ্ছে...' : 'Loading Sales Dashboard...'}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="reseller-sales-view">
      {/* Top Banner & KPI Summary */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-indigo-300 font-bold">
              STORE SALES & CUSTOMER ACTIVITY DASHBOARD
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              {lang === 'bn' ? 'সেলস ড্যাশবোর্ড — অর্ডার ও কাস্টমার অ্যাক্টিভিটি' : 'Sales Dashboard — Orders & Analytics'}
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'আপনার স্টোরের সকল কাস্টমার অর্ডার, কার্ট অ্যাক্টিভিটি, উইশলিস্ট ইন্টারেকশন এবং অ্যাডভান্স পেমেন্ট সেটিংস এক জায়গায় নিয়ন্ত্রণ করুন।'
                : 'Monitor real-time storefront orders, cart additions, wishlist interactions, and advance payment configuration.'}
            </p>
          </div>

          <button
            onClick={fetchSalesData}
            className="px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold flex items-center gap-2 cursor-pointer self-start md:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {/* Sales KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-indigo-900/80">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] text-indigo-200 font-medium">{lang === 'bn' ? 'মোট স্টোর অর্ডার' : 'Total Orders'}</div>
            <div className="text-2xl font-mono font-extrabold text-white mt-1">
              {formatNumber(data?.orders?.length || 0, lang)}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] text-indigo-200 font-medium">{lang === 'bn' ? 'কার্ট সংযোজন' : 'Cart Additions'}</div>
            <div className="text-2xl font-mono font-extrabold text-indigo-300 mt-1">
              {formatNumber(data?.cartActivities?.length || 0, lang)}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] text-indigo-200 font-medium">{lang === 'bn' ? 'উইশলিস্ট ও ফেভারিট' : 'Wishlist Count'}</div>
            <div className="text-2xl font-mono font-extrabold text-pink-300 mt-1">
              {formatNumber(data?.wishlistActivities?.length || 0, lang)}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] text-indigo-200 font-medium">{lang === 'bn' ? 'অ্যাডভান্স পেমেন্ট' : 'Advance Payment'}</div>
            <div className="text-sm font-mono font-bold text-amber-300 mt-1">
              {advanceRequired
                ? `${lang === 'bn' ? 'সক্রিয় (৳' : 'Active (৳'}${advanceAmount})`
                : lang === 'bn'
                ? 'বন্ধ (অফ)'
                : 'Disabled'}
            </div>
          </div>
        </div>
      </div>

      {/* Subtab Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'ORDERS' as const, labelBn: `অর্ডারসমূহ (${data?.orders?.length || 0})`, labelEn: `Orders (${data?.orders?.length || 0})`, icon: ShoppingBag },
          { id: 'CART_LOGS' as const, labelBn: `কার্ট অ্যাক্টিভিটি (${data?.cartActivities?.length || 0})`, labelEn: `Cart Activity (${data?.cartActivities?.length || 0})`, icon: ShoppingCart },
          { id: 'WISHLIST_LOGS' as const, labelBn: `উইশলিস্ট ও ফেভারিট (${data?.wishlistActivities?.length || 0})`, labelEn: `Wishlist Activity (${data?.wishlistActivities?.length || 0})`, icon: Heart },
          { id: 'ORDER_SETTINGS' as const, labelBn: 'অর্ডার সেটিংস', labelEn: 'Order Settings', icon: Settings },
          { id: 'ADVANCE_SETTINGS' as const, labelBn: 'অ্যাডভান্স পেমেন্ট সেটিংস', labelEn: 'Advance Payment', icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          const active = salesSubTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSalesSubTab(item.id)}
              data-testid={`sales-subtab-${item.id.toLowerCase()}`}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                active ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="underline cursor-pointer">
            {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* 1. ORDERS SUBTAB */}
      {salesSubTab === 'ORDERS' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'স্টোরফ্রন্ট কাস্টমার অর্ডারসমূহ' : 'Storefront Customer Orders'}
            </h2>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'অর্ডার নম্বর বা ফোন দিয়ে খুঁজুন...' : 'Search order number or phone...'}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Mobile Responsive Cards View (< md) */}
          <div className="block md:hidden space-y-3" data-testid="sales-mobile-orders-list">
            {filteredOrders.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {lang === 'bn' ? 'কোনো অর্ডার পাওয়া যায়নি' : 'No orders found'}
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const notesAndComments = extractOrderNotesAndModeratorComments(ord);
                const latestCommentObj = notesAndComments.latestModeratorComment;
                const commentText = typeof latestCommentObj === 'object' ? latestCommentObj?.comment : latestCommentObj;

                return (
                  <div
                    key={`sales-mob-${ord.id}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-indigo-600 text-xs">{ord.orderNumber}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 font-mono font-bold text-[10px]">
                          {ord.orderStatus}
                        </span>
                        <span className="font-mono font-bold text-slate-900 text-xs tabular-nums">
                          {formatBdt(ord.totalAmountBdt, lang)}
                        </span>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900">{ord.customerName}</span>
                        <a
                          href={`tel:${ord.customerPhone}`}
                          className="text-[11px] font-mono font-bold text-indigo-600 hover:underline"
                        >
                          {ord.customerPhone}
                        </a>
                      </div>
                      <div className="text-[11px] text-slate-600 leading-snug">{ord.shippingAddress}</div>
                      {ord.cityZone && (
                        <div className="text-[10px] font-mono text-indigo-700 font-semibold">{ord.cityZone}</div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        {notesAndComments.customerOrderNote && notesAndComments.customerOrderNote.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              setViewNoteModal({
                                title: lang === 'bn' ? 'কাস্টমার অর্ডার নোট' : 'Customer Order Note',
                                type: 'NOTE',
                                content: notesAndComments.customerOrderNote,
                                orderNumber: ord.orderNumber,
                                orderId: ord.id,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition"
                          >
                            <span>{lang === 'bn' ? 'নোট ভিউ' : 'View Note'}</span>
                          </button>
                        )}
                        {commentText && commentText.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              setViewNoteModal({
                                title: lang === 'bn' ? 'অ্যাডমিন / মডারেটর কমেন্ট' : 'Admin / Moderator Comment',
                                type: 'COMMENT',
                                content: commentText,
                                orderNumber: ord.orderNumber,
                                orderId: ord.id,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition"
                          >
                            <span>{lang === 'bn' ? 'কমেন্ট ভিউ' : 'View Comment'}</span>
                          </button>
                        )}
                      </div>

                      <a
                        href={formatResellerWhatsAppUrl(
                          ord.customerPhone,
                          `Order #${ord.orderNumber}`,
                          '',
                          ord.totalAmountBdt
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                        title={lang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'Contact via WhatsApp'}
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.763.459 3.483 1.332 5.001L2 22l5.148-1.348a9.96 9.96 0 004.86 1.258h.004c5.505 0 9.988-4.478 9.989-9.985 0-2.668-1.039-5.176-2.928-7.063C17.185 3.037 14.679 2 12.012 2zm5.836 14.282c-.247.693-1.233 1.341-1.996 1.503-.524.111-1.208.201-3.507-.751-2.942-1.218-4.832-4.225-4.98-4.42-.146-.197-1.192-1.587-1.192-3.027 0-1.44.755-2.148 1.025-2.441.27-.293.593-.366.791-.366.198 0 .396.002.568.01.182.008.427-.069.668.509.248.594.841 2.052.915 2.201.074.148.123.322.025.518-.099.198-.148.322-.296.495-.148.173-.311.387-.444.52-.148.148-.302.309-.13.605.173.296.768 1.267 1.648 2.05 1.132 1.008 2.086 1.32 2.383 1.468.297.148.47.123.643-.074.173-.198.741-.865.939-1.162.198-.297.396-.247.668-.148.272.099 1.73.816 2.027.964.297.148.495.223.568.347.074.123.074.717-.173 1.41z"/>
                        </svg>
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500 bg-slate-50/80">
                  <th className="py-3 px-3">Order</th>
                  <th className="py-3 px-3">Customer & Phone</th>
                  <th className="py-3 px-3">Address & City Zone</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'অর্ডার নোট' : 'Order Note'}</th>
                  <th className="py-3 px-3 text-right">Subtotal / Total (৳)</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'কমেন্ট' : 'Comment'}</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((ord) => {
                  const notesAndComments = extractOrderNotesAndModeratorComments(ord);
                  const latestCommentObj = notesAndComments.latestModeratorComment;
                  const commentText = typeof latestCommentObj === 'object' ? latestCommentObj?.comment : latestCommentObj;

                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-3 font-mono font-bold text-indigo-600 whitespace-nowrap">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{ord.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">{ord.customerPhone}</div>
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="text-slate-800 truncate">{ord.shippingAddress}</div>
                        <div className="text-[10px] font-mono text-indigo-700 font-semibold">{ord.cityZone}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {notesAndComments.customerOrderNote && notesAndComments.customerOrderNote.trim() ? (
                          <button
                            type="button"
                            onClick={() => setViewNoteModal({
                              title: lang === 'bn' ? 'কাস্টমার অর্ডার নোট' : 'Customer Order Note',
                              type: 'NOTE',
                              content: notesAndComments.customerOrderNote,
                              orderNumber: ord.orderNumber,
                              orderId: ord.id,
                            })}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition"
                          >
                            <span>{lang === 'bn' ? 'ভিউ' : 'View'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs italic">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatBdt(ord.totalAmountBdt, lang)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 font-mono font-bold text-[11px]">
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {commentText && commentText.trim() ? (
                          <button
                            type="button"
                            onClick={() => setViewNoteModal({
                              title: lang === 'bn' ? 'অ্যাডমিন / মডারেটর কমেন্ট' : 'Admin / Moderator Comment',
                              type: 'COMMENT',
                              content: commentText,
                              orderNumber: ord.orderNumber,
                              orderId: ord.id,
                            })}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition"
                          >
                            <span>{lang === 'bn' ? 'ভিউ' : 'View'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs italic">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <a
                          href={formatResellerWhatsAppUrl(
                            ord.customerPhone,
                            `Order #${ord.orderNumber}`,
                            '',
                            ord.totalAmountBdt
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg inline-flex items-center justify-center cursor-pointer transition shadow-2xs"
                          title={lang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ' : 'Contact via WhatsApp'}
                          aria-label="Contact via WhatsApp"
                        >
                          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                            <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984 0 1.763.459 3.483 1.332 5.001L2 22l5.148-1.348a9.96 9.96 0 004.86 1.258h.004c5.505 0 9.988-4.478 9.989-9.985 0-2.668-1.039-5.176-2.928-7.063C17.185 3.037 14.679 2 12.012 2zm5.836 14.282c-.247.693-1.233 1.341-1.996 1.503-.524.111-1.208.201-3.507-.751-2.942-1.218-4.832-4.225-4.98-4.42-.146-.197-1.192-1.587-1.192-3.027 0-1.44.755-2.148 1.025-2.441.27-.293.593-.366.791-.366.198 0 .396.002.568.01.182.008.427-.069.668.509.248.594.841 2.052.915 2.201.074.148.123.322.025.518-.099.198-.148.322-.296.495-.148.173-.311.387-.444.52-.148.148-.302.309-.13.605.173.296.768 1.267 1.648 2.05 1.132 1.008 2.086 1.32 2.383 1.468.297.148.47.123.643-.074.173-.198.741-.865.939-1.162.198-.297.396-.247.668-.148.272.099 1.73.816 2.027.964.297.148.495.223.568.347.074.123.074.717-.173 1.41z"/>
                          </svg>
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* View Note / Comment Top Popover Modal */}
          {viewNoteModal && (
            <div
              data-testid="sales-view-note-modal"
              className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16 animate-in fade-in duration-200"
              onClick={() => setViewNoteModal(null)}
            >
              <div
                className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 text-slate-900"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    {viewNoteModal.type === 'NOTE' ? (
                      <FileText className="w-5 h-5 text-amber-600" />
                    ) : (
                      <MessageSquare className="w-5 h-5 text-indigo-600" />
                    )}
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 leading-tight">{viewNoteModal.title}</h3>
                      <span className="text-[11px] font-mono text-indigo-600 font-bold">Order #{viewNoteModal.orderNumber}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewNoteModal(null)}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 leading-relaxed font-normal whitespace-pre-wrap max-h-60 overflow-y-auto">
                  {viewNoteModal.content}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setViewNoteModal(null)}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-2xs"
                  >
                    {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. CART ACTIVITY SUBTAB */}
      {salesSubTab === 'CART_LOGS' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'কাস্টমার কার্ট সংযোজন অ্যাক্টিভিটি' : 'Real-time Customer Cart Additions'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {lang === 'bn'
                ? 'ভিজিটররা কোন প্রডাক্ট ও ভেরিয়েশন কার্টে অ্যাড করছে তার রিয়েল-টাইম তালিকা।'
                : 'Real-time log of products and variations added to cart by storefront visitors.'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500 bg-slate-50/80">
                  <th className="py-3 px-3">Product Title & Variation</th>
                  <th className="py-3 px-3 text-right">Quantity</th>
                  <th className="py-3 px-3 text-right">Unit Price (৳)</th>
                  <th className="py-3 px-3">Session / Customer</th>
                  <th className="py-3 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(data?.cartActivities || []).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900">{log.productTitle}</div>
                      <div className="text-[10px] font-mono text-indigo-700 font-semibold">
                        {lang === 'bn' ? 'ভেরিয়েশন: ' : 'Variant: '}{log.selectedVariant}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatNumber(log.quantity, lang)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatBdt(log.unitPriceBdt, lang)}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">
                      {log.customerName || log.sessionId}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. WISHLIST ACTIVITY SUBTAB */}
      {salesSubTab === 'WISHLIST_LOGS' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'উইশলিস্ট ও ফেভারিট অ্যাক্টিভিটি' : 'Wishlist & Favorite Interaction Logs'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {lang === 'bn'
                ? 'ভিজিটররা কোন কোন প্রডাক্ট পছন্দের তালিকায় (Wishlist) যুক্ত করেছে।'
                : 'Products saved to wishlist or favorited by visitors.'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500 bg-slate-50/80">
                  <th className="py-3 px-3">Product Title</th>
                  <th className="py-3 px-3 text-right">Unit Price (৳)</th>
                  <th className="py-3 px-3">Interaction Type</th>
                  <th className="py-3 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(data?.wishlistActivities || []).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900">{log.productTitle}</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatBdt(log.unitPriceBdt, lang)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-pink-100 text-pink-800 font-mono font-bold text-[10px]">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ORDER SETTINGS SUBTAB */}
      {salesSubTab === 'ORDER_SETTINGS' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            {lang === 'bn' ? 'স্টোর অর্ডার ও ডেলিভারি সেটিংস' : 'Storefront Order & Delivery Settings'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'ঢাকার ভেতরে ডেলিভারি চার্জ (৳) *' : 'Delivery Inside Dhaka (BDT) *'}
              </label>
              <input
                type="number"
                value={deliveryInside}
                onChange={(e) => setDeliveryInside(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'ঢাকার বাইরে ডেলিভারি চার্জ (৳) *' : 'Delivery Outside Dhaka (BDT) *'}
              </label>
              <input
                type="number"
                value={deliveryOutside}
                onChange={(e) => setDeliveryOutside(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'ফ্রি ডেলিভারি মিনিমাম অর্ডার (৳)' : 'Free Delivery Minimum (BDT)'}
              </label>
              <input
                type="number"
                value={freeDeliveryMin}
                onChange={(e) => setFreeDeliveryMin(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'সর্বনিম্ন অর্ডারের সীমা (৳)' : 'Minimum Order Amount (BDT)'}
              </label>
              <input
                type="number"
                value={minOrderVal}
                onChange={(e) => setMinOrderVal(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'কল করুন সরাসরি ফোন নম্বর' : 'Call Icon Direct Phone Number'}
              </label>
              <input
                type="text"
                value={resellerPhone}
                onChange={(e) => setResellerPhone(e.target.value)}
                placeholder="01712889900"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
            >
              {savingSettings ? 'সেভ হচ্ছে...' : 'সেটিংস সেভ করুন'}
            </button>
          </div>
        </form>
      )}

      {/* 5. ADVANCE PAYMENT SETTINGS SUBTAB */}
      {salesSubTab === 'ADVANCE_SETTINGS' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            {lang === 'bn' ? 'অ্যাডভান্স পেমেন্ট সেটিংস (ক্যাশ অন ডেলিভারি)' : 'Advance Payment Rules for Cash On Delivery'}
          </h2>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-amber-950">
                {lang === 'bn' ? 'অগ্রিম পেমেন্ট বাধ্যতামূলক করুন' : 'Require Advance Payment'}
              </div>
              <div className="text-[11px] text-amber-800 mt-0.5">
                {lang === 'bn'
                  ? 'ক্যাশ অন ডেলিভারি অর্ডারে ভুয়া অর্ডার আটকাতে অগ্রিম ডেলিভারি চার্জ পেমেন্ট অপশন চালু রাখুন।'
                  : 'Require customers to pay delivery charge advance before COD confirmation.'}
              </div>
            </div>

            <input
              type="checkbox"
              checked={advanceRequired}
              onChange={(e) => setAdvanceRequired(e.target.checked)}
              className="w-5 h-5 accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'অগ্রিম পেমেন্টের পরিমাণ (৳)' : 'Advance Payment Amount (BDT)'}
              </label>
              <input
                type="number"
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'বিকাশ নম্বর (পেমেন্টের জন্য)' : 'bKash Number for Advance'}
              </label>
              <input
                type="text"
                value={advanceBkash}
                onChange={(e) => setAdvanceBkash(e.target.value)}
                placeholder="01712889900"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'নগদ নম্বর (পেমেন্টের জন্য)' : 'Nagad Number for Advance'}
              </label>
              <input
                type="text"
                value={advanceNagad}
                onChange={(e) => setAdvanceNagad(e.target.value)}
                placeholder="01819223344"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'bn' ? 'হোয়াটসঅ্যাপ সরাসরি মেসেজ মোবাইল নম্বর' : 'Direct WhatsApp Number'}
            </label>
            <input
              type="text"
              value={resellerWa}
              onChange={(e) => setResellerWa(e.target.value)}
              placeholder="01712889900"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
            >
              {savingSettings ? 'সেভ হচ্ছে...' : 'অ্যাডভান্স পেমেন্ট সেটিংস সেভ করুন'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
