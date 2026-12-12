import {
  ALL_THEME_DESIGN_MODULES,
  DEFAULT_DEMO_TUTORIALS,
  loadSyncedTutorials,
  DEFAULT_RESELLER_DELIVERY_ZONES,
  DEFAULT_RESELLER_THEME_DESIGN_SETTINGS,
  LanguageCode,
  RESELLER_ORDER_SOURCES,
  RESELLER_RBAC_MODULES,
  normalizeOrderSourceKey,
  resolveOrderSourceMeta,
} from './businessRules';
import { classifyCustomerSegment } from './customerAnalytics';
import {
  AdminChartSpec,
  CHART_COLORS,
  ChartValueFormat,
  GraphSeriesConfig,
  RawPieSliceInput,
  SmartGraphChartSpec,
  SmartPieChartSpec,
  prepareSmartPieData,
} from './adminDashboardCharts';
import { CustomDomainItem } from './customDomainManager';

export type ResellerChartSpec = AdminChartSpec;

export interface ResellerChartsWorkspaceInput {
  user?: any;
  plan?: any;
  allPlans?: any[];
  store?: any;
  products?: any[];
  orders?: any[];
  incompleteOrders?: any[];
  cartActivities?: any[];
  wishlistActivities?: any[];
  visitorLogs?: any[];
  storeReviews?: any[];
  hrStaffData?: any;
  ledger?: any[];
  withdrawals?: any[];
  notifications?: any[];
  landingPages?: any[];
  domains?: CustomDomainItem[];
  categoriesList?: any[];
  brandsList?: any[];
  suppliersList?: any[];
  dealersList?: any[];
  permissions?: any[];
  marketplaceCatalog?: any[];
  storeCoupons?: any[];
  deliveryZones?: any[];
  courierIntegrations?: any[];
  automationState?: any;
  customerDirectory?: any[];
  globalVariantsList?: any[];
  variantRequestsList?: any[];
  themeDesignSettings?: any;
  themeDesignPermissions?: Record<string, boolean>;
  policyForm?: {
    privacyPolicy?: string;
    termsConditions?: string;
    deliveryPolicy?: string;
    courierPolicy?: string;
  };
  lowStockProducts?: any[];
  landingPageOrdersList?: any[];
  accountingSummary?: {
    spends?: any[];
    incomes?: any[];
    partners?: any[];
    investments?: any[];
  };
  lossDamageSummary?: {
    records?: any[];
    lossCount?: number;
    damageCount?: number;
    lossValueBdt?: number;
    damageValueBdt?: number;
  };
  blockedIpsCount?: number;
  partnersList?: any[];
  servicesOrders?: any[];
}

function makePieSpec(
  id: string,
  titleEn: string,
  titleBn: string,
  centerLabelEn: string,
  centerLabelBn: string,
  valueFormat: ChartValueFormat,
  rawSlices: RawPieSliceInput[],
  lang: LanguageCode,
  maxSlices = 5
): SmartPieChartSpec {
  return {
    kind: 'pie',
    id,
    titleEn,
    titleBn,
    centerLabelEn,
    centerLabelBn,
    valueFormat,
    pie: prepareSmartPieData(rawSlices, lang, { maxSlices }),
  };
}

function makeGraphSpec(
  kind: 'area' | 'bar' | 'composed',
  id: string,
  titleEn: string,
  titleBn: string,
  valueFormat: ChartValueFormat,
  xKey: string,
  data: Array<Record<string, any>>,
  series: GraphSeriesConfig[],
  colSpan?: 1 | 2
): SmartGraphChartSpec {
  return {
    kind,
    id,
    titleEn,
    titleBn,
    valueFormat,
    xKey,
    data,
    series,
    colSpan,
  };
}

