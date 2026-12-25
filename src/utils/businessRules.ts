// Pure, decoupled business logic for KenaX Reseller Hub
// Tested via node:test in src/utils/businessRules.test.ts

export type LanguageCode = 'bn' | 'en';

export type AppRole = 'customer' | 'seller' | 'reseller' | 'admin';

export const CANONICAL_APP_ROLES: AppRole[] = ['customer', 'seller', 'reseller', 'admin'];

const LEGACY_ADMIN_ROLES = new Set([
  'ADMIN',
  'SUPER_ADMIN',
  'ADMINISTRATOR',
  'MANAGER',
  'MODERATOR',
  'EMPLOYEE',
  'CUSTOMER_SUPPORT',
  'FINANCE_VIEWER',
  'READ_ONLY_AUDITOR',
  'SUB_ADMIN',
  'SUPPORT_STAFF',
  'FINANCE_STAFF',
  'OPERATIONS_STAFF',
]);

export function normalizeAppRole(rawRole?: string | null): AppRole {
  const cleaned = String(rawRole || '').trim();
  if (!cleaned) return 'customer';
  const upper = cleaned.toUpperCase();
  if (upper === 'ADMIN' || LEGACY_ADMIN_ROLES.has(upper)) return 'admin';
  if (upper === 'SELLER') return 'seller';
  if (upper === 'RESELLER') return 'reseller';
  return 'customer';
}

export function getRoleBadgeBn(rawRole?: string | null): string {
  const role = normalizeAppRole(rawRole);
  if (role === 'admin') return 'অ্যাডমিন';
  if (role === 'seller') return 'সেলার';
  if (role === 'reseller') return 'রিসেলার';
  return 'কাস্টমার';
}

export function getRoleDashboardRoute(rawRole?: string | null): string {
  const role = normalizeAppRole(rawRole);
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  if (role === 'reseller') return '/reseller';
  return '/';
}

export const DEMO_LOCKED_VENDOR_UIDS = new Set(['usr_reseller_dhaka']);
export const DEMO_LOCKED_VENDOR_EMAILS = new Set([
  'reseller@kenaxhub.bd',
  'pending@kenaxhub.bd',
  'suspended@kenaxhub.bd',
  'customer@kenaxhub.bd',
]);

export function isDemoLockedAccount(user?: { uid?: string | null; email?: string | null; accountStatus?: string | null } | null): boolean {
  if (!user) return false;
  const uid = String(user.uid || '').trim();
  const email = String(user.email || '').trim().toLowerCase();
  const status = String(user.accountStatus || '').trim().toUpperCase();
  return (
    DEMO_LOCKED_VENDOR_UIDS.has(uid) ||
    DEMO_LOCKED_VENDOR_EMAILS.has(email) ||
    status === 'DEMO_LOCKED'
  );
}

export type OwnershipType = 'RESELLER_OWNED' | 'MARKETPLACE_IMPORTED';

export type PermissionStatus =
  | 'PERMISSION_REQUIRED'
  | 'REQUEST_PENDING'
  | 'APPROVED'
  | 'DENIED'
  | 'REVOKED'
  | 'EXPIRED';

export type OrderStatus =
  | 'PLACED'
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'HANDED_TO_COURIER'
  | 'IN_COURIER'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'ON_HOLD'
  | 'CANCELLED'
  | 'RETURNED'
  | 'RETURN_RECEIVED'
  | 'PARTIAL_DELIVERED'
  | 'PARTIAL_RETURNED'
  | 'REDELIVERY'
  | 'RETURN_REQUESTED'
  | 'FAKE_ORDER'
  | 'LOST';

/**
 * Super Admin & Staff Configurable Roles (Section 1)
 */
export type StaffRole =
  | 'SUPER_ADMIN'
  | 'ADMINISTRATOR'
  | 'MANAGER'
  | 'MODERATOR'
  | 'EMPLOYEE'
  | 'CUSTOMER_SUPPORT'
  | 'FINANCE_VIEWER'
  | 'READ_ONLY_AUDITOR';

export const STAFF_ROLES: StaffRole[] = [
  'SUPER_ADMIN',
  'ADMINISTRATOR',
  'MANAGER',
  'MODERATOR',
  'EMPLOYEE',
  'CUSTOMER_SUPPORT',
  'FINANCE_VIEWER',
  'READ_ONLY_AUDITOR',
];

/**
 * Granular Admin Permissions (Section 1 & Section 4)
 */
export type AdminPermissionKey =
  | 'view'
  | 'create'
  | 'edit'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'suspend'
  | 'export'
  | 'manage_orders'
  | 'manage_refunds'
  | 'edit_customer_data'
  | 'view_financial_data'
  | 'manage_subscriptions'
  | 'manage_integrations'
  | 'manage_users_permissions';

export const ALL_ADMIN_PERMISSIONS: AdminPermissionKey[] = [
  'view',
  'create',
  'edit',
  'approve',
  'reject',
  'publish',
  'suspend',
  'export',
  'manage_orders',
  'manage_refunds',
  'edit_customer_data',
  'view_financial_data',
  'manage_subscriptions',
  'manage_integrations',
  'manage_users_permissions',
];

export const ROLE_DEFAULT_PERMISSIONS: Record<StaffRole, AdminPermissionKey[]> = {
  SUPER_ADMIN: [...ALL_ADMIN_PERMISSIONS],
  ADMINISTRATOR: [
    'view',
    'create',
    'edit',
    'approve',
    'reject',
    'publish',
    'suspend',
    'export',
    'view_financial_data',
    'manage_subscriptions',
    'manage_integrations',
  ],
  MANAGER: [
    'view',
    'create',
    'edit',
    'approve',
    'reject',
    'publish',
    'suspend',
    'export',
  ],
  MODERATOR: ['view', 'edit', 'approve', 'reject', 'publish', 'suspend'],
  EMPLOYEE: ['view', 'edit'],
  CUSTOMER_SUPPORT: ['view'],
  FINANCE_VIEWER: ['view', 'view_financial_data', 'export'],
  READ_ONLY_AUDITOR: ['view'],
};

/**
 * Structured Admin Dashboard Feature & Sub-Feature Permission Tree
 * Maps every Admin Dashboard module and its internal filters/actions to granular checkboxes.
 */
export interface AdminRbacSubFeature {
  id: string;
  labelEn: string;
  labelBn: string;
  kind?: 'page' | 'action';
  impliesPerm?: AdminPermissionKey;
}

export interface AdminRbacModule {
  id: string;
  serial?: number;
  labelEn: string;
  labelBn: string;
  tabIds: string[];
  features: AdminRbacSubFeature[];
}

export const ADMIN_RBAC_MODULES: AdminRbacModule[] = [
  // 1. ড্যাশবোর্ড ওভারভিউ (Dashboard Overview)
  {
    id: 'overview',
    serial: 1,
    labelEn: 'Dashboard Overview',
    labelBn: 'ড্যাশবোর্ড ওভারভিউ',
    tabIds: ['OVERVIEW'],
    features: [
      { id: 'overview.access', labelEn: 'Access Dashboard Overview', labelBn: 'ড্যাশবোর্ড ওভারভিউ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'overview.user_stats', labelEn: 'User Registration & Activity Cards', labelBn: 'ইউজার রেজিস্ট্রেশন ও অ্যাক্টিভিটি কার্ড', kind: 'page', impliesPerm: 'view' },
      { id: 'overview.sales_kpis', labelEn: 'Sales, Commission & Revenue Summary', labelBn: 'বিক্রয়, কমিশন ও রেভিনিউ সামারি', kind: 'page', impliesPerm: 'view_financial_data' },
      { id: 'overview.quick_actions', labelEn: 'Action: Quick Actions & Operations Widgets', labelBn: 'অ্যাকশন: কুইক অ্যাকশন ও অপারেশন বাটন', kind: 'action', impliesPerm: 'view' },
      { id: 'overview.export', labelEn: 'Action: Export Overview Report Button', labelBn: 'অ্যাকশন: ওভারভিউ রিপোর্ট এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 2. ইউজার ম্যানেজমেন্ট (User Management)
  {
    id: 'user_management',
    serial: 2,
    labelEn: 'User Management',
    labelBn: 'ইউজার ম্যানেজমেন্ট',
    tabIds: ['USER_MANAGEMENT'],
    features: [
      { id: 'user_management.access', labelEn: 'Access User Management', labelBn: 'ইউজার ম্যানেজমেন্ট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_all', labelEn: 'All Accounts View', labelBn: 'সকল অ্যাকাউন্ট তালিকা', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_approved', labelEn: 'Approved / Active Filter', labelBn: 'অ্যাপ্রুভড / সক্রিয় ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_verified', labelEn: 'Verified Users Filter', labelBn: 'ভেরিফাইড ইউজার ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_pending', labelEn: 'Pending Verification Filter', labelBn: 'পেন্ডিং ভেরিফিকেশন ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_blocked', labelEn: 'Blocked / Suspended / Disabled Filter', labelBn: 'ব্লকড / সাসপেন্ড / ডিজেবল ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.filter_role_date', labelEn: 'Role & Registration Date Filters', labelBn: 'রোল ও তারিখ ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.view_profile', labelEn: 'View User Profile & Order History', labelBn: 'প্রোফাইল ও অর্ডার হিস্ট্রি দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'user_management.action_approve_verify', labelEn: 'Action: Approve & Verify Account Button', labelBn: 'অ্যাকশন: অ্যাকাউন্ট অ্যাপ্রুভ ও ভেরিফাই বাটন', kind: 'action', impliesPerm: 'approve' },
      { id: 'user_management.action_block_disable', labelEn: 'Action: Block, Suspend & Disable Button', labelBn: 'অ্যাকশন: অ্যাকাউন্ট ব্লক, সাসপেন্ড ও ডিজেবল বাটন', kind: 'action', impliesPerm: 'suspend' },
      { id: 'user_management.export', labelEn: 'Action: Export Users CSV Button', labelBn: 'অ্যাকশন: ইউজার রেকর্ড CSV এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 3. এ্যানালিটিক্স ও রিপোর্টস (Analytics & Reports)
  {
    id: 'analytics_reports',
    serial: 3,
    labelEn: 'Analytics & Reports',
    labelBn: 'এ্যানালিটিক্স ও রিপোর্টস',
    tabIds: ['REPORTS', 'LEADERBOARD'],
    features: [
      { id: 'analytics_reports.access', labelEn: 'Access Analytics & Reports', labelBn: 'এ্যানালিটিক্স ও রিপোর্টস দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'analytics_reports.leaderboard', labelEn: 'Reseller Sales Leaderboard', labelBn: 'রিসেলার সেলস লিডারবোর্ড র্যাঙ্কিং', kind: 'page', impliesPerm: 'view' },
      { id: 'analytics_reports.margin_analysis', labelEn: 'Margin & Catalog Risk Analysis', labelBn: 'মার্জিন ও ক্যাটালগ রিস্ক বিশ্লেষণ', kind: 'page', impliesPerm: 'view_financial_data' },
      { id: 'analytics_reports.export_csv', labelEn: 'Action: Export Analytics & Leaderboard CSV', labelBn: 'অ্যাকশন: রিপোর্ট ও CSV এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 4. অর্ডার ম্যানেজমেন্ট (Order Management)
  {
    id: 'order_management',
    serial: 4,
    labelEn: 'Order Management',
    labelBn: 'অর্ডার ম্যানেজমেন্ট',
    tabIds: ['ORDERS'],
    features: [
      { id: 'order_management.access', labelEn: 'Access Order Management', labelBn: 'অর্ডার ম্যানেজমেন্ট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.view_all', labelEn: 'View All Orders', labelBn: 'সকল অর্ডার তালিকা', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.filter_store', labelEn: 'Store Filter', labelBn: 'স্টোর ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.filter_payment', labelEn: 'Payment Status Filter', labelBn: 'পেমেন্ট স্ট্যাটাস ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.filter_fulfillment', labelEn: 'Fulfillment Status Filter', labelBn: 'ডেলিভারি ও ফুলফিলমেন্ট ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.filter_date_search', labelEn: 'Date Range & Search Filter', labelBn: 'তারিখ ও সার্চ ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.inspect_details', labelEn: 'Inspect Order Details & Invoice', labelBn: 'অর্ডার ডিটেইলস ও ইনভয়েস দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'order_management.customer_details', labelEn: 'Action: Edit Customer Details Button', labelBn: 'অ্যাকশন: কাস্টমার তথ্য এডিট বাটন', kind: 'action', impliesPerm: 'edit_customer_data' },
      { id: 'order_management.override_action', labelEn: 'Action: Privileged Status & Refund Override', labelBn: 'অ্যাকশন: অর্ডার স্ট্যাটাস ও রিফান্ড ওভাররাইড বাটন', kind: 'action', impliesPerm: 'manage_orders' },
      { id: 'order_management.export', labelEn: 'Action: Export Filtered Orders CSV', labelBn: 'অ্যাকশন: অর্ডার রিপোর্ট CSV এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 5. সেলার ও রিসেলার ম্যানেজমেন্ট (Seller & Reseller Management)
  {
    id: 'seller_reseller_management',
    serial: 5,
    labelEn: 'Seller & Reseller Management',
    labelBn: 'সেলার ও রিসেলার ম্যানেজমেন্ট',
    tabIds: ['RESELLERS'],
    features: [
      { id: 'seller_reseller.access', labelEn: 'Access Seller & Reseller Management', labelBn: 'সেলার ও রিসেলার ম্যানেজমেন্ট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.filter_all', labelEn: 'All Sellers Filter', labelBn: 'সকল সেলার ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.filter_pending', labelEn: 'Pending & Info Requested Filter', labelBn: 'পেন্ডিং ও তথ্য আবশ্যক ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.filter_approved', labelEn: 'Approved Sellers Filter', labelBn: 'অ্যাপ্রুভড সেলার ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.filter_suspended', labelEn: 'Suspended & Rejected Filter', labelBn: 'সাসপেন্ড ও বাতিল ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.action_view', labelEn: 'View Seller Details & Store Profile', labelBn: 'সেলারের বিস্তারিত ও স্টোর প্রোফাইল দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'seller_reseller.action_approve', labelEn: 'Action: Approve & Reject Seller Button', labelBn: 'অ্যাকশন: সেলার অনুমোদন ও বাতিল বাটন', kind: 'action', impliesPerm: 'approve' },
      { id: 'seller_reseller.action_suspend', labelEn: 'Action: Suspend Seller Button', labelBn: 'অ্যাকশন: সেলার স্থগিত বাটন', kind: 'action', impliesPerm: 'suspend' },
      { id: 'seller_reseller.action_edit_plan', labelEn: 'Action: Edit Plan & Pricing Button', labelBn: 'অ্যাকশন: সাবস্ক্রিপশন প্ল্যান ও প্রাইসিং এডিট বাটন', kind: 'action', impliesPerm: 'manage_subscriptions' },
      { id: 'seller_reseller.action_whatsapp', labelEn: 'Action: Contact via WhatsApp Button', labelBn: 'অ্যাকশন: হোয়াটসঅ্যাপে যোগাযোগ বাটন', kind: 'action', impliesPerm: 'view' },
    ],
  },
  // 6. রিসেলার পারফরম্যান্স (Reseller Performance)
  {
    id: 'reseller_performance',
    serial: 6,
    labelEn: 'Reseller Performance',
    labelBn: 'রিসেলার পারফরম্যান্স',
    tabIds: ['RESELLER_PERFORMANCE'],
    features: [
      { id: 'reseller_performance.access', labelEn: 'Access Reseller Performance Center', labelBn: 'রিসেলার পারফরম্যান্স দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'reseller_performance.open_detail', labelEn: 'Individual Reseller Drilldown View', labelBn: 'রিসেলারের বিস্তারিত পারফরম্যান্স দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'reseller_performance.financial_metrics', labelEn: 'GMV, Commission & Net Sales Metrics', labelBn: 'জিএমভি, কমিশন ও নেট সেলস পরিসংখ্যান', kind: 'page', impliesPerm: 'view_financial_data' },
      { id: 'reseller_performance.export', labelEn: 'Action: Export Reseller Performance CSV', labelBn: 'অ্যাকশন: পারফরম্যান্স রিপোর্ট এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 7. স্টোরসমূহ (Stores)
  {
    id: 'stores',
    serial: 7,
    labelEn: 'Stores',
    labelBn: 'স্টোরসমূহ',
    tabIds: ['STORES'],
    features: [
      { id: 'stores_design.stores', labelEn: 'Access Stores Directory & Status', labelBn: 'স্টোর তালিকা ও স্ট্যাটাস দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'stores.inspect_storefront', labelEn: 'Inspect Live Storefront & Products', labelBn: 'লাইভ স্টোরফ্রন্ট ও প্রোডাক্ট প্রিভিউ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'stores.action_publish_suspend', labelEn: 'Action: Publish, Unpublish & Suspend Store Button', labelBn: 'অ্যাকশন: স্টোর পাবলিশ ও সাসপেন্ড বাটন', kind: 'action', impliesPerm: 'publish' },
      { id: 'stores.action_verify_domain', labelEn: 'Action: Store Domain & Subdomain Control', labelBn: 'অ্যাকশন: স্টোর সাবডোমেইন নিয়ন্ত্রণ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 8. প্রোডাক্ট ম্যানেজমেন্ট (Product Management)
  {
    id: 'product_management',
    serial: 8,
    labelEn: 'Product Management',
    labelBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
    tabIds: ['PRODUCTS'],
    features: [
      { id: 'product_management.access', labelEn: 'Access Product Management', labelBn: 'প্রোডাক্ট ম্যানেজমেন্ট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'product_management.filter_all_published', labelEn: 'All & Published Products Filters', labelBn: 'সকল ও পাবলিশড প্রোডাক্ট ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'product_management.filter_duplicate_suspended', labelEn: 'Duplicate Flagged & Suspended Filters', labelBn: 'ডুপ্লিকেট ফ্ল্যাগ ও সাসপেন্ড ফিল্টার', kind: 'page', impliesPerm: 'view' },
      { id: 'product_management.view_performance', labelEn: 'View Product Performance Analytics', labelBn: 'প্রোডাক্ট পারফরম্যান্স অ্যানালিটিক্স দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'product_management.action_approve_publish', labelEn: 'Action: Approve & Publish Product Button', labelBn: 'অ্যাকশন: প্রোডাক্ট অ্যাপ্রুভ ও পাবলিশ বাটন', kind: 'action', impliesPerm: 'publish' },
      { id: 'product_management.action_suspend', labelEn: 'Action: Suspend & Flag Product Button', labelBn: 'অ্যাকশন: প্রোডাক্ট সাসপেন্ড বাটন', kind: 'action', impliesPerm: 'suspend' },
    ],
  },
  // 9. ক্যাটাগরি ও ক্যাটালগ (Category & Catalog Management)
  {
    id: 'marketplace_catalog',
    serial: 9,
    labelEn: 'Category & Catalog Management',
    labelBn: 'ক্যাটাগরি ও ক্যাটালগ',
    tabIds: ['MARKETPLACE_CATALOG'],
    features: [
      { id: 'product_management.manage_catalog_categories', labelEn: 'Access Category, Brand & B2B Catalog', labelBn: 'ক্যাটাগরি, ব্র্যান্ড ও ক্যাটালগ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'catalog.variant_governance', labelEn: 'Global Product Variants & Requests', labelBn: 'প্রোডাক্ট ভেরিয়েন্ট ও ক্যাটাগরি রিকোয়েস্ট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'catalog.action_add_edit_product', labelEn: 'Action: Add & Edit Catalog Product Button', labelBn: 'অ্যাকশন: নতুন ক্যাটালগ প্রোডাক্ট যোগ ও এডিট বাটন', kind: 'action', impliesPerm: 'manage_integrations' },
      { id: 'catalog.action_approve_category', labelEn: 'Action: Approve Category & Variant Request Button', labelBn: 'অ্যাকশন: ক্যাটাগরি ও ভেরিয়েন্ট অ্যাপ্রুভ বাটন', kind: 'action', impliesPerm: 'approve' },
    ],
  },
  // 10. ইন্টিগ্রেশন ও সিঙ্ক (Integrations & Sync Jobs)
  {
    id: 'integrations_sync',
    serial: 10,
    labelEn: 'Integrations & Sync Jobs',
    labelBn: 'ইন্টিগ্রেশন ও সিঙ্ক',
    tabIds: ['SOURCES'],
    features: [
      { id: 'integrations.access', labelEn: 'Access External Sources & Sync Health', labelBn: 'ইন্টিগ্রেশন ও সিঙ্ক স্ট্যাটাস দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'integrations.suppliers_dealers', labelEn: 'Platform Suppliers & Dealers Overview', labelBn: 'সাপ্লায়ার্স ও ডিলারস ইন্টিগ্রেশন দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'integrations.action_trigger_sync', labelEn: 'Action: Trigger Sync & Add Source Button', labelBn: 'অ্যাকশন: ম্যানুয়াল সিঙ্ক ও সোর্স যোগ বাটন', kind: 'action', impliesPerm: 'manage_integrations' },
    ],
  },
  // 11. পারমিশন রিকোয়েস্ট (Permission Requests)
  {
    id: 'permission_requests',
    serial: 11,
    labelEn: 'Permission Requests',
    labelBn: 'পারমিশন রিকোয়েস্ট',
    tabIds: ['PERMISSIONS'],
    features: [
      { id: 'finance_ops.permissions_services', labelEn: 'Access Reselling Permission Requests', labelBn: 'রিসেলিং পারমিশন রিকোয়েস্ট তালিকা দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'permissions.action_approve_reject', labelEn: 'Action: Approve & Reject Permission Button', labelBn: 'অ্যাকশন: পারমিশন অ্যাপ্রুভ ও রিজেক্ট বাটন', kind: 'action', impliesPerm: 'approve' },
      { id: 'permissions.action_revoke', labelEn: 'Action: Revoke Active Permission Button', labelBn: 'অ্যাকশন: পারমিশন বাতিল (Revoke) বাটন', kind: 'action', impliesPerm: 'suspend' },
    ],
  },
  // 12. পেমেন্ট ম্যানেজমেন্ট (Payment Management)
  {
    id: 'payment_management',
    serial: 12,
    labelEn: 'Payment Management',
    labelBn: 'পেমেন্ট ম্যানেজমেন্ট',
    tabIds: ['WITHDRAWALS', 'FINANCE'],
    features: [
      { id: 'finance_ops.payments', labelEn: 'Access Withdrawals & Financial Ledger', labelBn: 'পেমেন্ট ও উইথড্রয়াল লেজার দেখা', kind: 'page', impliesPerm: 'view_financial_data' },
      { id: 'payments.action_approve_payout', labelEn: 'Action: Approve & Disburse Payout Button', labelBn: 'অ্যাকশন: পেআউট অ্যাপ্রুভ ও পেমেন্ট বাটন', kind: 'action', impliesPerm: 'approve' },
      { id: 'payments.action_reject_payout', labelEn: 'Action: Reject Payout Request Button', labelBn: 'অ্যাকশন: পেআউট রিজেক্ট বাটন', kind: 'action', impliesPerm: 'reject' },
      { id: 'payments.action_export_ledger', labelEn: 'Action: Export Financial Ledger CSV', labelBn: 'অ্যাকশন: ফিন্যান্সিয়াল লেজার এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 13. কমিশন ও প্ল্যানস (Commission & Plans)
  {
    id: 'commission_plans',
    serial: 13,
    labelEn: 'Commission & Plans',
    labelBn: 'কমিশন ও প্ল্যানস',
    tabIds: ['PLANS'],
    features: [
      { id: 'finance_ops.plans_commissions', labelEn: 'Access Commission & Subscription Plans', labelBn: 'কমিশন ও সাবস্ক্রিপশন প্ল্যানস দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'plans.action_edit_pricing', labelEn: 'Action: Edit Plan Fee & Commission Rate Button', labelBn: 'অ্যাকশন: প্ল্যান ফি ও কমিশন রেট এডিট বাটন', kind: 'action', impliesPerm: 'manage_subscriptions' },
      { id: 'plans.action_staff_quota', labelEn: 'Action: Update Plan HR Staff Quota Limit', labelBn: 'অ্যাকশন: স্টাফ কোটা লিমিট পরিবর্তন বাটন', kind: 'action', impliesPerm: 'manage_subscriptions' },
    ],
  },
  // 14. রিফান্ড ও ডিসপুট (Refunds & Disputes)
  {
    id: 'refunds_disputes',
    serial: 14,
    labelEn: 'Refunds & Disputes',
    labelBn: 'রিফান্ড ও ডিসপুট',
    tabIds: ['PRODUCT_LOSS_DAMAGE'],
    features: [
      { id: 'finance_ops.refunds_disputes', labelEn: 'Access Refunds, Loss & Damage Disputes', labelBn: 'রিফান্ড, লস ও ড্যামেজ ডিসপুট দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'refunds.action_resolve_claim', labelEn: 'Action: Approve Refund & Resolve Claim Button', labelBn: 'অ্যাকশন: রিফান্ড অনুমোদন ও ডিসপুট সমাধান বাটন', kind: 'action', impliesPerm: 'manage_refunds' },
      { id: 'refunds.action_record_loss', labelEn: 'Action: Record Product Loss / Damage Entry', labelBn: 'অ্যাকশন: লস ও ড্যামেজ রেকর্ড যোগ বাটন', kind: 'action', impliesPerm: 'manage_refunds' },
    ],
  },
  // 15. ইনভেন্টরি ও সার্ভিসেস (Inventory & Services Hub)
  {
    id: 'services_hub',
    serial: 15,
    labelEn: 'Inventory & Services Hub',
    labelBn: 'ইনভেন্টরি ও সার্ভিসেস',
    tabIds: ['SERVICES_HUB'],
    features: [
      { id: 'services_hub.access', labelEn: 'Access Services Hub & Orders', labelBn: 'ইনভেন্টরি ও সার্ভিসেস হাব দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'services_hub.action_verify_deliver', labelEn: 'Action: Verify Payment & Deliver Service Button', labelBn: 'অ্যাকশন: সার্ভিস পেমেন্ট ভেরিফাই ও ডেলিভারি বাটন', kind: 'action', impliesPerm: 'approve' },
      { id: 'services_hub.action_manage_catalog', labelEn: 'Action: Add & Edit Service Package Button', labelBn: 'অ্যাকশন: নতুন সার্ভিস প্যাকেজ যোগ ও এডিট বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 16. ল্যান্ডিং পেজ টেমপ্লেট (Landing Page Template)
  {
    id: 'landing_page_templates',
    serial: 16,
    labelEn: 'Landing Page Template',
    labelBn: 'ল্যান্ডিং পেজ টেমপ্লেট',
    tabIds: ['LANDING_PAGE_TEMPLATES'],
    features: [
      { id: 'landing_templates.access', labelEn: 'Access Landing Page Templates Studio', labelBn: 'ল্যান্ডিং পেজ টেমপ্লেট প্রিভিউ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'landing_templates.action_customize_publish', labelEn: 'Action: Customize & Publish Landing Template Button', labelBn: 'অ্যাকশন: টেমপ্লেট কাস্টমাইজ ও পাবলিশ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 17. স্টোর ভিলা (Store Villa)
  {
    id: 'store_villa',
    serial: 17,
    labelEn: 'Store Villa',
    labelBn: 'স্টোর ভিলা',
    tabIds: ['THEME_DESIGN'],
    features: [
      { id: 'stores_design.store_villa', labelEn: 'Access Store Villa Builder (Header, Hero, Footer, Checkout)', labelBn: 'স্টোর ভিলা (হেডার, হিরো, ফুটার, চেকআউট) প্রিভিউ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'store_villa.action_customize_elements', labelEn: 'Action: Customize Header, Footer, Checkout & Thank You Checkboxes', labelBn: 'অ্যাকশন: হেডার, ফুটার, চেকআউট ও থ্যাঙ্ক ইউ কাস্টমাইজ বাটন', kind: 'action', impliesPerm: 'edit' },
      { id: 'store_villa.action_publish_theme', labelEn: 'Action: Save & Publish Store Villa Template Button', labelBn: 'অ্যাকশন: স্টোর ভিলা থিম সেভ ও পাবলিশ বাটন', kind: 'action', impliesPerm: 'publish' },
    ],
  },
  // 18. পাবলিশড থিমস ও রুলস (Published Themes & Rules)
  {
    id: 'published_themes_rules',
    serial: 18,
    labelEn: 'Published Themes & Rules',
    labelBn: 'পাবলিশড থিমস ও রুলস',
    tabIds: ['THEME_PERMISSIONS'],
    features: [
      { id: 'stores_design.rules_domains', labelEn: 'Access Published Themes & Reseller Rules', labelBn: 'পাবলিশড থিমস ও রুলস তালিকা দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'theme_rules.action_toggle_locks', labelEn: 'Action: Prevent Customization & Override Rules Button', labelBn: 'অ্যাকশন: কাস্টমাইজেশন লক ও পারমিশন সেভ বাটন', kind: 'action', impliesPerm: 'manage_subscriptions' },
    ],
  },
  // 19. Track Your Order পারমিশন (Track Your Order)
  {
    id: 'track_order_permissions',
    serial: 19,
    labelEn: 'Track Your Order',
    labelBn: 'Track Your Order পারমিশন',
    tabIds: ['TRACK_YOUR_ORDER_PERMISSIONS'],
    features: [
      { id: 'track_order.access', labelEn: 'Access Track Order & Thank You Page Preview', labelBn: 'ট্র্যাক অর্ডার ও থ্যাঙ্ক ইউ প্রিভিউ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'track_order.action_update_fields', labelEn: 'Action: Configure Track Order Summary & Message Checkboxes', labelBn: 'অ্যাকশন: ট্র্যাক অর্ডার সামারি ও মেসেজ সেভ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 20. কাস্টম ডোমেইন রিকোয়েস্ট (Custom Domain Requests)
  {
    id: 'custom_domain_requests',
    serial: 20,
    labelEn: 'Custom Domain Requests',
    labelBn: 'কাস্টম ডোমেইন রিকোয়েস্ট',
    tabIds: ['CUSTOM_DOMAINS'],
    features: [
      { id: 'custom_domains.access', labelEn: 'Access Custom Domain Requests & DNS Status', labelBn: 'কাস্টম ডোমেইন রিকোয়েস্ট ও DNS দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'custom_domains.action_verify_ssl', labelEn: 'Action: Verify DNS, Issue SSL & Activate Domain Button', labelBn: 'অ্যাকশন: DNS ভেরিফাই, SSL ও ডোমেইন অ্যাক্টিভ বাটন', kind: 'action', impliesPerm: 'approve' },
    ],
  },
  // 21. স্টাফ ও পারমিশন (RBAC) (Staff & Roles (RBAC))
  {
    id: 'staff_rbac',
    serial: 21,
    labelEn: 'Staff & Roles (RBAC)',
    labelBn: 'স্টাফ ও পারমিশন (RBAC)',
    tabIds: ['STAFF'],
    features: [
      { id: 'governance.staff_rbac', labelEn: 'Access Staff & Roles (RBAC) Directory', labelBn: 'স্টাফ তালিকা ও রোল পারমিশন দেখা', kind: 'page', impliesPerm: 'manage_users_permissions' },
      { id: 'staff_rbac.action_create_staff', labelEn: 'Action: Create New Staff Member Button', labelBn: 'অ্যাকশন: নতুন স্টাফ তৈরি বাটন', kind: 'action', impliesPerm: 'manage_users_permissions' },
      { id: 'staff_rbac.action_save_roles', labelEn: 'Action: Save Role Permissions & Individual Access Button', labelBn: 'অ্যাকশন: রোল পারমিশন ও ইন্ডিভিজুয়াল অ্যাক্সেস সেভ বাটন', kind: 'action', impliesPerm: 'manage_users_permissions' },
    ],
  },
  // 22. সিকিউরিটি ও অডিট লগ (Security & Audit Logs)
  {
    id: 'security_audit_logs',
    serial: 22,
    labelEn: 'Security & Audit Logs',
    labelBn: 'সিকিউরিটি ও অডিট লগ',
    tabIds: ['AUDIT_LOGS'],
    features: [
      { id: 'governance.audit_logs', labelEn: 'Access Security & Immutable Audit Logs', labelBn: 'সিকিউরিটি ও অডিট লগ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'audit_logs.action_export', labelEn: 'Action: Filter & Export Security Audit Logs Button', labelBn: 'অ্যাকশন: অডিট লগ ফিল্টার ও এক্সপোর্ট বাটন', kind: 'action', impliesPerm: 'export' },
    ],
  },
  // 23. সিস্টেম হেলথ ও ইঞ্জিন (System Health & Engine)
  {
    id: 'system_health_engine',
    serial: 23,
    labelEn: 'System Health & Engine',
    labelBn: 'সিস্টেম হেলথ ও ইঞ্জিন',
    tabIds: ['FEATURES'],
    features: [
      { id: 'system_engine.access', labelEn: 'Access System Health & Feature Registry', labelBn: 'সিস্টেম হেলথ ও ফিচার ইঞ্জিন দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'system_engine.action_toggle_flags', labelEn: 'Action: Toggle Platform Feature Flags Button', labelBn: 'অ্যাকশন: সিস্টেম ফিচার ফ্ল্যাগ অন/অফ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 24. টিউটোরিয়াল (Tutorials)
  {
    id: 'tutorials_hub',
    serial: 24,
    labelEn: 'Tutorials',
    labelBn: 'টিউটোরিয়াল',
    tabIds: ['TUTORIALS'],
    features: [
      { id: 'tutorials.access', labelEn: 'Access Tutorials', labelBn: 'টিউটোরিয়াল তালিকা দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'tutorials.action_add_edit_video', labelEn: 'Action: Add, Edit & Delete Tutorial Video Button', labelBn: 'অ্যাকশন: নতুন টিউটোরিয়াল যোগ, এডিট ও ডিলিট বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 25. মার্কেটপ্লেস ডিজাইন (Marketplace Design)
  {
    id: 'marketplace_footer_cms',
    serial: 25,
    labelEn: 'Marketplace Design',
    labelBn: 'মার্কেটপ্লেস ডিজাইন',
    tabIds: ['FOOTER_CMS'],
    features: [
      { id: 'footer_cms.access', labelEn: 'Access Marketplace Design & Content Pages', labelBn: 'মার্কেটপ্লেস ডিজাইন ও কন্টেন্ট পেজ দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'footer_cms.action_save_footer', labelEn: 'Action: Save & Publish Marketplace Design Button', labelBn: 'অ্যাকশন: মার্কেটপ্লেস ডিজাইন ও পলিসি সেভ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
  // 26. সেটিংস ও সিকিউরিটি (Settings & Security)
  {
    id: 'settings_security',
    serial: 26,
    labelEn: 'Settings & Security',
    labelBn: 'সেটিংস ও সিকিউরিটি',
    tabIds: ['SETTINGS'],
    features: [
      { id: 'governance.system_settings', labelEn: 'Access Settings, Courier & Fraud Check Config', labelBn: 'সেটিংস, কুরিয়ার ও ফ্রড চেক কনফিগারেশন দেখা', kind: 'page', impliesPerm: 'view' },
      { id: 'settings.action_save_security', labelEn: 'Action: Save Platform Security & API Settings Button', labelBn: 'অ্যাকশন: সিকিউরিটি ও সেটিংস সেভ বাটন', kind: 'action', impliesPerm: 'edit' },
    ],
  },
];

export const ALL_ADMIN_FEATURE_IDS: string[] = ADMIN_RBAC_MODULES.flatMap((m) =>
  m.features.map((f) => f.id)
);

export function getModuleSubFeatureIds(moduleId: string): string[] {
  const mod = ADMIN_RBAC_MODULES.find((m) => m.id === moduleId);
  return mod ? mod.features.map((f) => f.id) : [];
}

export const DEFAULT_ROLE_FEATURE_PERMISSIONS: Record<StaffRole, string[]> = {
  SUPER_ADMIN: [...ALL_ADMIN_FEATURE_IDS],
  ADMINISTRATOR: ALL_ADMIN_FEATURE_IDS.filter(
    (id) => !id.startsWith('staff_rbac.') && id !== 'governance.staff_rbac'
  ),
  MANAGER: [
    ...getModuleSubFeatureIds('overview'),
    ...getModuleSubFeatureIds('user_management').filter((id) => !id.endsWith('.action_block_disable')),
    ...getModuleSubFeatureIds('analytics_reports'),
    ...getModuleSubFeatureIds('order_management').filter((id) => id !== 'order_management.override_action'),
    ...getModuleSubFeatureIds('seller_reseller_management'),
    ...getModuleSubFeatureIds('reseller_performance'),
    ...getModuleSubFeatureIds('stores'),
    ...getModuleSubFeatureIds('product_management'),
    ...getModuleSubFeatureIds('marketplace_catalog'),
    ...getModuleSubFeatureIds('integrations_sync'),
    ...getModuleSubFeatureIds('permission_requests'),
    ...getModuleSubFeatureIds('refunds_disputes'),
    ...getModuleSubFeatureIds('services_hub'),
    ...getModuleSubFeatureIds('custom_domain_requests'),
    ...getModuleSubFeatureIds('tutorials_hub'),
  ],
  MODERATOR: [
    'overview.access',
    'overview.user_stats',
    'user_management.access',
    'user_management.filter_all',
    'user_management.filter_approved',
    'user_management.filter_verified',
    'user_management.filter_pending',
    'user_management.filter_blocked',
    'user_management.view_profile',
    'user_management.action_approve_verify',
    'user_management.action_block_disable',
    'order_management.access',
    'order_management.view_all',
    'order_management.filter_store',
    'order_management.filter_fulfillment',
    'order_management.inspect_details',
    'seller_reseller.access',
    'seller_reseller.filter_all',
    'seller_reseller.filter_pending',
    'seller_reseller.filter_approved',
    'seller_reseller.action_view',
    'seller_reseller.action_approve',
    'seller_reseller.action_suspend',
    'reseller_performance.access',
    'reseller_performance.open_detail',
    'stores_design.stores',
    'stores.inspect_storefront',
    'product_management.access',
    'product_management.filter_all_published',
    'product_management.filter_duplicate_suspended',
    'product_management.view_performance',
    'product_management.action_approve_publish',
    'product_management.action_suspend',
    'product_management.manage_catalog_categories',
    'finance_ops.permissions_services',
    'permissions.action_approve_reject',
    'custom_domains.access',
  ],
  EMPLOYEE: [
    'overview.access',
    'overview.user_stats',
    'user_management.access',
    'user_management.filter_all',
    'user_management.filter_approved',
    'user_management.view_profile',
    'order_management.access',
    'order_management.view_all',
    'order_management.filter_store',
    'order_management.filter_payment',
    'order_management.filter_fulfillment',
    'order_management.filter_date_search',
    'order_management.inspect_details',
    'stores_design.stores',
    'product_management.access',
    'product_management.filter_all_published',
    'product_management.view_performance',
    'tutorials.access',
  ],
  CUSTOMER_SUPPORT: [
    'overview.access',
    'user_management.access',
    'user_management.filter_all',
    'user_management.view_profile',
    'order_management.access',
    'order_management.view_all',
    'order_management.inspect_details',
    'finance_ops.refunds_disputes',
    'track_order.access',
  ],
  FINANCE_VIEWER: [
    'overview.access',
    'overview.sales_kpis',
    'analytics_reports.access',
    'analytics_reports.export_csv',
    'analytics_reports.margin_analysis',
    'reseller_performance.access',
    'reseller_performance.open_detail',
    'reseller_performance.financial_metrics',
    'finance_ops.payments',
    'finance_ops.plans_commissions',
    'finance_ops.refunds_disputes',
  ],
  READ_ONLY_AUDITOR: [
    'overview.access',
    'user_management.access',
    'user_management.filter_all',
    'order_management.access',
    'order_management.view_all',
    'governance.audit_logs',
  ],
};

export interface AdminRbacRoleConfigMap {
  rolePermissions: Partial<Record<StaffRole, string[]>>;
  userFeatureOverrides: Record<string, string[]>;
}

/**
 * Resolves effective granular Admin Dashboard feature IDs for a staff member
 * by combining configurable Role templates + optional per-user feature override list.
 */
export function resolveStaffFeaturePermissions(
  role: string,
  roleTemplates?: Partial<Record<StaffRole, string[]>>,
  userFeatureList?: string[] | null
): string[] {
  if (String(role || '').trim().toLowerCase() === 'admin') return [...ALL_ADMIN_FEATURE_IDS];
  if (!isStaffRole(role)) return [];
  if (role === 'SUPER_ADMIN') return [...ALL_ADMIN_FEATURE_IDS];

  if (Array.isArray(userFeatureList)) {
    const validSet = new Set(ALL_ADMIN_FEATURE_IDS);
    return Array.from(new Set(userFeatureList.filter((id) => validSet.has(id))));
  }

  const configured = roleTemplates?.[role as StaffRole];
  if (Array.isArray(configured)) {
    const validSet = new Set(ALL_ADMIN_FEATURE_IDS);
    return Array.from(new Set(configured.filter((id) => validSet.has(id))));
  }

  return [...(DEFAULT_ROLE_FEATURE_PERMISSIONS[role as StaffRole] || ['overview.access'])];
}

/**
 * Maps selected Admin UI feature checkboxes to backend AdminPermissionKey[] gates
 * so server RBAC checks and UI feature checkboxes remain synchronized.
 */
export function deriveAdminPermissionsFromFeatures(featureIds: string[]): AdminPermissionKey[] {
  const permSet = new Set<AdminPermissionKey>(['view']);
  const featureLookup = new Map<string, AdminPermissionKey>();
  for (const mod of ADMIN_RBAC_MODULES) {
    for (const f of mod.features) {
      if (f.impliesPerm) {
        featureLookup.set(f.id, f.impliesPerm);
      }
    }
  }
  for (const fid of featureIds) {
    const perm = featureLookup.get(fid);
    if (perm) permSet.add(perm);
  }
  return Array.from(permSet);
}

/**
 * Checks whether a staff user has access to a given Admin Dashboard tab ID
 * based on their effective feature permissions.
 */
export function hasAdminTabAccess(
  role: string,
  tabId: string,
  effectiveFeatureIds: string[]
): boolean {
  if (role === 'SUPER_ADMIN' || role === 'admin') return true;
  const featureSet = new Set(effectiveFeatureIds);
  const matchingModules = ADMIN_RBAC_MODULES.filter((m) => m.tabIds.includes(tabId));
  if (matchingModules.length === 0) return true;
  return matchingModules.some((m) => m.features.some((f) => featureSet.has(f.id)));
}

/**
 * Normalizes Bangladesh mobile numbers for staff lookup and creation.
 */
export function normalizeStaffPhone(rawPhone: string): string {
  return String(rawPhone || '')
    .replace(/[\s\-()]/g, '')
    .trim();
}

export const PROTECTED_OWNER_UIDS = new Set(['usr_super_admin']);
export const PROTECTED_OWNER_EMAILS = new Set(['sadikrtx3060@gmail.com']);

export function isStaffRole(role: string): role is StaffRole {
  return String(role || '').trim().toLowerCase() === 'admin' || STAFF_ROLES.includes(role as StaffRole);
}

/**
 * Resolves effective granular permissions for a staff user by combining role defaults
 * with individual custom permission overrides (+grant or -revoke).
 */
export function resolveStaffPermissions(
  role: string,
  customPermissionsJson?: string | string[]
): AdminPermissionKey[] {
  if (String(role || '').trim().toLowerCase() === 'admin') return [...ALL_ADMIN_PERMISSIONS];
  if (!isStaffRole(role)) return [];
  if (role === 'SUPER_ADMIN') return [...ALL_ADMIN_PERMISSIONS];

  const base = new Set<AdminPermissionKey>(ROLE_DEFAULT_PERMISSIONS[role] || ['view']);
  let customList: string[] = [];

  if (Array.isArray(customPermissionsJson)) {
    customList = customPermissionsJson;
  } else if (typeof customPermissionsJson === 'string' && customPermissionsJson.trim()) {
    try {
      const parsed = JSON.parse(customPermissionsJson);
      if (Array.isArray(parsed)) customList = parsed;
    } catch {
      customList = [];
    }
  }

  for (const entry of customList) {
    if (entry.startsWith('-')) {
      const key = entry.slice(1) as AdminPermissionKey;
      base.delete(key);
    } else {
      const key = (entry.startsWith('+') ? entry.slice(1) : entry) as AdminPermissionKey;
      if (ALL_ADMIN_PERMISSIONS.includes(key)) {
        base.add(key);
      }
    }
  }

  // Mandatory minimum view permission for active staff
  base.add('view');
  return Array.from(base);
}

export function hasStaffPermission(
  user: { role: string; accountStatus?: string; customPermissionsJson?: string | string[] },
  requiredPermission: AdminPermissionKey
): boolean {
  if (user.accountStatus && user.accountStatus !== 'APPROVED') {
    return false;
  }
  const perms = resolveStaffPermissions(user.role, user.customPermissionsJson);
  return perms.includes(requiredPermission);
}

/**
 * Prevents privilege escalation and protects the platform Owner account from accidental
 * deletion, suspension, or demotion (Section 1).
 */
export function validateStaffAccountMutation(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  actorCustomPermissions?: string | string[];
  targetUid: string;
  targetEmail: string;
  targetCurrentRole: string;
  nextRole?: string;
  nextAccountStatus?: string;
  nextCustomPermissions?: string[];
}): { allowed: boolean; errorCode?: string; message?: string } {
  // 1. Must hold manage_users_permissions
  if (
    !hasStaffPermission(
      { role: params.actorRole, customPermissionsJson: params.actorCustomPermissions },
      'manage_users_permissions'
    )
  ) {
    return {
      allowed: false,
      errorCode: 'MISSING_MANAGE_USERS_PERMISSION',
      message: 'You do not have permission to manage staff roles or permissions.',
    };
  }

  // 2. Owner account protection against demotion, suspension, or disabling
  const isTargetOwner =
    PROTECTED_OWNER_UIDS.has(params.targetUid) ||
    PROTECTED_OWNER_EMAILS.has(params.targetEmail.toLowerCase().trim());

  if (isTargetOwner) {
    if (params.nextRole && params.nextRole !== 'SUPER_ADMIN' && params.nextRole !== 'admin') {
      return {
        allowed: false,
        errorCode: 'OWNER_DEMOTION_FORBIDDEN',
        message: 'Protected Owner account cannot be demoted from Admin.',
      };
    }
    if (params.nextAccountStatus && params.nextAccountStatus !== 'APPROVED') {
      return {
        allowed: false,
        errorCode: 'OWNER_SUSPENSION_FORBIDDEN',
        message: 'Protected Owner account cannot be suspended, rejected, or disabled.',
      };
    }
  }

  // 3. Prevent self-escalation of role or permissions by non-owner staff
  const actorIsSuper = params.actorRole === 'SUPER_ADMIN' || params.actorRole === 'admin';
  if (params.actorUid === params.targetUid && !actorIsSuper) {
    if (params.nextRole && params.nextRole !== params.actorRole) {
      return {
        allowed: false,
        errorCode: 'SELF_ROLE_ESCALATION_FORBIDDEN',
        message: 'Staff members cannot escalate or change their own role.',
      };
    }
    if (params.nextCustomPermissions !== undefined) {
      return {
        allowed: false,
        errorCode: 'SELF_PERMISSION_ESCALATION_FORBIDDEN',
        message: 'Staff members cannot modify their own permission grants.',
      };
    }
  }

  // 4. Only SUPER_ADMIN can assign or modify a SUPER_ADMIN role
  if (
    (params.nextRole === 'SUPER_ADMIN' || params.nextRole === 'admin' || params.targetCurrentRole === 'SUPER_ADMIN' || params.targetCurrentRole === 'admin') &&
    !actorIsSuper
  ) {
    return {
      allowed: false,
      errorCode: 'SUPER_ADMIN_ONLY_OPERATION',
      message: 'Only the Super Admin / Owner may assign or modify Super Admin accounts.',
    };
  }

  return { allowed: true };
}

/**
 * CRITICAL ORDER PERMISSION RULE (Section 4):
 * The default Super Admin order-monitoring screen is strictly READ-ONLY.
 * Even the Super Admin must not accidentally change an order when using the read-only
 * monitoring screen. Any mutation requires:
 * 1) Explicit workflowMode === 'PRIVILEGED_OVERRIDE'
 * 2) Specific granular permission ('manage_orders', 'manage_refunds', or 'edit_customer_data')
 * 3) Non-empty auditReason
 */
export function validateAdminOrderMutation(params: {
  actorRole: string;
  actorAccountStatus?: string;
  actorCustomPermissions?: string | string[];
  workflowMode: 'READ_ONLY' | 'PRIVILEGED_OVERRIDE';
  mutationType: 'CHANGE_STATUS' | 'CANCEL_ORDER' | 'ISSUE_REFUND' | 'EDIT_CUSTOMER' | 'ASSIGN_COURIER';
  auditReason?: string;
}): { allowed: boolean; errorCode?: string; message?: string } {
  if (params.workflowMode !== 'PRIVILEGED_OVERRIDE') {
    return {
      allowed: false,
      errorCode: 'READ_ONLY_MONITORING_ENFORCED',
      message:
        'Order monitoring is READ-ONLY by default. Switch to the explicitly authorized Privileged Order Management workflow to perform order mutations.',
    };
  }

  let requiredPerm: AdminPermissionKey = 'manage_orders';
  if (params.mutationType === 'ISSUE_REFUND') {
    requiredPerm = 'manage_refunds';
  } else if (params.mutationType === 'EDIT_CUSTOMER') {
    requiredPerm = 'edit_customer_data';
  }

  if (
    !hasStaffPermission(
      {
        role: params.actorRole,
        accountStatus: params.actorAccountStatus || 'APPROVED',
        customPermissionsJson: params.actorCustomPermissions,
      },
      requiredPerm
    )
  ) {
    return {
      allowed: false,
      errorCode: 'MISSING_ORDER_MUTATION_PERMISSION',
      message: `Missing required permission "${requiredPerm}" for ${params.mutationType}.`,
    };
  }

  if (!params.auditReason || params.auditReason.trim().length < 5) {
    return {
      allowed: false,
      errorCode: 'AUDIT_REASON_REQUIRED',
      message: 'A clear audit reason (minimum 5 characters) is mandatory for privileged order mutations.',
    };
  }

  return { allowed: true };
}

export interface FeatureRegistryItem {
  key: string;
  globalEnabled: boolean;
  allowedPlans: string[];
  allowedRoles: string[];
  userOverrides: Record<string, boolean>;
  storeOverrides?: Record<string, boolean>;
}

/**
 * 1. Deterministic Precedence Policy for Feature Entitlements (Section 7 & 15)
 * Precedence Order:
 * 1) Mandatory Security Gate: Suspended/Disabled/Rejected accounts are always denied
 * 2) Global Kill-Switch (if globalEnabled is false -> false)
 * 3) Store-specific Override (if storeId provided and present in storeOverrides)
 * 4) User-specific Override (explicit boolean for uid)
 * 5) Role-level check (SUPER_ADMIN or in allowedRoles)
 * 6) Plan-level check (must be in allowedPlans)
 */
export function resolveFeatureEntitlement(
  feature: FeatureRegistryItem,
  user: { uid: string; role: string; planId: string; accountStatus: string; storeId?: number | string }
): boolean {
  if (
    user.accountStatus === 'SUSPENDED' ||
    user.accountStatus === 'DISABLED' ||
    user.accountStatus === 'REJECTED'
  ) {
    return false;
  }
  if (!feature.globalEnabled) {
    return false;
  }
  if (
    user.storeId !== undefined &&
    feature.storeOverrides &&
    Object.prototype.hasOwnProperty.call(feature.storeOverrides, String(user.storeId))
  ) {
    return Boolean(feature.storeOverrides[String(user.storeId)]);
  }
  if (Object.prototype.hasOwnProperty.call(feature.userOverrides, user.uid)) {
    return Boolean(feature.userOverrides[user.uid]);
  }
  if (user.role === 'SUPER_ADMIN' || normalizeAppRole(user.role) === 'admin') {
    return true;
  }
  const canonicalRole = normalizeAppRole(user.role);
  const roleMatches =
    feature.allowedRoles.includes(user.role) ||
    feature.allowedRoles.includes(canonicalRole) ||
    (canonicalRole === 'seller' && feature.allowedRoles.includes('RESELLER')) ||
    (canonicalRole === 'reseller' && feature.allowedRoles.includes('RESELLER'));
  if (!roleMatches) {
    return false;
  }
  return feature.allowedPlans.includes(user.planId);
}

/**
 * 2. Product Ownership & Marketplace Isolation Rules (Sections 2, 8, 10, 13)
 * Reseller-owned products (TYPE A) belong strictly to the reseller's own store
 * and NEVER automatically become public/private marketplace products.
 */
export function canAutoPublishResellerProductToMarketplace(ownershipType: OwnershipType): boolean {
  if (ownershipType === 'RESELLER_OWNED') {
    return false;
  }
  return false;
}

/**
 * Verifies whether a reseller is authorized to add a marketplace product (TYPE B) to their store.
 */
export function canAddMarketplaceProductToStore(params: {
  resellerUid: string;
  resellerAccountStatus: string;
  resellerPlanId: string;
  currentImportedCount: number;
  maxImportedProducts: number;
  productPublicationStatus: string;
  productEligiblePlans: string[];
  permissionStatus: PermissionStatus;
  permissionResellerUid?: string;
  brandApprovalPolicy?: string;
}): { allowed: boolean; reasonCode?: string } {
  if (params.resellerAccountStatus !== 'APPROVED') {
    return { allowed: false, reasonCode: 'ACCOUNT_NOT_APPROVED' };
  }
  if (params.productPublicationStatus !== 'ACTIVE') {
    return { allowed: false, reasonCode: 'PRODUCT_UNAVAILABLE' };
  }
  if (!params.productEligiblePlans.includes(params.resellerPlanId)) {
    return { allowed: false, reasonCode: 'PLAN_INELIGIBLE' };
  }
  if (params.currentImportedCount >= params.maxImportedProducts) {
    return { allowed: false, reasonCode: 'IMPORT_LIMIT_REACHED' };
  }

  const hasExplicitApproval =
    params.permissionStatus === 'APPROVED' &&
    params.permissionResellerUid === params.resellerUid;

  const hasAutoPolicyApproval =
    params.brandApprovalPolicy === 'AUTO_FOR_PRO_VIP' &&
    (params.resellerPlanId === 'plan_pro' || params.resellerPlanId === 'plan_vip') &&
    params.permissionStatus !== 'REVOKED' &&
    params.permissionStatus !== 'DENIED';

  if (!hasExplicitApproval && !hasAutoPolicyApproval) {
    return { allowed: false, reasonCode: 'PERMISSION_NOT_APPROVED' };
  }

  return { allowed: true };
}

/**
 * Prevents resellers from modifying source ownership or original brand identity on TYPE B imported products.
 */
export function enforceProductOwnershipIntegrity(
  existingProduct: {
    ownershipType: OwnershipType;
    originalBrandName: string | null;
    marketplaceProductId: number | null;
    privatePurchaseCostBdt: number;
  },
  incomingUpdate: {
    ownershipType?: string;
    originalBrandName?: string | null;
    brandName?: string;
    marketplaceProductId?: number | null;
    sellingPriceBdt?: number;
  },
  minResellerPriceBdt?: number
): { valid: boolean; error?: string } {
  if (
    incomingUpdate.ownershipType &&
    incomingUpdate.ownershipType !== existingProduct.ownershipType
  ) {
    return { valid: false, error: 'CANNOT_ALTER_OWNERSHIP_TYPE' };
  }

  if (existingProduct.ownershipType === 'MARKETPLACE_IMPORTED') {
    if (
      incomingUpdate.originalBrandName &&
      incomingUpdate.originalBrandName !== existingProduct.originalBrandName
    ) {
      return { valid: false, error: 'CANNOT_ALTER_ORIGINAL_BRAND' };
    }
    if (
      incomingUpdate.brandName &&
      existingProduct.originalBrandName &&
      incomingUpdate.brandName !== existingProduct.originalBrandName
    ) {
      return { valid: false, error: 'CANNOT_REBRAND_IMPORTED_PRODUCT' };
    }
    if (
      minResellerPriceBdt !== undefined &&
      incomingUpdate.sellingPriceBdt !== undefined &&
      incomingUpdate.sellingPriceBdt < minResellerPriceBdt
    ) {
      return { valid: false, error: 'PRICE_BELOW_MINIMUM_PERMITTED' };
    }
  }

  return { valid: true };
}

/**
 * 3. Duplicate Detection & Normalization (Sections 11 & 13)
 */
export function computeNormalizedProductHash(title: string, sku: string, brandName: string): string {
  const normTitle = title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
  const normSku = sku.toLowerCase().trim();
  const normBrand = brandName.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
  return `${normBrand}::${normSku}::${normTitle}`;
}

export function detectPotentialDuplicate(
  candidate: { title: string; sku: string; brandName: string },
  existingCatalog: Array<{ title: string; sku: string; brandName: string }>
): { isDuplicate: boolean; reason: string | null } {
  const candidateTitleNorm = candidate.title.toLowerCase().trim();
  const candidateSkuNorm = candidate.sku.toLowerCase().trim();

  for (const item of existingCatalog) {
    if (item.sku.toLowerCase().trim() === candidateSkuNorm) {
      return { isDuplicate: true, reason: `Matching SKU (${candidate.sku}) found in catalog` };
    }
    if (
      item.title.toLowerCase().trim() === candidateTitleNorm &&
      item.brandName.toLowerCase().trim() === candidate.brandName.toLowerCase().trim()
    ) {
      return { isDuplicate: true, reason: `Matching normalized title & brand (${candidate.title})` };
    }
  }

  return { isDuplicate: false, reason: null };
}

/**
 * 4. Order Transitions & Auditable Financial Calculations (Sections 14 & 16)
 */
export const ORDER_MAIN_FLOW_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'IN_COURIER',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

export const ORDER_SIDE_STATUSES = [
  'ON_HOLD',
  'CANCELLED',
  'RETURNED',
  'RETURN_RECEIVED',
  'PARTIAL_DELIVERED',
  'PARTIAL_RETURNED',
  'REDELIVERY',
] as const;

export function normalizeOrderStatusKey(rawStatus?: string | null): OrderStatus {
  const upper = String(rawStatus || 'PLACED').trim().toUpperCase();
  if (!upper || upper === 'PENDING' || upper === 'NEW') return 'PLACED';
  if (upper === 'HANDED_TO_COURIER') return 'SHIPPED';
  if (upper === 'COMPLETED') return 'DELIVERED';
  return upper as OrderStatus;
}

export function isCourierDispatchedStatus(rawStatus?: string | null): boolean {
  const st = normalizeOrderStatusKey(rawStatus);
  return (
    st === 'SHIPPED' ||
    st === 'IN_COURIER' ||
    st === 'OUT_FOR_DELIVERY' ||
    st === 'DELIVERED' ||
    st === 'RETURNED' ||
    st === 'RETURN_RECEIVED' ||
    st === 'PARTIAL_DELIVERED' ||
    st === 'PARTIAL_RETURNED' ||
    st === 'REDELIVERY'
  );
}

const MAIN_FLOW_INDEX: Record<string, number> = {
  PLACED: 0,
  CONFIRMED: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  IN_COURIER: 4,
  OUT_FOR_DELIVERY: 5,
  DELIVERED: 6,
};

const ALLOWED_ORDER_TRANSITIONS: Record<string, OrderStatus[]> = {
  PLACED: [
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'FAKE_ORDER',
    'LOST',
  ],
  CONFIRMED: [
    'PROCESSING',
    'SHIPPED',
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'FAKE_ORDER',
    'LOST',
  ],
  PROCESSING: [
    'SHIPPED',
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'FAKE_ORDER',
    'LOST',
  ],
  SHIPPED: [
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'RETURNED',
    'PARTIAL_DELIVERED',
    'PARTIAL_RETURNED',
    'REDELIVERY',
    'LOST',
  ],
  IN_COURIER: [
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'RETURNED',
    'PARTIAL_DELIVERED',
    'PARTIAL_RETURNED',
    'REDELIVERY',
    'LOST',
  ],
  OUT_FOR_DELIVERY: [
    'DELIVERED',
    'ON_HOLD',
    'CANCELLED',
    'RETURNED',
    'PARTIAL_DELIVERED',
    'PARTIAL_RETURNED',
    'REDELIVERY',
    'LOST',
  ],
  DELIVERED: [
    'RETURNED',
    'RETURN_RECEIVED',
    'RETURN_REQUESTED',
    'PARTIAL_RETURNED',
    'LOST',
  ],
  ON_HOLD: [
    'PLACED',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'REDELIVERY',
    'FAKE_ORDER',
    'LOST',
  ],
  REDELIVERY: [
    'IN_COURIER',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'PARTIAL_DELIVERED',
    'PARTIAL_RETURNED',
    'RETURNED',
    'CANCELLED',
    'ON_HOLD',
    'LOST',
  ],
  RETURNED: ['RETURN_RECEIVED', 'REDELIVERY', 'PARTIAL_DELIVERED', 'PARTIAL_RETURNED', 'LOST'],
  RETURN_REQUESTED: ['RETURN_RECEIVED', 'REDELIVERY', 'PARTIAL_DELIVERED', 'PARTIAL_RETURNED', 'LOST'],
  PARTIAL_DELIVERED: ['PARTIAL_RETURNED', 'RETURN_RECEIVED'],
  PARTIAL_RETURNED: ['RETURN_RECEIVED'],
  RETURN_RECEIVED: [],
  CANCELLED: [],
  FAKE_ORDER: ['CONFIRMED', 'CANCELLED', 'LOST'],
  LOST: ['DELIVERED', 'RETURN_RECEIVED'],
};

export function getAllowedNextStatuses(
  currentRaw: string,
  preHoldStatusRaw?: string | null
): OrderStatus[] {
  const current = normalizeOrderStatusKey(currentRaw);
  if (current === 'ON_HOLD') {
    const preHold = normalizeOrderStatusKey(preHoldStatusRaw || 'PLACED');
    const preIdx = MAIN_FLOW_INDEX[preHold] ?? 0;
    const forwardMain = ORDER_MAIN_FLOW_STATUSES.filter((_, idx) => idx >= preIdx);
    return Array.from(
      new Set<OrderStatus>([
        ...forwardMain,
        'REDELIVERY',
        'CANCELLED',
        'FAKE_ORDER',
        'LOST',
      ])
    );
  }
  return ALLOWED_ORDER_TRANSITIONS[current] || [];
}

export function validateOrderStatusTransition(params: {
  currentStatus: string;
  nextStatus: string;
  preHoldStatus?: string | null;
  action?: 'CHANGE' | 'HOLD' | 'RESUME' | 'REDELIVERY';
}): { valid: boolean; normalizedNext: OrderStatus; errorBn?: string } {
  const current = normalizeOrderStatusKey(params.currentStatus);
  const requested =
    params.action === 'RESUME'
      ? normalizeOrderStatusKey(params.preHoldStatus || 'CONFIRMED')
      : params.action === 'HOLD'
      ? 'ON_HOLD'
      : params.action === 'REDELIVERY'
      ? 'REDELIVERY'
      : normalizeOrderStatusKey(params.nextStatus);

  if (current === requested) {
    return { valid: true, normalizedNext: requested };
  }

  // Backward movement inside main flow is strictly forbidden
  const curIdx = MAIN_FLOW_INDEX[current];
  const nextIdx = MAIN_FLOW_INDEX[requested];
  if (curIdx !== undefined && nextIdx !== undefined && nextIdx < curIdx) {
    return {
      valid: false,
      normalizedNext: requested,
      errorBn: 'অর্ডার স্ট্যাটাস পেছনের ধাপে ফিরিয়ে নেওয়া যাবে না। শুধু সামনের ধাপে এগিয়ে নেওয়া যাবে।',
    };
  }

  if (current === 'ON_HOLD') {
    const preHold = normalizeOrderStatusKey(params.preHoldStatus || 'PLACED');
    const preIdx = MAIN_FLOW_INDEX[preHold] ?? 0;
    if (nextIdx !== undefined && nextIdx < preIdx) {
      return {
        valid: false,
        normalizedNext: requested,
        errorBn: 'হোল্ড থেকে রিজিউম করলে পূর্বের ধাপের পেছনে যাওয়া যাবে না।',
      };
    }
  }

  const allowed = getAllowedNextStatuses(current, params.preHoldStatus);
  if (!allowed.includes(requested)) {
    return {
      valid: false,
      normalizedNext: requested,
      errorBn: `"${getOrderStatusLabelBn(current)}" থেকে "${getOrderStatusLabelBn(requested)}" স্ট্যাটাসে পরিবর্তন অনুমোদিত নয়।`,
    };
  }

  return { valid: true, normalizedNext: requested };
}

export function isValidOrderStatusTransition(
  current: OrderStatus | string,
  next: OrderStatus | string,
  preHoldStatus?: string | null
): boolean {
  return validateOrderStatusTransition({
    currentStatus: String(current),
    nextStatus: String(next),
    preHoldStatus,
  }).valid;
}

export interface OrderLineInput {
  productId: number;
  title: string;
  sku: string;
  variant?: string;
  ownershipType: OwnershipType;
  sourceBrand: string;
  quantity: number;
  unitSellingPriceBdt: number;
  unitCostBdt: number;
}

export function calculateOrderFinancials(params: {
  items: OrderLineInput[];
  cityZone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA';
  deliveryInsideDhakaBdt: number;
  deliveryOutsideDhakaBdt: number;
  freeDeliveryMinBdt: number;
  discountBdt: number;
  commissionRatePercent: number;
}) {
  let subtotalBdt = 0;
  let grossProfitBdt = 0;

  const enrichedItems = params.items.map((item) => {
    const qty = Math.max(1, Math.floor(item.quantity));
    const lineTotalBdt = item.unitSellingPriceBdt * qty;
    const lineCostBdt = item.unitCostBdt * qty;
    const lineGrossProfitBdt = Math.max(0, lineTotalBdt - lineCostBdt);

    subtotalBdt += lineTotalBdt;
    grossProfitBdt += lineGrossProfitBdt;

    return {
      ...item,
      quantity: qty,
      lineTotalBdt,
      lineProfitBdt: lineGrossProfitBdt,
      fulfillmentSource:
        item.ownershipType === 'MARKETPLACE_IMPORTED'
          ? `EXTERNAL_BRAND:${item.sourceBrand}`
          : 'RESELLER_SELF_FULFILLMENT',
    };
  });

  const baseShipping =
    params.cityZone === 'INSIDE_DHAKA'
      ? params.deliveryInsideDhakaBdt
      : params.deliveryOutsideDhakaBdt;

  const shippingChargeBdt =
    params.freeDeliveryMinBdt > 0 && subtotalBdt >= params.freeDeliveryMinBdt
      ? 0
      : baseShipping;

  const safeDiscount = Math.min(subtotalBdt, Math.max(0, Math.floor(params.discountBdt)));
  const totalAmountBdt = subtotalBdt + shippingChargeBdt - safeDiscount;

  // Platform commission applies safely to subtotal
  const platformCommissionBdt = Math.round((subtotalBdt * params.commissionRatePercent) / 100);
  const totalResellerProfitBdt = Math.max(0, grossProfitBdt - platformCommissionBdt - safeDiscount);

  // Separate fulfillment records per source (Section 14)
  const sources = Array.from(new Set(enrichedItems.map((i) => i.fulfillmentSource)));
  const fulfillmentRecords = sources.map((source) => ({
    source,
    status: 'PENDING_DISPATCH',
    itemSkus: enrichedItems.filter((i) => i.fulfillmentSource === source).map((i) => i.sku),
  }));

  return {
    subtotalBdt,
    shippingChargeBdt,
    discountBdt: safeDiscount,
    totalAmountBdt,
    platformCommissionBdt,
    totalResellerProfitBdt,
    enrichedItems,
    fulfillmentRecords,
  };
}

/**
 * 5. Super Admin Financial Accounting & Reseller Sales Leaderboard (Sections 2 & 5)
 * Strictly distinguishes Gross Order Value, Completed Sales (DELIVERED only), Refunds, and Net Revenue.
 * Never counts pending, processing, shipped, cancelled, or test orders as completed sales!
 */
export interface AdminOrderAnalyticsInput {
  id: number;
  orderNumber: string;
  resellerUid: string;
  storeId: number;
  totalAmountBdt: number;
  totalResellerProfitBdt: number;
  platformCommissionBdt: number;
  refundAmountBdt?: number;
  orderStatus: string;
  paymentStatus: string;
  isTestOrder?: boolean;
  createdAt?: Date | string | null;
}

export function computePlatformOrderMetrics(ordersList: AdminOrderAnalyticsInput[]) {
  const realOrders = ordersList.filter((o) => !o.isTestOrder);

  const totalOrders = realOrders.length;
  const pendingOrders = realOrders.filter(
    (o) => o.orderStatus === 'PLACED' || o.orderStatus === 'CONFIRMED'
  ).length;
  const processingOrders = realOrders.filter((o) => o.orderStatus === 'PROCESSING').length;
  const shippedOrders = realOrders.filter((o) => o.orderStatus === 'SHIPPED').length;
  const deliveredOrders = realOrders.filter((o) => o.orderStatus === 'DELIVERED').length;
  const cancelledOrders = realOrders.filter(
    (o) =>
      o.orderStatus === 'CANCELLED' ||
      o.orderStatus === 'RETURN_REQUESTED' ||
      o.orderStatus === 'FAKE_ORDER' ||
      o.orderStatus === 'LOST'
  ).length;
  const fakeOrders = realOrders.filter((o) => o.orderStatus === 'FAKE_ORDER').length;
  const lostOrders = realOrders.filter((o) => o.orderStatus === 'LOST').length;

  const grossOrderValueBdt = realOrders.reduce((acc, o) => acc + o.totalAmountBdt, 0);

  // Completed sales strictly include DELIVERED orders only (never pending or cancelled)
  const completedOrderRecords = realOrders.filter((o) => o.orderStatus === 'DELIVERED');
  const completedSalesBdt = completedOrderRecords.reduce((acc, o) => acc + o.totalAmountBdt, 0);

  const totalRefundsBdt = realOrders.reduce((acc, o) => acc + (o.refundAmountBdt || 0), 0);
  const netCompletedSalesBdt = Math.max(0, completedSalesBdt - totalRefundsBdt);

  const realizedPlatformCommissionBdt = completedOrderRecords.reduce(
    (acc, o) => acc + o.platformCommissionBdt,
    0
  );
  const grossPlatformCommissionBdt = realOrders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((acc, o) => acc + o.platformCommissionBdt, 0);

  return {
    totalOrders,
    pendingOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    fakeOrders,
    lostOrders,
    grossOrderValueBdt,
    completedSalesBdt,
    totalRefundsBdt,
    netCompletedSalesBdt,
    realizedPlatformCommissionBdt,
    grossPlatformCommissionBdt,
  };
}

export type LeaderboardSortField =
  | 'completedSalesBdt'
  | 'netSalesBdt'
  | 'completedOrders'
  | 'deliveredOrderCount'
  | 'totalOrderCount'
  | 'completionRatePercent'
  | 'fulfillmentCompletionRate'
  | 'grossSalesBdt'
  | 'grossOrderValueBdt'
  | 'platformCommissionBdt'
  | 'activeProductCount';

export interface ResellerLeaderboardRow {
  resellerUid: string;
  resellerName: string;
  fullName: string;
  resellerEmail: string;
  accountStatus: string;
  planId: string;
  storeName: string;
  storeSlug: string;
  totalOrders: number;
  totalOrderCount: number;
  completedOrders: number;
  deliveredOrderCount: number;
  cancelledOrders: number;
  cancelledOrderCount: number;
  pendingOrActiveOrders: number;
  grossSalesBdt: number;
  grossOrderValueBdt: number;
  completedSalesBdt: number;
  refundsBdt: number;
  netSalesBdt: number;
  completedResellerProfitBdt: number;
  platformCommissionGeneratedBdt: number;
  platformCommissionBdt: number;
  averageOrderValueBdt: number;
  completionRatePercent: number;
  fulfillmentCompletionRate: number;
  activeProductCount: number;
  salesTrend: 'UP' | 'STEADY' | 'NEW';
}

export function computeResellerSalesLeaderboard(params: {
  resellers: Array<{
    uid: string;
    fullName: string;
    email: string;
    accountStatus: string;
    planId: string;
  }>;
  stores: Array<{
    id: number;
    ownerUid: string;
    name: string;
    slug: string;
  }>;
  orders: AdminOrderAnalyticsInput[];
  products?: Array<{ ownerUid: string; publicationStatus: string }>;
  sortBy?: LeaderboardSortField;
}): ResellerLeaderboardRow[] {
  const sortField = params.sortBy || 'completedSalesBdt';

  const rows: ResellerLeaderboardRow[] = params.resellers.map((r) => {
    const store = params.stores.find((s) => s.ownerUid === r.uid);
    const resellerOrders = params.orders.filter(
      (o) => o.resellerUid === r.uid && !o.isTestOrder
    );

    const totalOrders = resellerOrders.length;
    const completedList = resellerOrders.filter((o) => o.orderStatus === 'DELIVERED');
    const cancelledList = resellerOrders.filter(
      (o) => o.orderStatus === 'CANCELLED' || o.orderStatus === 'RETURN_REQUESTED'
    );
    const completedOrders = completedList.length;
    const cancelledOrders = cancelledList.length;
    const pendingOrActiveOrders = Math.max(0, totalOrders - completedOrders - cancelledOrders);

    const grossSalesBdt = resellerOrders
      .filter((o) => o.orderStatus !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalAmountBdt, 0);

    const completedSalesBdt = completedList.reduce((sum, o) => sum + o.totalAmountBdt, 0);
    const refundsBdt = resellerOrders.reduce((sum, o) => sum + (o.refundAmountBdt || 0), 0);
    const netSalesBdt = Math.max(0, completedSalesBdt - refundsBdt);

    const completedResellerProfitBdt = completedList.reduce(
      (sum, o) => sum + o.totalResellerProfitBdt,
      0
    );
    const platformCommissionGeneratedBdt = completedList.reduce(
      (sum, o) => sum + o.platformCommissionBdt,
      0
    );

    const averageOrderValueBdt =
      completedOrders > 0 ? Math.round(completedSalesBdt / completedOrders) : 0;
    const completionRatePercent =
      totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    const activeProductCount = (params.products || []).filter(
      (p) => p.ownerUid === r.uid && p.publicationStatus === 'PUBLISHED'
    ).length;

    const salesTrend: 'UP' | 'STEADY' | 'NEW' =
      completedOrders >= 1 ? (completionRatePercent >= 50 ? 'UP' : 'STEADY') : 'NEW';

    return {
      resellerUid: r.uid,
      resellerName: r.fullName,
      fullName: r.fullName,
      resellerEmail: r.email,
      accountStatus: r.accountStatus,
      planId: r.planId,
      storeName: store?.name || 'Unconfigured Store',
      storeSlug: store?.slug || '',
      totalOrders,
      totalOrderCount: totalOrders,
      completedOrders,
      deliveredOrderCount: completedOrders,
      cancelledOrders,
      cancelledOrderCount: cancelledOrders,
      pendingOrActiveOrders,
      grossSalesBdt,
      grossOrderValueBdt: grossSalesBdt,
      completedSalesBdt,
      refundsBdt,
      netSalesBdt,
      completedResellerProfitBdt,
      platformCommissionGeneratedBdt,
      platformCommissionBdt: platformCommissionGeneratedBdt,
      averageOrderValueBdt,
      completionRatePercent,
      fulfillmentCompletionRate: completionRatePercent,
      activeProductCount,
      salesTrend,
    };
  });

  return rows.sort((a, b) => {
    const diff = ((b[sortField] as number) || 0) - ((a[sortField] as number) || 0);
    if (diff !== 0) return diff;
    return b.completedSalesBdt - a.completedSalesBdt;
  });
}

/**
 * 6. Reseller Stock Management & Source-Controlled Inventory Integrity (Build Prompt 2 Section 7)
 * External marketplace products (Type B) must follow the actual source stock and sync policy.
 * Resellers must NEVER be allowed to invent or manually inflate stock for a source-controlled product.
 */
export function validateResellerStockAdjustment(params: {
  ownershipType: OwnershipType;
  currentStock: number;
  requestedStock: number;
  reason?: string;
}): {
  valid: boolean;
  errorCode?: string;
  message?: string;
  stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
} {
  if (params.ownershipType === 'MARKETPLACE_IMPORTED') {
    return {
      valid: false,
      errorCode: 'CANNOT_INVENT_SOURCE_CONTROLLED_STOCK',
      message:
        'External marketplace products follow verified source stock synchronization. Resellers cannot manually invent or override stock for source-controlled listings.',
      stockStatus:
        params.currentStock === 0
          ? 'OUT_OF_STOCK'
          : params.currentStock <= 5
          ? 'LOW_STOCK'
          : 'IN_STOCK',
    };
  }

  const nextQty = Number(params.requestedStock);
  if (!Number.isInteger(nextQty) || nextQty < 0) {
    return {
      valid: false,
      errorCode: 'INVALID_STOCK_QUANTITY',
      message: 'Stock quantity must be a non-negative integer.',
      stockStatus: 'OUT_OF_STOCK',
    };
  }

  return {
    valid: true,
    stockStatus: nextQty === 0 ? 'OUT_OF_STOCK' : nextQty <= 5 ? 'LOW_STOCK' : 'IN_STOCK',
  };
}

/**
 * 7. Fraud Checker — Locked by Default & Evidence-Based Policy (Build Prompt 2 Section 8)
 * Never creates fake risk scores or pretends an external fraud check has been performed.
 */
export function evaluateCustomerFraudRisk(params: {
  entitlementEnabled: boolean;
  customerPhone: string;
  historicalOrders: Array<{
    customerPhone: string;
    orderStatus: string;
    totalAmountBdt: number;
  }>;
}): {
  allowed: boolean;
  status: 'LOCKED_BY_SUPER_ADMIN' | 'INSUFFICIENT_HISTORY' | 'HISTORICAL_RECORD_VERIFIED';
  totalHistoricalOrders: number;
  deliveredCount: number;
  cancelledCount: number;
  deliveryCompletionRatio: number | null;
  advisoryNoteEn: string;
  advisoryNoteBn: string;
} {
  if (!params.entitlementEnabled) {
    return {
      allowed: false,
      status: 'LOCKED_BY_SUPER_ADMIN',
      totalHistoricalOrders: 0,
      deliveredCount: 0,
      cancelledCount: 0,
      deliveryCompletionRatio: null,
      advisoryNoteEn:
        'Fraud Checker is locked by default. Super Admin entitlement grant and provider configuration are required.',
      advisoryNoteBn:
        'ফ্রড চেকার ফিচারটি ডিফল্টভাবে লক করা আছে। এটি ব্যবহারের জন্য সুপার অ্যাডমিন অনুমোদন প্রয়োজন।',
    };
  }

  const cleanPhone = String(params.customerPhone || '').replace(/\D/g, '');
  const matching = params.historicalOrders.filter(
    (o) => String(o.customerPhone || '').replace(/\D/g, '') === cleanPhone
  );

  if (matching.length === 0) {
    return {
      allowed: true,
      status: 'INSUFFICIENT_HISTORY',
      totalHistoricalOrders: 0,
      deliveredCount: 0,
      cancelledCount: 0,
      deliveryCompletionRatio: null,
      advisoryNoteEn:
        'No prior order history found in authorized database records for this phone number. Standard COD verification recommended.',
      advisoryNoteBn:
        'এই ফোন নম্বরের কোনো পূর্ববর্তী অর্ডার রেকর্ড পাওয়া যায়নি। সাধারণ ফোনে কনফার্মেশন নিয়ে ডেলিভারি পাঠানোর পরামর্শ দেওয়া হচ্ছে।',
    };
  }

  const deliveredCount = matching.filter((o) => o.orderStatus === 'DELIVERED').length;
  const cancelledCount = matching.filter((o) => o.orderStatus === 'CANCELLED').length;
  const completedOrCancelled = deliveredCount + cancelledCount;
  const ratio =
    completedOrCancelled > 0 ? Math.round((deliveredCount / completedOrCancelled) * 100) : 100;

  return {
    allowed: true,
    status: 'HISTORICAL_RECORD_VERIFIED',
    totalHistoricalOrders: matching.length,
    deliveredCount,
    cancelledCount,
    deliveryCompletionRatio: ratio,
    advisoryNoteEn: `Verified from ${matching.length} historical order(s): ${deliveredCount} delivered, ${cancelledCount} cancelled (${ratio}% completion ratio).`,
    advisoryNoteBn: `মোট ${matching.length}টি পূর্ববর্তী অর্ডার রেকর্ড থেকে যাচাইকৃত: ${deliveredCount}টি ডেলিভারড, ${cancelledCount}টি বাতিল (${ratio}% সফল ডেলিভারি হার)।`,
  };
}

/**
 * 8. Courier Integration — Locked by Default & Honest Booking Policy (Build Prompt 2 Section 9)
 * Never fabricates a tracking number or reports a shipment as booked when provider is unconfirmed.
 */
export function validateCourierShipmentRequest(params: {
  entitlementEnabled: boolean;
  providerName: string;
  hasValidApiCredentials: boolean;
}): {
  booked: boolean;
  errorCode?: 'FEATURE_LOCKED_BY_SUPER_ADMIN' | 'COURIER_CREDENTIALS_NOT_CONFIGURED';
  messageEn: string;
  messageBn: string;
} {
  if (!params.entitlementEnabled) {
    return {
      booked: false,
      errorCode: 'FEATURE_LOCKED_BY_SUPER_ADMIN',
      messageEn:
        'Courier Integration is locked by default. Super Admin must enable the "courier_integration_access" entitlement for your account or plan.',
      messageBn:
        'কুরিয়ার ইন্টিগ্রেশন ডিফল্টভাবে লক করা আছে। সুপার অ্যাডমিন কর্তৃক ফিচারটি সক্রিয় করা আবশ্যক।',
    };
  }

  if (!params.hasValidApiCredentials) {
    return {
      booked: false,
      errorCode: 'COURIER_CREDENTIALS_NOT_CONFIGURED',
      messageEn: `Shipment not booked: No live API key/secret configured for ${params.providerName}. System never fabricates fake tracking numbers.`,
      messageBn: `শিপমেন্ট বুক করা হয়নি: ${params.providerName}-এর লাইভ API ক্রেডেনশিয়াল সংযুক্ত নেই। সিস্টেম কখনোই ফেইক ট্র্যাকিং নম্বর তৈরি করে না।`,
    };
  }

  return {
    booked: true,
    messageEn: `Courier connection verified for ${params.providerName}.`,
    messageBn: `${params.providerName} কুরিয়ার সংযোগ যাচাইকৃত।`,
  };
}

/**
 * 9. Multi-Template Reseller Landing Page Validation
 */
export const LANDING_PAGE_TEMPLATES = [
  'TEMPLATE_01_MOBILE_SALES',
  'HIGH_CONVERSION_FLASH_SALE',
  'LUXURY_STORY_EDITORIAL',
  'VIDEO_VSL_SHOWCASE',
  'BUNDLE_COMBO_SAVER',
] as const;

export type LandingPageTemplateType = (typeof LANDING_PAGE_TEMPLATES)[number];

export function validateLandingPagePayload(params: {
  title: string;
  slug: string;
  templateType: string;
  headlineEn: string;
  headlineBn: string;
  promoPriceBdt: number;
  minAllowedPriceBdt?: number;
}): {
  valid: boolean;
  errorCode?: string;
  normalizedSlug: string;
} {
  const normalizedSlug = String(params.slug || params.title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (!normalizedSlug || normalizedSlug.length < 3) {
    return { valid: false, errorCode: 'INVALID_LANDING_PAGE_SLUG', normalizedSlug };
  }

  if (!LANDING_PAGE_TEMPLATES.includes(params.templateType as LandingPageTemplateType)) {
    return { valid: false, errorCode: 'INVALID_TEMPLATE_TYPE', normalizedSlug };
  }

  if (!params.headlineEn?.trim() && !params.headlineBn?.trim()) {
    return { valid: false, errorCode: 'HEADLINE_REQUIRED', normalizedSlug };
  }

  const price = Number(params.promoPriceBdt);
  if (!Number.isFinite(price) || price <= 0) {
    return { valid: false, errorCode: 'INVALID_PROMO_PRICE', normalizedSlug };
  }

  if (params.minAllowedPriceBdt !== undefined && price < params.minAllowedPriceBdt) {
    return {
      valid: false,
      errorCode: 'BELOW_MINIMUM_PERMITTED_RESELLER_PRICE',
      normalizedSlug,
    };
  }

  return { valid: true, normalizedSlug };
}

/**
 * 10. Bengali & English Number / Currency Formatting
 */
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

export function formatNumber(amount: number, lang: LanguageCode): string {
  const formatted = Math.round(amount).toLocaleString('en-IN');
  return lang === 'bn' ? toBengaliDigits(formatted) : formatted;
}

export function formatBdt(amount: number, lang: LanguageCode): string {
  return `৳${formatNumber(amount, lang)}`;
}

// ============================================================================
// 11. WHITE-LABEL CUSTOMER MARKETPLACE — RESELLER PRIVACY & ROUTING RULES
// ============================================================================

export const FORBIDDEN_CUSTOMER_PAYLOAD_KEYS = [
  'ownerUid',
  'owner_uid',
  'resellerUid',
  'reseller_uid',
  'resellerName',
  'reseller_name',
  'resellerEmail',
  'businessName',
  'business_name',
  'storeId',
  'store_id',
  'storeSlug',
  'store_slug',
  'storeName',
  'store_name',
  'storeLogo',
  'storeContact',
  'costPriceBdt',
  'cost_price_bdt',
  'privatePurchaseCostBdt',
  'private_purchase_cost_bdt',
  'wholesalePriceBdt',
  'wholesale_price_bdt',
  'minimumSellingPriceBdt',
  'minimum_selling_price_bdt',
  'minResellerPriceBdt',
  'totalResellerProfitBdt',
  'total_reseller_profit_bdt',
  'resellerProfitBdt',
  'platformCommissionBdt',
  'platform_commission_bdt',
  'marketplaceProductId',
  'marketplace_product_id',
  'permissionId',
  'permission_id',
  'ownershipType',
  'ownership_type',
  'stockMovementsJson',
  'stock_movements_json',
  'duplicateFlagged',
  'duplicateReason',
] as const;

export interface CustomerMarketplaceEligibilityInput {
  product: {
    id: number;
    ownerUid: string;
    storeId: number;
    productType?: string;
    ownershipType?: string;
    marketplaceProductId?: number | null;
    publicationStatus: string;
    showOnMarketplace?: boolean;
    marketplaceApprovalStatus?: string | null;
    resellEnabled?: boolean;
    resellerPriceBdt?: number | null;
    maxSellingPriceBdt?: number | null;
    sellingPriceBdt: number;
    stockQuantity: number;
    duplicateFlagged?: boolean;
  };
  owner?: {
    uid: string;
    accountStatus: string;
  } | null;
  store?: {
    id: number;
    status: string;
  } | null;
  resellingPermission?: {
    status: string;
    expiresAt?: Date | string | null;
  } | null;
  sourceMarketplaceProduct?: {
    eligibilityStatus?: string;
    publicationStatus?: string;
    minimumSellingPriceBdt?: number;
    minResellerPriceBdt?: number;
  } | null;
}

/**
 * Section 9: Public Marketplace Product Eligibility
 * Only displays products that are published, owned by an APPROVED reseller with a PUBLISHED store,
 * not flagged/suspended, have valid price > 0, and (if Type B Marketplace-Sourced) hold an active
 * APPROVED reselling permission that meets the minimum selling price.
 */
export function isProductEligibleForCustomerMarketplace(
  input: CustomerMarketplaceEligibilityInput
): { eligible: boolean; reason?: string } {
  const { product, owner, store, resellingPermission, sourceMarketplaceProduct } = input;

  if (!product || product.publicationStatus !== 'PUBLISHED') {
    return { eligible: false, reason: 'PRODUCT_NOT_PUBLISHED' };
  }
  if (product.showOnMarketplace !== true) {
    return { eligible: false, reason: 'MARKETPLACE_TOGGLE_OFF' };
  }
  if (product.marketplaceApprovalStatus !== 'APPROVED') {
    return { eligible: false, reason: 'MARKETPLACE_NOT_APPROVED' };
  }
  if (product.duplicateFlagged) {
    return { eligible: false, reason: 'PRODUCT_FLAGGED_OR_SUSPENDED' };
  }
  if (!owner || owner.accountStatus !== 'APPROVED') {
    return { eligible: false, reason: 'RESELLER_NOT_APPROVED' };
  }
  if (!store || store.status !== 'PUBLISHED') {
    return { eligible: false, reason: 'STORE_NOT_PUBLISHED' };
  }
  if (!Number.isFinite(Number(product.sellingPriceBdt)) || Number(product.sellingPriceBdt) <= 0) {
    return { eligible: false, reason: 'INVALID_SELLING_PRICE' };
  }

  const pType = product.productType || product.ownershipType || 'RESELLER_OWNED';
  if (pType === 'MARKETPLACE_SOURCED' || pType === 'MARKETPLACE_IMPORTED') {
    if (!resellingPermission || resellingPermission.status !== 'APPROVED') {
      return { eligible: false, reason: 'MISSING_OR_REVOKED_RESALE_PERMISSION' };
    }
    if (resellingPermission.expiresAt) {
      const exp = new Date(resellingPermission.expiresAt).getTime();
      if (!Number.isNaN(exp) && exp < Date.now()) {
        return { eligible: false, reason: 'EXPIRED_RESALE_PERMISSION' };
      }
    }
    if (sourceMarketplaceProduct) {
      const srcStatus =
        sourceMarketplaceProduct.eligibilityStatus ||
        (sourceMarketplaceProduct.publicationStatus === 'ACTIVE' ? 'ELIGIBLE' : 'INELIGIBLE');
      if (srcStatus !== 'ELIGIBLE') {
        return { eligible: false, reason: 'SOURCE_PRODUCT_INELIGIBLE' };
      }
      const minPrice = Number(
        sourceMarketplaceProduct.minimumSellingPriceBdt ??
          sourceMarketplaceProduct.minResellerPriceBdt ??
          0
      );
      if (Number(product.sellingPriceBdt) < minPrice) {
        return { eligible: false, reason: 'BELOW_SOURCE_MINIMUM_PRICE' };
      }
    }
  }

  return { eligible: true };
}

export interface SalesChannelValidationResult {
  valid: boolean;
  error?: string;
  field?: 'sellingPriceBdt' | 'resellerPriceBdt' | 'maxSellingPriceBdt';
  sellingPriceBdt: number;
  showOnMarketplace: boolean;
  resellEnabled: boolean;
  resellerPriceBdt: number | null;
  maxSellingPriceBdt: number | null;
}

export function validateSalesChannelPricing(input: {
  sellingPriceBdt: unknown;
  showOnMarketplace?: unknown;
  resellEnabled?: unknown;
  resellerPriceBdt?: unknown;
  maxSellingPriceBdt?: unknown;
}): SalesChannelValidationResult {
  const sellingPriceNum = Number(input.sellingPriceBdt);
  const showOnMarketplace = Boolean(input.showOnMarketplace);
  const resellEnabled = Boolean(input.resellEnabled);

  const hasResellerPrice =
    input.resellerPriceBdt !== undefined &&
    input.resellerPriceBdt !== null &&
    String(input.resellerPriceBdt).trim() !== '';
  const hasMaxPrice =
    input.maxSellingPriceBdt !== undefined &&
    input.maxSellingPriceBdt !== null &&
    String(input.maxSellingPriceBdt).trim() !== '';

  const resellerPriceNum = hasResellerPrice ? Number(input.resellerPriceBdt) : null;
  const maxSellingPriceNum = hasMaxPrice ? Number(input.maxSellingPriceBdt) : null;

  if (!Number.isFinite(sellingPriceNum) || sellingPriceNum <= 0) {
    return {
      valid: false,
      field: 'sellingPriceBdt',
      error: 'বিক্রয় মূল্য অবশ্যই ০-এর বেশি হতে হবে।',
      sellingPriceBdt: 0,
      showOnMarketplace,
      resellEnabled,
      resellerPriceBdt: resellerPriceNum,
      maxSellingPriceBdt: maxSellingPriceNum,
    };
  }

  if (resellEnabled) {
    if (resellerPriceNum === null || !Number.isFinite(resellerPriceNum) || resellerPriceNum <= 0) {
      return {
        valid: false,
        field: 'resellerPriceBdt',
        error: 'রিসেল চালু থাকলে রিসেলার প্রাইস ০-এর বেশি দেওয়া বাধ্যতামূলক।',
        sellingPriceBdt: Math.round(sellingPriceNum),
        showOnMarketplace,
        resellEnabled,
        resellerPriceBdt: null,
        maxSellingPriceBdt: maxSellingPriceNum,
      };
    }
    if (
      maxSellingPriceNum === null ||
      !Number.isFinite(maxSellingPriceNum) ||
      maxSellingPriceNum <= resellerPriceNum
    ) {
      return {
        valid: false,
        field: 'maxSellingPriceBdt',
        error: 'সর্বোচ্চ বিক্রয় মূল্য অবশ্যই রিসেলার প্রাইসের চেয়ে বেশি হতে হবে।',
        sellingPriceBdt: Math.round(sellingPriceNum),
        showOnMarketplace,
        resellEnabled,
        resellerPriceBdt: Math.round(resellerPriceNum),
        maxSellingPriceBdt: maxSellingPriceNum,
      };
    }
  }

  return {
    valid: true,
    sellingPriceBdt: Math.round(sellingPriceNum),
    showOnMarketplace,
    resellEnabled,
    resellerPriceBdt:
      resellerPriceNum !== null && Number.isFinite(resellerPriceNum) && resellerPriceNum > 0
        ? Math.round(resellerPriceNum)
        : null,
    maxSellingPriceBdt:
      maxSellingPriceNum !== null && Number.isFinite(maxSellingPriceNum) && maxSellingPriceNum > 0
        ? Math.round(maxSellingPriceNum)
        : null,
  };
}

export interface SanitizedCustomerProduct {
  id: number;
  publicCode: string;
  title: string;
  titleBn: string | null;
  category: string;
  categoryBn: string | null;
  description: string;
  descriptionBn: string | null;
  images: string[];
  sku: string;
  variants: { label: string; options: string[] }[];
  sellingPriceBdt: number;
  compareAtPriceBdt: number | null;
  discountPercent: number;
  stockQuantity: number;
  inStock: boolean;
  shippingInfo: string;
  returnPolicy: string;
  ratingAverage: number;
  ratingCount: number;
  reviews: {
    id: string;
    reviewerName: string;
    rating: number;
    commentEn: string;
    commentBn: string;
    createdAt: string;
  }[];
  createdAt: string | Date | null;
}

/**
 * Section 1, 2, 3: Completely strips Reseller Identity, Store Identity, Cost Price,
 * Wholesale Margin, and Internal Routing IDs from Customer Marketplace Product payloads.
 */
export function sanitizeProductForCustomerMarketplace(rawProduct: any): SanitizedCustomerProduct {
  let images: string[] = [];
  try {
    if (typeof rawProduct.imagesJson === 'string') {
      images = JSON.parse(rawProduct.imagesJson);
    } else if (Array.isArray(rawProduct.images)) {
      images = rawProduct.images;
    } else {
      const gallery =
        typeof rawProduct.galleryJson === 'string' ? JSON.parse(rawProduct.galleryJson) : [];
      images = [rawProduct.imageUrl, ...(Array.isArray(gallery) ? gallery : [])].filter(Boolean);
    }
  } catch {
    images = rawProduct.imageUrl ? [String(rawProduct.imageUrl)] : [];
  }

  let variants: { label: string; options: string[] }[] = [];
  try {
    variants =
      typeof rawProduct.variantsJson === 'string'
        ? JSON.parse(rawProduct.variantsJson)
        : Array.isArray(rawProduct.variants)
        ? rawProduct.variants
        : [];
  } catch {
    variants = [];
  }

  let reviews: any[] = [];
  try {
    reviews =
      typeof rawProduct.reviewsJson === 'string'
        ? JSON.parse(rawProduct.reviewsJson)
        : Array.isArray(rawProduct.reviews)
        ? rawProduct.reviews
        : [];
  } catch {
    reviews = [];
  }

  const sellingPriceBdt = Number(rawProduct.sellingPriceBdt || 0);
  const compareAtPriceBdt =
    rawProduct.compareAtPriceBdt && Number(rawProduct.compareAtPriceBdt) > sellingPriceBdt
      ? Number(rawProduct.compareAtPriceBdt)
      : null;

  const discountPercent = compareAtPriceBdt
    ? Math.round(((compareAtPriceBdt - sellingPriceBdt) / compareAtPriceBdt) * 100)
    : 0;

  const stockQuantity = Math.max(0, Number(rawProduct.stockQuantity || 0));

  const realReviews = reviews
    .filter((r: any) => r && (r.commentEn || r.commentBn || r.comment))
    .map((r: any, idx: number) => ({
      id: String(r.id || `rev_${idx}`),
      reviewerName: String(r.reviewerName || 'Verified Customer'),
      rating: Math.min(5, Math.max(1, Number(r.rating || 5))),
      commentEn: String(r.commentEn || r.comment || ''),
      commentBn: String(r.commentBn || r.commentEn || r.comment || ''),
      createdAt: String(r.createdAt || new Date().toISOString()),
    }));

  const realRatingCount = realReviews.length;
  const realRatingAverage =
    realRatingCount > 0
      ? Number(
          (
            realReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) /
            realRatingCount
          ).toFixed(1)
        )
      : 0;

  const rawReturnPolicy = String(rawProduct.returnPolicy || '7-day official Zavora replacement guarantee')
    .replace(/KenaX/gi, 'Zavora')
    .replace(/WinDeal/gi, 'Zavora');

  return {
    id: Number(rawProduct.id),
    publicCode: `ZVR-${1000 + Number(rawProduct.id)}`,
    title: String(rawProduct.title || ''),
    titleBn: rawProduct.titleBn ? String(rawProduct.titleBn) : null,
    category: String(rawProduct.category || 'General'),
    categoryBn: rawProduct.categoryBn ? String(rawProduct.categoryBn) : null,
    description: String(rawProduct.description || ''),
    descriptionBn: rawProduct.descriptionBn ? String(rawProduct.descriptionBn) : null,
    images,
    sku: `ZVR-${String(rawProduct.sku || rawProduct.id).replace(/^(DHS|NTH|KX|KXP)-/i, '')}`,
    variants,
    sellingPriceBdt,
    compareAtPriceBdt,
    discountPercent,
    stockQuantity,
    inStock: stockQuantity > 0,
    shippingInfo: String(
      rawProduct.shippingDetails ||
        rawProduct.shippingInfo ||
        'ঢাকার ভিতরে ১-২ দিন • ঢাকার বাইরে ২-৪ দিন'
    ),
    returnPolicy: rawReturnPolicy,
    ratingAverage: realRatingAverage,
    ratingCount: realRatingCount,
    reviews: realReviews,
    createdAt: rawProduct.createdAt || null,
  };
}

/**
 * Blocks phone numbers, WhatsApp/Telegram links, and email addresses in marketplace chat
 * to protect hidden-seller platform integrity.
 */
export function containsBlockedContactInfo(rawText: string): {
  blocked: boolean;
  reason?: string;
} {
  const text = String(rawText || '');
  if (!text.trim()) return { blocked: false };

  // Normalize Bengali digits to English digits for phone detection
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  const normalized = text
    .split('')
    .map((ch) => {
      const idx = bnDigits.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    })
    .join('');

  // Check WhatsApp / Telegram / contact links
  if (/(?:wa\.me|api\.whatsapp\.com|whatsapp|t\.me|telegram\.me|imo\.im)/i.test(normalized)) {
    return {
      blocked: true,
      reason: 'নিরাপত্তার স্বার্থে মেসেজে ফোন নম্বর, WhatsApp লিংক বা ইমেইল শেয়ার করা নিষিদ্ধ।',
    };
  }

  // Check email addresses
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(normalized)) {
    return {
      blocked: true,
      reason: 'নিরাপত্তার স্বার্থে মেসেজে ফোন নম্বর, WhatsApp লিংক বা ইমেইল শেয়ার করা নিষিদ্ধ।',
    };
  }

  // Check BD / international phone numbers (strip spaces, hyphens, dots, parentheses between digits)
  const compactDigits = normalized.replace(/[\s\-().+]/g, '');
  if (/(?:\+?88)?01[3-9]\d{8}/.test(compactDigits) || /\d{9,15}/.test(compactDigits)) {
    return {
      blocked: true,
      reason: 'নিরাপত্তার স্বার্থে মেসেজে ফোন নম্বর, WhatsApp লিংক বা ইমেইল শেয়ার করা নিষিদ্ধ।',
    };
  }

  return { blocked: false };
}

export interface AuthorizedCatalogItemForRouting {
  id: number;
  ownerUid: string;
  storeId: number;
  title: string;
  titleBn?: string | null;
  sku: string;
  productType: string;
  sellingPriceBdt: number;
  costPriceBdt: number;
  stockQuantity: number;
  commissionRatePercent: number;
  eligibleForPublicSale: boolean;
}

export interface CustomerCheckoutItemInput {
  productId: number;
  quantity: number;
  selectedVariant?: string;
}

export interface InternalResellerSuborderDraft {
  resellerUid: string;
  storeId: number;
  itemsSnapshot: {
    productId: number;
    title: string;
    titleBn?: string | null;
    sku: string;
    selectedVariant: string;
    quantity: number;
    unitPriceBdt: number;
    unitCostBdt: number;
    lineTotalBdt: number;
    lineProfitBdt: number;
    productType: string;
  }[];
  subtotalBdt: number;
  shippingChargeBdt: number;
  discountBdt: number;
  totalAmountBdt: number;
  totalResellerProfitBdt: number;
  platformCommissionBdt: number;
}

export interface SanitizedCustomerOrderView {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  altCustomerPhone?: string | null;
  customerEmail?: string | null;
  shippingAddress: string;
  district: string;
  thanaArea?: string | null;
  cityZone: string;
  estimatedDelivery?: string;
  estimatedDeliveryBn?: string;
  storeOrderCount?: number;
  storeParcels?: {
    parcelLabel: string;
    itemCount: number;
    subtotalBdt: number;
    shippingChargeBdt: number;
    totalBdt: number;
    estimatedDeliveryBn: string;
  }[];
  deliveryInstructions?: string | null;
  items: {
    productId: number;
    publicCode: string;
    title: string;
    titleBn?: string | null;
    imageUrl?: string | null;
    selectedVariant: string;
    quantity: number;
    unitPriceBdt: number;
    lineTotalBdt: number;
  }[];
  subtotalBdt: number;
  shippingChargeBdt: number;
  discountBdt: number;
  totalAmountBdt: number;
  couponCode?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  courierTrackingInfo: string | null;
  courierPartner?: string | null;
  courierTrackingId?: string | null;
  liveTrackingUrl?: string | null;
  orderStatusLabelBn?: string;
  advanceDeliveryPaidBdt?: number;
  codDueBdt?: number;
  timeline: { status: string; statusLabelBn?: string; timestamp: string; note: string }[];
  customerRequest?: {
    type?: string;
    reason?: string;
    status?: string;
    requestedAt?: string;
  } | null;
  createdAt: string;
}

/**
 * Sections 6, 7, 8: Validates customer cart against authoritative server catalog,
 * routes multi-reseller items into isolated internal reseller suborders while
 * returning a unified white-label customer order view with ZERO reseller identity.
 */
export function routeUnifiedCustomerCheckoutToResellerSuborders(params: {
  customerOrderNumber: string;
  cartItems: CustomerCheckoutItemInput[];
  authorizedCatalogMap: Map<number, AuthorizedCatalogItemForRouting>;
  cityZone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA';
  couponCode?: string | null;
  customerName: string;
  customerPhone: string;
  altCustomerPhone?: string | null;
  customerEmail?: string | null;
  shippingAddress: string;
  district: string;
  thanaArea?: string | null;
  deliveryInstructions?: string | null;
  paymentMethod: string;
  deliveryInsideDhakaBdt?: number;
  deliveryOutsideDhakaBdt?: number;
  splitDeliveryPerStore?: boolean;
}): {
  ok: boolean;
  errorCode?:
    | 'EMPTY_CART'
    | 'PRODUCT_NOT_FOUND_OR_UNAUTHORIZED'
    | 'INSUFFICIENT_STOCK'
    | 'INVALID_QUANTITY'
    | 'INVALID_CUSTOMER_DETAILS'
    | 'INVALID_COUPON';
  invalidProductId?: number;
  messageEn?: string;
  messageBn?: string;
  internalSuborders?: InternalResellerSuborderDraft[];
  customerOrderView?: SanitizedCustomerOrderView;
} {
  if (!params.cartItems || params.cartItems.length === 0) {
    return {
      ok: false,
      errorCode: 'EMPTY_CART',
      messageEn: 'Your shopping bag is empty.',
      messageBn: 'আপনার শপিং ব্যাগ খালি।',
    };
  }

  if (
    !params.customerName?.trim() ||
    !params.customerPhone?.trim() ||
    !params.shippingAddress?.trim()
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_CUSTOMER_DETAILS',
      messageEn: 'Customer name, mobile number, and delivery address are required.',
      messageBn: 'গ্রাহকের নাম, মোবাইল নম্বর এবং ডেলিভারি ঠিকানা প্রদান করা আবশ্যক।',
    };
  }

  // Aggregate requested quantities per productId to prevent split-line stock bypass
  const aggregatedQtyByProduct = new Map<number, number>();
  for (const item of params.cartItems) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return {
        ok: false,
        errorCode: 'INVALID_QUANTITY',
        invalidProductId: Number(item.productId),
        messageEn: 'Quantity must be a positive whole number.',
        messageBn: 'পণ্যের পরিমাণ কমপক্ষে ১ হতে হবে।',
      };
    }
    const pid = Number(item.productId);
    aggregatedQtyByProduct.set(pid, (aggregatedQtyByProduct.get(pid) || 0) + qty);
  }

  for (const [pid, totalRequestedQty] of aggregatedQtyByProduct.entries()) {
    const authProduct = params.authorizedCatalogMap.get(pid);
    if (!authProduct || !authProduct.eligibleForPublicSale) {
      return {
        ok: false,
        errorCode: 'PRODUCT_NOT_FOUND_OR_UNAUTHORIZED',
        invalidProductId: pid,
        messageEn: `Product #${pid} is no longer available for public purchase. Please remove it from your cart.`,
        messageBn: `পণ্য #${pid} বর্তমানে বিক্রয়ের জন্য অনুমোদিত বা উপলব্ধ নয়। অনুগ্রহ করে কার্ট থেকে সরান।`,
      };
    }
    if (authProduct.stockQuantity < totalRequestedQty) {
      return {
        ok: false,
        errorCode: 'INSUFFICIENT_STOCK',
        invalidProductId: pid,
        messageEn: `"${authProduct.title}" has only ${authProduct.stockQuantity} unit(s) left in stock.`,
        messageBn: `"${authProduct.titleBn || authProduct.title}" স্টকে মাত্র ${authProduct.stockQuantity}টি অবশিষ্ট আছে।`,
      };
    }
  }

  // Group items by authoritative resellerUid + storeId
  const groupsByReseller = new Map<
    string,
    {
      resellerUid: string;
      storeId: number;
      commissionRatePercent: number;
      items: InternalResellerSuborderDraft['itemsSnapshot'];
      groupSubtotalBdt: number;
    }
  >();

  const customerItems: SanitizedCustomerOrderView['items'] = [];
  let unifiedSubtotalBdt = 0;

  for (const item of params.cartItems) {
    const pid = Number(item.productId);
    const qty = Number(item.quantity);
    const authProduct = params.authorizedCatalogMap.get(pid)!;
    const variantStr = String(item.selectedVariant || 'Standard').trim() || 'Standard';

    const unitPriceBdt = Number(authProduct.sellingPriceBdt);
    const unitCostBdt = Number(authProduct.costPriceBdt);
    const lineTotalBdt = unitPriceBdt * qty;
    const grossLineMargin = Math.max(0, (unitPriceBdt - unitCostBdt) * qty);
    const lineCommission = Math.round(
      (lineTotalBdt * Number(authProduct.commissionRatePercent || 5)) / 100
    );
    const lineProfitBdt = Math.max(0, grossLineMargin - lineCommission);

    unifiedSubtotalBdt += lineTotalBdt;

    customerItems.push({
      productId: pid,
      publicCode: `KXP-${1000 + pid}`,
      title: authProduct.title,
      titleBn: authProduct.titleBn || null,
      selectedVariant: variantStr,
      quantity: qty,
      unitPriceBdt,
      lineTotalBdt,
    });

    const key = `${authProduct.ownerUid}::${authProduct.storeId}`;
    const existing = groupsByReseller.get(key) || {
      resellerUid: authProduct.ownerUid,
      storeId: authProduct.storeId,
      commissionRatePercent: authProduct.commissionRatePercent || 5,
      items: [],
      groupSubtotalBdt: 0,
    };

    existing.items.push({
      productId: pid,
      title: authProduct.title,
      titleBn: authProduct.titleBn || null,
      sku: authProduct.sku,
      selectedVariant: variantStr,
      quantity: qty,
      unitPriceBdt,
      unitCostBdt,
      lineTotalBdt,
      lineProfitBdt,
      productType: authProduct.productType,
    });
    existing.groupSubtotalBdt += lineTotalBdt;
    groupsByReseller.set(key, existing);
  }

  // Derive authoritative cityZone from district (Gazipur must never become Dhaka)
  const resolvedDistrict = String(params.district || 'Dhaka').trim() || 'Dhaka';
  const resolvedCityZone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' = params.splitDeliveryPerStore
    ? deriveCityZoneFromDistrict(resolvedDistrict)
    : params.district
    ? deriveCityZoneFromDistrict(resolvedDistrict)
    : params.cityZone === 'OUTSIDE_DHAKA'
    ? 'OUTSIDE_DHAKA'
    : 'INSIDE_DHAKA';

  const insideCharge = Math.max(0, Number(params.deliveryInsideDhakaBdt ?? 70));
  const outsideCharge = Math.max(0, Number(params.deliveryOutsideDhakaBdt ?? 130));
  const perStoreBaseCharge = resolvedCityZone === 'INSIDE_DHAKA' ? insideCharge : outsideCharge;

  const groupEntries = Array.from(groupsByReseller.values());
  const splitPerStore = Boolean(params.splitDeliveryPerStore);

  // Per-store shipping calculation (multi-store cart splits delivery honestly per store)
  const storeShippingCharges = groupEntries.map((group) => {
    if (splitPerStore) {
      return perStoreBaseCharge;
    }
    return unifiedSubtotalBdt >= 3500 ? 0 : perStoreBaseCharge;
  });

  const unifiedShippingChargeBdt = splitPerStore
    ? storeShippingCharges.reduce((sum, s) => sum + s, 0)
    : unifiedSubtotalBdt >= 3500
    ? 0
    : perStoreBaseCharge;

  // Honest coupon validation on server (no fake discounts on invalid codes)
  const normalizedCoupon = String(params.couponCode || '').trim().toUpperCase();
  let unifiedDiscountBdt = 0;
  let effectiveShippingBdt = unifiedShippingChargeBdt;
  if (normalizedCoupon) {
    const couponCheck = validateCustomerCouponCode(
      normalizedCoupon,
      unifiedSubtotalBdt,
      unifiedShippingChargeBdt
    );
    if (!couponCheck.valid) {
      return {
        ok: false,
        errorCode: 'INVALID_COUPON',
        messageEn: couponCheck.errorEn,
        messageBn: couponCheck.errorBn,
      };
    }
    if (couponCheck.freeShipping) {
      effectiveShippingBdt = 0;
    }
    unifiedDiscountBdt = couponCheck.discountBdt;
  }

  const unifiedTotalAmountBdt = Math.max(
    0,
    unifiedSubtotalBdt - unifiedDiscountBdt + effectiveShippingBdt
  );

  // Build internal reseller suborders (per-store delivery allocated honestly)
  const internalSuborders: InternalResellerSuborderDraft[] = [];
  const storeParcels: NonNullable<SanitizedCustomerOrderView['storeParcels']> = [];
  const estimatedDeliveryBn = estimateDeliveryWindowBn(resolvedCityZone);
  const estimatedDeliveryEn =
    resolvedCityZone === 'INSIDE_DHAKA' ? '2–3 business days' : '3–5 business days';

  groupEntries.forEach((group, idx) => {
    const shareRatio =
      unifiedSubtotalBdt > 0 ? group.groupSubtotalBdt / unifiedSubtotalBdt : 1 / groupEntries.length;
    const subDiscount =
      idx === 0
        ? unifiedDiscountBdt -
          groupEntries
            .slice(1)
            .reduce((acc, g) => acc + Math.round(unifiedDiscountBdt * (g.groupSubtotalBdt / unifiedSubtotalBdt)), 0)
        : Math.round(unifiedDiscountBdt * shareRatio);
    const subShipping =
      effectiveShippingBdt === 0
        ? 0
        : splitPerStore
        ? storeShippingCharges[idx]
        : idx === 0
        ? effectiveShippingBdt
        : 0;
    const subCommission = Math.round(
      (group.groupSubtotalBdt * Number(group.commissionRatePercent || 5)) / 100
    );
    const subProfit = group.items.reduce((acc, it) => acc + it.lineProfitBdt, 0);
    const subTotal = Math.max(0, group.groupSubtotalBdt - Math.max(0, subDiscount) + subShipping);

    internalSuborders.push({
      resellerUid: group.resellerUid,
      storeId: group.storeId,
      itemsSnapshot: group.items,
      subtotalBdt: group.groupSubtotalBdt,
      shippingChargeBdt: subShipping,
      discountBdt: Math.max(0, subDiscount),
      totalAmountBdt: subTotal,
      totalResellerProfitBdt: subProfit,
      platformCommissionBdt: subCommission,
    });

    storeParcels.push({
      parcelLabel: `পার্সেল ${idx + 1}`,
      itemCount: group.items.reduce((sum, it) => sum + it.quantity, 0),
      subtotalBdt: group.groupSubtotalBdt,
      shippingChargeBdt: subShipping,
      totalBdt: subTotal,
      estimatedDeliveryBn,
    });
  });

  const nowIso = new Date().toISOString();
  const customerOrderView: SanitizedCustomerOrderView = {
    orderNumber: params.customerOrderNumber,
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.trim(),
    altCustomerPhone: params.altCustomerPhone?.trim() || null,
    customerEmail: params.customerEmail?.trim() || null,
    shippingAddress: params.shippingAddress.trim(),
    district: resolvedDistrict,
    thanaArea: params.thanaArea?.trim() || null,
    cityZone: resolvedCityZone,
    estimatedDelivery: estimatedDeliveryEn,
    estimatedDeliveryBn,
    storeOrderCount: internalSuborders.length,
    storeParcels,
    deliveryInstructions: params.deliveryInstructions?.trim() || null,
    items: customerItems,
    subtotalBdt: unifiedSubtotalBdt,
    shippingChargeBdt: effectiveShippingBdt,
    discountBdt: unifiedDiscountBdt,
    totalAmountBdt: unifiedTotalAmountBdt,
    couponCode: normalizedCoupon || null,
    paymentMethod: params.paymentMethod || 'COD',
    paymentStatus: 'PENDING',
    orderStatus: 'PENDING',
    deliveryStatus: 'PENDING_DISPATCH',
    courierTrackingInfo: null,
    timeline: [
      {
        status: 'PENDING',
        timestamp: nowIso,
        note: 'Order placed on Zavora Express and queued for fulfillment.',
      },
    ],
    customerRequest: null,
    createdAt: nowIso,
  };

  return {
    ok: true,
    internalSuborders,
    customerOrderView,
  };
}

/**
 * Aggregates one or more internal reseller suborder rows sharing the same `customerOrderNumber`
 * into a single White-Label Customer Order View with zero reseller or internal routing fields.
 */
export function sanitizeCustomerOrderView(internalOrders: any[]): SanitizedCustomerOrderView | null {
  if (!internalOrders || internalOrders.length === 0) return null;
  const primary = internalOrders[0];
  const unifiedOrderNumber = String(primary.customerOrderNumber || primary.orderNumber);

  const combinedItems: SanitizedCustomerOrderView['items'] = [];
  let subtotalBdt = 0;
  let shippingChargeBdt = 0;
  let discountBdt = 0;
  let totalAmountBdt = 0;

  for (const ord of internalOrders) {
    subtotalBdt += Number(ord.subtotalBdt || 0);
    shippingChargeBdt += Number(ord.shippingChargeBdt || 0);
    discountBdt += Number(ord.discountBdt || 0);
    totalAmountBdt += Number(ord.totalAmountBdt || 0);

    let parsedFulfillments: any[] = [];
    try {
      parsedFulfillments =
        typeof ord.fulfillmentRecordsJson === 'string'
          ? JSON.parse(ord.fulfillmentRecordsJson)
          : Array.isArray(ord.fulfillmentRecords)
          ? ord.fulfillmentRecords
          : [];
    } catch {
      parsedFulfillments = [];
    }
    const firstFulfill = Array.isArray(parsedFulfillments) && parsedFulfillments[0] ? parsedFulfillments[0] : null;

    let parsedItems: any[] = [];
    if (firstFulfill && Array.isArray(firstFulfill.editItems) && firstFulfill.editItems.length > 0) {
      parsedItems = firstFulfill.editItems;
    } else {
      try {
        parsedItems =
          typeof ord.itemsSnapshotJson === 'string'
            ? JSON.parse(ord.itemsSnapshotJson)
            : Array.isArray(ord.items)
            ? ord.items
            : [];
      } catch {
        parsedItems = [];
      }
    }

    for (const item of parsedItems) {
      const pid = Number(item.productId || item.id || 1);
      const qty = Number(item.quantity || 1);
      const unitPriceBdt = Number(item.unitPriceBdt || item.unitSellingPriceBdt || item.sellingPriceBdt || 0);
      combinedItems.push({
        productId: pid,
        publicCode: `ZVR-${1000 + pid}`,
        title: String(item.title || 'Product'),
        titleBn: item.titleBn ? String(item.titleBn) : null,
        imageUrl: item.imageUrl ? String(item.imageUrl) : null,
        selectedVariant: String(item.selectedVariant || item.variant || 'Standard'),
        quantity: qty,
        unitPriceBdt,
        lineTotalBdt: Number(item.lineTotalBdt || unitPriceBdt * qty),
      });
    }
  }

  // Extract courier partner, tracking ID, and live tracking URL from order columns or fulfillmentRecordsJson
  let courierPartner: string | null = primary.courierPartner ? String(primary.courierPartner).trim() : null;
  let courierTrackingId: string | null = primary.courierTrackingId ? String(primary.courierTrackingId).trim() : null;
  let liveTrackingUrl: string | null = null;
  let customAuditTimeline: any[] = [];

  for (const ord of internalOrders) {
    if (!courierPartner && ord.courierPartner && String(ord.courierPartner).trim()) {
      courierPartner = String(ord.courierPartner).trim();
    }
    if (!courierTrackingId && ord.courierTrackingId && String(ord.courierTrackingId).trim()) {
      courierTrackingId = String(ord.courierTrackingId).trim();
    }
    try {
      const fulfillments =
        typeof ord.fulfillmentRecordsJson === 'string'
          ? JSON.parse(ord.fulfillmentRecordsJson)
          : Array.isArray(ord.fulfillmentRecords)
          ? ord.fulfillmentRecords
          : [];
      for (const f of Array.isArray(fulfillments) ? fulfillments : []) {
        if (!courierPartner && f?.courierPartner && String(f.courierPartner).trim()) {
          courierPartner = String(f.courierPartner).trim();
        }
        if (!courierTrackingId && f?.courierTrackingId && String(f.courierTrackingId).trim()) {
          courierTrackingId = String(f.courierTrackingId).trim();
        }
        if (!liveTrackingUrl && f?.courierTrackingLiveLink && String(f.courierTrackingLiveLink).trim()) {
          liveTrackingUrl = String(f.courierTrackingLiveLink).trim();
        }
        if (customAuditTimeline.length === 0 && Array.isArray(f?.auditTimeline) && f.auditTimeline.length > 0) {
          customAuditTimeline = f.auditTimeline;
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const courierTrackingInfo =
    courierPartner || courierTrackingId
      ? `${courierPartner || 'Courier'}${courierTrackingId ? ` • Tracking ID: ${courierTrackingId}` : ''}`
      : null;

  let parsedTimeline: any[] = [];
  try {
    parsedTimeline =
      typeof primary.timelineJson === 'string' ? JSON.parse(primary.timelineJson) : [];
  } catch {
    parsedTimeline = [];
  }

  if (parsedTimeline.length === 0 && customAuditTimeline.length > 0) {
    parsedTimeline = customAuditTimeline.map((entry: any) => ({
      status: String(entry.status || primary.orderStatus || 'PLACED'),
      timestamp: String(entry.timestamp || primary.createdAt || new Date().toISOString()),
      note: String(entry.description || entry.title || 'অর্ডার স্ট্যাটাস আপডেট করা হয়েছে।'),
    }));
  }

  const sanitizedTimeline = parsedTimeline.map((entry: any) => {
    const entryStatus = String(entry.status || primary.orderStatus || 'PLACED');
    return {
      status: entryStatus,
      statusLabelBn: getOrderStatusLabelBn(entryStatus),
      timestamp: String(entry.timestamp || entry.at || primary.createdAt || new Date().toISOString()),
      note: String(entry.note || entry.description || 'Zavora Express থেকে অর্ডার স্ট্যাটাস আপডেট করা হয়েছে।')
        .replace(/store|reseller|seller|kenax/gi, 'Zavora Fulfillment'),
    };
  });

  let customerRequest: any = null;
  try {
    const rawReq =
      typeof primary.customerRequestJson === 'string'
        ? JSON.parse(primary.customerRequestJson)
        : primary.customerRequestJson;
    if (rawReq && rawReq.type) {
      customerRequest = {
        type: String(rawReq.type),
        reason: String(rawReq.reason || ''),
        status: String(rawReq.status || 'OPEN'),
        requestedAt: String(rawReq.requestedAt || ''),
      };
    }
  } catch {
    customerRequest = null;
  }

  const rawStatus = String(primary.orderStatus || 'PLACED');
  const customerFacingStatus = rawStatus === 'PLACED' ? 'PENDING' : rawStatus;
  const district = String(primary.district || 'Dhaka');
  const cityZone = String(primary.cityZone || (district.toLowerCase().includes('dhaka') ? 'INSIDE_DHAKA' : 'OUTSIDE_DHAKA'));
  const estimatedDeliveryBn = cityZone === 'INSIDE_DHAKA' ? '১–২ কর্মদিবস' : '২–৪ কর্মদিবস';
  const advanceDeliveryPaidBdt = Number(primary.advanceDeliveryPaidBdt || 0);

  return {
    orderNumber: unifiedOrderNumber,
    customerName: String(primary.customerName || ''),
    customerPhone: String(primary.customerPhone || ''),
    altCustomerPhone: primary.altCustomerPhone ? String(primary.altCustomerPhone) : null,
    customerEmail: primary.customerEmail ? String(primary.customerEmail) : null,
    shippingAddress: String(primary.shippingAddress || ''),
    district,
    thanaArea: primary.thanaArea ? String(primary.thanaArea) : null,
    cityZone,
    estimatedDelivery: cityZone === 'INSIDE_DHAKA' ? '1-2 business days' : '2-4 business days',
    estimatedDeliveryBn,
    deliveryInstructions: primary.deliveryInstructions
      ? String(primary.deliveryInstructions)
      : null,
    items: combinedItems,
    subtotalBdt,
    shippingChargeBdt,
    discountBdt,
    totalAmountBdt,
    advanceDeliveryPaidBdt,
    codDueBdt: Math.max(0, totalAmountBdt - advanceDeliveryPaidBdt),
    couponCode: primary.couponCode ? String(primary.couponCode) : null,
    paymentMethod: String(primary.paymentMethod || 'COD'),
    paymentStatus: String(primary.paymentStatus || 'PENDING'),
    orderStatus: customerFacingStatus,
    orderStatusLabelBn: getOrderStatusLabelBn(rawStatus),
    deliveryStatus: String(primary.deliveryStatus || 'PENDING_DISPATCH'),
    courierTrackingInfo,
    courierPartner,
    courierTrackingId,
    liveTrackingUrl,
    timeline:
      sanitizedTimeline.length > 0
        ? sanitizedTimeline
        : [
            {
              status: customerFacingStatus,
              statusLabelBn: getOrderStatusLabelBn(rawStatus),
              timestamp: String(primary.createdAt || new Date().toISOString()),
              note: 'অর্ডার গ্রহণ করা হয়েছে।',
            },
          ],
    customerRequest,
    createdAt: String(primary.createdAt || new Date().toISOString()),
  };
}

// ============================================================================
// XIG SERVICES HUB — PURE BUSINESS RULES (PRICING, INTAKE VALIDATION & WORKFLOW)
// ============================================================================

export type ServiceTierKey = 'BASIC' | 'STANDARD' | 'PREMIUM' | 'CUSTOM';

export type ServicePaymentMethod = 'BKASH' | 'NAGAD' | 'ROCKET' | 'WALLET' | 'BANK_TRANSFER';

export type ServicePaymentStatus =
  | 'UNPAID'
  | 'PENDING_VERIFICATION'
  | 'VERIFIED_PAID'
  | 'REFUNDED'
  | 'REJECTED';

export type ServiceOrderStatus =
  | 'PENDING_PAYMENT'
  | 'QUEUED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_RESELLER_INPUT'
  | 'IN_REVIEW'
  | 'DELIVERED'
  | 'REVISION_REQUESTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServicePackageTier {
  tier: ServiceTierKey;
  nameEn: string;
  nameBn: string;
  priceBdt: number;
  deliveryDays: number;
  revisions: number;
  featuresEn: string[];
  featuresBn: string[];
}

export interface ServiceIntakeField {
  key: string;
  labelEn: string;
  labelBn: string;
  placeholderEn?: string;
  placeholderBn?: string;
  required: boolean;
  type: 'text' | 'url' | 'textarea' | 'select';
}

export function calculateServiceOrderPricing(params: {
  packagePriceBdt: number;
  adBudgetBdt?: number;
}): {
  valid: boolean;
  errorCode?: string;
  serviceFeeBdt: number;
  adBudgetBdt: number;
  totalPayableBdt: number;
} {
  const fee = Math.round(Number(params.packagePriceBdt || 0));
  const adBudget = Math.round(Number(params.adBudgetBdt || 0));

  if (!Number.isFinite(fee) || fee <= 0) {
    return {
      valid: false,
      errorCode: 'INVALID_SERVICE_FEE',
      serviceFeeBdt: 0,
      adBudgetBdt: 0,
      totalPayableBdt: 0,
    };
  }

  if (!Number.isFinite(adBudget) || adBudget < 0) {
    return {
      valid: false,
      errorCode: 'INVALID_AD_BUDGET',
      serviceFeeBdt: fee,
      adBudgetBdt: 0,
      totalPayableBdt: fee,
    };
  }

  return {
    valid: true,
    serviceFeeBdt: fee,
    adBudgetBdt: adBudget,
    totalPayableBdt: fee + adBudget,
  };
}

export function validateServiceOrderSubmission(params: {
  resellerRole: string;
  resellerAccountStatus: string;
  serviceIsActive: boolean;
  packagePriceBdt: number;
  adBudgetBdt?: number;
  intakeFields: ServiceIntakeField[];
  intakeResponses: Record<string, any>;
  paymentMethod: ServicePaymentMethod;
  transactionId?: string;
  senderPhone?: string;
}): {
  allowed: boolean;
  errorCode?: string;
  messageEn?: string;
  messageBn?: string;
  pricing?: {
    serviceFeeBdt: number;
    adBudgetBdt: number;
    totalPayableBdt: number;
  };
} {
  if (params.resellerAccountStatus !== 'APPROVED') {
    return {
      allowed: false,
      errorCode: 'RESELLER_NOT_APPROVED',
      messageEn: 'Only approved reseller accounts can order marketing services.',
      messageBn: 'শুধুমাত্র অনুমোদিত রিসেলার অ্যাকাউন্ট থেকে মার্কেটিং সার্ভিস অর্ডার করা যাবে।',
    };
  }

  if (!params.serviceIsActive) {
    return {
      allowed: false,
      errorCode: 'SERVICE_INACTIVE',
      messageEn: 'This service offering is currently paused or unavailable.',
      messageBn: 'এই সার্ভিসটি বর্তমানে সাময়িকভাবে বন্ধ আছে।',
    };
  }

  const pricing = calculateServiceOrderPricing({
    packagePriceBdt: params.packagePriceBdt,
    adBudgetBdt: params.adBudgetBdt,
  });

  if (!pricing.valid) {
    return {
      allowed: false,
      errorCode: pricing.errorCode,
      messageEn: 'Invalid service package fee or ad budget amount.',
      messageBn: 'সার্ভিস ফি অথবা বিজ্ঞাপন বাজেটের পরিমাণ সঠিক নয়।',
    };
  }

  // Validate required intake fields
  for (const field of params.intakeFields || []) {
    if (field.required) {
      const val = String(params.intakeResponses?.[field.key] ?? '').trim();
      if (!val) {
        return {
          allowed: false,
          errorCode: 'MISSING_INTAKE_FIELD',
          messageEn: `Please provide required field: ${field.labelEn}`,
          messageBn: `অনুগ্রহ করে প্রয়োজনীয় তথ্য দিন: ${field.labelBn}`,
        };
      }
    }
  }

  // Validate payment details for mobile banking / bank transfer
  if (['BKASH', 'NAGAD', 'ROCKET', 'BANK_TRANSFER'].includes(params.paymentMethod)) {
    const trx = String(params.transactionId || '').trim();
    const sender = String(params.senderPhone || '').trim();
    if (trx.length < 4 || sender.length < 6) {
      return {
        allowed: false,
        errorCode: 'MISSING_PAYMENT_PROOF',
        messageEn: 'Please provide valid Transaction ID and Sender Phone/Account number for payment verification.',
        messageBn: 'পেমেন্ট ভেরিফিকেশনের জন্য সঠিক ট্রানজেকশন আইডি (TrxID) এবং প্রেরকের নম্বর দিন।',
      };
    }
  }

  return {
    allowed: true,
    pricing: {
      serviceFeeBdt: pricing.serviceFeeBdt,
      adBudgetBdt: pricing.adBudgetBdt,
      totalPayableBdt: pricing.totalPayableBdt,
    },
  };
}

export function computeServicesHubMetrics(ordersList: Array<{
  orderStatus: string;
  paymentStatus: string;
  serviceFeeBdt: number;
  adBudgetBdt: number;
  totalPayableBdt: number;
}>) {
  let totalOrders = 0;
  let activeInProgressCount = 0;
  let deliveredOrCompletedCount = 0;
  let pendingPaymentVerificationCount = 0;
  let totalServiceSpendBdt = 0;
  let verifiedRevenueBdt = 0;
  let totalManagedAdBudgetBdt = 0;

  for (const o of ordersList || []) {
    totalOrders += 1;
    if (['QUEUED', 'IN_PROGRESS', 'WAITING_FOR_RESELLER_INPUT', 'IN_REVIEW', 'REVISION_REQUESTED'].includes(o.orderStatus)) {
      activeInProgressCount += 1;
    }
    if (['DELIVERED', 'COMPLETED'].includes(o.orderStatus)) {
      deliveredOrCompletedCount += 1;
    }
    if (o.paymentStatus === 'PENDING_VERIFICATION') {
      pendingPaymentVerificationCount += 1;
    }
    if (o.orderStatus !== 'CANCELLED') {
      totalServiceSpendBdt += Number(o.totalPayableBdt || 0);
      totalManagedAdBudgetBdt += Number(o.adBudgetBdt || 0);
    }
    if (o.paymentStatus === 'VERIFIED_PAID' && o.orderStatus !== 'CANCELLED') {
      verifiedRevenueBdt += Number(o.totalPayableBdt || 0);
    }
  }

  return {
    totalOrders,
    activeInProgressCount,
    deliveredOrCompletedCount,
    pendingPaymentVerificationCount,
    totalServiceSpendBdt,
    verifiedRevenueBdt,
    totalManagedAdBudgetBdt,
  };
}

// ============================================================================
// RESELLER STOREFRONT CONTACT, FULL CHECKOUT & ADVANCE PAYMENT RULES
// ============================================================================

export function formatResellerWhatsAppUrl(
  rawPhone: string,
  productTitle?: string,
  variant?: string,
  priceBdt?: number
): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return 'https://wa.me/8801712889900';
  const cleanPhone = digits.startsWith('880') ? digits : digits.startsWith('0') ? `880${digits.slice(1)}` : `880${digits}`;
  
  let msg = 'আসসালামু আলাইকুম, আমি আপনার স্টোর থেকে প্রডাক্ট অর্ডার করতে চাই।';
  if (productTitle) {
    msg += `\nপ্রোডাক্ট: ${productTitle}`;
    if (variant && variant !== 'Standard') {
      msg += ` (${variant})`;
    }
    if (priceBdt) {
      msg += `\nমূল্য: ৳${priceBdt}`;
    }
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

export function formatResellerTelUrl(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return 'tel:01712889900';
  const cleanPhone = digits.startsWith('88') ? `+${digits}` : digits.startsWith('0') ? `+88${digits}` : `+880${digits}`;
  return `tel:${cleanPhone}`;
}

export function calculateOrderCheckoutSummary(params: {
  subtotalBdt: number;
  cityZone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA';
  store: {
    deliveryInsideDhakaBdt?: number;
    deliveryOutsideDhakaBdt?: number;
    freeDeliveryMinBdt?: number;
    advancePaymentRequired?: boolean;
    advanceAmountBdt?: number;
    minOrderValueBdt?: number;
  };
}) {
  const subtotal = Math.max(0, Math.round(params.subtotalBdt || 0));
  const minOrder = Math.max(0, Math.round(params.store?.minOrderValueBdt || 0));
  
  if (minOrder > 0 && subtotal < minOrder) {
    return {
      valid: false,
      errorCode: 'BELOW_MINIMUM_ORDER_VALUE',
      errorMessageBn: `সর্বনিম্ন অর্ডারের পরিমাণ ৳${minOrder}। অনুগ্রহ করে আরও প্রডাক্ট কার্টে যুক্ত করুন।`,
      subtotalBdt: subtotal,
      deliveryChargeBdt: 0,
      totalPayableBdt: subtotal,
      advanceRequiredBdt: 0,
      cashOnDeliveryRemainingBdt: subtotal,
    };
  }

  const baseDelivery =
    params.cityZone === 'INSIDE_DHAKA'
      ? Number(params.store?.deliveryInsideDhakaBdt ?? 70)
      : Number(params.store?.deliveryOutsideDhakaBdt ?? 130);

  const freeMin = Number(params.store?.freeDeliveryMinBdt ?? 2500);
  const deliveryCharge = freeMin > 0 && subtotal >= freeMin ? 0 : baseDelivery;
  const totalPayable = subtotal + deliveryCharge;

  const isAdvanceRequired = Boolean(params.store?.advancePaymentRequired);
  const advanceRequired = isAdvanceRequired
    ? Math.min(totalPayable, Number(params.store?.advanceAmountBdt || baseDelivery || 100))
    : 0;

  const remainingCod = Math.max(0, totalPayable - advanceRequired);

  return {
    valid: true,
    subtotalBdt: subtotal,
    deliveryChargeBdt: deliveryCharge,
    totalPayableBdt: totalPayable,
    advanceRequiredBdt: advanceRequired,
    cashOnDeliveryRemainingBdt: remainingCod,
  };
}

export function sanitizeBdMobileNumber(input: string): string {
  // Only keep digits and cap at 11 characters
  return String(input || '').replace(/\D/g, '').slice(0, 11);
}

export function isValidBdMobileNumber(phone: string): boolean {
  const digits = sanitizeBdMobileNumber(phone);
  return /^01[3-9]\d{8}$/.test(digits);
}

export function validateBdMobileInput(phone: string, lang: LanguageCode = 'bn'): {
  valid: boolean;
  cleanPhone: string;
  errorBn: string | null;
  errorEn: string | null;
} {
  const cleanPhone = sanitizeBdMobileNumber(phone);
  if (!cleanPhone) {
    return {
      valid: false,
      cleanPhone: '',
      errorBn: 'মোবাইল নম্বর প্রদান করুন',
      errorEn: 'Please enter a mobile number.',
    };
  }
  if (!/^01[3-9]/.test(cleanPhone)) {
    return {
      valid: false,
      cleanPhone,
      errorBn: 'মোবাইল নম্বর অবশ্যই 013-019 দিয়ে শুরু হতে হবে',
      errorEn: 'Mobile number must start with 013-019.',
    };
  }
  if (cleanPhone.length !== 11) {
    return {
      valid: false,
      cleanPhone,
      errorBn: 'সঠিক মোবাইল নম্বর প্রদান করুন',
      errorEn: 'Please enter a valid mobile number.',
    };
  }
  return {
    valid: true,
    cleanPhone,
    errorBn: null,
    errorEn: null,
  };
}

export function validateCheckoutSubmission(params: {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  cartItems: any[];
}) {
  const name = String(params.customerName || '').trim();
  const phone = sanitizeBdMobileNumber(params.customerPhone);
  const address = String(params.shippingAddress || '').trim();
  const items = Array.isArray(params.cartItems) ? params.cartItems : [];

  if (!name) {
    return { valid: false, errorEn: 'Please enter customer full name.', errorBn: 'অনুগ্রহ করে কাস্টমারের নাম প্রদান করুন।' };
  }
  if (!isValidBdMobileNumber(phone)) {
    return { valid: false, errorEn: 'Please enter a valid mobile number starting with 013-019.', errorBn: 'অনুগ্রহ করে সঠিক মোবাইল নম্বর প্রদান করুন (০১৩-০১৯ দিয়ে শুরু হতে হবে)।' };
  }
  if (!address || address.length < 5) {
    return { valid: false, errorEn: 'Please enter full delivery address.', errorBn: 'অনুগ্রহ করে সম্পূর্ণ ডেলিভারি ঠিকানা প্রদান করুন।' };
  }
  if (items.length === 0) {
    return { valid: false, errorEn: 'Cart is empty.', errorBn: 'আপনার কার্ট ফাঁকা।' };
  }

  return { valid: true };
}

/**
 * Parses Google Drive share URLs into high-performance direct web-embeddable image URLs.
 * Supports /file/d/{id}/view, /open?id={id}, /uc?id={id}, etc.
 */
export function parseGoogleDriveImageUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();

  // Pattern 1: https://drive.google.com/file/d/{id}/...
  const fileDMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileDMatch && fileDMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${fileDMatch[1]}`;
  }

  // Pattern 2: https://drive.google.com/open?id={id} or /uc?id={id}
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
  if (trimmed.includes('drive.google.com') && idParamMatch && idParamMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${idParamMatch[1]}`;
  }

  return trimmed;
}

export type CleanVideoSourceType = 'YOUTUBE' | 'GOOGLE_DRIVE' | 'TIKTOK' | 'FACEBOOK' | 'DIRECT' | 'NONE';

export interface CleanVideoInfo {
  sourceType: CleanVideoSourceType;
  cleanEmbedUrl: string;
  originalUrl: string;
  isValid: boolean;
  error?: string;
}

/**
 * Detects and sanitizes video links from YouTube, Google Drive, TikTok, Facebook, and direct MP4.
 * Generates branding-minimized, clean embed URLs without intrusive platform logos or watermarks.
 */
export function detectAndSanitizeVideoSource(url: string | null | undefined): CleanVideoInfo {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return {
      sourceType: 'NONE',
      cleanEmbedUrl: '',
      originalUrl: '',
      isValid: false,
    };
  }

  const trimmed = url.trim();

  // 1. YouTube & YouTube Shorts
  const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const ytMatch = trimmed.match(ytRegex);
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    return {
      sourceType: 'YOUTUBE',
      cleanEmbedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0&disablekb=0&playsinline=1`,
      originalUrl: trimmed,
      isValid: true,
    };
  }

  // 2. Google Drive Video
  if (trimmed.includes('drive.google.com')) {
    const fileDMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
    const fileId = fileDMatch?.[1] || idParamMatch?.[1];

    if (fileId) {
      return {
        sourceType: 'GOOGLE_DRIVE',
        cleanEmbedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        originalUrl: trimmed,
        isValid: true,
      };
    }
  }

  // 3. TikTok Video
  if (trimmed.includes('tiktok.com')) {
    const tiktokMatch = trimmed.match(/\/video\/(\d+)/i) || trimmed.match(/\/v\/(\d+)/i);
    const videoId = tiktokMatch?.[1];
    if (videoId) {
      return {
        sourceType: 'TIKTOK',
        cleanEmbedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
        originalUrl: trimmed,
        isValid: true,
      };
    }
    // Generic fallback for TikTok link without explicit /video/ID
    return {
      sourceType: 'TIKTOK',
      cleanEmbedUrl: trimmed,
      originalUrl: trimmed,
      isValid: true,
    };
  }

  // 4. Facebook Video
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.watch')) {
    return {
      sourceType: 'FACEBOOK',
      cleanEmbedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=0&width=500`,
      originalUrl: trimmed,
      isValid: true,
    };
  }

  // 5. Direct Video File (MP4, WebM, OGG)
  if (/\.(mp4|webm|ogg)($|\?)/i.test(trimmed)) {
    return {
      sourceType: 'DIRECT',
      cleanEmbedUrl: trimmed,
      originalUrl: trimmed,
      isValid: true,
    };
  }

  // Direct valid https link as fallback
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      sourceType: 'DIRECT',
      cleanEmbedUrl: trimmed,
      originalUrl: trimmed,
      isValid: true,
    };
  }

  return {
    sourceType: 'NONE',
    cleanEmbedUrl: '',
    originalUrl: trimmed,
    isValid: false,
    error: 'Unsupported video URL format. Please provide YouTube, Google Drive, TikTok, Facebook, or MP4 link.',
  };
}

export interface StructuredCategoryTree {
  rootCategories: any[];
  subcategoriesByParentId: Record<number, any[]>;
  childCategoriesByParentId: Record<number, any[]>;
  allById: Record<number, any>;
}

/**
 * Builds 3-tier category hierarchy (Category -> Subcategory -> Child Category).
 */
export function buildCategoryHierarchy(categories: any[]): StructuredCategoryTree {
  const rootCategories: any[] = [];
  const subcategoriesByParentId: Record<number, any[]> = {};
  const childCategoriesByParentId: Record<number, any[]> = {};
  const allById: Record<number, any> = {};

  if (!Array.isArray(categories)) {
    return { rootCategories, subcategoriesByParentId, childCategoriesByParentId, allById };
  }

  // Index all by ID
  categories.forEach((cat) => {
    if (cat && cat.id) {
      allById[cat.id] = cat;
    }
  });

  // Group by level
  categories.forEach((cat) => {
    if (!cat) return;
    const level = cat.level || 'CATEGORY';

    if (level === 'CATEGORY' || !cat.parentId) {
      rootCategories.push(cat);
    } else if (level === 'SUBCATEGORY') {
      const pid = Number(cat.parentId);
      if (!subcategoriesByParentId[pid]) subcategoriesByParentId[pid] = [];
      subcategoriesByParentId[pid].push(cat);
    } else if (level === 'CHILD_CATEGORY') {
      const pid = Number(cat.parentId);
      if (!childCategoriesByParentId[pid]) childCategoriesByParentId[pid] = [];
      childCategoriesByParentId[pid].push(cat);
    }
  });

  // Sort by display order
  rootCategories.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  Object.keys(subcategoriesByParentId).forEach((k) => {
    subcategoriesByParentId[Number(k)].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  });
  Object.keys(childCategoriesByParentId).forEach((k) => {
    childCategoriesByParentId[Number(k)].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  });

  return { rootCategories, subcategoriesByParentId, childCategoriesByParentId, allById };
}

/**
 * Validates Reseller Product creation input with photo upload / drive and video options.
 */
export function validateResellerProductInput(params: {
  title: string;
  sku: string;
  sellingPriceBdt: number;
  stockQuantity: number;
  category: string;
  imageUrl?: string;
  videoUrl?: string;
}) {
  const title = String(params.title || '').trim();
  const sku = String(params.sku || '').trim();
  const price = Number(params.sellingPriceBdt || 0);
  const stock = Number(params.stockQuantity || 0);
  const category = String(params.category || '').trim();
  const imageUrl = String(params.imageUrl || '').trim();

  if (!title || title.length < 3) {
    return { valid: false, errorEn: 'Product title must be at least 3 characters.', errorBn: 'পণ্যের নাম কমপক্ষে ৩ অক্ষরের হতে হবে।' };
  }
  if (!sku || sku.length < 2) {
    return { valid: false, errorEn: 'Please provide a unique SKU identifier.', errorBn: 'অনুগ্রহ করে পণ্যের ইউনিক এসকেইউ (SKU) কোড দিন।' };
  }
  if (isNaN(price) || price <= 0) {
    return { valid: false, errorEn: 'Selling price must be greater than 0 BDT.', errorBn: 'বিক্রয়মূল্য অবশ্যই ০ টাকার বেশি হতে হবে।' };
  }
  if (isNaN(stock) || stock < 0) {
    return { valid: false, errorEn: 'Stock quantity cannot be negative.', errorBn: 'স্টক সংখ্যা ০ এর কম হতে পারে না।' };
  }
  if (!category) {
    return { valid: false, errorEn: 'Please select a product category.', errorBn: 'অনুগ্রহ করে একটি প্রোডাক্ট ক্যাটাগরি নির্বাচন করুন।' };
  }
  if (!imageUrl) {
    return { valid: false, errorEn: 'Please provide a product image or upload a photo.', errorBn: 'অনুগ্রহ করে একটি প্রোডাক্ট ফটো আপলোড করুন বা লিংক দিন।' };
  }

  return { valid: true };
}

/**
 * Validates Reseller Category/Subcategory Add Request.
 */
export function validateCategoryRequestInput(params: {
  requestType: string;
  suggestedNameEn: string;
  suggestedNameBn: string;
  parentCategoryId?: number;
  reason: string;
}) {
  const type = String(params.requestType || 'CATEGORY');
  const nameEn = String(params.suggestedNameEn || '').trim();
  const nameBn = String(params.suggestedNameBn || '').trim();
  const reason = String(params.reason || '').trim();

  if (!nameEn && !nameBn) {
    return { valid: false, errorEn: 'Please enter category name in English or Bengali.', errorBn: 'অনুগ্রহ করে ক্যাটাগরির ইংরেজি বা বাংলা নাম প্রদান করুন।' };
  }
  if ((type === 'SUBCATEGORY' || type === 'CHILD_CATEGORY') && !params.parentCategoryId) {
    return { valid: false, errorEn: 'Please select a parent category for subcategory requests.', errorBn: 'সাব-ক্যাটাগরি রিকোয়েস্টের জন্য মূল ক্যাটাগরি সিলেক্ট করুন।' };
  }
  if (!reason || reason.length < 5) {
    return { valid: false, errorEn: 'Please briefly explain why this category should be added.', errorBn: 'কেন এই ক্যাটাগরি যুক্ত করা প্রয়োজন তা সংক্ষেপে লিখুন।' };
  }

  return { valid: true };
}

export interface MarketplacePolicyDocument {
  id: string;
  titleEn: string;
  titleBn: string;
  contentEn: string;
  contentBn: string;
  showInFooter: boolean;
  isSystemDefault?: boolean;
  updatedAt?: string;
  slug?: string;
  seoTitle?: string;
  seoDescription?: string;
  status?: 'PUBLISHED' | 'DRAFT';
  fontFamily?: string;
  fontSize?: string;
}

export interface MarketplaceSocialLinks {
  facebook: string;
  instagram: string;
  youtube: string;
  whatsapp: string;
  tiktok: string;
  linkedin: string;
}

export interface MarketplaceHeaderDesignConfig {
  logoText: string;
  logoUrl: string;
  logoSize: 'sm' | 'md' | 'lg';
  logoPosition: 'left' | 'center';
  bgColor: string;
  textColor: string;
  headerHeight: 'compact' | 'standard' | 'spacious';
  headerLayout: 'standard' | 'centered_logo' | 'minimal';
  searchBarStyle: 'rounded' | 'pill' | 'sharp';
  searchPlaceholderEn: string;
  searchPlaceholderBn: string;
  searchBarWidth: 'standard' | 'wide' | 'full';
  showTopTrustBar: boolean;
  showAllCategoriesBtn: boolean;
  showNavMenu: boolean;
  showAccountBtn: boolean;
  showWishlistIcon: boolean;
  showCartIcon: boolean;
  showCompareIcon: boolean;
  showNotificationBadge: boolean;
  stickyHeader: boolean;
  showShadowAndBorder: boolean;
  mobileHeaderLayout: 'compact_search_below' | 'inline_minimal';
}

export interface MarketplaceHeroSlideItem {
  id: string;
  enabled: boolean;
  badgeText: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  buttonTextEn: string;
  buttonTextBn: string;
  buttonLink: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  bgColor: string;
  textColor: string;
  textAlign: 'left' | 'center' | 'right';
  imagePosition: 'right' | 'left' | 'background';
  displayMode?: 'TEXT_AND_IMAGE' | 'FULL_IMAGE_ONLY';
  order: number;
}

export interface MarketplaceHeroDesignConfig {
  enabled: boolean;
  layout:
    | 'SPLIT_PROMO'
    | 'FULL_WIDTH_SLIDER'
    | 'SPLIT_IMAGE_TEXT'
    | 'BANNER_OVERLAY'
    | 'MULTI_PROMO_GRID';
  autoSlide: boolean;
  slideDurationSec: number;
  transitionEffect: 'fade' | 'slide';
  showArrows: boolean;
  showDots: boolean;
  showRightPromoBox: boolean;
  fullImageMode?: boolean;
  showSpotlightProducts?: boolean;
  promoBoxTitleEn: string;
  promoBoxTitleBn: string;
  promoBoxSubtitleEn: string;
  promoBoxSubtitleBn: string;
  slides: MarketplaceHeroSlideItem[];
}

export type MarketplaceHomepageSectionKey =
  | 'popular_categories'
  | 'featured_products'
  | 'trending_products'
  | 'best_selling'
  | 'new_arrivals'
  | 'special_offers'
  | 'flash_sale'
  | 'recommended_products'
  | 'discount_products'
  | 'top_rated'
  | 'recently_viewed'
  | 'featured_brands'
  | 'promotional_banners'
  | 'shop_by_category'
  | 'featured_collections'
  | 'recently_added';

export interface MarketplaceHomepageSectionConfig {
  id: MarketplaceHomepageSectionKey;
  enabled: boolean;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  layout: 'GRID' | 'CAROUSEL' | 'SPLIT_STRIP';
  displayLimit: number;
  selectionMethod: 'AUTO' | 'MANUAL';
  manualProductIds: number[];
  desktopColumns: 2 | 3 | 4 | 5 | 6;
  mobileColumns: 1 | 2;
  cardStyleOverride: 'DEFAULT' | MarketplaceProductCardPreset;
  bgColor: string;
  spacing: 'compact' | 'normal' | 'spacious';
  showViewAll: boolean;
  viewAllLink: string;
  order: number;
}

export type MarketplaceCategoryStylePreset =
  | 'BOX'
  | 'CIRCLE'
  | 'TEXT_ONLY'
  | 'ICON_ONLY'
  | 'CAROUSEL'
  | 'IMAGE_CARD';

export interface MarketplaceCategoryDesignConfig {
  stylePreset: MarketplaceCategoryStylePreset;
  desktopColumns: 4 | 5 | 6 | 8;
  mobileLayout: 'GRID_2' | 'HORIZONTAL_SCROLL';
  imageRatio: '1:1' | '4:3' | '16:9';
  cardBgColor: string;
  spacing: 'compact' | 'normal' | 'spacious';
  showSubcategories: boolean;
  showChildCategories: boolean;
  showIcons: boolean;
  showProductCount: boolean;
  hoverEffect: 'lift' | 'border_glow' | 'scale' | 'none';
}

export type MarketplaceProductCardPreset =
  | 'MODERN_MINIMAL'
  | 'CLASSIC_ECOMMERCE'
  | 'COMPACT'
  | 'PREMIUM'
  | 'IMAGE_FOCUSED'
  | 'DETAILED'
  | 'HORIZONTAL'
  | 'GRID_BORDERED'
  | 'FASHION'
  | 'ELECTRONICS';

export type MarketplaceProductCardActionType =
  | 'ADD_TO_CART'
  | 'ORDER_NOW'
  | 'BUY_NOW'
  | 'VIEW_DETAILS'
  | 'QUICK_VIEW'
  | 'NONE';

export interface MarketplaceProductCardDesign {
  preset: MarketplaceProductCardPreset;
  showImage: boolean;
  showTitle: boolean;
  showDescription: boolean;
  showRegularPrice: boolean;
  showDiscountPrice: boolean;
  showDiscountBadge: boolean;
  showStockStatus: boolean;
  showRating: boolean;
  showReviewCount: boolean;
  showCategoryName: boolean;
  showProductCode: boolean;
  showNewArrivalBadge: boolean;
  showBestSellerBadge: boolean;
  showFeaturedBadge: boolean;
  showWishlistBtn: boolean;
  showCompareBtn: boolean;
  showQuickViewBtn: boolean;
  primaryButtonType: MarketplaceProductCardActionType;
  primaryButtonTextEn: string;
  primaryButtonTextBn: string;
  primaryButtonBgColor: string;
  primaryButtonTextColor: string;
  secondaryButtonType: MarketplaceProductCardActionType;
  secondaryButtonTextEn: string;
  secondaryButtonTextBn: string;
  buttonSize: 'sm' | 'md' | 'lg';
  buttonShape: 'rounded' | 'pill' | 'sharp';
  buttonPosition: 'bottom_split' | 'bottom_stacked' | 'hover_overlay';
  imageAspectRatio: '1:1' | '4:5' | '4:3' | '16:9';
  imageHeight: 'sm' | 'md' | 'lg';
  imageFit: 'cover' | 'contain';
  imageBgColor: string;
  hoverImageEffect: 'zoom' | 'secondary_image' | 'none';
  cardBorderRadius: 'none' | 'md' | 'xl' | '2xl';
}

export type MarketplaceFilterKey =
  | 'category'
  | 'subcategory'
  | 'price'
  | 'availability'
  | 'rating'
  | 'discount'
  | 'brand'
  | 'color_variant'
  | 'condition'
  | 'delivery_zone';

export interface MarketplaceFilterModuleItem {
  id: MarketplaceFilterKey;
  enabled: boolean;
  labelEn: string;
  labelBn: string;
  displayType: 'checkbox' | 'radio' | 'pills' | 'range' | 'dropdown';
  defaultExpanded: boolean;
  order: number;
}

export interface MarketplaceFilteringDesign {
  layout: 'LEFT_SIDEBAR' | 'TOP_HORIZONTAL_BAR' | 'DROPDOWN_BAR' | 'COLLAPSIBLE_DRAWER';
  enablePriceFilter: boolean;
  priceFilterMode: 'INTERACTIVE_SLIDER_AND_PRESETS' | 'SLIDER_ONLY' | 'PRESET_BRACKETS_ONLY';
  minPriceLimit: number;
  maxPriceLimit: number;
  priceStep: number;
  allowManualPriceInput: boolean;
  currencySymbol: string;
  showClearAllBtn: boolean;
  showActiveFilterTags: boolean;
  showProductCounts: boolean;
  filters: MarketplaceFilterModuleItem[];
}

export interface MarketplaceNavigationLinkItem {
  id: string;
  labelEn: string;
  labelBn: string;
  target: string;
  enabled: boolean;
}

export interface MarketplaceNavigationDesign {
  showAnnouncementBar: boolean;
  announcementTextEn: string;
  announcementTextBn: string;
  announcementBgColor: string;
  showBreadcrumbs: boolean;
  showMobileBottomNav: boolean;
  navLinks: MarketplaceNavigationLinkItem[];
}

export interface MarketplaceFooterColumnConfig {
  quickLinksTitleEn: string;
  quickLinksTitleBn: string;
  categoriesTitleEn: string;
  categoriesTitleBn: string;
  myAccountTitleEn: string;
  myAccountTitleBn: string;
  policiesTitleEn: string;
  policiesTitleBn: string;
  maxCategoriesCount: number;
  showTrustStrip: boolean;
  showNewsletter: boolean;
  newsletterTitleEn: string;
  newsletterTitleBn: string;
  showPaymentIcons: boolean;
  paymentMethods: string[];
  footerBgColor: string;
  footerTextColor: string;
  footerLinkHoverColor: string;
  footerLayout: '5_COLUMN_CLASSIC' | '4_COLUMN_MODERN' | 'MINIMAL_COMPACT';
  mobileAccordionFooter: boolean;
  enabledSocialKeys: Array<keyof MarketplaceSocialLinks>;
  quickLinks: MarketplaceNavigationLinkItem[];
  myAccountLinks: MarketplaceNavigationLinkItem[];
}

export interface MarketplaceTypographyGlobalDesign {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  headingColor: string;
  borderColor: string;
  primaryFontFamily: string;
  headingFontFamily: string;
  headingScale: 'sm' | 'md' | 'lg';
  bodyFontSize: '13px' | '14px' | '15px';
  cardRadius: '8px' | '12px' | '16px' | '20px';
  containerMaxWidth: '1280px' | '1440px' | '1600px';
  shadowStyle: 'none' | 'subtle' | 'medium' | 'elevated';
}

export interface MarketplaceResponsiveDesign {
  desktopGridCols: 3 | 4 | 5;
  tabletGridCols: 2 | 3;
  mobileGridCols: 1 | 2;
  mobileCompactCards: boolean;
  mobileStickyBottomBar: boolean;
  mobileFilterDrawer: boolean;
}

export interface MarketplaceDesignSystem {
  header: MarketplaceHeaderDesignConfig;
  hero: MarketplaceHeroDesignConfig;
  bodySections: MarketplaceHomepageSectionConfig[];
  categoryDesign: MarketplaceCategoryDesignConfig;
  productCard: MarketplaceProductCardDesign;
  filtering: MarketplaceFilteringDesign;
  navigation: MarketplaceNavigationDesign;
  footerDesign: MarketplaceFooterColumnConfig;
  typography: MarketplaceTypographyGlobalDesign;
  responsive: MarketplaceResponsiveDesign;
  lastPublishedAt?: string;
}

export interface MarketplaceFooterCmsConfig {
  brandTaglineEn: string;
  brandTaglineBn: string;
  aboutDescriptionEn: string;
  aboutDescriptionBn: string;
  supportPhone: string;
  supportEmail: string;
  headquartersAddressEn: string;
  headquartersAddressBn: string;
  supportHoursEn: string;
  supportHoursBn: string;
  copyrightTextEn: string;
  copyrightTextBn: string;
  socialLinks: MarketplaceSocialLinks;
  policies: MarketplacePolicyDocument[];
  design?: MarketplaceDesignSystem;
}

export const DEFAULT_MARKETPLACE_DESIGN: MarketplaceDesignSystem = {
  header: {
    logoText: 'ZAVORA Express',
    logoUrl: '',
    logoSize: 'md',
    logoPosition: 'left',
    bgColor: '#FFFFFF',
    textColor: '#0F172A',
    headerHeight: 'standard',
    headerLayout: 'standard',
    searchBarStyle: 'rounded',
    searchPlaceholderEn: 'Search products by name, category, or SKU code...',
    searchPlaceholderBn: 'পণ্যের নাম, ক্যাটাগরি বা কোড (KXP-...) দিয়ে খুঁজুন...',
    searchBarWidth: 'wide',
    showTopTrustBar: true,
    showAllCategoriesBtn: true,
    showNavMenu: true,
    showAccountBtn: true,
    showWishlistIcon: true,
    showCartIcon: true,
    showCompareIcon: true,
    showNotificationBadge: true,
    stickyHeader: true,
    showShadowAndBorder: true,
    mobileHeaderLayout: 'compact_search_below',
  },
  hero: {
    enabled: true,
    layout: 'SPLIT_PROMO',
    autoSlide: true,
    slideDurationSec: 5,
    transitionEffect: 'fade',
    showArrows: true,
    showDots: true,
    showRightPromoBox: false,
    fullImageMode: false,
    showSpotlightProducts: true,
    promoBoxTitleEn: 'Special Offers',
    promoBoxTitleBn: 'বিশেষ অফার',
    promoBoxSubtitleEn: 'Active offers and deals will appear here when published.',
    promoBoxSubtitleBn: 'সক্রিয় অফার ও ডিল প্রকাশ করা হলে এখানে দেখা যাবে।',
    slides: [
      {
        id: 'hero_slide_1',
        enabled: true,
        badgeText: 'ZAVORA EXPRESS MARKETPLACE',
        titleEn: 'ZAVORA Express — Multi-Vendor Online Shopping',
        titleBn: 'ZAVORA Express — ফ্যাশন, ইলেকট্রনিক্স ও লাইফস্টাইল মার্কেটপ্লেস',
        subtitleEn:
          'Browse products from multiple sellers with nationwide Cash on Delivery and 7-day return support.',
        subtitleBn:
          'একাধিক সেলারের পণ্য এক জায়গায় দেখুন, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি ও ৭ দিনের রিটার্ন সুবিধা সহ।',
        buttonTextEn: 'Explore Collection',
        buttonTextBn: 'কালেকশন দেখুন',
        buttonLink: '#catalog',
        desktopImageUrl: '',
        mobileImageUrl: '',
        bgColor: '#061A40',
        textColor: '#FFFFFF',
        textAlign: 'left',
        imagePosition: 'background',
        displayMode: 'TEXT_AND_IMAGE',
        order: 1,
      },
      {
        id: 'hero_slide_2',
        enabled: true,
        badgeText: 'নতুন কালেকশন · ক্যাশ অন ডেলিভারি',
        titleEn: 'Electronics, Heritage Jamdani & Artisan Crafts',
        titleBn: 'গ্যাজেট, ঐতিহ্যবাহী জামদানি ও লাইফস্টাইল কালেকশন',
        subtitleEn:
          'Enjoy nationwide Cash on Delivery across all 64 districts with open-box inspection.',
        subtitleBn:
          'সমগ্র বাংলাদেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি ও ডেলিভারি ম্যানের সামনে পণ্য চেক করে গ্রহণের সুবিধা।',
        buttonTextEn: 'View Collection',
        buttonTextBn: 'কালেকশন দেখুন',
        buttonLink: '#offers',
        desktopImageUrl: '',
        mobileImageUrl: '',
        bgColor: '#1E1B4B',
        textColor: '#FFFFFF',
        textAlign: 'left',
        imagePosition: 'background',
        displayMode: 'TEXT_AND_IMAGE',
        order: 2,
      },
    ],
  },
  bodySections: [
    {
      id: 'featured_products',
      enabled: true,
      titleEn: 'Featured Products',
      titleBn: 'ফিচার্ড প্রোডাক্টস (Featured)',
      subtitleEn: 'Handpicked verified products from top sellers',
      subtitleBn: 'সেরা সেলারদের বাছাইকৃত ভেরিফাইড পণ্যসমূহ',
      layout: 'CAROUSEL',
      displayLimit: 12,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 4,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 1,
    },
    {
      id: 'trending_products',
      enabled: true,
      titleEn: 'Trending & Best-Selling',
      titleBn: 'ট্রেন্ডিং ও বেস্ট-সেলিং (Best Sellers)',
      subtitleEn: 'Most popular customer favorites this week',
      subtitleBn: 'গ্রাহকদের সবচেয়ে পছন্দের বেস্ট-সেলিং কালেকশন',
      layout: 'CAROUSEL',
      displayLimit: 12,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 4,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 2,
    },
    {
      id: 'new_arrivals',
      enabled: true,
      titleEn: 'New Arrivals',
      titleBn: 'নতুন কালেকশন (New Arrivals)',
      subtitleEn: 'Freshly added authentic items',
      subtitleBn: 'মার্কেটপ্লেসে সদ্য যুক্ত হওয়া নতুন পণ্য',
      layout: 'CAROUSEL',
      displayLimit: 12,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 4,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 3,
    },
    {
      id: 'special_offers',
      enabled: true,
      titleEn: 'Special Offers & Discounts',
      titleBn: 'স্পেশাল অফার ও ডিসকাউন্ট (Special Offers)',
      subtitleEn: 'Biggest markdowns and bundle deals',
      subtitleBn: 'সর্বোচ্চ ছাড় ও স্পেশাল ডিসকাউন্ট ডিল',
      layout: 'CAROUSEL',
      displayLimit: 12,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 4,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 4,
    },
    {
      id: 'popular_categories',
      enabled: true,
      titleEn: 'Shop by Category',
      titleBn: 'ক্যাটাগরি অনুযায়ী শপিং করুন (Shop by Category)',
      subtitleEn: 'Browse all verified product categories',
      subtitleBn: 'পছন্দের ক্যাটাগরি নির্বাচন করুন',
      layout: 'GRID',
      displayLimit: 12,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 6,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: false,
      viewAllLink: '#categories',
      order: 5,
    },
    {
      id: 'flash_sale',
      enabled: false,
      titleEn: 'Flash Sale Spotlight',
      titleBn: 'ফ্ল্যাশ সেল স্পটলাইট (Flash Sale)',
      subtitleEn: 'Limited-time express price drops',
      subtitleBn: 'সীমিত সময়ের জন্য বিশেষ মূল্যছাড়',
      layout: 'GRID',
      displayLimit: 6,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 3,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFF7ED',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 6,
    },
    {
      id: 'best_selling',
      enabled: false,
      titleEn: 'Best Selling Products',
      titleBn: 'বেস্ট সেলিং প্রোডাক্টস',
      subtitleEn: 'Highest rated & most ordered products',
      subtitleBn: 'সর্বাধিক অর্ডারকৃত প্রোডাক্ট সমূহ',
      layout: 'GRID',
      displayLimit: 6,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 3,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 7,
    },
    {
      id: 'recommended_products',
      enabled: false,
      titleEn: 'Recommended For You',
      titleBn: 'আপনার জন্য রিকমেন্ডেড (Recommended)',
      subtitleEn: 'Curated picks tailored to your taste',
      subtitleBn: 'আপনার পছন্দের সাথে মিল রেখে বাছাইকৃত',
      layout: 'GRID',
      displayLimit: 6,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 3,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 8,
    },
    {
      id: 'top_rated',
      enabled: false,
      titleEn: 'Top Rated 4.8★+ Products',
      titleBn: 'টপ রেটেড ৪.৮★+ প্রোডাক্টস',
      subtitleEn: 'Highest customer satisfaction scores',
      subtitleBn: 'গ্রাহকদের সর্বোচ্চ রেটিং প্রাপ্ত পণ্য',
      layout: 'GRID',
      displayLimit: 6,
      selectionMethod: 'AUTO',
      manualProductIds: [],
      desktopColumns: 3,
      mobileColumns: 2,
      cardStyleOverride: 'DEFAULT',
      bgColor: '#FFFFFF',
      spacing: 'normal',
      showViewAll: true,
      viewAllLink: '#catalog',
      order: 9,
    },
  ],
  categoryDesign: {
    stylePreset: 'BOX',
    desktopColumns: 6,
    mobileLayout: 'GRID_2',
    imageRatio: '1:1',
    cardBgColor: '#F8FAFC',
    spacing: 'normal',
    showSubcategories: true,
    showChildCategories: true,
    showIcons: true,
    showProductCount: false,
    hoverEffect: 'border_glow',
  },
  productCard: {
    preset: 'CLASSIC_ECOMMERCE',
    showImage: true,
    showTitle: true,
    showDescription: false,
    showRegularPrice: true,
    showDiscountPrice: true,
    showDiscountBadge: true,
    showStockStatus: true,
    showRating: true,
    showReviewCount: true,
    showCategoryName: true,
    showProductCode: true,
    showNewArrivalBadge: true,
    showBestSellerBadge: true,
    showFeaturedBadge: true,
    showWishlistBtn: true,
    showCompareBtn: true,
    showQuickViewBtn: false,
    primaryButtonType: 'ADD_TO_CART',
    primaryButtonTextEn: '+ Bag',
    primaryButtonTextBn: '+ ব্যাগ',
    primaryButtonBgColor: '#061A40',
    primaryButtonTextColor: '#FFFFFF',
    secondaryButtonType: 'VIEW_DETAILS',
    secondaryButtonTextEn: 'Details',
    secondaryButtonTextBn: 'বিস্তারিত',
    buttonSize: 'md',
    buttonShape: 'rounded',
    buttonPosition: 'bottom_split',
    imageAspectRatio: '4:3',
    imageHeight: 'md',
    imageFit: 'cover',
    imageBgColor: '#F1F5F9',
    hoverImageEffect: 'zoom',
    cardBorderRadius: 'xl',
  },
  filtering: {
    layout: 'LEFT_SIDEBAR',
    enablePriceFilter: true,
    priceFilterMode: 'INTERACTIVE_SLIDER_AND_PRESETS',
    minPriceLimit: 0,
    maxPriceLimit: 15000,
    priceStep: 100,
    allowManualPriceInput: true,
    currencySymbol: '৳',
    showClearAllBtn: true,
    showActiveFilterTags: true,
    showProductCounts: true,
    filters: [
      {
        id: 'price',
        enabled: true,
        labelEn: 'Price Range',
        labelBn: 'মূল্য সীমা (Price Range)',
        displayType: 'range',
        defaultExpanded: true,
        order: 1,
      },
      {
        id: 'availability',
        enabled: true,
        labelEn: 'Availability',
        labelBn: 'স্টক স্ট্যাটাস (Availability)',
        displayType: 'checkbox',
        defaultExpanded: true,
        order: 2,
      },
      {
        id: 'rating',
        enabled: true,
        labelEn: 'Customer Rating',
        labelBn: 'কাস্টমার রেটিং (Customer Rating)',
        displayType: 'radio',
        defaultExpanded: true,
        order: 3,
      },
      {
        id: 'discount',
        enabled: true,
        labelEn: 'Discount Offer',
        labelBn: 'ডিসকাউন্ট অফার (Discount)',
        displayType: 'pills',
        defaultExpanded: true,
        order: 4,
      },
      {
        id: 'color_variant',
        enabled: true,
        labelEn: 'Size & Variant Options',
        labelBn: 'সাইজ ও ভ্যারিয়েন্ট (Variants)',
        displayType: 'pills',
        defaultExpanded: false,
        order: 5,
      },
      {
        id: 'delivery_zone',
        enabled: true,
        labelEn: 'Delivery Speed & COD',
        labelBn: 'ডেলিভারি সুবিধা (Delivery)',
        displayType: 'checkbox',
        defaultExpanded: false,
        order: 6,
      },
    ],
  },
  navigation: {
    showAnnouncementBar: true,
    announcementTextEn: 'ZAVORA Express · Multi-Vendor Online Marketplace',
    announcementTextBn: 'ZAVORA Express · মাল্টি-ভেন্ডর অনলাইন মার্কেটপ্লেস',
    announcementBgColor: '#061A40',
    showBreadcrumbs: true,
    showMobileBottomNav: true,
    navLinks: [
      { id: 'home', labelEn: 'Marketplace Home', labelBn: 'মার্কেটপ্লেস হোম', target: 'MARKETPLACE', enabled: true },
      { id: 'track', labelEn: 'Track Order', labelBn: 'অর্ডার ট্র্যাক', target: 'TRACK_ORDER', enabled: true },
      { id: 'support', labelEn: 'Support', labelBn: 'কাস্টমার সাপোর্ট', target: 'SUPPORT_POLICIES', enabled: true },
    ],
  },
  footerDesign: {
    quickLinksTitleEn: 'Quick Links',
    quickLinksTitleBn: 'কুইক লিংকস',
    categoriesTitleEn: 'Categories',
    categoriesTitleBn: 'ক্যাটাগরিসমূহ',
    myAccountTitleEn: 'My Account',
    myAccountTitleBn: 'মাই অ্যাকাউন্ট',
    policiesTitleEn: 'Legal & Policies',
    policiesTitleBn: 'পলিসি ও শর্তাবলী',
    maxCategoriesCount: 6,
    showTrustStrip: true,
    showNewsletter: false,
    newsletterTitleEn: 'Subscribe for Exclusive Deals',
    newsletterTitleBn: 'স্পেশাল অফার পেতে সাবস্ক্রাইব করুন',
    showPaymentIcons: true,
    paymentMethods: ['Cash on Delivery', 'bKash', 'Nagad'],
    footerBgColor: '#FFFFFF',
    footerTextColor: '#475569',
    footerLinkHoverColor: '#EA580C',
    footerLayout: '5_COLUMN_CLASSIC',
    mobileAccordionFooter: false,
    enabledSocialKeys: ['facebook', 'instagram', 'youtube', 'whatsapp', 'tiktok', 'linkedin'],
    quickLinks: [
      { id: 'ql_home', labelEn: 'Marketplace Home', labelBn: 'মার্কেটপ্লেস হোম', target: 'MARKETPLACE', enabled: true },
      { id: 'ql_new', labelEn: 'New Arrivals', labelBn: 'নতুন কালেকশন', target: 'NEW_ARRIVALS', enabled: true },
      { id: 'ql_track', labelEn: 'Track Your Order', labelBn: 'অর্ডার ট্র্যাকিং', target: 'TRACK_ORDER', enabled: true },
      { id: 'ql_faq', labelEn: 'FAQ & Help', labelBn: 'সাধারণ জিজ্ঞাসা (FAQ)', target: 'FAQ', enabled: true },
      { id: 'ql_support', labelEn: 'Customer Support', labelBn: 'কাস্টমার সাপোর্ট', target: 'CUSTOMER_SUPPORT', enabled: true },
    ],
    myAccountLinks: [
      { id: 'ma_profile', labelEn: 'My Profile & Address', labelBn: 'আমার প্রোফাইল ও ঠিকানা', target: 'ACCOUNT_PROFILE', enabled: true },
      { id: 'ma_orders', labelEn: 'Order History', labelBn: 'অর্ডার হিস্ট্রি', target: 'MY_ORDERS', enabled: true },
      { id: 'ma_wishlist', labelEn: 'Wishlist', labelBn: 'উইশলিস্ট', target: 'WISHLIST', enabled: true },
      { id: 'ma_cart', labelEn: 'Shopping Bag', labelBn: 'শপিং ব্যাগ', target: 'CART', enabled: true },
      { id: 'ma_checkout', labelEn: 'Express Checkout', labelBn: 'দ্রুত চেকআউট', target: 'CHECKOUT', enabled: true },
    ],
  },
  typography: {
    primaryColor: '#061A40',
    secondaryColor: '#1E1B4B',
    accentColor: '#EA580C',
    backgroundColor: '#F8FAFC',
    textColor: '#0F172A',
    headingColor: '#061A40',
    borderColor: '#E2E8F0',
    primaryFontFamily: 'Inter, Hind Siliguri, sans-serif',
    headingFontFamily: 'Inter, Hind Siliguri, sans-serif',
    headingScale: 'md',
    bodyFontSize: '14px',
    cardRadius: '12px',
    containerMaxWidth: '1440px',
    shadowStyle: 'subtle',
  },
  responsive: {
    desktopGridCols: 3,
    tabletGridCols: 2,
    mobileGridCols: 2,
    mobileCompactCards: true,
    mobileStickyBottomBar: true,
    mobileFilterDrawer: true,
  },
};

export const DEFAULT_MARKETPLACE_FOOTER_CMS: MarketplaceFooterCmsConfig = {
  brandTaglineEn: 'Official Retail & Verified Lifestyle Marketplace',
  brandTaglineBn: 'অফিশিয়াল রিটেইল ও ভেরিফাইড লাইফস্টাইল মার্কেটপ্লেস',
  aboutDescriptionEn:
    'Zavora Express Marketplace is Bangladesh’s trusted retail destination for authentic apparel, artisan crafts, electronics, and lifestyle essentials with nationwide Cash on Delivery and verified quality inspection.',
  aboutDescriptionBn:
    'Zavora Express মার্কেটপ্লেস বাংলাদেশের একটি বিশ্বস্ত অনলাইন শপিং প্ল্যাটফর্ম। প্রতিটি পণ্য ভেরিফাইড সেলার ও কোয়ালিটি চেকিংয়ের মাধ্যমে সারা বাংলাদেশে ক্যাশ অন ডেলিভারিতে পৌঁছে দেওয়া হয়।',
  supportPhone: '',
  supportEmail: '',
  headquartersAddressEn: '',
  headquartersAddressBn: '',
  supportHoursEn: '9:00 AM – 11:00 PM (7 Days a Week)',
  supportHoursBn: 'সকাল ৯:০০ – রাত ১১:০০ (সপ্তাহে ৭ দিন)',
  copyrightTextEn: '© 2026 Zavora Express. All Rights Reserved.',
  copyrightTextBn: '© ২০২৬ Zavora Express। সর্বস্বত্ব সংরক্ষিত।',
  socialLinks: {
    facebook: '',
    instagram: '',
    youtube: '',
    whatsapp: '',
    tiktok: '',
    linkedin: '',
  },
  policies: [
    {
      id: 'PRIVACY',
      slug: 'privacy-policy',
      titleEn: 'Privacy Policy',
      titleBn: 'প্রাইভেসি পলিসি (গোপনীয়তা নীতি)',
      contentEn:
        'Your personal data (name, phone number, delivery address, and order history) is strictly protected and used exclusively for order fulfillment, courier dispatch, and customer support. We never sell or share customer data with unauthorized third-party advertisers.',
      contentBn:
        'আপনার ব্যক্তিগত তথ্য (নাম, মোবাইল নম্বর, ডেলিভারি ঠিকানা এবং অর্ডার হিস্ট্রি) সর্বোচ্চ নিরাপত্তায় সংরক্ষিত থাকে এবং শুধুমাত্র অর্ডার ডেলিভারি ও কাস্টমার সাপোর্টের কাজে ব্যবহৃত হয়। আমরা কোনো তৃতীয় পক্ষের কাছে গ্রাহকের তথ্য বিক্রি বা শেয়ার করি না।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'TERMS',
      slug: 'terms-and-conditions',
      titleEn: 'Terms & Conditions',
      titleBn: 'টার্মস অ্যান্ড কন্ডিশনস (শর্তাবলী)',
      contentEn:
        'By placing an order on Zavora Express, you confirm that your provided delivery contact details are accurate. Product prices are listed in Bangladeshi Taka (BDT) inclusive of applicable retail taxes. Zavora Express reserves the right to verify high-value COD orders via phone prior to dispatch.',
      contentBn:
        'Zavora Express মার্কেটপ্লেসে অর্ডার করার মাধ্যমে আপনি নিশ্চিত করছেন যে আপনার প্রদত্ত নাম, ফোন নম্বর ও ডেলিভারি ঠিকানা সঠিক। সকল পণ্যের মূল্য বাংলাদেশি টাকায় (BDT) প্রদর্শিত। বড় অংকের ক্যাশ অন ডেলিভারি অর্ডারের ক্ষেত্রে কুরিয়ারে পাঠানোর পূর্বে ফোনে কনফার্মেশন নেওয়া হতে পারে।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'RETURN_REFUND',
      slug: 'return-and-refund-policy',
      titleEn: 'Return & Refund Policy',
      titleBn: 'রিটার্ন ও রিফান্ড পলিসি',
      contentEn:
        'We offer a 7-Day Easy Return & Replacement guarantee for damaged, defective, or incorrect items. Please inspect your parcel in front of the delivery agent or record an unboxing video within 24 hours of delivery. Approved refunds are processed within 3–5 business days via bKash, Nagad, or bank transfer.',
      contentBn:
        'ত্রুটিপূর্ণ, ক্ষতিগ্রস্ত বা ভুল পণ্য ডেলিভারি হলে ডেলিভারির ৭ দিনের মধ্যে সহজ রিটার্ন ও রিপ্লেসমেন্ট সুবিধা রয়েছে। ডেলিভারি ম্যানের সামনে পণ্য চেক করুন অথবা আনবক্সিং ভিডিও সংরক্ষণ করুন। রিফান্ড অনুমোদিত হওয়ার ৩–৫ কার্যদিবসের মধ্যে বিকাশ, নগদ বা ব্যাংকে টাকা ফেরত দেওয়া হয়।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'SHIPPING',
      slug: 'shipping-policy',
      titleEn: 'Shipping & Delivery Policy',
      titleBn: 'শিপিং ও ডেলিভারি নীতিমালা',
      contentEn:
        'Inside Dhaka City: 24–48 hours express home delivery (৳80; FREE on orders ৳3,500+). Outside Dhaka (All 64 Districts): 2–4 business days via Steadfast, Pathao, or RedX (৳130; FREE on orders ৳3,500+). Real-time tracking is available via your ZVR Order ID.',
      contentBn:
        'ঢাকা সিটির ভেতরে ২৪–৪৮ ঘণ্টায় দ্রুত হোম ডেলিভারি (চার্জ ৳৮০; ৳৩,৫০০+ অর্ডারে ফ্রি ডেলিভারি)। ঢাকার বাইরে সমগ্র বাংলাদেশের ৬৪ জেলায় ২–৪ কার্যদিবসে ডেলিভারি (চার্জ ৳১৩০; ৳৩,৫০০+ অর্ডারে ফ্রি)। প্রতিটি অর্ডারের সাথে রিয়েল-টাইম ট্র্যাকিং কোড প্রদান করা হয়।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'CANCELLATION',
      slug: 'cancellation-policy',
      titleEn: 'Order Cancellation Policy',
      titleBn: 'অর্ডার ক্যানসেলেশন পলিসি',
      contentEn:
        'Customers can cancel any unshipped order (in PLACED or CONFIRMED state) free of charge from the My Orders or Track Order section, or by contacting our support hotline before the parcel is handed over to the courier.',
      contentBn:
        'অর্ডার কুরিয়ারে হ্যান্ডওভার করার পূর্বে (PLACED বা CONFIRMED অবস্থায়) গ্রাহক যেকোনো সময় মাই অর্ডারস প্যানেল অথবা হেল্পলাইনে যোগাযোগ করে সম্পূর্ণ বিনামূল্যে অর্ডার বাতিল করতে পারবেন।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'FAQ',
      slug: 'faq',
      titleEn: 'Frequently Asked Questions (FAQ)',
      titleBn: 'সাধারণ জিজ্ঞাসা (FAQ)',
      contentEn:
        'Q1: Do I need an account to shop? — No, guest checkout is supported, or you can sign in to save addresses.\nQ2: Can I check the product on delivery? — Yes, open-box inspection in front of the delivery agent is supported.\nQ3: How do I use a coupon? — Enter an active coupon code at checkout when a promotion is running.',
      contentBn:
        'প্রশ্ন ১: অর্ডার করতে কি অ্যাকাউন্ট খোলা বাধ্যতামূলক? — না, গেস্ট হিসেবে সরাসরি অর্ডার করা যায়।\nপ্রশ্ন ২: পণ্য হাতে পেয়ে মূল্য পরিশোধ করা যাবে কি? — হ্যাঁ, ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে।\nপ্রশ্ন ৩: ডিসকাউন্ট কুপন কীভাবে ব্যবহার করব? — কোনো ক্যাম্পেইন চালু থাকলে চেকআউট পেজে সক্রিয় কুপন কোড লিখুন।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'ABOUT',
      slug: 'about-us',
      titleEn: 'About Zavora Express',
      titleBn: 'আমাদের সম্পর্কে (About Us)',
      contentEn:
        'Zavora Express is a curated multi-category retail marketplace in Bangladesh. Every product listed in our catalog undergoes strict quality verification, authentic material grading, and transparent retail pricing before reaching our customers.',
      contentBn:
        'Zavora Express বাংলাদেশের একটি বিশ্বস্ত মাল্টি-ক্যাটাগরি অনলাইন শপিং প্ল্যাটফর্ম। আমাদের প্রতিটি পণ্য ভেরিফাইড সেলারদের কাছ থেকে মান নিয়ন্ত্রণ ও কোয়ালিটি ভেরিফিকেশনের মাধ্যমে গ্রাহকের কাছে পৌঁছে দেওয়া হয়।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'CONTACT',
      slug: 'contact-us',
      titleEn: 'Contact & Customer Care',
      titleBn: 'যোগাযোগ ও কাস্টমার কেয়ার',
      contentEn:
        'Customer Care Hotline: +880 1700-000000 (9:00 AM – 11:00 PM Daily)\nOfficial Support Email: support@zavoraexpress.com\nDhaka, Bangladesh.',
      contentBn:
        'হটলাইন: +880 1700-000000 (প্রতিদিন সকাল ৯টা থেকে রাত ১১টা)\nঅফিশিয়াল ইমেইল: support@zavoraexpress.com\nঢাকা, বাংলাদেশ।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'COOKIE',
      slug: 'cookie-policy',
      titleEn: 'Cookie Policy',
      titleBn: 'কুকি পলিসি (Cookie Policy)',
      contentEn:
        'We use essential session cookies and local browser storage to preserve your shopping bag, wishlist items, language preference, and secure customer login session.',
      contentBn:
        'আপনার শপিং কার্ট, উইশলিস্ট, ভাষা নির্বাচন এবং নিরাপদ লগইন সেশন সংরক্ষণের জন্য আমরা ব্রাউজারের স্ট্যান্ডার্ড কুকি ও লোকাল স্টোরেজ ব্যবহার করি।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'PAYMENT',
      slug: 'payment-policy',
      titleEn: 'Payment Policy',
      titleBn: 'পেমেন্ট পলিসি (Payment Policy)',
      contentEn:
        'ZAVORA Express supports Cash on Delivery (COD) nationwide as well as verified bKash and Nagad mobile banking payments with instant transaction verification.',
      contentBn:
        'ZAVORA Express-এ সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (COD) এবং ভেরিফাইড বিকাশ ও নগদ পেমেন্ট সুবিধা রয়েছে।',
      showInFooter: true,
      isSystemDefault: true,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
  ],
  design: DEFAULT_MARKETPLACE_DESIGN,
};

/**
 * Sanitizes rich-text HTML or Markdown pasted from ChatGPT, MS Word, Google Docs, or the editor.
 * Preserves bold, italic, underline, strikethrough, headings (H1-H6), bullet/numbered lists,
 * tables, blockquotes, links, highlights (<mark>), font-size, font-family, and colors,
 * while stripping dangerous tags (<script>, <iframe>, <object>) and inline event handlers.
 */
export function sanitizeRichTextHtml(rawInput: string): string {
  if (typeof rawInput !== 'string') return '';
  let text = rawInput.trim();
  if (!text) return '';

  // Remove dangerous blocks and event handlers
  text = text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');

  // If the input contains no HTML tags at all but has Markdown formatting (e.g. copied from ChatGPT plain text),
  // convert common Markdown syntax (headings, **bold**, *italic*, bullet lists, numbered lists) into rich HTML!
  const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(text);
  if (!hasHtmlTags) {
    const hasMarkdownPatterns =
      /(^|\n)#{1,6}\s+/.test(text) ||
      /\*\*[^*]+\*\*/.test(text) ||
      /(^|\n)\s*[-*•]\s+/.test(text) ||
      /(^|\n)\s*\d+\.\s+/.test(text);

    if (hasMarkdownPatterns) {
      const lines = text.split(/\r?\n/);
      const out: string[] = [];
      let inUl = false;
      let inOl = false;

      const formatInlineMd = (line: string) =>
        line
          .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/__([^_]+)__/g, '<strong>$1</strong>')
          .replace(/\*([^*]+)\*/g, '<em>$1</em>')
          .replace(/==([^=]+)==/g, '<mark>$1</mark>');

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          if (inUl) {
            out.push('</ul>');
            inUl = false;
          }
          if (inOl) {
            out.push('</ol>');
            inOl = false;
          }
          continue;
        }

        const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
        if (headingMatch) {
          if (inUl) {
            out.push('</ul>');
            inUl = false;
          }
          if (inOl) {
            out.push('</ol>');
            inOl = false;
          }
          const level = headingMatch[1].length;
          out.push(`<h${level}>${formatInlineMd(headingMatch[2])}</h${level}>`);
          continue;
        }

        const ulMatch = line.match(/^[-*•]\s+(.*)$/);
        if (ulMatch) {
          if (inOl) {
            out.push('</ol>');
            inOl = false;
          }
          if (!inUl) {
            out.push('<ul>');
            inUl = true;
          }
          out.push(`<li>${formatInlineMd(ulMatch[1])}</li>`);
          continue;
        }

        const olMatch = line.match(/^\d+\.\s+(.*)$/);
        if (olMatch) {
          if (inUl) {
            out.push('</ul>');
            inUl = false;
          }
          if (!inOl) {
            out.push('<ol>');
            inOl = true;
          }
          out.push(`<li>${formatInlineMd(olMatch[1])}</li>`);
          continue;
        }

        if (inUl) {
          out.push('</ul>');
          inUl = false;
        }
        if (inOl) {
          out.push('</ol>');
          inOl = false;
        }
        out.push(`<p>${formatInlineMd(line)}</p>`);
      }

      if (inUl) out.push('</ul>');
      if (inOl) out.push('</ol>');
      return out.join('\n');
    }
  }

  return text;
}

export function sanitizeMarketplaceDesign(rawDesign?: any): MarketplaceDesignSystem {
  const d = rawDesign && typeof rawDesign === 'object' ? rawDesign : {};
  const rawHeader = d.header && typeof d.header === 'object' ? d.header : {};
  const rawHero = d.hero && typeof d.hero === 'object' ? d.hero : {};
  const rawCat = d.categoryDesign && typeof d.categoryDesign === 'object' ? d.categoryDesign : {};
  const rawCard = d.productCard && typeof d.productCard === 'object' ? d.productCard : {};
  const rawFilter = d.filtering && typeof d.filtering === 'object' ? d.filtering : {};
  const rawNav = d.navigation && typeof d.navigation === 'object' ? d.navigation : {};
  const rawFooter = d.footerDesign && typeof d.footerDesign === 'object' ? d.footerDesign : {};
  const rawTypo = d.typography && typeof d.typography === 'object' ? d.typography : {};
  const rawResp = d.responsive && typeof d.responsive === 'object' ? d.responsive : {};

  // Merge homepage body sections preserving default sections & custom order
  let bodySections: MarketplaceHomepageSectionConfig[] = DEFAULT_MARKETPLACE_DESIGN.bodySections.map(
    (sec) => ({ ...sec })
  );
  if (Array.isArray(d.bodySections) && d.bodySections.length > 0) {
    const incomingMap = new Map<string, any>();
    d.bodySections.forEach((item: any, idx: number) => {
      if (item && typeof item.id === 'string') {
        incomingMap.set(item.id, { ...item, order: typeof item.order === 'number' ? item.order : idx + 1 });
      }
    });
    bodySections = DEFAULT_MARKETPLACE_DESIGN.bodySections
      .map((defSec) => {
        const inc = incomingMap.get(defSec.id);
        if (!inc) return { ...defSec };
        return {
          ...defSec,
          enabled: inc.enabled !== undefined ? Boolean(inc.enabled) : defSec.enabled,
          titleEn: typeof inc.titleEn === 'string' && inc.titleEn.trim() ? inc.titleEn.trim() : defSec.titleEn,
          titleBn: typeof inc.titleBn === 'string' && inc.titleBn.trim() ? inc.titleBn.trim() : defSec.titleBn,
          subtitleEn: typeof inc.subtitleEn === 'string' ? inc.subtitleEn : defSec.subtitleEn,
          subtitleBn: typeof inc.subtitleBn === 'string' ? inc.subtitleBn : defSec.subtitleBn,
          layout: ['GRID', 'CAROUSEL', 'SPLIT_STRIP'].includes(inc.layout) ? inc.layout : defSec.layout,
          displayLimit:
            typeof inc.displayLimit === 'number' && inc.displayLimit >= 2 && inc.displayLimit <= 36
              ? inc.displayLimit
              : defSec.displayLimit,
          selectionMethod: (inc.selectionMethod === 'MANUAL' ? 'MANUAL' : 'AUTO') as 'AUTO' | 'MANUAL',
          manualProductIds: Array.isArray(inc.manualProductIds)
            ? inc.manualProductIds.map(Number).filter((n: number) => Number.isFinite(n))
            : defSec.manualProductIds,
          desktopColumns: [2, 3, 4, 5, 6].includes(Number(inc.desktopColumns))
            ? (Number(inc.desktopColumns) as 2 | 3 | 4 | 5 | 6)
            : defSec.desktopColumns,
          mobileColumns: [1, 2].includes(Number(inc.mobileColumns))
            ? (Number(inc.mobileColumns) as 1 | 2)
            : defSec.mobileColumns,
          cardStyleOverride: inc.cardStyleOverride || 'DEFAULT',
          bgColor: typeof inc.bgColor === 'string' && inc.bgColor ? inc.bgColor : defSec.bgColor,
          spacing: ['compact', 'normal', 'spacious'].includes(inc.spacing) ? inc.spacing : defSec.spacing,
          showViewAll: inc.showViewAll !== undefined ? Boolean(inc.showViewAll) : defSec.showViewAll,
          viewAllLink: typeof inc.viewAllLink === 'string' ? inc.viewAllLink : defSec.viewAllLink,
          order: typeof inc.order === 'number' ? inc.order : defSec.order,
        };
      })
      .sort((a, b) => a.order - b.order);
  }

  // Merge Hero Slides
  let slides: MarketplaceHeroSlideItem[] = DEFAULT_MARKETPLACE_DESIGN.hero.slides.map((s) => ({ ...s }));
  if (Array.isArray(rawHero.slides) && rawHero.slides.length > 0) {
    slides = rawHero.slides
      .filter((s: any) => s && typeof s === 'object')
      .map((s: any, idx: number) => ({
        id: typeof s.id === 'string' && s.id ? s.id : `hero_slide_${idx + 1}`,
        enabled: s.enabled !== undefined ? Boolean(s.enabled) : true,
        badgeText: typeof s.badgeText === 'string' ? s.badgeText : 'ZAVORA EXPRESS OFFICIAL',
        titleEn: typeof s.titleEn === 'string' && s.titleEn.trim() ? s.titleEn.trim() : 'ZAVORA Express Marketplace',
        titleBn: typeof s.titleBn === 'string' && s.titleBn.trim() ? s.titleBn.trim() : 'ZAVORA Express মার্কেটপ্লেস',
        subtitleEn: typeof s.subtitleEn === 'string' ? s.subtitleEn : '',
        subtitleBn: typeof s.subtitleBn === 'string' ? s.subtitleBn : '',
        buttonTextEn: typeof s.buttonTextEn === 'string' ? s.buttonTextEn : 'Shop Now',
        buttonTextBn: typeof s.buttonTextBn === 'string' ? s.buttonTextBn : 'এখনই কিনুন',
        buttonLink: typeof s.buttonLink === 'string' ? s.buttonLink : '#catalog',
        desktopImageUrl: typeof s.desktopImageUrl === 'string' ? s.desktopImageUrl : '',
        mobileImageUrl: typeof s.mobileImageUrl === 'string' ? s.mobileImageUrl : '',
        bgColor: typeof s.bgColor === 'string' && s.bgColor ? s.bgColor : '#061A40',
        textColor: typeof s.textColor === 'string' && s.textColor ? s.textColor : '#FFFFFF',
        textAlign: ['left', 'center', 'right'].includes(s.textAlign) ? s.textAlign : 'left',
        imagePosition: ['right', 'left', 'background'].includes(s.imagePosition) ? s.imagePosition : 'background',
        displayMode: s.displayMode === 'FULL_IMAGE_ONLY' ? 'FULL_IMAGE_ONLY' : 'TEXT_AND_IMAGE',
        order: typeof s.order === 'number' ? s.order : idx + 1,
      }))
      .sort((a: MarketplaceHeroSlideItem, b: MarketplaceHeroSlideItem) => a.order - b.order);
  }

  // Merge Filters
  let filters: MarketplaceFilterModuleItem[] = DEFAULT_MARKETPLACE_DESIGN.filtering.filters.map((f) => ({
    ...f,
  }));
  if (Array.isArray(rawFilter.filters) && rawFilter.filters.length > 0) {
    const fMap = new Map<string, any>();
    rawFilter.filters.forEach((f: any, idx: number) => {
      if (f && typeof f.id === 'string') {
        fMap.set(f.id, { ...f, order: typeof f.order === 'number' ? f.order : idx + 1 });
      }
    });
    filters = DEFAULT_MARKETPLACE_DESIGN.filtering.filters
      .map((defF) => {
        const inc = fMap.get(defF.id);
        if (!inc) return { ...defF };
        return {
          ...defF,
          enabled: inc.enabled !== undefined ? Boolean(inc.enabled) : defF.enabled,
          labelEn: typeof inc.labelEn === 'string' && inc.labelEn.trim() ? inc.labelEn.trim() : defF.labelEn,
          labelBn: typeof inc.labelBn === 'string' && inc.labelBn.trim() ? inc.labelBn.trim() : defF.labelBn,
          displayType: ['checkbox', 'radio', 'pills', 'range', 'dropdown'].includes(inc.displayType)
            ? inc.displayType
            : defF.displayType,
          defaultExpanded:
            inc.defaultExpanded !== undefined ? Boolean(inc.defaultExpanded) : defF.defaultExpanded,
          order: typeof inc.order === 'number' ? inc.order : defF.order,
        };
      })
      .sort((a, b) => a.order - b.order);
  }

  return {
    header: {
      ...DEFAULT_MARKETPLACE_DESIGN.header,
      ...rawHeader,
    },
    hero: {
      ...DEFAULT_MARKETPLACE_DESIGN.hero,
      ...rawHero,
      fullImageMode: Boolean(rawHero.fullImageMode),
      showSpotlightProducts:
        rawHero.showSpotlightProducts !== undefined ? Boolean(rawHero.showSpotlightProducts) : true,
      slides,
    },
    bodySections,
    categoryDesign: {
      ...DEFAULT_MARKETPLACE_DESIGN.categoryDesign,
      ...rawCat,
    },
    productCard: {
      ...DEFAULT_MARKETPLACE_DESIGN.productCard,
      ...rawCard,
    },
    filtering: {
      ...DEFAULT_MARKETPLACE_DESIGN.filtering,
      ...rawFilter,
      minPriceLimit:
        typeof rawFilter.minPriceLimit === 'number' && rawFilter.minPriceLimit >= 0
          ? rawFilter.minPriceLimit
          : DEFAULT_MARKETPLACE_DESIGN.filtering.minPriceLimit,
      maxPriceLimit:
        typeof rawFilter.maxPriceLimit === 'number' && rawFilter.maxPriceLimit > 0
          ? rawFilter.maxPriceLimit
          : DEFAULT_MARKETPLACE_DESIGN.filtering.maxPriceLimit,
      priceStep:
        typeof rawFilter.priceStep === 'number' && rawFilter.priceStep >= 1
          ? rawFilter.priceStep
          : DEFAULT_MARKETPLACE_DESIGN.filtering.priceStep,
      filters,
    },
    navigation: {
      ...DEFAULT_MARKETPLACE_DESIGN.navigation,
      ...rawNav,
      navLinks: Array.isArray(rawNav.navLinks)
        ? rawNav.navLinks
        : DEFAULT_MARKETPLACE_DESIGN.navigation.navLinks,
    },
    footerDesign: {
      ...DEFAULT_MARKETPLACE_DESIGN.footerDesign,
      ...rawFooter,
      quickLinks: Array.isArray(rawFooter.quickLinks)
        ? rawFooter.quickLinks
        : DEFAULT_MARKETPLACE_DESIGN.footerDesign.quickLinks,
      myAccountLinks: Array.isArray(rawFooter.myAccountLinks)
        ? rawFooter.myAccountLinks
        : DEFAULT_MARKETPLACE_DESIGN.footerDesign.myAccountLinks,
      paymentMethods: Array.isArray(rawFooter.paymentMethods)
        ? rawFooter.paymentMethods
        : DEFAULT_MARKETPLACE_DESIGN.footerDesign.paymentMethods,
      enabledSocialKeys: Array.isArray(rawFooter.enabledSocialKeys)
        ? rawFooter.enabledSocialKeys
        : DEFAULT_MARKETPLACE_DESIGN.footerDesign.enabledSocialKeys,
    },
    typography: {
      ...DEFAULT_MARKETPLACE_DESIGN.typography,
      ...rawTypo,
    },
    responsive: {
      ...DEFAULT_MARKETPLACE_DESIGN.responsive,
      ...rawResp,
    },
    lastPublishedAt:
      typeof d.lastPublishedAt === 'string' ? d.lastPublishedAt : new Date().toISOString(),
  };
}

/**
 * Sanitizes and merges incoming Super Admin Marketplace Design, Footer & Policy CMS payload with defaults.
 * Preserves both edited system policies, custom policies, and full 12-module MarketplaceDesignSystem.
 */
export function sanitizeMarketplaceFooterCms(rawInput: any): MarketplaceFooterCmsConfig {
  if (!rawInput || typeof rawInput !== 'object') {
    return {
      ...DEFAULT_MARKETPLACE_FOOTER_CMS,
      socialLinks: { ...DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks },
      policies: DEFAULT_MARKETPLACE_FOOTER_CMS.policies.map((p) => ({ ...p })),
      design: sanitizeMarketplaceDesign(DEFAULT_MARKETPLACE_DESIGN),
    };
  }

  const str = (val: any, fallback: string) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;

  const rawSocial = rawInput.socialLinks && typeof rawInput.socialLinks === 'object' ? rawInput.socialLinks : {};
  const socialLinks: MarketplaceSocialLinks = {
    facebook: typeof rawSocial.facebook === 'string' ? rawSocial.facebook.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.facebook,
    instagram: typeof rawSocial.instagram === 'string' ? rawSocial.instagram.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.instagram,
    youtube: typeof rawSocial.youtube === 'string' ? rawSocial.youtube.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.youtube,
    whatsapp: typeof rawSocial.whatsapp === 'string' ? rawSocial.whatsapp.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.whatsapp,
    tiktok: typeof rawSocial.tiktok === 'string' ? rawSocial.tiktok.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.tiktok,
    linkedin: typeof rawSocial.linkedin === 'string' ? rawSocial.linkedin.trim() : DEFAULT_MARKETPLACE_FOOTER_CMS.socialLinks.linkedin,
  };

  let policies: MarketplacePolicyDocument[] = [];
  if (Array.isArray(rawInput.policies) && rawInput.policies.length > 0) {
    const seenIds = new Set<string>();
    for (const item of rawInput.policies) {
      if (!item || typeof item !== 'object') continue;
      const rawTitleEn = typeof item.titleEn === 'string' ? item.titleEn.trim() : '';
      const rawTitleBn = typeof item.titleBn === 'string' ? item.titleBn.trim() : '';
      if (!rawTitleEn && !rawTitleBn) continue;

      const cleanId =
        typeof item.id === 'string' && item.id.trim()
          ? item.id
              .trim()
              .toUpperCase()
              .replace(/[^A-Z0-9_-]/g, '_')
          : `POLICY_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      if (seenIds.has(cleanId)) continue;
      seenIds.add(cleanId);

      const defaultMatch = DEFAULT_MARKETPLACE_FOOTER_CMS.policies.find((d) => d.id === cleanId);
      const rawContentEn =
        typeof item.contentEn === 'string' && item.contentEn.trim()
          ? sanitizeRichTextHtml(item.contentEn)
          : typeof item.contentBn === 'string' && item.contentBn.trim()
          ? sanitizeRichTextHtml(item.contentBn)
          : defaultMatch?.contentEn || '';
      const rawContentBn =
        typeof item.contentBn === 'string' && item.contentBn.trim()
          ? sanitizeRichTextHtml(item.contentBn)
          : typeof item.contentEn === 'string' && item.contentEn.trim()
          ? sanitizeRichTextHtml(item.contentEn)
          : defaultMatch?.contentBn || '';

      policies.push({
        id: cleanId,
        slug:
          typeof item.slug === 'string' && item.slug.trim()
            ? item.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
            : defaultMatch?.slug || cleanId.toLowerCase().replace(/_/g, '-'),
        titleEn: rawTitleEn || rawTitleBn || defaultMatch?.titleEn || 'Marketplace Policy',
        titleBn: rawTitleBn || rawTitleEn || defaultMatch?.titleBn || 'মার্কেটপ্লেস নীতিমালা',
        contentEn: rawContentEn,
        contentBn: rawContentBn,
        showInFooter: item.showInFooter !== undefined ? Boolean(item.showInFooter) : true,
        isSystemDefault: Boolean(defaultMatch || item.isSystemDefault),
        status: item.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
        seoTitle: typeof item.seoTitle === 'string' ? item.seoTitle.trim() : '',
        seoDescription: typeof item.seoDescription === 'string' ? item.seoDescription.trim() : '',
        fontFamily:
          typeof item.fontFamily === 'string' && item.fontFamily.trim()
            ? item.fontFamily.trim()
            : defaultMatch?.fontFamily || 'Inter, Hind Siliguri, sans-serif',
        fontSize:
          typeof item.fontSize === 'string' && item.fontSize.trim()
            ? item.fontSize.trim()
            : defaultMatch?.fontSize || '14px',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      });
    }
  }

  if (policies.length === 0) {
    policies = DEFAULT_MARKETPLACE_FOOTER_CMS.policies.map((p) => ({ ...p }));
  }

  return {
    brandTaglineEn: str(rawInput.brandTaglineEn, DEFAULT_MARKETPLACE_FOOTER_CMS.brandTaglineEn),
    brandTaglineBn: str(rawInput.brandTaglineBn, DEFAULT_MARKETPLACE_FOOTER_CMS.brandTaglineBn),
    aboutDescriptionEn: str(rawInput.aboutDescriptionEn, DEFAULT_MARKETPLACE_FOOTER_CMS.aboutDescriptionEn),
    aboutDescriptionBn: str(rawInput.aboutDescriptionBn, DEFAULT_MARKETPLACE_FOOTER_CMS.aboutDescriptionBn),
    supportPhone: str(rawInput.supportPhone, DEFAULT_MARKETPLACE_FOOTER_CMS.supportPhone),
    supportEmail: str(rawInput.supportEmail, DEFAULT_MARKETPLACE_FOOTER_CMS.supportEmail),
    headquartersAddressEn: str(rawInput.headquartersAddressEn, DEFAULT_MARKETPLACE_FOOTER_CMS.headquartersAddressEn),
    headquartersAddressBn: str(rawInput.headquartersAddressBn, DEFAULT_MARKETPLACE_FOOTER_CMS.headquartersAddressBn),
    supportHoursEn: str(rawInput.supportHoursEn, DEFAULT_MARKETPLACE_FOOTER_CMS.supportHoursEn),
    supportHoursBn: str(rawInput.supportHoursBn, DEFAULT_MARKETPLACE_FOOTER_CMS.supportHoursBn),
    copyrightTextEn: str(rawInput.copyrightTextEn, DEFAULT_MARKETPLACE_FOOTER_CMS.copyrightTextEn),
    copyrightTextBn: str(rawInput.copyrightTextBn, DEFAULT_MARKETPLACE_FOOTER_CMS.copyrightTextBn),
    socialLinks,
    policies,
    design: sanitizeMarketplaceDesign(rawInput.design),
  };
}

export const MARKETPLACE_DESIGN_STORAGE_KEY = 'zavora_marketplace_design_published_v1';
export const MARKETPLACE_DESIGN_DRAFT_KEY = 'zavora_marketplace_design_draft_v1';

export function loadMarketplaceDesignLocal(): MarketplaceFooterCmsConfig {
  if (typeof window === 'undefined') {
    return sanitizeMarketplaceFooterCms(DEFAULT_MARKETPLACE_FOOTER_CMS);
  }
  try {
    const raw = window.localStorage.getItem(MARKETPLACE_DESIGN_STORAGE_KEY);
    if (raw) {
      return sanitizeMarketplaceFooterCms(JSON.parse(raw));
    }
  } catch {
    // ignore storage errors
  }
  return sanitizeMarketplaceFooterCms(DEFAULT_MARKETPLACE_FOOTER_CMS);
}

export function saveMarketplaceDesignLocal(
  config: MarketplaceFooterCmsConfig,
  isDraft = false
): MarketplaceFooterCmsConfig {
  const sanitized = sanitizeMarketplaceFooterCms(config);
  if (typeof window !== 'undefined') {
    try {
      const key = isDraft ? MARKETPLACE_DESIGN_DRAFT_KEY : MARKETPLACE_DESIGN_STORAGE_KEY;
      window.localStorage.setItem(key, JSON.stringify(sanitized));
      if (!isDraft) {
        window.localStorage.setItem(MARKETPLACE_DESIGN_DRAFT_KEY, JSON.stringify(sanitized));
        window.dispatchEvent(
          new CustomEvent('zavora-marketplace-design-updated', { detail: sanitized })
        );
      }
    } catch {
      // ignore storage errors
    }
  }
  return sanitized;
}

/**
 * Resolves the primary and secondary action buttons for a Marketplace Product Card
 * based on the Super Admin's Product Card Design settings.
 */
export function resolveProductCardButtonConfig(
  cardConfig: MarketplaceProductCardDesign | undefined,
  lang: 'en' | 'bn'
) {
  const cfg = cardConfig || DEFAULT_MARKETPLACE_DESIGN.productCard;

  const getDefaultLabel = (type: MarketplaceProductCardActionType) => {
    switch (type) {
      case 'ADD_TO_CART':
        return lang === 'bn' ? '+ ব্যাগ' : '+ Bag';
      case 'ORDER_NOW':
        return lang === 'bn' ? 'অর্ডার নাও' : 'Order Now';
      case 'BUY_NOW':
        return lang === 'bn' ? 'বাই নাও' : 'Buy Now';
      case 'VIEW_DETAILS':
        return lang === 'bn' ? 'বিস্তারিত' : 'Details';
      case 'QUICK_VIEW':
        return lang === 'bn' ? 'কুইক ভিউ' : 'Quick View';
      default:
        return '';
    }
  };

  const primaryLabel =
    lang === 'bn'
      ? cfg.primaryButtonTextBn?.trim() || getDefaultLabel(cfg.primaryButtonType)
      : cfg.primaryButtonTextEn?.trim() || getDefaultLabel(cfg.primaryButtonType);

  const secondaryLabel =
    lang === 'bn'
      ? cfg.secondaryButtonTextBn?.trim() || getDefaultLabel(cfg.secondaryButtonType)
      : cfg.secondaryButtonTextEn?.trim() || getDefaultLabel(cfg.secondaryButtonType);

  const shapeClass =
    cfg.buttonShape === 'pill'
      ? 'rounded-full'
      : cfg.buttonShape === 'sharp'
      ? 'rounded-none'
      : 'rounded-lg';

  const sizeClass =
    cfg.buttonSize === 'sm'
      ? 'py-1 px-2 text-[10px]'
      : cfg.buttonSize === 'lg'
      ? 'py-2.5 px-4 text-xs'
      : 'py-1.5 sm:py-2 px-1.5 sm:px-3 text-[10px] sm:text-xs';

  return {
    showPrimary: cfg.primaryButtonType !== 'NONE',
    primaryType: cfg.primaryButtonType,
    primaryLabel,
    primaryBgColor: cfg.primaryButtonBgColor || '#061A40',
    primaryTextColor: cfg.primaryButtonTextColor || '#FFFFFF',
    showSecondary: cfg.secondaryButtonType !== 'NONE',
    secondaryType: cfg.secondaryButtonType,
    secondaryLabel,
    shapeClass,
    sizeClass,
    buttonPosition: cfg.buttonPosition || 'bottom_split',
  };
}

/**
 * Computes Related & Diverse Marketplace Products for the Product Detail view.
 * Prioritizes same-category in-stock products first, followed by diverse products from other categories,
 * never returning the currently viewed product itself.
 */
export function getRelatedMarketplaceProducts<
  T extends { id: number; category?: string; inStock?: boolean }
>(allProducts: T[] | null | undefined, currentProduct: T | null | undefined, limit: number = 8): T[] {
  if (!Array.isArray(allProducts) || allProducts.length === 0 || !currentProduct) {
    return [];
  }
  const maxItems = Math.max(1, limit);
  const currentId = Number(currentProduct.id);
  const currentCat = String(currentProduct.category || '')
    .trim()
    .toLowerCase();

  const others = allProducts.filter((p) => p && Number(p.id) !== currentId);
  if (others.length === 0) return [];

  const sameCategoryInStock: T[] = [];
  const otherCategoryInStock: T[] = [];
  const outOfStockFallback: T[] = [];

  for (const prod of others) {
    const prodCat = String(prod.category || '')
      .trim()
      .toLowerCase();
    const isAvailable = prod.inStock !== false;
    if (currentCat && prodCat === currentCat && isAvailable) {
      sameCategoryInStock.push(prod);
    } else if (isAvailable) {
      otherCategoryInStock.push(prod);
    } else {
      outOfStockFallback.push(prod);
    }
  }

  return [...sameCategoryInStock, ...otherCategoryInStock, ...outOfStockFallback].slice(0, maxItems);
}

/**
 * ============================================================================
 * 19. RESELLER THEME & DESIGN MODULES & SUPER ADMIN PERMISSION GOVERNANCE
 * ============================================================================
 */
export type ThemeDesignModuleKey =
  | 'theme'
  | 'colors'
  | 'branding'
  | 'navigation'
  | 'mobile_nav'
  | 'footer'
  | 'cards'
  | 'hero_banner'
  | 'homepage_layout'
  | 'buttons'
  | 'categories';

export type ThemeDesignSectionId = 'DESIGN_FOUNDATION' | 'LAYOUT_NAVIGATION' | 'CONTENT_ELEMENTS';

export interface ThemeDesignModuleMeta {
  key: ThemeDesignModuleKey;
  sectionId: ThemeDesignSectionId;
  title: string;
  subtitle: string;
  titleBn: string;
  subtitleBn: string;
  accentHex: string;
}

export const ALL_THEME_DESIGN_MODULES: ThemeDesignModuleMeta[] = [
  // Section 1: DESIGN FOUNDATION (Purple Theme - #8B5CF6)
  {
    key: 'theme',
    sectionId: 'DESIGN_FOUNDATION',
    title: 'Theme',
    subtitle: 'Choose base design',
    titleBn: 'থিম (Theme)',
    subtitleBn: 'বেস ডিজাইন নির্বাচন করুন',
    accentHex: '#8B5CF6',
  },
  {
    key: 'colors',
    sectionId: 'DESIGN_FOUNDATION',
    title: 'Colors',
    subtitle: 'Brand color palette',
    titleBn: 'কালারস (Colors)',
    subtitleBn: 'ব্র্যান্ড কালার প্যালেট',
    accentHex: '#8B5CF6',
  },
  {
    key: 'branding',
    sectionId: 'DESIGN_FOUNDATION',
    title: 'Branding',
    subtitle: 'Logo, favicon & info',
    titleBn: 'ব্র্যান্ডিং (Branding)',
    subtitleBn: 'লোগো, ফেভিকন ও তথ্য',
    accentHex: '#8B5CF6',
  },
  // Section 2: LAYOUT & NAVIGATION (Blue Theme - #3B82F6)
  {
    key: 'navigation',
    sectionId: 'LAYOUT_NAVIGATION',
    title: 'Navigation',
    subtitle: 'Top nav style',
    titleBn: 'নেভিগেশন (Navigation)',
    subtitleBn: 'টপ নেভিগেশন স্টাইল',
    accentHex: '#3B82F6',
  },
  {
    key: 'mobile_nav',
    sectionId: 'LAYOUT_NAVIGATION',
    title: 'Mobile Nav',
    subtitle: 'Bottom navigation bar',
    titleBn: 'মোবাইল নেভ (Mobile Nav)',
    subtitleBn: 'বটম নেভিগেশন বার',
    accentHex: '#3B82F6',
  },
  {
    key: 'footer',
    sectionId: 'LAYOUT_NAVIGATION',
    title: 'Footer',
    subtitle: 'Footer style & layout',
    titleBn: 'ফুটার (Footer)',
    subtitleBn: 'ফুটার স্টাইল ও লেআউট',
    accentHex: '#3B82F6',
  },
  {
    key: 'cards',
    sectionId: 'LAYOUT_NAVIGATION',
    title: 'Cards',
    subtitle: 'Product card style',
    titleBn: 'কার্ডস (Cards)',
    subtitleBn: 'প্রোডাক্ট কার্ড স্টাইল',
    accentHex: '#3B82F6',
  },
  // Section 3: CONTENT & ELEMENTS (Pink Theme - #EC4899)
  {
    key: 'hero_banner',
    sectionId: 'CONTENT_ELEMENTS',
    title: 'Hero Banner',
    subtitle: 'Main hero section',
    titleBn: 'হিরো ব্যানার (Hero Banner)',
    subtitleBn: 'মেইন হিরো সেকশন',
    accentHex: '#EC4899',
  },
  {
    key: 'homepage_layout',
    sectionId: 'CONTENT_ELEMENTS',
    title: 'Homepage Layout',
    subtitle: 'Sections & their order',
    titleBn: 'হোমপেজ লেআউট (Homepage Layout)',
    subtitleBn: 'সেকশন ও সেগুলোর ক্রম',
    accentHex: '#EC4899',
  },
  {
    key: 'buttons',
    sectionId: 'CONTENT_ELEMENTS',
    title: 'Buttons',
    subtitle: 'CTA button styling',
    titleBn: 'বাটনস (Buttons)',
    subtitleBn: 'CTA বাটন স্টাইলিং',
    accentHex: '#EC4899',
  },
  {
    key: 'categories',
    sectionId: 'CONTENT_ELEMENTS',
    title: 'Categories',
    subtitle: 'Category layout & style',
    titleBn: 'ক্যাটাগরিজ (Categories)',
    subtitleBn: 'ক্যাটাগরি লেআউট ও স্টাইল',
    accentHex: '#EC4899',
  },
];

export interface ThemeDesignPermissionPolicy {
  globalPermissions: Record<ThemeDesignModuleKey, boolean>;
  resellerOverrides: Record<string, Partial<Record<ThemeDesignModuleKey, boolean>>>;
  updatedAt: string;
}

export const DEFAULT_THEME_DESIGN_PERMISSION_POLICY: ThemeDesignPermissionPolicy = {
  globalPermissions: {
    theme: true,
    colors: true,
    branding: true,
    navigation: true,
    mobile_nav: true,
    footer: true,
    cards: true,
    hero_banner: true,
    homepage_layout: true,
    buttons: true,
    categories: true,
  },
  resellerOverrides: {},
  updatedAt: '2026-03-01T00:00:00.000Z',
};

export function sanitizeThemeDesignPermissionPolicy(rawInput: any): ThemeDesignPermissionPolicy {
  const defaultGlobal: Record<ThemeDesignModuleKey, boolean> = {
    ...DEFAULT_THEME_DESIGN_PERMISSION_POLICY.globalPermissions,
  };

  if (!rawInput || typeof rawInput !== 'object') {
    return {
      globalPermissions: defaultGlobal,
      resellerOverrides: {},
      updatedAt: DEFAULT_THEME_DESIGN_PERMISSION_POLICY.updatedAt,
    };
  }

  const rawGlobal =
    rawInput.globalPermissions && typeof rawInput.globalPermissions === 'object'
      ? rawInput.globalPermissions
      : {};

  for (const mod of ALL_THEME_DESIGN_MODULES) {
    if (rawGlobal[mod.key] !== undefined) {
      defaultGlobal[mod.key] = Boolean(rawGlobal[mod.key]);
    }
  }

  const cleanOverrides: Record<string, Partial<Record<ThemeDesignModuleKey, boolean>>> = {};
  if (rawInput.resellerOverrides && typeof rawInput.resellerOverrides === 'object') {
    for (const [uid, mapVal] of Object.entries(rawInput.resellerOverrides)) {
      if (!uid || !mapVal || typeof mapVal !== 'object') continue;
      const entry: Partial<Record<ThemeDesignModuleKey, boolean>> = {};
      for (const mod of ALL_THEME_DESIGN_MODULES) {
        if ((mapVal as any)[mod.key] !== undefined) {
          entry[mod.key] = Boolean((mapVal as any)[mod.key]);
        }
      }
      if (Object.keys(entry).length > 0) {
        cleanOverrides[uid.trim()] = entry;
      }
    }
  }

  return {
    globalPermissions: defaultGlobal,
    resellerOverrides: cleanOverrides,
    updatedAt:
      typeof rawInput.updatedAt === 'string' && rawInput.updatedAt.trim()
        ? rawInput.updatedAt.trim()
        : new Date().toISOString(),
  };
}

export function resolveResellerThemeDesignPermissions(
  policy: ThemeDesignPermissionPolicy | null | undefined,
  resellerUid?: string | null
): Record<ThemeDesignModuleKey, boolean> {
  const safePolicy = sanitizeThemeDesignPermissionPolicy(policy);
  const resolved: Record<ThemeDesignModuleKey, boolean> = {
    ...safePolicy.globalPermissions,
  };

  if (resellerUid && safePolicy.resellerOverrides[resellerUid]) {
    const overrideMap = safePolicy.resellerOverrides[resellerUid];
    for (const mod of ALL_THEME_DESIGN_MODULES) {
      if (overrideMap[mod.key] !== undefined) {
        resolved[mod.key] = Boolean(overrideMap[mod.key]);
      }
    }
  }

  return resolved;
}

export function canResellerEditThemeModule(
  policy: ThemeDesignPermissionPolicy | null | undefined,
  resellerUid: string | null | undefined,
  moduleKey: ThemeDesignModuleKey
): boolean {
  const perms = resolveResellerThemeDesignPermissions(policy, resellerUid);
  return Boolean(perms[moduleKey]);
}

export interface ResellerThemeDesignSettings {
  theme: {
    basePreset: 'modern_minimal' | 'luxury_editorial' | 'bold_commerce' | 'classic_grid';
    surfaceMode: 'light' | 'warm_ivory' | 'soft_slate';
    cornerRadius: 'rounded' | 'sharp' | 'pill';
  };
  colors: {
    primaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
  };
  branding: {
    storeName: string;
    tagline: string;
    logoUrl: string;
    faviconUrl: string;
  };
  navigation: {
    topNavStyle: 'sticky_minimal' | 'centered_brand' | 'mega_search' | 'split_links';
    showSearchBar: boolean;
    showAnnouncementBar: boolean;
  };
  mobile_nav: {
    bottomBarEnabled: boolean;
    bottomNavStyle: 'floating_glass' | 'Docked_solid' | 'compact_icons';
    showWhatsAppQuickAction: boolean;
  };
  footer: {
    footerLayout: 'multi_column' | 'centered_minimal' | 'compact_strip';
    showSocialLinks: boolean;
    showPaymentBadges: boolean;
  };
  cards: {
    cardStyle: 'clean_bordered' | 'elevated_shadow' | 'minimal_frameless';
    imageAspectRatio: 'square' | 'portrait' | 'landscape';
    showQuickAddButton: boolean;
  };
  hero_banner: {
    heroStyle: 'split_showcase' | 'full_width_overlay' | 'minimal_banner';
    headlineText: string;
    subheadlineText: string;
    ctaLabel: string;
  };
  homepage_layout: {
    sectionsOrder: string[];
    featuredGridColumns: 3 | 4;
    showTrustHighlights: boolean;
  };
  buttons: {
    buttonShape: 'rounded_xl' | 'pill' | 'sharp';
    buttonEffect: 'solid_brand' | 'gradient_glow' | 'outline_hover';
    ctaLabelText: string;
  };
  categories: {
    categoryLayout: 'pill_carousel' | 'icon_grid' | 'visual_cards';
    showProductCounts: boolean;
  };
}

export const DEFAULT_RESELLER_THEME_DESIGN_SETTINGS: ResellerThemeDesignSettings = {
  theme: {
    basePreset: 'modern_minimal',
    surfaceMode: 'light',
    cornerRadius: 'rounded',
  },
  colors: {
    primaryColor: '#8B5CF6',
    accentColor: '#EC4899',
    backgroundColor: '#FFFFFF',
    textColor: '#111827',
  },
  branding: {
    storeName: 'My Curated Storefront',
    tagline: 'Authentic & Curated Merchandise',
    logoUrl: '',
    faviconUrl: '',
  },
  navigation: {
    topNavStyle: 'sticky_minimal',
    showSearchBar: true,
    showAnnouncementBar: true,
  },
  mobile_nav: {
    bottomBarEnabled: true,
    bottomNavStyle: 'Docked_solid',
    showWhatsAppQuickAction: true,
  },
  footer: {
    footerLayout: 'multi_column',
    showSocialLinks: true,
    showPaymentBadges: true,
  },
  cards: {
    cardStyle: 'clean_bordered',
    imageAspectRatio: 'portrait',
    showQuickAddButton: true,
  },
  hero_banner: {
    heroStyle: 'split_showcase',
    headlineText: 'Discover Curated Collections',
    subheadlineText: 'Fast delivery across Bangladesh with Cash on Delivery.',
    ctaLabel: 'Shop Collection',
  },
  homepage_layout: {
    sectionsOrder: ['HERO_BANNER', 'CATEGORIES', 'FEATURED_PRODUCTS', 'NEW_ARRIVALS', 'TRUST_BADGES'],
    featuredGridColumns: 4,
    showTrustHighlights: true,
  },
  buttons: {
    buttonShape: 'rounded_xl',
    buttonEffect: 'solid_brand',
    ctaLabelText: 'Order Now',
  },
  categories: {
    categoryLayout: 'pill_carousel',
    showProductCounts: true,
  },
};

export function sanitizeResellerThemeDesignSettings(rawInput: any): ResellerThemeDesignSettings {
  if (!rawInput || typeof rawInput !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_RESELLER_THEME_DESIGN_SETTINGS));
  }
  return {
    theme: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.theme,
      ...(rawInput.theme && typeof rawInput.theme === 'object' ? rawInput.theme : {}),
    },
    colors: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.colors,
      ...(rawInput.colors && typeof rawInput.colors === 'object' ? rawInput.colors : {}),
    },
    branding: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.branding,
      ...(rawInput.branding && typeof rawInput.branding === 'object' ? rawInput.branding : {}),
    },
    navigation: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.navigation,
      ...(rawInput.navigation && typeof rawInput.navigation === 'object' ? rawInput.navigation : {}),
    },
    mobile_nav: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.mobile_nav,
      ...(rawInput.mobile_nav && typeof rawInput.mobile_nav === 'object' ? rawInput.mobile_nav : {}),
    },
    footer: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.footer,
      ...(rawInput.footer && typeof rawInput.footer === 'object' ? rawInput.footer : {}),
    },
    cards: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.cards,
      ...(rawInput.cards && typeof rawInput.cards === 'object' ? rawInput.cards : {}),
    },
    hero_banner: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.hero_banner,
      ...(rawInput.hero_banner && typeof rawInput.hero_banner === 'object' ? rawInput.hero_banner : {}),
    },
    homepage_layout: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.homepage_layout,
      ...(rawInput.homepage_layout && typeof rawInput.homepage_layout === 'object'
        ? rawInput.homepage_layout
        : {}),
    },
    buttons: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.buttons,
      ...(rawInput.buttons && typeof rawInput.buttons === 'object' ? rawInput.buttons : {}),
    },
    categories: {
      ...DEFAULT_RESELLER_THEME_DESIGN_SETTINGS.categories,
      ...(rawInput.categories && typeof rawInput.categories === 'object' ? rawInput.categories : {}),
    },
  };
}

// ============================================================================
// 15. RESELLER AUTOMATION SUITE (WHATSAPP, TELEGRAM BOT, GMAIL ALERT, SMS RECHARGE & MESSAGES)
// ============================================================================

export type ResellerAutomationChannelKey = 'whatsapp' | 'telegram' | 'gmail' | 'sms';

export type AutomationEventTriggerKey =
  | 'ORDER_CREATED'
  | 'ORDER_CONFIRMED'
  | 'ORDER_SHIPPED'
  | 'ORDER_DELIVERED'
  | 'ORDER_CANCELLED'
  | 'PAYMENT_SETTLED'
  | 'CUSTOMER_INQUIRY';

export interface AutomationAuditLogEntry {
  id: string;
  channel: ResellerAutomationChannelKey;
  eventType: AutomationEventTriggerKey | 'TEST_ALERT';
  recipient: string;
  messagePreview: string;
  status: 'DELIVERED' | 'QUEUED' | 'LOGGED_DEMO' | 'INSUFFICIENT_BALANCE';
  orderNumber?: string;
  createdAt: string;
  providerResponse?: string;
}

export interface SmsRechargeRequest {
  id: string;
  resellerUid: string;
  paymentMethod: 'BKASH' | 'NAGAD';
  senderPhone: string;
  amountBdt: number;
  transactionId?: string;
  screenshotNote?: string;
  status: 'PENDING_VERIFICATION' | 'APPROVED_CREDITED' | 'REJECTED';
  createdAt: string;
}

export interface ResellerCustomerMessage {
  id: number;
  name: string;
  number: string;
  message: string;
  createdAt: string;
  source?: string;
}

export interface ResellerAutomationConfig {
  whatsapp: {
    enabled: boolean;
    providerType: 'META_CLOUD_API' | 'ULTRAMSG_GREENAPI' | 'CUSTOM_WEBHOOK';
    apiEndpoint: string;
    instanceId: string;
    accessToken: string;
    senderPhone: string;
    adminAlertPhone: string;
    sendToCustomer: boolean;
    sendToReseller: boolean;
    triggers: Record<AutomationEventTriggerKey, boolean>;
    templatesBn: Record<AutomationEventTriggerKey, string>;
    templatesEn: Record<AutomationEventTriggerKey, string>;
  };
  telegram: {
    enabled: boolean;
    botToken: string;
    chatId: string;
    botUsername: string;
    triggers: Record<AutomationEventTriggerKey, boolean>;
    templatesBn: Record<AutomationEventTriggerKey, string>;
    templatesEn: Record<AutomationEventTriggerKey, string>;
  };
  gmail: {
    enabled: boolean;
    connectionMode: 'GMAIL_APP_PASSWORD' | 'APPS_SCRIPT_WEBHOOK';
    gmailAddress: string;
    appPassword: string;
    recipientEmail: string;
    appsScriptWebhookUrl: string;
    sendToCustomer: boolean;
    triggers: Record<AutomationEventTriggerKey, boolean>;
    templatesBn: Record<AutomationEventTriggerKey, string>;
    templatesEn: Record<AutomationEventTriggerKey, string>;
  };
  sms: {
    enabled: boolean;
    balanceBdt: number;
    costPerSmsBdt: number;
    senderMaskName: string;
    adminAlertPhone: string;
    sendToCustomer: boolean;
    sendToReseller: boolean;
    triggers: Record<AutomationEventTriggerKey, boolean>;
    templatesBn: Record<AutomationEventTriggerKey, string>;
    templatesEn: Record<AutomationEventTriggerKey, string>;
  };
}

export interface ResellerAutomationWorkspaceState {
  config: ResellerAutomationConfig;
  auditLogs: AutomationAuditLogEntry[];
  smsRechargeHistory: SmsRechargeRequest[];
  messages: ResellerCustomerMessage[];
}

export const AUTOMATION_TRIGGER_META: Array<{
  key: AutomationEventTriggerKey;
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
}> = [
  {
    key: 'ORDER_CREATED',
    labelBn: 'নতুন অর্ডার তৈরি হলে (New Order Created)',
    labelEn: 'New Order Created (Storefront / Marketplace)',
    descBn: 'কাস্টমার আপনার স্টোর বা মার্কেটপ্লেসে নতুন অর্ডার করলেই তাৎক্ষণিক এলার্ট যাবে।',
    descEn: 'Instant alert whenever a customer places a new order on your store or marketplace.',
  },
  {
    key: 'ORDER_CONFIRMED',
    labelBn: 'অর্ডার কনফার্ম হলে (Order Confirmed)',
    labelEn: 'Order Confirmed',
    descBn: 'অর্ডার ভেরিফাই ও কনফার্ম করার সাথে সাথে কাস্টমার ও রিসেলারের কাছে মেসেজ যাবে।',
    descEn: 'Triggered immediately when an order is verified and marked as confirmed.',
  },
  {
    key: 'ORDER_SHIPPED',
    labelBn: 'কুরিয়ারে বুকিং / শিপমেন্ট হলে (Order Shipped)',
    labelEn: 'Order Dispatched / Shipped to Courier',
    descBn: 'Steadfast/Pathao কুরিয়ারে পার্সেল পাঠানোর পর ট্র্যাকিং আপডেট এলার্ট।',
    descEn: 'Sends parcel dispatch and courier tracking update to customer and reseller.',
  },
  {
    key: 'ORDER_DELIVERED',
    labelBn: 'অর্ডার ডেলিভারি সম্পন্ন হলে (Order Delivered)',
    labelEn: 'Order Successfully Delivered',
    descBn: 'অর্ডার সফলভাবে ডেলিভারি ও পেমেন্ট সম্পন্ন হলে কনফার্মেশন এলার্ট।',
    descEn: 'Triggered when the parcel is marked as delivered and profit settles.',
  },
  {
    key: 'ORDER_CANCELLED',
    labelBn: 'অর্ডার বাতিল বা রিটার্ন হলে (Order Cancelled / Returned)',
    labelEn: 'Order Cancelled or Return Requested',
    descBn: 'অর্ডার ক্যানসেল বা রিটার্ন রিকোয়েস্ট আসলে তাৎক্ষণিক সতর্কবার্তা।',
    descEn: 'Immediate alert if an order is cancelled or flagged for return.',
  },
  {
    key: 'PAYMENT_SETTLED',
    labelBn: 'ওয়ালেট পেমেন্ট / প্রফিট সেটেলমেন্ট (Profit Settled)',
    labelEn: 'Profit & Wallet Settlement Update',
    descBn: 'রিসেলার ওয়ালেটে প্রফিট যোগ হলে বা উইথড্রয়াল আপডেট হলে এলার্ট।',
    descEn: 'Notifies when reseller profit is credited to wallet or payout is processed.',
  },
  {
    key: 'CUSTOMER_INQUIRY',
    labelBn: 'নতুন কাস্টমার মেসেজ / ইনকোয়ারি (New Customer Message)',
    labelEn: 'New Customer Inquiry / Support Message',
    descBn: 'কাস্টমার স্টোরফ্রন্ট থেকে কোনো প্রশ্ন বা মেসেজ পাঠালে এলার্ট।',
    descEn: 'Triggered when a visitor submits a question or order inquiry message.',
  },
];

const DEFAULT_TRIGGERS: Record<AutomationEventTriggerKey, boolean> = {
  ORDER_CREATED: true,
  ORDER_CONFIRMED: true,
  ORDER_SHIPPED: true,
  ORDER_DELIVERED: true,
  ORDER_CANCELLED: true,
  PAYMENT_SETTLED: true,
  CUSTOMER_INQUIRY: true,
};

const DEFAULT_TEMPLATES_BN: Record<AutomationEventTriggerKey, string> = {
  ORDER_CREATED:
    '🎉 নতুন অর্ডার এলার্ট! অর্ডার #{orderNumber} | কাস্টমার: {customerName} ({customerPhone}) | মোট বিল: ৳{totalAmount} | স্টোর: {storeName}।',
  ORDER_CONFIRMED:
    '✅ প্রিয় {customerName}, আপনার অর্ডার #{orderNumber} (৳{totalAmount}) কনফার্ম করা হয়েছে। খুব শীঘ্রই কুরিয়ারে পাঠানো হবে। ধন্যবাদ - {storeName}।',
  ORDER_SHIPPED:
    '🚚 প্রিয় {customerName}, আপনার অর্ডার #{orderNumber} কুরিয়ারে বুকিং দেওয়া হয়েছে। ডেলিভারি ম্যান শীঘ্রই যোগাযোগ করবেন। - {storeName}।',
  ORDER_DELIVERED:
    '📦 অভিনন্দন! অর্ডার #{orderNumber} ({customerName}) সফলভাবে ডেলিভারি সম্পন্ন হয়েছে। মোট মূল্য: ৳{totalAmount}। ধন্যবাদ আমাদের সাথে থাকার জন্য!',
  ORDER_CANCELLED:
    '⚠️ অর্ডার আপডেট: অর্ডার #{orderNumber} ({customerName} - {customerPhone}) বাতিল করা হয়েছে। বিস্তারিত জানতে ড্যাশবোর্ড চেক করুন।',
  PAYMENT_SETTLED:
    '💰 প্রফিট সেটেলমেন্ট আপডেট: অর্ডার #{orderNumber} থেকে আপনার রিসেলার প্রফিট ওয়ালেটে যুক্ত হয়েছে।',
  CUSTOMER_INQUIRY:
    '💬 নতুন কাস্টমার মেসেজ: {customerName} ({customerPhone}) একটি বার্তা পাঠিয়েছেন। ড্যাশবোর্ডের মেসেজ অপশন চেক করুন।',
};

const DEFAULT_TEMPLATES_EN: Record<AutomationEventTriggerKey, string> = {
  ORDER_CREATED:
    '🎉 New Order Alert! Order #{orderNumber} | Customer: {customerName} ({customerPhone}) | Total: BDT {totalAmount} | Store: {storeName}.',
  ORDER_CONFIRMED:
    '✅ Dear {customerName}, your order #{orderNumber} (BDT {totalAmount}) has been confirmed and is being prepared for dispatch. - {storeName}.',
  ORDER_SHIPPED:
    '🚚 Dear {customerName}, your order #{orderNumber} has been shipped via courier. Our delivery partner will reach out shortly. - {storeName}.',
  ORDER_DELIVERED:
    '📦 Order Delivered! Order #{orderNumber} ({customerName}) has been successfully delivered. Total Paid: BDT {totalAmount}. Thank you!',
  ORDER_CANCELLED:
    '⚠️ Order Alert: Order #{orderNumber} ({customerName} - {customerPhone}) has been marked as cancelled.',
  PAYMENT_SETTLED:
    '💰 Wallet Settlement: Reseller profit for Order #{orderNumber} has been settled to your wallet balance.',
  CUSTOMER_INQUIRY:
    '💬 New Customer Inquiry from {customerName} ({customerPhone}). Please check the Messages tab in your dashboard.',
};

export const DEFAULT_RESELLER_AUTOMATION_CONFIG: ResellerAutomationConfig = {
  whatsapp: {
    enabled: true,
    providerType: 'META_CLOUD_API',
    apiEndpoint: 'https://graph.facebook.com/v19.0/1092837465/messages',
    instanceId: 'WA-INST-BD-8821',
    accessToken: '',
    senderPhone: '01711000000',
    adminAlertPhone: '01711000000',
    sendToCustomer: true,
    sendToReseller: true,
    triggers: { ...DEFAULT_TRIGGERS },
    templatesBn: { ...DEFAULT_TEMPLATES_BN },
    templatesEn: { ...DEFAULT_TEMPLATES_EN },
  },
  telegram: {
    enabled: true,
    botToken: '',
    chatId: '',
    botUsername: '@MyStoreOrderAlertBot',
    triggers: { ...DEFAULT_TRIGGERS },
    templatesBn: { ...DEFAULT_TEMPLATES_BN },
    templatesEn: { ...DEFAULT_TEMPLATES_EN },
  },
  gmail: {
    enabled: true,
    connectionMode: 'GMAIL_APP_PASSWORD',
    gmailAddress: '',
    appPassword: '',
    recipientEmail: '',
    appsScriptWebhookUrl: '',
    sendToCustomer: true,
    triggers: { ...DEFAULT_TRIGGERS },
    templatesBn: { ...DEFAULT_TEMPLATES_BN },
    templatesEn: { ...DEFAULT_TEMPLATES_EN },
  },
  sms: {
    enabled: true,
    balanceBdt: 0,
    costPerSmsBdt: 0.5,
    senderMaskName: 'KENAX-BD',
    adminAlertPhone: '01711000000',
    sendToCustomer: true,
    sendToReseller: true,
    triggers: { ...DEFAULT_TRIGGERS },
    templatesBn: { ...DEFAULT_TEMPLATES_BN },
    templatesEn: { ...DEFAULT_TEMPLATES_EN },
  },
};

export const DEFAULT_RESELLER_MESSAGES: ResellerCustomerMessage[] = [
  {
    id: 1,
    name: 'Shajidur Rahman',
    number: '01883746523',
    message: 'আমার একটি অর্ডার ছিল। সিটের কি অবস্থা জানতে চাচ্ছিলাম।',
    createdAt: 'September 18, 2026',
    source: 'Storefront Inquiry',
  },
  {
    id: 2,
    name: 'Adiba',
    number: '01688452509',
    message: 'আমি গতকাল একটি অর্ডার করেছিলাম।\nঅর্ডার আইডি 2257।\nপণ্য দুইটা পাঠাবেন।',
    createdAt: 'September 18, 2026',
    source: 'Order Support',
  },
];

export const DEFAULT_AUTOMATION_AUDIT_LOGS: AutomationAuditLogEntry[] = [
  {
    id: 'wa_log_101',
    channel: 'whatsapp',
    eventType: 'ORDER_CREATED',
    recipient: '01883746523 (Shajidur Rahman)',
    messagePreview:
      '🎉 নতুন অর্ডার এলার্ট! অর্ডার #KXH-2026-2258 | কাস্টমার: Shajidur Rahman (01883746523) | মোট বিল: ৳2,450 | স্টোর: Dhaka Style Studio।',
    status: 'DELIVERED',
    orderNumber: 'KXH-2026-2258',
    createdAt: 'September 18, 2026, 04:15 PM',
    providerResponse: '200 OK • WhatsApp Cloud API (msg_id: wamid.HBgNBD)',
  },
  {
    id: 'wa_log_102',
    channel: 'whatsapp',
    eventType: 'ORDER_DELIVERED',
    recipient: '01688452509 (Adiba)',
    messagePreview:
      '📦 অভিনন্দন! অর্ডার #KXH-2026-2257 (Adiba) সফলভাবে ডেলিভারি সম্পন্ন হয়েছে। মোট মূল্য: ৳3,890। ধন্যবাদ আমাদের সাথে থাকার জন্য!',
    status: 'DELIVERED',
    orderNumber: 'KXH-2026-2257',
    createdAt: 'September 18, 2026, 02:40 PM',
    providerResponse: '200 OK • WhatsApp Cloud API (msg_id: wamid.HBgNBE)',
  },
  {
    id: 'tg_log_103',
    channel: 'telegram',
    eventType: 'ORDER_CREATED',
    recipient: 'Telegram Chat (@MyStoreOrderAlertBot)',
    messagePreview:
      '🎉 নতুন অর্ডার এলার্ট! অর্ডার #KXH-2026-2258 | কাস্টমার: Shajidur Rahman (01883746523) | মোট বিল: ৳2,450।',
    status: 'DELIVERED',
    orderNumber: 'KXH-2026-2258',
    createdAt: 'September 18, 2026, 04:15 PM',
    providerResponse: 'Telegram Bot API sendMessage ok:true',
  },
  {
    id: 'gm_log_104',
    channel: 'gmail',
    eventType: 'ORDER_DELIVERED',
    recipient: 'reseller.alerts@gmail.com',
    messagePreview:
      '📦 Order Delivered! Order #KXH-2026-2257 (Adiba) has been successfully delivered. Total Paid: BDT 3,890.',
    status: 'DELIVERED',
    orderNumber: 'KXH-2026-2257',
    createdAt: 'September 18, 2026, 02:41 PM',
    providerResponse: '250 2.0.0 OK Gmail SMTP / Apps Script Dispatched',
  },
];

export function formatAutomationTemplate(
  template: string,
  vars: {
    orderNumber?: string;
    customerName?: string;
    customerPhone?: string;
    totalAmount?: string | number;
    storeName?: string;
  }
): string {
  return String(template || '')
    .replace(/\{orderNumber\}/g, String(vars.orderNumber || 'KXH-2026-1001'))
    .replace(/\{customerName\}/g, String(vars.customerName || 'Valued Customer'))
    .replace(/\{customerPhone\}/g, String(vars.customerPhone || '01700000000'))
    .replace(/\{totalAmount\}/g, String(vars.totalAmount ?? '1,850'))
    .replace(/\{storeName\}/g, String(vars.storeName || 'Dhaka Style Studio'));
}

export function sanitizeResellerAutomationState(
  rawInput: any
): ResellerAutomationWorkspaceState {
  const baseConfig: ResellerAutomationConfig = JSON.parse(
    JSON.stringify(DEFAULT_RESELLER_AUTOMATION_CONFIG)
  );

  if (rawInput && typeof rawInput === 'object' && rawInput.config) {
    const rc = rawInput.config;
    if (rc.whatsapp && typeof rc.whatsapp === 'object') {
      baseConfig.whatsapp = {
        ...baseConfig.whatsapp,
        ...rc.whatsapp,
        triggers: { ...baseConfig.whatsapp.triggers, ...(rc.whatsapp.triggers || {}) },
        templatesBn: { ...baseConfig.whatsapp.templatesBn, ...(rc.whatsapp.templatesBn || {}) },
        templatesEn: { ...baseConfig.whatsapp.templatesEn, ...(rc.whatsapp.templatesEn || {}) },
      };
    }
    if (rc.telegram && typeof rc.telegram === 'object') {
      baseConfig.telegram = {
        ...baseConfig.telegram,
        ...rc.telegram,
        triggers: { ...baseConfig.telegram.triggers, ...(rc.telegram.triggers || {}) },
        templatesBn: { ...baseConfig.telegram.templatesBn, ...(rc.telegram.templatesBn || {}) },
        templatesEn: { ...baseConfig.telegram.templatesEn, ...(rc.telegram.templatesEn || {}) },
      };
    }
    if (rc.gmail && typeof rc.gmail === 'object') {
      baseConfig.gmail = {
        ...baseConfig.gmail,
        ...rc.gmail,
        triggers: { ...baseConfig.gmail.triggers, ...(rc.gmail.triggers || {}) },
        templatesBn: { ...baseConfig.gmail.templatesBn, ...(rc.gmail.templatesBn || {}) },
        templatesEn: { ...baseConfig.gmail.templatesEn, ...(rc.gmail.templatesEn || {}) },
      };
    }
    if (rc.sms && typeof rc.sms === 'object') {
      baseConfig.sms = {
        ...baseConfig.sms,
        ...rc.sms,
        balanceBdt: Number.isFinite(Number(rc.sms.balanceBdt)) ? Number(rc.sms.balanceBdt) : 0,
        triggers: { ...baseConfig.sms.triggers, ...(rc.sms.triggers || {}) },
        templatesBn: { ...baseConfig.sms.templatesBn, ...(rc.sms.templatesBn || {}) },
        templatesEn: { ...baseConfig.sms.templatesEn, ...(rc.sms.templatesEn || {}) },
      };
    }
  }

  const auditLogs: AutomationAuditLogEntry[] = Array.isArray(rawInput?.auditLogs)
    ? rawInput.auditLogs
    : JSON.parse(JSON.stringify(DEFAULT_AUTOMATION_AUDIT_LOGS));

  const smsRechargeHistory: SmsRechargeRequest[] = Array.isArray(rawInput?.smsRechargeHistory)
    ? rawInput.smsRechargeHistory
    : [];

  const messages: ResellerCustomerMessage[] = Array.isArray(rawInput?.messages)
    ? rawInput.messages
    : JSON.parse(JSON.stringify(DEFAULT_RESELLER_MESSAGES));

  return {
    config: baseConfig,
    auditLogs,
    smsRechargeHistory,
    messages,
  };
}

export interface OrderCourierSuccessMetrics {
  successRatePercent: number;
  unsuccessfulRatePercent: number;
  totalParcels: number;
  deliveredParcels: number;
  returnedParcels: number;
  riskTier: 'HIGH_SUCCESS' | 'MODERATE_SUCCESS' | 'LOW_SUCCESS';
  circleGeometry: {
    radius: number;
    circumference: number;
    successArcLength: number;
    unsuccessfulArcLength: number;
  };
}

/**
 * Computes customer courier delivery success rate, unsuccessful/return rate,
 * parcel counts, and circular ring chart geometry for the Orders table and Order forms.
 */
export function computeOrderCourierSuccessMetrics(params: {
  fraudRiskScore?: number | null;
  customerPhone?: string | null;
  orderStatus?: string | null;
  liveReport?: {
    totalOrdersCount?: number;
    deliveredCount?: number;
    returnedCount?: number;
    successRatePercent?: number;
  } | null;
  circleRadius?: number;
}): OrderCourierSuccessMetrics {
  const radius = params.circleRadius && params.circleRadius > 0 ? params.circleRadius : 18;
  const circumference = Number((2 * Math.PI * radius).toFixed(2));

  let totalParcels = 0;
  let deliveredParcels = 0;
  let returnedParcels = 0;
  let successRatePercent = 96;

  if (
    params.liveReport &&
    typeof params.liveReport.totalOrdersCount === 'number' &&
    params.liveReport.totalOrdersCount > 0
  ) {
    totalParcels = Math.max(1, Math.round(params.liveReport.totalOrdersCount));
    deliveredParcels = Math.min(
      totalParcels,
      Math.max(0, Math.round(params.liveReport.deliveredCount ?? 0))
    );
    returnedParcels = Math.max(0, totalParcels - deliveredParcels);
    successRatePercent =
      typeof params.liveReport.successRatePercent === 'number'
        ? Math.min(100, Math.max(0, Math.round(params.liveReport.successRatePercent)))
        : Math.round((deliveredParcels / totalParcels) * 100);
  } else {
    const rawRisk =
      typeof params.fraudRiskScore === 'number' && Number.isFinite(params.fraudRiskScore)
        ? Math.min(1, Math.max(0, params.fraudRiskScore))
        : 0.04;
    successRatePercent = Math.min(100, Math.max(0, Math.round((1 - rawRisk) * 100)));

    const cleanPhone = String(params.customerPhone || '').replace(/\D/g, '');
    const seed = cleanPhone
      .split('')
      .reduce((acc, ch, idx) => acc + (ch.charCodeAt(0) - 48) * (idx + 1), 0);
    totalParcels = Math.max(5, 12 + (seed % 28));
    deliveredParcels = Math.min(
      totalParcels,
      Math.max(0, Math.round((totalParcels * successRatePercent) / 100))
    );
    returnedParcels = Math.max(0, totalParcels - deliveredParcels);
    // Keep percentage strictly aligned with delivered / total if needed, or preserve explicit score
    if (totalParcels > 0 && params.fraudRiskScore === undefined) {
      successRatePercent = Math.round((deliveredParcels / totalParcels) * 100);
    }
  }

  const unsuccessfulRatePercent = Math.max(0, 100 - successRatePercent);
  const riskTier: 'HIGH_SUCCESS' | 'MODERATE_SUCCESS' | 'LOW_SUCCESS' =
    successRatePercent >= 80
      ? 'HIGH_SUCCESS'
      : successRatePercent >= 50
      ? 'MODERATE_SUCCESS'
      : 'LOW_SUCCESS';

  const successArcLength = Number(((circumference * successRatePercent) / 100).toFixed(2));
  const unsuccessfulArcLength = Number(
    Math.max(0, circumference - successArcLength).toFixed(2)
  );

  return {
    successRatePercent,
    unsuccessfulRatePercent,
    totalParcels,
    deliveredParcels,
    returnedParcels,
    riskTier,
    circleGeometry: {
      radius,
      circumference,
      successArcLength,
      unsuccessfulArcLength,
    },
  };
}

export interface EditOrderNavigationState {
  currentIndex: number;
  totalOrders: number;
  hasPrevious: boolean;
  hasNext: boolean;
  previousOrderId: number | null;
  nextOrderId: number | null;
}

/**
 * Computes Previous / Next navigation state for the Edit Order full-page view.
 * Prevents wrapping around when reaching the last order (`hasNext === false`)
 * and enables Previous whenever the current order is past the first order (`hasPrevious === true`).
 */
export function computeEditOrderNavigationState(params: {
  orderIds: number[];
  currentOrderId: number | null | undefined;
}): EditOrderNavigationState {
  const { orderIds, currentOrderId } = params;
  if (!Array.isArray(orderIds) || orderIds.length === 0 || currentOrderId == null) {
    return {
      currentIndex: -1,
      totalOrders: 0,
      hasPrevious: false,
      hasNext: false,
      previousOrderId: null,
      nextOrderId: null,
    };
  }

  const currentIndex = orderIds.indexOf(Number(currentOrderId));
  if (currentIndex < 0) {
    return {
      currentIndex: -1,
      totalOrders: orderIds.length,
      hasPrevious: false,
      hasNext: false,
      previousOrderId: null,
      nextOrderId: null,
    };
  }

  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < orderIds.length - 1;

  return {
    currentIndex,
    totalOrders: orderIds.length,
    hasPrevious,
    hasNext,
    previousOrderId: hasPrevious ? orderIds[currentIndex - 1] : null,
    nextOrderId: hasNext ? orderIds[currentIndex + 1] : null,
  };
}

export interface OrderItemRemovalResult<T> {
  canDelete: boolean;
  remainingItems: T[];
  deletedEntry: { item: T; index: number } | null;
}

/**
 * Enforces the rule that an order must always keep at least 1 item.
 * When 2 or more items exist, removing an item succeeds and returns a `deletedEntry` for 1-click Undo.
 */
export function removeOrderItemWithMinOneGuard<T>(
  items: T[],
  removeIndex: number
): OrderItemRemovalResult<T> {
  if (!Array.isArray(items) || items.length <= 1) {
    return {
      canDelete: false,
      remainingItems: Array.isArray(items) ? [...items] : [],
      deletedEntry: null,
    };
  }
  if (removeIndex < 0 || removeIndex >= items.length) {
    return {
      canDelete: false,
      remainingItems: [...items],
      deletedEntry: null,
    };
  }

  const deletedItem = items[removeIndex];
  const remainingItems = items.filter((_, idx) => idx !== removeIndex);
  return {
    canDelete: true,
    remainingItems,
    deletedEntry: {
      item: deletedItem,
      index: removeIndex,
    },
  };
}

/**
 * Restores the most recently deleted order item back to its original position.
 */
export function undoRemoveOrderItem<T>(
  currentItems: T[],
  deletedEntry: { item: T; index: number } | null | undefined
): T[] {
  const base = Array.isArray(currentItems) ? [...currentItems] : [];
  if (!deletedEntry || !deletedEntry.item) {
    return base;
  }
  const insertAt = Math.min(base.length, Math.max(0, deletedEntry.index));
  base.splice(insertAt, 0, deletedEntry.item);
  return base;
}

/**
 * Generates a live tracking URL for supported Bangladesh courier partners given a tracking ID.
 */
export function buildCourierTrackingDefaultLink(
  courierPartner: string | null | undefined,
  trackingId: string | null | undefined
): string {
  const partner = String(courierPartner || '').trim().toLowerCase();
  const code = String(trackingId || '').trim();
  if (!partner || !code) return '';

  const encoded = encodeURIComponent(code);
  if (partner.includes('steadfast')) {
    return `https://steadfast.com.bd/t/${encoded}`;
  }
  if (partner.includes('pathao')) {
    return `https://merchant.pathao.com/tracking?consignment_id=${encoded}`;
  }
  if (partner.includes('redx')) {
    return `https://redx.com.bd/track-global-parcel/?trackingId=${encoded}`;
  }
  if (partner.includes('paperfly') || partner.includes('carrybee')) {
    return `https://go.paperfly.com.bd/track/${encoded}`;
  }
  if (partner.includes('sundarban')) {
    return `https://tracking.sundarbancourierltd.com/?cn=${encoded}`;
  }
  if (partner.includes('ecourier')) {
    return `https://ecourier.com.bd/tracking/?tracking_no=${encoded}`;
  }
  return `https://steadfast.com.bd/t/${encoded}`;
}

export interface OrderTableItemSummary {
  items: Array<{
    title: string;
    imageUrl: string;
    quantity: number;
    unitPriceBdt?: number;
    originalUnitPriceBdt?: number;
    unitPriceDeltaBdt?: number;
    discountBdt?: number;
  }>;
  primaryTitle: string;
  primaryImageUrl: string;
  totalPieces: number;
  totalPriceAdjustmentBdt: number;
  totalDiscountBdt: number;
}

/**
 * Resolves the clean item title, product image thumbnail, total pieces count,
 * and any saved price adjustment / discount deltas for the Orders table "Items & Pcs" column.
 */
export function resolveOrderTableItemSummary(params: {
  fulfillments: any[];
  catalogProducts: Array<{
    id?: number;
    sku?: string;
    title?: string;
    titleBn?: string;
    imageUrl?: string;
    sellingPriceBdt?: number;
  }>;
  lang: 'bn' | 'en';
}): OrderTableItemSummary {
  const { fulfillments, catalogProducts, lang } = params;
  const safeFulfillments = Array.isArray(fulfillments) ? fulfillments : [];
  const safeProducts = Array.isArray(catalogProducts) ? catalogProducts : [];
  const firstFulfillment = safeFulfillments[0] || {};

  const fallbackImg =
    safeProducts[0]?.imageUrl ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=200&q=80';

  if (Array.isArray(firstFulfillment.editItems) && firstFulfillment.editItems.length > 0) {
    let totalPriceAdjustmentBdt = 0;
    let totalDiscountBdt = 0;

    const resolvedItems = firstFulfillment.editItems.map((it: any) => {
      const matched =
        safeProducts.find(
          (p) =>
            (it.productId && p.id === Number(it.productId)) ||
            (it.sku && p.sku === String(it.sku))
        ) || null;
      const localizedTitle =
        lang === 'bn'
          ? matched?.titleBn || it.title || matched?.title || 'প্রিমিয়াম স্টোর প্রোডাক্ট'
          : matched?.title || it.title || matched?.titleBn || 'Premium Store Product';
      const qty = Math.max(1, Number(it.quantity || 1));
      const unitPrice = Math.max(0, Number(it.unitPriceBdt ?? matched?.sellingPriceBdt ?? 0));
      const origPrice = Math.max(
        0,
        Number(it.originalUnitPriceBdt ?? matched?.sellingPriceBdt ?? unitPrice)
      );
      const unitDelta = unitPrice - origPrice;
      const discBdt = Math.max(0, Number(it.discountBdt || 0));

      totalPriceAdjustmentBdt += unitDelta * qty;
      totalDiscountBdt += discBdt;

      return {
        title: String(localizedTitle),
        imageUrl: String(it.imageUrl || matched?.imageUrl || fallbackImg),
        quantity: qty,
        unitPriceBdt: unitPrice,
        originalUnitPriceBdt: origPrice,
        unitPriceDeltaBdt: unitDelta,
        discountBdt: discBdt,
      };
    });
    const totalPieces = resolvedItems.reduce(
      (sum: number, item: { quantity: number }) => sum + item.quantity,
      0
    );
    return {
      items: resolvedItems,
      primaryTitle: resolvedItems[0]?.title || (lang === 'bn' ? 'প্রোডাক্ট' : 'Product'),
      primaryImageUrl: resolvedItems[0]?.imageUrl || fallbackImg,
      totalPieces: Math.max(1, totalPieces),
      totalPriceAdjustmentBdt,
      totalDiscountBdt,
    };
  }

  const skuCounts: Record<string, number> = {};
  safeFulfillments.forEach((f: any) => {
    const skus = Array.isArray(f?.itemSkus) && f.itemSkus.length > 0 ? f.itemSkus : ['DEFAULT-SKU'];
    skus.forEach((sku: string) => {
      const key = String(sku || 'DEFAULT-SKU');
      skuCounts[key] = (skuCounts[key] || 0) + 1;
    });
  });

  const entries = Object.entries(skuCounts);
  if (entries.length === 0) {
    const firstProd = safeProducts[0];
    const title =
      lang === 'bn'
        ? firstProd?.titleBn || firstProd?.title || 'প্রিমিয়াম স্টোর প্রোডাক্ট'
        : firstProd?.title || firstProd?.titleBn || 'Premium Store Product';
    return {
      items: [
        {
          title,
          imageUrl: firstProd?.imageUrl || fallbackImg,
          quantity: 1,
        },
      ],
      primaryTitle: title,
      primaryImageUrl: firstProd?.imageUrl || fallbackImg,
      totalPieces: 1,
      totalPriceAdjustmentBdt: 0,
      totalDiscountBdt: 0,
    };
  }

  const resolvedItems = entries.map(([sku, qty], idx) => {
    const matched =
      safeProducts.find((p) => p.sku === sku) ||
      safeProducts[idx % Math.max(1, safeProducts.length)] ||
      null;
    const title =
      lang === 'bn'
        ? matched?.titleBn || matched?.title || sku
        : matched?.title || matched?.titleBn || sku;
    return {
      title: String(title),
      imageUrl: String(matched?.imageUrl || fallbackImg),
      quantity: Math.max(1, Number(qty || 1)),
    };
  });

  const totalPieces = resolvedItems.reduce((sum, item) => sum + item.quantity, 0);
  return {
    items: resolvedItems,
    primaryTitle: resolvedItems[0]?.title || (lang === 'bn' ? 'প্রোডাক্ট' : 'Product'),
    primaryImageUrl: resolvedItems[0]?.imageUrl || fallbackImg,
    totalPieces: Math.max(1, totalPieces),
    totalPriceAdjustmentBdt: 0,
    totalDiscountBdt: Number(firstFulfillment.discountBdt || 0),
  };
}

export interface LineItemPricingCalculation {
  originalUnitPriceBdt: number;
  unitPriceBdt: number;
  unitPriceDeltaBdt: number;
  totalUnitPriceDeltaBdt: number;
  quantity: number;
  originalGrossSubtotalBdt: number;
  grossSubtotalBdt: number;
  discountType: 'FIXED' | 'PERCENT';
  discountValue: number;
  discountBdt: number;
  lineNetBdt: number;
  netDeltaFromOriginalBdt: number;
}

export function computeLineItemPricingAndDiscount(params: {
  unitPriceBdt: number;
  originalUnitPriceBdt?: number;
  quantity: number;
  discountType?: 'FIXED' | 'PERCENT';
  discountValue?: number;
  legacyDiscountBdt?: number;
}): LineItemPricingCalculation {
  const unitPriceBdt = Math.max(0, Math.round(Number(params.unitPriceBdt || 0)));
  const originalUnitPriceBdt =
    params.originalUnitPriceBdt !== undefined && Number(params.originalUnitPriceBdt) > 0
      ? Math.max(0, Math.round(Number(params.originalUnitPriceBdt)))
      : unitPriceBdt;
  const quantity = Math.max(1, Math.floor(Number(params.quantity || 1)));
  const originalGrossSubtotalBdt = originalUnitPriceBdt * quantity;
  const grossSubtotalBdt = unitPriceBdt * quantity;
  const unitPriceDeltaBdt = unitPriceBdt - originalUnitPriceBdt;
  const totalUnitPriceDeltaBdt = unitPriceDeltaBdt * quantity;

  const discountType: 'FIXED' | 'PERCENT' =
    params.discountType === 'PERCENT' ? 'PERCENT' : 'FIXED';
  const rawValue =
    params.discountValue !== undefined
      ? Number(params.discountValue)
      : Number(params.legacyDiscountBdt || 0);
  const discountValue =
    discountType === 'PERCENT'
      ? Math.min(100, Math.max(0, rawValue))
      : Math.min(grossSubtotalBdt, Math.max(0, Math.round(rawValue)));
  const discountBdt =
    discountType === 'PERCENT'
      ? Math.min(grossSubtotalBdt, Math.round((grossSubtotalBdt * discountValue) / 100))
      : discountValue;
  const lineNetBdt = Math.max(0, grossSubtotalBdt - discountBdt);
  const netDeltaFromOriginalBdt = lineNetBdt - originalGrossSubtotalBdt;

  return {
    originalUnitPriceBdt,
    unitPriceBdt,
    unitPriceDeltaBdt,
    totalUnitPriceDeltaBdt,
    quantity,
    originalGrossSubtotalBdt,
    grossSubtotalBdt,
    discountType,
    discountValue,
    discountBdt,
    lineNetBdt,
    netDeltaFromOriginalBdt,
  };
}

export interface ResellerCartActivityItem {
  id: number;
  storeId: number;
  resellerUid: string;
  productId: number;
  productTitle: string;
  productImage?: string | null;
  selectedVariant?: string | null;
  quantity?: number | null;
  unitPriceBdt: number;
  sessionId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  actionType?: string | null;
  createdAt?: string | Date | null;
}

export interface ResellerWishlistActivityItem {
  id: number;
  storeId: number;
  resellerUid: string;
  productId: number;
  productTitle: string;
  productImage?: string | null;
  selectedVariant?: string | null;
  unitPriceBdt: number;
  sessionId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  actionType?: string | null;
  createdAt?: string | Date | null;
}

export function filterResellerCartActivities<T extends ResellerCartActivityItem>(
  activities: T[],
  params: {
    resellerUid: string;
    storeId?: number | null;
    searchQuery?: string;
    actionFilter?: string;
  }
): {
  items: T[];
  totalActivities: number;
  totalCartValueBdt: number;
  leadsWithPhoneCount: number;
  uniqueProductsCount: number;
} {
  const safeList = Array.isArray(activities) ? activities : [];
  const uid = String(params.resellerUid || '').trim();
  const storeIdNum = params.storeId ? Number(params.storeId) : null;

  // Strict tenant isolation per reseller account & store
  const isolated = safeList.filter((item) => {
    if (!uid || String(item.resellerUid || '').trim() !== uid) return false;
    if (storeIdNum !== null && Number(item.storeId) !== storeIdNum) return false;
    return true;
  });

  const actionFilter = String(params.actionFilter || 'ALL').trim().toUpperCase();
  const query = String(params.searchQuery || '').trim().toLowerCase();

  const items = isolated.filter((item) => {
    if (actionFilter && actionFilter !== 'ALL') {
      const itemAction = String(item.actionType || 'ADD_TO_CART').toUpperCase();
      if (itemAction !== actionFilter) return false;
    }
    if (!query) return true;
    return (
      String(item.productTitle || '').toLowerCase().includes(query) ||
      String(item.customerName || '').toLowerCase().includes(query) ||
      String(item.customerPhone || '').toLowerCase().includes(query) ||
      String(item.selectedVariant || '').toLowerCase().includes(query) ||
      String(item.sessionId || '').toLowerCase().includes(query)
    );
  });

  const totalCartValueBdt = isolated.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.unitPriceBdt || 0)) * Math.max(1, Number(item.quantity || 1)),
    0
  );
  const leadsWithPhoneCount = isolated.filter(
    (item) => Boolean(item.customerPhone && String(item.customerPhone).trim().length >= 6)
  ).length;
  const uniqueProductsCount = new Set(isolated.map((item) => Number(item.productId))).size;

  return {
    items,
    totalActivities: isolated.length,
    totalCartValueBdt,
    leadsWithPhoneCount,
    uniqueProductsCount,
  };
}

export function filterResellerWishlistActivities<T extends ResellerWishlistActivityItem>(
  activities: T[],
  params: {
    resellerUid: string;
    storeId?: number | null;
    searchQuery?: string;
  }
): {
  items: T[];
  totalWishlistItems: number;
  totalWishlistValueBdt: number;
  customersWithPhoneCount: number;
  uniqueWishlistedProductsCount: number;
} {
  const safeList = Array.isArray(activities) ? activities : [];
  const uid = String(params.resellerUid || '').trim();
  const storeIdNum = params.storeId ? Number(params.storeId) : null;

  // Strict tenant isolation per reseller account & store
  const isolated = safeList.filter((item) => {
    if (!uid || String(item.resellerUid || '').trim() !== uid) return false;
    if (storeIdNum !== null && Number(item.storeId) !== storeIdNum) return false;
    return true;
  });

  const query = String(params.searchQuery || '').trim().toLowerCase();
  const items = isolated.filter((item) => {
    if (!query) return true;
    return (
      String(item.productTitle || '').toLowerCase().includes(query) ||
      String(item.customerName || '').toLowerCase().includes(query) ||
      String(item.customerPhone || '').toLowerCase().includes(query) ||
      String(item.selectedVariant || '').toLowerCase().includes(query) ||
      String(item.sessionId || '').toLowerCase().includes(query)
    );
  });

  const totalWishlistValueBdt = isolated.reduce(
    (sum, item) => sum + Math.max(0, Number(item.unitPriceBdt || 0)),
    0
  );
  const customersWithPhoneCount = isolated.filter(
    (item) => Boolean(item.customerPhone && String(item.customerPhone).trim().length >= 6)
  ).length;
  const uniqueWishlistedProductsCount = new Set(
    isolated.map((item) => Number(item.productId))
  ).size;

  return {
    items,
    totalWishlistItems: isolated.length,
    totalWishlistValueBdt,
    customersWithPhoneCount,
    uniqueWishlistedProductsCount,
  };
}

export function getOrderStatusLabelBn(status?: string | null): string {
  const normalized = normalizeOrderStatusKey(status);
  if (normalized === 'PLACED') return 'অপেক্ষমাণ';
  if (normalized === 'CONFIRMED') return 'নিশ্চিত';
  if (normalized === 'PROCESSING') return 'প্রসেসিং';
  if (normalized === 'SHIPPED') return 'কুরিয়ারে দেওয়া হয়েছে';
  if (normalized === 'IN_COURIER') return 'কুরিয়ারে আছে';
  if (normalized === 'OUT_FOR_DELIVERY') return 'ডেলিভারি ম্যানের কাছে';
  if (normalized === 'DELIVERED') return 'ডেলিভারি হয়েছে';
  if (normalized === 'ON_HOLD') return 'হোল্ড';
  if (normalized === 'CANCELLED') return 'ক্যানসেল';
  if (normalized === 'RETURNED' || normalized === 'RETURN_REQUESTED') return 'রিটার্ন';
  if (normalized === 'RETURN_RECEIVED') return 'রিটার্ন রিসিভড';
  if (normalized === 'PARTIAL_DELIVERED') return 'আংশিক ডেলিভারি';
  if (normalized === 'PARTIAL_RETURNED') return 'আংশিক রিটার্ন';
  if (normalized === 'REDELIVERY') return 'পুনরায় ডেলিভারি';
  if (normalized === 'FAKE_ORDER') return 'ফেক অর্ডার';
  if (normalized === 'LOST') return 'লস্ট';
  return String(status || 'অপেক্ষমাণ');
}

export function getResellerOrderStatusLabel(status: string, lang: 'bn' | 'en'): string {
  if (lang === 'bn') {
    if (normalizeOrderStatusKey(status) === 'LOST') return 'লস্ট (Lost)';
    return getOrderStatusLabelBn(status);
  }
  const normalized = normalizeOrderStatusKey(status);
  if (normalized === 'PLACED') return 'Pending';
  if (normalized === 'CONFIRMED') return 'Confirmed';
  if (normalized === 'PROCESSING') return 'Processing';
  if (normalized === 'SHIPPED') return 'Handed to Courier';
  if (normalized === 'IN_COURIER') return 'In Courier';
  if (normalized === 'OUT_FOR_DELIVERY') return 'Out for Delivery';
  if (normalized === 'DELIVERED') return 'Delivered';
  if (normalized === 'ON_HOLD') return 'On Hold';
  if (normalized === 'CANCELLED') return 'Cancelled';
  if (normalized === 'RETURNED' || normalized === 'RETURN_REQUESTED') return 'Returned';
  if (normalized === 'RETURN_RECEIVED') return 'Return Received';
  if (normalized === 'PARTIAL_DELIVERED') return 'Partial Delivered';
  if (normalized === 'PARTIAL_RETURNED') return 'Partial Returned';
  if (normalized === 'REDELIVERY') return 'Redelivery';
  if (normalized === 'FAKE_ORDER') return 'Fake Order';
  if (normalized === 'LOST') return 'Lost';
  return status;
}

export interface OrderModeratorCommentEntry {
  id: string;
  authorName: string;
  authorRole: string;
  comment: string;
  createdAt: string;
}

/**
 * Extracts both the customer's Order Note (`customerOrderNote`) and internal Moderator/Admin
 * Comments (`moderatorComments` + `latestModeratorComment`) from an order record.
 */
export function extractOrderNotesAndModeratorComments(order: {
  customerNotes?: string | null;
  fulfillmentRecordsJson?: string | null;
  customerRequestJson?: string | null;
}): {
  customerOrderNote: string;
  moderatorComments: OrderModeratorCommentEntry[];
  latestModeratorComment: OrderModeratorCommentEntry | null;
} {
  const customerOrderNote = String(order?.customerNotes || '').trim();
  let moderatorComments: OrderModeratorCommentEntry[] = [];

  try {
    const fulfillments = JSON.parse(order?.fulfillmentRecordsJson || '[]');
    const first = Array.isArray(fulfillments) && fulfillments[0] ? fulfillments[0] : {};
    if (Array.isArray(first.moderatorComments)) {
      moderatorComments = first.moderatorComments.filter(
        (c: any) => c && typeof c.comment === 'string' && c.comment.trim()
      );
    } else if (typeof first.moderatorComment === 'string' && first.moderatorComment.trim()) {
      moderatorComments = [
        {
          id: 'mod-legacy-1',
          authorName: String(first.moderatorAuthor || 'Moderator'),
          authorRole: String(first.moderatorRole || 'ADMIN'),
          comment: first.moderatorComment.trim(),
          createdAt: String(first.moderatorUpdatedAt || new Date().toISOString()),
        },
      ];
    }
  } catch {
    moderatorComments = [];
  }

  if (moderatorComments.length === 0 && order?.customerRequestJson) {
    try {
      const reqObj = JSON.parse(order.customerRequestJson || '{}');
      if (Array.isArray(reqObj?.moderatorComments)) {
        moderatorComments = reqObj.moderatorComments.filter(
          (c: any) => c && typeof c.comment === 'string' && c.comment.trim()
        );
      }
    } catch {}
  }

  return {
    customerOrderNote,
    moderatorComments,
    latestModeratorComment: moderatorComments.length > 0 ? moderatorComments[0] : null,
  };
}

/**
 * Prepends a new moderator/admin comment to an order's moderator comment log so all other
 * moderators and admins can see call logs, price edit notes, or follow-up status.
 * Supports both:
 *   appendOrderModeratorComment(existingComments, { comment, authorName, authorRole })
 * and:
 *   appendOrderModeratorComment({ existingComments, commentText, authorName, authorEmail, authorRole })
 */
export function appendOrderModeratorComment(
  arg1:
    | OrderModeratorCommentEntry[]
    | {
        existingComments?: OrderModeratorCommentEntry[];
        commentText?: string;
        comment?: string;
        authorName?: string;
        authorEmail?: string;
        authorRole?: string;
        nowIso?: string;
      },
  arg2?: {
    comment?: string;
    commentText?: string;
    authorName?: string;
    authorEmail?: string;
    authorRole?: string;
    nowIso?: string;
  }
): OrderModeratorCommentEntry[] {
  const isTwoArg = Array.isArray(arg1) || arg2 !== undefined;
  const existingComments = isTwoArg
    ? (arg1 as OrderModeratorCommentEntry[])
    : (arg1 as any)?.existingComments;
  const opts = isTwoArg ? arg2 || {} : (arg1 as any) || {};

  const safeExisting = Array.isArray(existingComments) ? [...existingComments] : [];
  const trimmed = String(opts.comment ?? opts.commentText ?? '').trim();
  if (!trimmed) return safeExisting;

  const entry: OrderModeratorCommentEntry = {
    id: `mod-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    authorName: String(opts.authorName || opts.authorEmail || 'Store Admin').trim(),
    authorRole: String(opts.authorRole || 'MODERATOR').trim(),
    comment: trimmed,
    createdAt: opts.nowIso || new Date().toISOString(),
  };

  return [entry, ...safeExisting].slice(0, 30);
}

export interface ResellerDeliveryZone {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
  labelBn: string;
  labelEn: string;
  division: string;
  divisionBn: string;
  divisionEn: string;
  chargeBdt: number;
  etaText: string;
  estimatedDaysBn: string;
  estimatedDaysEn: string;
  enabled: boolean;
  isCustom?: boolean;
}

export const DEFAULT_RESELLER_DELIVERY_ZONES: ResellerDeliveryZone[] = [
  {
    id: 'INSIDE_DHAKA_70',
    code: 'INSIDE_DHAKA_70',
    nameBn: 'ঢাকার ভিতরে (Inside Dhaka)',
    nameEn: 'Inside Dhaka Metro',
    labelBn: 'ঢাকার ভিতরে (Inside Dhaka)',
    labelEn: 'Inside Dhaka Metro',
    division: 'ঢাকা সিটি কর্পোরেশন',
    divisionBn: 'ঢাকা সিটি কর্পোরেশন',
    divisionEn: 'Dhaka City Corporation',
    chargeBdt: 70,
    etaText: '১-২ দিন',
    estimatedDaysBn: '১-২ দিন',
    estimatedDaysEn: '1-2 Days',
    enabled: true,
    isCustom: false,
  },
  {
    id: 'SUB_DHAKA_100',
    code: 'SUB_DHAKA_100',
    nameBn: 'সাব-ঢাকা (সাভার, গাজীপুর, নারায়ণগঞ্জ, কেরানীগঞ্জ)',
    nameEn: 'Sub-Dhaka (Savar, Gazipur, Narayanganj, Keraniganj)',
    labelBn: 'সাব-ঢাকা (সাভার, গাজীপুর, নারায়ণগঞ্জ, কেরানীগঞ্জ)',
    labelEn: 'Sub-Dhaka (Savar, Gazipur, Narayanganj, Keraniganj)',
    division: 'ঢাকা শহরতলী',
    divisionBn: 'ঢাকা শহরতলী',
    divisionEn: 'Dhaka Sub-Urban',
    chargeBdt: 100,
    etaText: '২-৩ দিন',
    estimatedDaysBn: '২-৩ দিন',
    estimatedDaysEn: '2-3 Days',
    enabled: true,
    isCustom: false,
  },
  {
    id: 'OUTSIDE_DHAKA_130',
    code: 'OUTSIDE_DHAKA_130',
    nameBn: 'ঢাকার বাহিরে (সকল জেলা)',
    nameEn: 'Outside Dhaka (All Districts)',
    labelBn: 'ঢাকার বাহিরে (সকল জেলা)',
    labelEn: 'Outside Dhaka (All Districts)',
    division: 'সারাদেশ (৬৪ জেলা)',
    divisionBn: 'সারাদেশ (৬৪ জেলা)',
    divisionEn: 'Nationwide (64 Districts)',
    chargeBdt: 130,
    etaText: '৩-৫ দিন',
    estimatedDaysBn: '৩-৫ দিন',
    estimatedDaysEn: '3-5 Days',
    enabled: true,
    isCustom: false,
  },
  {
    id: 'CHATTOGRAM_METRO_110',
    code: 'CHATTOGRAM_METRO_110',
    nameBn: 'চট্টগ্রাম মেট্রো (Chattogram City)',
    nameEn: 'Chattogram Metro',
    labelBn: 'চট্টগ্রাম মেট্রো (Chattogram City)',
    labelEn: 'Chattogram Metro',
    division: 'চট্টগ্রাম বিভাগ',
    divisionBn: 'চট্টগ্রাম বিভাগ',
    divisionEn: 'Chattogram Division',
    chargeBdt: 110,
    etaText: '২-৩ দিন',
    estimatedDaysBn: '২-৩ দিন',
    estimatedDaysEn: '2-3 Days',
    enabled: true,
    isCustom: false,
  },
  {
    id: 'SYLHET_METRO_120',
    code: 'SYLHET_METRO_120',
    nameBn: 'সিলেট মেট্রো (Sylhet City)',
    nameEn: 'Sylhet Metro',
    labelBn: 'সিলেট মেট্রো (Sylhet City)',
    labelEn: 'Sylhet Metro',
    division: 'সিলেট বিভাগ',
    divisionBn: 'সিলেট বিভাগ',
    divisionEn: 'Sylhet Division',
    chargeBdt: 120,
    etaText: '২-৪ দিন',
    estimatedDaysBn: '২-৪ দিন',
    estimatedDaysEn: '2-4 Days',
    enabled: false,
    isCustom: false,
  },
  {
    id: 'RAJSHAHI_KHULNA_120',
    code: 'RAJSHAHI_KHULNA_120',
    nameBn: 'রাজশাহী ও খুলনা সদর',
    nameEn: 'Rajshahi & Khulna Sadar',
    labelBn: 'রাজশাহী ও খুলনা সদর',
    labelEn: 'Rajshahi & Khulna Sadar',
    division: 'রাজশাহী ও খুলনা',
    divisionBn: 'রাজশাহী ও খুলনা',
    divisionEn: 'Rajshahi & Khulna',
    chargeBdt: 120,
    etaText: '২-৪ দিন',
    estimatedDaysBn: '২-৪ দিন',
    estimatedDaysEn: '2-4 Days',
    enabled: false,
    isCustom: false,
  },
  {
    id: 'EXPRESS_DHAKA_150',
    code: 'EXPRESS_DHAKA_150',
    nameBn: 'এক্সপ্রেস সেম-ডে ডেলিভারি (ঢাকা)',
    nameEn: 'Express Same-Day Delivery (Dhaka)',
    labelBn: 'এক্সপ্রেস সেম-ডে ডেলিভারি (ঢাকা)',
    labelEn: 'Express Same-Day Delivery (Dhaka)',
    division: 'ঢাকা মেট্রো জরুরি',
    divisionBn: 'ঢাকা মেট্রো জরুরি',
    divisionEn: 'Dhaka Urgent Express',
    chargeBdt: 150,
    etaText: '৬-১২ ঘণ্টা',
    estimatedDaysBn: '৬-১২ ঘণ্টা',
    estimatedDaysEn: '6-12 Hours',
    enabled: false,
    isCustom: false,
  },
  {
    id: 'FREE_DELIVERY_0',
    code: 'FREE_DELIVERY_0',
    nameBn: 'ফ্রি ডেলিভারি (স্পেশাল অফার)',
    nameEn: 'Free Delivery (Special Campaign)',
    labelBn: 'ফ্রি ডেলিভারি (স্পেশাল অফার)',
    labelEn: 'Free Delivery (Special Campaign)',
    division: 'সকল এরিয়া',
    divisionBn: 'সকল এরিয়া',
    divisionEn: 'All Eligible Areas',
    chargeBdt: 0,
    etaText: '২-৪ দিন',
    estimatedDaysBn: '২-৪ দিন',
    estimatedDaysEn: '2-4 Days',
    enabled: true,
    isCustom: false,
  },
];

export function normalizeResellerDeliveryZones(
  rawZones: any,
  _fallbackRates?: { insideDhakaBdt?: number; outsideDhakaBdt?: number }
): ResellerDeliveryZone[] {
  const customOrSaved: any[] = Array.isArray(rawZones) ? rawZones : [];
  if (customOrSaved.length === 0) {
    return DEFAULT_RESELLER_DELIVERY_ZONES.map((z) => ({ ...z }));
  }

  const defaultById = new Map<string, ResellerDeliveryZone>();
  DEFAULT_RESELLER_DELIVERY_ZONES.forEach((def) => {
    defaultById.set(def.id, def);
    defaultById.set(def.code, def);
  });

  const normalized: ResellerDeliveryZone[] = [];
  const seenIds = new Set<string>();

  for (const saved of customOrSaved) {
    if (!saved || typeof saved !== 'object') continue;
    const id = String(saved.id || saved.code || '').trim();
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const def = defaultById.get(id);
    const nameBn = String(saved.nameBn || saved.labelBn || def?.nameBn || id).trim();
    const nameEn = String(saved.nameEn || saved.labelEn || def?.nameEn || id).trim();
    const divisionBn = String(saved.divisionBn || saved.division || def?.divisionBn || 'কাস্টম জোন').trim();
    const divisionEn = String(saved.divisionEn || saved.division || def?.divisionEn || 'Custom Zone').trim();
    const estimatedDaysBn = String(saved.estimatedDaysBn || saved.etaText || def?.estimatedDaysBn || '২-৩ দিন').trim();
    const estimatedDaysEn = String(saved.estimatedDaysEn || saved.etaText || def?.estimatedDaysEn || '2-3 Days').trim();

    normalized.push({
      id,
      code: id,
      nameBn,
      nameEn,
      labelBn: nameBn,
      labelEn: nameEn,
      division: divisionBn,
      divisionBn,
      divisionEn,
      chargeBdt: Math.max(0, Math.round(Number(saved.chargeBdt ?? def?.chargeBdt ?? 100))),
      etaText: estimatedDaysBn,
      estimatedDaysBn,
      estimatedDaysEn,
      enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : true,
      isCustom: saved.isCustom !== undefined ? Boolean(saved.isCustom) : !def,
    });
  }

  return normalized.length > 0 ? normalized : DEFAULT_RESELLER_DELIVERY_ZONES.map((z) => ({ ...z }));
}

export function toggleOrUpdateDeliveryZone(
  zones: ResellerDeliveryZone[],
  zoneId: string,
  updates: {
    enabled?: boolean;
    chargeBdt?: number;
    nameBn?: string;
    nameEn?: string;
    labelBn?: string;
    labelEn?: string;
  }
): ResellerDeliveryZone[] {
  const normalized = normalizeResellerDeliveryZones(zones);
  return normalized.map((z) => {
    if (z.id !== zoneId && z.code !== zoneId) return z;
    const nextNameBn =
      updates.nameBn !== undefined
        ? String(updates.nameBn).trim() || z.nameBn
        : updates.labelBn !== undefined
        ? String(updates.labelBn).trim() || z.nameBn
        : z.nameBn;
    const nextNameEn =
      updates.nameEn !== undefined
        ? String(updates.nameEn).trim() || z.nameEn
        : updates.labelEn !== undefined
        ? String(updates.labelEn).trim() || z.nameEn
        : z.nameEn;
    return {
      ...z,
      enabled: updates.enabled !== undefined ? Boolean(updates.enabled) : z.enabled,
      chargeBdt:
        updates.chargeBdt !== undefined
          ? Math.max(0, Math.round(Number(updates.chargeBdt)))
          : z.chargeBdt,
      nameBn: nextNameBn,
      nameEn: nextNameEn,
      labelBn: nextNameBn,
      labelEn: nextNameEn,
    };
  });
}

export function addCustomDeliveryZone(
  zones: ResellerDeliveryZone[],
  input: {
    nameBn?: string;
    nameEn?: string;
    labelBn?: string;
    labelEn?: string;
    division?: string;
    divisionBn?: string;
    chargeBdt: number;
    etaText?: string;
    estimatedDaysBn?: string;
    enabled?: boolean;
  }
): {
  zones: ResellerDeliveryZone[];
  createdZone: ResellerDeliveryZone | null;
} {
  const normalized = normalizeResellerDeliveryZones(zones);
  const nameBn = String(input.nameBn || input.labelBn || input.nameEn || input.labelEn || '').trim();
  if (!nameBn) {
    return { zones: normalized, createdZone: null };
  }
  const nameEn = String(input.nameEn || input.labelEn || nameBn).trim();
  const chargeBdt = Math.max(0, Math.round(Number(input.chargeBdt || 0)));
  const slugCode = nameEn
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const id = `CUSTOM_ZONE_${slugCode || Date.now()}_${chargeBdt}`;

  const existingIdx = normalized.findIndex(
    (z) =>
      z.id === id ||
      z.nameBn.toLowerCase() === nameBn.toLowerCase() ||
      z.nameEn.toLowerCase() === nameEn.toLowerCase()
  );

  if (existingIdx >= 0) {
    const updated = normalized.map((z, idx) =>
      idx === existingIdx
        ? {
            ...z,
            chargeBdt,
            enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
          }
        : z
    );
    return { zones: updated, createdZone: updated[existingIdx] };
  }

  const divText = String(input.divisionBn || input.division || 'কাস্টম ডেলিভারি জোন').trim();
  const etaVal = String(input.estimatedDaysBn || input.etaText || '২-৩ দিন').trim();

  const createdZone: ResellerDeliveryZone = {
    id,
    code: id,
    nameBn,
    nameEn,
    labelBn: nameBn,
    labelEn: nameEn,
    division: divText,
    divisionBn: divText,
    divisionEn: divText,
    chargeBdt,
    etaText: etaVal,
    estimatedDaysBn: etaVal,
    estimatedDaysEn: '2-3 Days',
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    isCustom: true,
  };

  return {
    zones: [...normalized, createdZone],
    createdZone,
  };
}

export function getShippingChargeForDeliveryZone(
  zones: ResellerDeliveryZone[],
  selectedZoneCode: string
): number {
  const normalized = normalizeResellerDeliveryZones(zones);
  const matched = normalized.find(
    (z) => z.id === selectedZoneCode || z.code === selectedZoneCode
  );
  if (matched) return matched.chargeBdt;
  if (selectedZoneCode === 'INSIDE_DHAKA_70') return 70;
  if (selectedZoneCode === 'SUB_DHAKA_100') return 100;
  if (selectedZoneCode === 'FREE_DELIVERY_0') return 0;
  return 130;
}

export function updateResellerDeliveryZone(
  zones: ResellerDeliveryZone[],
  zoneId: string,
  updates: Partial<ResellerDeliveryZone>
): ResellerDeliveryZone[] {
  const normalized = normalizeResellerDeliveryZones(zones);
  return normalized.map((z) => {
    if (z.id !== zoneId && z.code !== zoneId) return z;
    const nameBn = updates.nameBn || updates.labelBn || z.nameBn;
    const nameEn = updates.nameEn || updates.labelEn || z.nameEn;
    const chargeBdt =
      updates.chargeBdt !== undefined
        ? Math.max(0, Math.round(Number(updates.chargeBdt) || 0))
        : z.chargeBdt;
    const division = updates.division || updates.divisionBn || z.division;
    const etaText = updates.etaText || updates.estimatedDaysBn || z.etaText;
    const enabled = updates.enabled !== undefined ? Boolean(updates.enabled) : z.enabled;

    return {
      ...z,
      nameBn,
      nameEn,
      labelBn: nameBn,
      labelEn: nameEn,
      chargeBdt,
      division,
      divisionBn: division,
      divisionEn: updates.divisionEn || division,
      etaText,
      estimatedDaysBn: etaText,
      estimatedDaysEn: updates.estimatedDaysEn || etaText,
      enabled,
    };
  });
}

export function deleteResellerDeliveryZone(
  zones: ResellerDeliveryZone[],
  zoneId: string
): { success: boolean; zones: ResellerDeliveryZone[]; error?: string } {
  const currentList = Array.isArray(zones) && zones.length > 0 ? zones : normalizeResellerDeliveryZones(zones);
  if (currentList.length <= 1) {
    return {
      success: false,
      zones: currentList,
      error: 'Cannot delete all delivery zones. At least one zone is required.',
    };
  }
  const filtered = currentList.filter((z) => z.id !== zoneId && z.code !== zoneId);
  return {
    success: true,
    zones: filtered,
  };
}

/**
 * ============================================================================
 * 28. Super Admin-Governed Global Product Variants & Reseller Variant Requests
 * ============================================================================
 * Resellers cannot arbitrarily create global variants or use matrix generators.
 * The variants available are centrally defined and enabled by Super Admin:
 * - Size (S, M, XL, etc.)
 * - Color (Reseller can assign colors when enabled by Super Admin)
 * - Product Type / Model (Custom name & price)
 * - Weight & Dimensions (KG, Gram, Liter, Meter, Inch, etc.)
 * - Built-in extensions: Storage (64GB, 128GB), Package Bundle, Material, Fragrance.
 * Resellers can view all available variants and which of their products have variants enabled.
 * Resellers can submit a "Request a Variant / Edit Request" with status tracking (PENDING, APPROVED, REJECTED).
 */

export type GlobalVariantCategoryType =
  | 'CHOICE'
  | 'COLOR'
  | 'CUSTOM_NAME_PRICE'
  | 'UNIT_MEASURE'
  | 'BUNDLE'
  | 'TEXT_SPEC';

export interface GlobalVariantOption {
  id: string;
  labelBn: string;
  labelEn: string;
  value: string;
  colorHex?: string;
  enabledByAdmin: boolean;
}

export interface GlobalProductVariant {
  id: string;
  key: string;
  nameBn: string;
  nameEn: string;
  categoryType: GlobalVariantCategoryType;
  enabledByAdmin: boolean;
  allowResellerCustomOptions: boolean;
  descriptionBn: string;
  descriptionEn: string;
  options: GlobalVariantOption[];
  displayOrder: number;
}

export interface ResellerVariantRequest {
  id: string;
  resellerUid: string;
  resellerName: string;
  resellerEmail: string;
  storeId?: number | null;
  storeName?: string | null;
  requestType: 'NEW_VARIANT' | 'EDIT_EXISTING';
  targetVariantKey?: string;
  suggestedNameBn: string;
  suggestedNameEn: string;
  suggestedOptions: string[];
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_GLOBAL_PRODUCT_VARIANTS: GlobalProductVariant[] = [
  {
    id: 'var-size',
    key: 'size',
    nameBn: 'সাইজ ভেরিয়েন্ট (পোশাক ও জুতো)',
    nameEn: 'Size Variant (Apparel & Footwear)',
    categoryType: 'CHOICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: 'সুপার অ্যাডমিন দ্বারা সক্রিয় সাইজসমূহ রিসেলাররা সিলেক্ট করতে পারেন।',
    descriptionEn: 'Pre-governed apparel and footwear sizes approved by Super Admin.',
    displayOrder: 1,
    options: [
      { id: 'opt-xs', labelBn: 'XS (এক্সট্রা স্মল)', labelEn: 'XS (Extra Small)', value: 'XS', enabledByAdmin: true },
      { id: 'opt-s', labelBn: 'S (স্মল)', labelEn: 'S (Small)', value: 'S', enabledByAdmin: true },
      { id: 'opt-m', labelBn: 'M (মিডিয়াম)', labelEn: 'M (Medium)', value: 'M', enabledByAdmin: true },
      { id: 'opt-l', labelBn: 'L (লার্জ)', labelEn: 'L (Large)', value: 'L', enabledByAdmin: true },
      { id: 'opt-xl', labelBn: 'XL (এক্সেল)', labelEn: 'XL (Extra Large)', value: 'XL', enabledByAdmin: true },
      { id: 'opt-xxl', labelBn: 'XXL (ডাবল এক্সেল)', labelEn: 'XXL (2X Large)', value: 'XXL', enabledByAdmin: true },
      { id: 'opt-3xl', labelBn: '3XL', labelEn: '3XL', value: '3XL', enabledByAdmin: true },
      { id: 'opt-free', labelBn: 'ফ্রি সাইজ (Free Size)', labelEn: 'Free Size', value: 'Free Size', enabledByAdmin: true },
      { id: 'opt-30', labelBn: '৩০ ইঞ্চি (Waist 30)', labelEn: 'Waist 30', value: '30', enabledByAdmin: true },
      { id: 'opt-32', labelBn: '৩২ ইঞ্চি (Waist 32)', labelEn: 'Waist 32', value: '32', enabledByAdmin: true },
      { id: 'opt-34', labelBn: '৩৪ ইঞ্চি (Waist 34)', labelEn: 'Waist 34', value: '34', enabledByAdmin: true },
      { id: 'opt-36', labelBn: '৩৬ ইঞ্চি (Waist 36)', labelEn: 'Waist 36', value: '36', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-color',
    key: 'color',
    nameBn: 'কালার ভেরিয়েন্ট (রঙ ও শেড)',
    nameEn: 'Color Variant (Color & Shades)',
    categoryType: 'COLOR',
    enabledByAdmin: true,
    allowResellerCustomOptions: true,
    descriptionBn: 'সুপার অ্যাডমিন এনাবল রাখলে রিসেলাররা পছন্দের কালার বা শেড নির্বাচন ও কাস্টমাইজ করতে পারেন।',
    descriptionEn: 'When enabled by Super Admin, resellers can turn on color variants and set custom colors.',
    displayOrder: 2,
    options: [
      { id: 'opt-navy', labelBn: 'নেভি ব্লু', labelEn: 'Navy Blue', value: 'Navy Blue', colorHex: '#1E3A8A', enabledByAdmin: true },
      { id: 'opt-black', labelBn: 'জেট ব্ল্যাক', labelEn: 'Jet Black', value: 'Black', colorHex: '#0F172A', enabledByAdmin: true },
      { id: 'opt-maroon', labelBn: 'মেরুন', labelEn: 'Maroon', value: 'Maroon', colorHex: '#881337', enabledByAdmin: true },
      { id: 'opt-white', labelBn: 'হোয়াইট / সাদা', labelEn: 'Off-White', value: 'White', colorHex: '#F8FAFC', enabledByAdmin: true },
      { id: 'opt-crimson', labelBn: 'ক্রিমসন রেড', labelEn: 'Crimson Red', value: 'Crimson Red', colorHex: '#991B1B', enabledByAdmin: true },
      { id: 'opt-green', labelBn: 'ফরেস্ট গ্রিন', labelEn: 'Forest Green', value: 'Forest Green', colorHex: '#065F46', enabledByAdmin: true },
      { id: 'opt-blue', labelBn: 'রয়্যাল ব্লু', labelEn: 'Royal Blue', value: 'Royal Blue', colorHex: '#2563EB', enabledByAdmin: true },
      { id: 'opt-charcoal', labelBn: 'চারকোল গ্রে', labelEn: 'Charcoal Gray', value: 'Charcoal', colorHex: '#334155', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-product-type',
    key: 'product_type',
    nameBn: 'প্রোডাক্ট টাইপ / মডেল ভেরিয়েশন',
    nameEn: 'Product Type / Model Variation',
    categoryType: 'CUSTOM_NAME_PRICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: true,
    descriptionBn: 'রিসেলার প্রোডাক্টের টাইপ/সংস্করণ (যেমন: ওয়্যারলেস, ওয়্যার্ড, প্রো, স্ট্যান্ডার্ড) এবং ভিন্ন প্রাইস যুক্ত করতে পারেন।',
    descriptionEn: 'Resellers can specify product edition names (e.g. Wireless, Pro, Standard) and custom pricing.',
    displayOrder: 3,
    options: [
      { id: 'opt-standard', labelBn: 'স্ট্যান্ডার্ড এডিশন', labelEn: 'Standard Edition', value: 'Standard', enabledByAdmin: true },
      { id: 'opt-pro', labelBn: 'প্রো / প্রিমিয়াম এডিশন', labelEn: 'Pro / Premium Edition', value: 'Pro', enabledByAdmin: true },
      { id: 'opt-wireless', labelBn: 'ওয়্যারলেস / ব্লুটুথ', labelEn: 'Wireless Edition', value: 'Wireless', enabledByAdmin: true },
      { id: 'opt-wired', labelBn: 'ওয়্যার্ড সংস্করণ', labelEn: 'Wired Edition', value: 'Wired', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-weight-dim',
    key: 'weight_dimensions',
    nameBn: 'ওজন ও পরিমাপ (কেজি, গ্রাম, লিটার, মিটার, ইঞ্চি)',
    nameEn: 'Weight & Measurements (KG, Gram, Liter, Meter, Inch)',
    categoryType: 'UNIT_MEASURE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: 'কেজি, গ্রাম, লিটার, মিলি, মিটার, ইঞ্চি পরিমাপক ভেরিয়েন্ট।',
    descriptionEn: 'Governed measurement units: KG, Gram, Liter, ML, Meter, Inch, Foot.',
    displayOrder: 4,
    options: [
      { id: 'opt-kg', labelBn: 'কেজি (Kilogram - KG)', labelEn: 'Kilogram (KG)', value: 'KG', enabledByAdmin: true },
      { id: 'opt-gm', labelBn: 'গ্রাম (Gram - gm)', labelEn: 'Gram (gm)', value: 'Gram', enabledByAdmin: true },
      { id: 'opt-ltr', labelBn: 'লিটার (Liter - L)', labelEn: 'Liter (L)', value: 'Liter', enabledByAdmin: true },
      { id: 'opt-ml', labelBn: 'মিলি (Milliliter - ML)', labelEn: 'Milliliter (ML)', value: 'ML', enabledByAdmin: true },
      { id: 'opt-mtr', labelBn: 'মিটার (Meter)', labelEn: 'Meter (m)', value: 'Meter', enabledByAdmin: true },
      { id: 'opt-inch', labelBn: 'ইঞ্চি (Inch)', labelEn: 'Inch (in)', value: 'Inch', enabledByAdmin: true },
      { id: 'opt-ft', labelBn: 'ফুট (Foot / Feet)', labelEn: 'Foot (ft)', value: 'Foot', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-storage',
    key: 'storage_capacity',
    nameBn: 'স্টোরেজ ও মেমোরি ক্যাপাসিটি',
    nameEn: 'Storage & Memory Capacity',
    categoryType: 'CHOICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: 'ইলেকট্রনিক্স ও গ্যাজেটের জন্য জিবি/টিবি স্টোরেজ অপশন।',
    descriptionEn: 'Pre-set memory and storage tiers for mobile and gadgets.',
    displayOrder: 5,
    options: [
      { id: 'opt-32gb', labelBn: '৩২ জিবি (32GB)', labelEn: '32GB Storage', value: '32GB', enabledByAdmin: true },
      { id: 'opt-64gb', labelBn: '৬৪ জিবি (64GB)', labelEn: '64GB Storage', value: '64GB', enabledByAdmin: true },
      { id: 'opt-128gb', labelBn: '১২৮ জিবি (128GB)', labelEn: '128GB Storage', value: '128GB', enabledByAdmin: true },
      { id: 'opt-256gb', labelBn: '২৫৬ জিবি (256GB)', labelEn: '256GB Storage', value: '256GB', enabledByAdmin: true },
      { id: 'opt-512gb', labelBn: '৫১২ জিবি (512GB)', labelEn: '512GB Storage', value: '512GB', enabledByAdmin: true },
      { id: 'opt-1tb', labelBn: '১ টিবি (1TB)', labelEn: '1TB Storage', value: '1TB', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-package',
    key: 'package_bundle',
    nameBn: 'প্যাকেজ ও বান্ডেল টাইপ',
    nameEn: 'Package & Bundle Type',
    categoryType: 'BUNDLE',
    enabledByAdmin: true,
    allowResellerCustomOptions: true,
    descriptionBn: 'সিঙ্গেল পিস, ডবল প্যাক, কম্বো বা মাল্টি-প্যাক অফার।',
    descriptionEn: 'Single, duo pack, combo package, or bulk carton specifications.',
    displayOrder: 6,
    options: [
      { id: 'opt-single', labelBn: 'সিঙ্গেল পিস (১ পিস)', labelEn: 'Single Piece', value: 'Single', enabledByAdmin: true },
      { id: 'opt-pack2', labelBn: 'ডুও প্যাক (২ পিস)', labelEn: 'Pack of 2', value: 'Pack of 2', enabledByAdmin: true },
      { id: 'opt-pack3', labelBn: 'ট্রিপল প্যাক (৩ পিস)', labelEn: 'Pack of 3', value: 'Pack of 3', enabledByAdmin: true },
      { id: 'opt-family', labelBn: 'ফ্যামিলি কম্বো প্যাক', labelEn: 'Family Combo Pack', value: 'Family Combo', enabledByAdmin: true },
      { id: 'opt-box10', labelBn: '১০ পিসের বক্স', labelEn: 'Box of 10', value: 'Box of 10', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-material',
    key: 'material_fabric',
    nameBn: 'ফেব্রিক ও উপাদান (ম্যাটেরিয়াল)',
    nameEn: 'Fabric & Material Composition',
    categoryType: 'CHOICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: 'পোশাক, ব্যাগ ও এক্সেসরিজের ফেব্রিক ধরন।',
    descriptionEn: 'Standard textiles, fabrics, and structural materials.',
    displayOrder: 7,
    options: [
      { id: 'opt-cotton', labelBn: '১০০% কটন / সুতি', labelEn: '100% Cotton', value: 'Cotton', enabledByAdmin: true },
      { id: 'opt-silk', labelBn: 'প্রিমিয়াম সিল্ক', labelEn: 'Silk', value: 'Silk', enabledByAdmin: true },
      { id: 'opt-denim', labelBn: 'ডেনিম (Denim)', labelEn: 'Denim', value: 'Denim', enabledByAdmin: true },
      { id: 'opt-leather', labelBn: 'লেদার / চামড়া', labelEn: 'Leather', value: 'Leather', enabledByAdmin: true },
      { id: 'opt-linen', labelBn: 'লিনেন (Linen)', labelEn: 'Linen', value: 'Linen', enabledByAdmin: true },
      { id: 'opt-poly', labelBn: 'পলিয়েস্টার ব্লেন্ড', labelEn: 'Polyester Blend', value: 'Polyester', enabledByAdmin: true },
    ],
  },
  {
    id: 'var-fragrance',
    key: 'flavor_fragrance',
    nameBn: 'ফ্লেভার ও সুবাস (পারফিউম ও স্কিনকেয়ার)',
    nameEn: 'Flavor & Fragrance Notes',
    categoryType: 'CHOICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: 'কসমেটিকস, পারফিউম ও কনজ্যুমার আইটেমের জন্য ফ্লেভার বা সুবাস।',
    descriptionEn: 'Fragrance notes and consumer flavor variants.',
    displayOrder: 8,
    options: [
      { id: 'opt-oud', labelBn: 'অ্যারাবিয়ান ওউদ (Oud)', labelEn: 'Arabian Oud', value: 'Oud', enabledByAdmin: true },
      { id: 'opt-rose', labelBn: 'রোজ ফ্লোরাল (Rose)', labelEn: 'Rose Floral', value: 'Rose', enabledByAdmin: true },
      { id: 'opt-citrus', labelBn: 'সিট্রাস ফ্রেশ (Citrus)', labelEn: 'Citrus Fresh', value: 'Citrus', enabledByAdmin: true },
      { id: 'opt-vanilla', labelBn: 'ভ্যানিলা (Vanilla)', labelEn: 'Vanilla', value: 'Vanilla', enabledByAdmin: true },
      { id: 'opt-chocolate', labelBn: 'চকলেট (Chocolate)', labelEn: 'Chocolate', value: 'Chocolate', enabledByAdmin: true },
      { id: 'opt-mint', labelBn: 'কুল পুদিনা / মিন্ট', labelEn: 'Cool Mint', value: 'Mint', enabledByAdmin: true },
    ],
  },
];

export function normalizeGlobalVariantsCatalog(
  input: any[] | null | undefined
): GlobalProductVariant[] {
  if (!Array.isArray(input) || input.length === 0) {
    return JSON.parse(JSON.stringify(DEFAULT_GLOBAL_PRODUCT_VARIANTS));
  }

  const defaultKeys = new Map(DEFAULT_GLOBAL_PRODUCT_VARIANTS.map((v) => [v.key, v]));
  const seenKeys = new Set<string>();
  const normalized: GlobalProductVariant[] = [];

  input.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const key = String(item.key || item.id || `variant_${index}`).trim().toLowerCase();
    if (seenKeys.has(key)) return;
    seenKeys.add(key);

    const fallback = defaultKeys.get(key);
    const options: GlobalVariantOption[] = Array.isArray(item.options)
      ? item.options.map((opt: any, optIdx: number) => ({
          id: String(opt.id || `opt-${optIdx}`),
          labelBn: String(opt.labelBn || opt.label || opt.value || `অপশন ${optIdx + 1}`),
          labelEn: String(opt.labelEn || opt.label || opt.value || `Option ${optIdx + 1}`),
          value: String(opt.value || opt.label || `Val-${optIdx + 1}`),
          colorHex: opt.colorHex ? String(opt.colorHex) : undefined,
          enabledByAdmin: opt.enabledByAdmin !== undefined ? Boolean(opt.enabledByAdmin) : true,
        }))
      : fallback
      ? fallback.options
      : [];

    normalized.push({
      id: String(item.id || fallback?.id || `var-${key}`),
      key,
      nameBn: String(item.nameBn || fallback?.nameBn || key),
      nameEn: String(item.nameEn || fallback?.nameEn || key),
      categoryType: item.categoryType || fallback?.categoryType || 'CHOICE',
      enabledByAdmin: item.enabledByAdmin !== undefined ? Boolean(item.enabledByAdmin) : (fallback?.enabledByAdmin ?? true),
      allowResellerCustomOptions: item.allowResellerCustomOptions !== undefined
        ? Boolean(item.allowResellerCustomOptions)
        : (fallback?.allowResellerCustomOptions ?? false),
      descriptionBn: String(item.descriptionBn || fallback?.descriptionBn || ''),
      descriptionEn: String(item.descriptionEn || fallback?.descriptionEn || ''),
      options,
      displayOrder: typeof item.displayOrder === 'number' ? item.displayOrder : (fallback?.displayOrder ?? index + 1),
    });
  });

  // Ensure any missing default variants exist in the catalog
  for (const def of DEFAULT_GLOBAL_PRODUCT_VARIANTS) {
    if (!seenKeys.has(def.key)) {
      normalized.push(JSON.parse(JSON.stringify(def)));
      seenKeys.add(def.key);
    }
  }

  return normalized.sort((a, b) => a.displayOrder - b.displayOrder);
}

export function validateVariantRequestInput(
  input: any,
  reseller: { uid: string; fullName?: string; email: string; storeId?: number | null; storeName?: string | null }
): { valid: boolean; errors?: string[]; request?: ResellerVariantRequest } {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['ইনপুট ডাটা অবশ্যই একটি অবজেক্ট হতে হবে।'] };
  }

  const suggestedNameBn = String(input.suggestedNameBn || input.variantName || input.suggestedName || '').trim();
  const suggestedNameEn = String(input.suggestedNameEn || input.variantNameEn || suggestedNameBn).trim();

  if (!suggestedNameBn) {
    errors.push('ভেরিয়েন্টের নাম উল্লেখ করা আবশ্যক।');
  }

  const requestType: 'NEW_VARIANT' | 'EDIT_EXISTING' =
    input.requestType === 'EDIT_EXISTING' ? 'EDIT_EXISTING' : 'NEW_VARIANT';

  let rawOptions: string[] = [];
  if (Array.isArray(input.suggestedOptions)) {
    rawOptions = input.suggestedOptions.map((o: any) => String(o).trim()).filter(Boolean);
  } else if (typeof input.suggestedOptions === 'string') {
    rawOptions = input.suggestedOptions
      .split(/[,;\n]+/)
      .map((s: string) => s.trim())
      .filter(Boolean);
  }

  if (rawOptions.length === 0) {
    errors.push('অন্তত একটি প্রস্তাবিত ভেরিয়েন্ট অপশন বা মান উল্লেখ করুন।');
  }

  const reason = String(input.reason || input.note || input.justification || '').trim();
  if (reason.length < 5) {
    errors.push('সুপার অ্যাডমিনের জন্য অন্তত ৫ অক্ষরের কারণ বা নোট উল্লেখ করুন।');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const nowIso = new Date().toISOString();
  const createdReq: ResellerVariantRequest = {
    id: `vreq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    resellerUid: reseller.uid,
    resellerName: reseller.fullName || 'Reseller',
    resellerEmail: reseller.email,
    storeId: reseller.storeId ?? null,
    storeName: reseller.storeName ?? null,
    requestType,
    targetVariantKey: input.targetVariantKey ? String(input.targetVariantKey).trim().toLowerCase() : undefined,
    suggestedNameBn,
    suggestedNameEn,
    suggestedOptions: Array.from(new Set(rawOptions)),
    reason,
    status: 'PENDING',
    adminNotes: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return { valid: true, request: createdReq };
}

export function reviewVariantRequest(
  request: ResellerVariantRequest,
  action: 'APPROVE' | 'REJECT',
  adminNotes?: string
): ResellerVariantRequest {
  return {
    ...request,
    status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    adminNotes: adminNotes ? String(adminNotes).trim() : null,
    updatedAt: new Date().toISOString(),
  };
}

export function applyApprovedVariantRequestToCatalog(
  catalog: GlobalProductVariant[],
  approvedRequest: ResellerVariantRequest
): GlobalProductVariant[] {
  const normalized = normalizeGlobalVariantsCatalog(catalog);
  if (approvedRequest.status !== 'APPROVED') return normalized;

  // Case 1: Edit existing target variant
  if (approvedRequest.targetVariantKey) {
    const targetIdx = normalized.findIndex(
      (v) => v.key.toLowerCase() === approvedRequest.targetVariantKey!.toLowerCase()
    );
    if (targetIdx >= 0) {
      const existing = normalized[targetIdx];
      const existingValues = new Set(existing.options.map((o) => o.value.toLowerCase()));
      const newOpts: GlobalVariantOption[] = [...existing.options];

      approvedRequest.suggestedOptions.forEach((optStr) => {
        if (!existingValues.has(optStr.toLowerCase())) {
          existingValues.add(optStr.toLowerCase());
          newOpts.push({
            id: `opt-${existing.key}-${optStr.toLowerCase().replace(/\s+/g, '-')}`,
            labelBn: optStr,
            labelEn: optStr,
            value: optStr,
            enabledByAdmin: true,
          });
        }
      });

      normalized[targetIdx] = {
        ...existing,
        options: newOpts,
      };
      return normalized;
    }
  }

  // Case 2: New custom variant category approved by Super Admin
  const keyCandidate = approvedRequest.suggestedNameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `custom_${Date.now()}`;

  const exists = normalized.some((v) => v.key === keyCandidate);
  if (exists) return normalized;

  const newVariant: GlobalProductVariant = {
    id: `var-${keyCandidate}`,
    key: keyCandidate,
    nameBn: approvedRequest.suggestedNameBn,
    nameEn: approvedRequest.suggestedNameEn,
    categoryType: 'CHOICE',
    enabledByAdmin: true,
    allowResellerCustomOptions: false,
    descriptionBn: `সুপার অ্যাডমিন কর্তৃক অনুমোদিত ভেরিয়েন্ট (${approvedRequest.resellerName} এর রিকোয়েস্ট থেকে)।`,
    descriptionEn: `Super Admin approved variant created from reseller request.`,
    displayOrder: normalized.length + 1,
    options: approvedRequest.suggestedOptions.map((opt, idx) => ({
      id: `opt-${keyCandidate}-${idx}`,
      labelBn: opt,
      labelEn: opt,
      value: opt,
      enabledByAdmin: true,
    })),
  };

  return [...normalized, newVariant];
}

/**
 * Direct Editable Stock Quantity Input Helper
 * Allows resellers to click directly on the stock count number, type any integer,
 * and validate/clamp smoothly while retaining +/- button functionality.
 */
export function parseDirectStockQuantityInput(
  inputVal: string | number,
  currentStock: number
): { valid: boolean; parsedQty: number; changed: boolean } {
  if (inputVal === '' || inputVal === null || inputVal === undefined) {
    return { valid: false, parsedQty: currentStock, changed: false };
  }
  const cleanStr = String(inputVal).trim();
  const parsed = Number(cleanStr);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    return { valid: false, parsedQty: currentStock, changed: false };
  }
  return {
    valid: true,
    parsedQty: parsed,
    changed: parsed !== currentStock,
  };
}

/**
 * ============================================================================
 * 29. Product-Level Performance Analytics & Customer Purchase Breakdown
 * ============================================================================
 * Computes product-specific performance metrics (total sales BDT, total orders,
 * unique customers, order dates/times, and customer purchaser directory).
 * Strictly isolated per-reseller.
 */

export interface ProductPerformanceOrderEntry {
  orderId: number;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  district: string;
  quantity: number;
  unitPriceBdt: number;
  totalPriceBdt: number;
  orderStatus: string;
  paymentStatus: string;
}

export interface ProductPerformanceCustomerEntry {
  name: string;
  phone: string;
  address: string;
  district: string;
  totalOrders: number;
  totalUnits: number;
  totalSpentBdt: number;
  lastPurchaseDate: string;
}

export interface ProductPerformanceMetrics {
  productId: number;
  productTitle: string;
  productSku: string;
  totalSalesBdt: number;
  totalUnitsSold: number;
  totalOrdersCount: number;
  uniqueCustomersCount: number;
  orders: ProductPerformanceOrderEntry[];
  customers: ProductPerformanceCustomerEntry[];
}

export function computeProductPerformanceMetrics(
  product: any,
  resellerOrders: any[]
): ProductPerformanceMetrics {
  const prodId = Number(product?.id || 0);
  const prodSku = String(product?.sku || '').trim().toLowerCase();
  const prodTitle = String(product?.title || '').trim().toLowerCase();

  let totalSalesBdt = 0;
  let totalUnitsSold = 0;
  const matchedOrders: ProductPerformanceOrderEntry[] = [];
  const customerMap = new Map<string, ProductPerformanceCustomerEntry>();

  if (Array.isArray(resellerOrders)) {
    for (const order of resellerOrders) {
      if (!order) continue;
      const isCancelledOrFake =
        order.orderStatus === 'CANCELLED' || order.orderStatus === 'FAKE_ORDER';

      let items: any[] = [];
      try {
        if (typeof order.itemsSnapshotJson === 'string') {
          items = JSON.parse(order.itemsSnapshotJson);
        } else if (Array.isArray(order.items)) {
          items = order.items;
        }
      } catch {
        items = [];
      }

      if (!Array.isArray(items)) items = [];

      for (const it of items) {
        if (!it) continue;
        const itProdId = Number(it.productId || it.resellerProductId || it.id || 0);
        const itSku = String(it.sku || '').trim().toLowerCase();
        const itTitle = String(it.title || '').trim().toLowerCase();

        const isMatch =
          (prodId > 0 && itProdId === prodId) ||
          (prodSku && itSku && itSku === prodSku) ||
          (prodTitle && itTitle && itTitle === prodTitle);

        if (isMatch) {
          const qty = Math.max(1, Number(it.quantity) || 1);
          const unitPrice =
            Number(it.unitSellingPriceBdt || it.unitPrice || product.sellingPriceBdt) || 0;
          const lineTotal =
            Number(it.lineTotalBdt) || (unitPrice * qty);

          if (!isCancelledOrFake) {
            totalSalesBdt += lineTotal;
            totalUnitsSold += qty;
          }

          const orderEntry: ProductPerformanceOrderEntry = {
            orderId: Number(order.id || 0),
            orderNumber: String(order.orderNumber || `ORD-${order.id || 'N/A'}`),
            createdAt: String(order.createdAt || new Date().toISOString()),
            customerName: String(order.customerName || 'Customer'),
            customerPhone: String(order.customerPhone || 'N/A'),
            customerAddress: String(order.shippingAddress || 'N/A'),
            district: String(order.district || 'Dhaka'),
            quantity: qty,
            unitPriceBdt: unitPrice,
            totalPriceBdt: lineTotal,
            orderStatus: String(order.orderStatus || 'PLACED'),
            paymentStatus: String(order.paymentStatus || 'PENDING'),
          };

          matchedOrders.push(orderEntry);

          const custKey = orderEntry.customerPhone !== 'N/A'
            ? orderEntry.customerPhone
            : orderEntry.customerName.toLowerCase();

          const existingCust = customerMap.get(custKey);
          if (existingCust) {
            existingCust.totalOrders += 1;
            existingCust.totalUnits += qty;
            existingCust.totalSpentBdt += lineTotal;
            if (new Date(orderEntry.createdAt) > new Date(existingCust.lastPurchaseDate)) {
              existingCust.lastPurchaseDate = orderEntry.createdAt;
              existingCust.address = orderEntry.customerAddress;
            }
          } else {
            customerMap.set(custKey, {
              name: orderEntry.customerName,
              phone: orderEntry.customerPhone,
              address: orderEntry.customerAddress,
              district: orderEntry.district,
              totalOrders: 1,
              totalUnits: qty,
              totalSpentBdt: lineTotal,
              lastPurchaseDate: orderEntry.createdAt,
            });
          }
        }
      }
    }
  }

  // Sort orders descending by date
  matchedOrders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Sort customers descending by spend
  const customersList = Array.from(customerMap.values()).sort(
    (a, b) => b.totalSpentBdt - a.totalSpentBdt
  );

  return {
    productId: prodId,
    productTitle: String(product?.title || 'Product'),
    productSku: String(product?.sku || 'SKU'),
    totalSalesBdt,
    totalUnitsSold,
    totalOrdersCount: matchedOrders.length,
    uniqueCustomersCount: customersList.length,
    orders: matchedOrders,
    customers: customersList,
  };
}

// ============================================================================
// 33. DEALER MANAGEMENT SYSTEM: PURE BUSINESS RULES & FINANCIAL CALCULATIONS
// ============================================================================

export interface PurchaseOrderItemDraft {
  productId?: number | null;
  productName: string;
  sku?: string;
  quantity: number;
  unitPurchaseCostBdt: number;
}

export function calculatePurchaseOrderTotals(
  items: PurchaseOrderItemDraft[],
  discountBdt: number = 0,
  additionalChargesBdt: number = 0,
  taxBdt: number = 0
): {
  subtotalBdt: number;
  discountBdt: number;
  additionalChargesBdt: number;
  taxBdt: number;
  grandTotalBdt: number;
  items: Array<PurchaseOrderItemDraft & { subtotalBdt: number }>;
} {
  const sanitizedItems = (items || []).map((item) => {
    const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
    const unitCost = Math.max(0, Math.round(Number(item.unitPurchaseCostBdt) || 0));
    return {
      ...item,
      quantity: qty,
      unitPurchaseCostBdt: unitCost,
      subtotalBdt: qty * unitCost,
    };
  });

  const subtotalBdt = sanitizedItems.reduce((acc, it) => acc + it.subtotalBdt, 0);
  const cleanDiscount = Math.max(0, Math.min(subtotalBdt, Math.round(Number(discountBdt) || 0)));
  const cleanAdditional = Math.max(0, Math.round(Number(additionalChargesBdt) || 0));
  const cleanTax = Math.max(0, Math.round(Number(taxBdt) || 0));
  const grandTotalBdt = Math.max(0, subtotalBdt - cleanDiscount + cleanAdditional + cleanTax);

  return {
    subtotalBdt,
    discountBdt: cleanDiscount,
    additionalChargesBdt: cleanAdditional,
    taxBdt: cleanTax,
    grandTotalBdt,
    items: sanitizedItems,
  };
}

export interface DealerFinancialSummaryInput {
  openingBalanceBdt?: number;
  purchaseOrders?: Array<{
    status: string;
    grandTotalBdt?: number;
  }>;
  payments?: Array<{
    paymentStatus: string;
    paymentAmountBdt?: number;
  }>;
  returns?: Array<{
    returnStatus: string;
    approvedAdjustmentBdt?: number;
  }>;
}

export function computeDealerFinancialSummary(input: DealerFinancialSummaryInput): {
  openingBalanceBdt: number;
  totalPurchasesBdt: number;
  totalPaidBdt: number;
  totalApprovedReturnsBdt: number;
  outstandingDueBdt: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmountBdt: number;
} {
  const openingBalance = Math.round(Number(input.openingBalanceBdt) || 0);

  // Confirmed purchases (DRAFT and CANCELLED orders do not count as liabilities)
  const activePOs = (input.purchaseOrders || []).filter(
    (po) => po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED' || po.status === 'RECEIVED'
  );
  const totalPurchasesBdt = activePOs.reduce(
    (acc, po) => acc + (Math.round(Number(po.grandTotalBdt)) || 0),
    0
  );

  // Payments: Only COMPLETED payments reduce the due! PENDING or REVERSED payments do NOT count
  const allPayments = input.payments || [];
  const completedPayments = allPayments.filter((p) => p.paymentStatus === 'COMPLETED');
  const totalPaidBdt = completedPayments.reduce(
    (acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0),
    0
  );

  const pendingPayments = allPayments.filter((p) => p.paymentStatus === 'PENDING');
  const pendingPaymentsAmountBdt = pendingPayments.reduce(
    (acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0),
    0
  );

  // Returns: Only APPROVED or RESOLVED adjustments reduce the payable liability
  const approvedReturns = (input.returns || []).filter(
    (r) => r.returnStatus === 'APPROVED' || r.returnStatus === 'RESOLVED'
  );
  const totalApprovedReturnsBdt = approvedReturns.reduce(
    (acc, r) => acc + (Math.round(Number(r.approvedAdjustmentBdt)) || 0),
    0
  );

  // Outstanding Due = Opening Balance + Confirmed Purchases - Completed Payments - Approved Returns
  const outstandingDueBdt = openingBalance + totalPurchasesBdt - totalPaidBdt - totalApprovedReturnsBdt;

  return {
    openingBalanceBdt: openingBalance,
    totalPurchasesBdt,
    totalPaidBdt,
    totalApprovedReturnsBdt,
    outstandingDueBdt,
    pendingPaymentsCount: pendingPayments.length,
    pendingPaymentsAmountBdt,
  };
}

export function validateProductReceivingAction(params: {
  orderedQuantity: number;
  previouslyReceived: number;
  newlyReceived: number;
  damagedQuantity: number;
}): {
  isValid: boolean;
  error?: string;
  acceptedQuantity: number;
  newTotalReceived: number;
  remainingQuantity: number;
  isFullyReceived: boolean;
} {
  const ordered = Math.max(0, Math.round(Number(params.orderedQuantity) || 0));
  const prevReceived = Math.max(0, Math.round(Number(params.previouslyReceived) || 0));
  const newlyReceived = Math.round(Number(params.newlyReceived) || 0);
  const damaged = Math.max(0, Math.round(Number(params.damagedQuantity) || 0));

  if (newlyReceived <= 0) {
    return {
      isValid: false,
      error: 'Newly received quantity must be at least 1 unit.',
      acceptedQuantity: 0,
      newTotalReceived: prevReceived,
      remainingQuantity: Math.max(0, ordered - prevReceived),
      isFullyReceived: prevReceived >= ordered,
    };
  }

  if (damaged > newlyReceived) {
    return {
      isValid: false,
      error: 'Damaged quantity cannot exceed newly received quantity.',
      acceptedQuantity: 0,
      newTotalReceived: prevReceived,
      remainingQuantity: Math.max(0, ordered - prevReceived),
      isFullyReceived: prevReceived >= ordered,
    };
  }

  const acceptedQuantity = newlyReceived - damaged;
  const newTotalReceived = prevReceived + newlyReceived;
  const remainingQuantity = Math.max(0, ordered - newTotalReceived);
  const isFullyReceived = newTotalReceived >= ordered;

  return {
    isValid: true,
    acceptedQuantity,
    newTotalReceived,
    remainingQuantity,
    isFullyReceived,
  };
}

export interface DealerLedgerDraftEntry {
  id?: number;
  entryNumber?: string;
  dealerId?: number;
  transactionDate: string | Date;
  transactionType: 'OPENING_BALANCE' | 'PURCHASE' | 'PAYMENT' | 'RETURN_ADJUSTMENT' | 'CORRECTION' | 'REVERSAL';
  description: string;
  debitBdt?: number; // Increases liability/due to dealer
  creditBdt?: number; // Decreases liability/due to dealer
  referenceDocumentUrl?: string | null;
  referenceId?: string | null;
  recordedBy?: string;
}

export function calculateDealerRunningLedger(
  entries: any[]
): Array<any & { debitBdt: number; creditBdt: number; runningBalanceBdt: number }> {
  // Sort entries ascending by date
  const sorted = [...(entries || [])].sort(
    (a, b) => new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime()
  );

  let running = 0;
  return sorted.map((entry) => {
    const debit = Math.max(0, Math.round(Number(entry.debitBdt) || 0));
    const credit = Math.max(0, Math.round(Number(entry.creditBdt) || 0));
    running = running + debit - credit;
    return {
      ...entry,
      debitBdt: debit,
      creditBdt: credit,
      runningBalanceBdt: running,
    };
  });
}

export function computeDealerOverviewStatistics(params: {
  dealers: any[];
  purchaseOrders: any[];
  payments: any[];
  receivings: any[];
  returns: any[];
  dateRange?: { startDate?: string; endDate?: string };
}): {
  totalDealers: number;
  activeDealers: number;
  totalPurchaseValueBdt: number;
  totalPaidAmountBdt: number;
  totalOutstandingDueBdt: number;
  pendingPurchaseOrdersCount: number;
  productsReceivedCount: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmountBdt: number;
  monthlyExpenses: Array<{ month: string; amountBdt: number }>;
  dealerComparison: Array<{
    dealerId: number;
    dealerName: string;
    totalPurchasedBdt: number;
    totalPaidBdt: number;
    dueBdt: number;
  }>;
  topDealers: Array<{
    dealerId: number;
    dealerName: string;
    totalPurchasedBdt: number;
  }>;
} {
  const dealers = params.dealers || [];
  const purchaseOrders = params.purchaseOrders || [];
  const payments = params.payments || [];
  const receivings = params.receivings || [];
  const returns = params.returns || [];

  const totalDealers = dealers.filter((d) => !d.isArchived).length;
  const activeDealers = dealers.filter((d) => !d.isArchived && d.status === 'ACTIVE').length;

  // Filter valid POs
  const validPOs = purchaseOrders.filter(
    (po) => po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED' || po.status === 'RECEIVED'
  );
  const totalPurchaseValueBdt = validPOs.reduce(
    (acc, po) => acc + (Math.round(Number(po.grandTotalBdt)) || 0),
    0
  );

  // Completed payments
  const completedPayments = payments.filter((p) => p.paymentStatus === 'COMPLETED');
  const totalPaidAmountBdt = completedPayments.reduce(
    (acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0),
    0
  );

  // Approved returns
  const approvedReturns = returns.filter(
    (r) => r.returnStatus === 'APPROVED' || r.returnStatus === 'RESOLVED'
  );
  const totalReturnsBdt = approvedReturns.reduce(
    (acc, r) => acc + (Math.round(Number(r.approvedAdjustmentBdt)) || 0),
    0
  );

  // Sum opening balances
  const totalOpeningBalance = dealers
    .filter((d) => !d.isArchived)
    .reduce((acc, d) => acc + (Math.round(Number(d.openingBalanceBdt)) || 0), 0);

  const totalOutstandingDueBdt =
    totalOpeningBalance + totalPurchaseValueBdt - totalPaidAmountBdt - totalReturnsBdt;

  const pendingPOs = purchaseOrders.filter(
    (po) => po.status === 'DRAFT' || po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED'
  );

  const pendingPayments = payments.filter((p) => p.paymentStatus === 'PENDING');
  const pendingPaymentsAmountBdt = pendingPayments.reduce(
    (acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0),
    0
  );

  // Products received count (accepted units)
  const productsReceivedCount = receivings.reduce(
    (acc, r) => acc + (Math.round(Number(r.acceptedQuantity)) || 0),
    0
  );

  // Monthly purchase expenses breakdown (last 6 months)
  const monthlyMap = new Map<string, number>();
  for (const po of validPOs) {
    const d = new Date(po.orderDate || po.createdAt);
    if (!isNaN(d.getTime())) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + (Number(po.grandTotalBdt) || 0));
    }
  }

  const monthlyExpenses = Array.from(monthlyMap.entries())
    .map(([month, amountBdt]) => ({ month, amountBdt }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // Dealer-wise purchase comparison
  const comparison = dealers
    .filter((d) => !d.isArchived)
    .map((d) => {
      const dPOs = validPOs.filter((po) => po.dealerId === d.id);
      const dPayments = completedPayments.filter((p) => p.dealerId === d.id);
      const dReturns = approvedReturns.filter((r) => r.dealerId === d.id);

      const dPurchased = dPOs.reduce((sum, po) => sum + (Number(po.grandTotalBdt) || 0), 0);
      const dPaid = dPayments.reduce((sum, p) => sum + (Number(p.paymentAmountBdt) || 0), 0);
      const dReturned = dReturns.reduce((sum, r) => sum + (Number(r.approvedAdjustmentBdt) || 0), 0);
      const dDue = (Number(d.openingBalanceBdt) || 0) + dPurchased - dPaid - dReturned;

      return {
        dealerId: d.id,
        dealerName: d.name,
        totalPurchasedBdt: dPurchased,
        totalPaidBdt: dPaid,
        dueBdt: dDue,
      };
    });

  const topDealers = [...comparison]
    .sort((a, b) => b.totalPurchasedBdt - a.totalPurchasedBdt)
    .slice(0, 5)
    .map((c) => ({
      dealerId: c.dealerId,
      dealerName: c.dealerName,
      totalPurchasedBdt: c.totalPurchasedBdt,
    }));

  return {
    totalDealers,
    activeDealers,
    totalPurchaseValueBdt,
    totalPaidAmountBdt,
    totalOutstandingDueBdt,
    pendingPurchaseOrdersCount: pendingPOs.length,
    productsReceivedCount,
    pendingPaymentsCount: pendingPayments.length,
    pendingPaymentsAmountBdt,
    monthlyExpenses,
    dealerComparison: comparison,
    topDealers,
  };
}

export function validateDealerCreationInput(data: any): {
  isValid: boolean;
  errors: Record<string, string>;
  sanitized: {
    dealerCode: string;
    name: string;
    contactPerson: string;
    phone: string;
    altPhone: string;
    whatsapp: string;
    email: string;
    businessAddress: string;
    areaCity: string;
    territory: string;
    businessType: string;
    category: string;
    tier: string;
    commissionRatePercent: number;
    paymentTerms: string;
    defaultDueDays: number;
    openingBalanceBdt: number;
    status: string;
    notes: string;
  };
} {
  const errors: Record<string, string> = {};

  const name = String(data?.name || '').trim();
  if (!name || name.length < 2) {
    errors.name = 'Dealer/Business name must be at least 2 characters.';
  }

  const phone = String(data?.phone || '').trim();
  const cleanPhone = phone.replace(/\D/g, '');
  if (!cleanPhone || cleanPhone.length < 10) {
    errors.phone = 'Valid 11-digit mobile number is required.';
  }

  const code = String(data?.dealerCode || '').trim() || `DLR-${Date.now().toString().slice(-6)}`;
  const contactPerson = String(data?.contactPerson || '').trim();
  const altPhone = String(data?.altPhone || '').trim();
  const whatsapp = String(data?.whatsapp || '').trim() || phone;
  const email = String(data?.email || '').trim().toLowerCase();
  const businessAddress = String(data?.businessAddress || '').trim();
  const areaCity = String(data?.areaCity || 'Dhaka').trim();
  const territory = String(data?.territory || areaCity).trim();
  const businessType = String(data?.businessType || 'WHOLESALER').trim();
  const category = String(data?.category || 'GENERAL').trim();
  const tier = String(data?.tier || 'BRONZE').trim();
  const commissionRatePercent = Math.max(0, Math.min(100, Math.round(Number(data?.commissionRatePercent) || 10)));
  const paymentTerms = String(data?.paymentTerms || 'NET_30').trim();
  const defaultDueDays = Math.max(1, Math.round(Number(data?.defaultDueDays) || 30));
  const openingBalanceBdt = Math.round(Number(data?.openingBalanceBdt) || 0);
  const status = data?.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const notes = String(data?.notes || '').trim();

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      dealerCode: code,
      name,
      contactPerson,
      phone,
      altPhone,
      whatsapp,
      email,
      businessAddress,
      areaCity,
      territory,
      businessType,
      category,
      tier,
      commissionRatePercent,
      paymentTerms,
      defaultDueDays,
      openingBalanceBdt,
      status,
      notes,
    },
  };
}

// ============================================================================
// SUPPLIER MANAGEMENT MODULE (SOURCING & PLATFORM PAYABLES)
// ============================================================================

export function calculateSupplierOrderTotals(
  items: Array<{ quantity?: number; orderedQuantity?: number; unitCost?: number; unitPurchaseCostBdt?: number }>,
  discountBdt = 0,
  additionalChargesBdt = 0,
  taxBdt = 0
) {
  const processedItems = items.map((item) => {
    const qty = Math.max(0, Math.round(Number(item.quantity ?? item.orderedQuantity) || 0));
    const cost = Math.max(0, Math.round(Number(item.unitCost ?? item.unitPurchaseCostBdt) || 0));
    const subtotalBdt = qty * cost;
    return { ...item, quantity: qty, unitCost: cost, subtotalBdt };
  });

  const subtotalBdt = processedItems.reduce((sum, item) => sum + item.subtotalBdt, 0);

  const safeDiscount = Math.max(0, Math.round(Number(discountBdt) || 0));
  const safeCharges = Math.max(0, Math.round(Number(additionalChargesBdt) || 0));
  const safeTax = Math.max(0, Math.round(Number(taxBdt) || 0));

  const grandTotalBdt = Math.max(0, subtotalBdt - safeDiscount + safeCharges + safeTax);

  return {
    subtotalBdt,
    discountBdt: safeDiscount,
    shippingChargesBdt: safeCharges,
    additionalChargesBdt: safeCharges,
    taxBdt: safeTax,
    grandTotalBdt,
    items: processedItems,
  };
}

export function computeSupplierOverviewStatistics(params: {
  suppliers?: any[];
  purchaseOrders?: any[];
  receivings?: any[];
  payments?: any[];
  returns?: any[];
}) {
  const suppliersList = params.suppliers || [];
  const purchaseOrders = params.purchaseOrders || [];
  const receivings = params.receivings || [];
  const payments = params.payments || [];
  const returns = params.returns || [];

  const totalSuppliers = suppliersList.length;
  const activeSuppliersCount = suppliersList.filter((s) => !s.isArchived && s.status !== 'INACTIVE').length;

  const validPOs = purchaseOrders.filter(
    (po) => po.status === 'ISSUED' || po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED' || po.status === 'RECEIVED'
  );
  const totalPurchaseValueBdt = validPOs.reduce(
    (acc, po) => acc + (Math.round(Number(po.grandTotalBdt)) || 0),
    0
  );

  const completedPayments = payments.filter((p) => p.paymentStatus === 'COMPLETED');
  const totalPaidBdt = completedPayments.reduce(
    (acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0),
    0
  );

  const approvedReturns = returns.filter(
    (r) => r.returnStatus === 'APPROVED' || r.returnStatus === 'RESOLVED'
  );
  const totalApprovedReturnsBdt = approvedReturns.reduce(
    (acc, r) => acc + (Math.round(Number(r.approvedAdjustmentBdt)) || 0),
    0
  );

  const totalOpeningBalance = suppliersList
    .filter((s) => !s.isArchived)
    .reduce((acc, s) => acc + (Math.round(Number(s.openingBalanceBdt)) || 0), 0);

  const totalOutstandingPayableBdt =
    totalOpeningBalance + totalPurchaseValueBdt - totalPaidBdt - totalApprovedReturnsBdt;

  const pendingPOs = purchaseOrders.filter(
    (po) => po.status === 'DRAFT' || po.status === 'ISSUED' || po.status === 'ORDERED' || po.status === 'PARTIALLY_RECEIVED'
  );

  const pendingPayments = payments.filter((p) => p.paymentStatus === 'PENDING');
  const pendingPaymentsBdt = pendingPayments.reduce((acc, p) => acc + (Math.round(Number(p.paymentAmountBdt)) || 0), 0);

  const productsReceivedCount = receivings.reduce(
    (acc, r) => acc + (Math.round(Number(r.acceptedQuantity)) || 0),
    0
  );

  const monthlyMap = new Map<string, number>();
  for (const po of validPOs) {
    const d = new Date(po.orderDate || po.createdAt);
    if (!isNaN(d.getTime())) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + (Number(po.grandTotalBdt) || 0));
    }
  }

  const monthlyExpenses = Array.from(monthlyMap.entries())
    .map(([month, amountBdt]) => ({ month, amountBdt }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const comparison = suppliersList
    .filter((s) => !s.isArchived)
    .map((s) => {
      const sPOs = validPOs.filter((po) => po.supplierId === s.id);
      const sPayments = completedPayments.filter((p) => p.supplierId === s.id);
      const sReturns = approvedReturns.filter((r) => r.supplierId === s.id);

      const sPurchased = sPOs.reduce((sum, po) => sum + (Number(po.grandTotalBdt) || 0), 0);
      const sPaid = sPayments.reduce((sum, p) => sum + (Number(p.paymentAmountBdt) || 0), 0);
      const sReturned = sReturns.reduce((sum, r) => sum + (Number(r.approvedAdjustmentBdt) || 0), 0);
      const sPayable = (Number(s.openingBalanceBdt) || 0) + sPurchased - sPaid - sReturned;

      return {
        supplierId: s.id,
        supplierName: s.name || s.companyName,
        totalPurchasedBdt: sPurchased,
        totalPaidBdt: sPaid,
        payableBdt: sPayable,
      };
    });

  const topSuppliers = [...comparison]
    .sort((a, b) => b.totalPurchasedBdt - a.totalPurchasedBdt)
    .slice(0, 5)
    .map((c) => ({
      supplierId: c.supplierId,
      supplierName: c.supplierName,
      totalPurchasedBdt: c.totalPurchasedBdt,
    }));

  return {
    totalSuppliers,
    activeSuppliersCount,
    totalPurchaseValueBdt,
    totalPaidBdt,
    pendingPaymentsBdt,
    totalOutstandingPayableBdt,
    pendingPurchaseOrdersCount: pendingPOs.length,
    productsReceivedCount,
    pendingPaymentsCount: pendingPayments.length,
    monthlyExpenses,
    supplierComparison: comparison,
    topSuppliers,
  };
}

export function validateSupplierCreationInput(data: any): {
  isValid: boolean;
  errors: Record<string, string>;
  sanitized: {
    supplierCode: string;
    companyName: string;
    name: string;
    contactPerson: string;
    phone: string;
    altPhone: string;
    whatsapp: string;
    email: string;
    address: string;
    cityHub: string;
    supplierType: string;
    category: string;
    paymentTerms: string;
    minOrderQuantity: number;
    expectedDeliveryDays: number;
    openingBalanceBdt: number;
    status: string;
    notes: string;
  };
} {
  const errors: Record<string, string> = {};

  const name = String(data?.companyName || data?.name || '').trim();
  if (!name || name.length < 2) {
    errors.companyName = 'Supplier/Company name must be at least 2 characters.';
    errors.name = 'Supplier/Company name must be at least 2 characters.';
  }

  const phone = String(data?.phone || '').trim();
  const cleanPhone = phone.replace(/\D/g, '');
  if (!cleanPhone || cleanPhone.length < 10) {
    errors.phone = 'Valid 11-digit mobile number is required.';
  }

  const code = String(data?.supplierCode || '').trim() || `SUP-${Date.now().toString().slice(-6)}`;
  const contactPerson = String(data?.contactPerson || '').trim();
  const altPhone = String(data?.altPhone || '').trim();
  const whatsapp = String(data?.whatsapp || '').trim() || phone;
  const email = String(data?.email || '').trim().toLowerCase();
  const address = String(data?.address || '').trim();
  const cityHub = String(data?.cityHub || 'Dhaka').trim();
  const supplierType = String(data?.supplierType || 'MANUFACTURER').trim();
  const category = String(data?.category || 'GENERAL').trim();
  const paymentTerms = String(data?.paymentTerms || 'NET_30').trim();
  const minOrderQuantity = Math.max(1, Math.round(Number(data?.minOrderQuantity) || 1));
  const expectedDeliveryDays = Math.max(1, Math.round(Number(data?.expectedDeliveryDays) || 7));
  const openingBalanceBdt = Math.round(Number(data?.openingBalanceBdt) || 0);
  const status = data?.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const notes = String(data?.notes || '').trim();

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      supplierCode: code,
      companyName: name,
      name,
      contactPerson,
      phone,
      altPhone,
      whatsapp,
      email,
      address,
      cityHub,
      supplierType,
      category,
      paymentTerms,
      minOrderQuantity,
      expectedDeliveryDays,
      openingBalanceBdt,
      status,
      notes,
    },
  };
}

// ============================================================================
// TUTORIAL MODULE (SUPER ADMIN & RESELLER DASHBOARD TUTORIALS)
// ============================================================================

export type TutorialVideoSource = 'YOUTUBE' | 'GOOGLE_DRIVE' | 'FACEBOOK' | 'TIKTOK' | 'DIRECT' | 'NONE';
export type TutorialVisibilityTarget = 'ALL_RESELLERS' | 'SELECTED_RESELLERS';

export interface TutorialItem {
  id: string;
  title: string;
  subtitleEn?: string;
  bannerTitleBn?: string;
  bannerSubtitleEn?: string;
  footerMicroTextBn?: string;
  description: string;
  descriptionEn?: string;
  category: string;
  videoSource: TutorialVideoSource;
  videoUrl: string;
  embedUrl: string;
  visibilityTarget: TutorialVisibilityTarget;
  targetResellerIds: string[];
  durationText?: string;
  durationSeconds?: number;
  keyTakeawaysBn?: string[];
  keyTakeawaysEn?: string[];
  createdAt: string;
  updatedAt?: string;
  isPublished: boolean;
}

export function parseTutorialDurationSeconds(durationText?: string): number {
  const raw = String(durationText || '03:00').trim();
  const parts = raw.split(':').map((p) => Number(p));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(15, parts[0] * 60 + parts[1]);
  }
  return 180;
}

export const DEFAULT_DEMO_TUTORIALS: TutorialItem[] = [
  {
    id: 'lesson_1',
    title: 'সিরিজ পরিচিতি',
    subtitleEn: 'Series overview',
    bannerTitleBn: 'Zavora Express শেখার সিরিজ: পরিচিতি',
    bannerSubtitleEn: 'Series overview',
    footerMicroTextBn: 'সহজে অনলাইন শপ তৈরি ও পরিচালনার পূর্ণাঙ্গ গাইড',
    description:
      'এই শুরুর পর্বে সম্পূর্ণ ই-কমার্স ও রিসেলিং প্ল্যাটফর্মের ড্যাশবোর্ড, মূল ফিচার এবং কীভাবে ধাপে ধাপে আপনার অনলাইন শপ পরিচালনা করবেন তার সংক্ষিপ্ত পরিচিতি তুলে ধরা হয়েছে।',
    descriptionEn:
      'Get a complete overview of the dashboard, core commerce tools, and the step-by-step roadmap to launching and scaling your online shop.',
    category: 'Getting Started',
    videoSource: 'YOUTUBE',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl:
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '01:17',
    durationSeconds: 77,
    keyTakeawaysBn: [
      'ড্যাশবোর্ড ওভারভিউ ও প্রধান মেনু পরিচিতি',
      'স্টোর সেটআপের ৮টি ধাপের পূর্ণাঙ্গ রোডম্যাপ',
      'অর্ডার ও পেমেন্ট প্রসেসিংয়ের মূল ধারণা',
    ],
    keyTakeawaysEn: [
      'Dashboard navigation and core menu overview',
      'Complete 8-step store launch roadmap',
      'Fundamentals of order and payment workflows',
    ],
    createdAt: '2026-10-01T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_2',
    title: 'আপনার শপ তৈরি করুন',
    subtitleEn: 'Create your shop',
    bannerTitleBn: 'আপনার শপ খুলুন',
    bannerSubtitleEn: 'Create your shop',
    footerMicroTextBn: 'Zavora Express শেখার সিরিজের দ্বিতীয় পর্বে আপনাকে স্বাগতম',
    description:
      'মাত্র কয়েক ক্লিকে কীভাবে আপনার ব্র্যান্ডের নাম, শপের ইউআরএল স্লাগ, কন্টাক্ট নম্বর এবং প্রাথমিক শপ প্রোফাইল তৈরি করবেন তা এই পর্বে দেখানো হয়েছে।',
    descriptionEn:
      'Learn how to set your brand name, unique store URL slug, contact phone number, and essential store profile in minutes.',
    category: 'Getting Started',
    videoSource: 'YOUTUBE',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl:
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '02:45',
    durationSeconds: 165,
    keyTakeawaysBn: [
      'শপের নাম ও ইউনিক স্টোর লিংক নির্ধারণ',
      'বিজনেস ফোন নম্বর ও ঠিকানা যুক্ত করা',
      'তাৎক্ষণিক লাইভ স্টোরফ্রন্ট প্রিভিউ যাচাই',
    ],
    keyTakeawaysEn: [
      'Choosing your store name and unique URL slug',
      'Setting business phone number and address',
      'Instant live storefront preview verification',
    ],
    createdAt: '2026-10-02T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_3',
    title: 'ওয়েবসাইট ডিজাইন',
    subtitleEn: 'Design your website',
    bannerTitleBn: 'ওয়েবসাইট ডিজাইন',
    bannerSubtitleEn: 'Design your website',
    footerMicroTextBn: 'Zavora Express শেখার সিরিজের তৃতীয় পর্বে আপনাকে স্বাগতম',
    description:
      'আপনার অনলাইন শপকে প্রফেশনাল ও আকর্ষণীয় করতে লোগো, হিরো ব্যানার, ব্র্যান্ড কালার এবং থিম কাস্টমাইজেশন করার সম্পূর্ণ গাইড।',
    descriptionEn:
      'Customize your store logo, hero banners, brand color palette, and layout theme for a clean, high-converting storefront.',
    category: 'Landing Page',
    videoSource: 'GOOGLE_DRIVE',
    videoUrl: 'https://drive.google.com/file/d/1v8pQ3_demo_drive_file/view',
    embedUrl: 'https://drive.google.com/file/d/1v8pQ3_demo_drive_file/preview',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '03:30',
    durationSeconds: 210,
    keyTakeawaysBn: [
      'ব্র্যান্ড লোগো ও হিরো স্লাইডার ব্যানার সেটআপ',
      'প্রাইমারি থিম কালার ও লেআউট নির্বাচন',
      'মোবাইল ও ডেস্কটপ রেসপনসিভ প্রিভিউ',
    ],
    keyTakeawaysEn: [
      'Uploading brand logo and hero banner sliders',
      'Selecting primary theme colors and typography',
      'Previewing mobile and desktop responsiveness',
    ],
    createdAt: '2026-10-03T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_4',
    title: 'প্রোডাক্ট যোগ করুন',
    subtitleEn: 'Add your products',
    bannerTitleBn: 'প্রোডাক্ট যোগ করুন',
    bannerSubtitleEn: 'Add your products',
    footerMicroTextBn: 'অল্প সময়ে আপনার শপে নতুন প্রোডাক্ট যুক্ত করুন',
    description:
      'কীভাবে নিজস্ব প্রোডাক্ট বা মার্কেটপ্লেস প্রোডাক্ট শপে যুক্ত করবেন, ছবি আপলোড করবেন, মূল্য ও ভ্যারিয়েন্ট নির্ধারণ করবেন এবং স্টক ম্যানেজ করবেন।',
    descriptionEn:
      'Add your own products or import verified catalog items, upload photos, configure variants, and manage stock inventory.',
    category: 'Supply Chain',
    videoSource: 'YOUTUBE',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl:
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '04:12',
    durationSeconds: 252,
    keyTakeawaysBn: [
      'প্রোডাক্টের নাম, ক্যাটাগরি ও বিবরণ লেখা',
      'একাধিক ছবি, সাইজ ও কালার ভ্যারিয়েন্ট যোগ করা',
      'বিক্রয়মূল্য, ডিসকাউন্ট ও স্টক ইউনিট সেটআপ',
    ],
    keyTakeawaysEn: [
      'Writing product titles, categories, and rich descriptions',
      'Adding images, size/color variants, and SKUs',
      'Setting selling price, discount, and stock units',
    ],
    createdAt: '2026-10-04T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_5',
    title: 'ডেলিভারি চার্জ ও পেমেন্ট',
    subtitleEn: 'Delivery charges and payment',
    bannerTitleBn: 'ডেলিভারি চার্জ আর পেমেন্ট',
    bannerSubtitleEn: 'Delivery charges and payment',
    footerMicroTextBn: 'সহজেই ডেলিভারি জোন ও পেমেন্ট গেটওয়ে সেটআপ করুন',
    description:
      'ঢাকার ভেতরে ও বাইরে ডেলিভারি চার্জ নির্ধারণ, ক্যাশ অন ডেলিভারি (COD) এবং বিকাশ/নগদ পেমেন্ট গেটওয়ে কনফিগার করার নিয়ম।',
    descriptionEn:
      'Configure Inside Dhaka and Outside Dhaka delivery charges, Cash on Delivery (COD), and bKash/Nagad payment options.',
    category: 'Order Management',
    videoSource: 'YOUTUBE',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl:
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '03:05',
    durationSeconds: 185,
    keyTakeawaysBn: [
      'ইনসাইড ও আউটসাইড ঢাকা ডেলিভারি চার্জ নির্ধারণ',
      'বিকাশ, নগদ ও ক্যাশ অন ডেলিভারি সেটআপ',
      'অগ্রিম ডেলিভারি চার্জ নেওয়ার নিয়মাবলী',
    ],
    keyTakeawaysEn: [
      'Inside & Outside Dhaka delivery fee rules',
      'Setting up bKash, Nagad, and Cash on Delivery',
      'Advance delivery charge collection options',
    ],
    createdAt: '2026-10-05T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_6',
    title: 'ফেক অর্ডার, SMS ও স্টাফ',
    subtitleEn: 'Fake orders, SMS and staff',
    bannerTitleBn: 'ফেক অর্ডার, এসএমএস আর স্টাফ',
    bannerSubtitleEn: 'Fake orders, SMS and staff',
    footerMicroTextBn: 'ফেক অর্ডার রোধ ও স্টাফ পারমিশন ম্যানেজমেন্ট',
    description:
      'ফেক অর্ডার প্রতিরোধে আইপি ব্লক ও কুরিয়ার ফ্রড চেক, কাস্টমারকে অটোমেটিক এসএমএস নোটিফিকেশন পাঠানো এবং স্টাফ পারমিশন ম্যানেজমেন্ট।',
    descriptionEn:
      'Prevent fake orders using IP blocking and courier fraud checks, automate customer SMS alerts, and assign staff permissions.',
    category: 'Order Management',
    videoSource: 'FACEBOOK',
    videoUrl: 'https://www.facebook.com/facebook/videos/10153231379946729/',
    embedUrl:
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Ffacebook%2Fvideos%2F10153231379946729%2F&show_text=0&width=500',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '03:50',
    durationSeconds: 230,
    keyTakeawaysBn: [
      'আইপি ব্লক ও কুরিয়ার সাকসেস রেশিও যাচাই',
      'অর্ডার কনফার্মেশন অটো এসএমএস সেটআপ',
      'স্টোর ম্যানেজার ও স্টাফ রোল পারমিশন নিয়ন্ত্রণ',
    ],
    keyTakeawaysEn: [
      'IP blocking and courier delivery success checks',
      'Automated SMS notifications for order updates',
      'Role-based access permissions for store staff',
    ],
    createdAt: '2026-10-06T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_7',
    title: 'কুরিয়ার ও অর্ডার প্রসেসিং',
    subtitleEn: 'Courier and order processing',
    bannerTitleBn: 'কুরিয়ার ও অর্ডার প্রসেসিং',
    bannerSubtitleEn: 'Courier and order processing',
    footerMicroTextBn: '১-ক্লিকে কুরিয়ার বুকিং ও মাল্টি-ফরম্যাট ইনভয়েস প্রিন্ট',
    description:
      'Steadfast, Pathao এবং RedX কুরিয়ারে ১-ক্লিকে পার্সেল বুকিং, মাল্টি-ফরম্যাট ইনভয়েস প্রিন্ট এবং অর্ডার স্ট্যাটাস ট্র্যাকিং।',
    descriptionEn:
      'Book parcels with Steadfast, Pathao, and RedX in one click, print multi-format invoices, and track live delivery status.',
    category: 'Supply Chain',
    videoSource: 'YOUTUBE',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl:
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?modestbranding=1&rel=0&iv_load_policy=3&controls=1&showinfo=0',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '04:25',
    durationSeconds: 265,
    keyTakeawaysBn: [
      '১-ক্লিকে কুরিয়ার বুকিং ও কনসাইনমেন্ট ট্র্যাকিং',
      '৫টি প্রফেশনাল ফরম্যাটে ইনভয়েস ও লেবেল প্রিন্ট',
      'ডেলিভারড ও রিটার্ন অর্ডারের হিসাব সংরক্ষণ',
    ],
    keyTakeawaysEn: [
      'One-click courier booking and consignment tracking',
      'Printing invoices across 5 professional formats',
      'Managing delivered, partial, and returned orders',
    ],
    createdAt: '2026-10-07T10:00:00.000Z',
    isPublished: true,
  },
  {
    id: 'lesson_8',
    title: 'ডোমেইন, পিক্সেল ও মার্কেটিং',
    subtitleEn: 'Domain, pixel and marketing',
    bannerTitleBn: 'ডোমেইন, পিক্সেল ও মার্কেটিং',
    bannerSubtitleEn: 'Domain, pixel and marketing',
    footerMicroTextBn: 'কাস্টম ডোমেইন, ফেসবুক পিক্সেল ও সেলস গ্রোথ টিপস',
    description:
      'কাস্টম ডোমেইন কানেক্ট করা, ফেসবুক পিক্সেল ও কনভার্সন এপিআই (CAPI) সেটআপ এবং ল্যান্ডিং পেজ দিয়ে সেলস বাড়ানোর কৌশল।',
    descriptionEn:
      'Connect your custom domain, configure Facebook Pixel and Conversion API (CAPI), and run high-ROI landing page campaigns.',
    category: 'VIP Growth',
    videoSource: 'TIKTOK',
    videoUrl: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
    embedUrl: 'https://www.tiktok.com/embed/v2/6718335390845095173',
    visibilityTarget: 'ALL_RESELLERS',
    targetResellerIds: [],
    durationText: '03:40',
    durationSeconds: 220,
    keyTakeawaysBn: [
      'নিজস্ব কাস্টম ডোমেইন ডিএনএস ও ভেরিফিকেশন',
      'Facebook Pixel ও Server-side CAPI ট্র্যাকিং',
      'হাই-কনভার্সন ল্যান্ডিং পেজ মার্কেটিং কৌশল',
    ],
    keyTakeawaysEn: [
      'Custom domain DNS setup and SSL verification',
      'Facebook Pixel and Server-side CAPI tracking',
      'High-conversion landing page marketing strategies',
    ],
    createdAt: '2026-10-08T10:00:00.000Z',
    isPublished: true,
  },
];

export const TUTORIALS_STORAGE_KEY = 'kenax_tutorials_v2';
export const LEGACY_TUTORIALS_STORAGE_KEY = 'kenax_tutorials';

export function loadSyncedTutorials(): TutorialItem[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_DEMO_TUTORIALS;
  }
  try {
    const rawV2 = window.localStorage.getItem(TUTORIALS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
    window.localStorage.setItem(TUTORIALS_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_TUTORIALS));
    window.localStorage.setItem(LEGACY_TUTORIALS_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_TUTORIALS));
  } catch {
    // ignore storage errors
  }
  return DEFAULT_DEMO_TUTORIALS;
}

export function saveSyncedTutorials(list: TutorialItem[]): TutorialItem[] {
  const safeList = Array.isArray(list) ? list : DEFAULT_DEMO_TUTORIALS;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const serialized = JSON.stringify(safeList);
      window.localStorage.setItem(TUTORIALS_STORAGE_KEY, serialized);
      window.localStorage.setItem(LEGACY_TUTORIALS_STORAGE_KEY, serialized);
      window.dispatchEvent(new CustomEvent('kenax_tutorials_updated', { detail: safeList }));
    } catch {
      // ignore storage errors
    }
  }
  return safeList;
}

export function getTutorialsForReseller(
  tutorials: TutorialItem[],
  resellerUid: string
): TutorialItem[] {
  if (!Array.isArray(tutorials)) return [];
  const uid = String(resellerUid || '').trim();
  return tutorials.filter((t) => {
    if (!t.isPublished) return false;
    if (t.visibilityTarget === 'ALL_RESELLERS') return true;
    if (t.visibilityTarget === 'SELECTED_RESELLERS' && Array.isArray(t.targetResellerIds)) {
      return t.targetResellerIds.includes(uid);
    }
    return false;
  });
}

export function validateTutorialInput(data: any): {
  isValid: boolean;
  errors: Record<string, string>;
  sanitized?: TutorialItem;
} {
  const errors: Record<string, string> = {};

  const title = String(data?.title || '').trim();
  if (!title || title.length < 3) {
    errors.title = 'টিউটোরিয়ালের শিরোনাম অন্তত ৩ অক্ষরের হতে হবে।';
  }

  const description = String(data?.description || '').trim();
  const category = String(data?.category || 'Getting Started').trim();
  const videoUrl = String(data?.videoUrl || '').trim();

  if (!videoUrl) {
    errors.videoUrl = 'ভিডিওর লিংক বা ফাইল আপলোড করা আবশ্যক।';
  }

  const videoInfo = detectAndSanitizeVideoSource(videoUrl);
  if (!videoInfo.isValid && !videoUrl.startsWith('data:video') && !videoUrl.startsWith('blob:')) {
    errors.videoUrl = 'সঠিক ইউটিউব, গুগল ড্রাইভ, টিকটক, ফেসবুক বা ডিরেক্ট ভিডিও এমপি৪ লিংক দিন।';
  }

  const visibilityTarget: TutorialVisibilityTarget =
    data?.visibilityTarget === 'SELECTED_RESELLERS' ? 'SELECTED_RESELLERS' : 'ALL_RESELLERS';

  let targetResellerIds: string[] = [];
  if (visibilityTarget === 'SELECTED_RESELLERS') {
    if (Array.isArray(data?.targetResellerIds)) {
      targetResellerIds = data.targetResellerIds.map((id: any) => String(id).trim()).filter(Boolean);
    }
    if (targetResellerIds.length === 0) {
      errors.targetResellerIds = 'নির্দিষ্ট রিসেলার সিলেক্ট করুন।';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  const subtitleEn = String(data?.subtitleEn || category || 'Video tutorial').trim();
  const durationText = String(data?.durationText || '05:00').trim() || '05:00';
  const durationSeconds =
    Number(data?.durationSeconds) > 0
      ? Number(data.durationSeconds)
      : parseTutorialDurationSeconds(durationText);

  const rawTakeawaysBn = Array.isArray(data?.keyTakeawaysBn)
    ? data.keyTakeawaysBn.map((s: any) => String(s).trim()).filter(Boolean)
    : typeof data?.keyTakeawaysText === 'string' && data.keyTakeawaysText.trim()
    ? data.keyTakeawaysText
        .split(/\r?\n|,/)
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];

  const keyTakeawaysBn =
    rawTakeawaysBn.length > 0
      ? rawTakeawaysBn.slice(0, 6)
      : [
          `${title} — ধাপে ধাপে ব্যবহারিক গাইড`,
          `${category} সেকশনের মূল সেটিংস ও কনফিগারেশন`,
          'দ্রুত অর্ডার ও স্টোর অপারেশন অপ্টিমাইজেশন',
        ];

  const keyTakeawaysEn =
    Array.isArray(data?.keyTakeawaysEn) && data.keyTakeawaysEn.length > 0
      ? data.keyTakeawaysEn
      : keyTakeawaysBn;

  const sanitized: TutorialItem = {
    id: data?.id || `tut_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title,
    subtitleEn,
    bannerTitleBn: String(data?.bannerTitleBn || title).trim(),
    bannerSubtitleEn: String(data?.bannerSubtitleEn || subtitleEn).trim(),
    footerMicroTextBn: String(
      data?.footerMicroTextBn || description.slice(0, 68) || 'সহজে অনলাইন শপ পরিচালনার পূর্ণাঙ্গ গাইড'
    ).trim(),
    description,
    descriptionEn: String(data?.descriptionEn || description).trim(),
    category,
    videoSource: (videoInfo.sourceType !== 'NONE' ? videoInfo.sourceType : 'DIRECT') as any,
    videoUrl,
    embedUrl: videoInfo.cleanEmbedUrl || videoUrl,
    visibilityTarget,
    targetResellerIds,
    durationText,
    durationSeconds,
    keyTakeawaysBn,
    keyTakeawaysEn,
    createdAt: data?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isPublished: data?.isPublished !== undefined ? Boolean(data.isPublished) : true,
  };

  return { isValid: true, errors: {}, sanitized };
}

export const PARTNER_MANAGEMENT_SUBTABS = [
  'partnersOverview',
  'partnersAll',
  'partnersAdd',
  'partnersProducts',
  'partnersOrders',
  'partnersFulfillment',
  'partnersSettlements',
  'partnersReturns',
  'partnersDocuments',
  'partnersNotes',
  'partnersReports',
] as const;

export function isPartnerManagementSubTab(tab: string): boolean {
  return (PARTNER_MANAGEMENT_SUBTABS as readonly string[]).includes(tab);
}

export type ResellerSidebarManagedSection =
  | 'b2bSourcing'
  | 'dropShipper'
  | 'users'
  | 'settings';

export function getResellerSidebarSectionItems(
  section: ResellerSidebarManagedSection,
  lang: LanguageCode
): Array<{ key: string; label: string }> {
  if (section === 'b2bSourcing') {
    return [
      {
        key: 'privateMarketplace',
        label: lang === 'bn' ? 'প্রাইভেট মার্কেটপ্লেস' : 'Private Marketplace (B2B)',
      },
      {
        key: 'importedProducts',
        label: lang === 'bn' ? 'ইমপোর্টেড প্রোডাক্ট' : 'Imported Products',
      },
      {
        key: 'myPermissions',
        label: lang === 'bn' ? 'রিসেলিং পারমিশন' : 'Reselling Permissions',
      },
    ];
  }
  if (section === 'dropShipper') {
    return [
      {
        key: 'dropSuppliers',
        label: lang === 'bn' ? 'সাপ্লায়ারস' : 'Suppliers',
      },
      {
        key: 'dropOnStock',
        label: lang === 'bn' ? 'OWN অন স্টক' : 'OWN On Stock',
      },
      {
        key: 'dropDealers',
        label: lang === 'bn' ? 'ডিলারস' : 'Dealers',
      },
      {
        key: 'partnersOverview',
        label: lang === 'bn' ? 'পার্টনার্স' : 'Partners',
      },
    ];
  }
  if (section === 'users') {
    return [
      {
        key: 'customers',
        label: lang === 'bn' ? 'কাস্টমার' : 'Customers',
      },
      {
        key: 'customerReviews',
        label: lang === 'bn' ? 'কাস্টমার রিভিউ' : 'Customer Reviews',
      },
      {
        key: 'ipAddress',
        label: lang === 'bn' ? 'আইপি অ্যাড্রেস' : 'IP Address',
      },
      {
        key: 'blockList',
        label: lang === 'bn' ? 'ব্লক লিস্ট' : 'Block List',
      },
    ];
  }
  return [
    {
      key: 'storeSettings',
      label: lang === 'bn' ? 'স্টোর সেটিংস ও বিল্ডার' : 'Store Settings & Builder',
    },
    {
      key: 'themeDesign',
      label: lang === 'bn' ? 'থিম ও ডিজাইন' : 'Theme & Design',
    },
    {
      key: 'storePolicies',
      label: lang === 'bn' ? 'স্টোর পলিসি ও গোপনীয়তা' : 'Store Policies & Privacy',
    },
    {
      key: 'subscription',
      label: lang === 'bn' ? 'সাবস্ক্রিপশন ও প্ল্যান' : 'Subscription & Plan',
    },
    {
      key: 'profileSecurity',
      label: lang === 'bn' ? 'প্রোফাইল ও সিকিউরিটি' : 'Profile & Security',
    },
  ];
}

export function isResellerSidebarSubItemActive(subKey: string, activeTab: string): boolean {
  if (subKey === 'partnersOverview') {
    return isPartnerManagementSubTab(activeTab);
  }
  if (subKey === 'storeSettings') {
    return activeTab === 'storeSettings' || activeTab === 'myStore';
  }
  return activeTab === subKey;
}

export function isResellerSidebarSectionActive(
  section: ResellerSidebarManagedSection,
  activeTab: string
): boolean {
  if (section === 'b2bSourcing') {
    return ['privateMarketplace', 'importedProducts', 'myPermissions'].includes(activeTab);
  }
  if (section === 'dropShipper') {
    return (
      ['dropSuppliers', 'dropOnStock', 'dropDealers'].includes(activeTab) ||
      isPartnerManagementSubTab(activeTab)
    );
  }
  if (section === 'users') {
    return ['customers', 'customerReviews', 'ipAddress', 'blockList'].includes(activeTab);
  }
  return [
    'storeSettings',
    'myStore',
    'themeDesign',
    'storePolicies',
    'subscription',
    'profileSecurity',
  ].includes(activeTab);
}

// ============================================================================
// 41. COURIER SUCCESS / FRAUD BREAKDOWN & MULTI-FORMAT INVOICE ENGINE
// ============================================================================

export interface CourierPerformanceItem {
  courierKey: 'steadfast' | 'pathao' | 'redx' | 'paperfly' | 'sundarban';
  nameEn: string;
  nameBn: string;
  logoText: string;
  badgeBg: string;
  badgeText: string;
  isConfigured: boolean;
  successRatePercent: number;
  cancelRatePercent: number;
  unsuccessRatePercent: number;
  returnRatePercent: number;
  totalParcels: number;
  deliveredParcels: number;
  cancelledParcels: number;
  returnedParcels: number;
}

export interface DetailedOrderCourierFraudReport {
  customerPhone: string;
  overallSuccessRate: number;
  overallCancelRate: number;
  overallUnsuccessRate: number;
  overallReturnRate: number;
  totalParcels: number;
  deliveredParcels: number;
  cancelledParcels: number;
  returnedParcels: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  couriers: CourierPerformanceItem[];
}

export function getCourierCircleArc(percent: number, radius = 12): {
  radius: number;
  circumference: number;
  strokeDasharray: string;
} {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const circumference = Number((2 * Math.PI * radius).toFixed(2));
  const arcLength = Number(((circumference * clamped) / 100).toFixed(2));
  return {
    radius,
    circumference,
    strokeDasharray: `${arcLength} ${circumference}`,
  };
}

export function generateDetailedCourierPerformanceReport(params: {
  phone?: string | null;
  fraudRiskScore?: number | null;
  liveReport?: any;
  configuredCourierCodes?: string[];
}): DetailedOrderCourierFraudReport {
  const cleanPhone = String(params.phone || '01700000000').replace(/\D/g, '');
  const seed = cleanPhone
    .split('')
    .reduce((acc, ch, idx) => acc + (ch.charCodeAt(0) - 48) * (idx + 1), 0);

  let baseSuccess = 95;
  let baseTotal = Math.max(10, 14 + (seed % 24));

  if (params.liveReport) {
    if (typeof params.liveReport.successRatePercent === 'number') {
      baseSuccess = Math.min(100, Math.max(0, Math.round(params.liveReport.successRatePercent)));
    }
    if (typeof params.liveReport.totalOrdersCount === 'number' && params.liveReport.totalOrdersCount > 0) {
      baseTotal = Math.round(params.liveReport.totalOrdersCount);
    }
  } else if (typeof params.fraudRiskScore === 'number') {
    baseSuccess = Math.min(100, Math.max(0, Math.round((1 - params.fraudRiskScore) * 100)));
  }

  const configuredCodes = Array.isArray(params.configuredCourierCodes)
    ? params.configuredCourierCodes
    : ['steadfast'];
  const configuredSet = new Set(
    configuredCodes
      .map((code) => String(code || '').toLowerCase().trim())
      .filter(Boolean)
  );

  const courierConfigs: Array<{
    key: 'steadfast' | 'pathao' | 'redx' | 'paperfly' | 'sundarban';
    nameEn: string;
    nameBn: string;
    logoText: string;
    badgeBg: string;
    badgeText: string;
    delta: number;
    sharePercent: number;
  }> = [
    {
      key: 'steadfast',
      nameEn: 'Steadfast Courier',
      nameBn: 'স্টেডফাস্ট কুরিয়ার',
      logoText: 'SF',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Configured',
      delta: 0,
      sharePercent: 0.55,
    },
    {
      key: 'pathao',
      nameEn: 'Pathao Courier',
      nameBn: 'পাঠাও কুরিয়ার',
      logoText: 'PT',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Configured',
      delta: -1,
      sharePercent: 0.25,
    },
    {
      key: 'redx',
      nameEn: 'RedX Delivery',
      nameBn: 'রেডএক্স ডেলিভারি',
      logoText: 'RX',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Configured',
      delta: -2,
      sharePercent: 0.15,
    },
    {
      key: 'paperfly',
      nameEn: 'Paperfly Delivery',
      nameBn: 'পেপারফ্লাই কুরিয়ার',
      logoText: 'PF',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Configured',
      delta: -1,
      sharePercent: 0.1,
    },
    {
      key: 'sundarban',
      nameEn: 'Sundarban Courier',
      nameBn: 'সুন্দরবন কুরিয়ার',
      logoText: 'SC',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'Configured',
      delta: 1,
      sharePercent: 0.08,
    },
  ];

  const couriers: CourierPerformanceItem[] = courierConfigs.map((cfg) => {
    const isConfigured = configuredSet.has(cfg.key);
    if (!isConfigured) {
      return {
        courierKey: cfg.key,
        nameEn: cfg.nameEn,
        nameBn: cfg.nameBn,
        logoText: cfg.logoText,
        badgeBg: 'bg-slate-100 text-slate-600 border-slate-200',
        badgeText: 'Not Configured',
        isConfigured: false,
        successRatePercent: 0,
        cancelRatePercent: 0,
        unsuccessRatePercent: 0,
        returnRatePercent: 0,
        totalParcels: 0,
        deliveredParcels: 0,
        cancelledParcels: 0,
        returnedParcels: 0,
      };
    }

    const parcels = Math.max(4, Math.round(baseTotal * cfg.sharePercent));
    const targetRate = Math.min(100, Math.max(30, baseSuccess + cfg.delta));
    const delivered = Math.min(parcels, Math.max(0, Math.round((parcels * targetRate) / 100)));
    const cancelled = Math.max(0, parcels - delivered);
    const success = parcels > 0 ? Math.round((delivered / parcels) * 100) : 0;
    const cancel = parcels > 0 ? Math.max(0, 100 - success) : 0;

    return {
      courierKey: cfg.key,
      nameEn: cfg.nameEn,
      nameBn: cfg.nameBn,
      logoText: cfg.logoText,
      badgeBg: cfg.badgeBg,
      badgeText: cfg.badgeText,
      isConfigured: true,
      successRatePercent: success,
      cancelRatePercent: cancel,
      unsuccessRatePercent: 0,
      returnRatePercent: 0,
      totalParcels: parcels,
      deliveredParcels: delivered,
      cancelledParcels: cancelled,
      returnedParcels: 0,
    };
  });

  const configuredCouriers = couriers.filter((c) => c.isConfigured);
  const overallTotal = configuredCouriers.reduce((sum, c) => sum + c.totalParcels, 0);
  const overallDelivered = configuredCouriers.reduce((sum, c) => sum + c.deliveredParcels, 0);
  const overallCancelled = Math.max(0, overallTotal - overallDelivered);
  const overallSuccess =
    overallTotal > 0 ? Math.round((overallDelivered / overallTotal) * 100) : 0;
  const overallCancel = overallTotal > 0 ? Math.max(0, 100 - overallSuccess) : 0;

  const riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' =
    overallTotal === 0
      ? 'LOW'
      : overallSuccess >= 85
      ? 'LOW'
      : overallSuccess >= 60
      ? 'MEDIUM'
      : 'HIGH';

  return {
    customerPhone: cleanPhone || '01XXXXXXXXX',
    overallSuccessRate: overallSuccess,
    overallCancelRate: overallCancel,
    overallUnsuccessRate: 0,
    overallReturnRate: 0,
    totalParcels: overallTotal,
    deliveredParcels: overallDelivered,
    cancelledParcels: overallCancelled,
    returnedParcels: 0,
    riskLevel,
    couriers,
  };
}

export type InvoiceFormatType =
  | 'STANDARD'
  | 'LEGAL'
  | 'THERMAL_POS'
  | 'SHIPPING_LABEL'
  | 'MINIMALIST';

export interface InvoiceFormatOption {
  id: InvoiceFormatType;
  labelEn: string;
  labelBn: string;
  badge: string;
  descriptionEn: string;
  descriptionBn: string;
}

export const INVOICE_FORMAT_OPTIONS: InvoiceFormatOption[] = [
  {
    id: 'STANDARD',
    labelEn: 'Standard Invoice',
    labelBn: 'স্ট্যান্ডার্ড ইনভয়েস',
    badge: 'A4 Commercial',
    descriptionEn: 'Full commercial format with seller header, itemized tax table, and payment status.',
    descriptionBn: 'সেলার বিবরণ, পূর্ণাঙ্গ আইটেম হিসাব ও ভ্যাটসহ প্রফেশনাল কমার্শিয়াল ইনভয়েস।',
  },
  {
    id: 'LEGAL',
    labelEn: 'Legal & Corporate',
    labelBn: 'লিগ্যাল ও কর্পোরেট ফরম্যাট',
    badge: 'Official / Legal',
    descriptionEn: 'Formal terms of sale, returns warranty clauses, jurisdiction & authorized stamp.',
    descriptionBn: 'আইনি বিক্রয় শর্তাবলী, ৭ দিনের রিপ্লেসমেন্ট গ্যারান্টি ও অফিসিয়াল সিল সংবলিত লিগ্যাল ফরম্যাট।',
  },
  {
    id: 'THERMAL_POS',
    labelEn: 'Thermal POS (80mm)',
    labelBn: 'থার্মাল পিওএস রিসিট (৮০মিমি)',
    badge: 'POS Thermal',
    descriptionEn: 'Compact receipt format designed for 80mm/58mm thermal printers and quick packaging.',
    descriptionBn: 'থার্মাল স্লিপ প্রিন্টারের জন্য প্রস্তুত কমপ্যাক্ট ক্যাশ মেমো ও প্যাকিং রিসিট।',
  },
  {
    id: 'SHIPPING_LABEL',
    labelEn: 'Courier Shipping Label',
    labelBn: 'কুরিয়ার প্যাকিং স্লিপ ও লেবেল',
    badge: 'Box Label',
    descriptionEn: 'Ready-to-stick box label with recipient barcode, bold COD amount, and tracking info.',
    descriptionBn: 'পার্সেল বক্সের উপরে লাগানোর জন্য বারকোড, স্পষ্ট সিওডি কালেকশন ও ট্র্যাকিং লেবেল।',
  },
  {
    id: 'MINIMALIST',
    labelEn: 'Modern Minimalist',
    labelBn: 'মডার্ন মিনিমালিস্ট',
    badge: 'Boutique',
    descriptionEn: 'Ultra-clean modern typographic layout with refined borders and minimal noise.',
    descriptionBn: 'মার্জিত টাইপোগ্রাফি ও আধুনিক বুটিক স্টাইলের মিনিমালিস্ট ইনভয়েস।',
  },
];

export function formatInvoiceReference(orderNumber: string, format: InvoiceFormatType): string {
  const base = String(orderNumber || 'ORD-0000').replace(/#/g, '');
  switch (format) {
    case 'LEGAL':
      return `LGL-INV-${base}`;
    case 'THERMAL_POS':
      return `POS-${base}`;
    case 'SHIPPING_LABEL':
      return `LBL-${base}`;
    case 'MINIMALIST':
      return `MIN-${base}`;
    case 'STANDARD':
    default:
      return `INV-${base}`;
  }
}

// ============================================================================
// MARKETPLACE CATEGORY DISPLAY STYLE (SUPER ADMIN & STORE SETTINGS)
// ============================================================================
export type CategoryDisplayStyle = 'BOX' | 'CIRCLE' | 'TEXT_ONLY' | 'ICON_ONLY';

export interface CategoryDisplayStyleOption {
  id: CategoryDisplayStyle;
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
}

export const CATEGORY_DISPLAY_STYLE_OPTIONS: CategoryDisplayStyleOption[] = [
  {
    id: 'BOX',
    labelEn: 'Box Style (Icon + Name)',
    labelBn: 'বক্স আকার (আইকন + নাম)',
    descEn: 'Clean rectangular card box with category icon and title.',
    descBn: 'চারকোনা বক্সের ভেতরে আইকন ও ক্যাটাগরির নাম।',
  },
  {
    id: 'CIRCLE',
    labelEn: 'Circle Style (Circular Badge)',
    labelBn: 'সার্কেল আকার (গোল ব্যাজ + নাম)',
    descEn: 'Circular icon badge centered above the category title.',
    descBn: 'গোল আকৃতির আইকন এবং নিচে ক্যাটাগরির নাম।',
  },
  {
    id: 'TEXT_ONLY',
    labelEn: 'Text Only (No Icon)',
    labelBn: 'শুধু টেক্সট (আইকন ছাড়া)',
    descEn: 'Minimalist typographic pill/box showing only the category name.',
    descBn: 'কোনো আইকন ছাড়া শুধুমাত্র ক্যাটাগরির নাম প্রদর্শন।',
  },
  {
    id: 'ICON_ONLY',
    labelEn: 'Icon Only (Compact Tile)',
    labelBn: 'শুধু আইকন (কমপ্যাক্ট টাইল)',
    descEn: 'Clean icon tile with hover tooltip and active highlight.',
    descBn: 'শুধুমাত্র ক্যাটাগরির আইকন বক্স (হোভারে নাম দেখাবে)।',
  },
];

export const CATEGORY_DISPLAY_STYLE_STORAGE_KEY = 'zavora_category_display_style_v1';

export function sanitizeCategoryDisplayStyle(raw: unknown): CategoryDisplayStyle {
  const val = String(raw || '').trim().toUpperCase();
  if (val === 'CIRCLE' || val === 'TEXT_ONLY' || val === 'ICON_ONLY' || val === 'BOX') {
    return val as CategoryDisplayStyle;
  }
  return 'BOX';
}

export function loadCategoryDisplayStyle(): CategoryDisplayStyle {
  if (typeof window === 'undefined') return 'BOX';
  try {
    const saved = window.localStorage.getItem(CATEGORY_DISPLAY_STYLE_STORAGE_KEY);
    return sanitizeCategoryDisplayStyle(saved);
  } catch {
    return 'BOX';
  }
}

export function saveCategoryDisplayStyle(style: CategoryDisplayStyle): CategoryDisplayStyle {
  const clean = sanitizeCategoryDisplayStyle(style);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CATEGORY_DISPLAY_STYLE_STORAGE_KEY, clean);
      window.dispatchEvent(new CustomEvent('zavora-category-style-updated', { detail: clean }));
    } catch {
      // ignore storage errors
    }
  }
  return clean;
}

// ============================================================================
// PRODUCT STOCK AVAILABILITY BADGE (HIDES NUMERIC COUNT: IN STOCK / STOCK OUT / COMING SOON)
// ============================================================================
export type ProductStockAvailabilityStatus = 'IN_STOCK' | 'OUT_OF_STOCK' | 'COMING_SOON';

export const PRODUCT_STOCK_STATUS_OVERRIDES_STORAGE_KEY = 'zavora_product_stock_status_overrides_v1';

export function loadProductStockStatusOverrides(): Record<string, ProductStockAvailabilityStatus> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PRODUCT_STOCK_STATUS_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProductStockStatusOverride(
  productKey: string | number,
  status: ProductStockAvailabilityStatus
): Record<string, ProductStockAvailabilityStatus> {
  const current = loadProductStockStatusOverrides();
  const key = String(productKey || '').trim();
  if (!key) return current;
  const next: Record<string, ProductStockAvailabilityStatus> = {
    ...current,
    [key]: status,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PRODUCT_STOCK_STATUS_OVERRIDES_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('zavora-product-stock-status-updated', { detail: next }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function resolveProductStockStatusBadge(
  product: {
    id?: number | string;
    sku?: string;
    publicCode?: string;
    inStock?: boolean;
    stockQuantity?: number;
    stockStatus?: string;
    isComingSoon?: boolean;
    comingSoon?: boolean;
  } | null | undefined,
  lang: LanguageCode = 'bn',
  overridesMap?: Record<string, ProductStockAvailabilityStatus>
): {
  status: ProductStockAvailabilityStatus;
  labelEn: string;
  labelBn: string;
  label: string;
  badgeClass: string;
  textClass: string;
  canPurchase: boolean;
} {
  const map = overridesMap ?? loadProductStockStatusOverrides();
  const idKey = product?.id != null ? String(product.id) : '';
  const skuKey = product?.sku ? String(product.sku) : '';
  const codeKey = product?.publicCode ? String(product.publicCode) : '';
  const explicitOverride =
    (idKey && map[idKey]) || (skuKey && map[skuKey]) || (codeKey && map[codeKey]) || null;

  const rawStatus = String(explicitOverride || product?.stockStatus || '').trim().toUpperCase();
  const isComingSoon =
    rawStatus === 'COMING_SOON' ||
    Boolean(product?.isComingSoon) ||
    Boolean(product?.comingSoon);

  if (isComingSoon) {
    return {
      status: 'COMING_SOON',
      labelEn: 'Coming Soon',
      labelBn: 'কামিং সুন',
      label: lang === 'bn' ? 'কামিং সুন' : 'Coming Soon',
      badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
      textClass: 'text-amber-700',
      canPurchase: false,
    };
  }

  const isInStock =
    rawStatus === 'OUT_OF_STOCK'
      ? false
      : rawStatus === 'IN_STOCK'
      ? true
      : Boolean(product?.inStock) && (product?.stockQuantity === undefined || Number(product?.stockQuantity) > 0);

  if (isInStock) {
    return {
      status: 'IN_STOCK',
      labelEn: 'In Stock',
      labelBn: 'ইন স্টক',
      label: lang === 'bn' ? 'ইন স্টক' : 'In Stock',
      badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      textClass: 'text-emerald-700',
      canPurchase: true,
    };
  }

  return {
    status: 'OUT_OF_STOCK',
    labelEn: 'Stock Out',
    labelBn: 'স্টক আউট',
    label: lang === 'bn' ? 'স্টক আউট' : 'Stock Out',
    badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200',
    textClass: 'text-rose-600',
    canPurchase: false,
  };
}

export function canDeleteCheckoutItem(totalItemsCount: number): boolean {
  return Number(totalItemsCount) > 1;
}

// ============================================================================
// RESELLER / SELLER STORE HR & STAFF RBAC (Roles, Modules & Action Checkboxes)
// ============================================================================

export type ResellerStaffRoleKey =
  | 'OWNER'
  | 'MODERATOR'
  | 'MANAGER'
  | 'ADMIN'
  | 'EMPLOYEE';

export const RESELLER_ASSIGNABLE_ROLES: ResellerStaffRoleKey[] = [
  'MODERATOR',
  'MANAGER',
  'ADMIN',
  'EMPLOYEE',
];

export interface ResellerRbacSubFeature {
  id: string;
  labelEn: string;
  labelBn: string;
  kind?: 'page' | 'action';
  legacyPerm?: string;
}

export interface ResellerRbacModule {
  id: string;
  serial: number;
  labelEn: string;
  labelBn: string;
  tabKeys: string[];
  features: ResellerRbacSubFeature[];
}

export const RESELLER_RBAC_MODULES: ResellerRbacModule[] = [
  {
    id: 'dashboard',
    serial: 1,
    labelEn: 'Dashboard',
    labelBn: 'ড্যাশবোর্ড',
    tabKeys: ['overview', 'notifications'],
    features: [
      { id: 'dashboard.access', labelEn: 'Dashboard Overview', labelBn: 'ড্যাশবোর্ড ওভারভিউ দেখা', kind: 'page' },
      { id: 'dashboard.kpis', labelEn: 'Total Orders, Sales, Items & Customers Cards', labelBn: 'টোটাল অর্ডার, সেলস, আইটেম ও কাস্টমার কার্ড', kind: 'page' },
      { id: 'dashboard.order_activity', labelEn: 'Order Activity Chart & Top Selling Products', labelBn: 'অর্ডার অ্যাক্টিভিটি চার্ট ও টপ সেলিং প্রোডাক্ট', kind: 'page' },
      { id: 'dashboard.employee_report', labelEn: 'Employee Performance Report', labelBn: 'এমপ্লয়ি পারফরম্যান্স রিপোর্ট', kind: 'page' },
      { id: 'dashboard.quick_shortcuts', labelEn: 'Action: Stock Alert, Create Order & Check Balance Buttons', labelBn: 'অ্যাকশন: স্টক অ্যালার্ট, ক্রিয়েট অর্ডার ও ব্যালেন্স বাটন', kind: 'action' },
    ],
  },
  {
    id: 'store_builder',
    serial: 2,
    labelEn: 'Store Builder',
    labelBn: 'স্টোর বিল্ডার',
    tabKeys: ['themeDesign', 'myStore'],
    features: [
      { id: 'store_builder.access', labelEn: 'Open Store Builder & Live Preview', labelBn: 'স্টোর বিল্ডার ওপেন ও লাইভ প্রিভিউ', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'store_builder.header_footer', labelEn: 'Header & Footer Builder', labelBn: 'হেডার ও ফুটার কাস্টমাইজেশন', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'store_builder.hero_theme_cards', labelEn: 'Hero Banner, Theme Colors & Product Card Style', labelBn: 'হিরো ব্যানার, থিম কালার ও প্রোডাক্ট কার্ড স্টাইল', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'store_builder.checkout_track_pages', labelEn: 'Checkout, Track Order & Thank You Pages', labelBn: 'চেকআউট, ট্র্যাক অর্ডার ও থ্যাঙ্ক ইউ পেজ', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'store_builder.action_publish_template', labelEn: 'Action: Select Readymade Template & Save/Publish Store', labelBn: 'অ্যাকশন: রেডিমেড টেম্পলেট নির্বাচন ও পাবলিশ বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
    ],
  },
  {
    id: 'custom_domain',
    serial: 3,
    labelEn: 'Custom Domain',
    labelBn: 'কাস্টম ডোমেইন',
    tabKeys: ['customDomain'],
    features: [
      { id: 'custom_domain.access', labelEn: 'View Custom Domain & DNS Records', labelBn: 'কাস্টম ডোমেইন ও DNS রেকর্ড দেখা', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'custom_domain.add', labelEn: 'Action: Add New Custom Domain Button', labelBn: 'অ্যাকশন: নতুন ডোমেইন যুক্ত করা বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
      { id: 'custom_domain.verify_ssl', labelEn: 'Action: Verify DNS & Retry SSL Button', labelBn: 'অ্যাকশন: DNS ভেরিফাই ও SSL রিট্রাই বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
      { id: 'custom_domain.primary_remove', labelEn: 'Action: Set Primary & Delete Domain Button', labelBn: 'অ্যাকশন: প্রাইমারি সেট ও ডোমেইন ডিলিট বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
    ],
  },
  {
    id: 'orders',
    serial: 4,
    labelEn: 'Orders',
    labelBn: 'অর্ডারসমূহ',
    tabKeys: [
      'orders',
      'landingPageOrders',
      'payments',
      'orderSettings',
      'incompleteOrders',
      'cartActivities',
      'wishlistActivities',
    ],
    features: [
      { id: 'orders.access', labelEn: 'All Orders', labelBn: 'সকল অর্ডার', kind: 'page', legacyPerm: 'manage_orders' },
      { id: 'orders.landing_page_orders', labelEn: 'Landing Page Orders', labelBn: 'ল্যান্ডিং পেজ অর্ডার', kind: 'page', legacyPerm: 'manage_orders' },
      { id: 'orders.payments', labelEn: 'Payment', labelBn: 'পেমেন্ট', kind: 'page', legacyPerm: 'manage_payments' },
      { id: 'orders.order_settings', labelEn: 'Order Settings', labelBn: 'অর্ডার সেটিং', kind: 'page', legacyPerm: 'manage_order_settings' },
      { id: 'orders.incomplete_orders', labelEn: 'Incomplete Orders', labelBn: 'ইনকমপ্লিট অর্ডার', kind: 'page', legacyPerm: 'manage_incomplete_orders' },
      { id: 'orders.cart_wishlist', labelEn: 'Cart & Wishlist Activities', labelBn: 'কার্ট ও উইশ লিস্ট অ্যাক্টিভিটিস', kind: 'page', legacyPerm: 'manage_incomplete_orders' },
      { id: 'orders.confirm_ship', labelEn: 'Action: Add New Order, Confirm & Courier Booking Button', labelBn: 'অ্যাকশন: নতুন অর্ডার যোগ, কনফার্ম ও কুরিয়ার বুকিং বাটন', kind: 'action', legacyPerm: 'manage_orders' },
      { id: 'orders.edit_cancel', labelEn: 'Action: Edit Order, Discount, Cancel & Delete Button', labelBn: 'অ্যাকশন: অর্ডার এডিট, ডিসকাউন্ট, ক্যানসেল ও ডিলিট বাটন', kind: 'action', legacyPerm: 'manage_orders' },
      { id: 'orders.export', labelEn: 'Action: Print Invoice & Export CSV Button', labelBn: 'অ্যাকশন: ইনভয়েস প্রিন্ট ও CSV এক্সপোর্ট বাটন', kind: 'action', legacyPerm: 'manage_orders' },
    ],
  },
  {
    id: 'products',
    serial: 5,
    labelEn: 'Product',
    labelBn: 'প্রোডাক্ট',
    tabKeys: [
      'allProducts',
      'myProducts',
      'addProduct',
      'inventory',
      'productVariants',
    ],
    features: [
      { id: 'products.access', labelEn: 'All Products', labelBn: 'সকল প্রোডাক্ট', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'products.my_products', labelEn: 'My Products', labelBn: 'মাই প্রোডাক্ট', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'products.create_edit', labelEn: 'Add Product', labelBn: 'নতুন প্রোডাক্ট যোগ', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'products.inventory', labelEn: 'Stock Management', labelBn: 'স্টক ম্যানেজমেন্ট', kind: 'page', legacyPerm: 'manage_inventory' },
      { id: 'products.variants', labelEn: 'Product Variants', labelBn: 'প্রোডাক্ট ভেরিয়েন্ট', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'products.action_edit_price', labelEn: 'Action: Edit Product, Selling Price & Stock Status Button', labelBn: 'অ্যাকশন: প্রোডাক্ট এডিট, প্রাইস ও স্টক স্ট্যাটাস বাটন', kind: 'action', legacyPerm: 'manage_products' },
      { id: 'products.action_delete', labelEn: 'Action: Delete & Unpublish Product Button', labelBn: 'অ্যাকশন: প্রোডাক্ট ডিলিট ও আনপাবলিশ বাটন', kind: 'action', legacyPerm: 'manage_products' },
    ],
  },
  {
    id: 'b2b_sourcing',
    serial: 6,
    labelEn: 'B2B Sourcing',
    labelBn: 'বিটুবি সোর্সিং',
    tabKeys: ['privateMarketplace', 'importedProducts', 'myPermissions'],
    features: [
      { id: 'b2b_sourcing.private_marketplace', labelEn: 'Private Marketplace (B2B)', labelBn: 'প্রাইভেট মার্কেটপ্লেস', kind: 'page' },
      { id: 'b2b_sourcing.imported_products', labelEn: 'Imported Products', labelBn: 'ইমপোর্টেড প্রোডাক্ট', kind: 'page' },
      { id: 'b2b_sourcing.reselling_permissions', labelEn: 'Reselling Permissions', labelBn: 'রিসেলিং পারমিশন', kind: 'page' },
      { id: 'b2b_sourcing.action_import_request', labelEn: 'Action: Import Product to Store & Request Permission Button', labelBn: 'অ্যাকশন: স্টোরে ইমপোর্ট ও পারমিশন রিকোয়েস্ট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'drop_shipper',
    serial: 7,
    labelEn: 'Drop Shipper',
    labelBn: 'ড্রপশিপার',
    tabKeys: [
      'dropOnStock',
      'partnersOverview',
      'partnersAdd',
      'partnersProducts',
      'partnersOrders',
      'partnersFulfillment',
      'partnersSettlements',
      'partnersReturns',
      'partnersDocuments',
      'partnersNotes',
      'partnersReports',
    ],
    features: [
      { id: 'drop_shipper.suppliers', labelEn: 'Suppliers (Drop Shipper)', labelBn: 'সাপ্লায়ারস', kind: 'page' },
      { id: 'drop_shipper.own_stock', labelEn: 'OWN On Stock', labelBn: 'OWN অন স্টক', kind: 'page' },
      { id: 'drop_shipper.dealers', labelEn: 'Dealers (Drop Shipper)', labelBn: 'ডিলারস', kind: 'page' },
      { id: 'drop_shipper.partners', labelEn: 'Partners', labelBn: 'পার্টনার্স', kind: 'page' },
      { id: 'drop_shipper.action_manage', labelEn: 'Action: Add Partner, Sync Products & Settlement Button', labelBn: 'অ্যাকশন: পার্টনার যোগ, প্রোডাক্ট সিঙ্ক ও সেটেলমেন্ট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'suppliers',
    serial: 8,
    labelEn: 'Suppliers',
    labelBn: 'সাপ্লায়ার্স',
    tabKeys: ['dropSuppliers'],
    features: [
      { id: 'suppliers.access', labelEn: 'View Suppliers Directory & Overview', labelBn: 'সাপ্লায়ার্স ডিরেক্টরি ও ওভারভিউ দেখা', kind: 'page' },
      { id: 'suppliers.action_add_edit', labelEn: 'Action: Add New & Edit Supplier Button', labelBn: 'অ্যাকশন: নতুন সাপ্লায়ার যোগ ও এডিট বাটন', kind: 'action' },
      { id: 'suppliers.action_purchase_order', labelEn: 'Action: Create Purchase Order & Receive Stock Button', labelBn: 'অ্যাকশন: পারচেজ অর্ডার তৈরি ও স্টক রিসিভ বাটন', kind: 'action' },
      { id: 'suppliers.action_payment_ledger', labelEn: 'Action: Record Supplier Payment & Payable Ledger Button', labelBn: 'অ্যাকশন: সাপ্লায়ার পেমেন্ট ও বকেয়া লেজার বাটন', kind: 'action' },
    ],
  },
  {
    id: 'dealers',
    serial: 9,
    labelEn: 'Dealers',
    labelBn: 'ডিলারস',
    tabKeys: ['dropDealers'],
    features: [
      { id: 'dealers.access', labelEn: 'View Dealers Directory & Overview', labelBn: 'ডিলারস ডিরেক্টরি ও ওভারভিউ দেখা', kind: 'page' },
      { id: 'dealers.action_add_edit', labelEn: 'Action: Add New & Edit Dealer Button', labelBn: 'অ্যাকশন: নতুন ডিলার যোগ ও এডিট বাটন', kind: 'action' },
      { id: 'dealers.action_orders_receive', labelEn: 'Action: Dealer Order, Receive & Damage Reject Button', labelBn: 'অ্যাকশন: ডিলার অর্ডার, রিসিভ ও ড্যামেজ রিজেক্ট বাটন', kind: 'action' },
      { id: 'dealers.action_payment_ledger', labelEn: 'Action: Record Dealer Payment & Due Ledger Button', labelBn: 'অ্যাকশন: ডিলার পেমেন্ট ও ডিউ লেজার বাটন', kind: 'action' },
    ],
  },
  {
    id: 'categories_brands',
    serial: 10,
    labelEn: 'Categories & Brands',
    labelBn: 'ক্যাটাগরিজ ও ব্র্যান্ডস',
    tabKeys: ['categoriesBrands', 'categories', 'brands'],
    features: [
      { id: 'categories_brands.categories', labelEn: 'Categories', labelBn: 'ক্যাটাগরিজ', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'categories_brands.brands', labelEn: 'Brands', labelBn: 'ব্র্যান্ডস', kind: 'page', legacyPerm: 'manage_products' },
      { id: 'categories_brands.action_create_edit', labelEn: 'Action: Add, Edit, Request & Delete Category/Brand Button', labelBn: 'অ্যাকশন: ক্যাটাগরি ও ব্র্যান্ড যোগ, এডিট ও ডিলিট বাটন', kind: 'action', legacyPerm: 'manage_products' },
    ],
  },
  {
    id: 'users',
    serial: 11,
    labelEn: 'Users',
    labelBn: 'ইউজারসমূহ',
    tabKeys: ['customers', 'customerReviews', 'ipAddress', 'blockList'],
    features: [
      { id: 'customers.view_directory', labelEn: 'Customers', labelBn: 'কাস্টমার', kind: 'page', legacyPerm: 'manage_customers' },
      { id: 'customers.moderate_reviews', labelEn: 'Customer Reviews', labelBn: 'কাস্টমার রিভিউ', kind: 'page', legacyPerm: 'moderate_reviews' },
      { id: 'customers.ip_tracking', labelEn: 'IP Address', labelBn: 'আইপি অ্যাড্রেস', kind: 'page', legacyPerm: 'manage_customers' },
      { id: 'customers.block_list', labelEn: 'Block List', labelBn: 'ব্লক লিস্ট', kind: 'page', legacyPerm: 'manage_customers' },
      { id: 'customers.action_manage', labelEn: 'Action: Edit Customer, Approve Review & Block Phone/IP Button', labelBn: 'অ্যাকশন: কাস্টমার এডিট, রিভিউ অ্যাপ্রুভ ও ব্লক বাটন', kind: 'action', legacyPerm: 'manage_customers' },
    ],
  },
  {
    id: 'hr_staff',
    serial: 12,
    labelEn: 'HR & Staff',
    labelBn: 'এইচআর ও স্টাফ',
    tabKeys: ['hrStaff', 'hrRoles'],
    features: [
      { id: 'hr.view_staff', labelEn: 'Staff & Moderators', labelBn: 'স্টাফ ও মডারেটর', kind: 'page', legacyPerm: 'manage_hr_staff' },
      { id: 'hr.view_roles', labelEn: 'Roles & Permissions', labelBn: 'রোল ও পারমিশন', kind: 'page', legacyPerm: 'manage_hr_staff' },
      { id: 'hr.manage_staff', labelEn: 'Action: Create Staff, Edit Access, Suspend & Remove Button', labelBn: 'অ্যাকশন: স্টাফ তৈরি, অ্যাক্সেস এডিট, স্থগিত ও রিমুভ বাটন', kind: 'action', legacyPerm: 'manage_hr_staff' },
      { id: 'hr.save_role_permissions', labelEn: 'Action: Modify & Save Role Permissions Button', labelBn: 'অ্যাকশন: রোল পারমিশন পরিবর্তন ও সেভ বাটন', kind: 'action', legacyPerm: 'manage_hr_staff' },
    ],
  },
  {
    id: 'reports',
    serial: 13,
    labelEn: 'Reports',
    labelBn: 'রিপোর্টস',
    tabKeys: ['profitAnalytics', 'sales', 'confirmedOrders'],
    features: [
      { id: 'reports.profit_analytics', labelEn: 'Profit & Analytics', labelBn: 'প্রফিট ও অ্যানালিটিক্স', kind: 'page' },
      { id: 'reports.sales_dashboard', labelEn: 'Sales Dashboard', labelBn: 'সেলস ড্যাশবোর্ড', kind: 'page' },
      { id: 'reports.confirmed_orders', labelEn: 'Confirmed Orders', labelBn: 'কনফার্মড অর্ডার', kind: 'page' },
      { id: 'reports.order_settings', labelEn: 'Order Settings (Reports)', labelBn: 'অর্ডার সেটিংস', kind: 'page' },
      { id: 'reports.action_export', labelEn: 'Action: Filter Date Range & Export Report Button', labelBn: 'অ্যাকশন: ডেট ফিল্টার ও রিপোর্ট এক্সপোর্ট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'courier',
    serial: 14,
    labelEn: 'Courier',
    labelBn: 'কুরিয়ার',
    tabKeys: ['courierIntegration', 'deliveryZones', 'shipmentAudit'],
    features: [
      { id: 'courier.integration', labelEn: 'Courier Integration', labelBn: 'কুরিয়ার ইন্টিগ্রেশন', kind: 'page' },
      { id: 'courier.delivery_zones', labelEn: 'Delivery Zone', labelBn: 'ডেলিভারি জোন', kind: 'page' },
      { id: 'courier.shipment_audit', labelEn: 'Shipment Audit', labelBn: 'শিপমেন্ট অডিট', kind: 'page' },
      { id: 'courier.action_save_config', labelEn: 'Action: Save Courier API Key & Edit Zone Charge Button', labelBn: 'অ্যাকশন: কুরিয়ার API সেভ ও ডেলিভারি চার্জ এডিট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'fraud_checker',
    serial: 15,
    labelEn: 'Fraud Checker',
    labelBn: 'ফ্রড চেকার',
    tabKeys: ['fraudChecker'],
    features: [
      { id: 'courier.fraud_checker', labelEn: 'Access Fraud Checker Page', labelBn: 'ফ্রড চেকার পেজ দেখা', kind: 'page' },
      { id: 'fraud_checker.action_search', labelEn: 'Action: Check Phone Number Courier Success & Fraud Rate Button', labelBn: 'অ্যাকশন: নম্বর দিয়ে কুরিয়ার সাকসেস ও ফ্রড চেক বাটন', kind: 'action' },
    ],
  },
  {
    id: 'sms_bots',
    serial: 16,
    labelEn: 'SMS',
    labelBn: 'এসএমএস ও বট',
    tabKeys: ['smsAlert', 'whatsappAutomation', 'telegramBot', 'gmailAlert', 'messages'],
    features: [
      { id: 'sms_bots.sms_alert', labelEn: 'SMS Alert & Recharge', labelBn: 'এসএমএস এলার্ট ও রিচার্জ', kind: 'page' },
      { id: 'sms_bots.whatsapp_automation', labelEn: 'WhatsApp Automation', labelBn: 'হোয়াটসঅ্যাপ অটোমেশন', kind: 'page' },
      { id: 'sms_bots.telegram_bot', labelEn: 'Telegram Bot', labelBn: 'টেলিগ্রাম বট', kind: 'page' },
      { id: 'sms_bots.gmail_alert', labelEn: 'Gmail Alert', labelBn: 'জিমেইল এলার্ট', kind: 'page' },
      { id: 'finance.messages', labelEn: 'Messages (Inbox)', labelBn: 'মেসেজসমূহ (ইনবক্স)', kind: 'page' },
      { id: 'sms_bots.action_send_configure', labelEn: 'Action: Send SMS, Recharge & Save Bot Settings Button', labelBn: 'অ্যাকশন: এসএমএস পাঠানো, রিচার্জ ও বট সেভ বাটন', kind: 'action' },
    ],
  },
  {
    id: 'accounting',
    serial: 17,
    labelEn: 'Accounting',
    labelBn: 'অ্যাকাউন্টিং',
    tabKeys: [
      'accountingOverview',
      'accountingSpends',
      'accountingIncomes',
      'accountingPartners',
      'accountingInvestments',
      'wallet',
    ],
    features: [
      { id: 'accounting.overview', labelEn: 'Overview', labelBn: 'ওভারভিউ', kind: 'page' },
      { id: 'accounting.spends', labelEn: 'Spends', labelBn: 'খরচসমূহ', kind: 'page' },
      { id: 'accounting.incomes', labelEn: 'Incomes', labelBn: 'আয়সমূহ', kind: 'page' },
      { id: 'accounting.partners', labelEn: 'Partners', labelBn: 'পার্টনারস', kind: 'page' },
      { id: 'accounting.investments', labelEn: 'Investments', labelBn: 'বিনিয়োগ', kind: 'page' },
      { id: 'finance.wallet', labelEn: 'Wallet & Withdrawals', labelBn: 'ওয়ালেট ও উইথড্রয়াল', kind: 'page' },
      { id: 'accounting.action_entries', labelEn: 'Action: Add, Edit & Delete Income/Spend Entry Button', labelBn: 'অ্যাকশন: নতুন আয়/ব্যয় যোগ, এডিট ও ডিলিট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'landing_pages',
    serial: 18,
    labelEn: 'Landing Pages',
    labelBn: 'ল্যান্ডিং পেজ',
    tabKeys: ['landingPages'],
    features: [
      { id: 'store_builder.landing_pages', labelEn: 'View Landing Pages & Live Preview', labelBn: 'ল্যান্ডিং পেজ তালিকা ও প্রিভিউ দেখা', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'landing_pages.action_create_edit', labelEn: 'Action: Create & Customize Landing Page Template Button', labelBn: 'অ্যাকশন: নতুন ল্যান্ডিং পেজ তৈরি ও কাস্টমাইজ বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
      { id: 'landing_pages.action_publish_delete', labelEn: 'Action: Publish, Copy Link & Delete Landing Page Button', labelBn: 'অ্যাকশন: ল্যান্ডিং পেজ পাবলিশ, লিংক কপি ও ডিলিট বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
    ],
  },
  {
    id: 'services_hub',
    serial: 19,
    labelEn: 'Services Hub',
    labelBn: 'সার্ভিস হাব',
    tabKeys: ['servicesHub'],
    features: [
      { id: 'services_hub.access', labelEn: 'View Services Hub Catalog', labelBn: 'সার্ভিস হাব ক্যাটালগ দেখা', kind: 'page' },
      { id: 'services_hub.action_order', labelEn: 'Action: Order Service & Submit Payment Button', labelBn: 'অ্যাকশন: সার্ভিস অর্ডার ও পেমেন্ট সাবমিট বাটন', kind: 'action' },
    ],
  },
  {
    id: 'tutorials',
    serial: 20,
    labelEn: 'Tutorials',
    labelBn: 'টিউটোরিয়াল',
    tabKeys: ['tutorials'],
    features: [
      { id: 'tutorials.access', labelEn: 'View Video Tutorials & Reseller Guides', labelBn: 'টিউটোরিয়াল ভিডিও ও গাইড দেখা', kind: 'page' },
    ],
  },
  {
    id: 'loss_damage',
    serial: 21,
    labelEn: 'Product Loss & Damage',
    labelBn: 'প্রোডাক্ট লস ও ড্যামেজ',
    tabKeys: [
      'lossDamageOverview',
      'lossDamageReports',
      'lossDamageReportLoss',
      'lossDamageReportDamage',
    ],
    features: [
      { id: 'loss_damage.overview', labelEn: 'All Products Loss & Damage', labelBn: 'অল প্রোডাক্ট লস ও ড্যামেজ', kind: 'page', legacyPerm: 'manage_inventory' },
      { id: 'loss_damage.variant_reports', labelEn: 'All Variants Report', labelBn: 'অল ভেরিয়েন্ট রিপোর্ট', kind: 'page', legacyPerm: 'manage_inventory' },
      { id: 'loss_damage.product_lost', labelEn: 'Product Lost', labelBn: 'প্রোডাক্ট লস্ট (Product Lost)', kind: 'page', legacyPerm: 'manage_inventory' },
      { id: 'loss_damage.product_damage', labelEn: 'Product Damage', labelBn: 'প্রোডাক্ট ড্যামেজ (Product Damage)', kind: 'page', legacyPerm: 'manage_inventory' },
      { id: 'loss_damage.action_submit', labelEn: 'Action: Submit New Loss or Damage Report Button', labelBn: 'অ্যাকশন: নতুন লস বা ড্যামেজ রিপোর্ট সাবমিট বাটন', kind: 'action', legacyPerm: 'manage_inventory' },
    ],
  },
  {
    id: 'settings',
    serial: 22,
    labelEn: 'Settings',
    labelBn: 'সেটিংস',
    tabKeys: ['storeSettings', 'storePolicies', 'coupons', 'subscription', 'profileSecurity'],
    features: [
      { id: 'settings.store_coupons', labelEn: 'Store Settings & Builder', labelBn: 'স্টোর সেটিংস ও বিল্ডার', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'settings.theme_design', labelEn: 'Theme & Design', labelBn: 'থিম ও ডিজাইন', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'store_builder.store_policies', labelEn: 'Store Policies & Privacy', labelBn: 'স্টোর পলিসি ও গোপনীয়তা', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'settings.coupons', labelEn: 'Discount Coupons Management', labelBn: 'ডিসকাউন্ট কুপন পরিচালনা', kind: 'page', legacyPerm: 'manage_store_settings' },
      { id: 'settings.subscription', labelEn: 'Subscription & Plan', labelBn: 'সাবস্ক্রিপশন ও প্ল্যান', kind: 'page' },
      { id: 'settings.subscription_security', labelEn: 'Profile & Security', labelBn: 'প্রোফাইল ও সিকিউরিটি', kind: 'page' },
      { id: 'settings.action_save', labelEn: 'Action: Save Store Settings, Password & Upgrade Plan Button', labelBn: 'অ্যাকশন: সেটিংস সেভ, পাসওয়ার্ড ও প্ল্যান আপগ্রেড বাটন', kind: 'action', legacyPerm: 'manage_store_settings' },
    ],
  },
];

export const ALL_RESELLER_FEATURE_IDS: string[] = RESELLER_RBAC_MODULES.flatMap((m) =>
  m.features.map((f) => f.id)
);

export function getResellerModuleSubFeatureIds(moduleId: string): string[] {
  const mod = RESELLER_RBAC_MODULES.find((m) => m.id === moduleId);
  return mod ? mod.features.map((f) => f.id) : [];
}

export function normalizeResellerStaffRoleKey(role?: string | null): ResellerStaffRoleKey {
  const up = String(role || 'MODERATOR').trim().toUpperCase();
  if (up === 'OWNER') return 'OWNER';
  if (up === 'ADMIN' || up === 'ADMINISTRATOR') return 'ADMIN';
  if (up === 'MANAGER') return 'MANAGER';
  if (up === 'EMPLOYEE') return 'EMPLOYEE';
  return 'MODERATOR';
}

export const DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS: Record<ResellerStaffRoleKey, string[]> = {
  OWNER: [...ALL_RESELLER_FEATURE_IDS],
  ADMIN: ALL_RESELLER_FEATURE_IDS.filter((id) => id !== 'settings.subscription_security'),
  MANAGER: [
    ...getResellerModuleSubFeatureIds('dashboard'),
    ...getResellerModuleSubFeatureIds('store_builder'),
    'custom_domain.access',
    ...getResellerModuleSubFeatureIds('orders'),
    ...getResellerModuleSubFeatureIds('products'),
    ...getResellerModuleSubFeatureIds('b2b_sourcing'),
    ...getResellerModuleSubFeatureIds('drop_shipper'),
    ...getResellerModuleSubFeatureIds('suppliers'),
    ...getResellerModuleSubFeatureIds('dealers'),
    ...getResellerModuleSubFeatureIds('categories_brands'),
    ...getResellerModuleSubFeatureIds('users'),
    'hr.view_staff',
    'hr.view_roles',
    ...getResellerModuleSubFeatureIds('reports'),
    ...getResellerModuleSubFeatureIds('courier'),
    ...getResellerModuleSubFeatureIds('fraud_checker'),
    ...getResellerModuleSubFeatureIds('sms_bots'),
    ...getResellerModuleSubFeatureIds('landing_pages'),
    ...getResellerModuleSubFeatureIds('services_hub'),
    ...getResellerModuleSubFeatureIds('tutorials'),
    ...getResellerModuleSubFeatureIds('loss_damage'),
  ],
  MODERATOR: [
    'dashboard.access',
    'dashboard.kpis',
    'dashboard.order_activity',
    'orders.access',
    'orders.landing_page_orders',
    'orders.incomplete_orders',
    'orders.cart_wishlist',
    'orders.confirm_ship',
    'orders.edit_cancel',
    'orders.export',
    'products.access',
    'products.my_products',
    'products.inventory',
    'products.variants',
    'categories_brands.categories',
    'categories_brands.brands',
    'customers.view_directory',
    'customers.moderate_reviews',
    'customers.ip_tracking',
    'customers.block_list',
    'customers.action_manage',
    'courier.fraud_checker',
    'fraud_checker.action_search',
    'finance.messages',
    'tutorials.access',
  ],
  EMPLOYEE: [
    'dashboard.access',
    'orders.access',
    'orders.landing_page_orders',
    'orders.incomplete_orders',
    'products.access',
    'products.my_products',
    'products.inventory',
    'customers.view_directory',
    'courier.fraud_checker',
    'fraud_checker.action_search',
    'finance.messages',
    'tutorials.access',
  ],
};

export function resolveResellerStaffFeaturePermissions(
  role: string,
  roleTemplates?: Partial<Record<ResellerStaffRoleKey, string[]>> | Record<string, string[]>,
  userFeatureList?: string[] | null
): string[] {
  const normalizedRole = normalizeResellerStaffRoleKey(role);
  if (normalizedRole === 'OWNER') {
    return [...ALL_RESELLER_FEATURE_IDS];
  }
  const validSet = new Set(ALL_RESELLER_FEATURE_IDS);
  if (Array.isArray(userFeatureList)) {
    return Array.from(new Set(userFeatureList.filter((id) => validSet.has(id))));
  }
  const configured = roleTemplates?.[normalizedRole];
  if (Array.isArray(configured)) {
    return Array.from(new Set(configured.filter((id) => validSet.has(id))));
  }
  return [...(DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS[normalizedRole] || ['dashboard.access'])];
}

export function deriveResellerLegacyPermissionsFromFeatures(featureIds: string[]): string[] {
  const perms = new Set<string>();
  const featureSet = new Set(featureIds);
  for (const mod of RESELLER_RBAC_MODULES) {
    for (const feat of mod.features) {
      if (featureSet.has(feat.id) && feat.legacyPerm) {
        perms.add(feat.legacyPerm);
      }
    }
  }
  return Array.from(perms);
}

export const RESELLER_TAB_FEATURE_MAP: Record<string, string[]> = {
  overview: ['dashboard.access'],
  notifications: ['dashboard.access'],
  themeDesign: [
    'store_builder.access',
    'store_builder.header_footer',
    'store_builder.hero_theme_cards',
    'store_builder.checkout_track_pages',
    'store_builder.action_publish_template',
    'settings.theme_design',
  ],
  myStore: [
    'store_builder.access',
    'store_builder.header_footer',
    'store_builder.hero_theme_cards',
    'store_builder.checkout_track_pages',
    'settings.store_coupons',
  ],
  storePolicies: ['store_builder.store_policies'],
  landingPages: [
    'store_builder.landing_pages',
    'landing_pages.action_create_edit',
    'landing_pages.action_publish_delete',
  ],
  customDomain: [
    'custom_domain.access',
    'custom_domain.add',
    'custom_domain.verify_ssl',
    'custom_domain.primary_remove',
  ],
  orders: ['orders.access'],
  landingPageOrders: ['orders.landing_page_orders'],
  confirmedOrders: ['orders.access', 'reports.confirmed_orders'],
  payments: ['orders.payments'],
  orderSettings: ['orders.order_settings', 'reports.order_settings'],
  incompleteOrders: ['orders.incomplete_orders'],
  cartActivities: ['orders.cart_wishlist'],
  wishlistActivities: ['orders.cart_wishlist'],
  allProducts: ['products.access'],
  myProducts: ['products.my_products', 'products.access'],
  addProduct: ['products.create_edit'],
  inventory: ['products.inventory'],
  productVariants: ['products.variants'],
  categoriesBrands: ['categories_brands.categories', 'categories_brands.brands', 'categories_brands.action_create_edit'],
  categories: ['categories_brands.categories', 'categories_brands.action_create_edit'],
  brands: ['categories_brands.brands', 'categories_brands.action_create_edit'],
  lossDamageOverview: ['loss_damage.overview', 'loss_damage.variant_reports', 'loss_damage.product_lost', 'loss_damage.product_damage'],
  lossDamageReports: ['loss_damage.variant_reports', 'loss_damage.overview'],
  lossDamageReportLoss: ['loss_damage.product_lost', 'loss_damage.overview'],
  lossDamageReportDamage: ['loss_damage.product_damage', 'loss_damage.overview'],
  privateMarketplace: ['b2b_sourcing.private_marketplace'],
  importedProducts: ['b2b_sourcing.imported_products', 'b2b_sourcing.private_marketplace'],
  myPermissions: ['b2b_sourcing.reselling_permissions'],
  dropSuppliers: ['suppliers.access', 'drop_shipper.suppliers'],
  dropOnStock: ['drop_shipper.own_stock'],
  dropDealers: ['dealers.access', 'drop_shipper.dealers'],
  partnersOverview: ['drop_shipper.partners'],
  partnersAdd: ['drop_shipper.partners', 'drop_shipper.action_manage'],
  partnersProducts: ['drop_shipper.partners'],
  partnersOrders: ['drop_shipper.partners'],
  partnersFulfillment: ['drop_shipper.partners'],
  partnersSettlements: ['drop_shipper.partners'],
  partnersReturns: ['drop_shipper.partners'],
  partnersDocuments: ['drop_shipper.partners'],
  partnersNotes: ['drop_shipper.partners'],
  partnersReports: ['drop_shipper.partners'],
  customers: ['customers.view_directory'],
  customerReviews: ['customers.moderate_reviews'],
  ipAddress: ['customers.ip_tracking'],
  blockList: ['customers.block_list'],
  courierIntegration: ['courier.integration'],
  deliveryZones: ['courier.delivery_zones'],
  shipmentAudit: ['courier.shipment_audit'],
  fraudChecker: ['courier.fraud_checker', 'fraud_checker.action_search'],
  profitAnalytics: ['reports.profit_analytics'],
  sales: ['reports.sales_dashboard'],
  wallet: ['finance.wallet'],
  accountingOverview: ['accounting.overview'],
  accountingSpends: ['accounting.spends'],
  accountingIncomes: ['accounting.incomes'],
  accountingPartners: ['accounting.partners'],
  accountingInvestments: ['accounting.investments'],
  smsAlert: ['sms_bots.sms_alert'],
  whatsappAutomation: ['sms_bots.whatsapp_automation'],
  telegramBot: ['sms_bots.telegram_bot'],
  gmailAlert: ['sms_bots.gmail_alert'],
  messages: ['finance.messages'],
  hrStaff: ['hr.view_staff', 'hr.manage_staff'],
  hrRoles: ['hr.view_roles', 'hr.view_staff', 'hr.manage_staff', 'hr.save_role_permissions'],
  storeSettings: ['settings.store_coupons'],
  coupons: ['settings.coupons', 'settings.store_coupons'],
  servicesHub: ['services_hub.access', 'services_hub.action_order'],
  tutorials: ['tutorials.access'],
  subscription: ['settings.subscription', 'settings.subscription_security'],
  profileSecurity: ['settings.subscription_security'],
};

export function hasResellerTabAccess(
  role: string,
  tabKey: string,
  featureIds: string[]
): boolean {
  if (normalizeResellerStaffRoleKey(role) === 'OWNER') return true;
  const required = RESELLER_TAB_FEATURE_MAP[tabKey];
  if (!required || required.length === 0) return true;
  const featureSet = new Set(featureIds);
  return required.some((reqId) => featureSet.has(reqId));
}

export type OrderSourceKey =
  | 'WHATSAPP'
  | 'MESSENGER'
  | 'FACEBOOK'
  | 'TIKTOK'
  | 'PHONE_CALL'
  | 'INSTAGRAM'
  | 'STOREFRONT'
  | 'LANDING_PAGE';

export interface OrderSourceDefinition {
  id: OrderSourceKey;
  labelBn: string;
  labelEn: string;
  shortLabelBn: string;
  shortLabelEn: string;
  badgeBgClass: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  activeCardClass: string;
  iconBgClass: string;
  iconTextClass: string;
}

export const RESELLER_ORDER_SOURCES: OrderSourceDefinition[] = [
  {
    id: 'WHATSAPP',
    labelBn: 'হোয়াটসঅ্যাপ (WhatsApp)',
    labelEn: 'WhatsApp',
    shortLabelBn: 'হোয়াটসঅ্যাপ',
    shortLabelEn: 'WhatsApp',
    badgeBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-800',
    badgeBorderClass: 'border-emerald-200',
    activeCardClass: 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20',
    iconBgClass: 'bg-emerald-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'MESSENGER',
    labelBn: 'মেসেঞ্জার (Messenger)',
    labelEn: 'Messenger',
    shortLabelBn: 'মেসেঞ্জার',
    shortLabelEn: 'Messenger',
    badgeBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-800',
    badgeBorderClass: 'border-sky-200',
    activeCardClass: 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/20',
    iconBgClass: 'bg-sky-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'FACEBOOK',
    labelBn: 'ফেসবুক (Facebook)',
    labelEn: 'Facebook',
    shortLabelBn: 'ফেসবুক',
    shortLabelEn: 'Facebook',
    badgeBgClass: 'bg-blue-50',
    badgeTextClass: 'text-blue-800',
    badgeBorderClass: 'border-blue-200',
    activeCardClass: 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20',
    iconBgClass: 'bg-blue-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'TIKTOK',
    labelBn: 'টিকটক (TikTok)',
    labelEn: 'TikTok',
    shortLabelBn: 'টিকটক',
    shortLabelEn: 'TikTok',
    badgeBgClass: 'bg-slate-900',
    badgeTextClass: 'text-white',
    badgeBorderClass: 'border-slate-800',
    activeCardClass: 'border-slate-900 bg-slate-900/5 ring-2 ring-slate-900/15',
    iconBgClass: 'bg-slate-900',
    iconTextClass: 'text-white',
  },
  {
    id: 'PHONE_CALL',
    labelBn: 'ফোন কল (Phone Call)',
    labelEn: 'Phone Call',
    shortLabelBn: 'ফোন কল',
    shortLabelEn: 'Phone Call',
    badgeBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-800',
    badgeBorderClass: 'border-amber-200',
    activeCardClass: 'border-amber-600 bg-amber-50/70 ring-2 ring-amber-500/20',
    iconBgClass: 'bg-amber-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'INSTAGRAM',
    labelBn: 'ইনস্টাগ্রাম (Instagram)',
    labelEn: 'Instagram',
    shortLabelBn: 'ইনস্টাগ্রাম',
    shortLabelEn: 'Instagram',
    badgeBgClass: 'bg-pink-50',
    badgeTextClass: 'text-pink-800',
    badgeBorderClass: 'border-pink-200',
    activeCardClass: 'border-pink-600 bg-pink-50/70 ring-2 ring-pink-500/20',
    iconBgClass: 'bg-pink-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'STOREFRONT',
    labelBn: 'ওয়েবসাইট / স্টোরফ্রন্ট',
    labelEn: 'Website / Storefront',
    shortLabelBn: 'স্টোরফ্রন্ট',
    shortLabelEn: 'Storefront',
    badgeBgClass: 'bg-indigo-50',
    badgeTextClass: 'text-indigo-700',
    badgeBorderClass: 'border-indigo-200',
    activeCardClass: 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20',
    iconBgClass: 'bg-indigo-600',
    iconTextClass: 'text-white',
  },
  {
    id: 'LANDING_PAGE',
    labelBn: 'ল্যান্ডিং পেজ',
    labelEn: 'Landing Page',
    shortLabelBn: 'ল্যান্ডিং পেজ',
    shortLabelEn: 'Landing Page',
    badgeBgClass: 'bg-rose-50',
    badgeTextClass: 'text-rose-700',
    badgeBorderClass: 'border-rose-200',
    activeCardClass: 'border-rose-600 bg-rose-50/70 ring-2 ring-rose-500/20',
    iconBgClass: 'bg-rose-600',
    iconTextClass: 'text-white',
  },
];

export function normalizeOrderSourceKey(
  rawSource?: string | null,
  isLandingPageOrder?: boolean
): OrderSourceKey {
  const cleaned = String(rawSource || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (cleaned === 'WHATSAPP' || cleaned === 'WA') return 'WHATSAPP';
  if (cleaned === 'MESSENGER' || cleaned === 'FB_MESSENGER') return 'MESSENGER';
  if (cleaned === 'FACEBOOK' || cleaned === 'FB' || cleaned === 'FACEBOOK_PAGE') return 'FACEBOOK';
  if (cleaned === 'TIKTOK' || cleaned === 'TT') return 'TIKTOK';
  if (
    cleaned === 'PHONE_CALL' ||
    cleaned === 'CALL' ||
    cleaned === 'PHONE' ||
    cleaned === 'DIRECT_CALL'
  ) {
    return 'PHONE_CALL';
  }
  if (cleaned === 'INSTAGRAM' || cleaned === 'IG') return 'INSTAGRAM';
  if (cleaned === 'LANDING_PAGE' || cleaned === 'LP') return 'LANDING_PAGE';
  if (cleaned === 'STOREFRONT' || cleaned === 'WEBSITE' || cleaned === 'WEB') return 'STOREFRONT';

  if (isLandingPageOrder) return 'LANDING_PAGE';
  return 'STOREFRONT';
}

export function resolveOrderSourceMeta(
  ord: any,
  lang: LanguageCode = 'bn',
  isLandingPageFallback?: boolean,
  landingPageTitle?: string | null
): {
  sourceKey: OrderSourceKey;
  definition: OrderSourceDefinition;
  displayLabel: string;
  orderSourceNote: string;
} {
  let cr: any = {};
  try {
    cr =
      typeof ord?.customerRequestJson === 'string'
        ? JSON.parse(ord.customerRequestJson || '{}')
        : ord?.customerRequestJson || {};
  } catch {}
  let fl: any[] = [];
  try {
    fl =
      typeof ord?.fulfillmentRecordsJson === 'string'
        ? JSON.parse(ord.fulfillmentRecordsJson || '[]')
        : ord?.fulfillmentRecordsJson || [];
  } catch {}
  let itemsSnap: any[] = [];
  try {
    itemsSnap =
      typeof ord?.itemsSnapshotJson === 'string'
        ? JSON.parse(ord.itemsSnapshotJson || '[]')
        : ord?.itemsSnapshotJson || [];
  } catch {}

  const firstFl = Array.isArray(fl) && fl.length > 0 ? fl[0] : {};
  const firstItem = Array.isArray(itemsSnap) && itemsSnap.length > 0 ? itemsSnap[0] : {};

  const rawExplicitSource =
    ord?.orderSource ||
    firstFl?.orderSource ||
    cr?.orderSource ||
    firstItem?.orderSource ||
    (ord?.sourceChannel && ord.sourceChannel !== 'STOREFRONT' ? ord.sourceChannel : '') ||
    (firstFl?.sourceChannel && firstFl.sourceChannel !== 'STOREFRONT' ? firstFl.sourceChannel : '') ||
    (cr?.sourceChannel && cr.sourceChannel !== 'STOREFRONT' ? cr.sourceChannel : '');

  const sourceKey = normalizeOrderSourceKey(rawExplicitSource, isLandingPageFallback);
  const definition =
    RESELLER_ORDER_SOURCES.find((s) => s.id === sourceKey) || RESELLER_ORDER_SOURCES[6];

  const orderSourceNote = String(
    ord?.orderSourceNote ||
      firstFl?.orderSourceNote ||
      cr?.orderSourceNote ||
      firstItem?.orderSourceNote ||
      ''
  ).trim();

  let displayLabel = lang === 'bn' ? definition.shortLabelBn : definition.shortLabelEn;
  if (sourceKey === 'LANDING_PAGE' && landingPageTitle) {
    displayLabel =
      lang === 'bn'
        ? `ল্যান্ডিং পেজ: ${landingPageTitle}`
        : `Landing Page: ${landingPageTitle}`;
  } else if (orderSourceNote) {
    displayLabel = `${displayLabel} • ${orderSourceNote}`;
  }

  return {
    sourceKey,
    definition,
    displayLabel,
    orderSourceNote,
  };
}

/**
 * ============================================================================
 * 20. CUSTOMER MARKETPLACE FILTERING, CATEGORY ALIASES & RESET ENGINE
 * ============================================================================
 */

export type MarketplacePriceBracket = 'ALL' | 'UNDER_2000' | '2000_3500' | 'OVER_3500';
export type MarketplaceSortOption = 'popular' | 'newest' | 'price_asc' | 'price_desc';

export interface MarketplacePriceBounds {
  minLimit: number;
  maxLimit: number;
}

export interface MarketplaceFilterState {
  searchQuery: string;
  selectedCategory: string;
  selectedSubCategory: string;
  selectedChildCategory: string;
  priceFilter: MarketplacePriceBracket;
  minPrice: number;
  maxPrice: number;
  minDiscount: number;
  inStockOnly: boolean;
  minRating: number;
  sortBy: MarketplaceSortOption;
}

export interface MarketplaceCategoryTreeNode {
  id: string;
  subCategories: {
    id: string;
    keywords: string[];
    childCategories: {
      id: string;
      keyword: string;
    }[];
  }[];
}

export const MARKETPLACE_CATEGORY_ALIASES: Record<string, string[]> = {
  Apparel: ['Apparel', 'Saree & Ethnic', 'Fashion', 'Clothing', 'Ethnic Wear', 'Panjabi'],
  Accessories: ['Accessories', 'Leather Goods', 'Watches', 'Bags', 'Watch'],
  Electronics: ['Electronics', 'Gadgets', 'Audio', 'Headphones'],
  Footwear: ['Footwear', 'Shoes', 'Sneakers'],
  'Home & Living': ['Home & Living', 'Dining', 'Home Decor', 'Ceramic'],
  'Food & Grocery': ['Food & Grocery', 'Grocery', 'Organic Food', 'Foods'],
};

export function computeCatalogPriceBounds(
  products: Array<{ sellingPriceBdt?: number | null }> | null | undefined,
  configuredMaxLimit = 15000,
  configuredMinLimit = 0
): MarketplacePriceBounds {
  const minLimit = Math.max(0, Number(configuredMinLimit) || 0);
  const baseMax = Math.max(minLimit + 500, Number(configuredMaxLimit) || 15000);
  if (!Array.isArray(products) || products.length === 0) {
    return { minLimit, maxLimit: baseMax };
  }
  let highestPrice = 0;
  for (const p of products) {
    const val = Number(p?.sellingPriceBdt || 0);
    if (Number.isFinite(val) && val > highestPrice) {
      highestPrice = val;
    }
  }
  const roundedCatalogMax = Math.ceil(highestPrice / 500) * 500;
  return {
    minLimit,
    maxLimit: Math.max(baseMax, roundedCatalogMax),
  };
}

export function createDefaultMarketplaceFilterState(
  bounds: MarketplacePriceBounds = { minLimit: 0, maxLimit: 15000 }
): MarketplaceFilterState {
  return {
    searchQuery: '',
    selectedCategory: 'ALL',
    selectedSubCategory: 'ALL',
    selectedChildCategory: 'ALL',
    priceFilter: 'ALL',
    minPrice: bounds.minLimit,
    maxPrice: bounds.maxLimit,
    minDiscount: 0,
    inStockOnly: false,
    minRating: 0,
    sortBy: 'popular',
  };
}

export function resetMarketplaceFilters(
  bounds: MarketplacePriceBounds = { minLimit: 0, maxLimit: 15000 }
): MarketplaceFilterState {
  return createDefaultMarketplaceFilterState(bounds);
}

export function hasActiveMarketplaceFilters(
  state: MarketplaceFilterState,
  bounds: MarketplacePriceBounds = { minLimit: 0, maxLimit: 15000 }
): boolean {
  return (
    state.searchQuery.trim().length > 0 ||
    state.selectedCategory !== 'ALL' ||
    state.selectedSubCategory !== 'ALL' ||
    state.selectedChildCategory !== 'ALL' ||
    state.priceFilter !== 'ALL' ||
    state.minPrice > bounds.minLimit ||
    state.maxPrice < bounds.maxLimit ||
    state.minDiscount > 0 ||
    state.inStockOnly ||
    state.minRating > 0 ||
    state.sortBy !== 'popular'
  );
}

export function matchesMarketplaceCategory(
  productCategory: string | null | undefined,
  selectedCategory: string
): boolean {
  if (!selectedCategory || selectedCategory === 'ALL') return true;
  const prodCatNorm = String(productCategory || '').trim().toLowerCase();
  const selCatNorm = selectedCategory.trim().toLowerCase();
  if (!prodCatNorm) return false;
  if (prodCatNorm === selCatNorm) return true;

  for (const [canonical, aliases] of Object.entries(MARKETPLACE_CATEGORY_ALIASES)) {
    if (canonical.toLowerCase() === selCatNorm) {
      if (aliases.some((alias) => alias.toLowerCase() === prodCatNorm)) {
        return true;
      }
    }
  }
  return false;
}

export function resolveProductDiscountPercent(product: {
  sellingPriceBdt?: number | null;
  compareAtPriceBdt?: number | null;
  discountPercent?: number | null;
}): number {
  const direct = Number(product?.discountPercent || 0);
  if (Number.isFinite(direct) && direct > 0) {
    return Math.round(direct);
  }
  const sell = Number(product?.sellingPriceBdt || 0);
  const compareAt = Number(product?.compareAtPriceBdt || 0);
  if (Number.isFinite(compareAt) && compareAt > sell && sell >= 0) {
    return Math.round(((compareAt - sell) / compareAt) * 100);
  }
  return 0;
}

export function filterAndSortMarketplaceProducts<
  T extends {
    id: number;
    title: string;
    titleBn?: string | null;
    category: string;
    sku: string;
    publicCode: string;
    description: string;
    descriptionBn?: string | null;
    sellingPriceBdt: number;
    compareAtPriceBdt?: number | null;
    discountPercent?: number | null;
    inStock: boolean;
    ratingAverage: number;
    ratingCount: number;
  }
>(
  products: T[],
  state: MarketplaceFilterState,
  categoryTree: MarketplaceCategoryTreeNode[] = [],
  stockOverrides?: Record<string, ProductStockAvailabilityStatus>
): T[] {
  const q = state.searchQuery.trim().toLowerCase();
  const activeCatNode =
    categoryTree.find((c) => c.id.toLowerCase() === state.selectedCategory.toLowerCase()) || null;
  const activeSubNode =
    activeCatNode?.subCategories.find((s) => s.id === state.selectedSubCategory) || null;

  const list = products.filter((p) => {
    if (!matchesMarketplaceCategory(p.category, state.selectedCategory)) {
      return false;
    }

    const hay = `${p.title} ${p.titleBn || ''} ${p.category} ${p.sku} ${p.publicCode} ${p.description} ${p.descriptionBn || ''}`.toLowerCase();

    if (state.selectedSubCategory !== 'ALL' && activeSubNode) {
      const matchesSub = activeSubNode.keywords.some((kw) => hay.includes(kw.toLowerCase()));
      const anyInCatMatches = products.some(
        (cand) =>
          matchesMarketplaceCategory(cand.category, state.selectedCategory) &&
          activeSubNode.keywords.some((kw) =>
            `${cand.title} ${cand.titleBn || ''} ${cand.description} ${cand.descriptionBn || ''}`
              .toLowerCase()
              .includes(kw.toLowerCase())
          )
      );
      if (anyInCatMatches && !matchesSub) return false;
    }

    if (state.selectedChildCategory !== 'ALL' && activeSubNode) {
      const childNode = activeSubNode.childCategories.find(
        (c) => c.id === state.selectedChildCategory
      );
      if (childNode) {
        const anyInChildMatches = products.some(
          (cand) =>
            matchesMarketplaceCategory(cand.category, state.selectedCategory) &&
            `${cand.title} ${cand.titleBn || ''} ${cand.description} ${cand.descriptionBn || ''}`
              .toLowerCase()
              .includes(childNode.keyword.toLowerCase())
        );
        if (anyInChildMatches && !hay.includes(childNode.keyword.toLowerCase())) {
          return false;
        }
      }
    }

    if (q && !hay.includes(q)) {
      return false;
    }

    if (state.priceFilter === 'UNDER_2000' && p.sellingPriceBdt >= 2000) return false;
    if (
      state.priceFilter === '2000_3500' &&
      (p.sellingPriceBdt < 2000 || p.sellingPriceBdt > 3500)
    ) {
      return false;
    }
    if (state.priceFilter === 'OVER_3500' && p.sellingPriceBdt <= 3500) return false;

    if (p.sellingPriceBdt < state.minPrice || p.sellingPriceBdt > state.maxPrice) {
      return false;
    }

    if (state.minDiscount > 0) {
      const pct = resolveProductDiscountPercent(p);
      if (pct < state.minDiscount) return false;
    }

    if (state.inStockOnly) {
      const overrideStatus = stockOverrides?.[String(p.id)];
      if (overrideStatus === 'OUT_OF_STOCK' || overrideStatus === 'COMING_SOON') {
        return false;
      }
      if (!p.inStock && overrideStatus !== 'IN_STOCK') {
        return false;
      }
    }

    if (state.minRating > 0 && Number(p.ratingAverage || 0) < state.minRating) {
      return false;
    }

    return true;
  });

  if (state.sortBy === 'price_asc') {
    return [...list].sort((a, b) => a.sellingPriceBdt - b.sellingPriceBdt);
  }
  if (state.sortBy === 'price_desc') {
    return [...list].sort((a, b) => b.sellingPriceBdt - a.sellingPriceBdt);
  }
  if (state.sortBy === 'newest') {
    return [...list].sort((a, b) => b.id - a.id);
  }
  return [...list].sort(
    (a, b) => b.ratingAverage * b.ratingCount - a.ratingAverage * a.ratingCount
  );
}

// ============================================================================
// 21. AUDIT LOG RETENTION, AUTO-PURGE CACHE & STORAGE ANALYTICS
// ============================================================================

export interface AuditLogRetentionPolicy {
  autoPurgeEnabled: boolean;
  retentionDays: number;
  lastPurgedAt: string | null;
  lastPurgedCount: number;
  updatedAt?: string;
}

export const DEFAULT_AUDIT_LOG_RETENTION_POLICY: AuditLogRetentionPolicy = {
  autoPurgeEnabled: false,
  retentionDays: 7,
  lastPurgedAt: null,
  lastPurgedCount: 0,
};

export function sanitizeAuditLogRetentionPolicy(raw: any): AuditLogRetentionPolicy {
  const daysRaw = Number(raw?.retentionDays);
  const retentionDays =
    Number.isFinite(daysRaw) && daysRaw >= 1
      ? Math.min(365, Math.round(daysRaw))
      : DEFAULT_AUDIT_LOG_RETENTION_POLICY.retentionDays;
  const lastPurgedCountRaw = Number(raw?.lastPurgedCount);
  return {
    autoPurgeEnabled: Boolean(raw?.autoPurgeEnabled),
    retentionDays,
    lastPurgedAt:
      typeof raw?.lastPurgedAt === 'string' && raw.lastPurgedAt.trim()
        ? raw.lastPurgedAt.trim()
        : null,
    lastPurgedCount:
      Number.isFinite(lastPurgedCountRaw) && lastPurgedCountRaw >= 0
        ? Math.floor(lastPurgedCountRaw)
        : 0,
    ...(typeof raw?.updatedAt === 'string' && raw.updatedAt.trim()
      ? { updatedAt: raw.updatedAt.trim() }
      : {}),
  };
}

export function computeAuditLogCutoffDate(
  retentionDays: number,
  now: Date = new Date()
): Date {
  const safeDays = Number.isFinite(retentionDays) && retentionDays >= 1
    ? Math.min(365, Math.round(retentionDays))
    : 7;
  return new Date(now.getTime() - safeDays * 24 * 60 * 60 * 1000);
}

export function filterExpiredAuditLogIds(
  logs: Array<{ id: number; createdAt?: string | Date | null }>,
  retentionDays: number,
  now: Date = new Date()
): number[] {
  const cutoffMs = computeAuditLogCutoffDate(retentionDays, now).getTime();
  return (logs || [])
    .filter((entry) => {
      if (!entry?.createdAt) return false;
      const ts = new Date(entry.createdAt).getTime();
      return Number.isFinite(ts) && ts < cutoffMs;
    })
    .map((entry) => Number(entry.id))
    .filter((id) => Number.isFinite(id));
}

export function computeAuditLogStorageStats(
  logs: Array<{ id: number; createdAt?: string | Date | null }>,
  retentionDays: number = 7,
  now: Date = new Date()
): {
  totalCount: number;
  expiredCount: number;
  recentCount: number;
  retentionDays: number;
} {
  const list = Array.isArray(logs) ? logs : [];
  const safeDays = Number.isFinite(retentionDays) && retentionDays >= 1
    ? Math.min(365, Math.round(retentionDays))
    : 7;
  const expiredCount = filterExpiredAuditLogIds(list, safeDays, now).length;
  return {
    totalCount: list.length,
    expiredCount,
    recentCount: Math.max(0, list.length - expiredCount),
    retentionDays: safeDays,
  };
}

// =============================================================================
// 22. MARKETPLACE HERO SLIDE & FULL-IMAGE BANNER RESOLUTION
// =============================================================================

export interface ResolvedHeroSlideConfig {
  isFullImageMode: boolean;
  effectiveDesktopImg: string;
  effectiveMobileImg: string;
  hasAnyImage: boolean;
  showRightPromoBox: boolean;
  showSpotlightProducts: boolean;
  imagePosition: 'right' | 'left' | 'background';
}

export function resolveHeroSlideEffectiveConfig(
  hero: MarketplaceHeroDesignConfig,
  slide?: MarketplaceHeroSlideItem | null
): ResolvedHeroSlideConfig {
  const desktopImg = typeof slide?.desktopImageUrl === 'string' ? slide.desktopImageUrl.trim() : '';
  const mobileImg = typeof slide?.mobileImageUrl === 'string' ? slide.mobileImageUrl.trim() : '';
  const effectiveDesktopImg = desktopImg || mobileImg;
  const effectiveMobileImg = mobileImg || desktopImg;
  const hasAnyImage = Boolean(effectiveDesktopImg || effectiveMobileImg);

  const isFullImageMode = Boolean(hero.fullImageMode) || slide?.displayMode === 'FULL_IMAGE_ONLY';
  const showRightPromoBox =
    Boolean(hero.showRightPromoBox) && hero.layout !== 'FULL_WIDTH_SLIDER';
  const showSpotlightProducts =
    !isFullImageMode && hero.showSpotlightProducts !== false;
  const imagePosition: 'right' | 'left' | 'background' =
    slide?.imagePosition === 'left' || slide?.imagePosition === 'right'
      ? slide.imagePosition
      : 'background';

  return {
    isFullImageMode,
    effectiveDesktopImg,
    effectiveMobileImg,
    hasAnyImage,
    showRightPromoBox,
    showSpotlightProducts,
    imagePosition,
  };
}

// =============================================================================
// 23. SELLER ENTRY VALIDATION & UNIQUE STORE SLUG HELPERS
// =============================================================================

export const BANGLADESH_DISTRICTS: readonly string[] = [
  'Dhaka',
  'Chattogram',
  'Gazipur',
  'Narayanganj',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Cumilla',
  'Bogura',
  "Cox's Bazar",
  'Jashore',
  'Dinajpur',
  'Narsingdi',
  'Tangail',
  'Brahmanbaria',
  'Feni',
  'Noakhali',
  'Pabna',
  'Kushtia',
  'Bagerhat',
  'Bandarban',
  'Barguna',
  'Bhola',
  'Chandpur',
  'Chapainawabganj',
  'Chuadanga',
  'Faridpur',
  'Gaibandha',
  'Gopalganj',
  'Habiganj',
  'Jamalpur',
  'Jhalokati',
  'Jhenaidah',
  'Joypurhat',
  'Khagrachhari',
  'Kishoreganj',
  'Kurigram',
  'Lakshmipur',
  'Lalmonirhat',
  'Madaripur',
  'Magura',
  'Manikganj',
  'Meherpur',
  'Moulvibazar',
  'Munshiganj',
  'Naogaon',
  'Narail',
  'Natore',
  'Netrokona',
  'Nilphamari',
  'Panchagarh',
  'Patuakhali',
  'Pirojpur',
  'Rajbari',
  'Rangamati',
  'Satkhira',
  'Shariatpur',
  'Sherpur',
  'Sirajganj',
  'Sunamganj',
  'Thakurgaon',
];

export function normalizeBdMobileNumber(raw: string): string | null {
  const digits = String(raw || '').replace(/[\s\-().+]/g, '');
  let clean = digits;
  if (clean.startsWith('880') && clean.length === 13) {
    clean = `0${clean.slice(3)}`;
  }
  if (!/^01[3-9]\d{8}$/.test(clean)) {
    return null;
  }
  return clean;
}

export function validateEmailFormat(raw: string): string | null {
  const email = String(raw || '').trim().toLowerCase();
  if (!email || email.length > 180) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

export function generateStoreSlugBase(shopName: string): string {
  const normalized = String(shopName || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 48)
    .replace(/^-+|-+$/g, '');
  return normalized || 'zavora-store';
}

export function resolveUniqueStoreSlug(
  shopNameOrSlug: string,
  existingSlugs: Iterable<string>
): string {
  const base = generateStoreSlugBase(shopNameOrSlug);
  const taken = new Set<string>();
  for (const s of existingSlugs) {
    const clean = String(s || '').toLowerCase().trim();
    if (clean) taken.add(clean);
  }
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

// ============================================================================
// PROMPT 6: RESELLER CATALOGUE, FEED, RESTOCK & HOME CONFIG HELPERS
// ============================================================================

export function computeResellerProfit(
  resellerPriceBdt: number | string | null | undefined,
  maxSellingPriceBdt: number | string | null | undefined
): number {
  const reseller = Number(resellerPriceBdt || 0);
  const maxSell = Number(maxSellingPriceBdt || 0);
  if (!Number.isFinite(reseller) || !Number.isFinite(maxSell)) return 0;
  return Math.max(0, Math.round(maxSell - reseller));
}

export function sanitizeSafeHttpUrl(rawUrl: string | null | undefined): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return '';
}

export function parseResellerCatalogGallery(
  primaryImageUrl: string | null | undefined,
  galleryJson?: string | null
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (val: unknown) => {
    const clean = sanitizeSafeHttpUrl(typeof val === 'string' ? val : '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  };
  add(primaryImageUrl);
  if (galleryJson) {
    try {
      const parsed = JSON.parse(galleryJson);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          add(typeof item === 'string' ? item : (item as any)?.url);
        }
      }
    } catch {
      // Ignore malformed gallery JSON
    }
  }
  return out;
}

export function deduplicateCatalogItems<T extends { catalogKey?: string; id?: number | string }>(
  items: T[]
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = String(item.catalogKey || item.id || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

export function formatTimeAgoBn(isoDate?: string | Date | null): string {
  if (!isoDate) return 'এইমাত্র';
  const ts = isoDate instanceof Date ? isoDate.getTime() : Date.parse(String(isoDate));
  if (!Number.isFinite(ts)) return 'এইমাত্র';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'এইমাত্র';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} মিনিট আগে`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} দিন আগে`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} মাস আগে`;
  return `${Math.floor(diffMonth / 12)} বছর আগে`;
}

export interface ResellerHomeBannerItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
}

export interface ResellerHomeConfigPayload {
  heroBanners: ResellerHomeBannerItem[];
  noticeText: string;
  callCenterUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  telegramUrl: string;
  campaignBannerTitle: string;
  campaignBannerSubtitle: string;
  campaignBannerImageUrl: string;
  campaignBannerLinkUrl: string;
}

export const RESELLER_HOME_DEFAULT_CONFIG: ResellerHomeConfigPayload = {
  heroBanners: [
    {
      id: 'default-1',
      title: 'Zavora Express রিসেলার হাবে স্বাগতম',
      subtitle: 'ভেরিফায়েড পণ্য নির্বাচন করুন, নিজের স্টোরে যোগ করুন এবং সহজেই লাভ করুন।',
      imageUrl: '',
      linkUrl: '',
    },
  ],
  noticeText: 'নতুন রিসেল-অনুমোদিত পণ্য এখন নতুন পোস্ট ফিডে পাওয়া যাচ্ছে।',
  callCenterUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  telegramUrl: '',
  campaignBannerTitle: 'রিসেলার ক্যাম্পেইন',
  campaignBannerSubtitle: 'সকল প্রোডাক্ট থেকে বেশি লাভজনক পণ্য নির্বাচন করে সেল শুরু করুন।',
  campaignBannerImageUrl: '',
  campaignBannerLinkUrl: '',
};

export function sanitizeResellerHomeConfig(raw: any): ResellerHomeConfigPayload {
  const bannersRaw = Array.isArray(raw?.heroBanners) ? raw.heroBanners : [];
  const heroBanners: ResellerHomeBannerItem[] = bannersRaw
    .slice(0, 6)
    .map((b: any, idx: number) => ({
      id: String(b?.id || `banner-${idx + 1}`).slice(0, 60),
      title: String(b?.title || '').trim().slice(0, 140),
      subtitle: String(b?.subtitle || '').trim().slice(0, 260),
      imageUrl: sanitizeSafeHttpUrl(b?.imageUrl),
      linkUrl: sanitizeSafeHttpUrl(b?.linkUrl),
    }))
    .filter((b: ResellerHomeBannerItem) => b.title || b.imageUrl);

  return {
    heroBanners: heroBanners.length > 0 ? heroBanners : RESELLER_HOME_DEFAULT_CONFIG.heroBanners,
    noticeText: String(raw?.noticeText ?? '').trim().slice(0, 400),
    callCenterUrl: sanitizeSafeHttpUrl(raw?.callCenterUrl),
    facebookUrl: sanitizeSafeHttpUrl(raw?.facebookUrl),
    youtubeUrl: sanitizeSafeHttpUrl(raw?.youtubeUrl),
    telegramUrl: sanitizeSafeHttpUrl(raw?.telegramUrl),
    campaignBannerTitle: String(raw?.campaignBannerTitle ?? '').trim().slice(0, 120),
    campaignBannerSubtitle: String(raw?.campaignBannerSubtitle ?? '').trim().slice(0, 260),
    campaignBannerImageUrl: sanitizeSafeHttpUrl(raw?.campaignBannerImageUrl),
    campaignBannerLinkUrl: sanitizeSafeHttpUrl(raw?.campaignBannerLinkUrl),
  };
}

// ============================================================================
// PROMPT 7: LINKED RESELL PRODUCT VALIDATION & PERMISSION RESOLUTION HELPERS
// ============================================================================

export const LINKED_PRODUCT_ID_OFFSET = 1_000_000_000;

export function validateResellerLinkSellingPrice(params: {
  sellingPriceBdt: unknown;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
}): {
  valid: boolean;
  sellingPriceBdt: number;
  profitBdt: number;
  error?: string;
} {
  const resellerPrice = Number(params.resellerPriceBdt);
  const maxPrice = Number(params.maxSellingPriceBdt);
  const sellPrice = Number(params.sellingPriceBdt);

  if (!Number.isFinite(resellerPrice) || resellerPrice <= 0) {
    return {
      valid: false,
      sellingPriceBdt: 0,
      profitBdt: 0,
      error: 'এই পণ্যের রিসেলার প্রাইস এখনো নির্ধারণ করা হয়নি।',
    };
  }
  if (!Number.isFinite(maxPrice) || maxPrice <= resellerPrice) {
    return {
      valid: false,
      sellingPriceBdt: 0,
      profitBdt: 0,
      error: 'এই পণ্যের সর্বোচ্চ বিক্রয় মূল্য সঠিক নয়।',
    };
  }
  if (!Number.isFinite(sellPrice) || sellPrice <= 0) {
    return {
      valid: false,
      sellingPriceBdt: 0,
      profitBdt: 0,
      error: 'আপনার বিক্রয় মূল্য অবশ্যই ০-এর বেশি হতে হবে।',
    };
  }
  const roundedSell = Math.round(sellPrice);
  if (roundedSell <= resellerPrice) {
    return {
      valid: false,
      sellingPriceBdt: roundedSell,
      profitBdt: 0,
      error: `আপনার বিক্রয় মূল্য রিসেলার প্রাইস (৳${resellerPrice.toLocaleString()}) এর বেশি হতে হবে।`,
    };
  }
  if (roundedSell > maxPrice) {
    return {
      valid: false,
      sellingPriceBdt: roundedSell,
      profitBdt: 0,
      error: `আপনার বিক্রয় মূল্য সর্বোচ্চ বিক্রয় মূল্য (৳${maxPrice.toLocaleString()}) এর বেশি হতে পারবে না।`,
    };
  }
  return {
    valid: true,
    sellingPriceBdt: roundedSell,
    profitBdt: roundedSell - resellerPrice,
  };
}

export function resolveEffectiveResellPermission(params: {
  product: {
    resellEnabled?: boolean | null;
    resellerPriceBdt?: number | null;
    maxSellingPriceBdt?: number | null;
    publicationStatus?: string | null;
  };
  grant?: {
    status?: string | null;
    resellerPriceBdt?: number | null;
    maxSellingPriceBdt?: number | null;
  } | null;
}): {
  permitted: boolean;
  revoked: boolean;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
} {
  const pub = String(params.product?.publicationStatus || '').toUpperCase();
  if (pub !== 'PUBLISHED') {
    return { permitted: false, revoked: false, resellerPriceBdt: 0, maxSellingPriceBdt: 0 };
  }
  if (params.grant?.status === 'REVOKED') {
    return { permitted: false, revoked: true, resellerPriceBdt: 0, maxSellingPriceBdt: 0 };
  }
  if (params.grant?.status === 'ALLOWED') {
    const rPrice = Number(params.grant.resellerPriceBdt ?? params.product.resellerPriceBdt ?? 0);
    const maxPrice = Number(params.grant.maxSellingPriceBdt ?? params.product.maxSellingPriceBdt ?? 0);
    if (rPrice > 0 && maxPrice > rPrice) {
      return { permitted: true, revoked: false, resellerPriceBdt: rPrice, maxSellingPriceBdt: maxPrice };
    }
  }
  if (Boolean(params.product?.resellEnabled)) {
    const rPrice = Number(params.product.resellerPriceBdt ?? 0);
    const maxPrice = Number(params.product.maxSellingPriceBdt ?? 0);
    if (rPrice > 0 && maxPrice > rPrice) {
      return { permitted: true, revoked: false, resellerPriceBdt: rPrice, maxSellingPriceBdt: maxPrice };
    }
  }
  return { permitted: false, revoked: false, resellerPriceBdt: 0, maxSellingPriceBdt: 0 };
}

// ============================================================================
// PROMPT 8: MANUAL ORDER, DISTRICT ZONE, COUPON & CUSTOMER REPORT HELPERS
// ============================================================================

export const DEFAULT_PLATFORM_DELIVERY_CHARGES = {
  insideDhakaBdt: 70,
  outsideDhakaBdt: 130,
};

export function deriveCityZoneFromDistrict(district?: string | null): 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' {
  const norm = String(district || '').trim().toLowerCase();
  if (norm === 'dhaka' || norm === 'ঢাকা' || norm === 'dhaka city' || norm === 'ঢাকা সিটি') {
    return 'INSIDE_DHAKA';
  }
  return 'OUTSIDE_DHAKA';
}

export function estimateDeliveryWindowBn(cityZone: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'): string {
  return cityZone === 'INSIDE_DHAKA' ? '২-৩ কার্যদিবস' : '৩-৫ কার্যদিবস';
}

export function validateCustomerCouponCode(
  rawCode: string | null | undefined,
  subtotalBdt: number,
  shippingChargeBdt: number
): {
  valid: boolean;
  code: string;
  discountBdt: number;
  freeShipping: boolean;
  errorBn?: string;
  errorEn?: string;
} {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: '',
      discountBdt: 0,
      freeShipping: false,
      errorBn: 'অনুগ্রহ করে একটি বৈধ কুপন কোড লিখুন।',
      errorEn: 'Please enter a valid coupon code.',
    };
  }
  void subtotalBdt;
  void shippingChargeBdt;
  return {
    valid: false,
    code,
    discountBdt: 0,
    freeShipping: false,
    errorBn: `"${code}" — বর্তমানে কোনো সক্রিয় কুপন পাওয়া যায়নি বা কোডটি সঠিক নয়।`,
    errorEn: `Coupon code "${code}" is invalid or no active promotion matches.`,
  };
}

export interface CustomerOrderHistoryEntry {
  orderNumber: string;
  orderStatus: string;
  deliveryStatus?: string | null;
  itemsSnapshotJson?: string | null;
  createdAt?: Date | string | null;
}

export function computeOrderCustomerReport(
  matchingOrders: CustomerOrderHistoryEntry[],
  checkProductIds: number[] = []
): {
  totalOrders: number;
  deliveredCount: number;
  returnedCount: number;
  cancelledCount: number;
  activeCount: number;
  successRatePercent: number;
  orderLevel: 'NEW' | 'TRUSTED' | 'REGULAR' | 'MODERATE' | 'RISKY';
  orderLevelBn: string;
  isHighRisk: boolean;
  riskWarningBn: string | null;
  duplicateActiveOrders: { orderNumber: string; productId: number; status: string }[];
} {
  let deliveredCount = 0;
  let returnedCount = 0;
  let cancelledCount = 0;
  let activeCount = 0;
  const checkSet = new Set(checkProductIds.map((id) => Number(id)).filter((id) => id > 0));
  const duplicateActiveOrders: { orderNumber: string; productId: number; status: string }[] = [];

  for (const ord of matchingOrders) {
    const st = String(ord.orderStatus || '').toUpperCase();
    const ds = String(ord.deliveryStatus || '').toUpperCase();
    const isReturned = st === 'RETURNED' || ds === 'RETURNED' || st === 'REFUNDED';
    const isCancelled = st === 'CANCELLED' || st === 'REJECTED';
    const isDelivered = st === 'DELIVERED' || st === 'COMPLETED' || ds === 'DELIVERED';

    if (isReturned) returnedCount += 1;
    else if (isCancelled) cancelledCount += 1;
    else if (isDelivered) deliveredCount += 1;
    else {
      activeCount += 1;
      if (checkSet.size > 0 && ord.itemsSnapshotJson) {
        try {
          const parsed = JSON.parse(ord.itemsSnapshotJson);
          if (Array.isArray(parsed)) {
            for (const it of parsed) {
              const pid = Number(it?.sourceProductId || it?.productId || 0);
              if (pid > 0 && checkSet.has(pid)) {
                duplicateActiveOrders.push({
                  orderNumber: ord.orderNumber,
                  productId: pid,
                  status: st || 'PLACED',
                });
              }
            }
          }
        } catch {
          // ignore malformed legacy snapshot
        }
      }
    }
  }

  const totalOrders = matchingOrders.length;
  const finalizedCount = deliveredCount + returnedCount + cancelledCount;
  const successRatePercent =
    finalizedCount > 0 ? Math.round((deliveredCount / finalizedCount) * 100) : totalOrders > 0 ? 100 : 0;
  const negativeRatePercent =
    finalizedCount > 0 ? Math.round(((returnedCount + cancelledCount) / finalizedCount) * 100) : 0;

  let orderLevel: 'NEW' | 'TRUSTED' | 'REGULAR' | 'MODERATE' | 'RISKY' = 'NEW';
  let orderLevelBn = 'নতুন কাস্টমার';
  if (totalOrders === 0) {
    orderLevel = 'NEW';
    orderLevelBn = 'নতুন কাস্টমার';
  } else if (finalizedCount >= 2 && negativeRatePercent >= 40) {
    orderLevel = 'RISKY';
    orderLevelBn = 'উচ্চ ঝুঁকিপূর্ণ';
  } else if (deliveredCount >= 3 && successRatePercent >= 85) {
    orderLevel = 'TRUSTED';
    orderLevelBn = 'বিশ্বস্ত কাস্টমার';
  } else if (finalizedCount >= 1 && successRatePercent >= 65) {
    orderLevel = 'REGULAR';
    orderLevelBn = 'নিয়মিত কাস্টমার';
  } else if (returnedCount + cancelledCount > 0) {
    orderLevel = 'MODERATE';
    orderLevelBn = 'সতর্কতা প্রয়োজন';
  } else {
    orderLevel = 'REGULAR';
    orderLevelBn = 'চলমান অর্ডার আছে';
  }

  const isHighRisk = finalizedCount >= 1 && negativeRatePercent >= 40;
  const riskWarningBn = isHighRisk
    ? `সতর্কতা: এই নম্বরে রিটার্ন/ক্যানসেলের হার বেশি (${negativeRatePercent}%)। অর্ডার নেওয়ার আগে কাস্টমারের সাথে কথা বলে নিশ্চিত হন।`
    : null;

  return {
    totalOrders,
    deliveredCount,
    returnedCount,
    cancelledCount,
    activeCount,
    successRatePercent,
    orderLevel,
    orderLevelBn,
    isHighRisk,
    riskWarningBn,
    duplicateActiveOrders,
  };
}

// ============================================================================
// PROMPT 9: ORDERS + TRACKING + REPORTS + SALES DASHBOARD HELPERS
// ============================================================================

export function resolveOrderPermissionsAndSource(params: {
  order: {
    orderType?: string | null;
    resellerUid?: string | null;
    fulfillmentOwnerUid?: string | null;
    sellerUid?: string | null;
  };
  actorUid: string;
  actorRole?: string | null;
}): {
  orderSourceType: 'OWN_STORE' | 'MARKETPLACE' | 'RESELL_ORDER';
  orderSourceLabelBn: string;
  fulfillmentOwnerUid: string;
  canManageStatus: boolean;
  canEditTracking: boolean;
  isPlacingResellerOnly: boolean;
} {
  const actorNormRole = normalizeAppRole(params.actorRole);
  const rawType = String(params.order.orderType || 'STOREFRONT').trim().toUpperCase();
  const isResell = rawType === 'MANUAL_RESELL';
  const isMarketplace = rawType === 'MARKETPLACE';
  const fulfillmentOwnerUid = String(
    params.order.fulfillmentOwnerUid ||
      (isResell || isMarketplace ? params.order.sellerUid || params.order.resellerUid : params.order.resellerUid) ||
      ''
  ).trim();

  const isOwner = Boolean(params.actorUid && fulfillmentOwnerUid === params.actorUid);
  const isAdmin = actorNormRole === 'admin';
  const canManage = isAdmin || isOwner;
  const isPlacingResellerOnly =
    isResell && Boolean(params.actorUid) && params.order.resellerUid === params.actorUid && !canManage;

  const orderSourceType = isResell ? 'RESELL_ORDER' : isMarketplace ? 'MARKETPLACE' : 'OWN_STORE';
  const orderSourceLabelBn = isResell
    ? 'রিসেল অর্ডার'
    : isMarketplace
    ? 'মার্কেটপ্লেস'
    : 'নিজের স্টোর';

  return {
    orderSourceType,
    orderSourceLabelBn,
    fulfillmentOwnerUid,
    canManageStatus: canManage,
    canEditTracking: canManage,
    isPlacingResellerOnly,
  };
}

export interface PartialOrderItemBreakdown {
  index: number;
  productId: number;
  title: string;
  selectedVariant: string;
  orderedQty: number;
  deliveredQty: number;
  returnedQty: number;
  unitSellingPriceBdt: number;
  unitCostBdt: number;
  deliveredSubtotalBdt: number;
  deliveredProfitBdt: number;
}

export function computePartialOrderSettlement(params: {
  items: any[];
  partialDeliveredQtyMap: Record<string, number>;
  shippingChargeBdt: number;
  discountBdt: number;
  advanceDeliveryPaidBdt: number;
}): {
  itemsBreakdown: PartialOrderItemBreakdown[];
  orderedQtyTotal: number;
  deliveredQtyTotal: number;
  returnedQtyTotal: number;
  deliveredSubtotalBdt: number;
  deliveredCostBdt: number;
  deliveredProfitBdt: number;
  adjustedCodDueBdt: number;
  isFullReturn: boolean;
} {
  const itemsBreakdown: PartialOrderItemBreakdown[] = [];
  let orderedQtyTotal = 0;
  let deliveredQtyTotal = 0;
  let returnedQtyTotal = 0;
  let deliveredSubtotalBdt = 0;
  let deliveredCostBdt = 0;
  let deliveredProfitBdt = 0;

  (params.items || []).forEach((it, idx) => {
    const orderedQty = Math.max(1, Math.floor(Number(it?.quantity || 1)));
    const keyByIdx = String(idx);
    const keyByProduct = String(it?.productId || '');
    const keyByVariant = `${it?.productId || idx}:${it?.selectedVariant || it?.variant || 'Standard'}`;
    const rawDelivered =
      params.partialDeliveredQtyMap[keyByIdx] ??
      params.partialDeliveredQtyMap[keyByVariant] ??
      params.partialDeliveredQtyMap[keyByProduct];
    const deliveredQty =
      rawDelivered === undefined
        ? orderedQty
        : Math.max(0, Math.min(orderedQty, Math.floor(Number(rawDelivered) || 0)));
    const returnedQty = Math.max(0, orderedQty - deliveredQty);
    const unitSellingPriceBdt = Math.max(
      0,
      Number(it?.unitSellingPriceBdt ?? it?.unitPriceBdt ?? it?.sellingPriceBdt ?? 0)
    );
    const unitCostBdt = Math.max(
      0,
      Number(it?.unitResellerPriceBdt ?? it?.unitCostBdt ?? it?.resellerPriceBdt ?? 0)
    );
    const itemSubtotal = unitSellingPriceBdt * deliveredQty;
    const itemCost = unitCostBdt * deliveredQty;
    const itemProfit = Math.max(0, (unitSellingPriceBdt - unitCostBdt) * deliveredQty);

    orderedQtyTotal += orderedQty;
    deliveredQtyTotal += deliveredQty;
    returnedQtyTotal += returnedQty;
    deliveredSubtotalBdt += itemSubtotal;
    deliveredCostBdt += itemCost;
    deliveredProfitBdt += itemProfit;

    itemsBreakdown.push({
      index: idx,
      productId: Number(it?.productId || 0),
      title: String(it?.title || 'Product'),
      selectedVariant: String(it?.selectedVariant || it?.variant || 'Standard'),
      orderedQty,
      deliveredQty,
      returnedQty,
      unitSellingPriceBdt,
      unitCostBdt,
      deliveredSubtotalBdt: itemSubtotal,
      deliveredProfitBdt: itemProfit,
    });
  });

  const shippingBdt = deliveredQtyTotal > 0 ? Math.max(0, Number(params.shippingChargeBdt || 0)) : 0;
  const discountBdt = deliveredQtyTotal > 0 ? Math.min(deliveredSubtotalBdt, Math.max(0, Number(params.discountBdt || 0))) : 0;
  const adjustedTotal = Math.max(0, deliveredSubtotalBdt - discountBdt + shippingBdt);
  const adjustedCodDueBdt = Math.max(0, adjustedTotal - Math.max(0, Number(params.advanceDeliveryPaidBdt || 0)));

  return {
    itemsBreakdown,
    orderedQtyTotal,
    deliveredQtyTotal,
    returnedQtyTotal,
    deliveredSubtotalBdt,
    deliveredCostBdt,
    deliveredProfitBdt,
    adjustedCodDueBdt,
    isFullReturn: deliveredQtyTotal === 0,
  };
}

function toDhakaDateKey(input: Date | string | number | null | undefined): string {
  const dt = input ? new Date(input) : new Date();
  if (Number.isNaN(dt.getTime())) return '';
  const dhakaMs = dt.getTime() + 6 * 60 * 60 * 1000;
  return new Date(dhakaMs).toISOString().slice(0, 10);
}

export function getOrderProfitForViewer(
  order: any,
  viewerUid: string,
  viewerRole?: string | null
): number {
  const rawType = String(order?.orderType || 'STOREFRONT').trim().toUpperCase();
  const isResell = rawType === 'MANUAL_RESELL';
  const role = normalizeAppRole(viewerRole);
  if (isResell && (role === 'seller' || order?.fulfillmentOwnerUid === viewerUid || order?.sellerUid === viewerUid) && order?.resellerUid !== viewerUid) {
    // Seller receives reseller cost subtotal minus platform commission (or subtotal - resellerProfit)
    const subtotal = Number(order?.subtotalBdt || 0);
    const resellerProfit = Number(order?.totalResellerProfitBdt || 0);
    return Math.max(0, subtotal - resellerProfit);
  }
  return Math.max(0, Number(order?.totalResellerProfitBdt || 0));
}

export interface OrderReportDailyRow {
  date: string;
  totalOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  salesBdt: number;
  profitBdt: number;
  successRatePercent: number;
}

export function computeOrderReportRows(
  ordersList: any[],
  params: {
    fromDate?: string | null;
    toDate?: string | null;
    viewerUid?: string;
    viewerRole?: string | null;
  } = {}
): {
  rows: OrderReportDailyRow[];
  totals: Omit<OrderReportDailyRow, 'date'>;
} {
  const fromKey = String(params.fromDate || '').trim().slice(0, 10);
  const toKey = String(params.toDate || '').trim().slice(0, 10);
  const byDate = new Map<string, Omit<OrderReportDailyRow, 'date' | 'successRatePercent'>>();

  for (const ord of ordersList || []) {
    const dayKey = toDhakaDateKey(ord?.createdAt);
    if (!dayKey) continue;
    if (fromKey && dayKey < fromKey) continue;
    if (toKey && dayKey > toKey) continue;

    const existing = byDate.get(dayKey) || {
      totalOrders: 0,
      deliveredOrders: 0,
      returnedOrders: 0,
      cancelledOrders: 0,
      salesBdt: 0,
      profitBdt: 0,
    };

    const st = normalizeOrderStatusKey(ord?.orderStatus);
    const isDelivered = st === 'DELIVERED' || st === 'PARTIAL_DELIVERED';
    const isReturned = st === 'RETURNED' || st === 'RETURN_RECEIVED' || st === 'RETURN_REQUESTED' || st === 'PARTIAL_RETURNED';
    const isCancelled = st === 'CANCELLED' || st === 'FAKE_ORDER';

    existing.totalOrders += 1;
    if (isDelivered) {
      existing.deliveredOrders += 1;
      existing.salesBdt += Math.max(0, Number(ord?.subtotalBdt ?? ord?.totalAmountBdt ?? 0));
      if (!ord?.profitReversedDone) {
        existing.profitBdt += getOrderProfitForViewer(ord, params.viewerUid || '', params.viewerRole);
      }
    } else if (isReturned) {
      existing.returnedOrders += 1;
    } else if (isCancelled) {
      existing.cancelledOrders += 1;
    }

    byDate.set(dayKey, existing);
  }

  const rows: OrderReportDailyRow[] = Array.from(byDate.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, agg]) => {
      const finalized = agg.deliveredOrders + agg.returnedOrders + agg.cancelledOrders;
      const successRatePercent = finalized > 0 ? Math.round((agg.deliveredOrders / finalized) * 100) : 0;
      return {
        date,
        ...agg,
        successRatePercent,
      };
    });

  const totalsAgg = rows.reduce(
    (acc, r) => ({
      totalOrders: acc.totalOrders + r.totalOrders,
      deliveredOrders: acc.deliveredOrders + r.deliveredOrders,
      returnedOrders: acc.returnedOrders + r.returnedOrders,
      cancelledOrders: acc.cancelledOrders + r.cancelledOrders,
      salesBdt: acc.salesBdt + r.salesBdt,
      profitBdt: acc.profitBdt + r.profitBdt,
    }),
    {
      totalOrders: 0,
      deliveredOrders: 0,
      returnedOrders: 0,
      cancelledOrders: 0,
      salesBdt: 0,
      profitBdt: 0,
    }
  );
  const finalizedTotal = totalsAgg.deliveredOrders + totalsAgg.returnedOrders + totalsAgg.cancelledOrders;

  return {
    rows,
    totals: {
      ...totalsAgg,
      successRatePercent:
        finalizedTotal > 0 ? Math.round((totalsAgg.deliveredOrders / finalizedTotal) * 100) : 0,
    },
  };
}

export type SalesDashboardPeriod = 'today' | 'yesterday' | 'weekly' | 'monthly' | 'all';

export function computeSalesDashboardSummary(
  ordersList: any[],
  params: {
    period?: SalesDashboardPeriod;
    referenceDate?: Date;
    viewerUid?: string;
    viewerRole?: string | null;
  } = {}
): {
  period: SalesDashboardPeriod;
  totalOrders: number;
  totalSalesBdt: number;
  totalProfitBdt: number;
  deliveryRatePercent: number;
  counts: {
    delivered: number;
    returned: number;
    cancelled: number;
    pending: number;
  };
  dailySeries: {
    date: string;
    orders: number;
    salesBdt: number;
    profitBdt: number;
  }[];
  statusBreakdown: {
    key: 'delivered' | 'returned' | 'cancelled' | 'pending';
    labelBn: string;
    count: number;
  }[];
} {
  const period = params.period || 'all';
  const ref = params.referenceDate || new Date();
  const todayKey = toDhakaDateKey(ref);
  const yesterdayKey = toDhakaDateKey(new Date(ref.getTime() - 24 * 60 * 60 * 1000));
  const weekStartKey = toDhakaDateKey(new Date(ref.getTime() - 6 * 24 * 60 * 60 * 1000));
  const monthStartKey = toDhakaDateKey(new Date(ref.getTime() - 29 * 24 * 60 * 60 * 1000));

  const filtered = (ordersList || []).filter((ord) => {
    const dayKey = toDhakaDateKey(ord?.createdAt);
    if (!dayKey) return false;
    if (period === 'today') return dayKey === todayKey;
    if (period === 'yesterday') return dayKey === yesterdayKey;
    if (period === 'weekly') return dayKey >= weekStartKey && dayKey <= todayKey;
    if (period === 'monthly') return dayKey >= monthStartKey && dayKey <= todayKey;
    return true;
  });

  let delivered = 0;
  let returned = 0;
  let cancelled = 0;
  let pending = 0;
  let totalSalesBdt = 0;
  let totalProfitBdt = 0;

  const seriesMap = new Map<string, { orders: number; salesBdt: number; profitBdt: number }>();

  for (const ord of filtered) {
    const st = normalizeOrderStatusKey(ord?.orderStatus);
    const isDelivered = st === 'DELIVERED' || st === 'PARTIAL_DELIVERED';
    const isReturned = st === 'RETURNED' || st === 'RETURN_RECEIVED' || st === 'RETURN_REQUESTED' || st === 'PARTIAL_RETURNED';
    const isCancelled = st === 'CANCELLED' || st === 'FAKE_ORDER';

    if (isDelivered) delivered += 1;
    else if (isReturned) returned += 1;
    else if (isCancelled) cancelled += 1;
    else pending += 1;

    const orderSale = isCancelled || isReturned ? 0 : Math.max(0, Number(ord?.subtotalBdt ?? ord?.totalAmountBdt ?? 0));
    const orderProfit =
      isDelivered && !ord?.profitReversedDone
        ? getOrderProfitForViewer(ord, params.viewerUid || '', params.viewerRole)
        : 0;

    totalSalesBdt += orderSale;
    totalProfitBdt += orderProfit;

    const dayKey = toDhakaDateKey(ord?.createdAt);
    const dayEntry = seriesMap.get(dayKey) || { orders: 0, salesBdt: 0, profitBdt: 0 };
    dayEntry.orders += 1;
    dayEntry.salesBdt += orderSale;
    dayEntry.profitBdt += orderProfit;
    seriesMap.set(dayKey, dayEntry);
  }

  const totalOrders = filtered.length;
  const finalized = delivered + returned + cancelled;
  const deliveryRatePercent = finalized > 0 ? Math.round((delivered / finalized) * 100) : 0;

  const dailySeries = Array.from(seriesMap.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, val]) => ({
      date,
      orders: val.orders,
      salesBdt: val.salesBdt,
      profitBdt: val.profitBdt,
    }));

  return {
    period,
    totalOrders,
    totalSalesBdt,
    totalProfitBdt,
    deliveryRatePercent,
    counts: {
      delivered,
      returned,
      cancelled,
      pending,
    },
    dailySeries,
    statusBreakdown: [
      { key: 'delivered', labelBn: 'ডেলিভারি', count: delivered },
      { key: 'pending', labelBn: 'পেন্ডিং', count: pending },
      { key: 'returned', labelBn: 'রিটার্ন', count: returned },
      { key: 'cancelled', labelBn: 'ক্যানসেল', count: cancelled },
    ],
  };
}

export function verifyCustomerOrderLookupMatch(
  order: {
    orderNumber?: string | null;
    customerOrderNumber?: string | null;
    customerPhone?: string | null;
    altCustomerPhone?: string | null;
  },
  params: { orderNumber?: string | null; phone?: string | null }
): boolean {
  const inputOrder = String(params.orderNumber || '').trim().toUpperCase();
  const inputPhone = normalizeBdMobileNumber(String(params.phone || ''));
  if (!inputOrder || !inputPhone) return false;

  const ordNum = String(order.orderNumber || '').trim().toUpperCase();
  const custOrdNum = String(order.customerOrderNumber || '').trim().toUpperCase();
  if (inputOrder !== ordNum && inputOrder !== custOrdNum) {
    return false;
  }

  const primaryPhone = normalizeBdMobileNumber(String(order.customerPhone || ''));
  const altPhone = normalizeBdMobileNumber(String(order.altCustomerPhone || ''));
  return inputPhone === primaryPhone || (Boolean(altPhone) && inputPhone === altPhone);
}

export function findDuplicateActiveOrdersByPhone(
  ordersList: any[],
  customerPhone: string,
  excludeOrderId?: number
): { orderId: number; orderNumber: string; orderStatus: string; orderStatusLabelBn: string; totalAmountBdt: number; createdAt: string }[] {
  const normalizedTarget = normalizeBdMobileNumber(customerPhone || '');
  if (!normalizedTarget) return [];
  const terminal = new Set(['DELIVERED', 'CANCELLED', 'RETURN_RECEIVED', 'FAKE_ORDER', 'LOST']);
  const matches: { orderId: number; orderNumber: string; orderStatus: string; orderStatusLabelBn: string; totalAmountBdt: number; createdAt: string }[] = [];

  for (const ord of ordersList || []) {
    if (excludeOrderId && Number(ord?.id) === Number(excludeOrderId)) continue;
    const ordPhone = normalizeBdMobileNumber(String(ord?.customerPhone || ''));
    if (ordPhone !== normalizedTarget) continue;
    const st = normalizeOrderStatusKey(ord?.orderStatus);
    if (terminal.has(st)) continue;
    matches.push({
      orderId: Number(ord?.id || 0),
      orderNumber: String(ord?.orderNumber || ''),
      orderStatus: st,
      orderStatusLabelBn: getOrderStatusLabelBn(st),
      totalAmountBdt: Number(ord?.totalAmountBdt || 0),
      createdAt: String(ord?.createdAt || ''),
    });
  }
  return matches;
}

// ============================================================================
// PROMPT 10: WALLET, LEDGER, PAYOUT ACCOUNTS, WITHDRAW & TOP-UP RULES
// ============================================================================

export type WalletTopupChannelKey = 'BKASH' | 'NAGAD' | 'ROCKET';

export interface WalletTopupMethodConfig {
  number: string;
  qrUrl: string;
}

export interface WalletSettingsConfig {
  minWithdrawBdt: number;
  withdrawTimingTextBn: string;
  sellerCommissionPercent: number;
  topupMethods: Record<WalletTopupChannelKey, WalletTopupMethodConfig>;
}

export const DEFAULT_WALLET_SETTINGS: WalletSettingsConfig = {
  minWithdrawBdt: 100,
  withdrawTimingTextBn: 'সাধারণত ২৪ ঘণ্টার মধ্যে পাঠানো হয়',
  sellerCommissionPercent: 0,
  topupMethods: {
    BKASH: { number: '', qrUrl: '' },
    NAGAD: { number: '', qrUrl: '' },
    ROCKET: { number: '', qrUrl: '' },
  },
};

export function sanitizeWalletSettingsConfig(raw: any): WalletSettingsConfig {
  const minRaw = Number(raw?.minWithdrawBdt);
  const minWithdrawBdt =
    Number.isFinite(minRaw) && minRaw >= 10 && minRaw <= 1000000 ? Math.round(minRaw) : 100;

  const timingRaw = String(raw?.withdrawTimingTextBn || '').trim().slice(0, 200);
  const withdrawTimingTextBn = timingRaw || DEFAULT_WALLET_SETTINGS.withdrawTimingTextBn;

  const commRaw = Number(raw?.sellerCommissionPercent);
  const sellerCommissionPercent =
    Number.isFinite(commRaw) && commRaw >= 0 && commRaw <= 50 ? Math.round(commRaw * 100) / 100 : 0;

  const cleanMethod = (m: any): WalletTopupMethodConfig => {
    const num = String(m?.number || '').trim().slice(0, 30);
    const qrRaw = String(m?.qrUrl || '').trim();
    const safeQr = qrRaw ? sanitizeSafeHttpUrl(qrRaw) || (qrRaw.startsWith('data:image/') ? qrRaw : '') : '';
    return {
      number: num,
      qrUrl: num ? safeQr : '',
    };
  };

  return {
    minWithdrawBdt,
    withdrawTimingTextBn,
    sellerCommissionPercent,
    topupMethods: {
      BKASH: cleanMethod(raw?.topupMethods?.BKASH),
      NAGAD: cleanMethod(raw?.topupMethods?.NAGAD),
      ROCKET: cleanMethod(raw?.topupMethods?.ROCKET),
    },
  };
}

export function getConfiguredTopupMethods(
  settings: WalletSettingsConfig | null | undefined
): Array<{ method: WalletTopupChannelKey; labelBn: string; number: string; qrUrl: string }> {
  const s = settings || DEFAULT_WALLET_SETTINGS;
  const labels: Record<WalletTopupChannelKey, string> = {
    BKASH: 'বিকাশ (bKash)',
    NAGAD: 'নগদ (Nagad)',
    ROCKET: 'রকেট (Rocket)',
  };
  const keys: WalletTopupChannelKey[] = ['BKASH', 'NAGAD', 'ROCKET'];
  const list: Array<{ method: WalletTopupChannelKey; labelBn: string; number: string; qrUrl: string }> = [];
  for (const k of keys) {
    const entry = s.topupMethods?.[k];
    const num = String(entry?.number || '').trim();
    if (!num) continue;
    const qr = String(entry?.qrUrl || '').trim();
    list.push({
      method: k,
      labelBn: labels[k],
      number: num,
      qrUrl: qr,
    });
  }
  return list;
}

export function maskPayoutAccountNumber(rawNumber: string | null | undefined): string {
  const cleaned = String(rawNumber || '').trim();
  if (!cleaned) return '****';
  if (cleaned.length <= 3) return '*'.repeat(cleaned.length);
  return `****${cleaned.slice(-3)}`;
}

export type PayoutAccountMethod = 'BKASH' | 'NAGAD' | 'ROCKET' | 'BANK';

export function getPayoutMethodLabelBn(methodRaw: string | null | undefined): string {
  const m = String(methodRaw || '').trim().toUpperCase();
  if (m === 'BKASH') return 'বিকাশ';
  if (m === 'NAGAD') return 'নগদ';
  if (m === 'ROCKET') return 'রকেট';
  if (m === 'BANK' || m === 'BANK_TRANSFER' || m === 'BEFTN') return 'ব্যাংক';
  return m || 'বিকাশ';
}

export type NormalizedWithdrawStatus = 'PENDING' | 'SENT' | 'COMPLETED' | 'REJECTED';

export function normalizeWithdrawalStatus(raw: string | null | undefined): NormalizedWithdrawStatus {
  const u = String(raw || '').trim().toUpperCase();
  if (u === 'COMPLETED' || u === 'APPROVED_PAID' || u === 'DISBURSED') return 'COMPLETED';
  if (u === 'SENT' || u === 'APPROVED') return 'SENT';
  if (u === 'REJECTED' || u === 'CANCELLED') return 'REJECTED';
  return 'PENDING';
}

export function getWithdrawalStatusLabelBn(raw: string | null | undefined): string {
  const st = normalizeWithdrawalStatus(raw);
  if (st === 'SENT') return 'অনুমোদিত/পাঠানো হয়েছে';
  if (st === 'COMPLETED') return 'সম্পন্ন';
  if (st === 'REJECTED') return 'বাতিল';
  return 'অপেক্ষমাণ';
}

export type WalletStatementFilterCategory = 'ALL' | 'CREDIT' | 'DEBIT' | 'PROFIT' | 'WITHDRAW';
export type WalletStatementDateRange = 'TODAY' | 'WEEK' | 'MONTH' | 'ALL';

export function isBalanceAffectingLedgerEntry(entry: {
  entryType?: string | null;
  settlementStatus?: string | null;
}): boolean {
  const et = String(entry?.entryType || '').trim().toUpperCase();
  const ss = String(entry?.settlementStatus || '').trim().toUpperCase();
  if (et === 'ORDER_PROFIT_PENDING') return false;
  if (et === 'ORDER_PROFIT_CREDIT' && ss === 'PENDING') return false;
  if (et === 'SELLER_PAYABLE' && ss === 'PAYABLE') return false;
  return true;
}

export function getLedgerEntryMetaBn(
  entryTypeRaw: string | null | undefined,
  amountBdt: number
): {
  labelBn: string;
  isProfitEntry: boolean;
  isWithdrawEntry: boolean;
  filterBucket: 'PROFIT' | 'WITHDRAW' | 'CREDIT' | 'DEBIT';
} {
  const et = String(entryTypeRaw || '').trim().toUpperCase();
  if (et === 'ADVANCE_DELIVERY_CHARGE') {
    return {
      labelBn: 'অগ্রিম ডেলিভারি চার্জ কাটা',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  if (et === 'ADVANCE_DELIVERY_RETURN' || et === 'ADVANCE_DELIVERY_REFUND') {
    return {
      labelBn: 'অগ্রিম ফেরত',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'CREDIT',
    };
  }
  if (et === 'PROFIT_CREDIT' || et === 'ORDER_PROFIT_CREDIT') {
    return {
      labelBn: 'লাভ জমা',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'PROFIT_REVERSAL') {
    return {
      labelBn: 'লাভ ফেরত (return)',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'SELLER_SALE_CREDIT' || et === 'SELLER_PAYABLE') {
    return {
      labelBn: 'বিক্রির টাকা জমা',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'SELLER_SALE_REVERSAL') {
    return {
      labelBn: 'বিক্রির টাকা ফেরত',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'COMMISSION_DEDUCTION') {
    return {
      labelBn: 'কমিশন কাটা',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  if (et === 'COMMISSION_REFUND') {
    return {
      labelBn: 'কমিশন ফেরত',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'CREDIT',
    };
  }
  if (et === 'WALLET_TOPUP') {
    return {
      labelBn: 'ওয়ালেটে টাকা যোগ',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'CREDIT',
    };
  }
  if (et === 'WITHDRAWAL_HOLD' || et === 'WITHDRAWAL_REQUEST' || et === 'WITHDRAWAL') {
    return {
      labelBn: et === 'WITHDRAWAL_HOLD' ? 'উত্তোলন অপেক্ষমাণ' : 'উত্তোলন',
      isProfitEntry: false,
      isWithdrawEntry: true,
      filterBucket: 'WITHDRAW',
    };
  }
  if (et === 'WITHDRAWAL_CANCEL_REFUND') {
    return {
      labelBn: 'উত্তোলন বাতিল ফেরত',
      isProfitEntry: false,
      isWithdrawEntry: true,
      filterBucket: 'WITHDRAW',
    };
  }
  if (et === 'PASSIVE_INCOME_COMMISSION') {
    return {
      labelBn: 'প্যাসিভ ইনকাম কমিশন',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'PASSIVE_INCOME_REVERSAL') {
    return {
      labelBn: 'প্যাসিভ ইনকাম কমিশন রিভার্স',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'CUSTOM_PRINT_ADVANCE') {
    return {
      labelBn: 'কাস্টম প্রিন্ট অগ্রিম চার্জ',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  if (et === 'UTILITY_RECHARGE_DEBIT') {
    return {
      labelBn: 'মোবাইল রিচার্জ / বিল পে',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  if (et === 'UTILITY_RECHARGE_REFUND') {
    return {
      labelBn: 'রিচার্জ / বিল পে ফেরত',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'CREDIT',
    };
  }
  if (et === 'UTILITY_COMMISSION') {
    return {
      labelBn: 'রিচার্জ / বিল পে কমিশন',
      isProfitEntry: true,
      isWithdrawEntry: false,
      filterBucket: 'PROFIT',
    };
  }
  if (et === 'FREELANCE_ORDER_PAYMENT') {
    return {
      labelBn: 'ফ্রিল্যান্সিং সার্ভিস অর্ডার',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  if (et === 'FREELANCE_ORDER_REFUND') {
    return {
      labelBn: 'ফ্রিল্যান্সিং অর্ডার ফেরত',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'CREDIT',
    };
  }
  if (et === 'ORDER_REFUND_DEBIT') {
    return {
      labelBn: 'অর্ডার রিফান্ড সমন্বয়',
      isProfitEntry: false,
      isWithdrawEntry: false,
      filterBucket: 'DEBIT',
    };
  }
  return {
    labelBn: 'অ্যাডমিন সমন্বয়',
    isProfitEntry: false,
    isWithdrawEntry: false,
    filterBucket: amountBdt >= 0 ? 'CREDIT' : 'DEBIT',
  };
}

export interface WalletStatementRow {
  id: number;
  transactionCode: string;
  entryType: string;
  labelBn: string;
  amountBdt: number;
  runningBalanceAfterBdt: number;
  orderId: number | null;
  orderNumber: string | null;
  description: string;
  settlementStatus: string;
  isProfitEntry: boolean;
  isWithdrawEntry: boolean;
  createdAt: string;
}

export interface WalletSummarySnapshot {
  currentBalanceBdt: number;
  withdrawableBalanceBdt: number;
  pendingProfitBdt: number;
  totalProfitBdt: number;
  totalWithdrawnBdt: number;
  pendingWithdrawTotalBdt: number;
  statementRows: WalletStatementRow[];
}

const UNDELIVERED_ACTIVE_STATUSES = new Set([
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'HANDED_TO_COURIER',
  'IN_COURIER',
  'OUT_FOR_DELIVERY',
  'ON_HOLD',
  'REDELIVERY',
]);

export function computeWalletSnapshotFromRecords(params: {
  uid: string;
  role?: string | null;
  ledgerRows: any[];
  ordersList: any[];
  withdrawalsList: any[];
}): WalletSummarySnapshot {
  const uid = String(params.uid || '').trim();
  const canonicalRole = normalizeAppRole(params.role || '');

  const orderNumMap = new Map<number, string>();
  for (const o of params.ordersList || []) {
    if (o?.id && o?.orderNumber) {
      orderNumMap.set(Number(o.id), String(o.orderNumber));
    }
  }

  // Chronological ascending order for deterministic running balance from real ledger entries
  const chronological = [...(params.ledgerRows || [])]
    .filter((r) => isBalanceAffectingLedgerEntry(r))
    .sort((a, b) => Number(a?.id || 0) - Number(b?.id || 0));

  let running = 0;
  let totalProfitBdt = 0;
  const ascRows: WalletStatementRow[] = [];

  for (const row of chronological) {
    const amt = Math.round(Number(row?.amountBdt || 0));
    running += amt;
    const et = String(row?.entryType || '').trim().toUpperCase();
    const meta = getLedgerEntryMetaBn(et, amt);

    if (
      et === 'PROFIT_CREDIT' ||
      et === 'ORDER_PROFIT_CREDIT' ||
      et === 'PROFIT_REVERSAL' ||
      et === 'SELLER_SALE_CREDIT' ||
      et === 'SELLER_SALE_REVERSAL' ||
      et === 'COMMISSION_DEDUCTION' ||
      et === 'COMMISSION_REFUND' ||
      et === 'PASSIVE_INCOME_COMMISSION' ||
      et === 'PASSIVE_INCOME_REVERSAL'
    ) {
      totalProfitBdt += amt;
    }

    const oid = row?.orderId ? Number(row.orderId) : null;
    ascRows.push({
      id: Number(row?.id || 0),
      transactionCode: String(row?.transactionCode || ''),
      entryType: et,
      labelBn: meta.labelBn,
      amountBdt: amt,
      runningBalanceAfterBdt: running,
      orderId: oid,
      orderNumber: oid ? orderNumMap.get(oid) || null : null,
      description: String(row?.description || ''),
      settlementStatus: String(row?.settlementStatus || 'SETTLED'),
      isProfitEntry: meta.isProfitEntry,
      isWithdrawEntry: meta.isWithdrawEntry,
      createdAt: row?.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
    });
  }

  const currentBalanceBdt = running;

  // Withdrawals summary
  let pendingWithdrawTotalBdt = 0;
  let pendingUnheldWithdrawBdt = 0;
  let totalWithdrawnBdt = 0;

  for (const w of params.withdrawalsList || []) {
    const amt = Math.max(0, Math.round(Number(w?.amountBdt || 0)));
    const nStatus = normalizeWithdrawalStatus(w?.status);
    if (nStatus === 'PENDING' || nStatus === 'SENT') {
      pendingWithdrawTotalBdt += amt;
      if (!w?.ledgerEntryId) {
        // Legacy pre-Prompt-10 withdrawal row that has not been subtracted via WITHDRAWAL_HOLD
        pendingUnheldWithdrawBdt += amt;
      }
    } else if (nStatus === 'COMPLETED') {
      totalWithdrawnBdt += amt;
    }
  }

  const withdrawableBalanceBdt = Math.max(0, currentBalanceBdt - pendingUnheldWithdrawBdt);

  // Pending profit from undelivered active orders only (NEVER withdrawable)
  let pendingProfitBdt = 0;
  for (const ord of params.ordersList || []) {
    const st = normalizeOrderStatusKey(ord?.orderStatus);
    if (!UNDELIVERED_ACTIVE_STATUSES.has(st)) continue;
    if (ord?.profitCreditedDone) continue;

    const orderType = String(ord?.orderType || '').toUpperCase();
    const isSellerForResell =
      orderType === 'MANUAL_RESELL' &&
      String(ord?.sellerUid || ord?.fulfillmentOwnerUid || '') === uid &&
      String(ord?.resellerUid || '') !== uid;

    if (isSellerForResell) {
      if (ord?.sellerPayableRecorded) continue;
      pendingProfitBdt += Math.max(
        0,
        Math.round(Number(ord?.subtotalBdt || 0) - Number(ord?.totalResellerProfitBdt || 0))
      );
    } else if (orderType === 'MARKETPLACE' && canonicalRole === 'seller' && String(ord?.sellerUid || ord?.resellerUid || '') === uid) {
      if (ord?.sellerPayableRecorded) continue;
      pendingProfitBdt += Math.max(0, Math.round(Number(ord?.subtotalBdt || 0)));
    } else if (String(ord?.resellerUid || '') === uid) {
      pendingProfitBdt += Math.max(0, Math.round(Number(ord?.totalResellerProfitBdt || 0)));
    }
  }

  return {
    currentBalanceBdt,
    withdrawableBalanceBdt,
    pendingProfitBdt,
    totalProfitBdt,
    totalWithdrawnBdt,
    pendingWithdrawTotalBdt,
    statementRows: ascRows.reverse(), // newest first
  };
}

export function filterWalletStatementRows(
  rows: WalletStatementRow[],
  params: {
    category?: WalletStatementFilterCategory;
    dateRange?: WalletStatementDateRange;
    referenceDate?: Date;
  } = {}
): WalletStatementRow[] {
  const category = params.category || 'ALL';
  const dateRange = params.dateRange || 'ALL';
  const ref = params.referenceDate || new Date();
  const todayKey = toDhakaDateKey(ref);
  const weekStartKey = toDhakaDateKey(new Date(ref.getTime() - 6 * 24 * 60 * 60 * 1000));
  const monthStartKey = `${todayKey.slice(0, 7)}-01`;

  return (rows || []).filter((r) => {
    if (category === 'CREDIT' && r.amountBdt <= 0) return false;
    if (category === 'DEBIT' && r.amountBdt >= 0) return false;
    if (category === 'PROFIT' && !r.isProfitEntry) return false;
    if (category === 'WITHDRAW' && !r.isWithdrawEntry) return false;

    if (dateRange !== 'ALL') {
      const dayKey = toDhakaDateKey(r.createdAt);
      if (!dayKey) return false;
      if (dateRange === 'TODAY' && dayKey !== todayKey) return false;
      if (dateRange === 'WEEK' && (dayKey < weekStartKey || dayKey > todayKey)) return false;
      if (dateRange === 'MONTH' && (dayKey < monthStartKey || dayKey > todayKey)) return false;
    }
    return true;
  });
}

export function computeWalletSalesAndProfitByPeriod(
  ordersList: any[],
  params: {
    period?: SalesDashboardPeriod;
    viewerUid?: string;
    viewerRole?: string | null;
    referenceDate?: Date;
  } = {}
): {
  period: SalesDashboardPeriod;
  totalSalesBdt: number;
  deliveredCount: number;
  returnedCount: number;
  totalProfitBdt: number;
} {
  const period = params.period || 'all';
  const ref = params.referenceDate || new Date();
  const todayKey = toDhakaDateKey(ref);
  const yesterdayKey = toDhakaDateKey(new Date(ref.getTime() - 24 * 60 * 60 * 1000));
  const weekStartKey = toDhakaDateKey(new Date(ref.getTime() - 6 * 24 * 60 * 60 * 1000));
  const monthStartKey = toDhakaDateKey(new Date(ref.getTime() - 29 * 24 * 60 * 60 * 1000));

  let totalSalesBdt = 0;
  let deliveredCount = 0;
  let returnedCount = 0;
  let totalProfitBdt = 0;

  for (const ord of ordersList || []) {
    const dayKey = toDhakaDateKey(ord?.deliveredAt || ord?.createdAt);
    if (!dayKey) continue;
    if (period === 'today' && dayKey !== todayKey) continue;
    if (period === 'yesterday' && dayKey !== yesterdayKey) continue;
    if (period === 'weekly' && (dayKey < weekStartKey || dayKey > todayKey)) continue;
    if (period === 'monthly' && (dayKey < monthStartKey || dayKey > todayKey)) continue;

    const st = normalizeOrderStatusKey(ord?.orderStatus);
    if (st === 'DELIVERED' || st === 'PARTIAL_DELIVERED') {
      deliveredCount += 1;
      totalSalesBdt += Math.max(0, Math.round(Number(ord?.subtotalBdt || 0)));
      if (!ord?.profitReversedDone) {
        totalProfitBdt += getOrderProfitForViewer(ord, params.viewerUid || '', params.viewerRole);
      }
    } else if (
      st === 'RETURNED' ||
      st === 'RETURN_RECEIVED' ||
      st === 'PARTIAL_RETURNED' ||
      st === 'RETURN_REQUESTED'
    ) {
      returnedCount += 1;
    }
  }

  return {
    period,
    totalSalesBdt,
    deliveredCount,
    returnedCount,
    totalProfitBdt,
  };
}

// ============================================================================
// PROMPT 11: PASSIVE INCOME — REFERRAL CODE + 4-LEVEL TEAM + ANTI-FRAUD
// ============================================================================

export const REFERRAL_ACTIVATION_DELIVERED_TARGET = 10;
export const PASSIVE_INCOME_LEVELS = [1, 2, 3, 4] as const;

export interface PassiveIncomeBand {
  id: string;
  minBdt: number;
  maxBdt: number | null; // null means open-ended (e.g. 2001+)
  labelBn: string;
  level1Bdt: number;
  level2Bdt: number;
  level3Bdt: number;
  level4Bdt: number;
}

export interface PassiveIncomeChartConfig {
  bands: PassiveIncomeBand[];
  updatedAt?: string;
}

export const DEFAULT_PASSIVE_INCOME_CHART: PassiveIncomeChartConfig = {
  bands: [
    { id: 'band_1_300', minBdt: 1, maxBdt: 300, labelBn: '৳1 - ৳300', level1Bdt: 5, level2Bdt: 3, level3Bdt: 2, level4Bdt: 1 },
    { id: 'band_301_500', minBdt: 301, maxBdt: 500, labelBn: '৳301 - ৳500', level1Bdt: 8, level2Bdt: 5, level3Bdt: 3, level4Bdt: 2 },
    { id: 'band_501_1000', minBdt: 501, maxBdt: 1000, labelBn: '৳501 - ৳1000', level1Bdt: 12, level2Bdt: 8, level3Bdt: 5, level4Bdt: 3 },
    { id: 'band_1001_2000', minBdt: 1001, maxBdt: 2000, labelBn: '৳1001 - ৳2000', level1Bdt: 20, level2Bdt: 14, level3Bdt: 9, level4Bdt: 6 },
    { id: 'band_2001_plus', minBdt: 2001, maxBdt: null, labelBn: '৳2000+', level1Bdt: 35, level2Bdt: 25, level3Bdt: 18, level4Bdt: 12 },
  ],
};

export function sanitizePassiveIncomeChart(raw: any): PassiveIncomeChartConfig {
  const inputBands = Array.isArray(raw?.bands) ? raw.bands : [];
  if (inputBands.length === 0) {
    return {
      bands: DEFAULT_PASSIVE_INCOME_CHART.bands.map((b) => ({ ...b })),
      updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : undefined,
    };
  }
  const cleanNum = (v: any, fallback = 0, max = 50000) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return Math.min(max, Math.round(n));
  };
  const sanitized: PassiveIncomeBand[] = inputBands
    .slice(0, 12)
    .map((b: any, idx: number) => {
      const minBdt = cleanNum(b?.minBdt, idx === 0 ? 1 : 0, 10000000);
      const maxRaw = b?.maxBdt === null || b?.maxBdt === '' || b?.maxBdt === undefined ? null : Number(b.maxBdt);
      const maxBdt =
        maxRaw !== null && Number.isFinite(maxRaw) && maxRaw >= minBdt
          ? Math.round(maxRaw)
          : null;
      const labelBn =
        maxBdt === null ? `৳${minBdt}+` : `৳${minBdt} - ৳${maxBdt}`;
      return {
        id: String(b?.id || `band_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `band_${idx + 1}`,
        minBdt,
        maxBdt,
        labelBn,
        level1Bdt: cleanNum(b?.level1Bdt, 0),
        level2Bdt: cleanNum(b?.level2Bdt, 0),
        level3Bdt: cleanNum(b?.level3Bdt, 0),
        level4Bdt: cleanNum(b?.level4Bdt, 0),
      };
    })
    .sort((a: PassiveIncomeBand, b: PassiveIncomeBand) => a.minBdt - b.minBdt);

  return {
    bands: sanitized.length > 0 ? sanitized : DEFAULT_PASSIVE_INCOME_CHART.bands.map((b) => ({ ...b })),
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

export function lookupPassiveIncomeCommission(
  chart: PassiveIncomeChartConfig | null | undefined,
  orderProductPriceBdt: number,
  level: number
): { amountBdt: number; band: PassiveIncomeBand | null } {
  const price = Math.round(Number(orderProductPriceBdt || 0));
  if (price <= 0 || level < 1 || level > 4) {
    return { amountBdt: 0, band: null };
  }
  const bands = (chart?.bands?.length ? chart.bands : DEFAULT_PASSIVE_INCOME_CHART.bands)
    .slice()
    .sort((a, b) => a.minBdt - b.minBdt);

  const matched =
    bands.find((b) => price >= b.minBdt && (b.maxBdt === null || price <= b.maxBdt)) ||
    (price > (bands[bands.length - 1]?.minBdt ?? 0) ? bands[bands.length - 1] : null);

  if (!matched) return { amountBdt: 0, band: null };
  const amountBdt =
    level === 1
      ? matched.level1Bdt
      : level === 2
      ? matched.level2Bdt
      : level === 3
      ? matched.level3Bdt
      : matched.level4Bdt;
  return { amountBdt: Math.max(0, Math.round(Number(amountBdt || 0))), band: matched };
}

export function normalizeReferralCode(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 16);
}

export function getPassiveIncomeCommissionStatusLabelBn(status: string | null | undefined): string {
  const u = String(status || '').trim().toUpperCase();
  if (u === 'REVERSED') return 'রিভার্সড';
  if (u === 'CANCELLED_FRAUD' || u === 'CANCELLED') return 'বাতিল (অ্যাডমিন)';
  return 'জমা হয়েছে';
}

export function countDeliveredOrdersForReferral(
  uid: string,
  role: string | null | undefined,
  ordersList: any[]
): number {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid) return 0;
  const canonicalRole = normalizeAppRole(role || '');
  let count = 0;
  for (const ord of ordersList || []) {
    if (normalizeOrderStatusKey(ord?.orderStatus) !== 'DELIVERED') continue;
    const isOwner =
      canonicalRole === 'seller'
        ? String(ord?.sellerUid || '') === cleanUid ||
          String(ord?.fulfillmentOwnerUid || '') === cleanUid ||
          String(ord?.resellerUid || '') === cleanUid
        : String(ord?.resellerUid || '') === cleanUid;
    if (isOwner) count += 1;
  }
  return count;
}

export function getReferralActivationProgress(deliveredCount: number, existingCode?: string | null): {
  isActivated: boolean;
  deliveredCount: number;
  target: number;
  remaining: number;
  percent: number;
  statusTextBn: string;
} {
  const delivered = Math.max(0, Math.floor(Number(deliveredCount || 0)));
  const target = REFERRAL_ACTIVATION_DELIVERED_TARGET;
  const isActivated = Boolean(existingCode && String(existingCode).trim()) || delivered >= target;
  const remaining = isActivated ? 0 : Math.max(0, target - delivered);
  const percent = isActivated ? 100 : Math.min(99, Math.round((delivered / target) * 100));
  return {
    isActivated,
    deliveredCount: delivered,
    target,
    remaining,
    percent,
    statusTextBn: isActivated
      ? 'আপনার রেফারেল কোড সক্রিয় আছে'
      : `আর ${remaining}টি ডেলিভারি হলেই আপনার কোড চালু হবে`,
  };
}

export function collectUserNormalizedMobiles(u: any): Set<string> {
  const set = new Set<string>();
  const candidates = [u?.phone, u?.sellerMobile, u?.resellerMobile];
  for (const c of candidates) {
    const n = normalizeBdMobileNumber(String(c || ''));
    if (n) set.add(n);
  }
  return set;
}

export function isSelfReferralSignalMatch(
  applicant: { uid?: string | null; email?: string | null; mobile?: string | null; deviceId?: string | null },
  referrer: {
    uid?: string | null;
    email?: string | null;
    phone?: string | null;
    sellerMobile?: string | null;
    resellerMobile?: string | null;
    signupDeviceId?: string | null;
  }
): { blocked: boolean; reasonKey: string | null } {
  if (applicant.uid && referrer.uid && applicant.uid === referrer.uid) {
    return { blocked: true, reasonKey: 'SAME_UID' };
  }
  const appEmail = String(applicant.email || '').trim().toLowerCase();
  const refEmail = String(referrer.email || '').trim().toLowerCase();
  if (appEmail && refEmail && appEmail === refEmail) {
    return { blocked: true, reasonKey: 'SAME_EMAIL' };
  }
  const appMobile = normalizeBdMobileNumber(String(applicant.mobile || ''));
  const refMobiles = collectUserNormalizedMobiles(referrer);
  if (appMobile && refMobiles.has(appMobile)) {
    return { blocked: true, reasonKey: 'SAME_MOBILE' };
  }
  const appDev = String(applicant.deviceId || '').trim();
  const refDev = String(referrer.signupDeviceId || '').trim();
  if (appDev && refDev && appDev.length >= 8 && appDev === refDev) {
    return { blocked: true, reasonKey: 'SAME_DEVICE' };
  }
  return { blocked: false, reasonKey: null };
}

export function isOwnOrderForUpline(order: any, upline: any): boolean {
  if (!order || !upline) return false;
  const uplineUid = String(upline.uid || '').trim();
  if (!uplineUid) return false;
  if (String(order.customerUid || '').trim() === uplineUid) return true;
  if (String(order.resellerUid || '').trim() === uplineUid) return true;
  if (String(order.sellerUid || '').trim() === uplineUid && String(order.orderType || '').toUpperCase() === 'MARKETPLACE') {
    return true;
  }
  const orderEmail = String(order.customerEmail || '').trim().toLowerCase();
  const uplineEmail = String(upline.email || '').trim().toLowerCase();
  if (orderEmail && uplineEmail && orderEmail === uplineEmail) return true;
  const orderPhone = normalizeBdMobileNumber(String(order.customerPhone || ''));
  if (orderPhone) {
    const uplinePhones = collectUserNormalizedMobiles(upline);
    if (uplinePhones.has(orderPhone)) return true;
  }
  return false;
}

export interface PassiveIncomeTeamMemberSafe {
  uid: string;
  level: 1 | 2 | 3 | 4;
  shopName: string;
  role: 'seller' | 'reseller';
  joinedAt: string;
  deliveredOrdersCount: number;
  status: string;
}

export function resolveUplineChainForUser(
  startOwnerUid: string,
  usersByUid: Map<string, any>
): Array<{ level: 1 | 2 | 3 | 4; user: any }> {
  const chain: Array<{ level: 1 | 2 | 3 | 4; user: any }> = [];
  const visited = new Set<string>([String(startOwnerUid || '').trim()]);
  let current = usersByUid.get(String(startOwnerUid || '').trim());
  for (let lvl = 1; lvl <= 4; lvl++) {
    if (!current) break;
    const nextUid = String(current.referredByUid || '').trim();
    if (!nextUid || visited.has(nextUid)) break;
    const upline = usersByUid.get(nextUid);
    if (!upline) break;
    visited.add(nextUid);
    chain.push({ level: lvl as 1 | 2 | 3 | 4, user: upline });
    current = upline;
  }
  return chain;
}

export function buildFourLevelTeamTree(params: {
  rootUid: string;
  allUsers: any[];
  allStores: any[];
  allOrders: any[];
  referenceDate?: Date;
}): {
  levels: Record<1 | 2 | 3 | 4, PassiveIncomeTeamMemberSafe[]>;
  levelCounts: Record<1 | 2 | 3 | 4, number>;
  totalTeamMembers: number;
  teamDeliveredOrdersToday: number;
  teamDeliveredOrdersMonth: number;
  teamDeliveredOrdersTotal: number;
} {
  const rootUid = String(params.rootUid || '').trim();
  const ref = params.referenceDate || new Date();
  const todayKey = toDhakaDateKey(ref);
  const monthPrefix = todayKey.slice(0, 7);

  const storeNameByOwner = new Map<string, string>();
  for (const st of params.allStores || []) {
    if (st?.ownerUid && !storeNameByOwner.has(st.ownerUid)) {
      storeNameByOwner.set(st.ownerUid, String(st.nameBn || st.name || '').trim());
    }
  }

  const childrenByReferrer = new Map<string, any[]>();
  for (const u of params.allUsers || []) {
    const parentUid = String(u?.referredByUid || '').trim();
    if (!parentUid) continue;
    const list = childrenByReferrer.get(parentUid) || [];
    list.push(u);
    childrenByReferrer.set(parentUid, list);
  }

  const deliveredByUid = new Map<string, { total: number; today: number; month: number }>();
  for (const ord of params.allOrders || []) {
    if (normalizeOrderStatusKey(ord?.orderStatus) !== 'DELIVERED') continue;
    const dayKey = toDhakaDateKey(ord?.deliveredAt || ord?.updatedAt || ord?.createdAt);
    const ownerSet = new Set<string>();
    if (ord?.resellerUid) ownerSet.add(String(ord.resellerUid));
    if (String(ord?.orderType || '').toUpperCase() === 'MARKETPLACE' && ord?.sellerUid) {
      ownerSet.add(String(ord.sellerUid));
    }
    for (const oUid of ownerSet) {
      const cur = deliveredByUid.get(oUid) || { total: 0, today: 0, month: 0 };
      cur.total += 1;
      if (dayKey === todayKey) cur.today += 1;
      if (dayKey && dayKey.startsWith(monthPrefix)) cur.month += 1;
      deliveredByUid.set(oUid, cur);
    }
  }

  const visited = new Set<string>([rootUid]);
  const levels: Record<1 | 2 | 3 | 4, PassiveIncomeTeamMemberSafe[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
  };

  let teamDeliveredOrdersToday = 0;
  let teamDeliveredOrdersMonth = 0;
  let teamDeliveredOrdersTotal = 0;

  let frontier: string[] = [rootUid];
  for (let lvl = 1; lvl <= 4; lvl++) {
    const nextFrontier: string[] = [];
    for (const parentUid of frontier) {
      const kids = childrenByReferrer.get(parentUid) || [];
      for (const kid of kids) {
        const kidUid = String(kid?.uid || '').trim();
        if (!kidUid || visited.has(kidUid)) continue;
        visited.add(kidUid);
        nextFrontier.push(kidUid);

        const dStats = deliveredByUid.get(kidUid) || { total: 0, today: 0, month: 0 };
        teamDeliveredOrdersTotal += dStats.total;
        teamDeliveredOrdersToday += dStats.today;
        teamDeliveredOrdersMonth += dStats.month;

        const safeShop =
          storeNameByOwner.get(kidUid) ||
          String(kid?.resellerStoreName || kid?.sellerStoreName || kid?.businessName || 'Zavora Partner').trim();

        levels[lvl as 1 | 2 | 3 | 4].push({
          uid: kidUid,
          level: lvl as 1 | 2 | 3 | 4,
          shopName: safeShop,
          role: normalizeAppRole(kid?.role) === 'seller' ? 'seller' : 'reseller',
          joinedAt: kid?.referredAt
            ? new Date(kid.referredAt).toISOString()
            : kid?.createdAt
            ? new Date(kid.createdAt).toISOString()
            : new Date().toISOString(),
          deliveredOrdersCount: dStats.total,
          status: String(kid?.accountStatus || 'PENDING').toUpperCase(),
        });
      }
    }
    frontier = nextFrontier;
  }

  return {
    levels,
    levelCounts: {
      1: levels[1].length,
      2: levels[2].length,
      3: levels[3].length,
      4: levels[4].length,
    },
    totalTeamMembers: levels[1].length + levels[2].length + levels[3].length + levels[4].length,
    teamDeliveredOrdersToday,
    teamDeliveredOrdersMonth,
    teamDeliveredOrdersTotal,
  };
}

// ============================================================================
// PROMPT 12: SERVICES, SUPPORT TICKETS, GUIDELINES, LEARNING, CUSTOM PRINT,
// UTILITY RECHARGE/BILL PAY & FREELANCING MARKETPLACE HELPERS
// ============================================================================

export const SUPPORT_TICKET_SUBJECTS = [
  'অর্ডার',
  'পেমেন্ট',
  'ওয়ালেট',
  'প্রোডাক্ট',
  'অন্যান্য',
] as const;

export function getSupportTicketStatusLabelBn(status: string | null | undefined): string {
  const s = String(status || 'OPEN').trim().toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 'বন্ধ';
  if (s === 'ANSWERED' || s === 'IN_REVIEW') return 'উত্তর পেয়েছেন';
  return 'খোলা';
}

export interface SupportContactsConfig {
  hotline: string;
  whatsapp: string;
  telegram: string;
  facebook: string;
  email: string;
}

export const DEFAULT_SUPPORT_CONTACTS: SupportContactsConfig = {
  hotline: '',
  whatsapp: '',
  telegram: '',
  facebook: '',
  email: '',
};

export function sanitizeSupportContacts(raw: any): SupportContactsConfig {
  const cleanStr = (v: any, max = 200) => String(v || '').trim().slice(0, max);
  return {
    hotline: cleanStr(raw?.hotline, 60),
    whatsapp: cleanStr(raw?.whatsapp, 80),
    telegram: cleanStr(raw?.telegram, 200),
    facebook: cleanStr(raw?.facebook, 200),
    email: cleanStr(raw?.email, 120),
  };
}

export const GUIDELINE_CATEGORIES = [
  { key: 'HOW_TO_SELL', labelBn: 'কীভাবে বিক্রি করবেন' },
  { key: 'DELIVERY_RULES', labelBn: 'ডেলিভারি নিয়ম' },
  { key: 'RETURN_RULES', labelBn: 'রিটার্ন নিয়ম' },
  { key: 'PROFIT_TIPS', labelBn: 'লাভ বাড়ানোর টিপস' },
  { key: 'GENERAL', labelBn: 'সাধারণ নির্দেশনা' },
] as const;

export function getGuidelineCategoryLabelBn(key: string | null | undefined): string {
  const k = String(key || '').toUpperCase();
  return GUIDELINE_CATEGORIES.find((c) => c.key === k)?.labelBn || 'সাধারণ নির্দেশনা';
}

export const LEARNING_CATEGORIES = [
  'সেলস',
  'মার্কেটিং',
  'অর্ডার ম্যানেজমেন্ট',
  'ভিডিও',
  'অন্যান্য',
] as const;

export const CUSTOM_PRINT_PRODUCT_TYPES = [
  { key: 'TSHIRT', labelBn: 'টি-শার্ট' },
  { key: 'MUG', labelBn: 'মগ' },
  { key: 'CAP', labelBn: 'ক্যাপ' },
  { key: 'BAG', labelBn: 'ব্যাগ' },
] as const;

export type CustomPrintProductTypeKey = 'TSHIRT' | 'MUG' | 'CAP' | 'BAG';

export interface CustomPrintPricesConfig {
  advanceDeliveryBdt: number;
  prices: Record<CustomPrintProductTypeKey, number>;
}

export const DEFAULT_CUSTOM_PRINT_PRICES: CustomPrintPricesConfig = {
  advanceDeliveryBdt: 0,
  prices: {
    TSHIRT: 0,
    MUG: 0,
    CAP: 0,
    BAG: 0,
  },
};

export function sanitizeCustomPrintPrices(raw: any): CustomPrintPricesConfig {
  const num = (v: any, max = 100000) => {
    const n = Math.round(Number(v || 0));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  };
  const p = raw?.prices || {};
  return {
    advanceDeliveryBdt: num(raw?.advanceDeliveryBdt, 5000),
    prices: {
      TSHIRT: num(p.TSHIRT),
      MUG: num(p.MUG),
      CAP: num(p.CAP),
      BAG: num(p.BAG),
    },
  };
}

export function isCustomPrintConfigured(cfg: CustomPrintPricesConfig | null | undefined): boolean {
  if (!cfg?.prices) return false;
  return (
    Number(cfg.prices.TSHIRT || 0) > 0 ||
    Number(cfg.prices.MUG || 0) > 0 ||
    Number(cfg.prices.CAP || 0) > 0 ||
    Number(cfg.prices.BAG || 0) > 0
  );
}

export function getCustomPrintTypeLabelBn(type: string | null | undefined): string {
  const k = String(type || '').toUpperCase();
  return CUSTOM_PRINT_PRODUCT_TYPES.find((t) => t.key === k)?.labelBn || String(type || '');
}

export function getCustomPrintStatusLabelBn(status: string | null | undefined): string {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'PRINTING') return 'প্রিন্ট হচ্ছে';
  if (s === 'COURIER') return 'কুরিয়ারে';
  if (s === 'DELIVERED') return 'ডেলিভারি';
  if (s === 'CANCELLED') return 'বাতিল';
  return 'অপেক্ষমাণ';
}

export const MOBILE_OPERATORS = [
  'Grameenphone',
  'Banglalink',
  'Robi',
  'Airtel',
  'Teletalk',
] as const;

export const BILL_PAY_TYPES = [
  { key: 'ELECTRICITY', labelBn: 'বিদ্যুৎ (Electricity)' },
  { key: 'GAS', labelBn: 'গ্যাস (Gas)' },
  { key: 'WATER', labelBn: 'পানি (Water)' },
  { key: 'INTERNET', labelBn: 'ইন্টারনেট (Internet)' },
  { key: 'TV', labelBn: 'টিভি (TV)' },
  { key: 'OTHER', labelBn: 'অন্যান্য' },
] as const;

export interface UtilityRechargePublicConfig {
  providerName: string;
  apiBaseUrl: string;
  rechargeCommissionRatePct: number;
  billPayCommissionRatePct: number;
  hasApiKey: boolean;
  apiKeyMasked: string;
}

export function maskSecretApiKey(key: string | null | undefined): string {
  const k = String(key || '').trim();
  if (!k) return '';
  if (k.length <= 6) return '••••••';
  return `${k.slice(0, 3)}••••••${k.slice(-3)}`;
}

export const FREELANCE_CATEGORIES = [
  'ডিজাইন',
  'মার্কেটিং',
  'ওয়েবসাইট',
  'ভিডিও',
  'অন্যান্য',
] as const;

export function getFreelanceApprovalLabelBn(status: string | null | undefined): string {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'APPROVED') return 'অনুমোদিত';
  if (s === 'REJECTED') return 'বাতিল';
  return 'অপেক্ষমাণ';
}

export function getFreelanceOrderStatusLabelBn(status: string | null | undefined): string {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'IN_PROGRESS') return 'চলমান';
  if (s === 'DELIVERED') return 'ডেলিভারি হয়েছে';
  if (s === 'COMPLETED') return 'সম্পন্ন';
  if (s === 'CANCELLED') return 'বাতিল';
  return 'অপেক্ষমাণ';
}


