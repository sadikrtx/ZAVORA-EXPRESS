import React, { useState, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  Search,
  Download,
  ExternalLink,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Store,
  Users,
  ShoppingBag,
  Package,
  Landmark,
  BarChart3,
  Calendar,
  TrendingUp,
  TrendingDown,
  FileSpreadsheet,
  Sliders,
  ChevronRight,
  ChevronLeft,
  Award,
  RotateCcw,
  Phone,
  Mail,
} from 'lucide-react';
import { LanguageCode } from '../locales/translations';
import { formatBdt as formatBdtRaw } from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';
import {
  ResellerAnalyticsDatePreset,
  PerformanceTier,
  ResellerScorecardConfig,
  DEFAULT_RESELLER_SCORECARD_CONFIG,
  ResellerDirectoryRow,
  ResellerExportReportType,
  resolveDateWindow,
  isTimestampInWindow,
  doesOrderBelongToReseller,
  doesProductBelongToReseller,
  computeResellerOrderKpis,
  computeResellerSalesKpis,
  computeResellerFinancialKpis,
  computeResellerProductPerformance,
  computeResellerCustomerAnalytics,
  computeYearlyPerformance,
  computeReturnsAndCancellations,
  computePerformanceScorecard,
  computePerformanceAlerts,
  buildResellerDirectoryRows,
  generateResellerAnalyticsCsv,
  parseOrderItemsSnapshot,
  parseOrderTimeline,
  classifyOrderStatus,
  safeNumber,
} from '../utils/resellerPerformanceAnalytics';

export type ResellerDetailSubTab =
  | 'OVERVIEW'
  | 'YEARLY'
  | 'PRODUCTS'
  | 'ORDERS'
  | 'CUSTOMERS'
  | 'FINANCE'
  | 'RETURNS'
  | 'EXPORTS';

interface AdminResellerPerformanceCenterViewProps {
  lang: LanguageCode;
  users: any[];
  stores: any[];
  orders: any[];
  resellerProducts: any[];
  marketplaceProducts: any[];
  withdrawals: any[];
  permissions: any[];
  auditLogs: any[];
  plans: any[];
  selectedResellerUid: string | null;
  onSelectResellerUid: (uid: string | null) => void;
  onOpenStorefront: (slug: string) => void;
  onOpenProductPerformance?: (id: number | string, catalogType: 'RESELLER' | 'MARKETPLACE') => void;
  onInspectOrderInConsole?: (order: any) => void;
  canViewFinancialData?: boolean;
  canExportReports?: boolean;
  canViewUnmaskedCustomerData?: boolean;
}

export const AdminResellerPerformanceCenterView: React.FC<
  AdminResellerPerformanceCenterViewProps