function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function shortDateLabel(raw: any): string {
  if (!raw) return 'N/A';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function truncateLabel(raw: string, max = 14): string {
  const s = String(raw || '').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

function buildDailyOrdersSeries(orders: any[]): Array<{
  date: string;
  orders: number;
  delivered: number;
  revenue: number;
  completedRevenue: number;
  profit: number;
}> {
  const dayMap = new Map<
    string,
    { sortTs: number; orders: number; delivered: number; revenue: number; completedRevenue: number; profit: number }
  >();

  for (const ord of orders || []) {
    const dt = ord?.createdAt ? new Date(ord.createdAt) : null;
    const key = dt && !Number.isNaN(dt.getTime()) ? shortDateLabel(dt) : 'Recent';
    const sortTs = dt && !Number.isNaN(dt.getTime()) ? new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime() : 0;
    const entry = dayMap.get(key) || {
      sortTs,
      orders: 0,
      delivered: 0,
      revenue: 0,
      completedRevenue: 0,
      profit: 0,
    };
    const st = String(ord?.orderStatus || '').toUpperCase();
    const amt = num(ord?.totalAmountBdt);
    const ordProfit = num(ord?.profitBdt ?? amt - num(ord?.wholesaleTotalBdt));

    if (st !== 'CANCELLED' && st !== 'FAKE_ORDER') {
      entry.orders += 1;
      entry.revenue += amt;
    }
    if (st === 'DELIVERED') {
      entry.delivered += 1;
      entry.completedRevenue += amt;
      entry.profit += Math.max(0, ordProfit);
    }
    dayMap.set(key, entry);
  }

  return Array.from(dayMap.entries())
    .sort((a, b) => a[1].sortTs - b[1].sortTs)
    .slice(-14)
    .map(([date, v]) => ({
      date,
      orders: v.orders,
      delivered: v.delivered,
      revenue: Math.round(v.revenue),
      completedRevenue: Math.round(v.completedRevenue),
      profit: Math.round(v.profit),
    }));
}

function buildOrderStatusSlices(orders: any[]): RawPieSliceInput[] {
  const pending = orders.filter((o) => ['PLACED', 'PENDING', 'CONFIRMED'].includes(String(o.orderStatus || '').toUpperCase())).length;
  const processing = orders.filter((o) => String(o.orderStatus || '').toUpperCase() === 'PROCESSING').length;
  const shipped = orders.filter((o) => ['SHIPPED', 'IN_TRANSIT'].includes(String(o.orderStatus || '').toUpperCase())).length;
  const delivered = orders.filter((o) => String(o.orderStatus || '').toUpperCase() === 'DELIVERED').length;
  const returned = orders.filter((o) => ['RETURNED', 'RETURN_REQUESTED', 'LOST'].includes(String(o.orderStatus || '').toUpperCase())).length;
  const cancelled = orders.filter((o) => ['CANCELLED', 'FAKE_ORDER'].includes(String(o.orderStatus || '').toUpperCase())).length;

  return [
    { id: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', value: delivered, color: '#10B981' },
    { id: 'pending', labelEn: 'Pending / Confirmed', labelBn: 'পেন্ডিং / কনফার্মড', value: pending, color: '#F59E0B' },
    { id: 'processing', labelEn: 'Processing', labelBn: 'প্রসেসিং', value: processing, color: '#4F46E5' },
    { id: 'shipped', labelEn: 'Shipped', labelBn: 'শিপড', value: shipped, color: '#0EA5E9' },
    { id: 'returned', labelEn: 'Returned / Lost', labelBn: 'রিটার্ন / লস্ট', value: returned, color: '#8B5CF6' },
    { id: 'cancelled', labelEn: 'Cancelled / Fake', labelBn: 'বাতিল / ফেক', value: cancelled, color: '#EF4444' },
  ];
}

function parseOrderItems(ord: any): any[] {
  if (Array.isArray(ord?.items) && ord.items.length > 0) {
    return ord.items;
  }
  const raw = ord?.itemsSnapshotJson ?? ord?.itemsJson;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function buildOrderSourceSlices(orders: any[]): RawPieSliceInput[] {
  const counts = new Map<string, number>();
  for (const ord of orders || []) {
    const meta = resolveOrderSourceMeta(ord);
    const key = meta.sourceKey || normalizeOrderSourceKey(ord?.orderSource || (ord?.landingPageSlug ? 'LANDING_PAGE' : 'STOREFRONT'));
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const SOURCE_COLORS: Record<string, string> = {
    WHATSAPP: '#10B981',
    MESSENGER: '#0EA5E9',
    FACEBOOK: '#2563EB',
    TIKTOK: '#111827',
    PHONE_CALL: '#F59E0B',
    INSTAGRAM: '#EC4899',
    STOREFRONT: '#4F46E5',
    LANDING_PAGE: '#8B5CF6',
  };
  return RESELLER_ORDER_SOURCES.map((src, idx) => ({
    id: src.id,
    labelEn: src.labelEn,
    labelBn: src.labelBn,
    value: counts.get(src.id) || 0,
    color: SOURCE_COLORS[src.id] || CHART_COLORS[idx % (CHART_COLORS.length - 1)],
  }));
}

function buildPaymentMethodSlices(orders: any[]): RawPieSliceInput[] {
  const map = new Map<string, number>();
  for (const ord of orders || []) {
    if (String(ord?.orderStatus || '').toUpperCase() === 'CANCELLED') continue;
    const method = String(ord?.paymentMethod || 'COD').toUpperCase();
    map.set(method, (map.get(method) || 0) + num(ord?.totalAmountBdt));
  }
  const palette: Record<string, string> = {
    COD: '#4F46E5',
    BKASH: '#EC4899',
    NAGAD: '#F59E0B',
    ROCKET: '#8B5CF6',
    SSLCOMMERZ: '#10B981',
  };
  return Array.from(map.entries()).map(([method, val], idx) => ({
    id: method,
    labelEn: method,
    labelBn: method,
    value: Math.round(val),
    color: palette[method] || CHART_COLORS[idx % (CHART_COLORS.length - 1)],
  }));
}

function buildTopProductsBarData(products: any[], orders: any[]) {
  const prodRev = new Map<string, { name: string; sales: number; orders: number; stock: number }>();
  for (const p of products || []) {
    const key = String(p.id || p.title || '');
    if (!key) continue;
    prodRev.set(key, {
      name: truncateLabel(p.titleBn || p.title || `Item #${p.id}`, 14),
      sales: 0,
      orders: 0,
      stock: num(p.stockQuantity),
    });
  }
  for (const ord of orders || []) {
    const st = String(ord?.orderStatus || '').toUpperCase();
    if (st === 'CANCELLED' || st === 'FAKE_ORDER') continue;
    const items = parseOrderItems(ord);
    for (const item of items) {
      const key = String(item.productId || item.id || item.title || '');
      const existing = prodRev.get(key) || {
        name: truncateLabel(item.titleBn || item.title || item.name || `Item ${key}`, 14),
        sales: 0,
        orders: 0,
        stock: 0,
      };
      const qty = Math.max(1, num(item.quantity ?? item.qty ?? 1));
      const unitPrice = num(item.unitPriceBdt ?? item.retailPriceBdt ?? item.priceBdt ?? item.price);
      const lineTotal = num(item.lineTotalBdt ?? item.totalBdt ?? item.total) || unitPrice * qty;
      existing.sales += Math.round(lineTotal);
      existing.orders += qty;
      prodRev.set(key, existing);
    }
  }
  return Array.from(prodRev.values())
    .sort((a, b) => b.sales - a.sales || b.orders - a.orders || b.stock - a.stock)
    .slice(0, 8);
}

export function buildResellerTabCharts(
  tab: string,
  input: ResellerChartsWorkspaceInput,
  lang: LanguageCode = 'bn'
): ResellerChartSpec[] {
  const products = Array.isArray(input.products) ? input.products : [];
  const orders = Array.isArray(input.orders) ? input.orders : [];
  const incompleteOrders = Array.isArray(input.incompleteOrders) ? input.incompleteOrders : [];
  const cartActivities = Array.isArray(input.cartActivities) ? input.cartActivities : [];
  const wishlistActivities = Array.isArray(input.wishlistActivities) ? input.wishlistActivities : [];
  const visitorLogs = Array.isArray(input.visitorLogs) ? input.visitorLogs : [];
  const storeReviews = Array.isArray(input.storeReviews) ? input.storeReviews : [];
  const ledger = Array.isArray(input.ledger) ? input.ledger : [];
  const withdrawals = Array.isArray(input.withdrawals) ? input.withdrawals : [];
  const notifications = Array.isArray(input.notifications) ? input.notifications : [];
  const landingPages = Array.isArray(input.landingPages) ? input.landingPages : [];
  const domains = Array.isArray(input.domains) ? input.domains : [];
  const categories = Array.isArray(input.categoriesList) ? input.categoriesList : [];
  const brands = Array.isArray(input.brandsList) ? input.brandsList : [];
  const suppliers = Array.isArray(input.suppliersList) ? input.suppliersList : [];
  const dealers = Array.isArray(input.dealersList) ? input.dealersList : [];
  const permissions = Array.isArray(input.permissions) ? input.permissions : [];
  const mpCatalog = Array.isArray(input.marketplaceCatalog) ? input.marketplaceCatalog : [];
  const coupons = Array.isArray(input.storeCoupons) ? input.storeCoupons : [];
  const deliveryZones = Array.isArray(input.deliveryZones)
    ? input.deliveryZones
    : DEFAULT_RESELLER_DELIVERY_ZONES;
  const courierIntegrations = Array.isArray(input.courierIntegrations)
    ? input.courierIntegrations
    : [];
  const customerDirectory = Array.isArray(input.customerDirectory) ? input.customerDirectory : [];
  const globalVariants = Array.isArray(input.globalVariantsList) ? input.globalVariantsList : [];
  const variantRequests = Array.isArray(input.variantRequestsList) ? input.variantRequestsList : [];
  const store = input.store || {};
  const user = input.user || {};
  const themeSettings = input.themeDesignSettings || DEFAULT_RESELLER_THEME_DESIGN_SETTINGS;
  const themePerms = input.themeDesignPermissions || {};
  const dailyOrders = buildDailyOrdersSeries(orders);

  // =========================================================================
  // 1. OVERVIEW (4 Charts: Status Pie, Source Pie, Revenue Trend, Top Products)
  // =========================================================================
  if (tab === 'overview') {
    const topProds = buildTopProductsBarData(products, orders);
    return [
      makeGraphSpec(
        'composed',
        'reseller-overview-sales-trend',
        'Daily Sales & Order Trend',
        'দৈনিক বিক্রয় ও অর্ডার ট্রেন্ড',
        'bdt',
        'date',
        dailyOrders,
        [
          { key: 'revenue', labelEn: 'Gross Sales (৳)', labelBn: 'মোট বিক্রয় (৳)', color: '#4F46E5', type: 'area' },
          { key: 'completedRevenue', labelEn: 'Delivered Sales (৳)', labelBn: 'ডেলিভার্ড বিক্রয় (৳)', color: '#10B981', type: 'bar' },
        ],
        2
      ),
      makePieSpec(
        'reseller-overview-status-pie',
        'Order Fulfillment Breakdown',
        'অর্ডার স্ট্যাটাস বিভাজন',
        'Total Orders',
        'মোট অর্ডার',
        'count',
        buildOrderStatusSlices(orders),
        lang
      ),
      makePieSpec(
        'reseller-overview-source-pie',
        'Order Source Channels',
        'অর্ডার সোর্স চ্যানেল',
        'Orders',
        'অর্ডার সোর্স',
        'count',
        buildOrderSourceSlices(orders),
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-overview-top-products',
        'Top Products by Sales Value',
        'শীর্ষ পণ্যের বিক্রয় গ্রাফ',
        'bdt',
        'name',
        topProds,
        [{ key: 'sales', labelEn: 'Sales Revenue (৳)', labelBn: 'বিক্রয় আয় (৳)', color: '#4F46E5' }],
        2
      ),
    ];
  }

  // =========================================================================
  // 2. STORE BUILDER (themeDesign) — 3 Charts
  // =========================================================================
  if (tab === 'themeDesign') {
    let customizedCount = 0;
    let enabledDefaultCount = 0;
    let lockedCount = 0;

    const moduleReadinessData = ALL_THEME_DESIGN_MODULES.map((mod) => {
      const allowed = themePerms[mod.key] !== false;
      const defaultSection = (DEFAULT_RESELLER_THEME_DESIGN_SETTINGS as any)[mod.key];
      const currentSection = (themeSettings as any)[mod.key];
      const isCustomized =
        Boolean(currentSection && defaultSection) &&
        JSON.stringify(currentSection) !== JSON.stringify(defaultSection);

      if (!allowed) {
        lockedCount += 1;
      } else if (isCustomized) {
        customizedCount += 1;
      } else {
        enabledDefaultCount += 1;
      }

      const readinessPct = !allowed ? 25 : isCustomized ? 100 : 70;
      return {
        module: lang === 'bn' ? truncateLabel(mod.titleBn.split(' (')[0], 12) : truncateLabel(mod.title, 12),
        readiness: readinessPct,
      };
    });

    const storefrontOrders = orders.filter(
      (o) => normalizeOrderSourceKey(o?.orderSource || (o?.landingPageSlug ? 'LANDING_PAGE' : 'STOREFRONT')) === 'STOREFRONT'
    ).length;
    const lpOrders = orders.filter(
      (o) => normalizeOrderSourceKey(o?.orderSource || (o?.landingPageSlug ? 'LANDING_PAGE' : 'STOREFRONT')) === 'LANDING_PAGE'
    ).length;
    const socialOrders = Math.max(0, orders.length - storefrontOrders - lpOrders);

    const mobileVisits = visitorLogs.filter((v) => String(v?.device || '').toLowerCase().includes('mobile')).length;
    const desktopVisits = Math.max(0, visitorLogs.length - mobileVisits);

    const storefrontTrafficOrOrderSlices: RawPieSliceInput[] =
      orders.length > 0
        ? [
            { id: 'storefront', labelEn: 'Storefront Orders', labelBn: 'স্টোরফ্রন্ট অর্ডার', value: storefrontOrders, color: '#4F46E5' },
            { id: 'lp', labelEn: 'Landing Page', labelBn: 'ল্যান্ডিং পেজ', value: lpOrders, color: '#EC4899' },
            { id: 'social', labelEn: 'Social / Manual', labelBn: 'সোশ্যাল / ম্যানুয়াল', value: socialOrders, color: '#10B981' },
          ]
        : [
            { id: 'mobile', labelEn: 'Mobile Visitors', labelBn: 'মোবাইল ভিজিটর', value: mobileVisits, color: '#4F46E5' },
            { id: 'desktop', labelEn: 'Desktop Visitors', labelBn: 'ডেস্কটপ ভিজিটর', value: desktopVisits, color: '#0EA5E9' },
          ];

    return [
      makePieSpec(
        'reseller-store-builder-modules-pie',
        'Store Builder Module Status',
        'স্টোর বিল্ডার মডিউল স্ট্যাটাস',
        '11 Modules',
        'মোট মডিউল',
        'count',
        [
          { id: 'custom', labelEn: 'Customized Active', labelBn: 'কাস্টমাইজড সচল', value: customizedCount, color: '#8B5CF6' },
          { id: 'default', labelEn: 'Ready Default', labelBn: 'স্ট্যান্ডার্ড সচল', value: enabledDefaultCount, color: '#10B981' },
          { id: 'locked', labelEn: 'Admin Restricted', labelBn: 'সীমাবদ্ধ মডিউল', value: lockedCount, color: '#F59E0B' },
        ],
        lang
      ),
      makePieSpec(
        'reseller-store-builder-channel-pie',
        orders.length > 0 ? 'Storefront vs Funnel Orders' : 'Storefront Visitor Devices',
        orders.length > 0 ? 'স্টোরফ্রন্ট বনাম ফানেল অর্ডার' : 'স্টোরফ্রন্ট ভিজিটর ডিভাইস',
        orders.length > 0 ? 'Orders' : 'Visits',
        orders.length > 0 ? 'মোট অর্ডার' : 'ভিজিট',
        'count',
        storefrontTrafficOrOrderSlices,
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-store-builder-readiness-bar',
        'Store Builder Module Configuration Score (%)',
        'স্টোর বিল্ডার মডিউল কনফিগারেশন (%)',
        'percent',
        'module',
        moduleReadinessData,
        [{ key: 'readiness', labelEn: 'Readiness %', labelBn: 'রেডিনেস (%)', color: '#8B5CF6' }],
        2
      ),
    ];
  }

  // =========================================================================
  // 3. CUSTOM DOMAIN (customDomain) — 3 Charts
  // =========================================================================
  if (tab === 'customDomain') {
    const verifiedDomains = domains.filter((d) => d.verificationStatus === 'verified').length;
    const pendingDomains = domains.filter((d) => d.verificationStatus === 'pending').length;
    const failedDomains = domains.filter((d) => d.verificationStatus === 'failed').length;

    const rootDomains = domains.filter((d) => d.domainType === 'root').length;
    const subDomains = domains.filter((d) => d.domainType === 'subdomain').length;
    const sslActiveCount = domains.filter((d) => d.sslStatus === 'active').length;

    const domainHealthData =
      domains.length > 0
        ? domains.slice(0, 8).map((d) => {
            let score = 20;
            if (d.dnsStatus === 'configured') score += 30;
            if (d.verificationStatus === 'verified') score += 25;
            if (d.sslStatus === 'active') score += 25;
            return {
              name: truncateLabel(d.domain, 18),
              health: Math.min(100, score),
              events: Array.isArray(d.history) ? d.history.length : 1,
            };
          })
        : [
            { name: lang === 'bn' ? 'স্টোর সাবডোমেইন' : 'Store Subdomain', health: store?.slug ? 100 : 0 },
            { name: lang === 'bn' ? 'DNS সেটআপ' : 'DNS Records', health: 0 },
            { name: lang === 'bn' ? 'ভেরিফিকেশন' : 'Verification', health: 0 },
            { name: lang === 'bn' ? 'SSL সার্টিফিকেট' : 'SSL Certificate', health: 0 },
          ];

    return [
      makePieSpec(
        'reseller-domain-verification-pie',
        'Custom Domain Verification Status',
        'কাস্টম ডোমেইন ভেরিফিকেশন স্ট্যাটাস',
        'Domains',
        'মোট ডোমেইন',
        'count',
        [
          { id: 'verified', labelEn: 'Verified & Live', labelBn: 'ভেরিফায়েড ও সচল', value: verifiedDomains, color: '#10B981' },
          { id: 'pending', labelEn: 'Pending DNS', labelBn: 'অপেক্ষমাণ (Pending)', value: pendingDomains, color: '#F59E0B' },
          { id: 'failed', labelEn: 'Failed / Mismatch', labelBn: 'ব্যর্থ / ত্রুটি', value: failedDomains, color: '#EF4444' },
        ],
        lang
      ),
      makePieSpec(
        'reseller-domain-type-ssl-pie',
        'Domain Types & SSL Coverage',
        'ডোমেইন ধরন ও SSL কভারেজ',
        'Configs',
        'ডোমেইন ধরন',
        'count',
        domains.length > 0
          ? [
              { id: 'root', labelEn: 'Root Domains', labelBn: 'রুট ডোমেইন', value: rootDomains, color: '#4F46E5' },
              { id: 'sub', labelEn: 'Subdomains', labelBn: 'সাবডোমেইন', value: subDomains, color: '#0EA5E9' },
              { id: 'ssl', labelEn: 'SSL Active', labelBn: 'SSL সক্রিয়', value: sslActiveCount, color: '#10B981' },
            ]
          : [
              { id: 'platform-sub', labelEn: 'Default Store URL Active', labelBn: 'ডিফল্ট স্টোর URL সচল', value: store?.slug ? 1 : 0, color: '#4F46E5' },
            ],
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-domain-health-bar',
        'Domain DNS & SSL Readiness Score (%)',
        'ডোমেইন DNS ও SSL রেডিনেস স্কোর (%)',
        'percent',
        'name',
        domainHealthData,
        [{ key: 'health', labelEn: 'Readiness (%)', labelBn: 'রেডিনেস (%)', color: '#4F46E5' }],
        2
      ),
    ];
  }

  // =========================================================================
  // 4. STORE SETTINGS / MY STORE & STORE POLICIES
  // =========================================================================
  if (tab === 'myStore' || tab === 'storeSettings' || tab === 'storePolicies') {
    const profileFields = [
      Boolean(store?.name),
      Boolean(store?.logoUrl),
      Boolean(store?.bannerUrl),
      Boolean(store?.contactPhone || store?.whatsappNumber),
      Boolean(store?.address),
      Boolean(store?.announcementText),
    ];
    const completedProfile = profileFields.filter(Boolean).length;
    const policies = input.policyForm || {};
    const policyCompleted = [
      policies.privacyPolicy,
      policies.termsConditions,
      policies.deliveryPolicy,
      policies.courierPolicy,
    ].filter((v) => String(v || '').trim().length > 0).length;

    return [
      makePieSpec(
        'reseller-store-setup-pie',
        tab === 'storePolicies' ? 'Store Policy Documents Readiness' : 'Storefront Setup Completion',
        tab === 'storePolicies' ? 'স্টোর পলিসি ডকুমেন্ট স্ট্যাটাস' : 'স্টোর সেটআপ সম্পূর্ণতা',
        tab === 'storePolicies' ? '4 Policies' : 'Profile Checks',
        tab === 'storePolicies' ? 'মোট পলিসি' : 'সেটআপ ধাপ',
        'count',
        tab === 'storePolicies'
          ? [
              { id: 'done', labelEn: 'Configured', labelBn: 'সম্পন্ন হয়েছে', value: policyCompleted, color: '#10B981' },
              { id: 'left', labelEn: 'Needs Update', labelBn: 'বাকি আছে', value: Math.max(0, 4 - policyCompleted), color: '#F59E0B' },
            ]
          : [
              { id: 'done', labelEn: 'Completed Fields', labelBn: 'সম্পন্ন তথ্য', value: completedProfile, color: '#10B981' },
              { id: 'pending', labelEn: 'Pending Fields', labelBn: 'অসম্পূর্ণ তথ্য', value: Math.max(0, profileFields.length - completedProfile), color: '#F59E0B' },
            ],
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-store-assets-bar',
        'Store Assets & Channels Summary',
        'স্টোর অ্যাসেট ও চ্যানেল সারাংশ',
        'count',
        'item',
        [
          { item: lang === 'bn' ? 'প্রোডাক্ট' : 'Products', count: products.length },
          { item: lang === 'bn' ? 'ল্যান্ডিং পেজ' : 'Landing Pages', count: landingPages.length },
          { item: lang === 'bn' ? 'ডোমেইন' : 'Domains', count: domains.length },
          { item: lang === 'bn' ? 'ডেলিভারি জোন' : 'Zones', count: deliveryZones.filter((z) => z.enabled !== false).length },
          { item: lang === 'bn' ? 'মোট অর্ডার' : 'Orders', count: orders.length },
        ],
        [{ key: 'count', labelEn: 'Count', labelBn: 'সংখ্যা', color: '#4F46E5' }]
      ),
    ];
  }

  // =========================================================================
  // 5. ORDERS, LANDING PAGE ORDERS, CONFIRMED ORDERS
  // =========================================================================
  if (tab === 'orders' || tab === 'landingPageOrders' || tab === 'confirmedOrders') {
    const filteredOrders =
      tab === 'landingPageOrders'
        ? input.landingPageOrdersList || orders.filter((o) => o?.landingPageSlug || normalizeOrderSourceKey(o?.orderSource) === 'LANDING_PAGE')
        : tab === 'confirmedOrders'
        ? orders.filter((o) => ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(String(o?.orderStatus || '').toUpperCase()))
        : orders;

    const filteredDaily = buildDailyOrdersSeries(filteredOrders);

    return [
      makePieSpec(
        `reseller-${tab}-status-pie`,
        'Order Status Distribution',
        'অর্ডার স্ট্যাটাস বিভাজন',
        'Orders',
        'মোট অর্ডার',
        'count',
        buildOrderStatusSlices(filteredOrders),
        lang
      ),
      makePieSpec(
        `reseller-${tab}-source-pie`,
        'Order Source Channel Breakdown',
        'অর্ডার সোর্স চ্যানেল',
        'Channels',
        'সোর্স চ্যানেল',
        'count',
        buildOrderSourceSlices(filteredOrders),
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-daily-bar`,
        'Daily Orders vs Delivered Trend',
        'দৈনিক মোট অর্ডার ও ডেলিভার্ড গ্রাফ',
        'count',
        'date',
        filteredDaily,
        [
          { key: 'orders', labelEn: 'Total Orders', labelBn: 'মোট অর্ডার', color: '#4F46E5' },
          { key: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', color: '#10B981' },
        ],
        2
      ),
    ];
  }

  // =========================================================================
  // 6. INCOMPLETE ORDERS, CART ACTIVITIES & WISHLIST ACTIVITIES
  // =========================================================================
  if (tab === 'incompleteOrders' || tab === 'cartActivities' || tab === 'wishlistActivities') {
    const recoveredCount = incompleteOrders.filter((i) => String(i.status || '').toUpperCase() === 'RECOVERED').length;
    const abandonedCount = Math.max(0, incompleteOrders.length - recoveredCount);

    const productInterestMap = new Map<string, number>();
    const sourceList =
      tab === 'wishlistActivities'
        ? wishlistActivities
        : tab === 'cartActivities'
        ? cartActivities
        : incompleteOrders;

    for (const item of sourceList) {
      const pName = truncateLabel(item.productTitle || item.title || item.customerName || 'Cart Item', 15);
      productInterestMap.set(pName, (productInterestMap.get(pName) || 0) + 1);
    }

    const barData = Array.from(productInterestMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, count]) => ({ name, count }));

    return [
      makePieSpec(
        `reseller-${tab}-funnel-pie`,
        'Checkout & Shopping Funnel Split',
        'চেকআউট ও শপিং ফানেল বিভাজন',
        'Activities',
        'মোট কার্যক্রম',
        'count',
        [
          { id: 'incomplete', labelEn: 'Abandoned / Incomplete', labelBn: 'ইনকমপ্লিট অর্ডার', value: abandonedCount, color: '#F59E0B' },
          { id: 'cart', labelEn: 'Cart Activities', labelBn: 'কার্ট অ্যাক্টিভিটি', value: cartActivities.length, color: '#4F46E5' },
          { id: 'wishlist', labelEn: 'Wishlist Saves', labelBn: 'উইশলিস্ট সেভ', value: wishlistActivities.length, color: '#EC4899' },
          { id: 'recovered', labelEn: 'Recovered', labelBn: 'রিকভার্ড', value: recoveredCount, color: '#10B981' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-interest-bar`,
        'Top Engaged Products & Leads',
        'শীর্ষ আগ্রহপ্রাপ্ত প্রোডাক্ট ও লিড',
        'count',
        'name',
        barData,
        [{ key: 'count', labelEn: 'Interactions', labelBn: 'সংখ্যা', color: '#8B5CF6' }]
      ),
    ];
  }

  // =========================================================================
  // 7. PAYMENTS, WALLET & COUPONS / ORDER SETTINGS
  // =========================================================================
  if (tab === 'payments' || tab === 'wallet') {
    const approvedWithdraw = withdrawals.filter((w) => ['APPROVED', 'PAID', 'COMPLETED'].includes(String(w.status || '').toUpperCase())).reduce((s, w) => s + num(w.amountBdt), 0);
    const pendingWithdraw = withdrawals.filter((w) => String(w.status || '').toUpperCase() === 'PENDING').reduce((s, w) => s + num(w.amountBdt), 0);
    const rejectedWithdraw = withdrawals.filter((w) => String(w.status || '').toUpperCase() === 'REJECTED').reduce((s, w) => s + num(w.amountBdt), 0);

    const ledgerBarData = ledger.slice(0, 10).map((entry, idx) => ({
      entryRef: truncateLabel(entry.orderNumber || entry.type || `#${idx + 1}`, 10),
      amount: Math.abs(num(entry.amountBdt)),
    }));

    return [
      makePieSpec(
        `reseller-${tab}-payment-method-pie`,
        'Order Revenue by Payment Method',
        'পেমেন্ট মাধ্যম অনুযায়ী আয়',
        'Revenue',
        'মোট পেমেন্ট',
        'bdt',
        buildPaymentMethodSlices(orders),
        lang
      ),
      makePieSpec(
        `reseller-${tab}-withdrawal-pie`,
        'Payout & Withdrawal Breakdown',
        'উইথড্রয়াল ও পেআউট বিভাজন',
        'Withdrawals',
        'উইথড্রয়াল',
        'bdt',
        [
          { id: 'approved', labelEn: 'Settled / Paid', labelBn: 'পরিশোধিত', value: approvedWithdraw, color: '#10B981' },
          { id: 'pending', labelEn: 'Pending Review', labelBn: 'অপেক্ষমাণ', value: pendingWithdraw, color: '#F59E0B' },
          { id: 'rejected', labelEn: 'Rejected', labelBn: 'বাতিল', value: rejectedWithdraw, color: '#EF4444' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-ledger-bar`,
        'Recent Wallet Ledger Cashflow',
        'সাম্প্রতিক ওয়ালেট লেজার লেনদেন',
        'bdt',
        'entryRef',
        ledgerBarData,
        [{ key: 'amount', labelEn: 'Amount (৳)', labelBn: 'পরিমাণ (৳)', color: '#4F46E5' }],
        2
      ),
    ];
  }

  if (tab === 'coupons' || tab === 'orderSettings') {
    const activeCoupons = coupons.filter((c) => c.status === 'ACTIVE' || c.isActive).length;
    const pausedCoupons = Math.max(0, coupons.length - activeCoupons);
    const zoneData = deliveryZones.slice(0, 8).map((z) => ({
      zone: truncateLabel(lang === 'bn' ? z.labelBn || z.labelEn : z.labelEn || z.labelBn, 14),
      charge: num(z.chargeBdt),
    }));

    return [
      makePieSpec(
        `reseller-${tab}-coupons-pie`,
        'Coupon Status & Payment Rules',
        'কুপন স্ট্যাটাস ও ডেলিভারি কনফিগারেশন',
        'Coupons',
        'মোট কুপন',
        'count',
        [
          { id: 'active', labelEn: 'Active Coupons', labelBn: 'সক্রিয় কুপন', value: activeCoupons, color: '#10B981' },
          { id: 'paused', labelEn: 'Inactive / Expired', labelBn: 'নিষ্ক্রিয় কুপন', value: pausedCoupons, color: '#64748B' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-zones-bar`,
        'Delivery Zone Charge Schedule (৳)',
        'ডেলিভারি জোন ভিত্তিক চার্জ (৳)',
        'bdt',
        'zone',
        zoneData,
        [{ key: 'charge', labelEn: 'Delivery Fee (৳)', labelBn: 'ডেলিভারি চার্জ (৳)', color: '#0EA5E9' }]
      ),
    ];
  }

  // =========================================================================
  // 8. PRODUCTS, MY PRODUCTS, ADD PRODUCT, INVENTORY, VARIANTS
  // =========================================================================
  if (
    tab === 'allProducts' ||
    tab === 'myProducts' ||
    tab === 'addProduct' ||
    tab === 'inventory' ||
    tab === 'productVariants'
  ) {
    const ownProducts = products.filter((p) => p.ownershipType === 'RESELLER_OWNED').length;
    const importedProducts = Math.max(0, products.length - ownProducts);
    const inStock = products.filter((p) => num(p.stockQuantity) > 5).length;
    const lowStock = products.filter((p) => num(p.stockQuantity) > 0 && num(p.stockQuantity) <= 5).length;
    const outStock = products.filter((p) => num(p.stockQuantity) <= 0).length;

    const stockBarData = products
      .slice()
      .sort((a, b) => num(b.stockQuantity) - num(a.stockQuantity))
      .slice(0, 8)
      .map((p) => ({
        name: truncateLabel(lang === 'bn' ? p.titleBn || p.title : p.title, 14),
        stock: num(p.stockQuantity),
      }));

    return [
      makePieSpec(
        `reseller-${tab}-ownership-pie`,
        'Catalog Ownership Split',
        'প্রোডাক্ট মালিকানা বিভাজন',
        'Products',
        'মোট প্রোডাক্ট',
        'count',
        [
          { id: 'own', labelEn: 'Own Store Products', labelBn: 'নিজস্ব প্রোডাক্ট', value: ownProducts, color: '#4F46E5' },
          { id: 'imported', labelEn: 'B2B Imported', labelBn: 'ইমপোর্টেড প্রোডাক্ট', value: importedProducts, color: '#0EA5E9' },
        ],
        lang
      ),
      makePieSpec(
        `reseller-${tab}-stock-pie`,
        tab === 'productVariants' ? 'Variant Groups & Requests' : 'Inventory Stock Health',
        tab === 'productVariants' ? 'ভেরিয়েন্ট ও রিকোয়েস্ট স্ট্যাটাস' : 'স্টক হেলথ অবস্থা',
        tab === 'productVariants' ? 'Variants' : 'SKUs',
        tab === 'productVariants' ? 'ভেরিয়েন্ট' : 'মোট স্টক',
        'count',
        tab === 'productVariants'
          ? [
              { id: 'global', labelEn: 'Active Global Variants', labelBn: 'গ্লোবাল ভেরিয়েন্ট', value: globalVariants.length, color: '#8B5CF6' },
              { id: 'approved-req', labelEn: 'Approved Requests', labelBn: 'অনুমোদিত রিকোয়েস্ট', value: variantRequests.filter((r) => r.status === 'APPROVED').length, color: '#10B981' },
              { id: 'pending-req', labelEn: 'Pending Requests', labelBn: 'অপেক্ষমাণ রিকোয়েস্ট', value: variantRequests.filter((r) => r.status === 'PENDING').length, color: '#F59E0B' },
            ]
          : [
              { id: 'healthy', labelEn: 'Healthy Stock (>5)', labelBn: 'পর্যাপ্ত স্টক (>৫)', value: inStock, color: '#10B981' },
              { id: 'low', labelEn: 'Low Stock (1–5)', labelBn: 'স্বল্প স্টক (১–৫)', value: lowStock, color: '#F59E0B' },
              { id: 'out', labelEn: 'Out of Stock (0)', labelBn: 'স্টক শূন্য', value: outStock, color: '#EF4444' },
            ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-stock-bar`,
        'Top Products Stock Quantity',
        'শীর্ষ প্রোডাক্ট স্টক পরিমাণ',
        'count',
        'name',
        stockBarData,
        [{ key: 'stock', labelEn: 'Available Units', labelBn: 'স্টক ইউনিট', color: '#10B981' }],
        2
      ),
    ];
  }

  // =========================================================================
  // 9. B2B SOURCING (privateMarketplace, importedProducts, myPermissions)
  // =========================================================================
  if (tab === 'privateMarketplace' || tab === 'importedProducts' || tab === 'myPermissions') {
    const approvedPerms = permissions.filter((p) => String(p.status || '').toUpperCase() === 'APPROVED').length;
    const pendingPerms = permissions.filter((p) => String(p.status || '').toUpperCase() === 'PENDING').length;
    const rejectedPerms = permissions.filter((p) => ['REJECTED', 'REVOKED'].includes(String(p.status || '').toUpperCase())).length;

    const catMap = new Map<string, number>();
    for (const p of mpCatalog) {
      const c = String(p.category || 'General');
      catMap.set(c, (catMap.get(c) || 0) + 1);
    }

    const marginBarData = mpCatalog.slice(0, 7).map((p) => {
      const cost = num(p.wholesalePriceBdt || p.costBdt);
      const sell = num(p.suggestedRetailBdt || p.priceBdt || cost * 1.25);
      return {
        name: truncateLabel(lang === 'bn' ? p.titleBn || p.title : p.title, 13),
        wholesale: Math.round(cost),
        retail: Math.round(sell),
      };
    });

    return [
      makePieSpec(
        `reseller-${tab}-perms-pie`,
        'B2B Reselling Permissions',
        'বিটুবি রিসেলিং পারমিশন',
        'Requests',
        'পারমিশন',
        'count',
        [
          { id: 'approved', labelEn: 'Approved', labelBn: 'অনুমোদিত', value: approvedPerms, color: '#10B981' },
          { id: 'pending', labelEn: 'Pending Review', labelBn: 'অপেক্ষমাণ', value: pendingPerms, color: '#F59E0B' },
          { id: 'rejected', labelEn: 'Rejected / Revoked', labelBn: 'বাতিল', value: rejectedPerms, color: '#EF4444' },
        ],
        lang
      ),
      makePieSpec(
        `reseller-${tab}-catalog-cat-pie`,
        'B2B Catalog by Category',
        'বিটুবি ক্যাটালগ ক্যাটাগরি',
        'B2B Items',
        'বিটুবি পণ্য',
        'count',
        Array.from(catMap.entries()).map(([cat, val], idx) => ({
          id: cat,
          labelEn: cat,
          labelBn: cat,
          value: val,
          color: CHART_COLORS[idx % (CHART_COLORS.length - 1)],
        })),
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-margin-bar`,
        'Wholesale Cost vs Retail Selling Price (৳)',
        'পাইকারি মূল্য বনাম খুচরা বিক্রয়মূল্য (৳)',
        'bdt',
        'name',
        marginBarData,
        [
          { key: 'wholesale', labelEn: 'Wholesale Cost', labelBn: 'পাইকারি মূল্য', color: '#64748B' },
          { key: 'retail', labelEn: 'Suggested Retail', labelBn: 'বিক্রয়মূল্য', color: '#4F46E5' },
        ],
        2
      ),
    ];
  }

  // =========================================================================
  // 10. DROP SHIPPER, SUPPLIERS, DEALERS & PARTNERS
  // =========================================================================
  if (
    tab === 'dropSuppliers' ||
    tab === 'dropOnStock' ||
    tab === 'dropDealers' ||
    tab.startsWith('partners')
  ) {
    const activeSuppliers = suppliers.filter((s) => String(s.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;
    const inactiveSuppliers = Math.max(0, suppliers.length - activeSuppliers);
    const activeDealers = dealers.filter((d) => String(d.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;

    const entityData =
      tab === 'dropDealers' && dealers.length > 0
        ? dealers.slice(0, 7).map((d) => ({
            name: truncateLabel(d.name || d.companyName || 'Dealer', 13),
            total: Math.round(num(d.totalPurchaseBdt || d.totalDueBdt || d.creditLimitBdt)),
          }))
        : suppliers.length > 0
        ? suppliers.slice(0, 7).map((s) => ({
            name: truncateLabel(s.name || s.companyName || 'Supplier', 13),
            total: Math.round(num(s.totalPurchasedBdt || s.totalPayableBdt || products.filter((p) => String(p.supplierId) === String(s.id)).length)),
          }))
        : products.slice(0, 7).map((p) => ({
            name: truncateLabel(p.titleBn || p.title || 'SKU', 13),
            total: num(p.stockQuantity),
          }));

    return [
      makePieSpec(
        `reseller-${tab}-network-pie`,
        'Sourcing & Partner Ecosystem',
        'সাপ্লায়ার, ডিলার ও পার্টনার অনুপাত',
        'Entities',
        'মোট পার্টনার',
        'count',
        [
          { id: 'suppliers', labelEn: 'Active Suppliers', labelBn: 'সক্রিয় সাপ্লায়ার', value: activeSuppliers, color: '#10B981' },
          { id: 'inactive-sup', labelEn: 'Inactive Suppliers', labelBn: 'নিষ্ক্রিয় সাপ্লায়ার', value: inactiveSuppliers, color: '#64748B' },
          { id: 'dealers', labelEn: 'Dealers', labelBn: 'ডিলারস', value: activeDealers, color: '#0EA5E9' },
          { id: 'partners', labelEn: 'Business Partners', labelBn: 'বিজনেস পার্টনার', value: (input.partnersList || []).length, color: '#8B5CF6' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-volume-bar`,
        tab === 'dropOnStock' ? 'Own On-Stock Units by Product' : 'Supplier & Dealer Activity Overview',
        tab === 'dropOnStock' ? 'নিজস্ব অন-স্টক প্রোডাক্ট ইউনিট' : 'সাপ্লায়ার ও ডিলার পারফরম্যান্স',
        'count',
        'name',
        entityData,
        [{ key: 'total', labelEn: 'Volume / Units', labelBn: 'পরিমাণ / ইউনিট', color: '#F59E0B' }]
      ),
    ];
  }

  // =========================================================================
  // 11. CATEGORIES & BRANDS
  // =========================================================================
  if (tab === 'categoriesBrands' || tab === 'categories' || tab === 'brands') {
    const catCounts = new Map<string, number>();
    const brandCounts = new Map<string, number>();
    for (const p of products) {
      const cat = String(p.category || 'General');
      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
      const br = String(p.brand || store?.name || 'Generic');
      brandCounts.set(br, (brandCounts.get(br) || 0) + 1);
    }

    const brandBar = Array.from(brandCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([name, count]) => ({ name: truncateLabel(name, 14), count }));

    return [
      makePieSpec(
        `reseller-${tab}-cat-pie`,
        'Products by Category',
        'ক্যাটাগরি অনুযায়ী প্রোডাক্ট বিভাজন',
        'Products',
        'মোট প্রোডাক্ট',
        'count',
        Array.from(catCounts.entries()).map(([cat, count], idx) => ({
          id: cat,
          labelEn: cat,
          labelBn: cat,
          value: count,
          color: CHART_COLORS[idx % (CHART_COLORS.length - 1)],
        })),
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-brand-bar`,
        'Brand Catalog Distribution',
        'ব্র্যান্ড অনুযায়ী প্রোডাক্ট সংখ্যা',
        'count',
        'name',
        brandBar.length > 0
          ? brandBar
          : brands.slice(0, 6).map((b) => ({ name: truncateLabel(b.name || 'Brand', 14), count: 1 })),
        [{ key: 'count', labelEn: 'Products', labelBn: 'প্রোডাক্ট সংখ্যা', color: '#EC4899' }]
      ),
    ];
  }

  // =========================================================================
  // 12. USERS: CUSTOMERS, REVIEWS, IP ADDRESS, BLOCK LIST
  // =========================================================================
  if (tab === 'customers' || tab === 'customerReviews' || tab === 'ipAddress' || tab === 'blockList') {
    if (tab === 'customerReviews') {
      const ratingBuckets = [5, 4, 3, 2, 1].map((stars) => ({
        id: `star-${stars}`,
        labelEn: `${stars} Stars`,
        labelBn: `${stars} স্টার`,
        value: storeReviews.filter((r) => Math.round(num(r.rating)) === stars).length,
      }));
      const statusBar = [
        { status: lang === 'bn' ? 'অনুমোদিত' : 'Approved', count: storeReviews.filter((r) => r.status === 'APPROVED').length },
        { status: lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending', count: storeReviews.filter((r) => r.status === 'PENDING').length },
        { status: lang === 'bn' ? 'বাতিল' : 'Rejected', count: storeReviews.filter((r) => r.status === 'REJECTED').length },
      ];
      return [
        makePieSpec(
          'reseller-reviews-rating-pie',
          'Customer Ratings Share',
          'কাস্টমার রেটিং অনুপাত',
          'Reviews',
          'মোট রিভিউ',
          'count',
          ratingBuckets,
          lang
        ),
        makeGraphSpec(
          'bar',
          'reseller-reviews-moderation-bar',
          'Review Moderation Breakdown',
          'রিভিউ মডারেশন অবস্থা',
          'count',
          'status',
          statusBar,
          [{ key: 'count', labelEn: 'Reviews', labelBn: 'রিভিউ সংখ্যা', color: '#4F46E5' }]
        ),
      ];
    }

    if (tab === 'ipAddress' || tab === 'blockList') {
      const blockedCount = num(input.blockedIpsCount);
      const uniqueIps = new Set(visitorLogs.map((v) => v.ip).filter(Boolean)).size;
      const topIps = Object.entries(
        visitorLogs.reduce((acc: Record<string, number>, v) => {
          const ip = String(v.ip || '103.x');
          acc[ip] = (acc[ip] || 0) + 1;
          return acc;
        }, {})
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([ip, visits]) => ({ ip: truncateLabel(ip, 15), visits }));

      return [
        makePieSpec(
          `reseller-${tab}-security-pie`,
          'Visitor IP Security Status',
          'ভিজিটর ও ব্লকড আইপি স্ট্যাটাস',
          'IPs',
          'মোট আইপি',
          'count',
          [
            { id: 'unique', labelEn: 'Active Visitor IPs', labelBn: 'সক্রিয় ভিজিটর আইপি', value: uniqueIps, color: '#10B981' },
            { id: 'blocked', labelEn: 'Blocked IPs', labelBn: 'ব্লকড আইপি', value: blockedCount, color: '#EF4444' },
          ],
          lang
        ),
        makeGraphSpec(
          'bar',
          `reseller-${tab}-visits-bar`,
          'Top Visitor IP Activity',
          'শীর্ষ ভিজিটর আইপি অ্যাক্টিভিটি',
          'count',
          'ip',
          topIps,
          [{ key: 'visits', labelEn: 'Visits', labelBn: 'ভিজিট', color: '#6366F1' }]
        ),
      ];
    }

    // CUSTOMERS
    const segCounts = { HIGH_VALUE: 0, FREQUENT: 0, REPEAT: 0, NEW: 0, AT_RISK: 0 };
    for (const c of customerDirectory) {
      const seg = classifyCustomerSegment({
        totalOrders: num(c.totalOrders),
        deliveredOrders: num(c.deliveredOrders ?? c.totalOrders),
        totalConfirmedSpend: num(c.completedSpendBdt || c.grossSpendBdt),
        lastOrderDate: c.lastOrderDate || null,
      });
      if (seg === 'HIGH_VALUE') segCounts.HIGH_VALUE += 1;
      else if (seg === 'FREQUENT') segCounts.FREQUENT += 1;
      else if (seg === 'REPEAT') segCounts.REPEAT += 1;
      else if (seg === 'NEW') segCounts.NEW += 1;
      else segCounts.AT_RISK += 1;
    }
    const topCustomersBar = customerDirectory
      .slice()
      .sort((a, b) => num(b.grossSpendBdt || b.completedSpendBdt) - num(a.grossSpendBdt || a.completedSpendBdt))
      .slice(0, 8)
      .map((c) => ({
        name: truncateLabel(c.name || c.phone || 'Customer', 13),
        spend: Math.round(num(c.grossSpendBdt || c.completedSpendBdt)),
      }));

    return [
      makePieSpec(
        'reseller-customers-segment-pie',
        'Customer Segment Breakdown',
        'কাস্টমার সেগমেন্ট বিভাজন',
        'Customers',
        'মোট কাস্টমার',
        'count',
        [
          { id: 'vip', labelEn: 'High-Value VIP', labelBn: 'হাই-ভ্যালু কাস্টমার', value: segCounts.HIGH_VALUE, color: '#8B5CF6' },
          { id: 'freq', labelEn: 'Frequent Buyers', labelBn: 'নিয়মিত (Frequent)', value: segCounts.FREQUENT, color: '#4F46E5' },
          { id: 'repeat', labelEn: 'Repeat Buyers', labelBn: 'রিপিট ক্রেতা', value: segCounts.REPEAT, color: '#10B981' },
          { id: 'new', labelEn: 'New Buyers', labelBn: 'নতুন ক্রেতা', value: segCounts.NEW, color: '#0EA5E9' },
          { id: 'risk', labelEn: 'At-Risk / Inactive', labelBn: 'নিষ্ক্রিয় ঝুঁকি', value: segCounts.AT_RISK, color: '#F59E0B' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-customers-spend-bar',
        'Top Customers by Total Spend (৳)',
        'সর্বোচ্চ ক্রয়কারী কাস্টমার (৳)',
        'bdt',
        'name',
        topCustomersBar,
        [{ key: 'spend', labelEn: 'Total Spend (৳)', labelBn: 'মোট ক্রয় (৳)', color: '#4F46E5' }]
      ),
    ];
  }

  // =========================================================================
  // 13. HR & STAFF (hrStaff, hrRoles)
  // =========================================================================
  if (tab === 'hrStaff' || tab === 'hrRoles') {
    const staffList = Array.isArray(input.hrStaffData?.staff) ? input.hrStaffData.staff : [];
    const roleCounts = new Map<string, number>();
    for (const s of staffList) {
      const r = String(s.storeRole || 'EMPLOYEE').toUpperCase();
      roleCounts.set(r, (roleCounts.get(r) || 0) + 1);
    }

    const moduleCoverageData = RESELLER_RBAC_MODULES.map((m) => ({
      module: truncateLabel(lang === 'bn' ? m.labelBn : m.labelEn, 13),
      actions: Array.isArray(m.features) ? m.features.length : 0,
    }));

    return [
      makePieSpec(
        `reseller-${tab}-roles-pie`,
        'Store Staff Role Distribution',
        'স্টাফ রোল অনুপাত',
        'Staff',
        'মোট স্টাফ',
        'count',
        Array.from(roleCounts.entries()).map(([role, count], idx) => ({
          id: role,
          labelEn: role,
          labelBn: role,
          value: count,
          color: CHART_COLORS[idx % (CHART_COLORS.length - 1)],
        })),
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-rbac-bar`,
        'RBAC Module Permission Matrix',
        'রোল মডিউল পারমিশন সংখ্যা',
        'count',
        'module',
        moduleCoverageData,
        [{ key: 'actions', labelEn: 'Action Controls', labelBn: 'অ্যাকশন কন্ট্রোল', color: '#E11D48' }]
      ),
    ];
  }

  // =========================================================================
  // 14. REPORTS: PROFIT ANALYTICS & SALES DASHBOARD
  // =========================================================================
  if (tab === 'profitAnalytics' || tab === 'sales') {
    const catRevenue = new Map<string, number>();
    for (const ord of orders) {
      if (String(ord?.orderStatus || '').toUpperCase() === 'CANCELLED') continue;
      for (const it of parseOrderItems(ord)) {
        const matchedProd = products.find((p) => String(p.id) === String(it.productId));
        const cat = String(matchedProd?.category || 'General');
        const qty = Math.max(1, num(it.quantity ?? it.qty ?? 1));
        const unitPrice = num(it.unitPriceBdt ?? it.retailPriceBdt ?? it.priceBdt ?? it.price);
        const lineTotal = num(it.lineTotalBdt ?? it.totalBdt ?? it.total) || unitPrice * qty;
        catRevenue.set(cat, (catRevenue.get(cat) || 0) + lineTotal);
      }
    }

    return [
      makeGraphSpec(
        'composed',
        `reseller-${tab}-profit-trend`,
        'Gross Revenue vs Net Profit Trend (৳)',
        'মোট বিক্রয় বনাম নিট প্রফিট ট্রেন্ড (৳)',
        'bdt',
        'date',
        dailyOrders,
        [
          { key: 'completedRevenue', labelEn: 'Completed Sales (৳)', labelBn: 'সম্পন্ন বিক্রয় (৳)', color: '#4F46E5', type: 'area' },
          { key: 'profit', labelEn: 'Net Profit (৳)', labelBn: 'নিট প্রফিট (৳)', color: '#10B981', type: 'bar' },
        ],
        2
      ),
      makePieSpec(
        `reseller-${tab}-category-pie`,
        'Revenue by Category',
        'ক্যাটাগরি অনুযায়ী বিক্রয় আয়',
        'Sales',
        'ক্যাটাগরি আয়',
        'bdt',
        Array.from(catRevenue.entries()).map(([cat, val], idx) => ({
          id: cat,
          labelEn: cat,
          labelBn: cat,
          value: Math.round(val),
          color: CHART_COLORS[idx % (CHART_COLORS.length - 1)],
        })),
        lang
      ),
      makePieSpec(
        `reseller-${tab}-payment-pie`,
        'Revenue by Payment Channel',
        'পেমেন্ট চ্যানেল অনুযায়ী বিক্রয়',
        'Payments',
        'মোট পেমেন্ট',
        'bdt',
        buildPaymentMethodSlices(orders),
        lang
      ),
    ];
  }

  // =========================================================================
  // 15. COURIER, DELIVERY ZONES, SHIPMENT AUDIT & FRAUD CHECKER
  // =========================================================================
  if (
    tab === 'courierIntegration' ||
    tab === 'deliveryZones' ||
    tab === 'shipmentAudit' ||
    tab === 'fraudChecker'
  ) {
    const insideDhaka = orders.filter((o) => String(o.cityZone || '').toUpperCase().includes('INSIDE')).length;
    const outsideDhaka = Math.max(0, orders.length - insideDhaka);

    const partnerCounts = new Map<string, number>();
    for (const o of orders) {
      const partner = String(o.courierPartner || 'Unassigned');
      partnerCounts.set(partner, (partnerCounts.get(partner) || 0) + 1);
    }

    const courierBar = Array.from(partnerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([partner, count]) => ({ partner: truncateLabel(partner, 14), count }));

    return [
      makePieSpec(
        `reseller-${tab}-delivery-pie`,
        'Courier Delivery vs Return Outcome',
        'কুরিয়ার ডেলিভারি বনাম রিটার্ন অনুপাত',
        'Parcels',
        'মোট পার্সেল',
        'count',
        buildOrderStatusSlices(orders),
        lang
      ),
      makePieSpec(
        `reseller-${tab}-zone-pie`,
        'Delivery Zone Distribution',
        'ডেলিভারি জোন বিভাজন',
        'Orders',
        'ডেলিভারি জোন',
        'count',
        [
          { id: 'inside', labelEn: 'Inside Dhaka', labelBn: 'ঢাকার ভেতরে', value: insideDhaka, color: '#10B981' },
          { id: 'outside', labelEn: 'Outside Dhaka', labelBn: 'ঢাকার বাইরে', value: outsideDhaka, color: '#4F46E5' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-partner-bar`,
        courierIntegrations.length > 0 ? 'Dispatches by Courier Partner' : 'Delivery Zone Fee Overview (৳)',
        courierIntegrations.length > 0 ? 'কুরিয়ার পার্টনার অনুযায়ী ডিসপ্যাচ' : 'ডেলিভারি জোন চার্জ ও কাভারেজ',
        courierIntegrations.length > 0 ? 'count' : 'bdt',
        'label',
        courierIntegrations.length > 0
          ? courierBar.map((c) => ({ label: c.partner, val: c.count }))
          : deliveryZones.slice(0, 7).map((z) => ({
              label: truncateLabel(lang === 'bn' ? z.labelBn : z.labelEn, 13),
              val: num(z.chargeBdt),
            })),
        [{ key: 'val', labelEn: courierIntegrations.length > 0 ? 'Shipments' : 'Fee (৳)', labelBn: courierIntegrations.length > 0 ? 'পার্সেল' : 'চার্জ (৳)', color: '#F97316' }],
        2
      ),
    ];
  }

  // =========================================================================
  // 16. SMS, WHATSAPP AUTOMATION, TELEGRAM, GMAIL, MESSAGES
  // =========================================================================
  if (
    tab === 'smsAlert' ||
    tab === 'whatsappAutomation' ||
    tab === 'telegramBot' ||
    tab === 'gmailAlert' ||
    tab === 'messages'
  ) {
    const auto = input.automationState || {};
    const msgLogs = Array.isArray(auto.messageLogs) ? auto.messageLogs : [];
    const waEnabled = auto.whatsapp?.enabled ? 1 : 0;
    const tgEnabled = auto.telegram?.enabled ? 1 : 0;
    const gmEnabled = auto.gmail?.enabled ? 1 : 0;
    const smsEnabled = auto.sms?.enabled ? 1 : 0;

    return [
      makePieSpec(
        `reseller-${tab}-channels-pie`,
        'Messaging & Bot Channel Status',
        'অটোমেশন ও মেসেজিং চ্যানেল অবস্থা',
        'Channels',
        'অটোমেশন চ্যানেল',
        'count',
        [
          { id: 'wa', labelEn: 'WhatsApp Alerts', labelBn: 'হোয়াটসঅ্যাপ অটোমেশন', value: waEnabled + msgLogs.filter((m: any) => m.channel === 'WHATSAPP').length, color: '#10B981' },
          { id: 'tg', labelEn: 'Telegram Bot', labelBn: 'টেলিগ্রাম বট', value: tgEnabled + msgLogs.filter((m: any) => m.channel === 'TELEGRAM').length, color: '#0EA5E9' },
          { id: 'gm', labelEn: 'Gmail Alerts', labelBn: 'জিমেইল এলার্ট', value: gmEnabled + msgLogs.filter((m: any) => m.channel === 'GMAIL').length, color: '#EF4444' },
          { id: 'sms', labelEn: 'SMS Alerts', labelBn: 'এসএমএস এলার্ট', value: smsEnabled + msgLogs.filter((m: any) => m.channel === 'SMS').length, color: '#8B5CF6' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-balance-bar`,
        'Channel Activity & Trigger Readiness',
        'চ্যানেল অ্যাক্টিভিটি ও মেসেজ লগ',
        'count',
        'channel',
        [
          { channel: 'WhatsApp', count: msgLogs.filter((m: any) => m.channel === 'WHATSAPP').length || waEnabled },
          { channel: 'Telegram', count: msgLogs.filter((m: any) => m.channel === 'TELEGRAM').length || tgEnabled },
          { channel: 'Gmail', count: msgLogs.filter((m: any) => m.channel === 'GMAIL').length || gmEnabled },
          { channel: 'SMS', count: msgLogs.filter((m: any) => m.channel === 'SMS').length || smsEnabled },
        ],
        [{ key: 'count', labelEn: 'Events / Active', labelBn: 'মেসেজ / সক্রিয়', color: '#EC4899' }]
      ),
    ];
  }

  // =========================================================================
  // 17. ACCOUNTING (Overview, Spends, Incomes, Partners, Investments)
  // =========================================================================
  if (
    tab === 'accountingOverview' ||
    tab === 'accountingSpends' ||
    tab === 'accountingIncomes' ||
    tab === 'accountingPartners' ||
    tab === 'accountingInvestments'
  ) {
    const acc = input.accountingSummary || {};
    const spends = Array.isArray(acc.spends) ? acc.spends : [];
    const incomes = Array.isArray(acc.incomes) ? acc.incomes : [];
    const investments = Array.isArray(acc.investments) ? acc.investments : [];

    const totalSpends = spends.reduce((s, i) => s + num(i.amount), 0);
    const totalIncomes =
      incomes.reduce((s, i) => s + num(i.amount), 0) +
      orders.filter((o) => String(o.orderStatus || '').toUpperCase() === 'DELIVERED').reduce((s, o) => s + num(o.totalAmountBdt), 0);
    const totalInvest = investments.reduce((s, i) => s + num(i.amount), 0);

    return [
      makePieSpec(
        `reseller-${tab}-mix-pie`,
        'Income, Spend & Investment Share',
        'আয়, খরচ ও বিনিয়োগ অনুপাত',
        'Cashflow',
        'মোট লেনদেন',
        'bdt',
        [
          { id: 'income', labelEn: 'Total Incomes', labelBn: 'মোট আয়', value: totalIncomes, color: '#10B981' },
          { id: 'spend', labelEn: 'Total Spends', labelBn: 'মোট খরচ', value: totalSpends, color: '#EF4444' },
          { id: 'invest', labelEn: 'Investments', labelBn: 'বিনিয়োগ', value: totalInvest, color: '#4F46E5' },
        ],
        lang
      ),
      makeGraphSpec(
        'composed',
        `reseller-${tab}-trend-graph`,
        'Delivered Sales vs Profit Cashflow (৳)',
        'আয় ও মুনাফার ক্যাশফ্লো ট্রেন্ড (৳)',
        'bdt',
        'date',
        dailyOrders,
        [
          { key: 'completedRevenue', labelEn: 'Income (৳)', labelBn: 'আয় (৳)', color: '#10B981', type: 'area' },
          { key: 'profit', labelEn: 'Net Margin (৳)', labelBn: 'নিট মুনাফা (৳)', color: '#4F46E5', type: 'bar' },
        ]
      ),
    ];
  }

  // =========================================================================
  // 18. PRODUCT LOSS & DAMAGE
  // =========================================================================
  if (tab.startsWith('lossDamage')) {
    const ld = input.lossDamageSummary || {};
    const lossVal = num(ld.lossValueBdt);
    const dmgVal = num(ld.damageValueBdt);
    const lossCnt = num(ld.lossCount);
    const dmgCnt = num(ld.damageCount);
    const records = Array.isArray(ld.records) ? ld.records : [];

    const barData =
      records.length > 0
        ? records.slice(0, 7).map((r: any) => ({
            name: truncateLabel(r.productTitle || r.sku || 'Product', 14),
            value: num(r.totalLossBdt || r.estimatedValueBdt || r.quantity),
          }))
        : products.slice(0, 6).map((p) => ({
            name: truncateLabel(p.titleBn || p.title || 'SKU', 14),
            value: num(p.stockQuantity),
          }));

    return [
      makePieSpec(
        `reseller-${tab}-split-pie`,
        'Product Loss vs Damage Ratio',
        'লস বনাম ড্যামেজ বিভাজন',
        'Incidents',
        'মোট ঘটনা',
        lossVal + dmgVal > 0 ? 'bdt' : 'count',
        lossVal + dmgVal > 0
          ? [
              { id: 'loss', labelEn: 'Lost Inventory Value', labelBn: 'হারানো পণ্য (Loss)', value: lossVal, color: '#EF4444' },
              { id: 'dmg', labelEn: 'Damaged Inventory Value', labelBn: 'ক্ষতিগ্রস্ত পণ্য (Damage)', value: dmgVal, color: '#F59E0B' },
            ]
          : [
              { id: 'loss', labelEn: 'Lost Units', labelBn: 'লস্ট ইউনিট', value: lossCnt, color: '#EF4444' },
              { id: 'dmg', labelEn: 'Damaged Units', labelBn: 'ড্যামেজ ইউনিট', value: dmgCnt, color: '#F59E0B' },
            ],
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-items-bar`,
        records.length > 0 ? 'Incident Value by Product (৳)' : 'Monitored Stock Levels by SKU',
        records.length > 0 ? 'প্রোডাক্ট অনুযায়ী লস/ড্যামেজ মূল্য (৳)' : 'মনিটরিংকৃত স্টক পরিমাণ',
        records.length > 0 ? 'bdt' : 'count',
        'name',
        barData,
        [{ key: 'value', labelEn: records.length > 0 ? 'Impact (৳)' : 'Stock Units', labelBn: records.length > 0 ? 'ক্ষতি (৳)' : 'স্টক ইউনিট', color: '#F43F5E' }]
      ),
    ];
  }

  // =========================================================================
  // 19. LANDING PAGES, SERVICES HUB, TUTORIALS, SUBSCRIPTION, PROFILE, NOTIFICATIONS
  // =========================================================================
  if (tab === 'landingPages') {
    const publishedLps = landingPages.filter((lp) => String(lp.status || '').toUpperCase() === 'PUBLISHED').length;
    const draftLps = Math.max(0, landingPages.length - publishedLps);
    const lpBar = landingPages.slice(0, 8).map((lp) => ({
      name: truncateLabel(lp.title || lp.slug || 'Page', 14),
      orders: orders.filter((o) => String(o.landingPageSlug || '') === String(lp.slug || '')).length,
    }));

    return [
      makePieSpec(
        'reseller-landing-pages-status-pie',
        'Landing Page Status',
        'ল্যান্ডিং পেজ স্ট্যাটাস বিভাজন',
        'Pages',
        'ল্যান্ডিং পেজ',
        'count',
        [
          { id: 'pub', labelEn: 'Published', labelBn: 'প্রকাশিত', value: publishedLps, color: '#10B981' },
          { id: 'draft', labelEn: 'Draft / Paused', labelBn: 'ড্রাফট / পজড', value: draftLps, color: '#F59E0B' },
        ],
        lang
      ),
      makeGraphSpec(
        'bar',
        'reseller-landing-pages-orders-bar',
        'Orders Captured per Landing Page',
        'প্রতি ল্যান্ডিং পেজে অর্ডার সংখ্যা',
        'count',
        'name',
        lpBar,
        [{ key: 'orders', labelEn: 'Orders', labelBn: 'অর্ডার সংখ্যা', color: '#E11D48' }]
      ),
    ];
  }

  if (tab === 'servicesHub' || tab === 'tutorials') {
    const svcOrders = Array.isArray(input.servicesOrders) ? input.servicesOrders : [];
    const tutorials = loadSyncedTutorials();
    const tutCatMap = new Map<string, number>();
    for (const tut of tutorials) {
      const cat = String(tut.category || 'General');
      tutCatMap.set(cat, (tutCatMap.get(cat) || 0) + 1);
    }

    return [
      makePieSpec(
        `reseller-${tab}-pie`,
        tab === 'servicesHub' ? 'Service Orders Status' : 'Tutorials by Topic',
        tab === 'servicesHub' ? 'সার্ভিস অর্ডার স্ট্যাটাস' : 'বিষয় অনুযায়ী টিউটোরিয়াল',
        tab === 'servicesHub' ? 'Requests' : 'Videos',
        tab === 'servicesHub' ? 'মোট অর্ডার' : 'ভিডিও গাইড',
        'count',
        tab === 'servicesHub'
          ? [
              { id: 'completed', labelEn: 'Completed', labelBn: 'সম্পন্ন', value: svcOrders.filter((s: any) => s.status === 'COMPLETED').length, color: '#10B981' },
              { id: 'active', labelEn: 'In Progress / Pending', labelBn: 'চলমান / অপেক্ষমাণ', value: svcOrders.filter((s: any) => s.status !== 'COMPLETED').length, color: '#4F46E5' },
            ]
          : Array.from(tutCatMap.entries()).map(([cat, count], idx) => ({
              id: cat,
              labelEn: cat,
              labelBn: cat,
              value: count,
              color: CHART_COLORS[idx % (CHART_COLORS.length - 1)],
            })),
        lang
      ),
      makeGraphSpec(
        'bar',
        `reseller-${tab}-bar`,
        tab === 'servicesHub' ? 'Store Readiness & Service Usage' : 'Training Library Coverage',
        tab === 'servicesHub' ? 'স্টোর সার্ভিস ও রিসোর্স সারাংশ' : 'টিউটোরিয়াল লাইব্রেরি কভারেজ',
        'count',
        'label',
        tab === 'servicesHub'
          ? [
              { label: lang === 'bn' ? 'ডোমেইন' : 'Domains', count: domains.length },
              { label: lang === 'bn' ? 'ল্যান্ডিং পেজ' : 'Landing Pages', count: landingPages.length },
              { label: lang === 'bn' ? 'সার্ভিস অর্ডার' : 'Service Orders', count: svcOrders.length },
              { label: lang === 'bn' ? 'প্রোডাক্ট' : 'Products', count: products.length },
            ]
          : Array.from(tutCatMap.entries()).map(([label, count]) => ({ label: truncateLabel(label, 14), count })),
        [{ key: 'count', labelEn: 'Count', labelBn: 'সংখ্যা', color: '#4F46E5' }]
      ),
    ];
  }

  // Fallback for remaining Settings / Notifications / Profile / Subscription tabs
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const readNotifs = Math.max(0, notifications.length - unreadNotifs);
  const planPrice = num(input.plan?.monthlyPriceBdt);

  return [
    makePieSpec(
      `reseller-${tab}-summary-pie`,
      tab === 'notifications' ? 'Notification Status Breakdown' : 'Store & Account Usage Share',
      tab === 'notifications' ? 'নোটিফিকেশন স্ট্যাটাস' : 'অ্যাকাউন্ট ও প্ল্যান ব্যবহারের অনুপাত',
      tab === 'notifications' ? 'Alerts' : 'Items',
      tab === 'notifications' ? 'নোটিফিকেশন' : 'অ্যাকাউন্ট সামগ্রী',
      'count',
      tab === 'notifications'
        ? [
            { id: 'unread', labelEn: 'Unread Alerts', labelBn: 'অপঠিত এলার্ট', value: unreadNotifs, color: '#4F46E5' },
            { id: 'read', labelEn: 'Read Alerts', labelBn: 'পঠিত এলার্ট', value: readNotifs, color: '#10B981' },
          ]
        : [
            { id: 'products', labelEn: 'Products', labelBn: 'প্রোডাক্টস', value: products.length, color: '#4F46E5' },
            { id: 'orders', labelEn: 'Orders', labelBn: 'অর্ডারস', value: orders.length, color: '#10B981' },
            { id: 'domains', labelEn: 'Domains', labelBn: 'ডোমেইনস', value: domains.length, color: '#0EA5E9' },
            { id: 'pages', labelEn: 'Landing Pages', labelBn: 'ল্যান্ডিং পেজ', value: landingPages.length, color: '#EC4899' },
          ],
      lang
    ),
    makeGraphSpec(
      'bar',
      `reseller-${tab}-usage-bar`,
      tab === 'subscription' ? 'Subscription Plan Comparison (৳/mo)' : 'Store Account Activity Metrics',
      tab === 'subscription' ? 'সাবস্ক্রিপশন প্ল্যান তুলনা (৳/মাস)' : 'স্টোর অ্যাকাউন্ট কার্যক্রম গ্রাফ',
      tab === 'subscription' ? 'bdt' : 'count',
      'label',
      tab === 'subscription' && Array.isArray(input.allPlans) && input.allPlans.length > 0
        ? input.allPlans.map((p: any) => ({
            label: truncateLabel(p.nameEn || p.code || 'Plan', 13),
            val: num(p.monthlyPriceBdt),
          }))
        : [
            { label: lang === 'bn' ? 'অর্ডার' : 'Orders', val: orders.length },
            { label: lang === 'bn' ? 'প্রোডাক্ট' : 'Products', val: products.length },
            { label: lang === 'bn' ? 'কাস্টমার' : 'Customers', val: customerDirectory.length },
            { label: lang === 'bn' ? 'প্ল্যান ফি' : 'Plan Value', val: planPrice || (user?.isActive ? 1 : 0) },
          ],
      [
        {
          key: 'val',
          labelEn: tab === 'subscription' ? 'Monthly Price (৳)' : 'Activity Count',
          labelBn: tab === 'subscription' ? 'মাসিক ফি (৳)' : 'সংখ্যা',
          color: '#6366F1',
        },
      ]
    ),
  ];
}
