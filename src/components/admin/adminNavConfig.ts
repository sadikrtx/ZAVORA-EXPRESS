export type AdminTabKey =
  | 'OVERVIEW'
  | 'USER_MANAGEMENT'
  | 'SUPPLIER_MANAGEMENT'
  | 'DEALER_MANAGEMENT'
  | 'PRODUCT_LOSS_DAMAGE'
  | 'TUTORIALS'
  | 'SELLER_APPLICATIONS'
  | 'RESELLER_APPLICATIONS'
  | 'RESELLERS'
  | 'RESELLER_PERFORMANCE'
  | 'ORDERS'
  | 'LEADERBOARD'
  | 'STORES'
  | 'CUSTOM_DOMAINS'
  | 'PRODUCTS'
  | 'MARKETPLACE_LISTINGS'
  | 'MARKETPLACE_CATALOG'
  | 'CATEGORIES'
  | 'BRANDS'
  | 'SOURCES'
  | 'PERMISSIONS'
  | 'PLANS'
  | 'FEATURES'
  | 'FINANCE'
  | 'WITHDRAWALS'
  | 'PASSIVE_INCOME'
  | 'SUPPORT_SERVICES'
  | 'INTEGRATIONS'
  | 'PACKAGES_PAYMENT'
  | 'BRAND_POLICIES_CLEANUP'
  | 'NOTIFICATIONS'
  | 'REPORTS'
  | 'STAFF'
  | 'AUDIT_LOGS'
  | 'SERVICES_HUB'
  | 'LANDING_PAGE_TEMPLATES'
  | 'THEME_DESIGN'
  | 'THEME_PERMISSIONS'
  | 'TRACK_YOUR_ORDER_PERMISSIONS'
  | 'FOOTER_CMS'
  | 'SETTINGS';

export const ADMIN_TAB_SLUGS: Record<AdminTabKey, string> = {
  OVERVIEW: 'overview',
  REPORTS: 'analytics',
  USER_MANAGEMENT: 'users',
  SELLER_APPLICATIONS: 'seller-applications',
  RESELLER_APPLICATIONS: 'reseller-applications',
  RESELLERS: 'sellers-resellers',
  RESELLER_PERFORMANCE: 'reseller-performance',
  STORES: 'stores',
  PRODUCTS: 'products',
  MARKETPLACE_LISTINGS: 'marketplace-listings',
  MARKETPLACE_CATALOG: 'marketplace-catalog',
  CATEGORIES: 'categories',
  BRANDS: 'brands',
  ORDERS: 'orders',
  PRODUCT_LOSS_DAMAGE: 'refunds-disputes',
  WITHDRAWALS: 'payments',
  FINANCE: 'finance',
  PASSIVE_INCOME: 'passive-income',
  PLANS: 'packages-commission',
  PACKAGES_PAYMENT: 'packages-payment',
  SUPPORT_SERVICES: 'support-services',
  INTEGRATIONS: 'integrations',
  SOURCES: 'sync-jobs',
  PERMISSIONS: 'permission-requests',
  SERVICES_HUB: 'services-hub',
  FOOTER_CMS: 'marketplace-design',
  THEME_DESIGN: 'store-themes',
  LANDING_PAGE_TEMPLATES: 'landing-templates',
  THEME_PERMISSIONS: 'theme-track-rules',
  TRACK_YOUR_ORDER_PERMISSIONS: 'track-order-rules',
  CUSTOM_DOMAINS: 'custom-domains',
  STAFF: 'staff-roles',
  AUDIT_LOGS: 'audit-logs',
  FEATURES: 'system-health',
  BRAND_POLICIES_CLEANUP: 'brand-policies',
  TUTORIALS: 'tutorials',
  NOTIFICATIONS: 'notifications',
  LEADERBOARD: 'leaderboard',
  SUPPLIER_MANAGEMENT: 'suppliers',
  DEALER_MANAGEMENT: 'dealers',
  SETTINGS: 'settings',
};

const SLUG_TO_TAB = new Map<string, AdminTabKey>(
  (Object.entries(ADMIN_TAB_SLUGS) as Array<[AdminTabKey, string]>).map(([tab, slug]) => [slug, tab])
);

