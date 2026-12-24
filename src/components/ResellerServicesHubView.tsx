import React, { useState, useEffect, useMemo } from 'react';
import {
  Megaphone,
  Share2,
  Sparkles,
  TrendingUp,
  Search,
  CheckCircle2,
  Clock,
  MessageSquare,
  CreditCard,
  Bell,
  HelpCircle,
  ArrowRight,
  ExternalLink,
  Layers,
  ShieldCheck,
  RefreshCw,
  Send,
  FileText,
  Check,
  AlertCircle,
  ChevronRight,
  Star,
  Briefcase,
  Sliders,
  PlusCircle,
} from 'lucide-react';
import {
  LanguageCode,
  formatBdt,
  formatNumber,
  calculateServiceOrderPricing,
  ServiceTierKey,
  ServicePaymentMethod,
} from '../utils/businessRules';

interface ResellerServicesHubViewProps {
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  store?: any;
  user?: any;
}

type ServicesHubSubTab =
  | 'BROWSE'
  | 'CATEGORIES'
  | 'SERVICE_DETAIL'
  | 'MY_ORDERS'
  | 'ORDER_DETAIL'
  | 'BILLING'
  | 'SUPPORT_CHAT'
  | 'NOTIFICATIONS'
  | 'HELP_FAQ';

