import {
  ALL_THEME_DESIGN_MODULES,
  ADMIN_RBAC_MODULES,
  DEFAULT_DEMO_TUTORIALS,
  DEFAULT_MARKETPLACE_FOOTER_CMS,
  DEFAULT_ROLE_FEATURE_PERMISSIONS,
  LanguageCode,
  STAFF_ROLES,
  resolveStaffFeaturePermissions,
} from './businessRules';

export const CHART_COLORS = [
  '#4F46E5', // Indigo 600
  '#10B981', // Emerald 500
  '#F59E0B', // Amber 500
  '#0EA5E9', // Sky 500
  '#8B5CF6', // Violet 500
  '#EC4899', // Pink 500
  '#EF4444', // Rose 500
  '#64748B', // Slate 500 (Other)
] as const;

export interface RawPieSliceInput {
  id?: string;
  labelEn: string;
  labelBn: string;
  value: number;
  color?: string;
}

export interface SmartPieSlice {
  id: string;
  name: string;
  value: number;
  percent: number;
  percentLabel: string;
  color: string;
}

export interface SmartPieResult {
  slices: SmartPieSlice[];
  total: number;
  isEmpty: boolean;
  dominantSlice: SmartPieSlice | null;
}

export function prepareSmartPieData(
  rawSlices: RawPieSliceInput[],
  lang: LanguageCode = 'bn',
  options?: {
    maxSlices?: number;
    minSlicePercent?: number;
  }
): SmartPieResult {
  const maxSlices = options?.maxSlices ?? 5;
  const minSlicePercent = options?.minSlicePercent ?? 3;

  const valid = (rawSlices || [])
    .map((item, idx) => ({
      id: item.id || `slice-${idx}`,
      name: lang === 'bn' ? item.labelBn : item.labelEn,
      value: Number.isFinite(Number(item.value)) ? Math.max(0, Number(item.value)) : 0,
      color: item.color,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = valid.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0 || valid.length === 0) {
    return {
      slices: [],
      total: 0,
      isEmpty: true,
      dominantSlice: null,
    };
  }

  // Group excess slices or tiny tail slivers into "Other / অন্যান্য"
  const kept: typeof valid = [];
  let otherSum = 0;

  for (let i = 0; i < valid.length; i++) {
    const item = valid[i];
    const pct = (item.value / total) * 100;
    const remainingCount = valid.length - i;
    const isBeyondLimit = kept.length >= maxSlices;
    const isTinyTail = kept.length >= 3 && pct < minSlicePercent && (remainingCount >= 2 || otherSum > 0);
    if (isBeyondLimit || isTinyTail) {
      otherSum += item.value;
    } else {
      kept.push(item);
    }
  }

  if (otherSum > 0) {
    kept.push({
      id: 'other',
      name: lang === 'bn' ? 'অন্যান্য' : 'Other',
      value: otherSum,
      color: '#64748B',
    });
  }

  const slices: SmartPieSlice[] = kept.map((item, idx) => {
    const pct = (item.value / total) * 100;
    const percentLabel = pct > 0 && pct < 1 ? '<1%' : `${pct.toFixed(1)}%`;
    return {
      id: item.id,
      name: item.name,
      value: Math.round(item.value * 100) / 100,
      percent: pct,
      percentLabel,
      color: item.color || CHART_COLORS[idx % (CHART_COLORS.length - 1)],
    };
  });

  return {
    slices,
    total: Math.round(total * 100) / 100,
    isEmpty: false,
    dominantSlice: slices[0] || null,
  };
}

export type ChartValueFormat = 'count' | 'bdt' | 'percent';

export interface SmartPieChartSpec {
  kind: 'pie';
  id: string;
  titleEn: string;
  titleBn: string;
  centerLabelEn: string;
  centerLabelBn: string;
  valueFormat: ChartValueFormat;
  pie: SmartPieResult;
}

export interface GraphSeriesConfig {
  key: string;
  labelEn: string;
  labelBn: string;
  color: string;
  type?: 'bar' | 'area' | 'line';
}

export interface SmartGraphChartSpec {
  kind: 'area' | 'bar' | 'horizontalBar' | 'composed';
  id: string;
  titleEn: string;
  titleBn: string;
  valueFormat: ChartValueFormat;
  secondaryFormat?: ChartValueFormat;
  data: Array<Record<string, any>>;
  xKey: string;
  series: GraphSeriesConfig[];
  colSpan?: 1 | 2;
}

export type AdminChartSpec = SmartPieChartSpec | SmartGraphChartSpec;

function formatShortDate(dateInput: any, lang: LanguageCode): string {
  const dt = new Date(dateInput || 0);
  if (Number.isNaN(dt.getTime())) return lang === 'bn' ? 'অজানা' : 'Unknown';
  const month = dt.toLocaleString('en-US', { month: 'short' });
  const day = dt.getDate();
  return `${month} ${day}`;
}

function buildDailyOrderTrend(orders: any[], lang: LanguageCode, maxDays = 14) {
  const byDay = new Map<
    string,
    { sortKey: number; label: string; grossBdt: number; completedBdt: number; orders: number; delivered: number }
  >();

  for (const ord of orders || []) {
    const dt = new Date(ord.createdAt || Date.now());
    const validDt = Number.isNaN(dt.getTime()) ? new Date() : dt;
    const dayKey = `${validDt.getFullYear()}-${String(validDt.getMonth() + 1).padStart(2, '0')}-${String(
      validDt.getDate()
    ).padStart(2, '0')}`;
    const existing = byDay.get(dayKey) || {
      sortKey: new Date(validDt.getFullYear(), validDt.getMonth(), validDt.getDate()).getTime(),
      label: formatShortDate(validDt, lang),
      grossBdt: 0,
      completedBdt: 0,
      orders: 0,
      delivered: 0,
    };

    const amount = Number(ord.totalAmountBdt || 0);
    const status = String(ord.orderStatus || '').toUpperCase();
    existing.orders += 1;
    if (status !== 'CANCELLED') {
      existing.grossBdt += amount;
    }
    if (status === 'DELIVERED') {
      existing.completedBdt += amount;
      existing.delivered += 1;
    }
    byDay.set(dayKey, existing);
  }

  return Array.from(byDay.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-maxDays);
}

function parseJsonArraySafe(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildAdminTabCharts(
  tab: string,
  data: any,
  lang: LanguageCode = 'bn',
  options?: {
    tutorials?: any[];
    footerCms?: any;
    themeDesignPermissionPolicy?: any;
  }
): AdminChartSpec[] {
  const stats = data?.stats || {};
  const users: any[] = Array.isArray(data?.users) ? data.users : [];
  const orders: any[] = Array.isArray(data?.orders) ? data.orders : [];
  const stores: any[] = Array.isArray(data?.stores) ? data.stores : [];
  const leaderboard: any[] = Array.isArray(data?.leaderboard) ? data.leaderboard : [];
  const resellerProducts: any[] = Array.isArray(data?.resellerProducts) ? data.resellerProducts : [];
  const marketplaceProducts: any[] = Array.isArray(data?.marketplaceProducts)
    ? data.marketplaceProducts
    : [];
  const brands: any[] = Array.isArray(data?.brands) ? data.brands : [];
  const sources: any[] = Array.isArray(data?.sources) ? data.sources : [];
  const permissions: any[] = Array.isArray(data?.permissions) ? data.permissions : [];
  const plans: any[] = Array.isArray(data?.plans) ? data.plans : [];
  const features: any[] = Array.isArray(data?.features) ? data.features : [];
  const ledger: any[] = Array.isArray(data?.ledger) ? data.ledger : [];
  const withdrawals: any[] = Array.isArray(data?.withdrawals) ? data.withdrawals : [];
  const notifications: any[] = Array.isArray(data?.notifications) ? data.notifications : [];
  const auditLogs: any[] = Array.isArray(data?.auditLogs) ? data.auditLogs : [];
  const copyrightClaims: any[] = Array.isArray(data?.copyrightClaims) ? data.copyrightClaims : [];
  const serviceOrders: any[] = Array.isArray(data?.serviceOrders) ? data.serviceOrders : [];
  const serviceCatalog: any[] = Array.isArray(data?.serviceCatalog) ? data.serviceCatalog : [];
  const productCategories: any[] = Array.isArray(data?.productCategories)
    ? data.productCategories
    : [];
  const productBrands: any[] = Array.isArray(data?.productBrands) ? data.productBrands : [];
  const categoryRequests: any[] = Array.isArray(data?.categoryRequests) ? data.categoryRequests : [];
  const tutorials: any[] = Array.isArray(options?.tutorials)
    ? options.tutorials
    : DEFAULT_DEMO_TUTORIALS;
  const footerCms = options?.footerCms || data?.footerCms || DEFAULT_MARKETPLACE_FOOTER_CMS;
  const themePolicy =
    options?.themeDesignPermissionPolicy || data?.themeDesignPermissionPolicy || {};
  const rbacConfig = data?.adminRbacConfig || {};

  // Reusable common calculations
  const orderStatusCounts = {
    DELIVERED: orders.filter((o) => String(o.orderStatus).toUpperCase() === 'DELIVERED').length || Number(stats.deliveredOrders || 0),
    SHIPPED: orders.filter((o) => String(o.orderStatus).toUpperCase() === 'SHIPPED').length || Number(stats.shippedOrders || 0),
    PROCESSING: orders.filter((o) => String(o.orderStatus).toUpperCase() === 'PROCESSING').length || Number(stats.processingOrders || 0),
    PLACED: orders.filter((o) => ['PLACED', 'PENDING', 'CONFIRMED'].includes(String(o.orderStatus).toUpperCase())).length || Number(stats.pendingOrders || 0),
    CANCELLED: orders.filter((o) => ['CANCELLED', 'RETURNED'].includes(String(o.orderStatus).toUpperCase())).length || Number(stats.cancelledOrders || 0),
  };

  switch (tab) {
    // 1. OVERVIEW (4 rich charts)
    case 'OVERVIEW': {
      const dailyTrend = buildDailyOrderTrend(orders, lang, 14);
      const customerCount = users.filter((u) => u.role === 'CUSTOMER').length;
      const resellerCount = users.filter((u) => u.role === 'RESELLER').length;
      const staffCount = users.filter((u) => STAFF_ROLES.includes(u.role)).length;

      return [
        {
          kind: 'composed',
          id: 'overview-sales-trend',
          titleEn: 'Sales Revenue & Order Velocity',
          titleBn: 'বিক্রয় রাজস্ব ও অর্ডার ট্রেন্ড',
          valueFormat: 'bdt',
          secondaryFormat: 'count',
          xKey: 'label',
          colSpan: 2,
          data: dailyTrend,
          series: [
            { key: 'grossBdt', labelEn: 'Gross Sales (৳)', labelBn: 'মোট সেলস (৳)', color: '#4F46E5', type: 'area' },
            { key: 'completedBdt', labelEn: 'Completed (৳)', labelBn: 'সম্পন্ন সেলস (৳)', color: '#10B981', type: 'bar' },
          ],
        },
        {
          kind: 'pie',
          id: 'overview-order-status-pie',
          titleEn: 'Order Status Breakdown',
          titleBn: 'অর্ডার স্ট্যাটাস বিভাজন',
          centerLabelEn: 'Total Orders',
          centerLabelBn: 'মোট অর্ডার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', value: orderStatusCounts.DELIVERED, color: '#10B981' },
              { id: 'shipped', labelEn: 'Shipped', labelBn: 'শিপড', value: orderStatusCounts.SHIPPED, color: '#0EA5E9' },
              { id: 'processing', labelEn: 'Processing', labelBn: 'প্রসেসিং', value: orderStatusCounts.PROCESSING, color: '#4F46E5' },
              { id: 'pending', labelEn: 'Pending', labelBn: 'পেন্ডিং', value: orderStatusCounts.PLACED, color: '#F59E0B' },
              { id: 'cancelled', labelEn: 'Cancelled', labelBn: 'বাতিল', value: orderStatusCounts.CANCELLED, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'overview-user-mix-pie',
          titleEn: 'Platform Account Mix',
          titleBn: 'প্ল্যাটফর্ম অ্যাকাউন্ট অনুপাত',
          centerLabelEn: 'Total Users',
          centerLabelBn: 'মোট ইউজার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'customers', labelEn: 'Customers', labelBn: 'কাস্টমার', value: customerCount, color: '#0EA5E9' },
              { id: 'resellers', labelEn: 'Resellers', labelBn: 'রিসেলার', value: resellerCount, color: '#4F46E5' },
              { id: 'staff', labelEn: 'Staff & Admin', labelBn: 'স্টাফ ও অ্যাডমিন', value: staffCount, color: '#10B981' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'overview-top-resellers-bar',
          titleEn: 'Top Stores by Completed Sales',
          titleBn: 'শীর্ষ রিসেলারদের বিক্রয় (৳)',
          valueFormat: 'bdt',
          xKey: 'name',
          colSpan: 2,
          data: leaderboard.slice(0, 6).map((r) => ({
            name: String(r.storeName || r.fullName || 'Store').slice(0, 14),
            sales: Number(r.completedSalesBdt || 0),
            orders: Number(r.totalOrders || 0),
          })),
          series: [
            { key: 'sales', labelEn: 'Completed Sales (৳)', labelBn: 'সম্পন্ন বিক্রয় (৳)', color: '#4F46E5' },
          ],
        },
      ];
    }

    // 2. USER_MANAGEMENT (3 charts)
    case 'USER_MANAGEMENT': {
      const cust = users.filter((u) => u.role === 'CUSTOMER').length;
      const res = users.filter((u) => u.role === 'RESELLER').length;
      const staff = users.filter((u) => STAFF_ROLES.includes(u.role)).length;

      const active = users.filter((u) => u.accountStatus === 'APPROVED').length;
      const pending = users.filter((u) => u.accountStatus === 'PENDING_APPROVAL').length;
      const blocked = users.filter((u) =>
        ['SUSPENDED', 'DISABLED', 'REJECTED', 'BLOCKED'].includes(String(u.accountStatus || ''))
      ).length;

      const byDay = new Map<string, { sortKey: number; label: string; signups: number }>();
      for (const u of users) {
        const dt = new Date(u.createdAt || Date.now());
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
          dt.getDate()
        ).padStart(2, '0')}`;
        const cur = byDay.get(key) || {
          sortKey: new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime(),
          label: formatShortDate(dt, lang),
          signups: 0,
        };
        cur.signups += 1;
        byDay.set(key, cur);
      }

      return [
        {
          kind: 'pie',
          id: 'users-role-pie',
          titleEn: 'Users by Role',
          titleBn: 'রোল অনুযায়ী ইউজার',
          centerLabelEn: 'Accounts',
          centerLabelBn: 'অ্যাকাউন্ট',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'customer', labelEn: 'Customers', labelBn: 'কাস্টমার', value: cust, color: '#0EA5E9' },
              { id: 'reseller', labelEn: 'Sellers / Resellers', labelBn: 'সেলার / রিসেলার', value: res, color: '#4F46E5' },
              { id: 'staff', labelEn: 'Admin & Staff', labelBn: 'অ্যাডমিন ও স্টাফ', value: staff, color: '#8B5CF6' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'users-status-pie',
          titleEn: 'Account Status Breakdown',
          titleBn: 'অ্যাকাউন্ট স্ট্যাটাস বিভাজন',
          centerLabelEn: 'Verified',
          centerLabelBn: 'সক্রিয় ও পেন্ডিং',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'active', labelEn: 'Active / Approved', labelBn: 'সক্রিয়', value: active, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending', labelBn: 'অপেক্ষমাণ', value: pending, color: '#F59E0B' },
              { id: 'blocked', labelEn: 'Blocked / Suspended', labelBn: 'ব্লকড / স্থগিত', value: blocked, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'area',
          id: 'users-signup-trend',
          titleEn: 'Registration Timeline',
          titleBn: 'নতুন নিবন্ধন ট্রেন্ড',
          valueFormat: 'count',
          xKey: 'label',
          data: Array.from(byDay.values()).sort((a, b) => a.sortKey - b.sortKey).slice(-12),
          series: [{ key: 'signups', labelEn: 'Signups', labelBn: 'নিবন্ধন', color: '#4F46E5' }],
        },
      ];
    }

    // 3. REPORTS (4 rich charts)
    case 'REPORTS': {
      const daily = buildDailyOrderTrend(orders, lang, 14);
      const payMap = new Map<string, number>();
      const catMap = new Map<string, number>();

      for (const ord of orders) {
        if (String(ord.orderStatus).toUpperCase() === 'CANCELLED') continue;
        const pm = String(ord.paymentMethod || 'COD').toUpperCase();
        payMap.set(pm, (payMap.get(pm) || 0) + Number(ord.totalAmountBdt || 0));

        const items = parseJsonArraySafe(ord.itemsSnapshotJson);
        for (const it of items) {
          const cat = String(it.category || (lang === 'bn' ? 'সাধারণ' : 'General'));
          const qty = Number(it.quantity || 1);
          const lineVal = Number(it.lineTotalBdt || Number(it.unitPriceBdt || 0) * qty || ord.totalAmountBdt || 0);
          catMap.set(cat, (catMap.get(cat) || 0) + lineVal);
        }
      }

      return [
        {
          kind: 'composed',
          id: 'reports-revenue-trend',
          titleEn: 'Gross vs Completed Revenue Trend',
          titleBn: 'মোট বনাম সম্পন্ন বিক্রয় ট্রেন্ড',
          valueFormat: 'bdt',
          xKey: 'label',
          colSpan: 2,
          data: daily,
          series: [
            { key: 'grossBdt', labelEn: 'Gross Value (৳)', labelBn: 'মোট অর্ডার মূল্য (৳)', color: '#4F46E5', type: 'area' },
            { key: 'completedBdt', labelEn: 'Completed Sales (৳)', labelBn: 'সম্পন্ন বিক্রয় (৳)', color: '#10B981', type: 'bar' },
          ],
        },
        {
          kind: 'pie',
          id: 'reports-payment-mix-pie',
          titleEn: 'Payment Channel Revenue Share',
          titleBn: 'পেমেন্ট মাধ্যম অনুযায়ী আয়',
          centerLabelEn: 'Volume',
          centerLabelBn: 'মোট লেনদেন',
          valueFormat: 'bdt',
          pie: prepareSmartPieData(
            Array.from(payMap.entries()).map(([k, v]) => ({
              id: k,
              labelEn: k,
              labelBn: k,
              value: v,
            })),
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'reports-category-mix-pie',
          titleEn: 'Category Sales Share',
          titleBn: 'ক্যাটাগরি অনুযায়ী বিক্রয় শেয়ার',
          centerLabelEn: 'Categories',
          centerLabelBn: 'ক্যাটাগরি আয়',
          valueFormat: 'bdt',
          pie: prepareSmartPieData(
            Array.from(catMap.entries()).map(([k, v]) => ({
              id: k,
              labelEn: k,
              labelBn: k,
              value: v,
            })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'reports-leaderboard-bar',
          titleEn: 'Store Fulfillment & Revenue Ranking',
          titleBn: 'স্টোর অনুযায়ী বিক্রয় র‍্যাংকিং',
          valueFormat: 'bdt',
          xKey: 'name',
          colSpan: 2,
          data: leaderboard.slice(0, 6).map((r) => ({
            name: String(r.storeName || r.fullName || 'Store').slice(0, 14),
            revenue: Number(r.completedSalesBdt || 0),
          })),
          series: [{ key: 'revenue', labelEn: 'Completed Revenue (৳)', labelBn: 'সম্পন্ন রাজস্ব (৳)', color: '#0EA5E9' }],
        },
      ];
    }

    // 4. ORDERS (3 rich charts)
    case 'ORDERS': {
      const zoneCounts = new Map<string, number>();
      const payCounts = new Map<string, number>();
      for (const o of orders) {
        const zone = String(o.cityZone || 'INSIDE_DHAKA');
        const zoneLabelBn = zone === 'INSIDE_DHAKA' ? 'ঢাকার ভেতরে' : zone === 'OUTSIDE_DHAKA' ? 'ঢাকার বাইরে' : zone;
        const zoneLabelEn = zone === 'INSIDE_DHAKA' ? 'Inside Dhaka' : zone === 'OUTSIDE_DHAKA' ? 'Outside Dhaka' : zone;
        const key = `${zoneLabelEn}|||${zoneLabelBn}`;
        zoneCounts.set(key, (zoneCounts.get(key) || 0) + 1);

        const pm = String(o.paymentMethod || 'COD').toUpperCase();
        payCounts.set(pm, (payCounts.get(pm) || 0) + 1);
      }

      return [
        {
          kind: 'pie',
          id: 'orders-status-pie',
          titleEn: 'Order Fulfillment Status',
          titleBn: 'অর্ডার ডেলিভারি ও স্ট্যাটাস',
          centerLabelEn: 'Orders',
          centerLabelBn: 'মোট অর্ডার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', value: orderStatusCounts.DELIVERED, color: '#10B981' },
              { id: 'shipped', labelEn: 'Shipped', labelBn: 'শিপড', value: orderStatusCounts.SHIPPED, color: '#0EA5E9' },
              { id: 'processing', labelEn: 'Processing', labelBn: 'প্রসেসিং', value: orderStatusCounts.PROCESSING, color: '#4F46E5' },
              { id: 'pending', labelEn: 'Placed / Pending', labelBn: 'পেন্ডিং', value: orderStatusCounts.PLACED, color: '#F59E0B' },
              { id: 'cancelled', labelEn: 'Cancelled', labelBn: 'বাতিল', value: orderStatusCounts.CANCELLED, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'orders-zone-pie',
          titleEn: 'Delivery Zone & Channel Split',
          titleBn: 'ডেলিভারি জোন বিভাজন',
          centerLabelEn: 'Zones',
          centerLabelBn: 'ডেলিভারি এলাকা',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(zoneCounts.entries()).map(([k, v], i) => {
              const [en, bn] = k.split('|||');
              return { id: `zone-${i}`, labelEn: en, labelBn: bn, value: v };
            }),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'orders-daily-volume-bar',
          titleEn: 'Daily Order Count Trend',
          titleBn: 'দৈনিক অর্ডার সংখ্যা গ্রাফ',
          valueFormat: 'count',
          xKey: 'label',
          data: buildDailyOrderTrend(orders, lang, 12),
          series: [
            { key: 'orders', labelEn: 'Total Orders', labelBn: 'মোট অর্ডার', color: '#4F46E5' },
            { key: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', color: '#10B981' },
          ],
        },
      ];
    }

    // 5. RESELLERS (3 charts)
    case 'RESELLERS': {
      const resellers = users.filter((u) => u.role === 'RESELLER');
      const approved = resellers.filter((u) => u.accountStatus === 'APPROVED').length;
      const pending = resellers.filter((u) => u.accountStatus === 'PENDING_APPROVAL').length;
      const suspended = resellers.filter((u) =>
        ['SUSPENDED', 'REJECTED', 'DISABLED'].includes(String(u.accountStatus || ''))
      ).length;

      const planCounts = new Map<string, number>();
      for (const r of resellers) {
        const pid = String(r.planId || 'plan_free');
        const planObj = plans.find((p) => p.id === pid);
        const label = planObj ? (lang === 'bn' ? planObj.nameBn || planObj.nameEn : planObj.nameEn) : pid;
        planCounts.set(label, (planCounts.get(label) || 0) + 1);
      }

      return [
        {
          kind: 'pie',
          id: 'resellers-status-pie',
          titleEn: 'Seller Approval Status',
          titleBn: 'সেলার অনুমোদন স্ট্যাটাস',
          centerLabelEn: 'Sellers',
          centerLabelBn: 'মোট সেলার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'approved', labelEn: 'Approved', labelBn: 'অনুমোদিত', value: approved, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending', labelBn: 'অপেক্ষমাণ', value: pending, color: '#F59E0B' },
              { id: 'suspended', labelEn: 'Suspended', labelBn: 'স্থগিত', value: suspended, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'resellers-plan-pie',
          titleEn: 'Sellers by Subscription Plan',
          titleBn: 'প্ল্যান অনুযায়ী সেলার অনুপাত',
          centerLabelEn: 'Plans',
          centerLabelBn: 'সাবস্ক্রিপশন',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(planCounts.entries()).map(([k, v]) => ({
              id: k,
              labelEn: k,
              labelBn: k,
              value: v,
            })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'resellers-sales-bar',
          titleEn: 'Top Reseller Revenue Comparison',
          titleBn: 'রিসেলার বিক্রয় তুলনামূলক গ্রাফ',
          valueFormat: 'bdt',
          xKey: 'name',
          data: leaderboard.slice(0, 6).map((r) => ({
            name: String(r.fullName || r.storeName || 'Seller').slice(0, 13),
            sales: Number(r.completedSalesBdt || 0),
          })),
          series: [{ key: 'sales', labelEn: 'Completed Sales (৳)', labelBn: 'সম্পন্ন বিক্রয় (৳)', color: '#4F46E5' }],
        },
      ];
    }

    // 6. RESELLER_PERFORMANCE & LEADERBOARD (3 balanced charts)
    case 'RESELLER_PERFORMANCE':
    case 'LEADERBOARD': {
      const highPerf = leaderboard.filter((r) => Number(r.fulfillmentCompletionRate || 0) >= 80).length;
      const midPerf = leaderboard.filter(
        (r) => Number(r.fulfillmentCompletionRate || 0) >= 50 && Number(r.fulfillmentCompletionRate || 0) < 80
      ).length;
      const lowPerf = leaderboard.filter((r) => Number(r.fulfillmentCompletionRate || 0) < 50).length;

      return [
        {
          kind: 'bar',
          id: 'perf-sales-bar',
          titleEn: 'Reseller Sales & Order Output',
          titleBn: 'রিসেলার সেলস ও অর্ডার পারফরম্যান্স',
          valueFormat: 'bdt',
          xKey: 'name',
          colSpan: 2,
          data: leaderboard.slice(0, 8).map((r) => ({
            name: String(r.storeName || r.fullName || 'Store').slice(0, 14),
            sales: Number(r.completedSalesBdt || 0),
            fulfillment: Number(r.fulfillmentCompletionRate || 0),
          })),
          series: [{ key: 'sales', labelEn: 'Completed Sales (৳)', labelBn: 'সম্পন্ন সেলস (৳)', color: '#4F46E5' }],
        },
        {
          kind: 'pie',
          id: 'perf-revenue-share-pie',
          titleEn: 'Sales Revenue Share by Store',
          titleBn: 'স্টোর অনুযায়ী বিক্রয় শেয়ার (৳)',
          centerLabelEn: 'Top Stores',
          centerLabelBn: 'মোট বিক্রয়',
          valueFormat: 'bdt',
          pie: prepareSmartPieData(
            leaderboard.map((r, idx) => ({
              id: r.uid || `lb-${idx}`,
              labelEn: String(r.storeName || r.fullName || `Store ${idx + 1}`),
              labelBn: String(r.storeName || r.fullName || `স্টোর ${idx + 1}`),
              value: Number(r.completedSalesBdt || 0),
            })),
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'perf-tier-pie',
          titleEn: 'Fulfillment Rate Tiers',
          titleBn: 'ফুলফিলমেন্ট রেট বিভাজন',
          centerLabelEn: 'Stores',
          centerLabelBn: 'রিসেলার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'high', labelEn: 'High (80%+)', labelBn: 'উচ্চ (৮০%+)', value: highPerf, color: '#10B981' },
              { id: 'mid', labelEn: 'Medium (50–79%)', labelBn: 'মাঝারি (৫০-৭৯%)', value: midPerf, color: '#F59E0B' },
              { id: 'low', labelEn: 'Needs Focus (<50%)', labelBn: 'উন্নয়ন প্রয়োজন (<৫০%)', value: lowPerf, color: '#EF4444' },
            ],
            lang
          ),
        },
      ];
    }

    // 7. STORES (2 charts)
    case 'STORES': {
      const published = stores.filter((s) => s.status === 'PUBLISHED').length;
      const draft = stores.filter((s) => s.status === 'DRAFT' || s.status === 'UNPUBLISHED').length;
      const suspended = stores.filter((s) => s.status === 'SUSPENDED').length;

      const storeChartData = stores.slice(0, 7).map((st) => {
        const prodCount = resellerProducts.filter((p) => Number(p.storeId) === Number(st.id)).length;
        const ordCount = orders.filter((o) => Number(o.storeId) === Number(st.id)).length;
        return {
          name: String(st.name || st.slug || 'Store').slice(0, 14),
          products: prodCount,
          orders: ordCount,
        };
      });

      return [
        {
          kind: 'pie',
          id: 'stores-status-pie',
          titleEn: 'Store Publication Status',
          titleBn: 'স্টোর পাবলিকেশন স্ট্যাটাস',
          centerLabelEn: 'Total Stores',
          centerLabelBn: 'মোট স্টোর',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'published', labelEn: 'Live Published', labelBn: 'পাবলিশড লাইভ', value: published, color: '#10B981' },
              { id: 'draft', labelEn: 'Draft / Unpublished', labelBn: 'ড্রাফট / আনপাবলিশড', value: draft, color: '#F59E0B' },
              { id: 'suspended', labelEn: 'Suspended', labelBn: 'স্থগিত', value: suspended, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'stores-catalog-orders-bar',
          titleEn: 'Products & Orders per Store',
          titleBn: 'স্টোর অনুযায়ী প্রোডাক্ট ও অর্ডার',
          valueFormat: 'count',
          xKey: 'name',
          data: storeChartData,
          series: [
            { key: 'products', labelEn: 'Products', labelBn: 'প্রোডাক্ট', color: '#4F46E5' },
            { key: 'orders', labelEn: 'Orders', labelBn: 'অর্ডার', color: '#10B981' },
          ],
        },
      ];
    }

    // 8. PRODUCTS (3 charts)
    case 'PRODUCTS': {
      const published = resellerProducts.filter((p) => p.publicationStatus === 'PUBLISHED' && !p.duplicateFlagged).length;
      const duplicate = resellerProducts.filter((p) => Boolean(p.duplicateFlagged)).length;
      const suspended = resellerProducts.filter((p) => ['SUSPENDED', 'UNPUBLISHED'].includes(String(p.publicationStatus))).length;
      const draft = resellerProducts.filter((p) => ['DRAFT', 'PENDING_APPROVAL'].includes(String(p.publicationStatus))).length;

      const ownTypeA = resellerProducts.filter((p) => p.ownershipType !== 'MARKETPLACE_IMPORTED').length;
      const importedTypeB = resellerProducts.filter((p) => p.ownershipType === 'MARKETPLACE_IMPORTED').length;

      const catCounts = new Map<string, { count: number; stock: number }>();
      for (const p of resellerProducts) {
        const cat = String(p.category || (lang === 'bn' ? 'অন্যান্য' : 'Other'));
        const cur = catCounts.get(cat) || { count: 0, stock: 0 };
        cur.count += 1;
        cur.stock += Number(p.stockQuantity || 0);
        catCounts.set(cat, cur);
      }

      return [
        {
          kind: 'pie',
          id: 'products-status-pie',
          titleEn: 'Product Moderation Status',
          titleBn: 'প্রোডাক্ট মডারেশন স্ট্যাটাস',
          centerLabelEn: 'Listings',
          centerLabelBn: 'মোট লিস্টিং',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'pub', labelEn: 'Published', labelBn: 'পাবলিশড', value: published, color: '#10B981' },
              { id: 'dup', labelEn: 'Duplicate Flagged', labelBn: 'ডুপ্লিকেট ফ্ল্যাগড', value: duplicate, color: '#F59E0B' },
              { id: 'draft', labelEn: 'Draft / Pending', labelBn: 'ড্রাফট / পেন্ডিং', value: draft, color: '#0EA5E9' },
              { id: 'susp', labelEn: 'Suspended / Hidden', labelBn: 'স্থগিত / আনপাবলিশড', value: suspended, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'products-ownership-pie',
          titleEn: 'Ownership Type (Type A vs Type B)',
          titleBn: 'মালিকানা বিভাজন (নিজস্ব বনাম ইম্পোর্টেড)',
          centerLabelEn: 'Total Items',
          centerLabelBn: 'মোট প্রোডাক্ট',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'typeA', labelEn: 'Reseller Owned (Type A)', labelBn: 'সেলারের নিজস্ব (Type A)', value: ownTypeA, color: '#4F46E5' },
              { id: 'typeB', labelEn: 'Marketplace Imported (Type B)', labelBn: 'মার্কেটপ্লেস ইম্পোর্টেড (Type B)', value: importedTypeB, color: '#8B5CF6' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'products-category-bar',
          titleEn: 'Products by Category',
          titleBn: 'ক্যাটাগরি অনুযায়ী প্রোডাক্ট সংখ্যা',
          valueFormat: 'count',
          xKey: 'name',
          data: Array.from(catCounts.entries())
            .map(([name, val]) => ({ name: name.slice(0, 14), products: val.count }))
            .sort((a, b) => b.products - a.products)
            .slice(0, 7),
          series: [{ key: 'products', labelEn: 'Products', labelBn: 'প্রোডাক্ট', color: '#4F46E5' }],
        },
      ];
    }

    // 9. MARKETPLACE_CATALOG / CATEGORIES / BRANDS (2-3 charts)
    case 'MARKETPLACE_CATALOG':
    case 'CATEGORIES':
    case 'BRANDS': {
      const catCounts = new Map<string, number>();
      for (const mp of marketplaceProducts) {
        const cat = String(mp.category || 'General');
        catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
      }
      if (catCounts.size === 0) {
        for (const pc of productCategories) {
          const lvl = String(pc.level || 'CATEGORY');
          catCounts.set(lvl, (catCounts.get(lvl) || 0) + 1);
        }
      }

      const marginData = marketplaceProducts.slice(0, 6).map((mp) => ({
        name: String(mp.title || 'Product').slice(0, 12),
        wholesale: Number(mp.wholesaleCostBdt || 0),
        retail: Number(mp.suggestedRetailPriceBdt || 0),
      }));

      const verifiedBrands = brands.filter((b) => b.verificationStatus === 'VERIFIED').length;
      const pendingBrands = brands.filter((b) => b.verificationStatus !== 'VERIFIED').length;

      return [
        {
          kind: 'pie',
          id: 'catalog-category-pie',
          titleEn: 'Catalog Distribution by Category',
          titleBn: 'ক্যাটাগরি অনুযায়ী ক্যাটালগ বিভাজন',
          centerLabelEn: 'Catalog Items',
          centerLabelBn: 'ক্যাটালগ আইটেম',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(catCounts.entries()).map(([k, v]) => ({ id: k, labelEn: k, labelBn: k, value: v })),
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'catalog-brand-status-pie',
          titleEn: 'Brand & Category Request Health',
          titleBn: 'ব্র্যান্ড ও ক্যাটাগরি ভেরিফিকেশন',
          centerLabelEn: 'Brands',
          centerLabelBn: 'মোট ব্র্যান্ড',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'verified', labelEn: 'Verified Brands', labelBn: 'ভেরিফায়েড ব্র্যান্ড', value: verifiedBrands + productBrands.length, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending Brands/Req', labelBn: 'অপেক্ষমাণ ব্র্যান্ড/রিকোয়েস্ট', value: pendingBrands + categoryRequests.filter((r) => r.status === 'PENDING').length, color: '#F59E0B' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'catalog-margin-bar',
          titleEn: 'Wholesale vs Suggested Retail (৳)',
          titleBn: 'হোলসেল বনাম সাজেস্টেড মূল্য (৳)',
          valueFormat: 'bdt',
          xKey: 'name',
          data: marginData,
          series: [
            { key: 'wholesale', labelEn: 'Wholesale (৳)', labelBn: 'হোলসেল (৳)', color: '#0EA5E9' },
            { key: 'retail', labelEn: 'Suggested Retail (৳)', labelBn: 'বিক্রয় মূল্য (৳)', color: '#4F46E5' },
          ],
        },
      ];
    }

    // 10. SOURCES (Integrations & Sync) (2 charts)
    case 'SOURCES': {
      const failed = sources.filter((s) => String(s.lastSyncStatus || '').startsWith('FAILED')).length;
      const synced = sources.filter((s) => String(s.lastSyncStatus || '').includes('SUCCESS') || String(s.lastSyncStatus || '') === 'OK').length;
      const idle = Math.max(0, sources.length - failed - synced);

      const brandMargins = brands.slice(0, 6).map((b) => ({
        name: String(b.name || 'Brand').slice(0, 14),
        marginPct: Number(b.minMarginPercent || 0),
      }));

      return [
        {
          kind: 'pie',
          id: 'sources-health-pie',
          titleEn: 'API Connector & Sync Health',
          titleBn: 'ইন্টিগ্রেশন ও সিঙ্ক হেলথ',
          centerLabelEn: 'Connectors',
          centerLabelBn: 'কানেক্টর',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'synced', labelEn: 'Healthy / Synced', labelBn: 'সচল / সিঙ্কড', value: synced, color: '#10B981' },
              { id: 'idle', labelEn: 'Idle / Ready', labelBn: 'প্রস্তুত / আইডল', value: idle, color: '#0EA5E9' },
              { id: 'failed', labelEn: 'Failed / Missing Auth', labelBn: 'ব্যর্থ / ক্রেডেনশিয়াল নেই', value: failed, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'sources-brand-margin-bar',
          titleEn: 'Partner Brand Margin Rules (%)',
          titleBn: 'পার্টনার ব্র্যান্ড মার্জিন (%)',
          valueFormat: 'percent',
          xKey: 'name',
          data: brandMargins,
          series: [{ key: 'marginPct', labelEn: 'Min Margin %', labelBn: 'ন্যূনতম মার্জিন %', color: '#4F46E5' }],
        },
      ];
    }

    // 11. PERMISSIONS (2 charts)
    case 'PERMISSIONS': {
      const approved = permissions.filter((p) => p.status === 'APPROVED').length;
      const pending = permissions.filter((p) => p.status === 'REQUEST_PENDING').length;
      const denied = permissions.filter((p) => ['DENIED', 'REVOKED', 'EXPIRED'].includes(String(p.status))).length;

      const byReseller = new Map<string, { approved: number; pending: number }>();
      for (const p of permissions) {
        const name = String(p.resellerName || p.resellerUid || 'Reseller').slice(0, 14);
        const cur = byReseller.get(name) || { approved: 0, pending: 0 };
        if (p.status === 'APPROVED') cur.approved += 1;
        else if (p.status === 'REQUEST_PENDING') cur.pending += 1;
        byReseller.set(name, cur);
      }

      return [
        {
          kind: 'pie',
          id: 'permissions-status-pie',
          titleEn: 'Permission Requests Status',
          titleBn: 'পারমিশন রিকোয়েস্ট স্ট্যাটাস',
          centerLabelEn: 'Requests',
          centerLabelBn: 'মোট রিকোয়েস্ট',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'approved', labelEn: 'Approved', labelBn: 'অনুমোদিত', value: approved, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending Review', labelBn: 'অপেক্ষমাণ', value: pending, color: '#F59E0B' },
              { id: 'denied', labelEn: 'Denied / Revoked', labelBn: 'প্রত্যাখ্যাত / বাতিল', value: denied, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'permissions-reseller-bar',
          titleEn: 'Requests Breakdown by Reseller',
          titleBn: 'রিসেলার অনুযায়ী পারমিশন রিকোয়েস্ট',
          valueFormat: 'count',
          xKey: 'name',
          data: Array.from(byReseller.entries()).map(([name, val]) => ({
            name,
            approved: val.approved,
            pending: val.pending,
          })).slice(0, 7),
          series: [
            { key: 'approved', labelEn: 'Approved', labelBn: 'অনুমোদিত', color: '#10B981' },
            { key: 'pending', labelEn: 'Pending', labelBn: 'অপেক্ষমাণ', color: '#F59E0B' },
          ],
        },
      ];
    }

    // 12. WITHDRAWALS & FINANCE (3 rich charts)
    case 'WITHDRAWALS':
    case 'FINANCE': {
      const paid = withdrawals.filter((w) => ['PAID', 'APPROVED'].includes(String(w.status).toUpperCase())).length;
      const pending = withdrawals.filter((w) => String(w.status).toUpperCase() === 'PENDING').length;
      const rejected = withdrawals.filter((w) => String(w.status).toUpperCase() === 'REJECTED').length;

      const completedSales = Number(stats.completedSalesBdt || 0);
      const commission = Number(stats.realizedPlatformCommissionBdt || 0);
      const refunds = Number(stats.totalRefundsBdt || 0);
      const resellerNet = Math.max(0, completedSales - commission - refunds);

      const ledgerFlow = ledger.slice(0, 8).map((l, idx) => ({
        name: String(l.transactionCode || `#${l.id || idx + 1}`).slice(-8),
        amount: Math.abs(Number(l.amountBdt || 0)),
      })).reverse();

      return [
        {
          kind: 'pie',
          id: 'finance-settlement-pie',
          titleEn: 'Platform Revenue Settlement Split',
          titleBn: 'রাজস্ব ও কমিশন বণ্টন',
          centerLabelEn: 'Total Sales',
          centerLabelBn: 'সম্পন্ন আয়',
          valueFormat: 'bdt',
          pie: prepareSmartPieData(
            [
              { id: 'resellerNet', labelEn: 'Reseller Net Share', labelBn: 'রিসেলার প্রাপ্য', value: resellerNet, color: '#4F46E5' },
              { id: 'commission', labelEn: 'Platform Commission', labelBn: 'প্ল্যাটফর্ম কমিশন', value: commission, color: '#10B981' },
              { id: 'refunds', labelEn: 'Refunds Issued', labelBn: 'রিফান্ড', value: refunds, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'pie',
          id: 'withdrawals-status-pie',
          titleEn: 'Withdrawal Requests Queue',
          titleBn: 'উইথড্রয়াল রিকোয়েস্ট স্ট্যাটাস',
          centerLabelEn: 'Requests',
          centerLabelBn: 'উইথড্রয়াল',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'paid', labelEn: 'Paid / Approved', labelBn: 'পরিশোধিত / অনুমোদিত', value: paid, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending Payout', labelBn: 'অপেক্ষমাণ পেআউট', value: pending, color: '#F59E0B' },
              { id: 'rejected', labelEn: 'Rejected', labelBn: 'প্রত্যাখ্যাত', value: rejected, color: '#EF4444' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'finance-ledger-bar',
          titleEn: 'Recent Ledger Transactions (৳)',
          titleBn: 'সাম্প্রতিক লেজার লেনদেন (৳)',
          valueFormat: 'bdt',
          xKey: 'name',
          data: ledgerFlow,
          series: [{ key: 'amount', labelEn: 'Amount (৳)', labelBn: 'পরিমাণ (৳)', color: '#4F46E5' }],
        },
      ];
    }

    // 13. PLANS (Commission & Plans) (2 charts)
    case 'PLANS': {
      const resellers = users.filter((u) => u.role === 'RESELLER');
      const subCounts = plans.map((pl, idx) => ({
        id: pl.id,
        labelEn: pl.nameEn || pl.id,
        labelBn: pl.nameBn || pl.nameEn || pl.id,
        value: resellers.filter((r) => (r.planId || 'plan_free') === pl.id).length,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));

      const planBarData = plans.map((pl) => ({
        name: String(lang === 'bn' ? pl.nameBn || pl.nameEn : pl.nameEn || pl.id).slice(0, 12),
        monthlyBdt: Number(pl.monthlyPriceBdt || 0),
        commissionPct: Number(pl.commissionRatePercent || 0),
        maxOwn: Number(pl.maxOwnProducts || 0),
      }));

      return [
        {
          kind: 'pie',
          id: 'plans-subscribers-pie',
          titleEn: 'Subscribers by Plan',
          titleBn: 'প্ল্যান অনুযায়ী সাবস্ক্রাইবার',
          centerLabelEn: 'Resellers',
          centerLabelBn: 'মোট সাবস্ক্রাইবার',
          valueFormat: 'count',
          pie: prepareSmartPieData(subCounts, lang),
        },
        {
          kind: 'bar',
          id: 'plans-pricing-bar',
          titleEn: 'Plan Monthly Fee (৳) Comparison',
          titleBn: 'প্ল্যান ফি (৳) তুলনামূলক গ্রাফ',
          valueFormat: 'bdt',
          xKey: 'name',
          data: planBarData,
          series: [{ key: 'monthlyBdt', labelEn: 'Monthly Price (৳)', labelBn: 'মাসিক ফি (৳)', color: '#4F46E5' }],
        },
      ];
    }

    // 14. PRODUCT_LOSS_DAMAGE (Refunds & Disputes) (3 charts)
    case 'PRODUCT_LOSS_DAMAGE': {
      const openClaims = copyrightClaims.filter((c) => c.status === 'OPEN_REVIEW').length;
      const resolvedClaims = copyrightClaims.filter((c) => c.status !== 'OPEN_REVIEW').length;
      const cancelledOrders = orderStatusCounts.CANCELLED;
      const deliveredOrders = orderStatusCounts.DELIVERED;
      const refundsBdt = orders.reduce((s, o) => s + Number(o.refundAmountBdt || 0), 0);
      const cancelledBdt = orders
        .filter((o) => ['CANCELLED', 'RETURNED'].includes(String(o.orderStatus).toUpperCase()))
        .reduce((s, o) => s + Number(o.totalAmountBdt || 0), 0);

      return [
        {
          kind: 'pie',
          id: 'disputes-orders-pie',
          titleEn: 'Fulfilled vs Cancelled / Dispute Orders',
          titleBn: 'সফল বনাম বাতিল ও ডিসপুট অর্ডার',
          centerLabelEn: 'Reviewed',
          centerLabelBn: 'মোট অর্ডার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'delivered', labelEn: 'Completed Cleanly', labelBn: 'সফল ডেলিভারি', value: deliveredOrders, color: '#10B981' },
              { id: 'cancelled', labelEn: 'Cancelled / Returned', labelBn: 'বাতিল / রিটার্ন', value: cancelledOrders, color: '#EF4444' },
              { id: 'openClaims', labelEn: 'Open Copyright Claims', labelBn: 'চলমান কপিরাইট ক্লেইম', value: openClaims, color: '#F59E0B' },
              { id: 'resolvedClaims', labelEn: 'Resolved Claims', labelBn: 'সমাধানকৃত ক্লেইম', value: resolvedClaims, color: '#0EA5E9' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'disputes-financial-loss-bar',
          titleEn: 'Refunds vs Cancelled Order Value (৳)',
          titleBn: 'রিফান্ড ও বাতিল অর্ডারের আর্থিক প্রভাব (৳)',
          valueFormat: 'bdt',
          xKey: 'name',
          data: [
            {
              name: lang === 'bn' ? 'রিফান্ড পরিমাণ' : 'Refunds Issued',
              amount: refundsBdt,
            },
            {
              name: lang === 'bn' ? 'বাতিল অর্ডার মূল্য' : 'Cancelled Value',
              amount: cancelledBdt,
            },
            {
              name: lang === 'bn' ? 'সম্পন্ন সেলস' : 'Completed Sales',
              amount: Number(stats.completedSalesBdt || 0),
            },
          ],
          series: [{ key: 'amount', labelEn: 'Amount (৳)', labelBn: 'পরিমাণ (৳)', color: '#EF4444' }],
        },
      ];
    }

    // 15. SERVICES_HUB (2 charts)
    case 'SERVICES_HUB': {
      const completed = serviceOrders.filter((o) => String(o.status).toUpperCase() === 'COMPLETED').length;
      const inProgress = serviceOrders.filter((o) => ['IN_PROGRESS', 'ACTIVE'].includes(String(o.status).toUpperCase())).length;
      const pending = serviceOrders.filter((o) => ['PENDING', 'SUBMITTED', 'PENDING_PAYMENT'].includes(String(o.status).toUpperCase())).length;

      const byCat = new Map<string, number>();
      for (const sc of serviceCatalog) {
        const key = String(sc.categorySlug || 'services');
        byCat.set(key, (byCat.get(key) || 0) + Number(sc.startingPriceBdt || 0));
      }

      return [
        {
          kind: 'pie',
          id: 'services-orders-pie',
          titleEn: 'Service Orders by Status',
          titleBn: 'সার্ভিস অর্ডার স্ট্যাটাস',
          centerLabelEn: 'Service Orders',
          centerLabelBn: 'মোট অর্ডার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'completed', labelEn: 'Completed', labelBn: 'সম্পন্ন', value: completed, color: '#10B981' },
              { id: 'inProgress', labelEn: 'In Progress', labelBn: 'চলমান', value: inProgress, color: '#4F46E5' },
              { id: 'pending', labelEn: 'Pending', labelBn: 'অপেক্ষমাণ', value: pending, color: '#F59E0B' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'services-catalog-pricing-bar',
          titleEn: 'Service Packages Base Price (৳)',
          titleBn: 'সার্ভিস প্যাকেজ মূল্য তুলনা (৳)',
          valueFormat: 'bdt',
          xKey: 'name',
          data: serviceCatalog.slice(0, 6).map((sc) => ({
            name: String(lang === 'bn' ? sc.titleBn || sc.titleEn : sc.titleEn).slice(0, 14),
            price: Number(sc.startingPriceBdt || 0),
          })),
          series: [{ key: 'price', labelEn: 'Starting Price (৳)', labelBn: 'শুরু মূল্য (৳)', color: '#0EA5E9' }],
        },
      ];
    }

    // 16. LANDING_PAGE_TEMPLATES (2 charts)
    case 'LANDING_PAGE_TEMPLATES': {
      const configured = stores.filter((s) => {
        try {
          const parsed = typeof s.landingPageConfigJson === 'string' ? JSON.parse(s.landingPageConfigJson) : s.landingPageConfigJson;
          return parsed && Object.keys(parsed).length > 0;
        } catch {
          return false;
        }
      }).length;
      const defaultOnly = Math.max(0, stores.length - configured);

      const layoutCounts = new Map<string, number>();
      for (const st of stores) {
        const layout = String(st.homepageLayout || 'split_hero_grid');
        layoutCounts.set(layout, (layoutCounts.get(layout) || 0) + 1);
      }

      return [
        {
          kind: 'pie',
          id: 'landing-adoption-pie',
          titleEn: 'Landing Template Customization',
          titleBn: 'ল্যান্ডিং টেমপ্লেট কাস্টমাইজেশন',
          centerLabelEn: 'Stores',
          centerLabelBn: 'মোট স্টোর',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'configured', labelEn: 'Custom Configured', labelBn: 'কাস্টম কনফিগার্ড', value: configured, color: '#4F46E5' },
              { id: 'default', labelEn: 'Default Template', labelBn: 'ডিফল্ট টেমপ্লেট', value: defaultOnly, color: '#0EA5E9' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'landing-layouts-bar',
          titleEn: 'Storefront Layout Preset Usage',
          titleBn: 'স্টোর লেআউট প্রিসেট ব্যবহার',
          valueFormat: 'count',
          xKey: 'name',
          data: Array.from(layoutCounts.entries()).map(([k, v]) => ({
            name: k.replace(/_/g, ' ').slice(0, 14),
            stores: v,
          })),
          series: [{ key: 'stores', labelEn: 'Stores', labelBn: 'স্টোর সংখ্যা', color: '#8B5CF6' }],
        },
      ];
    }

    // 17. THEME_DESIGN (Store Villa) (2 charts)
    case 'THEME_DESIGN': {
      const tplCounts = new Map<string, number>();
      for (const st of stores) {
        const tpl = String(st.templateId || 'fashion_minimal');
        tplCounts.set(tpl, (tplCounts.get(tpl) || 0) + 1);
      }
      const codEnabled = stores.filter((s) => Boolean(s.codEnabled)).length;
      const publicDiscovery = stores.filter((s) => Boolean(s.publicDiscoveryEnabled)).length;
      const livePublished = stores.filter((s) => s.status === 'PUBLISHED').length;

      return [
        {
          kind: 'pie',
          id: 'theme-villa-templates-pie',
          titleEn: 'Active Store Villa Templates',
          titleBn: 'স্টোর ভিলা থিম ব্যবহার অনুপাত',
          centerLabelEn: 'Stores',
          centerLabelBn: 'স্টোর থিম',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(tplCounts.entries()).map(([k, v]) => ({
              id: k,
              labelEn: k.replace(/_/g, ' '),
              labelBn: k.replace(/_/g, ' '),
              value: v,
            })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'theme-villa-readiness-bar',
          titleEn: 'Storefront Feature Adoption',
          titleBn: 'স্টোর ফিচার সক্রিয়তা',
          valueFormat: 'count',
          xKey: 'name',
          data: [
            { name: lang === 'bn' ? 'পাবলিশড' : 'Published', count: livePublished },
            { name: lang === 'bn' ? 'পাবলিক ডিসকভারি' : 'Public Catalog', count: publicDiscovery },
            { name: lang === 'bn' ? 'সিওডি সক্রিয়' : 'COD Enabled', count: codEnabled },
          ],
          series: [{ key: 'count', labelEn: 'Stores', labelBn: 'স্টোর সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }

    // 18. THEME_PERMISSIONS (2 charts)
    case 'THEME_PERMISSIONS': {
      const globalMap: Record<string, boolean> = themePolicy?.globalModules || {};
      const totalMods = ALL_THEME_DESIGN_MODULES.length;
      const enabledCount = ALL_THEME_DESIGN_MODULES.filter((m) => globalMap[m.key] !== false).length;
      const disabledCount = Math.max(0, totalMods - enabledCount);
      const overridesCount = Object.keys(themePolicy?.resellerOverrides || {}).length;

      const byCategory = new Map<string, { enabled: number; locked: number }>();
      for (const m of ALL_THEME_DESIGN_MODULES) {
        const cat = String(m.sectionId || 'DESIGN_FOUNDATION');
        const cur = byCategory.get(cat) || { enabled: 0, locked: 0 };
        if (globalMap[m.key] !== false) cur.enabled += 1;
        else cur.locked += 1;
        byCategory.set(cat, cur);
      }

      return [
        {
          kind: 'pie',
          id: 'theme-perms-pie',
          titleEn: 'Global Theme Module Permissions',
          titleBn: 'গ্লোবাল থিম মডিউল পারমিশন',
          centerLabelEn: 'Modules',
          centerLabelBn: 'মোট মডিউল',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'enabled', labelEn: 'Permitted Globally', labelBn: 'অনুমোদিত মডিউল', value: enabledCount, color: '#10B981' },
              { id: 'locked', labelEn: 'Restricted / Locked', labelBn: 'সীমাবদ্ধ মডিউল', value: disabledCount, color: '#EF4444' },
              { id: 'overrides', labelEn: 'Custom Store Overrides', labelBn: 'কাস্টম স্টোর ওভাররাইড', value: overridesCount, color: '#4F46E5' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'theme-perms-group-bar',
          titleEn: 'Modules by Storefront Section',
          titleBn: 'সেকশন অনুযায়ী মডিউল নিয়ন্ত্রণ',
          valueFormat: 'count',
          xKey: 'name',
          data: Array.from(byCategory.entries()).map(([k, v]) => ({
            name: k.replace(/_/g, ' ').slice(0, 14),
            enabled: v.enabled,
            locked: v.locked,
          })),
          series: [
            { key: 'enabled', labelEn: 'Enabled', labelBn: 'চালু', color: '#10B981' },
            { key: 'locked', labelEn: 'Restricted', labelBn: 'বন্ধ', color: '#EF4444' },
          ],
        },
      ];
    }

    // 19. TRACK_YOUR_ORDER_PERMISSIONS (2 charts)
    case 'TRACK_YOUR_ORDER_PERMISSIONS': {
      const trackModules = ALL_THEME_DESIGN_MODULES.filter(
        (m) => m.key.startsWith('track_') || String(m.sectionId).toLowerCase().includes('track')
      );
      const globalMap: Record<string, boolean> = themePolicy?.globalModules || {};
      const trackEnabled = trackModules.filter((m) => globalMap[m.key] !== false).length;
      const trackDisabled = Math.max(0, trackModules.length - trackEnabled);

      return [
        {
          kind: 'pie',
          id: 'track-order-pipeline-pie',
          titleEn: 'Live Tracked Order Pipeline',
          titleBn: 'লাইভ অর্ডার ট্র্যাকিং পাইপলাইন',
          centerLabelEn: 'Tracked Orders',
          centerLabelBn: 'ট্র্যাকড অর্ডার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', value: orderStatusCounts.DELIVERED, color: '#10B981' },
              { id: 'inTransit', labelEn: 'In Transit (Shipped)', labelBn: 'ইন-ট্রানজিট', value: orderStatusCounts.SHIPPED, color: '#0EA5E9' },
              { id: 'processing', labelEn: 'Processing', labelBn: 'প্রসেসিং', value: orderStatusCounts.PROCESSING, color: '#4F46E5' },
              { id: 'placed', labelEn: 'Placed / Confirmed', labelBn: 'প্লেসড / কনফার্মড', value: orderStatusCounts.PLACED, color: '#F59E0B' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'track-order-permissions-bar',
          titleEn: 'Track Order Elements & Delivery Zones',
          titleBn: 'ট্র্যাক অর্ডার এলিমেন্ট ও স্ট্যাটাস',
          valueFormat: 'count',
          xKey: 'name',
          data: [
            { name: lang === 'bn' ? 'সক্রিয় ট্র্যাক ফিচার' : 'Active Elements', count: trackEnabled },
            { name: lang === 'bn' ? 'সীমাবদ্ধ ফিচার' : 'Locked Elements', count: trackDisabled },
            { name: lang === 'bn' ? 'চলমান শিপমেন্ট' : 'In-Transit Orders', count: orderStatusCounts.SHIPPED },
            { name: lang === 'bn' ? 'ডেলিভার্ড' : 'Delivered Orders', count: orderStatusCounts.DELIVERED },
          ],
          series: [{ key: 'count', labelEn: 'Count', labelBn: 'সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }

    // 20. CUSTOM_DOMAINS (2 charts)
    case 'CUSTOM_DOMAINS': {
      const verifiedDomain = stores.filter((s) => Boolean(s.customDomain) && Boolean(s.domainVerified)).length;
      const pendingDomain = stores.filter((s) => Boolean(s.customDomain) && !s.domainVerified).length;
      const subdomainOnly = Math.max(0, stores.length - verifiedDomain - pendingDomain);

      return [
        {
          kind: 'pie',
          id: 'domains-adoption-pie',
          titleEn: 'Custom Domain Adoption & DNS Status',
          titleBn: 'কাস্টম ডোমেইন ও DNS স্ট্যাটাস',
          centerLabelEn: 'Stores',
          centerLabelBn: 'মোট স্টোর',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'verified', labelEn: 'Verified Custom Domain', labelBn: 'ভেরিফায়েড ডোমেইন', value: verifiedDomain, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending DNS Verification', labelBn: 'ভেরিফিকেশন পেন্ডিং', value: pendingDomain, color: '#F59E0B' },
              { id: 'subdomain', labelEn: 'Platform Subdomain', labelBn: 'ডিফল্ট সাবডোমেইন', value: subdomainOnly, color: '#0EA5E9' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'domains-plan-eligibility-bar',
          titleEn: 'Custom Domain Eligibility by Plan',
          titleBn: 'প্ল্যান অনুযায়ী ডোমেইন সুবিধা',
          valueFormat: 'count',
          xKey: 'name',
          data: plans.map((pl) => ({
            name: String(lang === 'bn' ? pl.nameBn || pl.nameEn : pl.nameEn).slice(0, 12),
            subscribers: users.filter((u) => u.role === 'RESELLER' && (u.planId || 'plan_free') === pl.id).length,
          })),
          series: [{ key: 'subscribers', labelEn: 'Stores on Plan', labelBn: 'স্টোর সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }

    // 21. STAFF (RBAC) (2 charts)
    case 'STAFF': {
      const staffOnly = users.filter((u) => STAFF_ROLES.includes(u.role));
      const roleCounts = new Map<string, number>();
      for (const st of staffOnly) {
        roleCounts.set(st.role, (roleCounts.get(st.role) || 0) + 1);
      }
      const roleTemplates = {
        ...DEFAULT_ROLE_FEATURE_PERMISSIONS,
        ...(rbacConfig?.rolePermissions || {}),
      };
      const rolesToChart = ['MODERATOR', 'MANAGER', 'ADMINISTRATOR', 'EMPLOYEE'] as const;

      return [
        {
          kind: 'pie',
          id: 'staff-role-distribution-pie',
          titleEn: 'Admin & Staff Distribution by Role',
          titleBn: 'রোল অনুযায়ী স্টাফ সংখ্যা',
          centerLabelEn: 'Staff Team',
          centerLabelBn: 'মোট স্টাফ',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(roleCounts.entries()).map(([r, count]) => ({
              id: r,
              labelEn: r.replace(/_/g, ' '),
              labelBn:
                r === 'SUPER_ADMIN'
                  ? 'সুপার অ্যাডমিন'
                  : r === 'ADMINISTRATOR'
                  ? 'অ্যাডমিন'
                  : r === 'MANAGER'
                  ? 'ম্যানেজার'
                  : r === 'MODERATOR'
                  ? 'মডারেটর'
                  : r === 'EMPLOYEE'
                  ? 'এমপ্লয়ি'
                  : r,
              value: count,
            })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'staff-rbac-depth-bar',
          titleEn: 'Role Permission Coverage (out of 101)',
          titleBn: 'রোল অনুযায়ী পারমিশন সংখ্যা',
          valueFormat: 'count',
          xKey: 'name',
          data: rolesToChart.map((r) => ({
            name:
              lang === 'bn'
                ? r === 'MODERATOR'
                  ? 'মডারেটর'
                  : r === 'MANAGER'
                  ? 'ম্যানেজার'
                  : r === 'ADMINISTRATOR'
                  ? 'অ্যাডমিন'
                  : 'এমপ্লয়ি'
                : r,
            permissions: resolveStaffFeaturePermissions(r, roleTemplates).length,
          })),
          series: [{ key: 'permissions', labelEn: 'Permissions', labelBn: 'পারমিশন সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }

    // 22. AUDIT_LOGS (2 charts)
    case 'AUDIT_LOGS': {
      const entityMap = new Map<string, number>();
      const actorMap = new Map<string, number>();
      for (const l of auditLogs) {
        const ent = String(l.targetEntity || 'system');
        entityMap.set(ent, (entityMap.get(ent) || 0) + 1);
        const actor = String(l.actorEmail || l.actorRole || 'System').split('@')[0].slice(0, 14);
        actorMap.set(actor, (actorMap.get(actor) || 0) + 1);
      }

      return [
        {
          kind: 'pie',
          id: 'audit-entity-pie',
          titleEn: 'Audit Events by Target Entity',
          titleBn: 'এনটিটি অনুযায়ী অডিট লগ',
          centerLabelEn: 'Events',
          centerLabelBn: 'মোট লগ',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(entityMap.entries()).map(([k, v]) => ({
              id: k,
              labelEn: k,
              labelBn: k,
              value: v,
            })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'audit-actor-bar',
          titleEn: 'Top Active Actors in Audit Trail',
          titleBn: 'অ্যাক্টর অনুযায়ী অডিট কার্যক্রম',
          valueFormat: 'count',
          xKey: 'name',
          data: Array.from(actorMap.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6),
          series: [{ key: 'count', labelEn: 'Audit Logs', labelBn: 'লগ সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }

    // 23. FEATURES (System Health & Engine) (2 charts)
    case 'FEATURES': {
      const enabledFeat = features.filter((f) => Boolean(f.isEnabled)).length;
      const disabledFeat = Math.max(0, features.length - enabledFeat);
      const healthySources = sources.filter((s) => !String(s.lastSyncStatus || '').startsWith('FAILED')).length;
      const failedSources = Math.max(0, sources.length - healthySources);

      return [
        {
          kind: 'pie',
          id: 'features-engine-pie',
          titleEn: 'Feature Flags & Engine State',
          titleBn: 'সিস্টেম ফিচার ফ্ল্যাগ স্ট্যাটাস',
          centerLabelEn: 'Flags',
          centerLabelBn: 'মোট ফিচার',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'enabled', labelEn: 'Enabled Globally', labelBn: 'সক্রিয় ফিচার', value: enabledFeat, color: '#10B981' },
              { id: 'disabled', labelEn: 'Disabled / Guarded', labelBn: 'নিষ্ক্রিয় ফিচার', value: disabledFeat, color: '#F59E0B' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'features-system-health-bar',
          titleEn: 'System Modules & Connector Readiness',
          titleBn: 'সিস্টেম হেলথ ও মডিউল সামারি',
          valueFormat: 'count',
          xKey: 'name',
          data: [
            { name: lang === 'bn' ? 'সক্রিয় ফিচার' : 'Enabled Flags', count: enabledFeat },
            { name: lang === 'bn' ? 'সচল কানেক্টর' : 'Healthy APIs', count: healthySources },
            { name: lang === 'bn' ? 'সিঙ্ক এরর' : 'Sync Errors', count: failedSources },
            { name: lang === 'bn' ? 'অ্যাডমিন মডিউল' : 'RBAC Modules', count: ADMIN_RBAC_MODULES.length },
          ],
          series: [{ key: 'count', labelEn: 'Count', labelBn: 'সংখ্যা', color: '#0EA5E9' }],
        },
      ];
    }

    // 24. TUTORIALS (2 charts)
    case 'TUTORIALS': {
      const byCat = new Map<string, number>();
      for (const tut of tutorials) {
        const cat = String(tut.category || 'General');
        byCat.set(cat, (byCat.get(cat) || 0) + 1);
      }

      return [
        {
          kind: 'pie',
          id: 'tutorials-category-pie',
          titleEn: 'Tutorials by Topic Category',
          titleBn: 'বিষয়ভিত্তিক টিউটোরিয়াল বিভাজন',
          centerLabelEn: 'Tutorials',
          centerLabelBn: 'টিউটোরিয়াল',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            Array.from(byCat.entries()).map(([k, v]) => ({ id: k, labelEn: k, labelBn: k, value: v })),
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'tutorials-duration-bar',
          titleEn: 'Onboarding Lessons Duration (min)',
          titleBn: 'টিউটোরিয়াল লেসন সময়কাল (মিনিট)',
          valueFormat: 'count',
          xKey: 'name',
          data: tutorials.slice(0, 6).map((tut, i) => {
            const match = String(tut.duration || '').match(/\d+/);
            const mins = match ? Number(match[0]) : 5;
            return {
              name: String((lang === 'bn' ? tut.titleBn : tut.titleEn) || `Lesson ${i + 1}`).slice(0, 14),
              minutes: mins,
            };
          }),
          series: [{ key: 'minutes', labelEn: 'Duration (min)', labelBn: 'সময় (মিনিট)', color: '#4F46E5' }],
        },
      ];
    }

    // 25. FOOTER_CMS (2 charts)
    case 'FOOTER_CMS': {
      const policies: any[] = Array.isArray(footerCms?.policies) ? footerCms.policies : [];
      const enabledPolicies = policies.filter((p) => p.enabled !== false).length;
      const disabledPolicies = Math.max(0, policies.length - enabledPolicies);
      const socialLinksObj = footerCms?.socialLinks || {};
      const activeSocials = Object.values(socialLinksObj).filter((v) => typeof v === 'string' && v.trim().length > 0).length;

      return [
        {
          kind: 'pie',
          id: 'footer-cms-pie',
          titleEn: 'Footer Policies & Links Status',
          titleBn: 'ফুটার পলিসি ও সোশ্যাল লিংক',
          centerLabelEn: 'CMS Items',
          centerLabelBn: 'মোট আইটেম',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'published', labelEn: 'Published Policies', labelBn: 'প্রকাশিত পলিসি', value: enabledPolicies, color: '#10B981' },
              { id: 'socials', labelEn: 'Active Social Links', labelBn: 'সক্রিয় সোশ্যাল লিংক', value: activeSocials, color: '#4F46E5' },
              { id: 'hidden', labelEn: 'Hidden Policies', labelBn: 'লুকানো পলিসি', value: disabledPolicies, color: '#F59E0B' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'footer-policy-length-bar',
          titleEn: 'Policy Content Coverage (Words)',
          titleBn: 'পলিসি অনুযায়ী কনটেন্ট পরিমাণ',
          valueFormat: 'count',
          xKey: 'name',
          data: policies.slice(0, 6).map((p) => {
            const text = String((lang === 'bn' ? p.contentBn : p.contentEn) || p.contentEn || '');
            const words = text.trim() ? text.trim().split(/\s+/).length : 0;
            return {
              name: String((lang === 'bn' ? p.titleBn : p.titleEn) || p.id).slice(0, 14),
              words,
            };
          }),
          series: [{ key: 'words', labelEn: 'Word Count', labelBn: 'শব্দ সংখ্যা', color: '#0EA5E9' }],
        },
      ];
    }

    // 26. SETTINGS & NOTIFICATIONS (2 charts)
    case 'SETTINGS':
    case 'NOTIFICATIONS':
    default: {
      const activeStaff = users.filter((u) => STAFF_ROLES.includes(u.role) && u.accountStatus === 'APPROVED').length;
      const enabledFlags = features.filter((f) => Boolean(f.isEnabled)).length;
      const verifiedStores = stores.filter((s) => s.status === 'PUBLISHED').length;
      const auditCount = auditLogs.length;

      return [
        {
          kind: 'pie',
          id: 'settings-governance-pie',
          titleEn: 'Security & Governance Footprint',
          titleBn: 'সিকিউরিটি ও গভর্নেন্স কাঠামো',
          centerLabelEn: 'Controls',
          centerLabelBn: 'সক্রিয় কন্ট্রোল',
          valueFormat: 'count',
          pie: prepareSmartPieData(
            [
              { id: 'staff', labelEn: 'Active Staff Guards', labelBn: 'সক্রিয় স্টাফ অ্যাক্সেস', value: activeStaff, color: '#4F46E5' },
              { id: 'flags', labelEn: 'Active Feature Rules', labelBn: 'সক্রিয় ফিচার রুল', value: enabledFlags, color: '#10B981' },
              { id: 'stores', labelEn: 'Isolated Stores', labelBn: 'আইসোলেটেড স্টোর', value: verifiedStores, color: '#0EA5E9' },
              { id: 'notifs', labelEn: 'Broadcast Alerts', labelBn: 'ব্রডকাস্ট নোটিফিকেশন', value: notifications.length, color: '#8B5CF6' },
            ],
            lang
          ),
        },
        {
          kind: 'bar',
          id: 'settings-security-metrics-bar',
          titleEn: 'Platform Governance Activity',
          titleBn: 'প্ল্যাটফর্ম সিকিউরিটি ও অডিট মেট্রিক্স',
          valueFormat: 'count',
          xKey: 'name',
          data: [
            { name: lang === 'bn' ? 'অডিট লগ' : 'Audit Logs', count: auditCount },
            { name: lang === 'bn' ? 'স্টাফ অ্যাকাউন্ট' : 'Staff Roles', count: activeStaff },
            { name: lang === 'bn' ? 'রিসেলার স্টোর' : 'Live Stores', count: verifiedStores },
            { name: lang === 'bn' ? 'নোটিফিকেশন' : 'Alerts Sent', count: notifications.length },
          ],
          series: [{ key: 'count', labelEn: 'Records', labelBn: 'রেকর্ড সংখ্যা', color: '#4F46E5' }],
        },
      ];
    }
  }
}
