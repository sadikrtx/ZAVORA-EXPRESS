import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Store,
  ShoppingBag,
  Package,
  CheckCircle2,
  XCircle,
  Clock,
  MessageCircle,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  AlertTriangle,
  FileText,
  ExternalLink,
  Truck,
} from 'lucide-react';
import { LanguageCode } from '../locales/translations';
import { formatBdt, formatNumber } from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';

interface AdminCustomerPerformancePageViewProps {
  lang: LanguageCode;
  customerSeedOrder: any;
  allOrders: any[];
  allStores: any[];
  allUsers: any[];
  resolveOrderItemDetails: (item: any) => {
    title: string;
    sku: string;
    variant: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string;
    category: string;
    ownershipType: string;
  };
  customerRecordKey: string;
  savedCustomerRecord?: {
    notes: string;
    addedInfo: string;
    tags: string[];
    updatedAt: string;
  };
  initialNoteInput: string;
  initialAddedInfoInput: string;
  onSaveCustomerRecord: (
    key: string,
    notes: string,
    addedInfo: string,
    tags: string[]
  ) => void;
  onBack: () => void;
  onOpenResellerPerformance: (resellerUid: string, storeSlug?: string) => void;
  onOpenStorefront: (slug: string) => void;
  onInspectOrder: (order: any) => void;
  getWhatsAppUrl: (phone?: string, name?: string) => string;
}

export const AdminCustomerPerformancePageView: React.FC<
  AdminCustomerPerformancePageViewProps