export const ADMIN_TAB_LABELS_BN: Record<AdminTabKey, string> = {
  OVERVIEW: 'ড্যাশবোর্ড ওভারভিউ',
  REPORTS: 'অ্যানালিটিক্স ও রিপোর্ট',
  USER_MANAGEMENT: 'ব্যবহারকারী তালিকা',
  SELLER_APPLICATIONS: 'সেলার আবেদন',
  RESELLER_APPLICATIONS: 'রিসেলার আবেদন',
  RESELLERS: 'সেলার ও রিসেলার তালিকা',
  RESELLER_PERFORMANCE: 'বিক্রেতা পারফরম্যান্স',
  STORES: 'স্টোরসমূহ',
  PRODUCTS: 'পণ্য তালিকা',
  MARKETPLACE_LISTINGS: 'মার্কেটপ্লেস লিস্টিং',
  MARKETPLACE_CATALOG: 'ক্যাটাগরি ও ক্যাটালগ',
  CATEGORIES: 'ক্যাটাগরি তালিকা',
  BRANDS: 'ব্র্যান্ড তালিকা',
  ORDERS: 'সব অর্ডার',
  PRODUCT_LOSS_DAMAGE: 'রিফান্ড ও ডিসপুট',
  WITHDRAWALS: 'উত্তোলন',
  FINANCE: 'আর্থিক হিসাব',
  PASSIVE_INCOME: 'প্যাসিভ ইনকাম',
  PLANS: 'প্যাকেজ ও কমিশন',
  PACKAGES_PAYMENT: 'প্যাকেজ ও পেমেন্ট যাচাই',
  SUPPORT_SERVICES: 'সাপোর্ট ও সার্ভিস',
  INTEGRATIONS: 'ইন্টিগ্রেশন ও সিঙ্ক',
  SOURCES: 'ইন্টিগ্রেশন সিঙ্ক',
  PERMISSIONS: 'পারমিশন অনুরোধ',
  SERVICES_HUB: 'সার্ভিস হাব',
  FOOTER_CMS: 'মার্কেটপ্লেস ডিজাইন',
  THEME_DESIGN: 'স্টোর থিম ও ভিলা',
  LANDING_PAGE_TEMPLATES: 'ল্যান্ডিং পেজ টেমপ্লেট',
  THEME_PERMISSIONS: 'থিম পারমিশন নিয়ম',
  TRACK_YOUR_ORDER_PERMISSIONS: 'অর্ডার ট্র্যাক পারমিশন',
  CUSTOM_DOMAINS: 'কাস্টম ডোমেইন অনুরোধ',
  STAFF: 'স্টাফ ও ভূমিকা',
  AUDIT_LOGS: 'নিরাপত্তা ও অডিট লগ',
  FEATURES: 'ফিচার ফ্ল্যাগ ও হেলথ',
  BRAND_POLICIES_CLEANUP: 'ব্র্যান্ড ও নীতিমালা',
  TUTORIALS: 'টিউটোরিয়াল',
  NOTIFICATIONS: 'বিজ্ঞপ্তি কেন্দ্র',
  LEADERBOARD: 'শীর্ষ বিক্রেতা',
  SUPPLIER_MANAGEMENT: 'সাপ্লায়ার ব্যবস্থাপনা',
  DEALER_MANAGEMENT: 'ডিলার ব্যবস্থাপনা',
  SETTINGS: 'সেটিংস ও নিরাপত্তা',
};

export function parseAdminTabFromPath(pathname: string): AdminTabKey {
  const clean = String(pathname || '/admin').replace(/\/+$/, '');
  if (/^\/admin\/products\/[^/]+\/performance/i.test(clean)) return 'PRODUCTS';
  if (/^\/admin\/resellers\/[^/]+\/performance/i.test(clean)) return 'RESELLER_PERFORMANCE';
  if (clean === '/admin' || clean === '/admin/overview') return 'OVERVIEW';
  const match = clean.match(/^\/admin\/([^/]+)/i);
  if (!match) return 'OVERVIEW';
  const slug = match[1].toLowerCase();
  return SLUG_TO_TAB.get(slug) || 'OVERVIEW';
}

export function getAdminTabPath(tab: AdminTabKey): string {
  const slug = ADMIN_TAB_SLUGS[tab] || 'overview';
  return slug === 'overview' ? '/admin' : `/admin/${slug}`;
}

export function getHumanPlanLabelBn(planId: string | null | undefined): string {
  const raw = String(planId || '').toLowerCase();
  if (!raw || raw === 'plan_free' || raw === 'free') return 'ফ্রি প্ল্যান';
  if (raw === 'plan_starter' || raw === 'starter') return 'স্টার্টার প্ল্যান';
  if (raw === 'plan_pro' || raw === 'pro') return 'প্রো প্ল্যান';
  if (raw === 'plan_vip' || raw === 'vip') return 'ভিআইপি প্ল্যান';
  return 'প্ল্যান';
}

export function getHumanOrderStatusBn(status: string | null | undefined): string {
  const s = String(status || '').toUpperCase();
  switch (s) {
    case 'PENDING':
      return 'অপেক্ষমাণ';
    case 'CONFIRMED':
      return 'নিশ্চিত';
    case 'PROCESSING':
      return 'প্রক্রিয়াধীন';
    case 'SHIPPED':
    case 'IN_TRANSIT':
      return 'পাঠানো হয়েছে';
    case 'DELIVERED':
    case 'COMPLETED':
      return 'ডেলিভার্ড';
    case 'CANCELLED':
    case 'CANCELED':
      return 'বাতিল';
    case 'RETURNED':
      return 'ফেরত';
    default:
      return 'অজানা';
  }
}

export function formatBnDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBnMoney(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `৳${safe.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}