> = ({
  lang,
  users,
  stores,
  orders,
  resellerProducts,
  marketplaceProducts,
  withdrawals,
  plans,
  selectedResellerUid,
  onSelectResellerUid,
  onOpenStorefront,
  onOpenProductPerformance,
  onInspectOrderInConsole,
  canViewFinancialData = true,
  canExportReports = true,
  canViewUnmaskedCustomerData = true,
}) => {
  const formatBdt = useCallback((val: number) => formatBdtRaw(val, lang), [lang]);

  // ==========================================================================
  // 1. DIRECTORY FILTER & PAGINATION STATE
  // ==========================================================================
  const [dirSearch, setDirSearch] = useState('');
  const [dirStatus, setDirStatus] = useState<string>('ALL');
  const [dirPlan, setDirPlan] = useState<string>('ALL');
  const [dirTier, setDirTier] = useState<string>('ALL');
  const [dirYear, setDirYear] = useState<number | 'ALL'>('ALL');
  const [dirMinSales, setDirMinSales] = useState<string>('');
  const [dirMinOrders, setDirMinOrders] = useState<string>('');
  const [dirSortBy, setDirSortBy] = useState<
    'NET_SALES_DESC' | 'ORDERS_DESC' | 'COMMISSION_DESC' | 'SCORE_DESC' | 'NEWEST' | 'NAME_ASC'
  >('NET_SALES_DESC');
  const [dirPage, setDirPage] = useState(1);
  const [dirPageSize, setDirPageSize] = useState(10);

  // ==========================================================================
  // 2. INDIVIDUAL RESELLER ANALYTICS STATE
  // ==========================================================================
  const [activeSubTab, setActiveSubTab] = useState<ResellerDetailSubTab>('OVERVIEW');
  const [datePreset, setDatePreset] = useState<ResellerAnalyticsDatePreset>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [comparisonYear, setComparisonYear] = useState<number>(currentYear - 1);

  const [productRankFilter, setProductRankFilter] = useState<
    | 'ALL'
    | 'BEST_SELLING'
    | 'HIGHEST_REVENUE'
    | 'HIGHEST_PROFIT'
    | 'MOST_RETURNED'
    | 'MOST_CANCELLED'
    | 'DECLINING'
    | 'ZERO_SALES'
  >('ALL');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('ALL');
  const [orderPage, setOrderPage] = useState(1);
  const [inspectedOrderModal, setInspectedOrderModal] = useState<any | null>(null);

  const [unmaskCustomerContacts, setUnmaskCustomerContacts] = useState<boolean>(
    canViewUnmaskedCustomerData
  );

  const [scorecardConfig, setScorecardConfig] = useState<ResellerScorecardConfig>(
    DEFAULT_RESELLER_SCORECARD_CONFIG
  );
  const [showScorecardSettings, setShowScorecardSettings] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopyText = useCallback((text: string) => {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(text);
    setTimeout(() => {
      setCopiedId((prev) => (prev === text ? null : prev));
    }, 2000);
  }, []);

  // ==========================================================================
  // 3. BUILD DIRECTORY ROWS & SELECTED RESELLER CONTEXT
  // ==========================================================================
  const directoryData = useMemo(
    () =>
      buildResellerDirectoryRows({
        users,
        stores,
        orders,
        resellerProducts,
        marketplaceProducts,
        withdrawals,
        plans,
        filters: {
          searchQuery: dirSearch,
          accountStatus: dirStatus,
          planId: dirPlan,
          performanceTier: dirTier,
          year: dirYear,
          minSalesBdt: dirMinSales !== '' ? Number(dirMinSales) : null,
          minOrders: dirMinOrders !== '' ? Number(dirMinOrders) : null,
          sortBy: dirSortBy,
          page: dirPage,
          pageSize: dirPageSize,
        },
        scorecardConfig,
      }),
    [
      users,
      stores,
      orders,
      resellerProducts,
      marketplaceProducts,
      withdrawals,
      plans,
      dirSearch,
      dirStatus,
      dirPlan,
      dirTier,
      dirYear,
      dirMinSales,
      dirMinOrders,
      dirSortBy,
      dirPage,
      dirPageSize,
      scorecardConfig,
    ]
  );

  const selectedResellerRow: ResellerDirectoryRow | null = useMemo(() => {
    if (!selectedResellerUid) return null;
    const found = directoryData.allRows.find(
      (r) =>
        String(r.uid) === String(selectedResellerUid) ||
        (r.storeSlug &&
          String(r.storeSlug).toLowerCase() === String(selectedResellerUid).toLowerCase())
    );
    if (found) return found;

    const matchedStore = stores.find(
      (s) =>
        String(s?.ownerUid || '') === String(selectedResellerUid) ||
        String(s?.resellerUid || '') === String(selectedResellerUid) ||
        String(s?.slug || '').toLowerCase() === String(selectedResellerUid).toLowerCase()
    );
    const matchedUser = users.find((u) => String(u?.uid || '') === String(selectedResellerUid));

    return {
      uid: String(selectedResellerUid),
      fullName: String(matchedUser?.fullName || matchedStore?.name || selectedResellerUid),
      businessName: String(matchedUser?.businessName || matchedStore?.name || 'Reseller Store'),
      storeName: String(matchedStore?.name || matchedUser?.storeName || 'Reseller Store'),
      storeSlug: String(matchedStore?.slug || matchedUser?.storeSlug || 'main'),
      customDomain: String(matchedStore?.customDomain || ''),
      email: String(matchedUser?.email || matchedStore?.contactEmail || 'N/A'),
      phone: String(matchedUser?.phone || matchedStore?.contactPhone || 'N/A'),
      maskedEmail: 'N/A',
      maskedPhone: 'N/A',
      accountStatus: String(matchedUser?.accountStatus || 'APPROVED'),
      planId: String(matchedUser?.planId || 'plan_pro'),
      planNameEn: 'Pro Reseller Plan',
      planNameBn: 'প্রো রিসেলার প্ল্যান',
      planExpiresAt: matchedUser?.planExpiresAt || null,
      createdAt: String(matchedUser?.createdAt || new Date().toISOString()),
      lastActiveAt: matchedUser?.createdAt || null,
      totalOrders: 0,
      completedOrders: 0,
      pendingOrders: 0,
      cancelledOrders: 0,
      returnedOrders: 0,
      gmvBdt: 0,
      grossSalesBdt: 0,
      netSalesBdt: 0,
      refundAmountBdt: 0,
      commissionEarnedBdt: 0,
      walletBalanceBdt: safeNumber(matchedUser?.walletBalanceBdt, 0),
      pendingSettlementBdt: safeNumber(matchedUser?.pendingSettlementBdt, 0),
      totalProductsListed: 0,
      activeProductsCount: 0,
      overallScore: null,
      performanceTier: 'INSUFFICIENT_DATA',
      rawUser: matchedUser || { uid: selectedResellerUid },
      rawStore: matchedStore || null,
    };
  }, [selectedResellerUid, directoryData.allRows, stores, users]);

  // ==========================================================================
  // 4. SELECTED RESELLER PERIOD ANALYTICS COMPUTATION
  // ==========================================================================
  const dateWindow = useMemo(
    () => resolveDateWindow(datePreset, customStartDate, customEndDate),
    [datePreset, customStartDate, customEndDate]
  );

  const allResellerOrders = useMemo(() => {
    if (!selectedResellerRow) return [];
    return orders.filter((ord) =>
      doesOrderBelongToReseller(ord, selectedResellerRow.uid, selectedResellerRow.storeSlug)
    );
  }, [orders, selectedResellerRow]);

  const currentPeriodOrders = useMemo(() => {
    return allResellerOrders.filter((ord) =>
      isTimestampInWindow(ord?.createdAt, dateWindow.startMs, dateWindow.endMs)
    );
  }, [allResellerOrders, dateWindow]);

  const previousPeriodOrders = useMemo(() => {
    if (dateWindow.prevStartMs === null || dateWindow.prevEndMs === null) return [];
    return allResellerOrders.filter((ord) =>
      isTimestampInWindow(ord?.createdAt, dateWindow.prevStartMs, dateWindow.prevEndMs)
    );
  }, [allResellerOrders, dateWindow]);

  const resellerOwnedProducts = useMemo(() => {
    if (!selectedResellerRow) return [];
    return resellerProducts.filter((p) =>
      doesProductBelongToReseller(p, selectedResellerRow.uid, selectedResellerRow.storeSlug)
    );
  }, [resellerProducts, selectedResellerRow]);

  const resellerWithdrawals = useMemo(() => {
    if (!selectedResellerRow) return [];
    return withdrawals.filter(
      (w) => String(w?.resellerUid || '') === String(selectedResellerRow.uid)
    );
  }, [withdrawals, selectedResellerRow]);

  const orderKpis = useMemo(
    () => computeResellerOrderKpis(currentPeriodOrders),
    [currentPeriodOrders]
  );

  const salesKpis = useMemo(
    () =>
      computeResellerSalesKpis(
        currentPeriodOrders,
        previousPeriodOrders,
        dateWindow.durationDays
      ),
    [currentPeriodOrders, previousPeriodOrders, dateWindow.durationDays]
  );

  const financialKpis = useMemo(
    () =>
      computeResellerFinancialKpis({
        resellerUser: selectedResellerRow?.rawUser,
        currentOrders: currentPeriodOrders,
        previousOrders: previousPeriodOrders,
        resellerProducts: resellerOwnedProducts,
        marketplaceProducts,
        withdrawals: resellerWithdrawals,
      }),
    [
      selectedResellerRow,
      currentPeriodOrders,
      previousPeriodOrders,
      resellerOwnedProducts,
      marketplaceProducts,
      resellerWithdrawals,
    ]
  );

  const productAnalytics = useMemo(() => {
    if (!selectedResellerRow) {
      return {
        products: [],
        rankings: {
          bestSelling: [],
          highestRevenue: [],
          highestProfit: [],
          mostReturned: [],
          mostCancelled: [],
          declining: [],
          zeroSales: [],
        },
      };
    }
    return computeResellerProductPerformance({
      resellerUid: selectedResellerRow.uid,
      resellerStoreSlug: selectedResellerRow.storeSlug,
      currentOrders: currentPeriodOrders,
      previousOrders: previousPeriodOrders,
      resellerProducts: resellerOwnedProducts,
      marketplaceProducts,
    });
  }, [
    selectedResellerRow,
    currentPeriodOrders,
    previousPeriodOrders,
    resellerOwnedProducts,
    marketplaceProducts,
  ]);

  const customerSummary = useMemo(
    () => computeResellerCustomerAnalytics(currentPeriodOrders, selectedYear),
    [currentPeriodOrders, selectedYear]
  );

  const yearlyReport = useMemo(() => {
    if (!selectedResellerRow) return null;
    return computeYearlyPerformance({
      resellerUid: selectedResellerRow.uid,
      resellerStoreSlug: selectedResellerRow.storeSlug,
      allResellerOrders,
      resellerProducts: resellerOwnedProducts,
      marketplaceProducts,
      selectedYear,
      comparisonYear,
    });
  }, [
    selectedResellerRow,
    allResellerOrders,
    resellerOwnedProducts,
    marketplaceProducts,
    selectedYear,
    comparisonYear,
  ]);

  const returnsReport = useMemo(
    () => computeReturnsAndCancellations(currentPeriodOrders, productAnalytics.products),
    [currentPeriodOrders, productAnalytics.products]
  );

  const scorecard = useMemo(
    () =>
      computePerformanceScorecard({
        orderKpis,
        salesKpis,
        customerSummary,
        activeProductsCount: selectedResellerRow?.activeProductsCount || 0,
        lastActiveAt: selectedResellerRow?.lastActiveAt || null,
        config: scorecardConfig,
      }),
    [orderKpis, salesKpis, customerSummary, selectedResellerRow, scorecardConfig]
  );

  const alerts = useMemo(
    () =>
      computePerformanceAlerts({
        resellerUser: selectedResellerRow?.rawUser,
        orderKpis,
        salesKpis,
        financialKpis,
        activeProductsCount: selectedResellerRow?.activeProductsCount || 0,
        lastActiveAt: selectedResellerRow?.lastActiveAt || null,
        scorecard,
        config: scorecardConfig,
      }),
    [
      selectedResellerRow,
      orderKpis,
      salesKpis,
      financialKpis,
      scorecard,
      scorecardConfig,
    ]
  );

  // ==========================================================================
  // 5. CSV DOWNLOAD TRIGGER
  // ==========================================================================
  const handleDownloadCsv = useCallback(
    (reportType: ResellerExportReportType) => {
      if (!canExportReports) return;
      const { filename, csvContent } = generateResellerAnalyticsCsv({
        reportType,
        resellerRow: selectedResellerRow,
        periodLabel: dateWindow.periodLabelEn,
        orderKpis,
        salesKpis,
        financialKpis,
        yearlyReport: yearlyReport || undefined,
        orders: currentPeriodOrders,
        products: productAnalytics.products,
        withdrawals: resellerWithdrawals,
        returnsReport,
        allResellers: directoryData.filteredRows,
      });

      const blob = new Blob([`\uFEFF${csvContent}`], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [
      canExportReports,
      selectedResellerRow,
      dateWindow.periodLabelEn,
      orderKpis,
      salesKpis,
      financialKpis,
      yearlyReport,
      currentPeriodOrders,
      productAnalytics.products,
      resellerWithdrawals,
      returnsReport,
      directoryData.filteredRows,
    ]
  );

  // ==========================================================================
  // 6. UI BADGE HELPERS
  // ==========================================================================
  const renderTierBadge = (tier: PerformanceTier, score: number | null) => {
    const map: Record<
      PerformanceTier,
      { bg: string; labelEn: string; labelBn: string }
    > = {
      EXCELLENT: {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        labelEn: 'Excellent',
        labelBn: 'চমৎকার',
      },
      GOOD: {
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        labelEn: 'Good',
        labelBn: 'ভালো',
      },
      AVERAGE: {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        labelEn: 'Average',
        labelBn: 'মাঝারি',
      },
      NEEDS_ATTENTION: {
        bg: 'bg-red-50 text-red-700 border-red-200',
        labelEn: 'Needs Attention',
        labelBn: 'নজরদারি প্রয়োজন',
      },
      INSUFFICIENT_DATA: {
        bg: 'bg-slate-100 text-slate-600 border-slate-200',
        labelEn: 'Insufficient Data',
        labelBn: 'পর্যাপ্ত ডেটা নেই',
      },
    };
    const cfg = map[tier] || map.INSUFFICIENT_DATA;
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border whitespace-nowrap ${cfg.bg}`}
      >
        <span>{lang === 'bn' ? cfg.labelBn : cfg.labelEn}</span>
        {score !== null && <span className="font-mono">({score}/100)</span>}
      </span>
    );
  };

  const renderStatusBadge = (status: string) => {
    const st = String(status || 'APPROVED').toUpperCase();
    const styles =
      st === 'APPROVED' || st === 'LIVE' || st === 'DELIVERED' || st === 'PAID'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : st === 'PENDING' || st === 'PROCESSING' || st === 'CONFIRMED'
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : st === 'SUSPENDED' || st === 'CANCELLED' || st === 'REJECTED' || st === 'RETURNED'
            ? 'bg-red-50 text-red-700 border-red-200'
            : 'bg-slate-100 text-slate-700 border-slate-200';
    return (
      <span
        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase whitespace-nowrap ${styles}`}
      >
        {st}
      </span>
    );
  };

  // ==========================================================================
  // VIEW MODE 1: RESELLER DIRECTORY & OVERVIEW PAGE (WHEN NO RESELLER SELECTED)
  // ==========================================================================
  if (!selectedResellerRow) {
    return (
      <div
        className="space-y-5 pb-12"
        data-testid="admin-reseller-performance-directory"
      >
        {/* Top Page Header Card (Clean, No Extra Subtitles) */}
        <div className="bg-white rounded-2xl border border-slate-200 px-6 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            {lang === 'bn'
              ? 'রিসেলার পারফরম্যান্স ও অ্যানালিটিক্স সেন্টার'
              : 'Reseller Performance & Analytics Center'}
          </h1>

          {canExportReports && (
            <button
              type="button"
              onClick={() => handleDownloadCsv('ALL_RESELLERS_COMPARISON')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {lang === 'bn' ? 'সকল রিসেলার CSV ডাউনলোড' : 'Export All Resellers CSV'}
              </span>
            </button>
          )}
        </div>

        {/* Directory Executive KPI Cards (Clean, No Subtitles) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{lang === 'bn' ? 'মোট রিসেলার' : 'Total Resellers'}</span>
              <Users className="w-4 h-4 text-purple-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 font-mono">
              {directoryData.summaryTotals.totalResellers}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{lang === 'bn' ? 'মোট অর্ডার' : 'Total Orders'}</span>
              <ShoppingBag className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 font-mono">
              {directoryData.summaryTotals.totalAttributedOrders}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{lang === 'bn' ? 'নিট সেলস (Net Sales)' : 'Total Net Sales'}</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-emerald-700 font-mono">
              {canViewFinancialData
                ? formatBdt(directoryData.summaryTotals.totalAttributedNetSalesBdt)
                : 'Restricted'}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{lang === 'bn' ? 'মোট রিসেলার কমিশন' : 'Total Commission'}</span>
              <Landmark className="w-4 h-4 text-purple-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-purple-700 font-mono">
              {canViewFinancialData
                ? formatBdt(directoryData.summaryTotals.totalCommissionEarnedBdt)
                : 'Restricted'}
            </div>
          </div>
        </div>

        {/* Search & Multi-Filter Control Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => {
                  setDirSearch(e.target.value);
                  setDirPage(1);
                }}
                placeholder={
                  lang === 'bn'
                    ? 'রিসেলার নাম, আইডি, স্টোর, ইমেইল বা ফোন...'
                    : 'Search reseller, ID, store, email or phone...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-purple-600"
              />
            </div>

            <select
              value={dirStatus}
              onChange={(e) => {
                setDirStatus(e.target.value);
                setDirPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              value={dirPlan}
              onChange={(e) => {
                setDirPlan(e.target.value);
                setDirPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white font-semibold"
            >
              <option value="ALL">All Plans</option>
              {plans.map((pl: any) => (
                <option key={pl.id} value={pl.id}>
                  {lang === 'bn' ? pl.nameBn || pl.nameEn : pl.nameEn}
                </option>
              ))}
            </select>

            <select
              value={dirTier}
              onChange={(e) => {
                setDirTier(e.target.value);
                setDirPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white font-semibold"
            >
              <option value="ALL">All Performance Tiers</option>
              <option value="EXCELLENT">Excellent</option>
              <option value="GOOD">Good</option>
              <option value="AVERAGE">Average</option>
              <option value="NEEDS_ATTENTION">Needs Attention</option>
            </select>

            <select
              value={dirSortBy}
              onChange={(e) => setDirSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white font-semibold"
            >
              <option value="NET_SALES_DESC">Sort: Net Sales</option>
              <option value="ORDERS_DESC">Sort: Total Orders</option>
              <option value="COMMISSION_DESC">Sort: Commission</option>
              <option value="SCORE_DESC">Sort: Score</option>
              <option value="NEWEST">Sort: Newest</option>
            </select>
          </div>
        </div>

        {/* Reseller Directory Table Card (Cleanly Arranged Columns, No Clutter) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-auto">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-3 whitespace-nowrap">Reseller & ID</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Store Name</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Contact & Activity</th>
                  <th className="py-2.5 px-2.5 text-center whitespace-nowrap">Orders Completed</th>
                  <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Net Sales</th>
                  <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Refunds</th>
                  <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Commission</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-xs">
                {directoryData.paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      {lang === 'bn'
                        ? 'কোনো রিসেলার খুঁজে পাওয়া যায়নি'
                        : 'No matching resellers found'}
                    </td>
                  </tr>
                ) : (
                  directoryData.paginatedRows.map((row) => (
                    <tr
                      key={row.uid}
                      onClick={() => {
                        setActiveSubTab('OVERVIEW');
                        onSelectResellerUid(row.uid);
                      }}
                      className="hover:bg-purple-50/40 transition-colors cursor-pointer group align-middle"
                    >
                      {/* 1. Reseller & ID */}
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-xs shrink-0 border border-purple-200">
                            {row.fullName.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0 max-w-[155px]">
                            <div className="font-bold text-slate-900 group-hover:text-purple-700 truncate">
                              {row.fullName}
                            </div>
                            <div
                              className="text-[10px] font-mono text-slate-500 truncate"
                              title={row.uid}
                            >
                              ID: {row.uid}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Store Name */}
                      <td className="py-2.5 px-2.5">
                        <div className="font-bold text-slate-800 truncate max-w-[140px]">
                          {row.storeName}
                        </div>
                        <div className="text-[10px] font-mono text-indigo-600 truncate max-w-[140px]">
                          /store/{row.storeSlug || 'main'}
                        </div>
                      </td>

                      {/* 3. Contact & Activity */}
                      <td className="py-2.5 px-2.5">
                        <div className="font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                          {canViewUnmaskedCustomerData ? row.phone : row.maskedPhone}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[145px]">
                          {canViewUnmaskedCustomerData ? row.email : row.maskedEmail}
                        </div>
                      </td>

                      {/* 4. Orders Completed */}
                      <td className="py-2.5 px-2.5 text-center font-mono whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs">
                          {row.completedOrders} / {row.totalOrders}
                        </span>
                      </td>

                      {/* 5. Net Sales */}
                      <td className="py-2.5 px-2.5 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {canViewFinancialData ? formatBdt(row.netSalesBdt) : '—'}
                      </td>

                      {/* 6. Refunds */}
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-rose-600 whitespace-nowrap">
                        {row.refundAmountBdt > 0 ? formatBdt(row.refundAmountBdt) : '৳0'}
                      </td>

                      {/* 7. Commission */}
                      <td className="py-2.5 px-2.5 text-right font-mono font-bold text-purple-700 whitespace-nowrap">
                        {canViewFinancialData ? formatBdt(row.commissionEarnedBdt) : '—'}
                      </td>

                      {/* 8. Action */}
                      <td
                        className="py-2.5 px-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSubTab('OVERVIEW');
                            onSelectResellerUid(row.uid);
                          }}
                          data-testid={`open-reseller-analytics-${row.uid}`}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
                        >
                          <BarChart3 className="w-3 h-3" />
                          <span>{lang === 'bn' ? 'ভিউ' : 'View'}</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Page <strong>{directoryData.currentPage}</strong> of{' '}
              <strong>{directoryData.totalPages}</strong> ({directoryData.totalCount} resellers)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={directoryData.currentPage <= 1}
                onClick={() => setDirPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={directoryData.currentPage >= directoryData.totalPages}
                onClick={() => setDirPage((p) => Math.min(directoryData.totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 font-semibold flex items-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW MODE 2: FULL-PAGE INDIVIDUAL RESELLER PERFORMANCE & ANALYTICS CENTER
  // ==========================================================================
  const filteredProductsList = (() => {
    let base = productAnalytics.products;
    if (productRankFilter === 'BEST_SELLING') base = productAnalytics.rankings.bestSelling;
    else if (productRankFilter === 'HIGHEST_REVENUE')
      base = productAnalytics.rankings.highestRevenue;
    else if (productRankFilter === 'HIGHEST_PROFIT')
      base = productAnalytics.rankings.highestProfit;
    else if (productRankFilter === 'MOST_RETURNED')
      base = productAnalytics.rankings.mostReturned;
    else if (productRankFilter === 'MOST_CANCELLED')
      base = productAnalytics.rankings.mostCancelled;
    else if (productRankFilter === 'DECLINING') base = productAnalytics.rankings.declining;
    else if (productRankFilter === 'ZERO_SALES') base = productAnalytics.rankings.zeroSales;

    return base.filter((p) => {
      if (productCategoryFilter !== 'ALL' && p.category !== productCategoryFilter) return false;
      if (productSearch.trim()) {
        const q = productSearch.trim().toLowerCase();
        if (
          !p.title.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.productId.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  })();

  const availableProductCategories = Array.from(
    new Set(productAnalytics.products.map((p) => p.category))
  );

  const filteredResellerOrders = currentPeriodOrders.filter((ord) => {
    const st = classifyOrderStatus(ord);
    if (orderStatusFilter !== 'ALL') {
      if (orderStatusFilter === 'COMPLETED' && !st.isCompleted) return false;
      else if (orderStatusFilter === 'DELIVERED' && !st.isDelivered) return false;
      else if (
        orderStatusFilter === 'PENDING' &&
        !st.isPending &&
        !st.isConfirmed &&
        !st.isProcessing &&
        !st.isShipped
      )
        return false;
      else if (orderStatusFilter === 'CANCELLED' && !st.isCancelled) return false;
      else if (orderStatusFilter === 'RETURNED' && !st.isReturned) return false;
      else if (orderStatusFilter === 'REFUNDED' && !st.isRefunded) return false;
    }
    if (
      orderPaymentFilter !== 'ALL' &&
      String(ord?.paymentStatus || '').toUpperCase() !== orderPaymentFilter
    ) {
      return false;
    }
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      const hay = `${ord?.orderNumber || ''} ${ord?.id || ''} ${ord?.customerName || ''} ${ord?.customerPhone || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const ordersPerPage = 12;
  const totalOrderPages = Math.max(1, Math.ceil(filteredResellerOrders.length / ordersPerPage));
  const pagedResellerOrders = filteredResellerOrders.slice(
    (orderPage - 1) * ordersPerPage,
    orderPage * ordersPerPage
  );

  // Sub-tabs WITHOUT Activity Timeline (removed per user instruction)
  const subNavTabs: Array<{
    id: ResellerDetailSubTab;
    labelEn: string;
    labelBn: string;
    icon: any;
    badge?: string | number;
  }> = [
    { id: 'OVERVIEW', labelEn: 'Overview & KPIs', labelBn: 'ড্যাশবোর্ড ও KPI', icon: BarChart3 },
    {
      id: 'YEARLY',
      labelEn: 'Yearly Analytics',
      labelBn: 'বাৎসরিক রিপোর্ট',
      icon: Calendar,
      badge: `${selectedYear}`,
    },
    {
      id: 'PRODUCTS',
      labelEn: 'Products',
      labelBn: 'প্রোডাক্ট পারফরম্যান্স',
      icon: Package,
      badge: productAnalytics.products.length,
    },
    {
      id: 'ORDERS',
      labelEn: 'Orders',
      labelBn: 'অর্ডার হিস্ট্রি',
      icon: ShoppingBag,
      badge: currentPeriodOrders.length,
    },
    {
      id: 'CUSTOMERS',
      labelEn: 'Customers',
      labelBn: 'কাস্টমার পারফরম্যান্স',
      icon: Users,
      badge: customerSummary.uniqueCustomers,
    },
    {
      id: 'FINANCE',
      labelEn: 'Commission & Wallet',
      labelBn: 'কমিশন ও ওয়ালেট',
      icon: Landmark,
    },
    {
      id: 'RETURNS',
      labelEn: 'Returns & Refunds',
      labelBn: 'রিটার্ন ও রিফান্ড',
      icon: RotateCcw,
      badge: returnsReport.totalCancelledOrReturnedDistinctOrders,
    },
    {
      id: 'EXPORTS',
      labelEn: 'Exports',
      labelBn: 'রিপোর্ট ডাউনলোড',
      icon: FileSpreadsheet,
    },
  ];

  return (
    <div
      className="space-y-5 pb-14"
      data-testid="admin-reseller-performance-detail"
    >
      {/* ====================================================================
          CLEAN RESELLER IDENTITY & TOP CONTROLS CARD
      ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        {/* Top Row: Icon-Only Back Button + Reseller Name/Score + One-Line Visit Store & Download Summary CSV */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            {/* Icon-Only Back Button (No "Back to Reseller Directory" text, no "Switch Reseller" dropdown) */}
            <button
              type="button"
              onClick={() => onSelectResellerUid(null)}
              data-testid="back-to-reseller-directory-btn"
              title={lang === 'bn' ? 'রিসেলার তালিকায় ফিরুন' : 'Back to Reseller Directory'}
              aria-label="Back to Reseller Directory"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 flex items-center justify-center cursor-pointer transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white font-black text-base flex items-center justify-center shrink-0">
              {selectedResellerRow.fullName.slice(0, 1).toUpperCase()}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                  {selectedResellerRow.fullName}
                </h1>
                {renderStatusBadge(selectedResellerRow.accountStatus)}
                {renderTierBadge(scorecard.tier, scorecard.overallScore)}
              </div>

              {/* Clean Single-Row Identity Metadata: UID, Store Name, Email, Phone */}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleCopyText(selectedResellerRow.uid)}
                  className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-purple-50 text-slate-700 font-mono text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border border-slate-200"
                >
                  <span>UID: {selectedResellerRow.uid}</span>
                  {copiedId === selectedResellerRow.uid && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  )}
                </button>

                <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-semibold text-[11px] inline-flex items-center gap-1">
                  <Store className="w-3 h-3 text-purple-600" />
                  <span>{selectedResellerRow.storeName}</span>
                </span>

                <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-700 border border-slate-200 text-[11px] inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>
                    {canViewUnmaskedCustomerData
                      ? selectedResellerRow.email
                      : selectedResellerRow.maskedEmail}
                  </span>
                </span>

                <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-700 border border-slate-200 font-mono text-[11px] inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>
                    {canViewUnmaskedCustomerData
                      ? selectedResellerRow.phone
                      : selectedResellerRow.maskedPhone}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Visit Store & Download Summary CSV strictly on ONE line */}
          <div className="flex items-center gap-2 flex-nowrap shrink-0">
            {selectedResellerRow.storeSlug && (
              <button
                type="button"
                onClick={() => onOpenStorefront(selectedResellerRow.storeSlug)}
                className="px-3 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
              >
                <Store className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span>{lang === 'bn' ? 'ভিউ স্টোর' : 'Visit Store'}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </button>
            )}

            {canExportReports && (
              <button
                type="button"
                onClick={() => handleDownloadCsv('FULL_SUMMARY')}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-2xs transition"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'bn' ? 'ডাউনলোড সামারি CSV' : 'Download Summary CSV'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Clean 7-Item Key Summary Strip: Reseller ID, Store Name, Contact & Activity, Completed Orders, Net Sales, Refunds, Commission */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-3 border-t border-slate-100">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase text-slate-400">Reseller ID</div>
            <div className="text-xs font-bold font-mono text-slate-900 truncate mt-0.5">
              {selectedResellerRow.uid}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase text-slate-400">Store Name</div>
            <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
              {selectedResellerRow.storeName}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase text-slate-400">
              Contact & Activity
            </div>
            <div className="text-xs font-bold font-mono text-slate-800 truncate mt-0.5">
              {canViewUnmaskedCustomerData
                ? selectedResellerRow.phone
                : selectedResellerRow.maskedPhone}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
            <div className="text-[10px] font-bold uppercase text-emerald-700">
              {lang === 'bn' ? 'অর্ডার কমপ্লিট' : 'Orders Completed'}
            </div>
            <div className="text-sm font-extrabold font-mono text-emerald-800 mt-0.5">
              {orderKpis.completedOrders} / {orderKpis.totalOrders}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
            <div className="text-[10px] font-bold uppercase text-emerald-700">Net Sales</div>
            <div className="text-sm font-extrabold font-mono text-emerald-700 mt-0.5">
              {canViewFinancialData ? formatBdt(salesKpis.netSalesBdt) : '—'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-200">
            <div className="text-[10px] font-bold uppercase text-rose-700">Refunds</div>
            <div className="text-sm font-extrabold font-mono text-rose-600 mt-0.5">
              {formatBdt(salesKpis.refundAmountBdt)}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <div className="text-[10px] font-bold uppercase text-purple-700">Commission</div>
            <div className="text-sm font-extrabold font-mono text-purple-700 mt-0.5">
              {canViewFinancialData
                ? formatBdt(financialKpis.netResellerEarningsBdt)
                : '—'}
            </div>
          </div>
        </div>

        {/* Streamlined Date Range Bar (Only All Time, Today, Last Month, This Year, Custom Range) + Sub-Tabs */}
        <div
          className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5"
          data-testid="reseller-key-summary-strip"
        >
          {/* Sub-Navigation Module Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {subNavTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  data-testid={`reseller-perf-subtab-${tab.id.toLowerCase()}`}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Simplified Date Range Selector (5 Essential Presets) */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'ALL', label: lang === 'bn' ? 'অল টাইম' : 'All Time' },
                { id: 'TODAY', label: lang === 'bn' ? 'টুডে' : 'Today' },
                { id: 'LAST_MONTH', label: lang === 'bn' ? 'লাস্ট মান্থ' : 'Last Month' },
                { id: 'THIS_YEAR', label: lang === 'bn' ? 'দিস ইয়ার' : 'This Year' },
                { id: 'CUSTOM', label: lang === 'bn' ? 'কাস্টম রেঞ্জ' : 'Custom Range' },
              ] as Array<{ id: ResellerAnalyticsDatePreset; label: string }>
            ).map((preset) => {
              const active = datePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`date-preset-${preset.id.toLowerCase()}`}
                  onClick={() => {
                    setDatePreset(preset.id);
                    setOrderPage(1);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-purple-600 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {datePreset === 'CUSTOM' && (
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-xs">
            <span className="font-semibold text-slate-600">From:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 bg-white"
            />
            <span className="font-semibold text-slate-600">To:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 bg-white"
            />
          </div>
        )}
      </div>

      {/* ====================================================================
          SUB-TAB 1: OVERVIEW (CLEAN KPI CARDS + SCORECARD, NO SUBTITLES)
      ==================================================================== */}
      {activeSubTab === 'OVERVIEW' && (
        <div className="space-y-5">
          {/* Sales KPIs Card (No Subtitles) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'bn' ? 'সেলস ও রেভিনিউ' : 'Sales & Revenue'}</span>
              </h2>
              <span className="text-xs font-mono font-bold text-emerald-700">
                {salesKpis.salesGrowth.labelEn}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold text-slate-500">GMV</div>
                <div className="mt-1 text-lg font-bold text-slate-900 font-mono">
                  {canViewFinancialData ? formatBdt(salesKpis.gmvBdt) : '—'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold text-slate-500">Gross Sales</div>
                <div className="mt-1 text-lg font-bold text-slate-900 font-mono">
                  {canViewFinancialData ? formatBdt(salesKpis.grossSalesBdt) : '—'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50">
                <div className="text-[11px] font-bold text-emerald-800">Net Sales</div>
                <div className="mt-1 text-lg font-bold text-emerald-700 font-mono">
                  {canViewFinancialData ? formatBdt(salesKpis.netSalesBdt) : '—'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40">
                <div className="text-[11px] font-bold text-rose-700">Refunds</div>
                <div className="mt-1 text-lg font-bold text-rose-600 font-mono">
                  {formatBdt(salesKpis.refundAmountBdt)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="text-[11px] font-semibold text-slate-500">Avg Order (AOV)</div>
                <div className="mt-1 text-lg font-bold text-slate-900 font-mono">
                  {canViewFinancialData ? formatBdt(salesKpis.averageOrderValueBdt) : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Order KPIs Card (No Subtitles) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-600" />
                <span>{lang === 'bn' ? 'অর্ডার স্ট্যাটাস সামারি' : 'Order Summary'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveSubTab('ORDERS')}
                className="text-xs font-bold text-purple-700 hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সকল অর্ডার →' : 'All Orders →'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Orders', val: orderKpis.totalOrders, tone: 'text-slate-900' },
                { label: 'Completed', val: orderKpis.completedOrders, tone: 'text-emerald-700' },
                { label: 'Delivered', val: orderKpis.deliveredOrders, tone: 'text-emerald-600' },
                { label: 'Pending', val: orderKpis.pendingOrders, tone: 'text-amber-700' },
                { label: 'Processing', val: orderKpis.processingOrders, tone: 'text-indigo-700' },
                { label: 'Shipped', val: orderKpis.shippedOrders, tone: 'text-purple-700' },
                { label: 'Cancelled', val: orderKpis.cancelledOrders, tone: 'text-red-600' },
                { label: 'Returned', val: orderKpis.returnedOrders, tone: 'text-rose-600' },
                { label: 'Refunded', val: orderKpis.refundedOrders, tone: 'text-orange-600' },
                {
                  label: 'Fulfillment %',
                  val: `${orderKpis.fulfillmentRatePercent}%`,
                  tone: 'text-emerald-700',
                },
                {
                  label: 'Cancel %',
                  val: `${orderKpis.cancellationRatePercent}%`,
                  tone: 'text-red-600',
                },
                {
                  label: 'Return %',
                  val: `${orderKpis.returnRatePercent}%`,
                  tone: 'text-rose-600',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3 rounded-xl border border-slate-200/90 bg-slate-50/40"
                >
                  <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
                  <div className={`mt-1 text-base font-bold font-mono ${item.tone}`}>
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Financial, Profit, Commission & Wallet KPIs (No Subtitles) */}
          {canViewFinancialData && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-purple-600" />
                  <span>
                    {lang === 'bn' ? 'কমিশন, প্রফিট ও ওয়ালেট' : 'Commission, Profit & Wallet'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('FINANCE')}
                  className="text-xs font-bold text-purple-700 hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'ওয়ালেট লেজার →' : 'Wallet Ledger →'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold text-slate-500">Product Cost</div>
                  <div className="mt-1 text-base font-bold text-slate-900 font-mono">
                    {financialKpis.totalProductCostBdt !== null
                      ? formatBdt(financialKpis.totalProductCostBdt)
                      : 'N/A'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-purple-200 bg-purple-50/40">
                  <div className="text-[11px] font-bold text-purple-800">Commission Earned</div>
                  <div className="mt-1 text-base font-bold text-purple-700 font-mono">
                    {formatBdt(financialKpis.netResellerEarningsBdt)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <div className="text-[11px] font-bold text-emerald-800">Commission Paid</div>
                  <div className="mt-1 text-base font-bold text-emerald-700 font-mono">
                    {formatBdt(financialKpis.commissionPaidBdt)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40">
                  <div className="text-[11px] font-bold text-amber-800">Pending Commission</div>
                  <div className="mt-1 text-base font-bold text-amber-700 font-mono">
                    {formatBdt(financialKpis.commissionPendingBdt)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] font-semibold text-slate-500">Platform Fee</div>
                  <div className="mt-1 text-base font-bold text-slate-900 font-mono">
                    {formatBdt(financialKpis.platformCommissionFeeBdt)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <div className="text-[11px] font-bold text-emerald-800">Wallet Balance</div>
                  <div className="mt-1 text-base font-bold text-emerald-700 font-mono">
                    {formatBdt(financialKpis.currentWalletBalanceBdt)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Performance Scorecard (Clean, No Extra Subtitles) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-600" />
                <span>{lang === 'bn' ? 'পারফরম্যান্স স্কোরকার্ড' : 'Performance Scorecard'}</span>
              </h2>

              <div className="flex items-center gap-2">
                {renderTierBadge(scorecard.tier, scorecard.overallScore)}
                <button
                  type="button"
                  onClick={() => setShowScorecardSettings(!showScorecardSettings)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-purple-600" />
                  <span>{showScorecardSettings ? 'Close' : 'Thresholds'}</span>
                </button>
              </div>
            </div>

            {showScorecardSettings && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Min Orders for Score:
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={scorecardConfig.minOrdersForScore}
                    onChange={(e) =>
                      setScorecardConfig((prev) => ({
                        ...prev,
                        minOrdersForScore: Math.max(1, Number(e.target.value)),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Max Cancellation Alert (%):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={scorecardConfig.alertThresholds.maxCancellationRatePercent}
                    onChange={(e) =>
                      setScorecardConfig((prev) => ({
                        ...prev,
                        alertThresholds: {
                          ...prev.alertThresholds,
                          maxCancellationRatePercent: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Max Return Alert (%):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={scorecardConfig.alertThresholds.maxReturnRatePercent}
                    onChange={(e) =>
                      setScorecardConfig((prev) => ({
                        ...prev,
                        alertThresholds: {
                          ...prev.alertThresholds,
                          maxReturnRatePercent: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setScorecardConfig(DEFAULT_RESELLER_SCORECARD_CONFIG)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {scorecard.categories.map((cat) => {
                const barColor =
                  cat.status === 'EXCELLENT'
                    ? 'bg-emerald-600'
                    : cat.status === 'GOOD'
                      ? 'bg-blue-600'
                      : cat.status === 'AVERAGE'
                        ? 'bg-amber-500'
                        : cat.status === 'NEEDS_ATTENTION'
                          ? 'bg-red-600'
                          : 'bg-slate-300';
                return (
                  <div
                    key={cat.key}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 truncate">
                        {lang === 'bn' ? cat.labelBn : cat.labelEn}
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {cat.score !== null ? `${cat.score}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${cat.score !== null ? cat.score : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 2: YEARLY PERFORMANCE ANALYTICS (CLEAN, NO SUBTITLES)
      ==================================================================== */}
      {activeSubTab === 'YEARLY' && yearlyReport && (
        <div className="space-y-5" data-testid="reseller-yearly-analytics-section">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn'
                ? `বাৎসরিক রিপোর্ট (${yearlyReport.selectedYear} বনাম ${yearlyReport.comparisonYear})`
                : `Yearly Analytics (${yearlyReport.selectedYear} vs ${yearlyReport.comparisonYear})`}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedYear}
                onChange={(e) => {
                  const yr = Number(e.target.value);
                  setSelectedYear(yr);
                  setComparisonYear(yr - 1);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                {yearlyReport.availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Year: {yr}
                  </option>
                ))}
              </select>

              <select
                value={comparisonYear}
                onChange={(e) => setComparisonYear(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                {yearlyReport.availableYears
                  .filter((y) => y !== selectedYear)
                  .map((yr) => (
                    <option key={yr} value={yr}>
                      vs {yr}
                    </option>
                  ))}
              </select>

              {canExportReports && (
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('YEARLY_REPORT')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export {selectedYear} CSV</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Total Orders</div>
              <div className="mt-1 text-lg font-bold text-slate-900 font-mono">
                {yearlyReport.annualTotalOrders}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Completed</div>
              <div className="mt-1 text-lg font-bold text-emerald-700 font-mono">
                {yearlyReport.annualCompletedOrders}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Net Sales</div>
              <div className="mt-1 text-lg font-bold text-emerald-700 font-mono">
                {formatBdt(yearlyReport.annualNetSalesBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Commission</div>
              <div className="mt-1 text-lg font-bold text-purple-700 font-mono">
                {formatBdt(yearlyReport.annualResellerProfitBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Refunds</div>
              <div className="mt-1 text-lg font-bold text-red-600 font-mono">
                {formatBdt(yearlyReport.annualRefundBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Customers</div>
              <div className="mt-1 text-lg font-bold text-slate-900 font-mono">
                {yearlyReport.annualUniqueCustomers}
              </div>
            </div>
          </div>

          {/* 12-Month Detailed Financial & Order Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Month</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                    <th className="py-3 px-4 text-right">Completed</th>
                    <th className="py-3 px-4 text-right">Canc / Ret</th>
                    <th className="py-3 px-4 text-right">{selectedYear} Net Sales</th>
                    <th className="py-3 px-4 text-right">{comparisonYear} Net Sales</th>
                    <th className="py-3 px-4 text-right">Commission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 font-mono">
                  {yearlyReport.monthlySeries.map((m) => (
                    <tr key={m.monthIndex} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 font-sans font-bold text-slate-900">
                        {lang === 'bn' ? m.monthShortBn : m.monthShortEn} {selectedYear}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-slate-800">
                        {m.totalOrders}
                      </td>
                      <td className="py-2.5 px-4 text-right text-emerald-700 font-bold">
                        {m.completedOrders}
                      </td>
                      <td className="py-2.5 px-4 text-right text-red-600">
                        {m.cancelledOrders} / {m.returnedOrders}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                        {formatBdt(m.netSalesBdt)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-500">
                        {formatBdt(m.comparisonNetSalesBdt)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-purple-700">
                        {formatBdt(m.resellerProfitBdt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 3: PRODUCT PERFORMANCE ANALYTICS
      ==================================================================== */}
      {activeSubTab === 'PRODUCTS' && (
        <div className="space-y-5" data-testid="reseller-product-analytics-section">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: `All (${productAnalytics.products.length})` },
                  {
                    id: 'BEST_SELLING',
                    label: `Best-Selling (${productAnalytics.rankings.bestSelling.length})`,
                  },
                  {
                    id: 'HIGHEST_REVENUE',
                    label: `Top Revenue (${productAnalytics.rankings.highestRevenue.length})`,
                  },
                  {
                    id: 'HIGHEST_PROFIT',
                    label: `Top Profit (${productAnalytics.rankings.highestProfit.length})`,
                  },
                  {
                    id: 'MOST_RETURNED',
                    label: `Returned (${productAnalytics.rankings.mostReturned.length})`,
                  },
                  {
                    id: 'ZERO_SALES',
                    label: `Zero-Sales (${productAnalytics.rankings.zeroSales.length})`,
                  },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setProductRankFilter(pill.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                      productRankFilter === pill.id
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {canExportReports && (
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('PRODUCT_PERFORMANCE')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product name, SKU, or ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
              >
                <option value="ALL">All Categories</option>
                {availableProductCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Product & SKU</th>
                    <th className="py-3 px-4">Category & Stock</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4 text-right">Units Sold</th>
                    <th className="py-3 px-4 text-right">Net Sales</th>
                    <th className="py-3 px-4 text-right">Profit</th>
                    <th className="py-3 px-4">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {filteredProductsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No products match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProductsList.map((prod) => (
                      <tr key={prod.productId} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <ProductVisual
                              title={prod.title}
                              category={prod.category}
                              imageUrl={prod.imageUrl}
                              className="w-9 h-9 rounded-lg border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate max-w-[200px]">
                                {prod.title}
                              </div>
                              <div className="text-[10px] font-mono text-slate-500">
                                SKU: {prod.sku}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{prod.category}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            Stock: {prod.stockQty}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          {formatBdt(prod.sellingPriceBdt)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          {prod.unitsSold}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                          {formatBdt(prod.netSalesBdt)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-purple-700">
                          {formatBdt(prod.profitContributionBdt)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              prod.salesTrend === 'GROWING' || prod.salesTrend === 'NEW'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : prod.salesTrend === 'DECLINING'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {prod.salesTrend}
                          </span>
                          {onOpenProductPerformance && !prod.productId.startsWith('ord_item_') && (
                            <button
                              type="button"
                              onClick={() => onOpenProductPerformance(prod.productId, 'RESELLER')}
                              className="block mt-1 text-[10px] font-bold text-purple-700 hover:underline cursor-pointer"
                            >
                              Insights →
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 4: ORDER ANALYTICS & ORDER HISTORY
      ==================================================================== */}
      {activeSubTab === 'ORDERS' && (
        <div className="space-y-5" data-testid="reseller-order-analytics-section">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => {
                  setOrderSearch(e.target.value);
                  setOrderPage(1);
                }}
                placeholder="Search Order ID, Customer Name, Phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => {
                setOrderStatusFilter(e.target.value);
                setOrderPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              <option value="ALL">All Order Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="DELIVERED">Delivered</option>
              <option value="PENDING">Pending / Processing</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="RETURNED">Returned</option>
            </select>
            <select
              value={orderPaymentFilter}
              onChange={(e) => {
                setOrderPaymentFilter(e.target.value);
                setOrderPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              <option value="ALL">All Payments</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid / COD</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Order ID & Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4 text-right">Order Total</th>
                    <th className="py-3 px-4 text-right">Commission</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {pagedResellerOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No orders found.
                      </td>
                    </tr>
                  ) : (
                    pagedResellerOrders.map((ord) => {
                      const items = parseOrderItemsSnapshot(ord?.itemsSnapshotJson);
                      const firstItem = items[0] || {
                        title: ord?.productTitle || 'Ordered Product',
                        quantity: 1,
                      };
                      const ordNo = String(ord?.orderNumber || ord?.id || '');
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleCopyText(ordNo)}
                              className="font-mono text-xs font-bold text-indigo-700 hover:underline whitespace-nowrap cursor-pointer block"
                            >
                              #{ordNo}
                            </button>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              {ord.createdAt ? new Date(ord.createdAt).toLocaleString() : 'N/A'}
                            </div>
                          </td>

                          <td className="py-2.5 px-4">
                            <div className="font-bold text-slate-900">
                              {ord.customerName || 'Guest'}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {unmaskCustomerContacts && canViewUnmaskedCustomerData
                                ? ord.customerPhone || 'N/A'
                                : `${String(ord.customerPhone || '').slice(0, 4)}****`}
                            </div>
                          </td>

                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <ProductVisual
                                title={firstItem.title || 'Item'}
                                category={firstItem.category || 'General'}
                                imageUrl={firstItem.imageUrl || ''}
                                className="w-7 h-7 rounded-md border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-800 truncate max-w-[150px]">
                                  {firstItem.title || 'Ordered Product'}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  {firstItem.quantity || 1}×
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                            {formatBdt(safeNumber(ord.totalAmountBdt, 0))}
                          </td>

                          <td className="py-2.5 px-4 text-right font-mono font-bold text-purple-700">
                            +{formatBdt(safeNumber(ord.totalResellerProfitBdt, 0))}
                          </td>

                          <td className="py-2.5 px-4">{renderStatusBadge(ord.orderStatus)}</td>

                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectedOrderModal(ord)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span>
                Page <strong>{orderPage}</strong> of <strong>{totalOrderPages}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={orderPage <= 1}
                  onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={orderPage >= totalOrderPages}
                  onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 5: CUSTOMERS & RETENTION ANALYTICS
      ==================================================================== */}
      {activeSubTab === 'CUSTOMERS' && (
        <div className="space-y-5" data-testid="reseller-customer-analytics-section">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Unique Customers</div>
              <div className="mt-1 text-xl font-bold text-slate-900 font-mono">
                {customerSummary.uniqueCustomers}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">New Customers</div>
              <div className="mt-1 text-xl font-bold text-blue-700 font-mono">
                {customerSummary.newCustomers}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Returning</div>
              <div className="mt-1 text-xl font-bold text-emerald-700 font-mono">
                {customerSummary.returningCustomers}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Repeat Rate</div>
              <div className="mt-1 text-xl font-bold text-purple-700 font-mono">
                {customerSummary.repeatPurchaseRatePercent}%
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Avg Spend</div>
              <div className="mt-1 text-xl font-bold text-slate-900 font-mono">
                {formatBdt(customerSummary.averageCustomerSpendBdt)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Top Customers</h3>
              {canViewUnmaskedCustomerData && (
                <button
                  type="button"
                  onClick={() => setUnmaskCustomerContacts((v) => !v)}
                  className="px-3 py-1 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {unmaskCustomerContacts ? 'Mask Contact' : 'Show Full Contact'}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                    <th className="py-3 px-4 text-right">Net Spent</th>
                    <th className="py-3 px-4 text-right">AOV</th>
                    <th className="py-3 px-4">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {customerSummary.topCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No customers in this period.
                      </td>
                    </tr>
                  ) : (
                    customerSummary.topCustomers.map((c) => (
                      <tr key={c.customerKey} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-bold text-slate-900">{c.customerName}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {unmaskCustomerContacts && canViewUnmaskedCustomerData
                            ? c.customerPhone
                            : c.maskedPhone}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {c.orderCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                          {formatBdt(c.netSpentBdt)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono">
                          {formatBdt(c.averageOrderValueBdt)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              c.isReturning
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {c.isReturning ? 'RETURNING' : 'NEW'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 6: COMMISSION, WALLET & WITHDRAWALS
      ==================================================================== */}
      {activeSubTab === 'FINANCE' && (
        <div className="space-y-5" data-testid="reseller-finance-analytics-section">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Wallet Balance</div>
              <div className="mt-1 text-xl font-bold text-emerald-700 font-mono">
                {formatBdt(financialKpis.currentWalletBalanceBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Commission Earned</div>
              <div className="mt-1 text-xl font-bold text-purple-700 font-mono">
                {formatBdt(financialKpis.resellerCommissionEarnedBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Disbursed Payouts</div>
              <div className="mt-1 text-xl font-bold text-slate-900 font-mono">
                {formatBdt(financialKpis.completedWithdrawalsBdt)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Platform Fees</div>
              <div className="mt-1 text-xl font-bold text-slate-900 font-mono">
                {formatBdt(financialKpis.platformCommissionFeeBdt)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Withdrawal History ({resellerWithdrawals.length})
              </h3>
              {canExportReports && (
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('COMMISSION_WALLET')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">ID & Date</th>
                    <th className="py-3 px-4">Method & Account</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">TrxID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {resellerWithdrawals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No withdrawal requests yet.
                      </td>
                    </tr>
                  ) : (
                    resellerWithdrawals.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-mono">
                          <div className="font-bold text-slate-900">#{w.id}</div>
                          <div className="text-[10px] text-slate-500">
                            {w.createdAt ? new Date(w.createdAt).toLocaleDateString() : 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{w.method || 'MFS'}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {w.accountDetails || 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          {formatBdt(safeNumber(w.amountBdt, 0))}
                        </td>
                        <td className="py-3 px-4">{renderStatusBadge(w.status)}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {w.trxId || 'Pending'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 7: RETURNS, REFUNDS & CANCELLATIONS
      ==================================================================== */}
      {activeSubTab === 'RETURNS' && (
        <div className="space-y-5" data-testid="reseller-returns-analytics-section">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Cancelled Orders</div>
              <div className="mt-1 text-xl font-bold text-red-600 font-mono">
                {returnsReport.cancelledOrdersCount} ({returnsReport.cancellationRatePercent}%)
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Returned Orders</div>
              <div className="mt-1 text-xl font-bold text-rose-600 font-mono">
                {returnsReport.returnedOrdersCount} ({returnsReport.returnRatePercent}%)
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Problem Orders</div>
              <div className="mt-1 text-xl font-bold text-slate-900 font-mono">
                {returnsReport.totalCancelledOrReturnedDistinctOrders} (
                {returnsReport.combinedProblemOrderRatePercent}%)
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Total Refunded</div>
              <div className="mt-1 text-xl font-bold text-orange-600 font-mono">
                {formatBdt(returnsReport.totalRefundAmountBdt)}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Reasons Breakdown</h3>
              {canExportReports && (
                <button
                  type="button"
                  onClick={() => handleDownloadCsv('RETURNS_REFUNDS')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
            {returnsReport.reasonsBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">Zero returns or cancellations in period.</p>
            ) : (
              <div className="space-y-2">
                {returnsReport.reasonsBreakdown.map((r) => (
                  <div
                    key={r.reason}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-800">{r.reason}</span>
                    <div className="font-mono flex items-center gap-3">
                      <span className="font-bold text-slate-900">{r.count} orders</span>
                      <span className="text-red-600 font-bold">{formatBdt(r.amountBdt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 8: REPORTS & CSV / EXCEL EXPORTS (CLEAN, NO SUBTITLES)
      ==================================================================== */}
      {activeSubTab === 'EXPORTS' && (
        <div
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
          data-testid="reseller-exports-section"
        >
          <h2 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'রিপোর্ট ডাউনলোড (CSV / Excel)' : 'Download Reports (CSV / Excel)'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {(
              [
                { type: 'FULL_SUMMARY', title: 'Full Performance Summary' },
                { type: 'YEARLY_REPORT', title: `Yearly Report (${selectedYear})` },
                { type: 'MONTHLY_SALES', title: 'Monthly Sales Ledger' },
                { type: 'ORDER_HISTORY', title: 'Order History Report' },
                { type: 'PRODUCT_PERFORMANCE', title: 'Product Performance Report' },
                { type: 'COMMISSION_WALLET', title: 'Commission & Wallet Report' },
                { type: 'RETURNS_REFUNDS', title: 'Returns & Refunds Report' },
                { type: 'ALL_RESELLERS_COMPARISON', title: 'All Resellers Comparison' },
              ] as Array<{ type: ResellerExportReportType; title: string }>
            ).map((card) => (
              <div
                key={card.type}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">{card.title}</h3>
                </div>

                <button
                  type="button"
                  disabled={!canExportReports}
                  onClick={() => handleDownloadCsv(card.type)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          ORDER DETAIL MODAL (WHEN INSPECTING AN INDIVIDUAL ORDER)
      ==================================================================== */}
      {inspectedOrderModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectedOrderModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900 font-mono">
                Order #{inspectedOrderModal.orderNumber || inspectedOrderModal.id}
              </h3>
              <button
                type="button"
                onClick={() => setInspectedOrderModal(null)}
                className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-700">Customer & Delivery</div>
                <div>Name: {inspectedOrderModal.customerName}</div>
                <div>
                  Phone:{' '}
                  {unmaskCustomerContacts && canViewUnmaskedCustomerData
                    ? inspectedOrderModal.customerPhone
                    : 'Masked'}
                </div>
                <div>Address: {inspectedOrderModal.shippingAddress || 'N/A'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 font-mono">
                <div className="font-sans font-bold text-slate-700">Financial Breakdown</div>
                <div>Total: {formatBdt(safeNumber(inspectedOrderModal.totalAmountBdt, 0))}</div>
                <div>Shipping: {formatBdt(safeNumber(inspectedOrderModal.shippingFeeBdt, 0))}</div>
                <div>
                  Commission:{' '}
                  {formatBdt(safeNumber(inspectedOrderModal.totalResellerProfitBdt, 0))}
                </div>
              </div>
            </div>

            {onInspectOrderInConsole && (
              <div className="pt-2 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const ord = inspectedOrderModal;
                    setInspectedOrderModal(null);
                    onInspectOrderInConsole(ord);
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                >
                  Open Order Page →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