export const ResellerServicesHubView: React.FC<ResellerServicesHubViewProps> = ({
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  store,
  user,
}) => {
  const [subTab, setSubTab] = useState<ServicesHubSubTab>('BROWSE');
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>({
    totalOrders: 0,
    activeInProgressCount: 0,
    deliveredOrCompletedCount: 0,
    pendingPaymentVerificationCount: 0,
    totalServiceSpendBdt: 0,
    verifiedRevenueBdt: 0,
    totalManagedAdBudgetBdt: 0,
  });
  const [paymentConfig, setPaymentConfig] = useState<any>({
    bkashMerchant: '01700-889900 (Xig Services Merchant)',
    nagadMerchant: '01800-889900 (Xig Services Merchant)',
    rocketMerchant: '01900-889900 (Xig Services Merchant)',
    bankAccount: 'City Bank PLC • A/C 1402998877001 • Gulshan Corporate Branch',
  });

  // Filters
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');

  // Active Service Detail & Order Form State
  const [selectedService, setSelectedService] = useState<any | null>(null);
  const [selectedTier, setSelectedTier] = useState<ServiceTierKey>('STANDARD');
  const [adBudgetInput, setAdBudgetInput] = useState<string>('0');
  const [intakeValues, setIntakeValues] = useState<Record<string, string>>({});
  const [paymentMethod, setPaymentMethod] = useState<ServicePaymentMethod>('BKASH');
  const [transactionId, setTransactionId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [initialChatNote, setInitialChatNote] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Active Service Order Detail & Support Chat State
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [chatOrderId, setChatOrderId] = useState<number | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatAttachmentUrl, setChatAttachmentUrl] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadServicesHub = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBasePrefix}/services-hub`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
        setServices(data.services || []);
        const ordersList = data.myServiceOrders || [];
        setMyOrders(ordersList);
        setMessages(data.myMessages || []);
        setNotifications(data.serviceNotifications || []);
        if (data.metrics) setMetrics(data.metrics);
        if (data.paymentConfig) setPaymentConfig(data.paymentConfig);

        if (ordersList.length > 0 && !chatOrderId) {
          setChatOrderId(ordersList[0].id);
        }
        if (selectedOrder) {
          const refreshed = ordersList.find((o: any) => o.id === selectedOrder.id);
          if (refreshed) setSelectedOrder(refreshed);
        }
      }
    } catch (e) {
      console.error('Failed to load Services Hub:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadServicesHub();
    }
  }, [token]);

  const handleOpenServiceDetail = (srv: any) => {
    setSelectedService(srv);
    let pkgs: any[] = [];
    try {
      pkgs = JSON.parse(srv.packagesJson || '[]');
    } catch {
      pkgs = [];
    }
    const defaultPkg = pkgs.find((p) => p.tier === 'STANDARD') || pkgs[0];
    setSelectedTier((defaultPkg?.tier as ServiceTierKey) || 'STANDARD');
    setAdBudgetInput(srv.categorySlug === 'meta-advertising' ? '3000' : '0');

    // Pre-populate storefront link if applicable
    const defaultStoreUrl = store?.slug
      ? `${window.location.origin}/s/${store.slug}`
      : '';

    let fields: any[] = [];
    try {
      fields = JSON.parse(srv.intakeFieldsJson || '[]');
    } catch {
      fields = [];
    }
    const initialIntake: Record<string, string> = {};
    for (const f of fields) {
      if (
        f.key.toLowerCase().includes('store') ||
        f.key.toLowerCase().includes('product') ||
        f.key.toLowerCase().includes('targetlink')
      ) {
        initialIntake[f.key] = defaultStoreUrl;
      } else {
        initialIntake[f.key] = '';
      }
    }
    setIntakeValues(initialIntake);
    setSenderPhone(user?.phone || '01712889900');
    setTransactionId('');
    setInitialChatNote('');
    setSubTab('SERVICE_DETAIL');
  };

  const parsedPackages = useMemo(() => {
    if (!selectedService) return [];
    try {
      return JSON.parse(selectedService.packagesJson || '[]');
    } catch {
      return [];
    }
  }, [selectedService]);

  const activePackage = useMemo(() => {
    if (!selectedService) return null;
    return (
      parsedPackages.find((p: any) => p.tier === selectedTier) ||
      parsedPackages[0] || {
        tier: 'STANDARD',
        nameEn: 'Standard Package',
        nameBn: 'স্ট্যান্ডার্ড প্যাকেজ',
        priceBdt: selectedService.startingPriceBdt,
        deliveryDays: selectedService.deliveryDays,
        revisions: selectedService.revisionsAllowed,
        featuresEn: [],
        featuresBn: [],
      }
    );
  }, [selectedService, parsedPackages, selectedTier]);

  const parsedIntakeFields = useMemo(() => {
    if (!selectedService) return [];
    try {
      return JSON.parse(selectedService.intakeFieldsJson || '[]');
    } catch {
      return [];
    }
  }, [selectedService]);

  const parsedDeliverables = useMemo(() => {
    if (!selectedService) return [];
    try {
      return JSON.parse(selectedService.deliverablesJson || '[]');
    } catch {
      return [];
    }
  }, [selectedService]);

  const livePricing = useMemo(() => {
    return calculateServiceOrderPricing({
      packagePriceBdt: Number(activePackage?.priceBdt || selectedService?.startingPriceBdt || 0),
      adBudgetBdt: Number(adBudgetInput || 0),
    });
  }, [activePackage, selectedService, adBudgetInput]);

  const handlePlaceServiceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;
    setSubmittingOrder(true);
    try {
      const res = await fetch(`${apiBasePrefix}/services/orders`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          serviceId: selectedService.id,
          selectedTier,
          adBudgetBdt: Number(adBudgetInput || 0),
          intakeResponses: intakeValues,
          paymentMethod,
          transactionId,
          senderPhone,
          initialMessage: initialChatNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice(
          'error',
          lang === 'bn' ? data.errorBn || data.error : data.error || 'Failed to place order.'
        );
      } else {
        showNotice(
          'success',
          lang === 'bn'
            ? `সার্ভিস অর্ডার (${data.serviceOrder.orderNumber}) সফলভাবে জমা হয়েছে!`
            : `Service order (${data.serviceOrder.orderNumber}) placed successfully!`
        );
        await loadServicesHub();
        setSelectedOrder(data.serviceOrder);
        setChatOrderId(data.serviceOrder.id);
        setSubTab('ORDER_DETAIL');
      }
    } catch {
      showNotice('error', 'Network error while submitting service order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleSendSupportMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = subTab === 'ORDER_DETAIL' ? selectedOrder?.id : chatOrderId;
    if (!targetId || !chatInput.trim()) return;
    setSendingChat(true);
    try {
      const res = await fetch(`${apiBasePrefix}/services/orders/${targetId}/messages`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          message: chatInput.trim(),
          attachmentUrl: chatAttachmentUrl.trim() || null,
        }),
      });
      if (res.ok) {
        setChatInput('');
        setChatAttachmentUrl('');
        await loadServicesHub();
      } else {
        const err = await res.json();
        showNotice('error', err.error || 'Could not send message.');
      }
    } catch {
      showNotice('error', 'Failed to send message.');
    } finally {
      setSendingChat(false);
    }
  };

  const handleOrderStatusAction = async (
    orderId: number,
    action: 'REQUEST_REVISION' | 'MARK_COMPLETED'
  ) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`${apiBasePrefix}/services/orders/${orderId}/status`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          action,
          note: revisionNote.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRevisionNote('');
        showNotice(
          'success',
          lang === 'bn'
            ? action === 'REQUEST_REVISION'
              ? 'রিভিশন রিকোয়েস্ট স্পেশালিস্ট টিমের কাছে পাঠানো হয়েছে।'
              : 'সার্ভিস অর্ডার সফলভাবে সম্পন্ন (Completed) হিসেবে চিহ্নিত হয়েছে।'
            : action === 'REQUEST_REVISION'
            ? 'Revision request sent to specialist team.'
            : 'Service order marked as completed.'
        );
        await loadServicesHub();
        setSelectedOrder(data.serviceOrder);
      }
    } catch {
      showNotice('error', 'Failed to update service order.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredServices = useMemo(() => {
    return services.filter((srv) => {
      if (selectedCategorySlug !== 'ALL' && srv.categorySlug !== selectedCategorySlug) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          srv.titleEn?.toLowerCase().includes(q) ||
          srv.titleBn?.toLowerCase().includes(q) ||
          srv.code?.toLowerCase().includes(q) ||
          srv.shortSummaryEn?.toLowerCase().includes(q) ||
          srv.shortSummaryBn?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, selectedCategorySlug, searchQuery]);

  const filteredOrders = useMemo(() => {
    return myOrders.filter((ord) => {
      if (orderStatusFilter !== 'ALL' && ord.orderStatus !== orderStatusFilter) {
        return false;
      }
      return true;
    });
  }, [myOrders, orderStatusFilter]);

  const getCategoryIcon = (slug: string) => {
    if (slug.includes('meta')) return Megaphone;
    if (slug.includes('social')) return Share2;
    if (slug.includes('product')) return Sparkles;
    return TrendingUp;
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center gap-3">
        <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
        <span className="text-sm font-semibold text-slate-700">
          {lang === 'bn'
            ? 'সার্ভিস সেন্টার লোড হচ্ছে...'
            : 'Loading Xig Services Hub...'}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="reseller-services-hub">
      {/* Top Services Hub Banner & Sub-Navigation */}
      <div className="bg-[#0F172A] text-white rounded-2xl p-6 border border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-indigo-300">
              <span>XIG SERVICES HUB</span>
              <span>·</span>
              <span>
                {lang === 'bn'
                  ? 'রিসেলার মার্কেটিং ও মেটা অ্যাডস সলিউশন'
                  : 'RESELLER MARKETING & GROWTH AGENCY'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {lang === 'bn'
                ? 'সার্ভিস সেন্টার — ফেসবুক অ্যাডস, বুস্টিং ও স্টোর মার্কেটিং'
                : 'Services Hub — Meta Ads, Product Boosting & Brand Growth'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lang === 'bn'
                ? 'ডলার কার্ড বা অ্যাড অ্যাকাউন্টের ঝামেলা ছাড়াই বাংলাদেশি টাকায় (৳) ভেরিফাইড মেটা অ্যাডস, প্রোডাক্ট ভিডিও ক্রিয়েটিভ, পিক্সেল CAPI সেটআপ এবং পেজ ম্যানেজমেন্ট সার্ভিস অর্ডার করুন।'
                : 'Scale your reseller storefront with managed Facebook & Instagram Ads, Server-Side Pixel CAPI, viral Reels video creatives, and page management—billed transparently in Bangladeshi Taka (৳).'}
            </p>
          </div>

          {/* Quick KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'সক্রিয় সার্ভিস অর্ডার' : 'Active Campaigns'}
              </div>
              <div className="text-lg font-mono font-bold text-emerald-400 tabular-nums mt-0.5">
                {formatNumber(metrics.activeInProgressCount, lang)}
              </div>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'ডেলিভারিকৃত সার্ভিস' : 'Delivered Orders'}
              </div>
              <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
                {formatNumber(metrics.deliveredOrCompletedCount, lang)}
              </div>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'ম্যানেজড অ্যাড বাজেট' : 'Managed Ad Budget'}
              </div>
              <div className="text-lg font-mono font-bold text-indigo-300 tabular-nums mt-0.5">
                {formatBdt(metrics.totalManagedAdBudgetBdt, lang)}
              </div>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'মোট সার্ভিস ব্যয়' : 'Total Service Spend'}
              </div>
              <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
                {formatBdt(metrics.totalServiceSpendBdt, lang)}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            {
              id: 'BROWSE' as ServicesHubSubTab,
              labelBn: 'সার্ভিসসমূহ (Browse)',
              labelEn: 'Browse Services',
              icon: Sparkles,
            },
            {
              id: 'CATEGORIES' as ServicesHubSubTab,
              labelBn: 'ক্যাটাগরি',
              labelEn: 'Categories',
              icon: Layers,
            },
            {
              id: 'MY_ORDERS' as ServicesHubSubTab,
              labelBn: `আমার সার্ভিস অর্ডার (${myOrders.length})`,
              labelEn: `My Service Orders (${myOrders.length})`,
              icon: Briefcase,
            },
            {
              id: 'BILLING' as ServicesHubSubTab,
              labelBn: 'পেমেন্ট ও বিলিং',
              labelEn: 'Payments & Billing',
              icon: CreditCard,
            },
            {
              id: 'SUPPORT_CHAT' as ServicesHubSubTab,
              labelBn: 'সাপোর্ট চ্যাট',
              labelEn: 'Support Chat',
              icon: MessageSquare,
            },
            {
              id: 'NOTIFICATIONS' as ServicesHubSubTab,
              labelBn: `নোটিফিকেশন (${notifications.length})`,
              labelEn: `Notifications (${notifications.length})`,
              icon: Bell,
            },
            {
              id: 'HELP_FAQ' as ServicesHubSubTab,
              labelBn: 'সহায়িকা ও FAQ',
              labelEn: 'Help & FAQs',
              icon: HelpCircle,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              subTab === item.id ||
              (item.id === 'BROWSE' && subTab === 'SERVICE_DETAIL') ||
              (item.id === 'MY_ORDERS' && subTab === 'ORDER_DETAIL');
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                data-testid={`services-subtab-${item.id.toLowerCase()}`}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          data-testid="services-hub-feedback"
          className={`p-4 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs underline ml-4 cursor-pointer"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* ====================================================================
          1. BROWSE SERVICES CATALOG
      ==================================================================== */}
      {subTab === 'BROWSE' && (
        <div className="space-y-5">
          {/* Search & Category Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setSelectedCategorySlug('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedCategorySlug === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'bn' ? 'সব সার্ভিস' : 'All Services'} ({services.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedCategorySlug === cat.slug
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? cat.nameBn : cat.nameEn}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'সার্ভিস বা কোড খুঁজুন (যেমন: Meta Ads, Pixel)...'
                    : 'Search services (e.g. Meta Ads, Pixel, Video)...'
                }
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Service Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredServices.map((srv) => {
              const CatIcon = getCategoryIcon(srv.categorySlug);
              const catObj = categories.find((c) => c.slug === srv.categorySlug);
              let pkgs: any[] = [];
              try {
                pkgs = JSON.parse(srv.packagesJson || '[]');
              } catch {
                pkgs = [];
              }

              return (
                <div
                  key={srv.id}
                  data-testid={`service-card-${srv.code}`}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-indigo-300 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Top Metadata Line (Zero-Pill Discipline) */}
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 font-mono">
                        <CatIcon className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{srv.code}</span>
                        <span>·</span>
                        <span className="text-slate-600 font-sans font-medium">
                          {lang === 'bn' ? catObj?.nameBn : catObj?.nameEn}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 font-mono text-amber-600 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{srv.ratingScore || '4.9'}</span>
                        <span className="text-slate-400">({srv.totalOrdersCount || 12})</span>
                      </div>
                    </div>

                    {/* Title & Summary */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {lang === 'bn' ? srv.titleBn : srv.titleEn}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                        {lang === 'bn' ? srv.shortSummaryBn : srv.shortSummaryEn}
                      </p>
                    </div>

                    {/* Key Specs Line */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-3 text-xs text-slate-500">
                      <span>
                        {lang === 'bn'
                          ? `ডেলিভারি: ${formatNumber(srv.deliveryDays, lang)} দিন`
                          : `Delivery: ${srv.deliveryDays} Days`}
                      </span>
                      <span>·</span>
                      <span>
                        {lang === 'bn'
                          ? `রিভিশন: ${formatNumber(srv.revisionsAllowed, lang)} বার`
                          : `${srv.revisionsAllowed} Revisions`}
                      </span>
                      <span>·</span>
                      <span>
                        {lang === 'bn'
                          ? `${formatNumber(pkgs.length || 2, lang)}টি প্যাকেজ`
                          : `${pkgs.length || 2} Tiers`}
                      </span>
                    </div>
                  </div>

                  {/* Price & Action Footer */}
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {lang === 'bn' ? 'প্যাকেজ শুরু' : 'Starting from'}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-mono font-bold text-slate-900 tabular-nums">
                          {formatBdt(srv.startingPriceBdt, lang)}
                        </span>
                        {srv.compareAtPriceBdt && (
                          <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                            {formatBdt(srv.compareAtPriceBdt, lang)}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenServiceDetail(srv)}
                      data-testid={`open-service-${srv.code}`}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{lang === 'bn' ? 'প্যাকেজ ও অর্ডার' : 'Select & Order'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          2. SERVICE CATEGORIES OVERVIEW
      ==================================================================== */}
      {subTab === 'CATEGORIES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {categories.map((cat) => {
            const CatIcon = getCategoryIcon(cat.slug);
            const catServices = services.filter((s) => s.categorySlug === cat.slug);
            return (
              <div
                key={cat.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <CatIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      {formatNumber(catServices.length, lang)}{' '}
                      {lang === 'bn' ? 'টি সক্রিয় সার্ভিস' : 'Active Services'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {lang === 'bn' ? cat.nameBn : cat.nameEn}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'bn' ? cat.descriptionBn : cat.descriptionEn}
                  </p>
                  <div className="pt-2 space-y-1.5">
                    {catServices.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => handleOpenServiceDetail(s)}
                        className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="font-medium text-slate-800 truncate">
                          {lang === 'bn' ? s.titleBn : s.titleEn}
                        </span>
                        <span className="font-mono font-semibold text-indigo-600 tabular-nums shrink-0 ml-2">
                          {formatBdt(s.startingPriceBdt, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategorySlug(cat.slug);
                    setSubTab('BROWSE');
                  }}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {lang === 'bn'
                      ? `${cat.nameBn}-এর সব সার্ভিস দেখুন`
                      : `Explore ${cat.nameEn}`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          3. SERVICE DETAILS, PACKAGE TIER CONFIGURATOR & INTAKE CHECKOUT
      ==================================================================== */}
      {subTab === 'SERVICE_DETAIL' && selectedService && (
        <div className="space-y-6" data-testid="service-detail-view">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSubTab('BROWSE')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 cursor-pointer"
            >
              ← {lang === 'bn' ? 'সার্ভিস ক্যাটালগে ফিরে যান' : 'Back to Service Catalog'}
            </button>
            <span className="text-xs font-mono text-slate-500">
              {selectedService.code} · {selectedService.categorySlug}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Columns: Service Overview, Package Tiers & Deliverables */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-indigo-600">
                    {selectedService.code}
                  </span>
                  <span>·</span>
                  <span>
                    {lang === 'bn'
                      ? `গড় ডেলিভারি: ${formatNumber(selectedService.deliveryDays, lang)} দিন`
                      : `Turnaround: ${selectedService.deliveryDays} Days`}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>
                      {selectedService.ratingScore} ({selectedService.totalOrdersCount} Orders)
                    </span>
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  {lang === 'bn' ? selectedService.titleBn : selectedService.titleEn}
                </h2>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'bn' ? selectedService.descriptionBn : selectedService.descriptionEn}
                </p>

                {/* Deliverables List */}
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {lang === 'bn'
                      ? 'এই সার্ভিসে আপনি যা যা পাবেন (Deliverables)'
                      : 'What You Will Receive (Deliverables)'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {parsedDeliverables.map((item: string, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Package Tier Selector */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? '১. আপনার পছন্দের সার্ভিস প্যাকেজ নির্বাচন করুন'
                    : '1. Select Your Service Package Tier'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {parsedPackages.map((pkg: any) => {
                    const isSelected = selectedTier === pkg.tier;
                    const feats =
                      lang === 'bn' ? pkg.featuresBn || pkg.featuresEn : pkg.featuresEn;
                    return (
                      <div
                        key={pkg.tier}
                        onClick={() => setSelectedTier(pkg.tier)}
                        data-testid={`select-tier-${pkg.tier.toLowerCase()}`}
                        className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono font-bold text-indigo-600">
                              {pkg.tier}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {pkg.deliveryDays}d · {pkg.revisions} rev
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-900">
                            {lang === 'bn' ? pkg.nameBn : pkg.nameEn}
                          </div>
                          <div className="text-lg font-mono font-bold text-slate-900 tabular-nums">
                            {formatBdt(pkg.priceBdt, lang)}
                          </div>
                          <ul className="space-y-1.5 pt-2 border-t border-slate-200/70">
                            {(feats || []).map((f: string, i: number) => (
                              <li
                                key={i}
                                className="text-[11px] text-slate-600 flex items-start gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Service Intake Form & Payment Checkout */}
            <form
              onSubmit={handlePlaceServiceOrder}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
            >
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? '২. ক্যাম্পেইন ব্রিফ ও পেমেন্ট কনফার্মেশন'
                    : '2. Service Brief & Order Checkout'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'আপনার স্টোর ও পণ্যের তথ্য দিন যেন আমাদের টিম কাজ শুরু করতে পারে।'
                    : 'Provide your campaign links and payment details to start execution.'}
                </p>
              </div>

              {/* Dynamic Required Intake Fields */}
              <div className="space-y-3.5">
                {parsedIntakeFields.map((field: any) => (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? field.labelBn : field.labelEn}
                      {field.required && <span className="text-rose-500 ml-1">*</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        rows={3}
                        required={field.required}
                        value={intakeValues[field.key] || ''}
                        onChange={(e) =>
                          setIntakeValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={lang === 'bn' ? field.placeholderBn : field.placeholderEn}
                        data-testid={`intake-field-${field.key}`}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        required={field.required}
                        value={intakeValues[field.key] || ''}
                        onChange={(e) =>
                          setIntakeValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={lang === 'bn' ? field.placeholderBn : field.placeholderEn}
                        data-testid={`intake-field-${field.key}`}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                      />
                    )}
                  </div>
                ))}

                {/* Optional Managed Ad Spend Budget (For Meta Ads / Boosting) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'ম্যানেজড বিজ্ঞাপন বাজেট (৳ BDT) — ঐচ্ছিক'
                      : 'Managed Campaign Ad Budget (৳ BDT) — Optional'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={adBudgetInput}
                    onChange={(e) => setAdBudgetInput(e.target.value)}
                    data-testid="service-ad-budget-input"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    {lang === 'bn'
                      ? 'এজেন্সি অ্যাড অ্যাকাউন্ট দিয়ে বুস্ট করতে চাইলে আপনার বিজ্ঞাপন বাজেট (৳) যুক্ত করুন।'
                      : 'Add BDT ad spend if you want Xig Agency Ad Account to run the media budget directly.'}
                  </p>
                </div>
              </div>

              {/* Payment Method & Verification Proof */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  {lang === 'bn' ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Select Payment Method'}
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(
                    ['BKASH', 'NAGAD', 'ROCKET', 'WALLET', 'BANK_TRANSFER'] as ServicePaymentMethod[]
                  ).map((pm) => (
                    <button
                      type="button"
                      key={pm}
                      onClick={() => setPaymentMethod(pm)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                        paymentMethod === pm
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {pm === 'BANK_TRANSFER' ? 'BANK' : pm}
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'WALLET' && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-900">
                        {lang === 'bn' ? 'মার্চেন্ট অ্যাকাউন্ট:' : 'Merchant Account:'}
                      </span>{' '}
                      {paymentMethod === 'BKASH'
                        ? paymentConfig.bkashMerchant
                        : paymentMethod === 'NAGAD'
                        ? paymentConfig.nagadMerchant
                        : paymentMethod === 'ROCKET'
                        ? paymentConfig.rocketMerchant
                        : paymentConfig.bankAccount}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'প্রেরকের নম্বর (Sender Phone) *' : 'Sender Phone *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          data-testid="service-sender-phone"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'ট্রানজেকশন আইডি (TrxID) *' : 'Transaction ID (TrxID) *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="e.g. BKS992817X"
                          data-testid="service-trx-id"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Price Breakdown Summary Box */}
              <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    {lang === 'bn' ? 'সার্ভিস প্যাকেজ ফি' : 'Service Package Fee'} (
                    {activePackage?.tier})
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatBdt(livePricing.serviceFeeBdt, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    {lang === 'bn' ? 'ম্যানেজড বিজ্ঞাপন বাজেট' : 'Managed Ad Spend Budget'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatBdt(livePricing.adBudgetBdt, lang)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-sm font-bold text-white">
                  <span>{lang === 'bn' ? 'সর্বমোট পরিশোধযোগ্য (৳)' : 'Total Payable (৳)'}</span>
                  <span
                    className="font-mono text-emerald-400 tabular-nums"
                    data-testid="service-total-payable"
                  >
                    {formatBdt(livePricing.totalPayableBdt, lang)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingOrder}
                data-testid="submit-service-order-btn"
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                {submittingOrder
                  ? lang === 'bn'
                    ? 'অর্ডার জমা হচ্ছে...'
                    : 'Submitting Service Order...'
                  : lang === 'bn'
                  ? `সার্ভিস অর্ডার কনফার্ম করুন (${formatBdt(livePricing.totalPayableBdt, lang)})`
                  : `Confirm Service Order (${formatBdt(livePricing.totalPayableBdt, lang)})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. MY SERVICE ORDERS LIST (STRICTLY SEPARATED FROM PRODUCT ORDERS)
      ==================================================================== */}
      {subTab === 'MY_ORDERS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'আমার মার্কেটিং ও সার্ভিস অর্ডারসমূহ'
                  : 'My Marketing & Service Orders'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'সার্ভিস অর্ডারগুলো আপনার পণ্যের সাধারণ অর্ডারের সাথে মিশ্রিত নয়।'
                  : 'Dedicated ledger for your marketing campaigns and service deliverables.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {['ALL', 'QUEUED', 'IN_PROGRESS', 'DELIVERED', 'COMPLETED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    orderStatusFilter === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                  <th className="py-3 px-3">{lang === 'bn' ? 'অর্ডার আইডি' : 'Order ID'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'সার্ভিস ও প্যাকেজ' : 'Service & Tier'}</th>
                  <th className="py-3 px-3 text-right">
                    {lang === 'bn' ? 'সার্ভিস ফি (৳)' : 'Service Fee'}
                  </th>
                  <th className="py-3 px-3 text-right">
                    {lang === 'bn' ? 'অ্যাড বাজেট (৳)' : 'Ad Budget'}
                  </th>
                  <th className="py-3 px-3 text-right">
                    {lang === 'bn' ? 'মোট (৳)' : 'Total Payable'}
                  </th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'পেমেন্ট' : 'Payment'}</th>
                  <th className="py-3 px-3">{lang === 'bn' ? 'স্ট্যাটাস' : 'Order Status'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-3 font-mono font-bold text-indigo-600 whitespace-nowrap">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-900">
                        {lang === 'bn' ? ord.serviceTitleBn : ord.serviceTitleEn}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {ord.selectedTier} · {ord.assignedSpecialist}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatBdt(ord.serviceFeeBdt, lang)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatBdt(ord.adBudgetBdt, lang)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatBdt(ord.totalPayableBdt, lang)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          ord.paymentStatus === 'VERIFIED_PAID'
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {ord.paymentMethod} · {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          ord.orderStatus === 'DELIVERED' || ord.orderStatus === 'COMPLETED'
                            ? 'text-emerald-600'
                            : ord.orderStatus === 'IN_PROGRESS'
                            ? 'text-indigo-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedOrder(ord);
                          setChatOrderId(ord.id);
                          setSubTab('ORDER_DETAIL');
                        }}
                        data-testid={`view-service-order-${ord.orderNumber}`}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        {lang === 'bn' ? 'বিস্তারিত ও রিপোর্ট' : 'View & Track'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. SERVICE ORDER DETAILS, DELIVERABLES & INLINE SUPPORT CHAT
      ==================================================================== */}
      {subTab === 'ORDER_DETAIL' && selectedOrder && (
        <div className="space-y-6" data-testid="service-order-detail-view">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSubTab('MY_ORDERS')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              ← {lang === 'bn' ? 'আমার সার্ভিস অর্ডার তালিকায় ফিরুন' : 'Back to My Service Orders'}
            </button>
            <span className="text-xs font-mono font-bold text-slate-700">
              {selectedOrder.orderNumber}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Order Status, Deliverables, Intake Brief & Timeline */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-indigo-600 font-bold">
                      {selectedOrder.orderNumber} · {selectedOrder.serviceCode}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                      {lang === 'bn'
                        ? selectedOrder.serviceTitleBn
                        : selectedOrder.serviceTitleEn}
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-emerald-600">
                      {selectedOrder.orderStatus}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {selectedOrder.paymentMethod} · {selectedOrder.paymentStatus}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-400">
                      {lang === 'bn' ? 'নির্বাচিত প্যাকেজ' : 'Package Tier'}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedOrder.selectedTier} ({selectedOrder.packageNameEn})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">
                      {lang === 'bn' ? 'দায়িত্বপ্রাপ্ত স্পেশালিস্ট' : 'Assigned Specialist'}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedOrder.assignedSpecialist}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">
                      {lang === 'bn' ? 'সর্বমোট বিল' : 'Total Billed'}
                    </div>
                    <div className="font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatBdt(selectedOrder.totalPayableBdt, lang)}
                    </div>
                  </div>
                </div>

                {/* Live Deliverables & Campaign Reports */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {lang === 'bn'
                      ? 'ডেলিভারেবল ও লাইভ ক্যাম্পেইন রিপোর্ট (Deliverables)'
                      : 'Campaign Deliverables & Performance Reports'}
                  </h4>
                  {(() => {
                    let delivs: any[] = [];
                    try {
                      delivs = JSON.parse(selectedOrder.deliverablesReportJson || '[]');
                    } catch {
                      delivs = [];
                    }
                    if (delivs.length === 0) {
                      return (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                          {lang === 'bn'
                            ? 'আমাদের মার্কেটিং স্পেশালিস্ট টিম আপনার ক্যাম্পেইন ও ক্রিয়েটিভ প্রস্তুত করছে। সম্পন্ন হলে এখানে লাইভ লিংক ও রিপোর্ট যুক্ত হবে।'
                            : 'Our specialist team is currently working on your campaign deliverables. Live reports and asset links will appear here.'}
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-2.5">
                        {delivs.map((d: any, i: number) => (
                          <div
                            key={i}
                            className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-950">{d.title}</span>
                              <span className="text-[11px] font-mono text-emerald-700">
                                {d.type || 'REPORT'}
                              </span>
                            </div>
                            <div className="text-xs font-mono text-emerald-900">
                              {d.metricSummary}
                            </div>
                            {d.url && (
                              <a
                                href={d.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline mt-1"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>{d.url}</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Reseller Revision / Approval Controls */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={revisionNote}
                      onChange={(e) => setRevisionNote(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'রিভিশন বা পরিবর্তনের নির্দেশনা লিখুন...'
                          : 'Add revision instructions or feedback...'
                      }
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() =>
                        handleOrderStatusAction(selectedOrder.id, 'REQUEST_REVISION')
                      }
                      className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'রিভিশন রিকোয়েস্ট' : 'Request Revision'}
                    </button>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleOrderStatusAction(selectedOrder.id, 'MARK_COMPLETED')}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'ডেলিভারি অ্যাপ্রুভ করুন' : 'Approve & Complete'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Order Support Chat Thread */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'স্পেশালিস্ট সাপোর্ট চ্যাট (Direct Thread)'
                    : 'Specialist Support Chat'}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedOrder.assignedSpecialist}
                </p>
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {messages
                  .filter((m) => m.serviceOrderId === selectedOrder.id)
                  .map((m) => {
                    const isMe = m.senderRole === 'RESELLER';
                    return (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl text-xs space-y-1 ${
                          isMe
                            ? 'bg-indigo-600 text-white ml-6'
                            : 'bg-slate-100 text-slate-800 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] opacity-80">
                          <span className="font-bold">{m.senderName}</span>
                          <span>{m.senderRole}</span>
                        </div>
                        <p className="leading-relaxed">{m.message}</p>
                        {m.attachmentUrl && (
                          <div className="pt-1 text-[11px] underline truncate">
                            {m.attachmentUrl}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              <form onSubmit={handleSendSupportMessage} className="space-y-2 pt-3 border-t border-slate-100">
                <textarea
                  rows={2}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'স্পেশালিস্টকে বার্তা বা নির্দেশনা লিখুন...'
                      : 'Write a message to your assigned marketing specialist...'
                  }
                  data-testid="service-order-chat-input"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingChat}
                  data-testid="send-service-chat-btn"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'বার্তা পাঠান' : 'Send Message'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          6. PAYMENTS AND BILLING LEDGER
      ==================================================================== */}
      {subTab === 'BILLING' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'সার্ভিস পেমেন্ট ও বিলিং লেজার'
                  : 'Service Payments & Billing History'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'বিকাশ, নগদ, রকেট ও ওয়ালেটের মাধ্যমে পরিশোধিত মার্কেটিং সার্ভিস ইনভয়েস।'
                  : 'Verified BDT invoices, ad spend deposits, and transaction references.'}
              </p>
            </div>
            <div className="text-xs font-mono text-slate-600">
              bKash: {paymentConfig.bkashMerchant}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                  <th className="py-3 px-3">Invoice / Order</th>
                  <th className="py-3 px-3">Service</th>
                  <th className="py-3 px-3">Method & TrxID</th>
                  <th className="py-3 px-3 text-right">Fee (৳)</th>
                  <th className="py-3 px-3 text-right">Ad Budget (৳)</th>
                  <th className="py-3 px-3 text-right">Total Paid (৳)</th>
                  <th className="py-3 px-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {myOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">
                      INV-{ord.orderNumber}
                    </td>
                    <td className="py-3 px-3">
                      {lang === 'bn' ? ord.serviceTitleBn : ord.serviceTitleEn}
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {ord.paymentMethod} · {ord.transactionId || 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatBdt(ord.serviceFeeBdt, lang)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatBdt(ord.adBudgetBdt, lang)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                      {formatBdt(ord.totalPayableBdt, lang)}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold">
                      <span
                        className={
                          ord.paymentStatus === 'VERIFIED_PAID'
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                        }
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          7. DEDICATED SUPPORT CHAT WORKSPACE
      ==================================================================== */}
      {subTab === 'SUPPORT_CHAT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="lg:col-span-4 border-r border-slate-100 pr-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              {lang === 'bn' ? 'অর্ডার চ্যাট থ্রেডসমূহ' : 'Active Order Threads'}
            </h3>
            {myOrders.map((ord) => (
              <button
                key={ord.id}
                onClick={() => setChatOrderId(ord.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  chatOrderId === ord.id
                    ? 'bg-indigo-50 border-indigo-300'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono font-bold text-indigo-600">
                  <span>{ord.orderNumber}</span>
                  <span>{ord.orderStatus}</span>
                </div>
                <div className="text-xs font-semibold text-slate-900 truncate mt-1">
                  {lang === 'bn' ? ord.serviceTitleBn : ord.serviceTitleEn}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {ord.assignedSpecialist}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {messages
                .filter((m) => m.serviceOrderId === (chatOrderId || myOrders[0]?.id))
                .map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-xl text-xs space-y-1 ${
                      m.senderRole === 'RESELLER'
                        ? 'bg-indigo-600 text-white ml-8'
                        : 'bg-slate-100 text-slate-800 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] opacity-80">
                      <span className="font-bold">{m.senderName}</span>
                      <span>{m.orderNumber}</span>
                    </div>
                    <p>{m.message}</p>
                  </div>
                ))}
            </div>

            <form onSubmit={handleSendSupportMessage} className="flex gap-2 pt-3 border-t border-slate-100">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'আপনার মার্কেটিং স্পেশালিস্টকে বার্তা লিখুন...'
                    : 'Type your message to the Xig Services Specialist...'
                }
                className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
              >
                {lang === 'bn' ? 'পাঠান' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          8. SERVICE NOTIFICATIONS
      ==================================================================== */}
      {subTab === 'NOTIFICATIONS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'bn' ? 'সার্ভিস সেন্টার নোটিফিকেশন' : 'Services Hub Notifications'}
          </h3>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো সার্ভিস নোটিফিকেশন নেই।' : 'No service notifications yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-900">
                      {lang === 'bn' ? n.titleBn : n.titleEn}
                    </div>
                    <p className="text-xs text-slate-600">
                      {lang === 'bn' ? n.messageBn : n.messageEn}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-indigo-600 shrink-0">
                    {n.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          9. HELP AND FAQS
      ==================================================================== */}
      {subTab === 'HELP_FAQ' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'bn'
              ? 'সার্ভিস সেন্টার সহায়িকা ও সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)'
              : 'Xig Services Hub — Frequently Asked Questions'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                qBn: '১. ডুয়াল কারেন্সি কার্ড ছাড়া কি আমি ফেসবুক অ্যাডস বুস্ট করতে পারব?',
                qEn: '1. Can I run Facebook Ads without a dual-currency passport card?',
                aBn: 'হ্যাঁ! আপনি বিকাশ, নগদ বা রিসেলার ওয়ালেটের মাধ্যমে বাংলাদেশি টাকায় (৳) সার্ভিস ফি এবং বিজ্ঞাপন বাজেট জমা দিলে আমাদের ভেরিফাইড এজেন্সি অ্যাড অ্যাকাউন্ট থেকে আপনার ক্যাম্পেইন পরিচালনা করা হবে।',
                aEn: 'Yes. Pay your package fee and optional BDT ad budget via bKash, Nagad, or Reseller Wallet, and our verified agency ad account executes the campaign for you.',
              },
              {
                qBn: '২. সার্ভিস অর্ডার কি আমার সাধারণ প্রোডাক্ট অর্ডারের সাথে যুক্ত হবে?',
                qEn: '2. Are Service Hub orders mixed with customer product orders?',
                aBn: 'না। সার্ভিস সেন্টার অর্ডারগুলো সম্পূর্ণ আলাদা লেজারে (XSRV-2026-...) সংরক্ষিত থাকে এবং আপনার স্টোরের কাস্টমার অর্ডারের হিসাবকে প্রভাবিত করে না।',
                aEn: 'No. Service orders use a dedicated ledger (XSRV-2026-...) strictly isolated from your storefront product orders.',
              },
              {
                qBn: '৩. মেটা পিক্সেল ও সার্ভার-সাইড CAPI কীভাবে কাজ করে?',
                qEn: '3. How does Meta Pixel & Server-Side CAPI setup work?',
                aBn: 'আমাদের ট্র্যাকিং ইঞ্জিনিয়ার আপনার স্টোরফ্রন্ট ও মাল্টি-টেমপ্লেট ল্যান্ডিং পেজের সাথে পিক্সেল ও CAPI যুক্ত করে দেন, যাতে প্রতিটি Purchase ও InitiateCheckout ইভেন্ট নির্ভুলভাবে ট্র্যাক হয়।',
                aEn: 'Our tracking engineers bind your Meta Dataset/Pixel ID to your ZAVORA storefront and landing pages with server-side event deduplication.',
              },
              {
                qBn: '৪. ডেলিভারির পর কি আমি রিভিশন চাইতে পারব?',
                qEn: '4. Can I request revisions on ad creatives or campaign setups?',
                aBn: 'অবশ্যই। প্রতিটি প্যাকেজে উল্লেখিত সংখ্যক ফ্রি রিভিশন সুবিধা রয়েছে এবং আপনি সরাসরি সাপোর্ট চ্যাটে স্পেশালিস্টের সাথে কথা বলতে পারবেন।',
                aEn: 'Yes. Every service tier includes free revisions and direct 1-on-1 messaging with your assigned specialist.',
              },
            ].map((faq, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="text-xs font-bold text-slate-900">
                  {lang === 'bn' ? faq.qBn : faq.qEn}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'bn' ? faq.aBn : faq.aEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
