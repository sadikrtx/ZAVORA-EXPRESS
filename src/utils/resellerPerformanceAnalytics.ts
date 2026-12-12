// ============================================================================
// KenaX Marketplace — Super Admin Reseller Performance & Analytics Engine
// Pure, deterministic calculation & aggregation module (decoupled from UI)
// ============================================================================

export type ResellerAnalyticsDatePreset =
  | 'TODAY'
  | 'YESTERDAY'
  | '7D'
  | '30D'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_QUARTER'
  | 'THIS_YEAR'
  | 'PREV_YEAR'
  | 'ALL'
  | 'CUSTOM';

export type PerformanceTier =
  | 'EXCELLENT'
  | 'GOOD'
  | 'AVERAGE'
  | 'NEEDS_ATTENTION'
  | 'INSUFFICIENT_DATA';

export interface DateWindow {
  startMs: number | null;
  endMs: number | null;
  prevStartMs: number | null;
  prevEndMs: number | null;
  durationDays: number;
  periodLabelEn: string;
  periodLabelBn: string;
}

export interface GrowthMetric {
  current: number;
  previous: number;
  percentage: number | null;
  hasBaseline: boolean;
  labelEn: string;
  labelBn: string;
}

export interface ResellerScorecardConfig {
  minOrdersForScore: number;
  weights: {
    salesPerformance: number;
    orderFulfillment: number;
    cancellationRate: number;
    returnRate: number;
    customerRetention: number;
    productPerformance: number;
    salesGrowth: number;
    accountActivity: number;
  };
  alertThresholds: {
    maxCancellationRatePercent: number;
    maxReturnRatePercent: number;
    salesDropAlertPercent: number;
    inactivityDaysAlert: number;
    planExpiryWarningDays: number;
  };
}

export const DEFAULT_RESELLER_SCORECARD_CONFIG: ResellerScorecardConfig = {
  minOrdersForScore: 1,
  weights: {
    salesPerformance: 20,
    orderFulfillment: 20,
    cancellationRate: 15,
    returnRate: 10,
    customerRetention: 10,
    productPerformance: 10,
    salesGrowth: 10,
    accountActivity: 5,
  },
  alertThresholds: {
    maxCancellationRatePercent: 25,
    maxReturnRatePercent: 15,
    salesDropAlertPercent: -25,
    inactivityDaysAlert: 14,
    planExpiryWarningDays: 7,
  },
};

export interface ResellerDirectoryFilters {
  searchQuery?: string;
  accountStatus?: string; // 'ALL' | 'APPROVED' | 'PENDING' | 'SUSPENDED' | 'REJECTED' | 'INACTIVE'
  planId?: string; // 'ALL' | plan.id
  minSalesBdt?: number | null;
  maxSalesBdt?: number | null;
  minOrders?: number | null;
  performanceTier?: string; // 'ALL' | PerformanceTier
  year?: number | 'ALL';
  sortBy?:
    | 'NET_SALES_DESC'
    | 'ORDERS_DESC'
    | 'COMMISSION_DESC'
    | 'SCORE_DESC'
    | 'NEWEST'
    | 'NAME_ASC';
  page?: number;
  pageSize?: number;
}

export interface ResellerDirectoryRow {
  uid: string;
  fullName: string;
  businessName: string;
  storeName: string;
  storeSlug: string;
  customDomain: string;
  email: string;
  phone: string;
  maskedEmail: string;
  maskedPhone: string;
  accountStatus: string;
  planId: string;
  planNameEn: string;
  planNameBn: string;
  planExpiresAt: string | null;
  createdAt: string;
  lastActiveAt: string | null;
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  gmvBdt: number;
  grossSalesBdt: number;
  netSalesBdt: number;
  refundAmountBdt: number;
  commissionEarnedBdt: number;
  walletBalanceBdt: number;
  pendingSettlementBdt: number;
  totalProductsListed: number;
  activeProductsCount: number;
  overallScore: number | null;
  performanceTier: PerformanceTier;
  rawUser: any;
  rawStore: any;
}

export interface ResellerOrderKpis {
  totalOrders: number;
  newOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  completedOrders: number; // DELIVERED + PAID
  cancelledOrders: number;
  returnedOrders: number;
  refundedOrders: number;
  failedOrders: number;
  fulfillmentRatePercent: number;
  cancellationRatePercent: number;
  returnRatePercent: number;
  refundRatePercent: number;
}

export interface ResellerSalesKpis {
  gmvBdt: number; // All placed orders total
  grossSalesBdt: number; // Non-cancelled orders total before discount/refund
  totalDiscountBdt: number;
  netSalesBdt: number; // Completed/valid orders minus discounts and refunds
  refundAmountBdt: number;
  averageOrderValueBdt: number;
  totalUnitsSold: number;
  averageDailySalesBdt: number;
  averageMonthlySalesBdt: number;
  salesGrowth: GrowthMetric;
  ordersGrowth: GrowthMetric;
}

export interface ResellerFinancialKpis {
  totalProductCostBdt: number | null; // null if cost data unavailable
  hasCostData: boolean;
  grossProfitBdt: number | null;
  resellerCommissionEarnedBdt: number;
  commissionPendingBdt: number;
  commissionPaidBdt: number;
  platformCommissionFeeBdt: number;
  refundDeductionsBdt: number;
  netResellerEarningsBdt: number;
  walletCreditsBdt: number;
  walletDebitsBdt: number;
  currentWalletBalanceBdt: number;
  withdrawableBalanceBdt: number;
  pendingWithdrawalsBdt: number;
  completedWithdrawalsBdt: number;
  rejectedWithdrawalsBdt: number;
  profitGrowth: GrowthMetric;
}

export interface ResellerProductAnalyticsItem {
  productId: string;
  sku: string;
  title: string;
  category: string;
  brand: string;
  imageUrl: string;
  ownershipType: string;
  status: string;
  stockQty: number;
  sellingPriceBdt: number;
  wholesaleCostBdt: number | null;
  unitsSold: number;
  orderCount: number;
  completedUnits: number;
  cancelledUnits: number;
  returnedUnits: number;
  grossSalesBdt: number;
  netSalesBdt: number;
  refundAmountBdt: number;
  profitContributionBdt: number;
  returnRatePercent: number;
  cancellationRatePercent: number;
  previousPeriodUnits: number;
  salesTrend: 'GROWING' | 'STABLE' | 'DECLINING' | 'NEW' | 'NO_SALES';
  createdAt: string;
}

export interface ResellerCustomerAnalyticsItem {
  customerKey: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  maskedPhone: string;
  maskedEmail: string;
  shippingAddress: string;
  orderCount: number;
  completedOrderCount: number;
  cancelledOrderCount: number;
  totalSpentBdt: number;
  netSpentBdt: number;
  averageOrderValueBdt: number;
  firstOrderAt: string;
  lastOrderAt: string;
  isReturning: boolean;
}

export interface ResellerCustomerSummary {
  uniqueCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  repeatPurchaseRatePercent: number;
  ordersPerCustomer: number;
  averageCustomerSpendBdt: number;
  topCustomers: ResellerCustomerAnalyticsItem[];
  monthlyCustomerSeries: Array<{
    monthIndex: number;
    monthLabel: string;
    newCustomers: number;
    returningCustomers: number;
    totalActiveCustomers: number;
  }>;
}

export interface YearlyMonthBucket {
  monthIndex: number; // 0..11
  monthShortEn: string;
  monthShortBn: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  gmvBdt: number;
  grossSalesBdt: number;
  netSalesBdt: number;
  refundAmountBdt: number;
  productCostBdt: number;
  resellerProfitBdt: number;
  platformFeeBdt: number;
  uniqueCustomers: number;
  comparisonNetSalesBdt: number;
  comparisonOrders: number;
}

export interface YearlyPerformanceReport {
  selectedYear: number;
  comparisonYear: number;
  availableYears: number[];
  annualTotalOrders: number;
  annualCompletedOrders: number;
  annualCancelledOrders: number;
  annualReturnedOrders: number;
  annualGmvBdt: number;
  annualGrossSalesBdt: number;
  annualNetSalesBdt: number;
  annualRefundBdt: number;
  annualProductCostBdt: number | null;
  annualResellerProfitBdt: number;
  annualPlatformFeeBdt: number;
  annualAovBdt: number;
  annualUniqueCustomers: number;
  yoySalesGrowth: GrowthMetric;
  yoyOrdersGrowth: GrowthMetric;
  yoyProfitGrowth: GrowthMetric;
  monthlySeries: YearlyMonthBucket[];
  categorySalesBreakdown: Array<{
    category: string;
    unitsSold: number;
    netSalesBdt: number;
    profitBdt: number;
    sharePercent: number;
  }>;
  highlights: {
    bestSalesMonth: YearlyMonthBucket | null;
    lowestSalesMonth: YearlyMonthBucket | null;
    bestSellingProduct: ResellerProductAnalyticsItem | null;
    highestRevenueProduct: ResellerProductAnalyticsItem | null;
    highestProfitProduct: ResellerProductAnalyticsItem | null;
    mostCancelledOrReturnedProduct: ResellerProductAnalyticsItem | null;
  };
}

export interface ReturnsAndCancellationsReport {
  cancelledOrdersCount: number;
  cancellationRatePercent: number;
  returnedOrdersCount: number;
  returnRatePercent: number;
  refundedOrdersCount: number;
  refundRatePercent: number;
  totalCancelledOrReturnedDistinctOrders: number; // Prevents double-counting
  combinedProblemOrderRatePercent: number;
  totalRefundAmountBdt: number;
  pendingRefundOrders: any[];
  reasonsBreakdown: Array<{
    reason: string;
    count: number;
    amountBdt: number;
    sharePercent: number;
  }>;
  mostReturnedProducts: ResellerProductAnalyticsItem[];
  problemOrdersList: any[];
}

export interface ResellerActivityEvent {
  id: string;
  timestamp: string;
  timestampMs: number;
  category:
    | 'ACCOUNT'
    | 'STORE'
    | 'PRODUCT'
    | 'ORDER'
    | 'FINANCE'
    | 'PERMISSION'
    | 'GOVERNANCE';
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  referenceId?: string;
  amountBdt?: number;
  statusBadge?: string;
}

export interface ResellerScorecardCategory {
  key: keyof ResellerScorecardConfig['weights'];
  labelEn: string;
  labelBn: string;
  score: number | null; // 0..100 or null if insufficient data
  weight: number;
  metricValueLabel: string;
  status: 'EXCELLENT' | 'GOOD' | 'AVERAGE' | 'NEEDS_ATTENTION' | 'INSUFFICIENT_DATA';
}

export interface ResellerPerformanceScorecard {
  overallScore: number | null;
  tier: PerformanceTier;
  tierLabelEn: string;
  tierLabelBn: string;
  hasSufficientData: boolean;
  categories: ResellerScorecardCategory[];
}

export interface ResellerPerformanceAlert {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO' | 'POSITIVE';
  code:
    | 'HIGH_CANCELLATION_RATE'
    | 'HIGH_RETURN_RATE'
    | 'SHARP_SALES_DROP'
    | 'NO_RECENT_ACTIVITY'
    | 'PLAN_EXPIRING_SOON'
    | 'ZERO_ACTIVE_PRODUCTS'
    | 'PENDING_WITHDRAWALS'
    | 'TOP_PERFORMER';
  titleEn: string;
  titleBn: string;
  messageEn: string;
  messageBn: string;
  metricLabel: string;
}

// ============================================================================
// HELPER UTILITIES
// ============================================================================

const MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_BN = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