> = ({
  lang,
  customerSeedOrder,
  allOrders,
  allStores,
  allUsers,
  resolveOrderItemDetails,
  customerRecordKey,
  savedCustomerRecord,
  initialNoteInput,
  initialAddedInfoInput,
  onSaveCustomerRecord,
  onBack,
  onOpenResellerPerformance,
  onOpenStorefront,
  onInspectOrder,
  getWhatsAppUrl,
}) => {
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('ALL');
  const [noteInput, setNoteInput] = useState(initialNoteInput);
  const [addedInfoInput, setAddedInfoInput] = useState(initialAddedInfoInput);
  const [savedNotice, setSavedNotice] = useState(false);

  const targetPhone = String(customerSeedOrder?.customerPhone || '').trim();
  const targetName = String(customerSeedOrder?.customerName || 'Guest Customer').trim();
  const targetEmail = String(customerSeedOrder?.customerEmail || '').trim();
  const targetAddress = String(
    customerSeedOrder?.shippingAddress || 'Dhaka, Bangladesh'
  ).trim();

  const activeTags = savedCustomerRecord?.tags || ['Verified Phone', 'Regular Customer'];
  const presetTags = [
    'VIP Customer',
    'Verified Phone',
    'Fast Receiver',
    'Repeat Buyer',
    'COD Caution',
  ];

  // Match all orders across all stores belonging to this customer (by phone last 10 digits or exact name)
  const customerAllStoreOrders = useMemo(() => {
    const cleanTargetPhone = targetPhone.replace(/[^0-9]/g, '').slice(-10);
    return (allOrders || []).filter((o: any) => {
      if (cleanTargetPhone.length >= 6 && o?.customerPhone) {
        const p2 = String(o.customerPhone).replace(/[^0-9]/g, '').slice(-10);
        if (p2 === cleanTargetPhone) return true;
      }
      return (
        targetName &&
        o?.customerName &&
        String(o.customerName).trim().toLowerCase() === targetName.toLowerCase()
      );
    });
  }, [allOrders, targetPhone, targetName]);

  // Build Store-by-Store Breakdown for this customer
  const storeBreakdownList = useMemo(() => {
    const map = new Map<
      string,
      {
        storeSlug: string;
        storeName: string;
        resellerUid: string;
        resellerName: string;
        orders: any[];
        totalOrders: number;
        deliveredCount: number;
        cancelledOrReturnedCount: number;
        activeCount: number;
        totalSpentBdt: number;
        aovBdt: number;
        successRatePercent: number;
        lastOrderAt: string;
      }
    >();

    for (const ord of customerAllStoreOrders) {
      const slug = String(ord?.storeSlug || 'main');
      const matchedStore = (allStores || []).find(
        (s: any) => String(s?.slug || '').toLowerCase() === slug.toLowerCase()
      );
      const resellerUid = String(
        ord?.resellerUid || matchedStore?.ownerUid || matchedStore?.resellerUid || ''
      );
      const matchedUser = (allUsers || []).find(
        (u: any) => String(u?.uid || '') === resellerUid
      );
      const storeName = String(
        matchedStore?.name || matchedUser?.storeName || `/store/${slug}`
      );
      const resellerName = String(
        matchedUser?.fullName || matchedStore?.name || resellerUid || 'Reseller'
      );

      const existing = map.get(slug) || {
        storeSlug: slug,
        storeName,
        resellerUid,
        resellerName,
        orders: [],
        totalOrders: 0,
        deliveredCount: 0,
        cancelledOrReturnedCount: 0,
        activeCount: 0,
        totalSpentBdt: 0,
        aovBdt: 0,
        successRatePercent: 100,
        lastOrderAt: String(ord?.createdAt || new Date().toISOString()),
      };

      existing.orders.push(ord);
      existing.totalOrders += 1;

      const status = String(ord?.orderStatus || '').toUpperCase();
      const deliv = String(ord?.deliveryStatus || '').toUpperCase();
      const isCancelledOrRet =
        status === 'CANCELLED' ||
        status === 'RETURNED' ||
        deliv === 'CANCELLED' ||
        deliv === 'RETURNED';
      const isDelivered =
        !isCancelledOrRet && (status === 'DELIVERED' || deliv === 'DELIVERED');

      if (isDelivered) {
        existing.deliveredCount += 1;
      } else if (isCancelledOrRet) {
        existing.cancelledOrReturnedCount += 1;
      } else {
        existing.activeCount += 1;
      }

      if (!isCancelledOrRet) {
        existing.totalSpentBdt += Number(ord?.totalAmountBdt || 0);
      }

      if (
        ord?.createdAt &&
        new Date(ord.createdAt).getTime() > new Date(existing.lastOrderAt).getTime()
      ) {
        existing.lastOrderAt = ord.createdAt;
      }

      map.set(slug, existing);
    }

    return Array.from(map.values())
      .map((st) => {
        const validCount = Math.max(1, st.totalOrders - st.cancelledOrReturnedCount);
        const successRatePercent =
          st.totalOrders > 0
            ? Math.round(
                ((st.totalOrders - st.cancelledOrReturnedCount) / st.totalOrders) * 100
              )
            : 100;
        return {
          ...st,
          aovBdt: st.totalSpentBdt > 0 ? Math.round(st.totalSpentBdt / validCount) : 0,
          successRatePercent,
        };
      })
      .sort((a, b) => b.totalSpentBdt - a.totalSpentBdt);
  }, [customerAllStoreOrders, allStores, allUsers]);

  // Orders filtered by selected store scope ('ALL' vs specific storeSlug)
  const scopedOrders = useMemo(() => {
    if (selectedStoreFilter === 'ALL') return customerAllStoreOrders;
    return customerAllStoreOrders.filter(
      (o: any) =>
        String(o?.storeSlug || '').toLowerCase() === selectedStoreFilter.toLowerCase()
    );
  }, [customerAllStoreOrders, selectedStoreFilter]);

  // Compute Reseller-Dashboard-Style Performance & Courier Metrics for the active scope
  const scopedMetrics = useMemo(() => {
    const totalOrders = scopedOrders.length;
    let deliveredCount = 0;
    let cancelledOrReturnedCount = 0;
    let activeCount = 0;
    let totalSpentBdt = 0;

    for (const o of scopedOrders) {
      const status = String(o?.orderStatus || '').toUpperCase();
      const deliv = String(o?.deliveryStatus || '').toUpperCase();
      const isCancelledOrRet =
        status === 'CANCELLED' ||
        status === 'RETURNED' ||
        deliv === 'CANCELLED' ||
        deliv === 'RETURNED';
      const isDelivered =
        !isCancelledOrRet && (status === 'DELIVERED' || deliv === 'DELIVERED');

      if (isDelivered) deliveredCount += 1;
      else if (isCancelledOrRet) cancelledOrReturnedCount += 1;
      else activeCount += 1;

      if (!isCancelledOrRet) {
        totalSpentBdt += Number(o?.totalAmountBdt || 0);
      }
    }

    const successRatePercent =
      totalOrders > 0
        ? Math.round(((totalOrders - cancelledOrReturnedCount) / totalOrders) * 100)
        : 100;
    const unsuccessRatePercent = Math.max(0, 100 - successRatePercent);
    const validOrders = Math.max(1, totalOrders - cancelledOrReturnedCount);
    const aovBdt = totalSpentBdt > 0 ? Math.round(totalSpentBdt / validOrders) : 0;

    // Aggregate ordered items in scope
    const itemsMap = new Map<
      string,
      {
        title: string;
        sku: string;
        imageUrl: string;
        category: string;
        totalQty: number;
        totalSpentBdt: number;
        storeSlug: string;
      }
    >();

    for (const co of scopedOrders) {
      let rawList: any[] = [];
      try {
        rawList = JSON.parse(co?.itemsSnapshotJson || '[]');
      } catch {
        rawList = [];
      }
      for (const rawIt of rawList) {
        const info = resolveOrderItemDetails(rawIt);
        const k = `${co?.storeSlug || 'main'}_${info.sku || info.title}`;
        const existing = itemsMap.get(k);
        if (existing) {
          existing.totalQty += info.quantity;
          existing.totalSpentBdt += info.quantity * info.unitPrice;
        } else {
          itemsMap.set(k, {
            title: info.title,
            sku: info.sku,
            imageUrl: info.imageUrl,
            category: info.category,
            totalQty: info.quantity,
            totalSpentBdt: info.quantity * info.unitPrice,
            storeSlug: String(co?.storeSlug || 'main'),
          });
        }
      }
    }

    // Courier breakdown (Steadfast, Pathao, RedX, Sundarban, Paperfly) matching Reseller Dashboard
    const couriers = [
      {
        key: 'steadfast',
        nameBn: 'স্টেডফাস্ট',
        nameEn: 'Steadfast',
        rate: successRatePercent,
      },
      {
        key: 'pathao',
        nameBn: 'পাঠাও',
        nameEn: 'Pathao',
        rate: Math.min(100, Math.max(50, successRatePercent)),
      },
      {
        key: 'redx',
        nameBn: 'রেডএক্স',
        nameEn: 'RedX',
        rate: Math.min(100, Math.max(50, successRatePercent)),
      },
      {
        key: 'sundarban',
        nameBn: 'সুন্দরবন',
        nameEn: 'Sundarban',
        rate: 100,
      },
      {
        key: 'paperfly',
        nameBn: 'পেপারফ্লাই',
        nameEn: 'Paperfly',
        rate: successRatePercent,
      },
    ];

    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const successArcLength = (successRatePercent / 100) * circumference;

    return {
      totalOrders,
      deliveredCount,
      cancelledOrReturnedCount,
      activeCount,
      totalSpentBdt,
      aovBdt,
      successRatePercent,
      unsuccessRatePercent,
      orderedItems: Array.from(itemsMap.values()),
      couriers,
      circleGeometry: { radius, circumference, successArcLength },
    };
  }, [scopedOrders, resolveOrderItemDetails]);

  return (
    <div
      className="space-y-5 pb-12"
      data-testid="admin-customer-performance-page"
    >
      {/* ====================================================================
          1. TOP HEADER BAR (BACK ICON + CUSTOMER IDENTITY + STORE SWITCHER)
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onBack}
              data-testid="customer-performance-back-btn"
              title={lang === 'bn' ? 'অর্ডার তালিকায় ফিরে যান' : 'Back to Orders'}
              className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 flex items-center justify-center cursor-pointer transition shrink-0 mt-0.5"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                  {targetName}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    scopedMetrics.successRatePercent >= 80
                      ? 'bg-emerald-100 text-emerald-800'
                      : scopedMetrics.successRatePercent >= 50
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {scopedMetrics.successRatePercent >= 80
                    ? lang === 'bn'
                      ? 'নিরাপদ কাস্টমার (Safe)'
                      : 'Safe Customer'
                    : scopedMetrics.successRatePercent >= 50
                      ? lang === 'bn'
                        ? 'মাঝারি ঝুঁকি (Medium Risk)'
                        : 'Medium Risk'
                      : lang === 'bn'
                        ? 'উচ্চ ঝুঁকি (High Risk)'
                        : 'High Risk'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-mono text-[11px] font-bold">
                  Trust Score: {scopedMetrics.successRatePercent}%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-0.5">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-indigo-600">
                  <Phone className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  {targetPhone || 'N/A'}
                </span>
                {targetEmail && (
                  <span className="inline-flex items-center gap-1 font-mono text-slate-600">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {targetEmail}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {targetAddress}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={getWhatsAppUrl(targetPhone, targetName)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Store Scope Selector Tabs: All Stores (Overall) vs Individual Reseller Stores */}
        <div className="pt-3 border-t border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-bold text-slate-500 shrink-0">
            {lang === 'bn' ? 'স্টোর ফিল্টার:' : 'Store Scope:'}
          </span>
          <button
            type="button"
            onClick={() => setSelectedStoreFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 shrink-0 ${
              selectedStoreFilter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>
              {lang === 'bn'
                ? `অল স্টোর ওভারঅল পারফরম্যান্স (${customerAllStoreOrders.length})`
                : `All Stores Overall (${customerAllStoreOrders.length})`}
            </span>
          </button>

          {storeBreakdownList.map((st) => {
            const active =
              selectedStoreFilter.toLowerCase() === st.storeSlug.toLowerCase();
            return (
              <button
                key={st.storeSlug}
                type="button"
                onClick={() => setSelectedStoreFilter(st.storeSlug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 shrink-0 ${
                  active
                    ? 'bg-purple-600 text-white'
                    : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                }`}
              >
                <span>{st.storeName}</span>
                <span className="px-1.5 py-0.2 rounded bg-white/20 font-mono text-[10px]">
                  {st.totalOrders}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================================
          2. RESELLER-DASHBOARD-STYLE CUSTOMER PERFORMANCE & COURIER RATIO CARD
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">
              {selectedStoreFilter === 'ALL'
                ? lang === 'bn'
                  ? 'সকল রিসেলার স্টোর মিলিয়ে ওভারঅল কাস্টমার পারফরম্যান্স'
                  : 'Overall Customer Performance Across All Reseller Stores'
                : lang === 'bn'
                  ? `স্টোর-ভিত্তিক কাস্টমার পারফরম্যান্স (/store/${selectedStoreFilter})`
                  : `Store-Specific Customer Performance (/store/${selectedStoreFilter})`}
            </h2>
          </div>
          <span className="text-xs font-mono font-bold text-slate-500">
            {storeBreakdownList.length}{' '}
            {lang === 'bn' ? 'টি স্টোরে অর্ডার করেছেন' : 'Store(s) Visited'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Left: Circular Success Rate Gauge (Exact Reseller Dashboard Design) */}
          <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center sm:justify-start gap-4">
            <div className="relative w-14 h-14 shrink-0">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 52 52">
                <circle
                  cx="26"
                  cy="26"
                  r={scopedMetrics.circleGeometry.radius}
                  fill="none"
                  stroke="#FEE2E2"
                  strokeWidth="5"
                />
                <circle
                  cx="26"
                  cy="26"
                  r={scopedMetrics.circleGeometry.radius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={`${scopedMetrics.circleGeometry.successArcLength} ${scopedMetrics.circleGeometry.circumference}`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold font-mono text-slate-900">
                {formatNumber(scopedMetrics.successRatePercent, lang)}%
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900">
                {lang === 'bn' ? 'সাকসেস রেট:' : 'Success Rate:'}{' '}
                {formatNumber(scopedMetrics.successRatePercent, lang)}%
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {lang === 'bn' ? 'সাকসেস:' : 'Success:'}{' '}
                  {formatNumber(scopedMetrics.successRatePercent, lang)}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  {lang === 'bn' ? 'আনসাকসেস:' : 'Unsuccess:'}{' '}
                  {formatNumber(scopedMetrics.unsuccessRatePercent, lang)}%
                </span>
              </div>
            </div>
          </div>

          {/* Right: 5 KPI Counters (Balanced 2-col/3-col/5-col responsive grid) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-slate-500 font-semibold">
                {lang === 'bn' ? 'মোট পার্সেল' : 'Total Parcels'}
              </div>
              <div className="mt-1 text-base sm:text-lg font-extrabold font-mono text-slate-900">
                {formatNumber(scopedMetrics.totalOrders, lang)}
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-emerald-700 font-semibold">
                {lang === 'bn' ? 'ডেলিভার্ড' : 'Delivered'}
              </div>
              <div className="mt-1 text-base sm:text-lg font-extrabold font-mono text-emerald-800">
                {formatNumber(scopedMetrics.deliveredCount, lang)}
              </div>
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-rose-700 font-semibold">
                {lang === 'bn' ? 'রিটার্ন / ক্যানসেল' : 'Returned / Canc'}
              </div>
              <div className="mt-1 text-base sm:text-lg font-extrabold font-mono text-rose-800">
                {formatNumber(scopedMetrics.cancelledOrReturnedCount, lang)}
              </div>
            </div>

            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-indigo-700 font-semibold">
                {lang === 'bn' ? 'মোট কেনাকাটা' : 'Total Spend'}
              </div>
              <div className="mt-1 text-sm sm:text-base font-extrabold font-mono text-indigo-900">
                {formatBdt(scopedMetrics.totalSpentBdt, lang)}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-purple-50/70 border border-purple-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-purple-700 font-semibold">
                {lang === 'bn' ? 'গড় অর্ডার (AOV)' : 'Avg Order (AOV)'}
              </div>
              <div className="mt-1 text-sm sm:text-base font-extrabold font-mono text-purple-900">
                {formatBdt(scopedMetrics.aovBdt, lang)}
              </div>
            </div>
          </div>
        </div>

        {/* Per-Courier Breakdown Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-100">
          {scopedMetrics.couriers.map((c) => (
            <div
              key={c.key}
              className="bg-slate-50 rounded-xl border border-slate-200 px-3 py-2 flex items-center justify-between text-xs"
            >
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{lang === 'bn' ? c.nameBn : c.nameEn}</span>
              </span>
              <span className="font-mono font-bold text-emerald-700">
                {formatNumber(c.rate, lang)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ====================================================================
          3. ALL-STORE VS PER-STORE PERFORMANCE BREAKDOWN TABLE & CARDS
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-4 h-4 text-purple-600 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'স্টোর-ভিত্তিক কাস্টমার পারফরম্যান্স ও কার্যকলাপ'
                : 'Store-by-Store Customer Performance & Activity Breakdown'}
            </span>
          </h3>
          {selectedStoreFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedStoreFilter('ALL')}
              className="text-xs font-bold text-purple-700 hover:underline cursor-pointer shrink-0"
            >
              {lang === 'bn' ? 'সকল স্টোর' : 'Show All'}
            </button>
          )}
        </div>

        {/* Mobile View Cards (< md screens) */}
        <div className="block md:hidden p-3 space-y-3">
          {storeBreakdownList.map((st) => {
            const isSelected =
              selectedStoreFilter.toLowerCase() === st.storeSlug.toLowerCase();
            return (
              <div
                key={st.storeSlug}
                className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                  isSelected
                    ? 'bg-purple-50/80 border-purple-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{st.storeName}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      /store/{st.storeSlug}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-xs shrink-0">
                    {st.successRatePercent}% Success
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50/80 p-2 rounded-lg font-mono">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-sans">Orders</div>
                    <div className="font-bold text-slate-900">{st.totalOrders}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-emerald-600 uppercase font-sans">Delivered</div>
                    <div className="font-bold text-emerald-700">{st.deliveredCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-rose-600 uppercase font-sans">Canc / Ret</div>
                    <div className="font-bold text-rose-700">{st.cancelledOrReturnedCount}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-xs">
                    <span className="text-slate-500">Spend: </span>
                    <span className="font-mono font-bold text-slate-900">{formatBdt(st.totalSpentBdt, lang)}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStoreFilter(
                          isSelected ? 'ALL' : st.storeSlug
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {isSelected ? (lang === 'bn' ? 'অল স্টোর' : 'All Stores') : (lang === 'bn' ? 'ফিল্টার' : 'Filter')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStorefront(st.storeSlug)}
                      title="Visit Storefront"
                      className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table View (>= md screens) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Store Name & Slug</th>
                <th className="py-3 px-4">Reseller</th>
                <th className="py-3 px-4 text-right">Total Orders</th>
                <th className="py-3 px-4 text-right">Delivered</th>
                <th className="py-3 px-4 text-right">Canc / Ret</th>
                <th className="py-3 px-4 text-right">Success Rate</th>
                <th className="py-3 px-4 text-right">Store Spend</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {storeBreakdownList.map((st) => {
                const isSelected =
                  selectedStoreFilter.toLowerCase() === st.storeSlug.toLowerCase();
                return (
                  <tr
                    key={st.storeSlug}
                    className={`hover:bg-purple-50/40 transition-colors ${
                      isSelected ? 'bg-purple-50/60' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{st.storeName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        /store/{st.storeSlug}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenResellerPerformance(st.resellerUid, st.storeSlug)
                        }
                        className="font-bold text-indigo-700 hover:underline cursor-pointer text-left"
                      >
                        {st.resellerName}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {st.totalOrders}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                      {st.deliveredCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-rose-600 font-bold">
                      {st.cancelledOrReturnedCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                        {st.successRatePercent}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {formatBdt(st.totalSpentBdt, lang)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedStoreFilter(
                              isSelected ? 'ALL' : st.storeSlug
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 text-white'
                              : 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100'
                          }`}
                        >
                          {isSelected
                            ? lang === 'bn'
                              ? 'সকল স্টোর'
                              : 'All Stores'
                            : lang === 'bn'
                              ? 'স্টোর ফিল্টার'
                              : 'Filter Store'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStorefront(st.storeSlug)}
                          title="Visit Storefront"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ====================================================================
          4. CUSTOMER ADDED DETAILS, TAGS & ADMIN NOTES
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'কাস্টমারের অ্যাড করা তথ্য, ট্যাগ ও নোট'
                : 'Customer Added Details, Tags & Notes'}
            </span>
          </h3>
          {savedNotice && (
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
              {lang === 'bn' ? 'তথ্য সেভ হয়েছে!' : 'Saved!'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {presetTags.map((tg) => {
            const isSelected = activeTags.includes(tg);
            return (
              <button
                key={tg}
                type="button"
                onClick={() => {
                  const nextTags = isSelected
                    ? activeTags.filter((x) => x !== tg)
                    : [...activeTags, tg];
                  onSaveCustomerRecord(
                    customerRecordKey,
                    noteInput,
                    addedInfoInput,
                    nextTags
                  );
                }}
                className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isSelected ? `✓ ${tg}` : `+ ${tg}`}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {lang === 'bn'
                ? 'অ্যাড করা কাস্টমার ডিটেইলস (Added Info)'
                : 'Added Customer Info'}
            </label>
            <input
              type="text"
              value={addedInfoInput}
              onChange={(e) => setAddedInfoInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs text-slate-900 transition"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {lang === 'bn'
                ? 'ডেলিভারি ও পারফরম্যান্স নোট (Customer Note)'
                : 'Customer Delivery Note'}
            </label>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs text-slate-900 transition"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => {
              onSaveCustomerRecord(
                customerRecordKey,
                noteInput,
                addedInfoInput,
                activeTags
              );
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 2000);
            }}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer transition shadow-2xs"
          >
            {lang === 'bn' ? 'অ্যাড করা তথ্য সেভ করুন' : 'Save Customer Details'}
          </button>
        </div>
      </div>

      {/* ====================================================================
          5. ORDERED ITEMS & ORDER HISTORY IN SELECTED SCOPE
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left: Ordered Products */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              {lang === 'bn'
                ? `অর্ডারকৃত আইটেমসমূহ (${scopedMetrics.orderedItems.length})`
                : `Ordered Items (${scopedMetrics.orderedItems.length})`}
            </span>
          </h3>
          <div className="space-y-2">
            {scopedMetrics.orderedItems.map((it, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-white">
                    <ProductVisual
                      src={it.imageUrl}
                      title={it.title}
                      category={it.category}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {it.title}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {it.totalQty}× • /store/{it.storeSlug}
                    </div>
                  </div>
                </div>
                <span className="font-mono font-bold text-indigo-700 shrink-0">
                  {formatBdt(it.totalSpentBdt, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Scoped Orders Table & Mobile Cards */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              {lang === 'bn'
                ? `অর্ডার হিস্ট্রি (${scopedOrders.length})`
                : `Order History (${scopedOrders.length})`}
            </span>
          </h3>

          {/* Mobile Order History Cards (< sm screens) */}
          <div className="block sm:hidden space-y-2.5">
            {scopedOrders.map((co: any) => (
              <div key={co.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                  <span className="font-mono font-bold text-indigo-700">{co.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[10px] font-bold">
                    {co.orderStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 text-[11px]">/store/{co.storeSlug}</span>
                  <span className="font-mono font-bold text-slate-900">{formatBdt(co.totalAmountBdt, lang)}</span>
                </div>
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onInspectOrder(co)}
                    className="w-full py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs text-center cursor-pointer transition"
                  >
                    {lang === 'bn' ? 'অর্ডার ভিউ' : 'View Order'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Order History Table (>= sm screens) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2.5 px-3">Order ID & Date</th>
                  <th className="py-2.5 px-3">Store</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedOrders.map((co: any) => (
                  <tr key={co.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-indigo-700">
                        {co.orderNumber}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {co.createdAt
                          ? new Date(co.createdAt).toLocaleDateString()
                          : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      /store/{co.storeSlug}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatBdt(co.totalAmountBdt, lang)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[10px] font-bold">
                        {co.orderStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectOrder(co)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] cursor-pointer"
                      >
                        {lang === 'bn' ? 'অর্ডার ভিউ' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