export function safeNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function maskEmailAddress(email?: string): string {
  if (!email || !email.includes('@')) return 'N/A';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function maskPhoneNumber(phone?: string): string {
  if (!phone) return 'N/A';
  const clean = phone.trim();
  if (clean.length <= 6) return '***';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

export function parseOrderItemsSnapshot(itemsSnapshotJson: any): any[] {
  if (!itemsSnapshotJson) return [];
  if (Array.isArray(itemsSnapshotJson)) return itemsSnapshotJson;
  if (typeof itemsSnapshotJson === 'string') {
    try {
      const parsed = JSON.parse(itemsSnapshotJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function parseOrderTimeline(timelineJson: any): any[] {
  if (!timelineJson) return [];
  if (Array.isArray(timelineJson)) return timelineJson;
  if (typeof timelineJson === 'string') {
    try {
      const parsed = JSON.parse(timelineJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Classifies an order record into normalized status flags without ambiguity or double counting.
 */
export function classifyOrderStatus(order: any) {
  const orderStatus = String(order?.orderStatus || 'PENDING').toUpperCase();
  const deliveryStatus = String(order?.deliveryStatus || '').toUpperCase();
  const paymentStatus = String(order?.paymentStatus || 'UNPAID').toUpperCase();
  const refundAmountBdt = safeNumber(order?.refundAmountBdt, 0);

  const isCancelled = orderStatus === 'CANCELLED' || deliveryStatus === 'CANCELLED';
  const isReturned =
    orderStatus === 'RETURNED' ||
    deliveryStatus === 'RETURNED' ||
    orderStatus === 'RETURN_REQUESTED';
  const isFailed =
    orderStatus === 'FAILED' ||
    paymentStatus === 'FAILED' ||
    deliveryStatus === 'FAILED';
  const isRefunded =
    paymentStatus === 'REFUNDED' ||
    paymentStatus === 'PARTIALLY_REFUNDED' ||
    orderStatus === 'REFUNDED' ||
    refundAmountBdt > 0;

  const isDelivered =
    !isCancelled &&
    !isReturned &&
    (orderStatus === 'DELIVERED' || deliveryStatus === 'DELIVERED');
  const isCompleted = isDelivered && paymentStatus === 'PAID';
  const isShipped =
    !isCancelled &&
    !isReturned &&
    !isDelivered &&
    (orderStatus === 'SHIPPED' ||
      deliveryStatus === 'IN_TRANSIT' ||
      deliveryStatus === 'OUT_FOR_DELIVERY');
  const isProcessing =
    !isCancelled &&
    !isReturned &&
    !isDelivered &&
    !isShipped &&
    orderStatus === 'PROCESSING';
  const isConfirmed =
    !isCancelled &&
    !isReturned &&
    !isDelivered &&
    !isShipped &&
    !isProcessing &&
    orderStatus === 'CONFIRMED';
  const isPending =
    !isCancelled &&
    !isReturned &&
    !isDelivered &&
    !isShipped &&
    !isProcessing &&
    !isConfirmed &&
    !isFailed &&
    (orderStatus === 'PENDING' || orderStatus === 'NEW');
  const isNew = orderStatus === 'NEW' || isPending;

  return {
    orderStatus,
    deliveryStatus,
    paymentStatus,
    isNew,
    isPending,
    isConfirmed,
    isProcessing,
    isShipped,
    isDelivered,
    isCompleted,
    isCancelled,
    isReturned,
    isRefunded,
    isFailed,
    refundAmountBdt,
  };
}

/**
 * Calculates growth percentage safely. When previous period is 0, returns hasBaseline = false
 * and "No previous-period baseline" instead of Infinity or fabricated percentages.
 */
export function calculateGrowthRate(current: number, previous: number): GrowthMetric {
  const curr = safeNumber(current, 0);
  const prev = safeNumber(previous, 0);

  if (prev <= 0) {
    return {
      current: curr,
      previous: prev,
      percentage: null,
      hasBaseline: false,
      labelEn: 'No previous-period baseline',
      labelBn: 'পূর্ববর্তী সময়ের বেসলাইন নেই',
    };
  }

  const pct = Number((((curr - prev) / prev) * 100).toFixed(1));
  const sign = pct > 0 ? '+' : '';
  return {
    current: curr,
    previous: prev,
    percentage: pct,
    hasBaseline: true,
    labelEn: `${sign}${pct}% vs previous period`,
    labelBn: `পূর্ববর্তী সময়ের তুলনায় ${sign}${pct}%`,
  };
}

/**
 * Resolves a DateWindow with startMs, endMs, and equivalent previous-period window.
 */
export function resolveDateWindow(
  preset: ResellerAnalyticsDatePreset,
  customStartDate?: string,
  customEndDate?: string,
  nowMs: number = Date.now()
): DateWindow {
  const now = new Date(nowMs);
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  ).getTime();
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
  const dayMs = 86_400_000;

  if (preset === 'ALL') {
    return {
      startMs: null,
      endMs: null,
      prevStartMs: null,
      prevEndMs: null,
      durationDays: 365,
      periodLabelEn: 'All Time',
      periodLabelBn: 'সর্বমোট (All Time)',
    };
  }

  let startMs = startOfToday;
  let endMs = endOfToday;
  let labelEn = 'Selected Period';
  let labelBn = 'নির্বাচিত সময়কাল';

  switch (preset) {
    case 'TODAY': {
      startMs = startOfToday;
      endMs = endOfToday;
      labelEn = 'Today';
      labelBn = 'আজ (Today)';
      break;
    }
    case 'YESTERDAY': {
      startMs = startOfToday - dayMs;
      endMs = startOfToday - 1;
      labelEn = 'Yesterday';
      labelBn = 'গতকাল (Yesterday)';
      break;
    }
    case '7D': {
      startMs = startOfToday - 6 * dayMs;
      endMs = endOfToday;
      labelEn = 'Last 7 Days';
      labelBn = 'শেষ ৭ দিন';
      break;
    }
    case '30D': {
      startMs = startOfToday - 29 * dayMs;
      endMs = endOfToday;
      labelEn = 'Last 30 Days';
      labelBn = 'শেষ ৩০ দিন';
      break;
    }
    case 'THIS_MONTH': {
      startMs = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime();
      endMs = endOfToday;
      labelEn = 'This Month';
      labelBn = 'চলতি মাস';
      break;
    }
    case 'LAST_MONTH': {
      startMs = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0).getTime();
      endMs = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
      labelEn = 'Last Month';
      labelBn = 'গত মাস';
      break;
    }
    case 'THIS_QUARTER': {
      const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
      startMs = new Date(now.getFullYear(), quarterStartMonth, 1, 0, 0, 0, 0).getTime();
      endMs = endOfToday;
      labelEn = 'This Quarter';
      labelBn = 'চলতি কোয়ার্টার';
      break;
    }
    case 'THIS_YEAR': {
      startMs = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();
      endMs = endOfToday;
      labelEn = `This Year (${now.getFullYear()})`;
      labelBn = `চলতি বছর (${now.getFullYear()})`;
      break;
    }
    case 'PREV_YEAR': {
      const prevY = now.getFullYear() - 1;
      startMs = new Date(prevY, 0, 1, 0, 0, 0, 0).getTime();
      endMs = new Date(prevY, 11, 31, 23, 59, 59, 999).getTime();
      labelEn = `Previous Year (${prevY})`;
      labelBn = `পূর্ববর্তী বছর (${prevY})`;
      break;
    }
    case 'CUSTOM': {
      const parsedStart = customStartDate ? new Date(`${customStartDate}T00:00:00`).getTime() : NaN;
      const parsedEnd = customEndDate ? new Date(`${customEndDate}T23:59:59.999`).getTime() : NaN;
      startMs = Number.isFinite(parsedStart) ? parsedStart : startOfToday - 29 * dayMs;
      endMs = Number.isFinite(parsedEnd) ? parsedEnd : endOfToday;
      if (endMs < startMs) {
        const tmp = startMs;
        startMs = endMs;
        endMs = tmp;
      }
      labelEn = `${customStartDate || 'Start'} to ${customEndDate || 'End'}`;
      labelBn = `${customStartDate || 'শুরু'} থেকে ${customEndDate || 'শেষ'}`;
      break;
    }
  }

  const windowSpanMs = Math.max(dayMs, endMs - startMs + 1);
  const durationDays = Math.max(1, Math.round(windowSpanMs / dayMs));
  const prevEndMs = startMs - 1;
  const prevStartMs = prevEndMs - windowSpanMs + 1;

  return {
    startMs,
    endMs,
    prevStartMs,
    prevEndMs,
    durationDays,
    periodLabelEn: labelEn,
    periodLabelBn: labelBn,
  };
}

export function isTimestampInWindow(
  dateStr: string | undefined | null,
  startMs: number | null,
  endMs: number | null
): boolean {
  if (startMs === null && endMs === null) return true;
  if (!dateStr) return false;
  const ms = new Date(dateStr).getTime();
  if (!Number.isFinite(ms)) return false;
  if (startMs !== null && ms < startMs) return false;
  if (endMs !== null && ms > endMs) return false;
  return true;
}

/**
 * Checks whether an order strictly belongs to a specific reseller (by uid or storeSlug).
 */
export function doesOrderBelongToReseller(
  order: any,
  resellerUid: string,
  resellerStoreSlug?: string
): boolean {
  if (!order) return false;
  if (resellerUid && String(order.resellerUid || '') === String(resellerUid)) {
    return true;
  }
  if (
    resellerStoreSlug &&
    order.storeSlug &&
    String(order.storeSlug).toLowerCase() === String(resellerStoreSlug).toLowerCase()
  ) {
    return true;
  }
  return false;
}

/**
 * Checks whether a product record strictly belongs to a specific reseller.
 */
export function doesProductBelongToReseller(
  product: any,
  resellerUid: string,
  resellerStoreSlug?: string
): boolean {
  if (!product) return false;
  if (resellerUid && String(product.resellerUid || '') === String(resellerUid)) {
    return true;
  }
  if (
    resellerStoreSlug &&
    product.storeSlug &&
    String(product.storeSlug).toLowerCase() === String(resellerStoreSlug).toLowerCase()
  ) {
    return true;
  }
  return false;
}

// ============================================================================
// CORE KPI CALCULATIONS (ORDER, SALES, FINANCIAL)
// ============================================================================

export function computeResellerOrderKpis(orders: any[]): ResellerOrderKpis {
  let totalOrders = 0;
  let newOrders = 0;
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let processingOrders = 0;
  let shippedOrders = 0;
  let deliveredOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let returnedOrders = 0;
  let refundedOrders = 0;
  let failedOrders = 0;

  for (const ord of orders) {
    totalOrders += 1;
    const st = classifyOrderStatus(ord);
    if (st.isNew) newOrders += 1;
    if (st.isPending) pendingOrders += 1;
    if (st.isConfirmed) confirmedOrders += 1;
    if (st.isProcessing) processingOrders += 1;
    if (st.isShipped) shippedOrders += 1;
    if (st.isDelivered) deliveredOrders += 1;
    if (st.isCompleted) completedOrders += 1;
    if (st.isCancelled) cancelledOrders += 1;
    if (st.isReturned) returnedOrders += 1;
    if (st.isRefunded) refundedOrders += 1;
    if (st.isFailed) failedOrders += 1;
  }

  const fulfillmentRatePercent =
    totalOrders > 0 ? Number(((deliveredOrders / totalOrders) * 100).toFixed(1)) : 0;
  const cancellationRatePercent =
    totalOrders > 0 ? Number(((cancelledOrders / totalOrders) * 100).toFixed(1)) : 0;
  const returnRatePercent =
    totalOrders > 0 ? Number(((returnedOrders / totalOrders) * 100).toFixed(1)) : 0;
  const refundRatePercent =
    totalOrders > 0 ? Number(((refundedOrders / totalOrders) * 100).toFixed(1)) : 0;

  return {
    totalOrders,
    newOrders,
    pendingOrders,
    confirmedOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    completedOrders,
    cancelledOrders,
    returnedOrders,
    refundedOrders,
    failedOrders,
    fulfillmentRatePercent,
    cancellationRatePercent,
    returnRatePercent,
    refundRatePercent,
  };
}

export function computeResellerSalesKpis(
  currentOrders: any[],
  previousOrders: any[],
  durationDays = 30
): ResellerSalesKpis {
  let gmvBdt = 0;
  let grossSalesBdt = 0;
  let totalDiscountBdt = 0;
  let refundAmountBdt = 0;
  let netSalesBdt = 0;
  let totalUnitsSold = 0;
  let validOrderCount = 0;

  for (const ord of currentOrders) {
    const st = classifyOrderStatus(ord);
    const orderTotal = safeNumber(ord?.totalAmountBdt, 0);
    const discount = safeNumber(ord?.discountAmountBdt, 0);
    const refund = st.refundAmountBdt;

    // GMV includes all placed orders
    gmvBdt += orderTotal;
    totalDiscountBdt += discount;
    refundAmountBdt += refund;

    const items = parseOrderItemsSnapshot(ord?.itemsSnapshotJson);
    const orderUnits =
      items.length > 0
        ? items.reduce((acc, it) => acc + Math.max(1, safeNumber(it?.quantity, 1)), 0)
        : 1;

    if (!st.isCancelled && !st.isFailed) {
      grossSalesBdt += orderTotal + discount;
      if (!st.isReturned) {
        validOrderCount += 1;
        totalUnitsSold += orderUnits;
        netSalesBdt += Math.max(0, orderTotal - refund);
      }
    }
  }

  let prevNetSalesBdt = 0;
  let prevValidOrders = 0;
  for (const ord of previousOrders) {
    const st = classifyOrderStatus(ord);
    const orderTotal = safeNumber(ord?.totalAmountBdt, 0);
    if (!st.isCancelled && !st.isFailed && !st.isReturned) {
      prevValidOrders += 1;
      prevNetSalesBdt += Math.max(0, orderTotal - st.refundAmountBdt);
    }
  }

  const averageOrderValueBdt =
    validOrderCount > 0 ? Math.round(netSalesBdt / validOrderCount) : 0;
  const effectiveDays = Math.max(1, durationDays);
  const averageDailySalesBdt = Math.round(netSalesBdt / effectiveDays);
  const effectiveMonths = Math.max(1, effectiveDays / 30);
  const averageMonthlySalesBdt = Math.round(netSalesBdt / effectiveMonths);

  return {
    gmvBdt: Math.round(gmvBdt),
    grossSalesBdt: Math.round(grossSalesBdt),
    totalDiscountBdt: Math.round(totalDiscountBdt),
    netSalesBdt: Math.round(netSalesBdt),
    refundAmountBdt: Math.round(refundAmountBdt),
    averageOrderValueBdt,
    totalUnitsSold,
    averageDailySalesBdt,
    averageMonthlySalesBdt,
    salesGrowth: calculateGrowthRate(netSalesBdt, prevNetSalesBdt),
    ordersGrowth: calculateGrowthRate(currentOrders.length, previousOrders.length),
  };
}

export function computeResellerFinancialKpis(params: {
  resellerUser: any;
  currentOrders: any[];
  previousOrders: any[];
  resellerProducts: any[];
  marketplaceProducts: any[];
  withdrawals: any[];
}): ResellerFinancialKpis {
  const {
    resellerUser,
    currentOrders,
    previousOrders,
    resellerProducts,
    marketplaceProducts,
    withdrawals,
  } = params;

  const productCostLookup = new Map<string, number>();
  for (const p of resellerProducts || []) {
    const cost = safeNumber(p?.wholesaleCostBdt, -1);
    if (cost >= 0) {
      if (p.id !== undefined) productCostLookup.set(`id:${p.id}`, cost);
      if (p.sku) productCostLookup.set(`sku:${String(p.sku).toLowerCase()}`, cost);
      if (p.title) productCostLookup.set(`title:${String(p.title).toLowerCase()}`, cost);
    }
  }
  for (const mp of marketplaceProducts || []) {
    const cost = safeNumber(mp?.wholesalePriceBdt ?? mp?.wholesaleCostBdt, -1);
    if (cost >= 0) {
      if (mp.id !== undefined) productCostLookup.set(`mp:${mp.id}`, cost);
      if (mp.sku) productCostLookup.set(`sku:${String(mp.sku).toLowerCase()}`, cost);
      if (mp.title) productCostLookup.set(`title:${String(mp.title).toLowerCase()}`, cost);
    }
  }

  let totalCostBdt = 0;
  let foundAnyCost = false;
  let resellerCommissionEarnedBdt = 0;
  let commissionPendingBdt = 0;
  let commissionPaidBdt = 0;
  let platformCommissionFeeBdt = 0;
  let refundDeductionsBdt = 0;
  let netSalesForProfitBdt = 0;

  for (const ord of currentOrders) {
    const st = classifyOrderStatus(ord);
    const orderTotal = safeNumber(ord?.totalAmountBdt, 0);
    const orderProfit = safeNumber(ord?.totalResellerProfitBdt, 0);
    const platformFee = safeNumber(ord?.platformCommissionBdt, 0);
    const refund = st.refundAmountBdt;

    if (refund > 0) {
      refundDeductionsBdt += refund;
    }

    if (st.isCancelled || st.isFailed) {
      continue;
    }

    if (st.isReturned) {
      continue;
    }

    netSalesForProfitBdt += Math.max(0, orderTotal - refund);
    resellerCommissionEarnedBdt += orderProfit;
    platformCommissionFeeBdt += platformFee;

    if (st.isCompleted) {
      commissionPaidBdt += orderProfit;
    } else {
      commissionPendingBdt += orderProfit;
    }

    // Attempt item-level cost resolution first, then order-level derivation
    const items = parseOrderItemsSnapshot(ord?.itemsSnapshotJson);
    let orderCostResolved = false;
    let orderItemsCost = 0;

    for (const it of items) {
      const qty = Math.max(1, safeNumber(it?.quantity, 1));
      const directCost = safeNumber(it?.wholesaleCostBdt ?? it?.costPriceBdt, -1);
      if (directCost >= 0) {
        orderItemsCost += directCost * qty;
        orderCostResolved = true;
      } else {
        const matchedCost =
          (it?.productId !== undefined ? productCostLookup.get(`id:${it.productId}`) : undefined) ??
          (it?.marketplaceProductId !== undefined
            ? productCostLookup.get(`mp:${it.marketplaceProductId}`)
            : undefined) ??
          (it?.sku ? productCostLookup.get(`sku:${String(it.sku).toLowerCase()}`) : undefined) ??
          (it?.title
            ? productCostLookup.get(`title:${String(it.title).toLowerCase()}`)
            : undefined);
        if (matchedCost !== undefined) {
          orderItemsCost += matchedCost * qty;
          orderCostResolved = true;
        }
      }
    }

    if (orderCostResolved) {
      totalCostBdt += orderItemsCost;
      foundAnyCost = true;
    } else if (orderTotal > 0 && (orderProfit > 0 || platformFee > 0)) {
      const shipping = safeNumber(ord?.shippingFeeBdt, 0);
      const derivedCost = Math.max(0, orderTotal - shipping - orderProfit - platformFee);
      totalCostBdt += derivedCost;
      foundAnyCost = true;
    }
  }

  let prevResellerProfit = 0;
  for (const ord of previousOrders) {
    const st = classifyOrderStatus(ord);
    if (!st.isCancelled && !st.isFailed && !st.isReturned) {
      prevResellerProfit += safeNumber(ord?.totalResellerProfitBdt, 0);
    }
  }

  const completedWithdrawalsBdt = (withdrawals || [])
    .filter((w) => ['APPROVED', 'DISBURSED', 'COMPLETED', 'PAID'].includes(String(w?.status || '').toUpperCase()))
    .reduce((acc, w) => acc + safeNumber(w?.amountBdt, 0), 0);

  const pendingWithdrawalsBdt = (withdrawals || [])
    .filter((w) => String(w?.status || '').toUpperCase() === 'PENDING')
    .reduce((acc, w) => acc + safeNumber(w?.amountBdt, 0), 0);

  const rejectedWithdrawalsBdt = (withdrawals || [])
    .filter((w) => String(w?.status || '').toUpperCase() === 'REJECTED')
    .reduce((acc, w) => acc + safeNumber(w?.amountBdt, 0), 0);

  const currentWalletBalanceBdt = safeNumber(resellerUser?.walletBalanceBdt, 0);
  const withdrawableBalanceBdt = Math.max(0, currentWalletBalanceBdt - pendingWithdrawalsBdt);

  const walletCreditsBdt = Math.max(
    commissionPaidBdt,
    currentWalletBalanceBdt + completedWithdrawalsBdt
  );
  const walletDebitsBdt = completedWithdrawalsBdt + refundDeductionsBdt;
  const netResellerEarningsBdt = Math.max(
    0,
    resellerCommissionEarnedBdt - refundDeductionsBdt
  );

  const hasCostData = foundAnyCost || currentOrders.length === 0;
  const totalProductCostBdt = foundAnyCost
    ? Math.round(totalCostBdt)
    : currentOrders.length === 0
      ? 0
      : null;
  const grossProfitBdt =
    totalProductCostBdt !== null
      ? Math.max(0, Math.round(netSalesForProfitBdt - totalProductCostBdt))
      : null;

  return {
    totalProductCostBdt,
    hasCostData,
    grossProfitBdt,
    resellerCommissionEarnedBdt: Math.round(resellerCommissionEarnedBdt),
    commissionPendingBdt: Math.round(commissionPendingBdt),
    commissionPaidBdt: Math.round(commissionPaidBdt),
    platformCommissionFeeBdt: Math.round(platformCommissionFeeBdt),
    refundDeductionsBdt: Math.round(refundDeductionsBdt),
    netResellerEarningsBdt: Math.round(netResellerEarningsBdt),
    walletCreditsBdt: Math.round(walletCreditsBdt),
    walletDebitsBdt: Math.round(walletDebitsBdt),
    currentWalletBalanceBdt: Math.round(currentWalletBalanceBdt),
    withdrawableBalanceBdt: Math.round(withdrawableBalanceBdt),
    pendingWithdrawalsBdt: Math.round(pendingWithdrawalsBdt),
    completedWithdrawalsBdt: Math.round(completedWithdrawalsBdt),
    rejectedWithdrawalsBdt: Math.round(rejectedWithdrawalsBdt),
    profitGrowth: calculateGrowthRate(netResellerEarningsBdt, prevResellerProfit),
  };
}

// ============================================================================
// PRODUCT PERFORMANCE ATTRIBUTION & RANKINGS
// ============================================================================

export function computeResellerProductPerformance(params: {
  resellerUid: string;
  resellerStoreSlug?: string;
  currentOrders: any[];
  previousOrders: any[];
  resellerProducts: any[];
  marketplaceProducts: any[];
}): {
  products: ResellerProductAnalyticsItem[];
  rankings: {
    bestSelling: ResellerProductAnalyticsItem[];
    highestRevenue: ResellerProductAnalyticsItem[];
    highestProfit: ResellerProductAnalyticsItem[];
    mostReturned: ResellerProductAnalyticsItem[];
    mostCancelled: ResellerProductAnalyticsItem[];
    declining: ResellerProductAnalyticsItem[];
    zeroSales: ResellerProductAnalyticsItem[];
  };
} {
  const {
    resellerUid,
    resellerStoreSlug,
    currentOrders,
    previousOrders,
    resellerProducts,
    marketplaceProducts,
  } = params;

  const ownedProducts = (resellerProducts || []).filter((p) =>
    doesProductBelongToReseller(p, resellerUid, resellerStoreSlug)
  );
  const mpById = new Map<string, any>();
  for (const mp of marketplaceProducts || []) {
    if (mp?.id !== undefined) mpById.set(String(mp.id), mp);
  }

  const productMap = new Map<string, ResellerProductAnalyticsItem>();

  // Seed with reseller's listed products
  for (const rp of ownedProducts) {
    const key = `prod_${rp.id ?? rp.sku ?? rp.title}`;
    const mp = rp.marketplaceProductId ? mpById.get(String(rp.marketplaceProductId)) : null;
    const costRaw = rp.wholesaleCostBdt ?? mp?.wholesalePriceBdt ?? null;
    productMap.set(key, {
      productId: String(rp.id ?? key),
      sku: String(rp.sku || mp?.sku || `SKU-${rp.id || '00'}`),
      title: String(rp.title || mp?.title || 'Untitled Product'),
      category: String(rp.category || mp?.category || 'General'),
      brand: String(rp.brandName || mp?.brandName || 'KenaX Verified'),
      imageUrl: String(rp.imageUrl || mp?.imageUrl || ''),
      ownershipType: String(rp.ownershipType || 'RESELLER_OWNED'),
      status: String(rp.status || 'PUBLISHED'),
      stockQty: safeNumber(rp.stockQty, 0),
      sellingPriceBdt: safeNumber(rp.sellingPriceBdt, 0),
      wholesaleCostBdt: costRaw !== null && costRaw !== undefined ? safeNumber(costRaw, 0) : null,
      unitsSold: 0,
      orderCount: 0,
      completedUnits: 0,
      cancelledUnits: 0,
      returnedUnits: 0,
      grossSalesBdt: 0,
      netSalesBdt: 0,
      refundAmountBdt: 0,
      profitContributionBdt: 0,
      returnRatePercent: 0,
      cancellationRatePercent: 0,
      previousPeriodUnits: 0,
      salesTrend: 'NO_SALES',
      createdAt: String(rp.createdAt || new Date().toISOString()),
    });
  }

  const findOrCreateProductBucket = (item: any, fallbackOrder: any): ResellerProductAnalyticsItem => {
    const itemId = item?.productId ?? item?.id;
    const itemSku = String(item?.sku || '').trim();
    const itemTitle = String(item?.title || item?.name || item?.productName || '').trim();

    for (const existing of productMap.values()) {
      if (itemId !== undefined && existing.productId === String(itemId)) return existing;
      if (itemSku && existing.sku.toLowerCase() === itemSku.toLowerCase()) return existing;
      if (itemTitle && existing.title.toLowerCase() === itemTitle.toLowerCase()) return existing;
    }

    const mp =
      item?.marketplaceProductId !== undefined
        ? mpById.get(String(item.marketplaceProductId))
        : undefined;
    const newKey = `ord_item_${itemId || itemSku || itemTitle || productMap.size + 1}`;
    const unitPrice = safeNumber(
      item?.unitSellingPriceBdt ?? item?.unitPrice ?? item?.price ?? fallbackOrder?.totalAmountBdt,
      0
    );
    const wholesale =
      item?.wholesaleCostBdt !== undefined
        ? safeNumber(item.wholesaleCostBdt, 0)
        : mp?.wholesalePriceBdt !== undefined
          ? safeNumber(mp.wholesalePriceBdt, 0)
          : null;

    const bucket: ResellerProductAnalyticsItem = {
      productId: String(itemId || newKey),
      sku: itemSku || mp?.sku || `ORD-SKU-${productMap.size + 1}`,
      title: itemTitle || mp?.title || `Order Item #${fallbackOrder?.orderNumber || fallbackOrder?.id || ''}`,
      category: String(item?.category || mp?.category || 'Apparel & Lifestyle'),
      brand: String(item?.brand || mp?.brandName || 'Reseller Catalog'),
      imageUrl: String(item?.imageUrl || item?.image || mp?.imageUrl || ''),
      ownershipType: String(item?.ownershipType || 'IMPORTED_FROM_MARKETPLACE'),
      status: 'PUBLISHED',
      stockQty: safeNumber(mp?.stockQty, 10),
      sellingPriceBdt: unitPrice,
      wholesaleCostBdt: wholesale,
      unitsSold: 0,
      orderCount: 0,
      completedUnits: 0,
      cancelledUnits: 0,
      returnedUnits: 0,
      grossSalesBdt: 0,
      netSalesBdt: 0,
      refundAmountBdt: 0,
      profitContributionBdt: 0,
      returnRatePercent: 0,
      cancellationRatePercent: 0,
      previousPeriodUnits: 0,
      salesTrend: 'NO_SALES',
      createdAt: String(fallbackOrder?.createdAt || new Date().toISOString()),
    };
    productMap.set(newKey, bucket);
    return bucket;
  };

  // Attribute current period orders strictly belonging to this reseller
  for (const ord of currentOrders) {
    if (!doesOrderBelongToReseller(ord, resellerUid, resellerStoreSlug)) continue;
    const st = classifyOrderStatus(ord);
    const rawItems = parseOrderItemsSnapshot(ord?.itemsSnapshotJson);
    const items =
      rawItems.length > 0
        ? rawItems
        : [
            {
              title: ord?.productTitle || `Order #${ord?.orderNumber || ord?.id} Package`,
              quantity: 1,
              unitSellingPriceBdt: safeNumber(ord?.totalAmountBdt, 0),
            },
          ];

    const totalOrderQty = items.reduce(
      (acc, it) => acc + Math.max(1, safeNumber(it?.quantity, 1)),
      0
    );

    for (const it of items) {
      const bucket = findOrCreateProductBucket(it, ord);
      const qty = Math.max(1, safeNumber(it?.quantity, 1));
      const unitPrice = safeNumber(
        it?.unitSellingPriceBdt ?? it?.unitPrice ?? it?.price ?? bucket.sellingPriceBdt,
        bucket.sellingPriceBdt
      );
      const itemRevenue =
        items.length === 1
          ? safeNumber(ord?.totalAmountBdt, unitPrice * qty)
          : unitPrice * qty;
      const itemRefundShare =
        totalOrderQty > 0 ? (st.refundAmountBdt * qty) / totalOrderQty : 0;
      const itemProfitShare =
        totalOrderQty > 0
          ? (safeNumber(ord?.totalResellerProfitBdt, 0) * qty) / totalOrderQty
          : 0;

      bucket.orderCount += 1;

      if (st.isCancelled) {
        bucket.cancelledUnits += qty;
      } else if (st.isReturned) {
        bucket.returnedUnits += qty;
        bucket.refundAmountBdt += itemRefundShare;
      } else if (!st.isFailed) {
        bucket.unitsSold += qty;
        if (st.isCompleted) bucket.completedUnits += qty;
        bucket.grossSalesBdt += itemRevenue;
        bucket.netSalesBdt += Math.max(0, itemRevenue - itemRefundShare);
        bucket.refundAmountBdt += itemRefundShare;
        if (itemProfitShare > 0) {
          bucket.profitContributionBdt += itemProfitShare;
        } else if (bucket.wholesaleCostBdt !== null) {
          bucket.profitContributionBdt += Math.max(
            0,
            (unitPrice - bucket.wholesaleCostBdt) * qty
          );
        }
      }
    }
  }

  // Attribute previous period units for trend calculation
  for (const ord of previousOrders) {
    if (!doesOrderBelongToReseller(ord, resellerUid, resellerStoreSlug)) continue;
    const st = classifyOrderStatus(ord);
    if (st.isCancelled || st.isReturned || st.isFailed) continue;
    const rawItems = parseOrderItemsSnapshot(ord?.itemsSnapshotJson);
    const items =
      rawItems.length > 0
        ? rawItems
        : [
            {
              title: ord?.productTitle || `Order #${ord?.orderNumber || ord?.id} Package`,
              quantity: 1,
            },
          ];
    for (const it of items) {
      const bucket = findOrCreateProductBucket(it, ord);
      bucket.previousPeriodUnits += Math.max(1, safeNumber(it?.quantity, 1));
    }
  }

  const allProducts = Array.from(productMap.values()).map((p) => {
    const totalAttemptedUnits = p.unitsSold + p.cancelledUnits + p.returnedUnits;
    const returnRatePercent =
      totalAttemptedUnits > 0
        ? Number(((p.returnedUnits / totalAttemptedUnits) * 100).toFixed(1))
        : 0;
    const cancellationRatePercent =
      totalAttemptedUnits > 0
        ? Number(((p.cancelledUnits / totalAttemptedUnits) * 100).toFixed(1))
        : 0;

    let salesTrend: ResellerProductAnalyticsItem['salesTrend'] = 'NO_SALES';
    if (p.unitsSold === 0 && p.previousPeriodUnits === 0) {
      salesTrend = 'NO_SALES';
    } else if (p.previousPeriodUnits === 0 && p.unitsSold > 0) {
      salesTrend = 'NEW';
    } else if (p.unitsSold > p.previousPeriodUnits) {
      salesTrend = 'GROWING';
    } else if (p.unitsSold < p.previousPeriodUnits) {
      salesTrend = 'DECLINING';
    } else {
      salesTrend = 'STABLE';
    }

    return {
      ...p,
      grossSalesBdt: Math.round(p.grossSalesBdt),
      netSalesBdt: Math.round(p.netSalesBdt),
      refundAmountBdt: Math.round(p.refundAmountBdt),
      profitContributionBdt: Math.round(p.profitContributionBdt),
      returnRatePercent,
      cancellationRatePercent,
      salesTrend,
    };
  });

  return {
    products: allProducts,
    rankings: {
      bestSelling: [...allProducts]
        .filter((p) => p.unitsSold > 0)
        .sort((a, b) => b.unitsSold - a.unitsSold),
      highestRevenue: [...allProducts]
        .filter((p) => p.netSalesBdt > 0)
        .sort((a, b) => b.netSalesBdt - a.netSalesBdt),
      highestProfit: [...allProducts]
        .filter((p) => p.profitContributionBdt > 0)
        .sort((a, b) => b.profitContributionBdt - a.profitContributionBdt),
      mostReturned: [...allProducts]
        .filter((p) => p.returnedUnits > 0)
        .sort((a, b) => b.returnedUnits - a.returnedUnits),
      mostCancelled: [...allProducts]
        .filter((p) => p.cancelledUnits > 0)
        .sort((a, b) => b.cancelledUnits - a.cancelledUnits),
      declining: [...allProducts]
        .filter((p) => p.salesTrend === 'DECLINING')
        .sort((a, b) => a.unitsSold - a.previousPeriodUnits - (b.unitsSold - b.previousPeriodUnits)),
      zeroSales: [...allProducts].filter((p) => p.unitsSold === 0),
    },
  };
}

// ============================================================================
// CUSTOMER PERFORMANCE & RETENTION ANALYTICS
// ============================================================================

export function computeResellerCustomerAnalytics(
  resellerOrders: any[],
  selectedYear?: number
): ResellerCustomerSummary {
  const customerMap = new Map<string, ResellerCustomerAnalyticsItem>();

  const sortedOrders = [...resellerOrders].sort(
    (a, b) => new Date(a?.createdAt || 0).getTime() - new Date(b?.createdAt || 0).getTime()
  );

  const firstSeenMonthByCustomer = new Map<string, number>();

  for (const ord of sortedOrders) {
    const rawPhone = String(ord?.customerPhone || '').replace(/[^0-9]/g, '');
    const rawName = String(ord?.customerName || 'Guest Customer').trim();
    const rawEmail = String(ord?.customerEmail || '').trim();
    const key =
      rawPhone.length >= 6
        ? `tel_${rawPhone.slice(-11)}`
        : `name_${rawName.toLowerCase()}`;

    const st = classifyOrderStatus(ord);
    const totalBdt = safeNumber(ord?.totalAmountBdt, 0);
    const netBdt =
      st.isCancelled || st.isReturned || st.isFailed
        ? 0
        : Math.max(0, totalBdt - st.refundAmountBdt);
    const createdAt = String(ord?.createdAt || new Date().toISOString());

    const existing = customerMap.get(key);
    if (!existing) {
      customerMap.set(key, {
        customerKey: key,
        customerName: rawName,
        customerPhone: String(ord?.customerPhone || 'N/A'),
        customerEmail: rawEmail || 'N/A',
        maskedPhone: maskPhoneNumber(ord?.customerPhone),
        maskedEmail: maskEmailAddress(rawEmail),
        shippingAddress: String(ord?.shippingAddress || 'N/A'),
        orderCount: 1,
        completedOrderCount: st.isCompleted ? 1 : 0,
        cancelledOrderCount: st.isCancelled ? 1 : 0,
        totalSpentBdt: totalBdt,
        netSpentBdt: netBdt,
        averageOrderValueBdt: netBdt,
        firstOrderAt: createdAt,
        lastOrderAt: createdAt,
        isReturning: false,
      });
    } else {
      existing.orderCount += 1;
      if (st.isCompleted) existing.completedOrderCount += 1;
      if (st.isCancelled) existing.cancelledOrderCount += 1;
      existing.totalSpentBdt += totalBdt;
      existing.netSpentBdt += netBdt;
      existing.averageOrderValueBdt = Math.round(existing.netSpentBdt / existing.orderCount);
      existing.lastOrderAt = createdAt;
      existing.isReturning = existing.orderCount > 1;
    }
  }

  const allCustomers = Array.from(customerMap.values());
  const uniqueCustomers = allCustomers.length;
  const returningCustomers = allCustomers.filter((c) => c.orderCount > 1).length;
  const newCustomers = uniqueCustomers - returningCustomers;
  const repeatPurchaseRatePercent =
    uniqueCustomers > 0
      ? Number(((returningCustomers / uniqueCustomers) * 100).toFixed(1))
      : 0;
  const ordersPerCustomer =
    uniqueCustomers > 0
      ? Number((resellerOrders.length / uniqueCustomers).toFixed(2))
      : 0;
  const totalNetCustomerSpend = allCustomers.reduce((acc, c) => acc + c.netSpentBdt, 0);
  const averageCustomerSpendBdt =
    uniqueCustomers > 0 ? Math.round(totalNetCustomerSpend / uniqueCustomers) : 0;

  const targetYear = selectedYear || new Date().getFullYear();
  const monthlyCustomerSeries = MONTH_NAMES_EN.map((label, idx) => ({
    monthIndex: idx,
    monthLabel: label,
    newCustomers: 0,
    returningCustomers: 0,
    totalActiveCustomers: 0,
  }));

  const seenInMonth = new Map<number, Set<string>>();
  for (let m = 0; m < 12; m++) seenInMonth.set(m, new Set<string>());

  for (const ord of sortedOrders) {
    const dt = new Date(ord?.createdAt || 0);
    if (!Number.isFinite(dt.getTime())) continue;
    const rawPhone = String(ord?.customerPhone || '').replace(/[^0-9]/g, '');
    const rawName = String(ord?.customerName || 'Guest Customer').trim();
    const key =
      rawPhone.length >= 6
        ? `tel_${rawPhone.slice(-11)}`
        : `name_${rawName.toLowerCase()}`;

    const yearMonthTag = dt.getFullYear() * 100 + dt.getMonth();
    const firstTag = firstSeenMonthByCustomer.get(key);
    if (firstTag === undefined) {
      firstSeenMonthByCustomer.set(key, yearMonthTag);
    }

    if (dt.getFullYear() === targetYear) {
      const m = dt.getMonth();
      const monthSet = seenInMonth.get(m)!;
      if (!monthSet.has(key)) {
        monthSet.add(key);
        monthlyCustomerSeries[m].totalActiveCustomers += 1;
        if (firstSeenMonthByCustomer.get(key) === yearMonthTag) {
          monthlyCustomerSeries[m].newCustomers += 1;
        } else {
          monthlyCustomerSeries[m].returningCustomers += 1;
        }
      }
    }
  }

  return {
    uniqueCustomers,
    newCustomers,
    returningCustomers,
    repeatPurchaseRatePercent,
    ordersPerCustomer,
    averageCustomerSpendBdt,
    topCustomers: [...allCustomers].sort((a, b) => b.netSpentBdt - a.netSpentBdt),
    monthlyCustomerSeries,
  };
}

// ============================================================================
// YEARLY PERFORMANCE ANALYTICS & MULTI-YEAR COMPARISON
// ============================================================================

export function computeYearlyPerformance(params: {
  resellerUid: string;
  resellerStoreSlug?: string;
  allResellerOrders: any[];
  resellerProducts: any[];
  marketplaceProducts: any[];
  selectedYear: number;
  comparisonYear?: number;
}): YearlyPerformanceReport {
  const {
    resellerUid,
    resellerStoreSlug,
    allResellerOrders,
    resellerProducts,
    marketplaceProducts,
    selectedYear,
  } = params;
  const comparisonYear = params.comparisonYear ?? selectedYear - 1;

  const yearSet = new Set<number>([
    new Date().getFullYear(),
    new Date().getFullYear() - 1,
    selectedYear,
    comparisonYear,
  ]);

  for (const ord of allResellerOrders) {
    const dt = new Date(ord?.createdAt || 0);
    if (Number.isFinite(dt.getTime())) {
      yearSet.add(dt.getFullYear());
    }
  }

  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const monthlySeries: YearlyMonthBucket[] = MONTH_NAMES_EN.map((shortEn, idx) => ({
    monthIndex: idx,
    monthShortEn: shortEn,
    monthShortBn: MONTH_NAMES_BN[idx],
    totalOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    returnedOrders: 0,
    gmvBdt: 0,
    grossSalesBdt: 0,
    netSalesBdt: 0,
    refundAmountBdt: 0,
    productCostBdt: 0,
    resellerProfitBdt: 0,
    platformFeeBdt: 0,
    uniqueCustomers: 0,
    comparisonNetSalesBdt: 0,
    comparisonOrders: 0,
  }));

  const monthCustomers = new Map<number, Set<string>>();
  for (let i = 0; i < 12; i++) monthCustomers.set(i, new Set());
  const annualCustomerSet = new Set<string>();

  const selectedYearOrders: any[] = [];
  const comparisonYearOrders: any[] = [];

  for (const ord of allResellerOrders) {
    if (!doesOrderBelongToReseller(ord, resellerUid, resellerStoreSlug)) continue;
    const dt = new Date(ord?.createdAt || 0);
    if (!Number.isFinite(dt.getTime())) continue;
    const yr = dt.getFullYear();
    const m = dt.getMonth();
    const st = classifyOrderStatus(ord);
    const totalBdt = safeNumber(ord?.totalAmountBdt, 0);
    const discountBdt = safeNumber(ord?.discountAmountBdt, 0);
    const profitBdt = safeNumber(ord?.totalResellerProfitBdt, 0);
    const feeBdt = safeNumber(ord?.platformCommissionBdt, 0);
    const shippingBdt = safeNumber(ord?.shippingFeeBdt, 0);

    if (yr === selectedYear) {
      selectedYearOrders.push(ord);
      const bucket = monthlySeries[m];
      bucket.totalOrders += 1;
      bucket.gmvBdt += totalBdt;
      bucket.refundAmountBdt += st.refundAmountBdt;

      const custKey =
        String(ord?.customerPhone || '').replace(/[^0-9]/g, '').slice(-11) ||
        String(ord?.customerName || 'guest').toLowerCase();
      monthCustomers.get(m)!.add(custKey);
      annualCustomerSet.add(custKey);

      if (st.isCompleted) bucket.completedOrders += 1;
      if (st.isCancelled) bucket.cancelledOrders += 1;
      if (st.isReturned) bucket.returnedOrders += 1;

      if (!st.isCancelled && !st.isFailed) {
        bucket.grossSalesBdt += totalBdt + discountBdt;
        if (!st.isReturned) {
          const net = Math.max(0, totalBdt - st.refundAmountBdt);
          bucket.netSalesBdt += net;
          bucket.resellerProfitBdt += profitBdt;
          bucket.platformFeeBdt += feeBdt;
          const derivedCost = Math.max(0, totalBdt - shippingBdt - profitBdt - feeBdt);
          bucket.productCostBdt += derivedCost;
        }
      }
    } else if (yr === comparisonYear) {
      comparisonYearOrders.push(ord);
      const bucket = monthlySeries[m];
      bucket.comparisonOrders += 1;
      if (!st.isCancelled && !st.isFailed && !st.isReturned) {
        bucket.comparisonNetSalesBdt += Math.max(0, totalBdt - st.refundAmountBdt);
      }
    }
  }

  for (let i = 0; i < 12; i++) {
    monthlySeries[i].uniqueCustomers = monthCustomers.get(i)!.size;
  }

  const salesKpis = computeResellerSalesKpis(selectedYearOrders, comparisonYearOrders, 365);
  const orderKpis = computeResellerOrderKpis(selectedYearOrders);
  const finKpis = computeResellerFinancialKpis({
    resellerUser: null,
    currentOrders: selectedYearOrders,
    previousOrders: comparisonYearOrders,
    resellerProducts,
    marketplaceProducts,
    withdrawals: [],
  });

  const prodPerf = computeResellerProductPerformance({
    resellerUid,
    resellerStoreSlug,
    currentOrders: selectedYearOrders,
    previousOrders: comparisonYearOrders,
    resellerProducts,
    marketplaceProducts,
  });

  // Category breakdown
  const catMap = new Map<string, { unitsSold: number; netSalesBdt: number; profitBdt: number }>();
  for (const p of prodPerf.products) {
    if (p.unitsSold <= 0 && p.netSalesBdt <= 0) continue;
    const cat = p.category || 'General';
    const curr = catMap.get(cat) || { unitsSold: 0, netSalesBdt: 0, profitBdt: 0 };
    curr.unitsSold += p.unitsSold;
    curr.netSalesBdt += p.netSalesBdt;
    curr.profitBdt += p.profitContributionBdt;
    catMap.set(cat, curr);
  }
  const totalCatSales = Array.from(catMap.values()).reduce((a, b) => a + b.netSalesBdt, 0);
  const categorySalesBreakdown = Array.from(catMap.entries())
    .map(([category, vals]) => ({
      category,
      unitsSold: vals.unitsSold,
      netSalesBdt: Math.round(vals.netSalesBdt),
      profitBdt: Math.round(vals.profitBdt),
      sharePercent:
        totalCatSales > 0 ? Number(((vals.netSalesBdt / totalCatSales) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.netSalesBdt - a.netSalesBdt);

  const activeMonths = monthlySeries.filter((m) => m.totalOrders > 0 || m.netSalesBdt > 0);
  const bestSalesMonth =
    activeMonths.length > 0
      ? [...activeMonths].sort((a, b) => b.netSalesBdt - a.netSalesBdt)[0]
      : null;
  const lowestSalesMonth =
    activeMonths.length > 0
      ? [...activeMonths].sort((a, b) => a.netSalesBdt - b.netSalesBdt)[0]
      : null;

  const problemProducts = [...prodPerf.products]
    .filter((p) => p.cancelledUnits + p.returnedUnits > 0)
    .sort((a, b) => b.cancelledUnits + b.returnedUnits - (a.cancelledUnits + a.returnedUnits));

  return {
    selectedYear,
    comparisonYear,
    availableYears,
    annualTotalOrders: orderKpis.totalOrders,
    annualCompletedOrders: orderKpis.completedOrders,
    annualCancelledOrders: orderKpis.cancelledOrders,
    annualReturnedOrders: orderKpis.returnedOrders,
    annualGmvBdt: salesKpis.gmvBdt,
    annualGrossSalesBdt: salesKpis.grossSalesBdt,
    annualNetSalesBdt: salesKpis.netSalesBdt,
    annualRefundBdt: salesKpis.refundAmountBdt,
    annualProductCostBdt: finKpis.totalProductCostBdt,
    annualResellerProfitBdt: finKpis.resellerCommissionEarnedBdt,
    annualPlatformFeeBdt: finKpis.platformCommissionFeeBdt,
    annualAovBdt: salesKpis.averageOrderValueBdt,
    annualUniqueCustomers: annualCustomerSet.size,
    yoySalesGrowth: salesKpis.salesGrowth,
    yoyOrdersGrowth: salesKpis.ordersGrowth,
    yoyProfitGrowth: finKpis.profitGrowth,
    monthlySeries,
    categorySalesBreakdown,
    highlights: {
      bestSalesMonth,
      lowestSalesMonth,
      bestSellingProduct: prodPerf.rankings.bestSelling[0] || null,
      highestRevenueProduct: prodPerf.rankings.highestRevenue[0] || null,
      highestProfitProduct: prodPerf.rankings.highestProfit[0] || null,
      mostCancelledOrReturnedProduct: problemProducts[0] || null,
    },
  };
}

// ============================================================================
// RETURNS, REFUNDS & CANCELLATIONS REPORT (WITHOUT DOUBLE COUNTING)
// ============================================================================

export function computeReturnsAndCancellations(
  resellerOrders: any[],
  productPerformance: ResellerProductAnalyticsItem[]
): ReturnsAndCancellationsReport {
  const totalOrders = resellerOrders.length;
  let cancelledOrdersCount = 0;
  let returnedOrdersCount = 0;
  let refundedOrdersCount = 0;
  let totalCancelledOrReturnedDistinctOrders = 0;
  let totalRefundAmountBdt = 0;

  const pendingRefundOrders: any[] = [];
  const problemOrdersList: any[] = [];
  const reasonMap = new Map<string, { count: number; amountBdt: number }>();

  for (const ord of resellerOrders) {
    const st = classifyOrderStatus(ord);
    if (st.isCancelled) cancelledOrdersCount += 1;
    if (st.isReturned) returnedOrdersCount += 1;
    if (st.isRefunded) refundedOrdersCount += 1;
    totalRefundAmountBdt += st.refundAmountBdt;

    // Distinct problem order count avoids double-counting an order that is both returned and refunded
    if (st.isCancelled || st.isReturned || st.isRefunded) {
      totalCancelledOrReturnedDistinctOrders += 1;
      problemOrdersList.push(ord);

      const timeline = parseOrderTimeline(ord?.timelineJson);
      const lastReasonNote =
        ord?.cancellationReason ||
        ord?.returnReason ||
        timeline
          .slice()
          .reverse()
          .find((t: any) => t?.note)?.note ||
        (st.isCancelled
          ? 'Order Cancelled / Customer Request'
          : st.isReturned
            ? 'Product Return / Delivery Return'
            : 'Refund Issued');

      const normalizedReason = String(lastReasonNote).slice(0, 70);
      const curr = reasonMap.get(normalizedReason) || { count: 0, amountBdt: 0 };
      curr.count += 1;
      curr.amountBdt +=
        st.refundAmountBdt > 0 ? st.refundAmountBdt : safeNumber(ord?.totalAmountBdt, 0);
      reasonMap.set(normalizedReason, curr);
    }

    if (
      (st.isReturned || st.isCancelled) &&
      String(ord?.paymentStatus || '').toUpperCase() === 'PAID' &&
      st.refundAmountBdt <= 0
    ) {
      pendingRefundOrders.push(ord);
    }
  }

  const cancellationRatePercent =
    totalOrders > 0 ? Number(((cancelledOrdersCount / totalOrders) * 100).toFixed(1)) : 0;
  const returnRatePercent =
    totalOrders > 0 ? Number(((returnedOrdersCount / totalOrders) * 100).toFixed(1)) : 0;
  const refundRatePercent =
    totalOrders > 0 ? Number(((refundedOrdersCount / totalOrders) * 100).toFixed(1)) : 0;
  const combinedProblemOrderRatePercent =
    totalOrders > 0
      ? Number(((totalCancelledOrReturnedDistinctOrders / totalOrders) * 100).toFixed(1))
      : 0;

  const reasonsBreakdown = Array.from(reasonMap.entries())
    .map(([reason, data]) => ({
      reason,
      count: data.count,
      amountBdt: Math.round(data.amountBdt),
      sharePercent:
        totalCancelledOrReturnedDistinctOrders > 0
          ? Number(((data.count / totalCancelledOrReturnedDistinctOrders) * 100).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const mostReturnedProducts = [...productPerformance]
    .filter((p) => p.returnedUnits > 0 || p.cancelledUnits > 0)
    .sort((a, b) => b.returnedUnits + b.cancelledUnits - (a.returnedUnits + a.cancelledUnits));

  return {
    cancelledOrdersCount,
    cancellationRatePercent,
    returnedOrdersCount,
    returnRatePercent,
    refundedOrdersCount,
    refundRatePercent,
    totalCancelledOrReturnedDistinctOrders,
    combinedProblemOrderRatePercent,
    totalRefundAmountBdt: Math.round(totalRefundAmountBdt),
    pendingRefundOrders,
    reasonsBreakdown,
    mostReturnedProducts,
    problemOrdersList,
  };
}

// ============================================================================
// TRANSPARENT PERFORMANCE SCORECARD & CONFIGURABLE ALERTS
// ============================================================================

export function computePerformanceScorecard(params: {
  orderKpis: ResellerOrderKpis;
  salesKpis: ResellerSalesKpis;
  customerSummary: ResellerCustomerSummary;
  activeProductsCount: number;
  lastActiveAt: string | null;
  config?: ResellerScorecardConfig;
  nowMs?: number;
}): ResellerPerformanceScorecard {
  const config = params.config || DEFAULT_RESELLER_SCORECARD_CONFIG;
  const nowMs = params.nowMs ?? Date.now();
  const { orderKpis, salesKpis, customerSummary, activeProductsCount, lastActiveAt } = params;

  const hasOrderBaseline = orderKpis.totalOrders >= config.minOrdersForScore;

  // 1. Sales Performance Score (0..100)
  const salesScore = hasOrderBaseline
    ? Math.min(100, Math.round(Math.min(1, salesKpis.netSalesBdt / 25000) * 65 + 35))
    : null;

  // 2. Order Fulfillment Score (0..100)
  const fulfillmentScore = hasOrderBaseline
    ? Math.min(100, Math.max(0, Math.round(orderKpis.fulfillmentRatePercent)))
    : null;

  // 3. Cancellation Rate Score (Lower cancellation = higher score)
  const cancellationScore = hasOrderBaseline
    ? Math.max(0, Math.min(100, Math.round(100 - orderKpis.cancellationRatePercent * 2)))
    : null;

  // 4. Return Rate Score (Lower return = higher score)
  const returnScore = hasOrderBaseline
    ? Math.max(0, Math.min(100, Math.round(100 - orderKpis.returnRatePercent * 2.5)))
    : null;

  // 5. Customer Retention Score
  const retentionScore =
    customerSummary.uniqueCustomers > 0
      ? Math.min(100, Math.round(45 + customerSummary.repeatPurchaseRatePercent * 1.5))
      : null;

  // 6. Product Performance Score
  const productScore =
    activeProductsCount > 0
      ? Math.min(100, Math.round(40 + Math.min(60, activeProductsCount * 10)))
      : 0;

  // 7. Sales Growth Score
  const growthScore = salesKpis.salesGrowth.hasBaseline
    ? Math.max(
        0,
        Math.min(100, Math.round(60 + (salesKpis.salesGrowth.percentage || 0) * 0.8))
      )
    : hasOrderBaseline
      ? 70
      : null;

  // 8. Account Activity Score
  let activityScore = 50;
  if (lastActiveAt) {
    const daysSince = Math.max(0, (nowMs - new Date(lastActiveAt).getTime()) / 86_400_000);
    if (daysSince <= 3) activityScore = 100;
    else if (daysSince <= 7) activityScore = 85;
    else if (daysSince <= 14) activityScore = 70;
    else if (daysSince <= 30) activityScore = 50;
    else activityScore = 25;
  }

  const mapScoreStatus = (
    sc: number | null
  ): ResellerScorecardCategory['status'] => {
    if (sc === null) return 'INSUFFICIENT_DATA';
    if (sc >= 80) return 'EXCELLENT';
    if (sc >= 65) return 'GOOD';
    if (sc >= 45) return 'AVERAGE';
    return 'NEEDS_ATTENTION';
  };

  const categories: ResellerScorecardCategory[] = [
    {
      key: 'salesPerformance',
      labelEn: 'Sales Volume & Revenue',
      labelBn: 'সেলস ভলিউম ও রেভিনিউ',
      score: salesScore,
      weight: config.weights.salesPerformance,
      metricValueLabel: `৳${salesKpis.netSalesBdt.toLocaleString('en-IN')} Net Sales`,
      status: mapScoreStatus(salesScore),
    },
    {
      key: 'orderFulfillment',
      labelEn: 'Order Fulfillment Rate',
      labelBn: 'অর্ডার ডেলিভারি ও ফুলফিলমেন্ট হার',
      score: fulfillmentScore,
      weight: config.weights.orderFulfillment,
      metricValueLabel: hasOrderBaseline
        ? `${orderKpis.fulfillmentRatePercent}% Delivered`
        : 'Insufficient data',
      status: mapScoreStatus(fulfillmentScore),
    },
    {
      key: 'cancellationRate',
      labelEn: 'Cancellation Control',
      labelBn: 'ক্যান্সেলেশন নিয়ন্ত্রণ',
      score: cancellationScore,
      weight: config.weights.cancellationRate,
      metricValueLabel: hasOrderBaseline
        ? `${orderKpis.cancellationRatePercent}% Cancelled`
        : 'Insufficient data',
      status: mapScoreStatus(cancellationScore),
    },
    {
      key: 'returnRate',
      labelEn: 'Return & Refund Health',
      labelBn: 'রিটার্ন ও রিফান্ড হেলথ',
      score: returnScore,
      weight: config.weights.returnRate,
      metricValueLabel: hasOrderBaseline
        ? `${orderKpis.returnRatePercent}% Returned`
        : 'Insufficient data',
      status: mapScoreStatus(returnScore),
    },
    {
      key: 'customerRetention',
      labelEn: 'Customer Retention',
      labelBn: 'কাস্টমার রিটেনশন ও রিপিট অর্ডার',
      score: retentionScore,
      weight: config.weights.customerRetention,
      metricValueLabel:
        customerSummary.uniqueCustomers > 0
          ? `${customerSummary.repeatPurchaseRatePercent}% Repeat Rate`
          : 'Insufficient data',
      status: mapScoreStatus(retentionScore),
    },
    {
      key: 'productPerformance',
      labelEn: 'Catalog & Product Readiness',
      labelBn: 'ক্যাটালগ ও প্রোডাক্ট সক্রিয়তা',
      score: productScore,
      weight: config.weights.productPerformance,
      metricValueLabel: `${activeProductsCount} Active Products`,
      status: mapScoreStatus(productScore),
    },
    {
      key: 'salesGrowth',
      labelEn: 'Period Sales Growth',
      labelBn: 'সেলস প্রবৃদ্ধি (Growth)',
      score: growthScore,
      weight: config.weights.salesGrowth,
      metricValueLabel: salesKpis.salesGrowth.labelEn,
      status: mapScoreStatus(growthScore),
    },
    {
      key: 'accountActivity',
      labelEn: 'Account Activity',
      labelBn: 'অ্যাকাউন্ট তৎপরতা',
      score: activityScore,
      weight: config.weights.accountActivity,
      metricValueLabel: lastActiveAt
        ? `Last active ${new Date(lastActiveAt).toLocaleDateString()}`
        : 'Registered',
      status: mapScoreStatus(activityScore),
    },
  ];

  if (!hasOrderBaseline) {
    return {
      overallScore: null,
      tier: 'INSUFFICIENT_DATA',
      tierLabelEn: 'Insufficient Data',
      tierLabelBn: 'পর্যাপ্ত ডেটা নেই',
      hasSufficientData: false,
      categories,
    };
  }

  let weightedSum = 0;
  let activeWeightSum = 0;
  for (const cat of categories) {
    if (cat.score !== null) {
      weightedSum += cat.score * cat.weight;
      activeWeightSum += cat.weight;
    }
  }

  const overallScore =
    activeWeightSum > 0 ? Math.round(weightedSum / activeWeightSum) : null;

  let tier: PerformanceTier = 'AVERAGE';
  let tierLabelEn = 'Average';
  let tierLabelBn = 'মাঝারি (Average)';

  if (overallScore === null) {
    tier = 'INSUFFICIENT_DATA';
    tierLabelEn = 'Insufficient Data';
    tierLabelBn = 'পর্যাপ্ত ডেটা নেই';
  } else if (overallScore >= 80) {
    tier = 'EXCELLENT';
    tierLabelEn = 'Excellent';
    tierLabelBn = 'চমৎকার (Excellent)';
  } else if (overallScore >= 65) {
    tier = 'GOOD';
    tierLabelEn = 'Good';
    tierLabelBn = 'ভালো (Good)';
  } else if (overallScore >= 45) {
    tier = 'AVERAGE';
    tierLabelEn = 'Average';
    tierLabelBn = 'মাঝারি (Average)';
  } else {
    tier = 'NEEDS_ATTENTION';
    tierLabelEn = 'Needs Attention';
    tierLabelBn = 'নজরদারি প্রয়োজন';
  }

  return {
    overallScore,
    tier,
    tierLabelEn,
    tierLabelBn,
    hasSufficientData: true,
    categories,
  };
}

export function computePerformanceAlerts(params: {
  resellerUser: any;
  orderKpis: ResellerOrderKpis;
  salesKpis: ResellerSalesKpis;
  financialKpis: ResellerFinancialKpis;
  activeProductsCount: number;
  lastActiveAt: string | null;
  scorecard: ResellerPerformanceScorecard;
  config?: ResellerScorecardConfig;
  nowMs?: number;
}): ResellerPerformanceAlert[] {
  const config = params.config || DEFAULT_RESELLER_SCORECARD_CONFIG;
  const nowMs = params.nowMs ?? Date.now();
  const alerts: ResellerPerformanceAlert[] = [];

  if (
    params.orderKpis.totalOrders >= 2 &&
    params.orderKpis.cancellationRatePercent >= config.alertThresholds.maxCancellationRatePercent
  ) {
    alerts.push({
      id: 'alert_high_cancel',
      severity: 'CRITICAL',
      code: 'HIGH_CANCELLATION_RATE',
      titleEn: 'High Order Cancellation Rate',
      titleBn: 'উচ্চ অর্ডার ক্যান্সেলেশন হার',
      messageEn: `Cancellation rate is ${params.orderKpis.cancellationRatePercent}% (${params.orderKpis.cancelledOrders} of ${params.orderKpis.totalOrders} orders), exceeding the ${config.alertThresholds.maxCancellationRatePercent}% threshold.`,
      messageBn: `অর্ডার ক্যান্সেলেশন হার ${params.orderKpis.cancellationRatePercent}%, যা নির্ধারিত ${config.alertThresholds.maxCancellationRatePercent}% সীমার বেশি।`,
      metricLabel: `${params.orderKpis.cancellationRatePercent}% Cancelled`,
    });
  }

  if (
    params.orderKpis.totalOrders >= 2 &&
    params.orderKpis.returnRatePercent >= config.alertThresholds.maxReturnRatePercent
  ) {
    alerts.push({
      id: 'alert_high_return',
      severity: 'WARNING',
      code: 'HIGH_RETURN_RATE',
      titleEn: 'Elevated Product Return Rate',
      titleBn: 'উচ্চ প্রোডাক্ট রিটার্ন হার',
      messageEn: `Return rate is ${params.orderKpis.returnRatePercent}%, exceeding the ${config.alertThresholds.maxReturnRatePercent}% quality threshold.`,
      messageBn: `প্রোডাক্ট রিটার্ন হার ${params.orderKpis.returnRatePercent}%, যা নির্ধারিত সীমার চেয়ে বেশি।`,
      metricLabel: `${params.orderKpis.returnRatePercent}% Returned`,
    });
  }

  if (
    params.salesKpis.salesGrowth.hasBaseline &&
    params.salesKpis.salesGrowth.percentage !== null &&
    params.salesKpis.salesGrowth.percentage <= config.alertThresholds.salesDropAlertPercent
  ) {
    alerts.push({
      id: 'alert_sales_drop',
      severity: 'WARNING',
      code: 'SHARP_SALES_DROP',
      titleEn: 'Significant Sales Decline Detected',
      titleBn: 'সেলস উল্লেখযোগ্য হারে কমেছে',
      messageEn: `Net sales dropped by ${params.salesKpis.salesGrowth.percentage}% compared to the equivalent previous period.`,
      messageBn: `পূর্ববর্তী সময়ের তুলনায় নিট সেলস ${params.salesKpis.salesGrowth.percentage}% হ্রাস পেয়েছে।`,
      metricLabel: `${params.salesKpis.salesGrowth.percentage}% vs prev`,
    });
  }

  if (params.activeProductsCount === 0) {
    alerts.push({
      id: 'alert_zero_products',
      severity: 'WARNING',
      code: 'ZERO_ACTIVE_PRODUCTS',
      titleEn: 'Zero Published Products in Storefront',
      titleBn: 'স্টোরে কোনো সক্রিয় প্রোডাক্ট নেই',
      messageEn: 'This reseller currently has no active published products in their catalog.',
      messageBn: 'এই রিসেলারের স্টোরফ্রন্টে বর্তমানে কোনো প্রকাশিত প্রোডাক্ট নেই।',
      metricLabel: '0 Active Products',
    });
  }

  if (params.financialKpis.pendingWithdrawalsBdt > 0) {
    alerts.push({
      id: 'alert_pending_payout',
      severity: 'INFO',
      code: 'PENDING_WITHDRAWALS',
      titleEn: 'Pending Withdrawal Request Awaiting Settlement',
      titleBn: 'পেন্ডিং উইথড্রয়াল রিকোয়েস্ট রয়েছে',
      messageEn: `Reseller has ৳${params.financialKpis.pendingWithdrawalsBdt.toLocaleString('en-IN')} in pending payout requests.`,
      messageBn: `রিসেলারের ৳${params.financialKpis.pendingWithdrawalsBdt.toLocaleString('en-IN')} পেআউট রিকোয়েস্ট নিষ্পত্তির অপেক্ষায় আছে।`,
      metricLabel: `৳${params.financialKpis.pendingWithdrawalsBdt.toLocaleString('en-IN')} Pending`,
    });
  }

  if (params.resellerUser?.planExpiresAt) {
    const expMs = new Date(params.resellerUser.planExpiresAt).getTime();
    if (Number.isFinite(expMs)) {
      const daysToExpiry = Math.ceil((expMs - nowMs) / 86_400_000);
      if (daysToExpiry <= config.alertThresholds.planExpiryWarningDays) {
        alerts.push({
          id: 'alert_plan_expiry',
          severity: daysToExpiry < 0 ? 'CRITICAL' : 'WARNING',
          code: 'PLAN_EXPIRING_SOON',
          titleEn:
            daysToExpiry < 0
              ? 'Reseller Subscription Plan Expired'
              : 'Subscription Plan Expiring Soon',
          titleBn:
            daysToExpiry < 0
              ? 'রিসেলার সাবস্ক্রিপশন প্ল্যানের মেয়াদ শেষ'
              : 'সাবস্ক্রিপশন প্ল্যানের মেয়াদ শীঘ্রই শেষ হবে',
          messageEn:
            daysToExpiry < 0
              ? `Plan expired ${Math.abs(daysToExpiry)} days ago (${new Date(expMs).toLocaleDateString()}).`
              : `Plan expires in ${daysToExpiry} days (${new Date(expMs).toLocaleDateString()}).`,
          messageBn: `প্ল্যানের মেয়াদ: ${new Date(expMs).toLocaleDateString()}।`,
          metricLabel: daysToExpiry < 0 ? 'Expired' : `${daysToExpiry}d left`,
        });
      }
    }
  }

  if (params.scorecard.tier === 'EXCELLENT') {
    alerts.push({
      id: 'alert_top_performer',
      severity: 'POSITIVE',
      code: 'TOP_PERFORMER',
      titleEn: 'High-Performing Reseller Partner',
      titleBn: 'টপ পারফর্মিং রিসেলার পার্টনার',
      messageEn: `Overall performance score is ${params.scorecard.overallScore}/100 with strong fulfillment and low cancellation rates.`,
      messageBn: `রিসেলারের সামগ্রিক পারফরম্যান্স স্কোর ${params.scorecard.overallScore}/১০০।`,
      metricLabel: `Score ${params.scorecard.overallScore}/100`,
    });
  }

  return alerts;
}

// ============================================================================
// CHRONOLOGICAL ACTIVITY & AUDIT TIMELINE
// ============================================================================

export function buildResellerActivityTimeline(params: {
  resellerUser: any;
  resellerStore: any;
  resellerOrders: any[];
  resellerProducts: any[];
  withdrawals: any[];
  permissions: any[];
  auditLogs: any[];
}): ResellerActivityEvent[] {
  const {
    resellerUser,
    resellerStore,
    resellerOrders,
    resellerProducts,
    withdrawals,
    permissions,
    auditLogs,
  } = params;
  const events: ResellerActivityEvent[] = [];
  const uid = String(resellerUser?.uid || '');

  if (resellerUser?.createdAt) {
    const ms = new Date(resellerUser.createdAt).getTime();
    if (Number.isFinite(ms)) {
      events.push({
        id: `evt_reg_${uid}`,
        timestamp: resellerUser.createdAt,
        timestampMs: ms,
        category: 'ACCOUNT',
        titleEn: 'Reseller Account Registered',
        titleBn: 'রিসেলার অ্যাকাউন্ট নিবন্ধিত হয়েছে',
        descriptionEn: `${resellerUser.fullName || 'Reseller'} joined KenaX Marketplace (${resellerUser.accountStatus || 'APPROVED'}).`,
        descriptionBn: `${resellerUser.fullName || 'রিসেলার'} মার্কেটপ্লেসে যুক্ত হয়েছেন।`,
        statusBadge: resellerUser.accountStatus || 'APPROVED',
      });
    }
  }

  if (resellerStore?.createdAt) {
    const ms = new Date(resellerStore.createdAt).getTime();
    if (Number.isFinite(ms)) {
      events.push({
        id: `evt_store_${resellerStore.id || resellerStore.slug}`,
        timestamp: resellerStore.createdAt,
        timestampMs: ms,
        category: 'STORE',
        titleEn: `Storefront Configured: ${resellerStore.name}`,
        titleBn: `স্টোরফ্রন্ট তৈরি: ${resellerStore.name}`,
        descriptionEn: `Public store slug /s/${resellerStore.slug} (${resellerStore.status || 'LIVE'}).`,
        descriptionBn: `স্টোর লিংক: /s/${resellerStore.slug}`,
        referenceId: resellerStore.slug,
        statusBadge: resellerStore.status || 'LIVE',
      });
    }
  }

  for (const prod of resellerProducts || []) {
    if (!prod?.createdAt) continue;
    const ms = new Date(prod.createdAt).getTime();
    if (!Number.isFinite(ms)) continue;
    events.push({
      id: `evt_prod_${prod.id}`,
      timestamp: prod.createdAt,
      timestampMs: ms,
      category: 'PRODUCT',
      titleEn: `Product Listed: ${prod.title}`,
      titleBn: `প্রোডাক্ট যুক্ত হয়েছে: ${prod.title}`,
      descriptionEn: `SKU: ${prod.sku || 'N/A'} • Selling Price: ৳${safeNumber(prod.sellingPriceBdt, 0)}`,
      descriptionBn: `SKU: ${prod.sku || 'N/A'} • বিক্রয়মূল্য: ৳${safeNumber(prod.sellingPriceBdt, 0)}`,
      referenceId: String(prod.id),
      amountBdt: safeNumber(prod.sellingPriceBdt, 0),
      statusBadge: prod.status || 'PUBLISHED',
    });
  }

  for (const ord of resellerOrders || []) {
    if (ord?.createdAt) {
      const ms = new Date(ord.createdAt).getTime();
      if (Number.isFinite(ms)) {
        events.push({
          id: `evt_ord_${ord.id}`,
          timestamp: ord.createdAt,
          timestampMs: ms,
          category: 'ORDER',
          titleEn: `Order #${ord.orderNumber || ord.id} (${ord.orderStatus || 'PENDING'})`,
          titleBn: `অর্ডার #${ord.orderNumber || ord.id} (${ord.orderStatus || 'PENDING'})`,
          descriptionEn: `Customer: ${ord.customerName || 'Guest'} • Total: ৳${safeNumber(ord.totalAmountBdt, 0)} • Profit: ৳${safeNumber(ord.totalResellerProfitBdt, 0)}`,
          descriptionBn: `কাস্টমার: ${ord.customerName || 'Guest'} • মোট: ৳${safeNumber(ord.totalAmountBdt, 0)}`,
          referenceId: String(ord.orderNumber || ord.id),
          amountBdt: safeNumber(ord.totalAmountBdt, 0),
          statusBadge: ord.orderStatus || 'PENDING',
        });
      }
    }
  }

  for (const w of withdrawals || []) {
    if (String(w?.resellerUid || '') !== uid) continue;
    if (w?.createdAt) {
      const ms = new Date(w.createdAt).getTime();
      if (Number.isFinite(ms)) {
        events.push({
          id: `evt_wd_${w.id}`,
          timestamp: w.createdAt,
          timestampMs: ms,
          category: 'FINANCE',
          titleEn: `Withdrawal Request (${w.method || 'MFS'}) — ${w.status || 'PENDING'}`,
          titleBn: `উইথড্রয়াল রিকোয়েস্ট (${w.method || 'MFS'}) — ${w.status || 'PENDING'}`,
          descriptionEn: `Amount: ৳${safeNumber(w.amountBdt, 0)} • Account: ${w.accountDetails || 'N/A'}${w.trxId ? ` • TrxID: ${w.trxId}` : ''}`,
          descriptionBn: `পরিমাণ: ৳${safeNumber(w.amountBdt, 0)} • মাধ্যম: ${w.method || 'MFS'}`,
          referenceId: String(w.id),
          amountBdt: safeNumber(w.amountBdt, 0),
          statusBadge: w.status || 'PENDING',
        });
      }
    }
  }

  for (const perm of permissions || []) {
    if (String(perm?.resellerUid || '') !== uid) continue;
    if (perm?.createdAt) {
      const ms = new Date(perm.createdAt).getTime();
      if (Number.isFinite(ms)) {
        events.push({
          id: `evt_perm_${perm.id}`,
          timestamp: perm.createdAt,
          timestampMs: ms,
          category: 'PERMISSION',
          titleEn: `Catalog Access Request (${perm.status || 'PENDING'})`,
          titleBn: `ক্যাটালগ পারমিশন রিকোয়েস্ট (${perm.status || 'PENDING'})`,
          descriptionEn: `Requested access for Marketplace Product #${perm.marketplaceProductId}`,
          descriptionBn: `মার্কেটপ্লেস প্রোডাক্ট #${perm.marketplaceProductId}-এর অনুমোদন আবেদন`,
          referenceId: String(perm.id),
          statusBadge: perm.status || 'PENDING',
        });
      }
    }
  }

  for (const log of auditLogs || []) {
    const matchesTarget =
      String(log?.targetId || '') === uid || String(log?.actorUid || '') === uid;
    if (!matchesTarget || !log?.createdAt) continue;
    const ms = new Date(log.createdAt).getTime();
    if (!Number.isFinite(ms)) continue;
    events.push({
      id: `evt_audit_${log.id}`,
      timestamp: log.createdAt,
      timestampMs: ms,
      category: 'GOVERNANCE',
      titleEn: `Governance Audit: ${log.actionType || 'ACTION'}`,
      titleBn: `গভর্নেন্স অডিট: ${log.actionType || 'ACTION'}`,
      descriptionEn: `Target: ${log.targetType || 'RESELLER'} (${log.targetId || uid})`,
      descriptionBn: `টার্গেট: ${log.targetType || 'RESELLER'}`,
      referenceId: String(log.id),
      statusBadge: log.actionType || 'AUDIT',
    });
  }

  return events.sort((a, b) => b.timestampMs - a.timestampMs);
}

// ============================================================================
// RESELLER DIRECTORY BUILDER, FILTERING, SORTING & PAGINATION
// ============================================================================

export function buildResellerDirectoryRows(params: {
  users: any[];
  stores: any[];
  orders: any[];
  resellerProducts: any[];
  marketplaceProducts: any[];
  withdrawals: any[];
  plans: any[];
  filters?: ResellerDirectoryFilters;
  scorecardConfig?: ResellerScorecardConfig;
}): {
  allRows: ResellerDirectoryRow[];
  filteredRows: ResellerDirectoryRow[];
  paginatedRows: ResellerDirectoryRow[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  summaryTotals: {
    totalResellers: number;
    activeResellers: number;
    pendingResellers: number;
    suspendedResellers: number;
    totalAttributedNetSalesBdt: number;
    totalAttributedOrders: number;
    totalCommissionEarnedBdt: number;
    totalWalletBalanceBdt: number;
  };
} {
  const {
    users = [],
    stores = [],
    orders = [],
    resellerProducts = [],
    marketplaceProducts = [],
    plans = [],
    filters = {},
    scorecardConfig = DEFAULT_RESELLER_SCORECARD_CONFIG,
  } = params;

  const planLookup = new Map<string, any>();
  for (const pl of plans) {
    if (pl?.id) planLookup.set(String(pl.id), pl);
  }

  // Identify all reseller accounts (or users who own stores / have reseller role)
  const resellerUsers = users.filter((u) => {
    const r = String(u?.role || '').toUpperCase();
    return r === 'RESELLER' || (!STAFF_ROLE_SET.has(r) && u?.storeSlug);
  });

  // Also ensure any store owner not in resellerUsers is represented
  const seenUids = new Set<string>(resellerUsers.map((u) => String(u.uid)));
  const combinedResellers = [...resellerUsers];
  for (const st of stores) {
    const ownerUid = String(st?.ownerUid || st?.resellerUid || '');
    if (ownerUid && !seenUids.has(ownerUid)) {
      const matchedUser = users.find((u) => String(u.uid) === ownerUid);
      if (matchedUser) {
        seenUids.add(ownerUid);
        combinedResellers.push(matchedUser);
      }
    }
  }

  const yearFilter = filters.year && filters.year !== 'ALL' ? Number(filters.year) : null;

  const allRows: ResellerDirectoryRow[] = combinedResellers.map((u) => {
    const uid = String(u.uid || '');
    const store = stores.find(
      (s) =>
        String(s?.ownerUid || '') === uid ||
        String(s?.resellerUid || '') === uid ||
        (u?.storeSlug && String(s?.slug || '').toLowerCase() === String(u.storeSlug).toLowerCase())
    );
    const storeSlug = String(u.storeSlug || store?.slug || '');
    const storeName = String(
      store?.name || u.storeName || u.businessName || `${u.fullName || 'Reseller'} Store`
    );

    const resellerOrdersAll = orders.filter((ord) =>
      doesOrderBelongToReseller(ord, uid, storeSlug)
    );
    const resellerOrders = yearFilter
      ? resellerOrdersAll.filter((ord) => {
          const dt = new Date(ord?.createdAt || 0);
          return Number.isFinite(dt.getTime()) && dt.getFullYear() === yearFilter;
        })
      : resellerOrdersAll;

    const orderKpis = computeResellerOrderKpis(resellerOrders);
    const salesKpis = computeResellerSalesKpis(resellerOrders, [], 30);
    const ownedProds = resellerProducts.filter((p) =>
      doesProductBelongToReseller(p, uid, storeSlug)
    );
    const activeProds = ownedProds.filter(
      (p) => String(p?.status || 'PUBLISHED').toUpperCase() === 'PUBLISHED'
    );

    const commissionEarnedBdt = resellerOrders.reduce((acc, ord) => {
      const st = classifyOrderStatus(ord);
      if (st.isCancelled || st.isReturned || st.isFailed) return acc;
      return acc + safeNumber(ord?.totalResellerProfitBdt, 0);
    }, 0);

    // Determine lastActiveAt from latest order, product, or registration
    const timestamps: number[] = [];
    if (u.createdAt) timestamps.push(new Date(u.createdAt).getTime());
    for (const o of resellerOrdersAll) {
      if (o?.createdAt) timestamps.push(new Date(o.createdAt).getTime());
    }
    for (const p of ownedProds) {
      if (p?.createdAt) timestamps.push(new Date(p.createdAt).getTime());
    }
    const validTimestamps = timestamps.filter((t) => Number.isFinite(t));
    const lastActiveAt =
      validTimestamps.length > 0
        ? new Date(Math.max(...validTimestamps)).toISOString()
        : u.createdAt || null;

    const customerSummary = computeResellerCustomerAnalytics(resellerOrders);
    const scorecard = computePerformanceScorecard({
      orderKpis,
      salesKpis,
      customerSummary,
      activeProductsCount: activeProds.length,
      lastActiveAt,
      config: scorecardConfig,
    });

    const planObj = planLookup.get(String(u.planId || ''));

    return {
      uid,
      fullName: String(u.fullName || storeName || 'Reseller Partner'),
      businessName: String(u.businessName || storeName),
      storeName,
      storeSlug,
      customDomain: String(store?.customDomain || ''),
      email: String(u.email || store?.contactEmail || 'N/A'),
      phone: String(u.phone || store?.contactPhone || 'N/A'),
      maskedEmail: maskEmailAddress(u.email || store?.contactEmail),
      maskedPhone: maskPhoneNumber(u.phone || store?.contactPhone),
      accountStatus: String(u.accountStatus || 'APPROVED').toUpperCase(),
      planId: String(u.planId || 'plan_free'),
      planNameEn: String(planObj?.nameEn || u.planId || 'Starter Plan'),
      planNameBn: String(planObj?.nameBn || planObj?.nameEn || u.planId || 'স্টার্টার প্ল্যান'),
      planExpiresAt: u.planExpiresAt || null,
      createdAt: String(u.createdAt || store?.createdAt || new Date().toISOString()),
      lastActiveAt,
      totalOrders: orderKpis.totalOrders,
      completedOrders: orderKpis.completedOrders,
      pendingOrders:
        orderKpis.pendingOrders +
        orderKpis.confirmedOrders +
        orderKpis.processingOrders +
        orderKpis.shippedOrders,
      cancelledOrders: orderKpis.cancelledOrders,
      returnedOrders: orderKpis.returnedOrders,
      gmvBdt: salesKpis.gmvBdt,
      grossSalesBdt: salesKpis.grossSalesBdt,
      netSalesBdt: salesKpis.netSalesBdt,
      refundAmountBdt: salesKpis.refundAmountBdt,
      commissionEarnedBdt: Math.round(commissionEarnedBdt),
      walletBalanceBdt: Math.round(safeNumber(u.walletBalanceBdt, 0)),
      pendingSettlementBdt: Math.round(safeNumber(u.pendingSettlementBdt, 0)),
      totalProductsListed: ownedProds.length,
      activeProductsCount: activeProds.length,
      overallScore: scorecard.overallScore,
      performanceTier: scorecard.tier,
      rawUser: u,
      rawStore: store || null,
    };
  });

  // Apply Directory Filters
  const q = String(filters.searchQuery || '')
    .trim()
    .toLowerCase();
  const statusFilter = String(filters.accountStatus || 'ALL').toUpperCase();
  const planFilter = String(filters.planId || 'ALL');
  const tierFilter = String(filters.performanceTier || 'ALL').toUpperCase();

  const filteredRows = allRows.filter((row) => {
    if (q) {
      const hay =
        `${row.uid} ${row.fullName} ${row.businessName} ${row.storeName} ${row.storeSlug} ${row.email} ${row.phone}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (statusFilter !== 'ALL' && row.accountStatus !== statusFilter) {
      return false;
    }
    if (planFilter !== 'ALL' && row.planId !== planFilter) {
      return false;
    }
    if (tierFilter !== 'ALL' && row.performanceTier !== tierFilter) {
      return false;
    }
    if (
      filters.minSalesBdt !== undefined &&
      filters.minSalesBdt !== null &&
      row.netSalesBdt < filters.minSalesBdt
    ) {
      return false;
    }
    if (
      filters.maxSalesBdt !== undefined &&
      filters.maxSalesBdt !== null &&
      row.netSalesBdt > filters.maxSalesBdt
    ) {
      return false;
    }
    if (
      filters.minOrders !== undefined &&
      filters.minOrders !== null &&
      row.totalOrders < filters.minOrders
    ) {
      return false;
    }
    return true;
  });

  // Sort
  const sortBy = filters.sortBy || 'NET_SALES_DESC';
  filteredRows.sort((a, b) => {
    switch (sortBy) {
      case 'ORDERS_DESC':
        return b.totalOrders - a.totalOrders || b.netSalesBdt - a.netSalesBdt;
      case 'COMMISSION_DESC':
        return b.commissionEarnedBdt - a.commissionEarnedBdt;
      case 'SCORE_DESC':
        return (b.overallScore ?? -1) - (a.overallScore ?? -1);
      case 'NEWEST':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'NAME_ASC':
        return a.fullName.localeCompare(b.fullName);
      case 'NET_SALES_DESC':
      default:
        return b.netSalesBdt - a.netSalesBdt || b.totalOrders - a.totalOrders;
    }
  });

  // Pagination
  const pageSize = Math.max(1, safeNumber(filters.pageSize, 10));
  const totalCount = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(totalPages, Math.max(1, safeNumber(filters.page, 1)));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedRows = filteredRows.slice(startIndex, startIndex + pageSize);

  const summaryTotals = {
    totalResellers: allRows.length,
    activeResellers: allRows.filter((r) => r.accountStatus === 'APPROVED').length,
    pendingResellers: allRows.filter((r) => r.accountStatus === 'PENDING').length,
    suspendedResellers: allRows.filter((r) => r.accountStatus === 'SUSPENDED').length,
    totalAttributedNetSalesBdt: allRows.reduce((acc, r) => acc + r.netSalesBdt, 0),
    totalAttributedOrders: allRows.reduce((acc, r) => acc + r.totalOrders, 0),
    totalCommissionEarnedBdt: allRows.reduce((acc, r) => acc + r.commissionEarnedBdt, 0),
    totalWalletBalanceBdt: allRows.reduce((acc, r) => acc + r.walletBalanceBdt, 0),
  };

  return {
    allRows,
    filteredRows,
    paginatedRows,
    totalCount,
    totalPages,
    currentPage,
    summaryTotals,
  };
}

const STAFF_ROLE_SET = new Set([
  'SUPER_ADMIN',
  'OPERATIONS_ADMIN',
  'CATALOG_MANAGER',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
]);

// ============================================================================
// CSV / EXCEL-COMPATIBLE REPORT GENERATOR
// ============================================================================

export type ResellerExportReportType =
  | 'FULL_SUMMARY'
  | 'YEARLY_REPORT'
  | 'MONTHLY_SALES'
  | 'ORDER_HISTORY'
  | 'PRODUCT_PERFORMANCE'
  | 'COMMISSION_WALLET'
  | 'RETURNS_REFUNDS'
  | 'ALL_RESELLERS_COMPARISON';

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateResellerAnalyticsCsv(params: {
  reportType: ResellerExportReportType;
  resellerRow?: ResellerDirectoryRow | null;
  periodLabel: string;
  orderKpis?: ResellerOrderKpis;
  salesKpis?: ResellerSalesKpis;
  financialKpis?: ResellerFinancialKpis;
  yearlyReport?: YearlyPerformanceReport;
  orders?: any[];
  products?: ResellerProductAnalyticsItem[];
  withdrawals?: any[];
  returnsReport?: ReturnsAndCancellationsReport;
  allResellers?: ResellerDirectoryRow[];
}): { filename: string; csvContent: string } {
  const nowIso = new Date().toISOString();
  const resellerSlug = params.resellerRow?.storeSlug || params.resellerRow?.uid || 'marketplace';
  const lines: string[][] = [];

  // Metadata Header Block
  lines.push(['KenaX Marketplace — Super Admin Reseller Performance & Analytics Export']);
  lines.push(['Report Type', params.reportType]);
  lines.push(['Generated At (UTC)', nowIso]);
  lines.push(['Reporting Period', params.periodLabel]);
  lines.push(['Currency', 'BDT (৳)']);
  if (params.resellerRow) {
    lines.push([
      'Reseller Account',
      `${params.resellerRow.fullName} (${params.resellerRow.uid})`,
      'Storefront',
      `${params.resellerRow.storeName} (/s/${params.resellerRow.storeSlug})`,
    ]);
  }
  lines.push([]); // Blank separator row

  switch (params.reportType) {
    case 'FULL_SUMMARY': {
      lines.push(['Metric Category', 'Metric Name', 'Value', 'Definition / Notes']);
      if (params.orderKpis) {
        lines.push(['Orders', 'Total Orders', String(params.orderKpis.totalOrders), 'All orders attributed to reseller in period']);
        lines.push(['Orders', 'Completed Orders', String(params.orderKpis.completedOrders), 'Orders with status DELIVERED and payment PAID']);
        lines.push(['Orders', 'Cancelled Orders', String(params.orderKpis.cancelledOrders), `Cancellation Rate: ${params.orderKpis.cancellationRatePercent}%`]);
        lines.push(['Orders', 'Returned Orders', String(params.orderKpis.returnedOrders), `Return Rate: ${params.orderKpis.returnRatePercent}%`]);
      }
      if (params.salesKpis) {
        lines.push(['Sales', 'Gross Merchandise Value (GMV BDT)', String(params.salesKpis.gmvBdt), 'Total value of all placed orders']);
        lines.push(['Sales', 'Gross Sales (BDT)', String(params.salesKpis.grossSalesBdt), 'Non-cancelled order value before discounts/refunds']);
        lines.push(['Sales', 'Total Discounts (BDT)', String(params.salesKpis.totalDiscountBdt), 'Promotional & coupon discounts applied']);
        lines.push(['Sales', 'Net Sales (BDT)', String(params.salesKpis.netSalesBdt), 'Valid non-cancelled/non-returned sales minus refunds']);
        lines.push(['Sales', 'Refund Amount (BDT)', String(params.salesKpis.refundAmountBdt), 'Total refunded BDT']);
        lines.push(['Sales', 'Average Order Value (AOV BDT)', String(params.salesKpis.averageOrderValueBdt), 'Net Sales / Valid Orders']);
        lines.push(['Sales', 'Sales Growth', params.salesKpis.salesGrowth.labelEn, 'Comparison against equivalent previous period']);
      }
      if (params.financialKpis) {
        lines.push([
          'Finance',
          'Total Product Cost (BDT)',
          params.financialKpis.totalProductCostBdt !== null
            ? String(params.financialKpis.totalProductCostBdt)
            : 'Data unavailable',
          'Wholesale/base cost of fulfilled items',
        ]);
        lines.push(['Finance', 'Reseller Commission Earned (BDT)', String(params.financialKpis.resellerCommissionEarnedBdt), 'Total reseller profit margin earned']);
        lines.push(['Finance', 'Commission Paid (BDT)', String(params.financialKpis.commissionPaidBdt), 'Realized profit from completed & paid orders']);
        lines.push(['Finance', 'Commission Pending (BDT)', String(params.financialKpis.commissionPendingBdt), 'Pending settlement from in-progress orders']);
        lines.push(['Finance', 'Platform Commission Fee (BDT)', String(params.financialKpis.platformCommissionFeeBdt), 'Marketplace platform fee']);
        lines.push(['Finance', 'Current Wallet Balance (BDT)', String(params.financialKpis.currentWalletBalanceBdt), 'Current reseller wallet balance']);
        lines.push(['Finance', 'Completed Withdrawals (BDT)', String(params.financialKpis.completedWithdrawalsBdt), 'Disbursed payout total']);
      }
      break;
    }

    case 'YEARLY_REPORT':
    case 'MONTHLY_SALES': {
      const yr = params.yearlyReport;
      lines.push([
        'Month',
        'Year',
        'Total Orders',
        'Completed Orders',
        'Cancelled Orders',
        'Returned Orders',
        'GMV (BDT)',
        'Gross Sales (BDT)',
        'Net Sales (BDT)',
        'Refunds (BDT)',
        'Reseller Commission (BDT)',
        'Platform Fee (BDT)',
        'Unique Customers',
        `Comparison Year (${yr?.comparisonYear || ''}) Net Sales (BDT)`,
      ]);
      for (const m of yr?.monthlySeries || []) {
        lines.push([
          m.monthShortEn,
          String(yr?.selectedYear || ''),
          String(m.totalOrders),
          String(m.completedOrders),
          String(m.cancelledOrders),
          String(m.returnedOrders),
          String(m.gmvBdt),
          String(m.grossSalesBdt),
          String(m.netSalesBdt),
          String(m.refundAmountBdt),
          String(m.resellerProfitBdt),
          String(m.platformFeeBdt),
          String(m.uniqueCustomers),
          String(m.comparisonNetSalesBdt),
        ]);
      }
      break;
    }

    case 'ORDER_HISTORY': {
      lines.push([
        'Order ID',
        'Order Date',
        'Customer Name',
        'Customer Phone',
        'Items Count',
        'Order Total (BDT)',
        'Discount (BDT)',
        'Shipping (BDT)',
        'Refund (BDT)',
        'Reseller Commission (BDT)',
        'Platform Fee (BDT)',
        'Payment Method',
        'Payment Status',
        'Order Status',
        'Delivery Status',
      ]);
      for (const o of params.orders || []) {
        const items = parseOrderItemsSnapshot(o?.itemsSnapshotJson);
        const qty = items.reduce((a, b) => a + Math.max(1, safeNumber(b?.quantity, 1)), 0) || 1;
        lines.push([
          String(o?.orderNumber || o?.id || ''),
          String(o?.createdAt || ''),
          String(o?.customerName || ''),
          String(o?.customerPhone || ''),
          String(qty),
          String(safeNumber(o?.totalAmountBdt, 0)),
          String(safeNumber(o?.discountAmountBdt, 0)),
          String(safeNumber(o?.shippingFeeBdt, 0)),
          String(safeNumber(o?.refundAmountBdt, 0)),
          String(safeNumber(o?.totalResellerProfitBdt, 0)),
          String(safeNumber(o?.platformCommissionBdt, 0)),
          String(o?.paymentMethod || ''),
          String(o?.paymentStatus || ''),
          String(o?.orderStatus || ''),
          String(o?.deliveryStatus || ''),
        ]);
      }
      break;
    }

    case 'PRODUCT_PERFORMANCE': {
      lines.push([
        'Product ID',
        'SKU',
        'Product Name',
        'Category',
        'Status',
        'Stock Qty',
        'Selling Price (BDT)',
        'Wholesale Cost (BDT)',
        'Units Sold',
        'Order Count',
        'Gross Sales (BDT)',
        'Net Sales (BDT)',
        'Refunds (BDT)',
        'Profit Contribution (BDT)',
        'Return Rate (%)',
        'Cancellation Rate (%)',
        'Trend',
      ]);
      for (const p of params.products || []) {
        lines.push([
          p.productId,
          p.sku,
          p.title,
          p.category,
          p.status,
          String(p.stockQty),
          String(p.sellingPriceBdt),
          p.wholesaleCostBdt !== null ? String(p.wholesaleCostBdt) : 'Data unavailable',
          String(p.unitsSold),
          String(p.orderCount),
          String(p.grossSalesBdt),
          String(p.netSalesBdt),
          String(p.refundAmountBdt),
          String(p.profitContributionBdt),
          String(p.returnRatePercent),
          String(p.cancellationRatePercent),
          p.salesTrend,
        ]);
      }
      break;
    }

    case 'COMMISSION_WALLET': {
      lines.push([
        'Transaction / Withdrawal ID',
        'Date',
        'Method',
        'Account Details',
        'Amount (BDT)',
        'Status',
        'Bank/MFS TrxID',
      ]);
      for (const w of params.withdrawals || []) {
        lines.push([
          String(w?.id || ''),
          String(w?.createdAt || ''),
          String(w?.method || ''),
          String(w?.accountDetails || ''),
          String(safeNumber(w?.amountBdt, 0)),
          String(w?.status || ''),
          String(w?.trxId || ''),
        ]);
      }
      break;
    }

    case 'RETURNS_REFUNDS': {
      lines.push([
        'Order ID',
        'Date',
        'Customer Name',
        'Order Status',
        'Payment Status',
        'Order Amount (BDT)',
        'Refund Amount (BDT)',
      ]);
      for (const o of params.returnsReport?.problemOrdersList || []) {
        lines.push([
          String(o?.orderNumber || o?.id || ''),
          String(o?.createdAt || ''),
          String(o?.customerName || ''),
          String(o?.orderStatus || ''),
          String(o?.paymentStatus || ''),
          String(safeNumber(o?.totalAmountBdt, 0)),
          String(safeNumber(o?.refundAmountBdt, 0)),
        ]);
      }
      break;
    }

    case 'ALL_RESELLERS_COMPARISON': {
      lines.push([
        'Reseller UID',
        'Reseller Name',
        'Store Name',
        'Store Slug',
        'Status',
        'Plan',
        'Total Orders',
        'Completed Orders',
        'Cancelled Orders',
        'GMV (BDT)',
        'Net Sales (BDT)',
        'Refunds (BDT)',
        'Commission Earned (BDT)',
        'Wallet Balance (BDT)',
        'Performance Score',
        'Performance Tier',
      ]);
      for (const r of params.allResellers || []) {
        lines.push([
          r.uid,
          r.fullName,
          r.storeName,
          r.storeSlug,
          r.accountStatus,
          r.planNameEn,
          String(r.totalOrders),
          String(r.completedOrders),
          String(r.cancelledOrders),
          String(r.gmvBdt),
          String(r.netSalesBdt),
          String(r.refundAmountBdt),
          String(r.commissionEarnedBdt),
          String(r.walletBalanceBdt),
          r.overallScore !== null ? String(r.overallScore) : 'Insufficient data',
          r.performanceTier,
        ]);
      }
      break;
    }
  }

  const csvContent = lines
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\n');

  const dateStamp = nowIso.slice(0, 10);
  const filename = `kenax_${resellerSlug}_${params.reportType.toLowerCase()}_${dateStamp}.csv`;

  return { filename, csvContent };
}
