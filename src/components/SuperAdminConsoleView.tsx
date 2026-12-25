import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getRoleToken, setRoleToken, clearRoleToken } from '../utils/roleSession';
import {
  Truck,
  Building2,
  ShieldCheck,
  Users,
  Store,
  Package,
  Layers,
  Globe,
  Link2,
  KeyRound,
  CreditCard,
  Sliders,
  ShoppingBag,
  Landmark,
  ArrowUpRight,
  Bell,
  BarChart3,
  UserCog,
  FileSpreadsheet,
  Settings,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Lock,
  Unlock,
  Eye,
  Edit3,
  Pencil,
  PhoneCall,
  MessageCircle,
  Plus,
  ExternalLink,
  Copy,
  MapPin,
  ShieldAlert,
  Sparkles,
  Download,
  Printer,
  ArrowLeft,
  Filter,
  Trophy,
  Clock,
  FileText,
  LogIn,
  LogOut,
  UserPlus,
  Ban,
  HelpCircle,
  Activity,
  ChevronRight,
  ChevronLeft,
  Menu,
  Moon,
  X,
  Tag,
  Palette,
  Video,
  LayoutGrid,
  List,
  Crown,
  Medal,
  Award,
  ChevronDown,
  ChevronUp,
  Calendar,
  Trash2,
  UserCheck,
  TrendingUp,
} from 'lucide-react';
import { LanguageCode, getTranslation } from '../locales/translations';
import {
  formatBdt,
  AdminPermissionKey,
  ALL_ADMIN_PERMISSIONS,
  resolveStaffFeaturePermissions,
  hasAdminTabAccess,
  LeaderboardSortField,
  buildCategoryHierarchy,
  DEFAULT_MARKETPLACE_FOOTER_CMS,
  sanitizeMarketplaceFooterCms,
  MarketplaceFooterCmsConfig,
  MarketplacePolicyDocument,
  ALL_THEME_DESIGN_MODULES,
  DEFAULT_THEME_DESIGN_PERMISSION_POLICY,
  sanitizeThemeDesignPermissionPolicy,
  resolveResellerThemeDesignPermissions,
  ThemeDesignPermissionPolicy,
  ThemeDesignModuleKey,
  TutorialItem,
  DEFAULT_DEMO_TUTORIALS,
  loadSyncedTutorials,
  saveSyncedTutorials,
  CategoryDisplayStyle,
  CATEGORY_DISPLAY_STYLE_OPTIONS,
  loadCategoryDisplayStyle,
  saveCategoryDisplayStyle,
  loadMarketplaceDesignLocal,
  saveMarketplaceDesignLocal,
  AuditLogRetentionPolicy,
  DEFAULT_AUDIT_LOG_RETENTION_POLICY,
  sanitizeAuditLogRetentionPolicy,
  computeAuditLogStorageStats,
  normalizeAppRole,
  getRoleBadgeBn,
} from '../utils/businessRules';
import { AdminServicesHubSection } from './AdminServicesHubSection';
import AdminDealerManagementView from './AdminDealerManagementView';
import AdminSupplierManagementView from './AdminSupplierManagementView';
import { AdminTutorialManagementView } from './AdminTutorialManagementView';
import { ProductPerformanceDashboardView } from './ProductPerformanceDashboardView';
import { LossDamageSubTabKey } from '../types/lossDamage';
import { ProductVisual } from './ProductVisual';
import { AdminMarketplaceControlPanel } from './AdminMarketplaceControlPanel';
import { AdminResellerPerformanceCenterView } from './AdminResellerPerformanceCenterView';
import { AdminCustomerPerformancePageView } from './AdminCustomerPerformancePageView';
import { ZavoraLogo } from './ZavoraLogo';
import {
  loadTrackOrderAdminPolicyLocal,
  saveTrackOrderAdminPolicyLocal,
  sanitizeTrackOrderAdminPolicy,
  TrackOrderAdminPermissionPolicy,
  TrackOrderPermissionFlags,
} from '../utils/trackOrderPermissions';
import { AdminBrandPoliciesCleanupView } from './AdminBrandPoliciesCleanupView';
import { XadikFooterCredit } from './XadikFooterCredit';
import {
  ADMIN_TAB_LABELS_BN,
  parseAdminTabFromPath,
  getAdminTabPath,
} from './admin/adminNavConfig';
import { AdminDashboardOverview } from './admin/AdminDashboardOverview';
import { AdminAnalyticsView } from './admin/AdminAnalyticsView';
import { AdminUsersView } from './admin/AdminUsersView';
import { AdminApplicationsView } from './admin/AdminApplicationsView';
import { AdminVendorsManagementView } from './admin/AdminVendorsManagementView';
import { AdminPerformanceView } from './admin/AdminPerformanceView';
import { AdminStoresView } from './admin/AdminStoresView';
import { AdminProductsView } from './admin/AdminProductsView';
import { AdminMarketplaceListingsView } from './admin/AdminMarketplaceListingsView';
import { AdminCategoriesCatalogView } from './admin/AdminCategoriesCatalogView';
import { AdminOrdersView } from './admin/AdminOrdersView';
import { AdminRefundsDisputesView } from './admin/AdminRefundsDisputesView';
import { AdminWithdrawalsView } from './admin/AdminWithdrawalsView';
import { AdminPassiveIncomeRebuildView } from './admin/AdminPassiveIncomeRebuildView';
import { AdminPackagesCommissionView } from './admin/AdminPackagesCommissionView';
import { AdminSupportRebuildView } from './admin/AdminSupportRebuildView';
import { AdminIntegrationsHubView } from './admin/AdminIntegrationsHubView';
import { AdminThemesCatalogView } from './admin/AdminThemesCatalogView';
import { AdminThemePermissionsView } from './admin/AdminThemePermissionsView';
import { AdminCustomDomainsRebuildView } from './admin/AdminCustomDomainsRebuildView';
import { AdminMarketplaceDesignRebuildView } from './admin/AdminMarketplaceDesignRebuildView';
import { AdminPermissionRequestsView } from './admin/AdminPermissionRequestsView';
import { AdminSystemHealthRebuildView } from './admin/AdminSystemHealthRebuildView';
import { AdminStaffRebuildView } from './admin/AdminStaffRebuildView';
import { AdminAuditLogsRebuildView } from './admin/AdminAuditLogsRebuildView';
import { AdminSettingsSecurityView } from './admin/AdminSettingsSecurityView';

interface SuperAdminConsoleViewProps {
  lang: LanguageCode;
  token: string;
  onOpenStorefront: (slug: string) => void;
  onSwitchToken?: (newToken: string, newUser: any) => void;
  onToggleLang?: () => void;
  onSwitchToResellerWorkspace?: () => void;
  onLogout?: () => void;
}

type AdminModuleTab =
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

export const SuperAdminConsoleView: React.FC<SuperAdminConsoleViewProps> = ({
  lang,
  token,
  onOpenStorefront,
  onSwitchToken,
  onToggleLang,
  onSwitchToResellerWorkspace,
  onLogout,
}) => {
  const t = getTranslation(lang);
  const [activeToken, setActiveToken] = useState<string>(
    () => token || getRoleToken('admin') || ''
  );
  const [adminPerformanceProduct, setAdminPerformanceProduct] = useState<{
    id: number | string;
    catalogType: 'RESELLER' | 'MARKETPLACE';
  } | null>(() => {
    const match = window.location.pathname.match(/^\/admin\/products\/([^/]+)\/performance/);
    if (!match) return null;
    const rawId = match[1];
    return {
      id: rawId,
      catalogType: rawId.toLowerCase().startsWith('cat-') ? 'MARKETPLACE' : 'RESELLER',
    };
  });
  const [selectedResellerPerfUid, setSelectedResellerPerfUid] = useState<string | null>(() => {
    const match = window.location.pathname.match(/^\/admin\/resellers\/([^/]+)\/performance/);
    return match ? decodeURIComponent(match[1]) : null;
  });
  const [activeTab, setActiveTab] = useState<AdminModuleTab>(() =>
    parseAdminTabFromPath(window.location.pathname)
  );
  const [adminLossDamageSubTab, setAdminLossDamageSubTab] =
    useState<LossDamageSubTabKey>('lossDamageOverview');

  const handleSelectResellerPerfUid = useCallback((uid: string | null) => {
    setSelectedResellerPerfUid(uid);
    const targetPath = uid
      ? `/admin/resellers/${encodeURIComponent(uid)}/performance`
      : '/admin/reseller-performance';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdminProductPerformance = (
    id: number | string,
    catalogType: 'RESELLER' | 'MARKETPLACE' = 'RESELLER'
  ) => {
    setAdminPerformanceProduct({ id, catalogType });
    setActiveTab('PRODUCTS');
    const urlId = catalogType === 'MARKETPLACE' ? `cat-${id}` : String(id);
    const targetPath = `/admin/products/${encodeURIComponent(urlId)}/performance`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeAdminProductPerformance = () => {
    setAdminPerformanceProduct(null);
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
  };

  const handleSelectAdminTab = useCallback((tab: AdminModuleTab) => {
    setAdminPerformanceProduct(null);
    setSelectedCustomerForReport(null);
    setSelectedResellerPerfUid(null);
    setActiveTab(tab);
    const targetPath = getAdminTabPath(tab);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setMobileMenuOpen(false);
    setNotifDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextTab = parseAdminTabFromPath(window.location.pathname);
      setActiveTab(nextTab);
      const prodMatch = window.location.pathname.match(/^\/admin\/products\/([^/]+)\/performance/);
      if (!prodMatch) setAdminPerformanceProduct(null);
      const resMatch = window.location.pathname.match(/^\/admin\/resellers\/([^/]+)\/performance/);
      setSelectedResellerPerfUid(resMatch ? decodeURIComponent(resMatch[1]) : null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setGlobalSearchOpen(false);
        setNotifDrawerOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Separate Admin Portal Login state (for staff role switching or unauthenticated access)
  const [showStaffSwitcherModal, setShowStaffSwitcherModal] = useState(false);
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [adminLoginBusy, setAdminLoginBusy] = useState(false);

  // Section 3: Reseller Application Review & Plan Assignment Modal State
  const [selectedResellerForReview, setSelectedResellerForReview] = useState<any | null>(null);
  const [selectedResellerForView, setSelectedResellerForView] = useState<any | null>(null);
  const [selectedResellerForEditPlan, setSelectedResellerForEditPlan] = useState<any | null>(null);
  const [editPlanId, setEditPlanId] = useState('');
  const [editPlanPriceBdt, setEditPlanPriceBdt] = useState('');
  const [editPlanExpiry, setEditPlanExpiry] = useState('');
  const [editAccountStatus, setEditAccountStatus] = useState('APPROVED');
  const [editInternalNotes, setEditInternalNotes] = useState('');
  const [editNotificationMsg, setEditNotificationMsg] = useState('');

  const [resellerReviewNotes, setResellerReviewNotes] = useState('');
  const [resellerNotificationMsg, setResellerNotificationMsg] = useState('');
  const [resellerAssignPlanId, setResellerAssignPlanId] = useState('');
  const [resellerPlanExpiry, setResellerPlanExpiry] = useState('');
  const [resellerFilterStatus, setResellerFilterStatus] = useState<string>('ALL');
  const [resellerSearchQuery, setResellerSearchQuery] = useState('');
  const [sellerAppsList, setSellerAppsList] = useState<any[]>([]);
  const [sellerAppsLoading, setSellerAppsLoading] = useState(false);
  const [sellerAppsFilter, setSellerAppsFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  >('ALL');
  const [sellerAppsSearch, setSellerAppsSearch] = useState('');
  const [sellerConfirmModal, setSellerConfirmModal] = useState<{
    action: 'approve' | 'reject' | 'suspend' | 'reactivate';
    app: any;
  } | null>(null);
  const [sellerActionBusy, setSellerActionBusy] = useState(false);

  const [resellerAppsList, setResellerAppsList] = useState<any[]>([]);
  const [resellerAppsLoading, setResellerAppsLoading] = useState(false);
  const [resellerAppsFilter, setResellerAppsFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  >('ALL');
  const [resellerAppsSearch, setResellerAppsSearch] = useState('');
  const [resellerConfirmModal, setResellerConfirmModal] = useState<{
    action: 'approve' | 'reject' | 'suspend' | 'reactivate';
    app: any;
  } | null>(null);
  const [resellerActionBusy, setResellerActionBusy] = useState(false);

  const getWhatsAppUrl = useCallback((phone?: string, name?: string) => {
    if (!phone) return '#';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const formattedPhone = cleanPhone.startsWith('88') ? cleanPhone : `88${cleanPhone}`;
    const msg = encodeURIComponent(
      `السلام عليكم ${name || ''}, Zavora Express Admin Governance Team-এর পক্ষ থেকে যোগাযোগ করা হচ্ছে।`
    );
    return `https://wa.me/${formattedPhone}?text=${msg}`;
  }, []);

  // Section 4: Global Reseller Order Observation & Read-Only Gate State
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderFilterReseller, setOrderFilterReseller] = useState('ALL');
  const [orderFilterStore, setOrderFilterStore] = useState('ALL');
  const [orderFilterPayment, setOrderFilterPayment] = useState('ALL');
  const [orderFilterFulfillment, setOrderFilterFulfillment] = useState('ALL');
  const [orderFilterDateRange, setOrderFilterDateRange] = useState<'ALL' | '7D' | '30D' | '90D'>('ALL');
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<any | null>(null);
  const [orderWorkflowMode, setOrderWorkflowMode] = useState<'READ_ONLY' | 'PRIVILEGED_OVERRIDE'>('READ_ONLY');
  const [orderMutationType, setOrderMutationType] = useState<
    'CHANGE_STATUS' | 'CANCEL_ORDER' | 'ISSUE_REFUND' | 'EDIT_CUSTOMER'
  >('CHANGE_STATUS');
  const [orderAuditReason, setOrderAuditReason] = useState('');
  const [orderNextStatus, setOrderNextStatus] = useState('PROCESSING');
  const [orderRefundAmount, setOrderRefundAmount] = useState('');
  const [orderEditCustomerName, setOrderEditCustomerName] = useState('');
  const [orderEditCustomerPhone, setOrderEditCustomerPhone] = useState('');
  const [orderEditShippingAddress, setOrderEditShippingAddress] = useState('');
  const [selectedIpForMap, setSelectedIpForMap] = useState<any | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [resellerReportTab, setResellerReportTab] = useState<
    'OVERVIEW' | 'ORDERS' | 'PRODUCTS' | 'ACTIVITIES'
  >('OVERVIEW');
  const [selectedCustomerForReport, setSelectedCustomerForReport] = useState<any | null>(null);
  const [customerAddedRecords, setCustomerAddedRecords] = useState<
    Record<
      string,
      {
        notes: string;
        addedInfo: string;
        tags: string[];
        updatedAt: string;
      }
    >
  >(() => {
    try {
      const saved = localStorage.getItem('kenax_admin_customer_records_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const [customerNoteInput, setCustomerNoteInput] = useState('');
  const [customerAddedInfoInput, setCustomerAddedInfoInput] = useState('');

  const handleCopyOrderId = useCallback(
    (orderNumber: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (!orderNumber) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(orderNumber).catch(() => {});
      }
      setCopiedOrderId(orderNumber);
      setTimeout(() => {
        setCopiedOrderId((prev) => (prev === orderNumber ? null : prev));
      }, 2000);
      setActionFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? `অর্ডার আইডি #${orderNumber} কপি করা হয়েছে!`
            : `Order ID #${orderNumber} copied to clipboard!`,
      });
    },
    [lang]
  );

  const resolveOrderItemDetails = useCallback(
    (item: any) => {
      const resellerCatalog = data?.resellerProducts || [];
      const mpCatalog = data?.marketplaceProducts || [];
      const matchedResellerProd = resellerCatalog.find(
        (p: any) =>
          (item.productId && String(p.id) === String(item.productId)) ||
          (item.id && String(p.id) === String(item.id)) ||
          (item.sku && p.sku && String(p.sku).toLowerCase() === String(item.sku).toLowerCase()) ||
          (item.title && p.title && String(p.title).toLowerCase() === String(item.title).toLowerCase())
      );
      const matchedMpProd = mpCatalog.find(
        (p: any) =>
          (item.marketplaceProductId && String(p.id) === String(item.marketplaceProductId)) ||
          (item.productId && String(p.id) === String(item.productId)) ||
          (item.sku && p.sku && String(p.sku).toLowerCase() === String(item.sku).toLowerCase()) ||
          (item.title && p.title && String(p.title).toLowerCase() === String(item.title).toLowerCase())
      );
      const title =
        item.title ||
        item.name ||
        item.productName ||
        matchedResellerProd?.title ||
        matchedMpProd?.title ||
        'Ordered Product';
      const sku = item.sku || matchedResellerProd?.sku || matchedMpProd?.sku || '';
      const variant = item.variant || item.size || item.color || '';
      const quantity = Number(item.quantity || 1);
      const unitPrice = Number(
        item.unitSellingPriceBdt ??
          item.unitPrice ??
          item.price ??
          matchedResellerProd?.sellingPriceBdt ??
          matchedMpProd?.suggestedRetailBdt ??
          0
      );
      const imageUrl =
        item.imageUrl ||
        item.image ||
        item.thumbnail ||
        matchedResellerProd?.imageUrl ||
        matchedMpProd?.imageUrl ||
        '';
      const category =
        item.category || matchedResellerProd?.category || matchedMpProd?.category || 'Apparel';
      return {
        title,
        sku,
        variant,
        quantity,
        unitPrice,
        imageUrl,
        category,
        ownershipType: item.ownershipType || matchedResellerProd?.ownershipType || 'RESELLER_OWNED',
      };
    },
    [data?.resellerProducts, data?.marketplaceProducts]
  );

  const openResellerReportModal = useCallback(
    (resellerOrUid: any, fallbackStoreSlug?: string, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      const users = data?.users || [];
      const stores = data?.stores || [];
      let resolvedUser =
        typeof resellerOrUid === 'object' && resellerOrUid !== null
          ? users.find((u: any) => u.uid === (resellerOrUid.uid || resellerOrUid.resellerUid)) ||
            resellerOrUid
          : users.find((u: any) => u.uid === resellerOrUid);

      const targetUid =
        resolvedUser?.uid ||
        resolvedUser?.resellerUid ||
        (typeof resellerOrUid === 'string' ? resellerOrUid : '');
      const matchedStore = stores.find(
        (s: any) =>
          s.ownerUid === targetUid ||
          s.resellerUid === targetUid ||
          (fallbackStoreSlug && s.slug === fallbackStoreSlug) ||
          (resolvedUser?.storeSlug && s.slug === resolvedUser.storeSlug)
      );

      if (!resolvedUser) {
        resolvedUser = {
          uid: targetUid || 'usr_reseller',
          fullName: matchedStore?.name || targetUid || 'Reseller Partner',
          businessName: matchedStore?.name || 'Reseller Storefront',
          storeName: matchedStore?.name || 'Reseller Storefront',
          storeSlug: fallbackStoreSlug || matchedStore?.slug || 'main',
          email: matchedStore?.contactEmail || 'support@zavoraexpress.com',
          phone: matchedStore?.contactPhone || '+8801711000000',
          accountStatus: 'APPROVED',
          planId: 'plan_pro',
          walletBalanceBdt: 0,
          pendingSettlementBdt: 0,
        };
      } else if (!resolvedUser.storeSlug && (fallbackStoreSlug || matchedStore?.slug)) {
        resolvedUser = {
          ...resolvedUser,
          storeSlug: fallbackStoreSlug || matchedStore?.slug,
          storeName: resolvedUser.storeName || matchedStore?.name,
        };
      }

      const finalUid =
        resolvedUser?.uid ||
        targetUid ||
        matchedStore?.ownerUid ||
        matchedStore?.resellerUid ||
        fallbackStoreSlug ||
        'usr_reseller_1';

      setAdminPerformanceProduct(null);
      setSelectedResellerForView(null);
      setActiveTab('RESELLER_PERFORMANCE');
      handleSelectResellerPerfUid(String(finalUid));
    },
    [data?.users, data?.stores, handleSelectResellerPerfUid]
  );

  const getCustomerRecordKey = useCallback((phone?: string, name?: string) => {
    const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.length >= 6) return `tel_${cleanPhone.slice(-11)}`;
    return `name_${(name || 'guest').trim().toLowerCase()}`;
  }, []);

  const openCustomerPerformanceModal = useCallback(
    (ord: any, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (!ord) return;
      const key = getCustomerRecordKey(ord.customerPhone, ord.customerName);
      const existingRec = customerAddedRecords[key];
      setCustomerNoteInput(
        existingRec?.notes ??
          ord.customerNote ??
          'নিয়মিত কাস্টমার — ডেলিভারির পূর্বে ফোনে কনফার্ম করে পাঠানো ভালো।'
      );
      setCustomerAddedInfoInput(
        existingRec?.addedInfo ??
          `প্রাথমিক স্টোর: /store/${ord.storeSlug || 'main'} • পেমেন্ট মেথড: ${ord.paymentStatus === 'PAID' ? 'Digital Pre-paid' : 'Cash on Delivery (COD)'}`
      );
      setSelectedCustomerForReport(ord);
      setActiveTab('ORDERS');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [customerAddedRecords, getCustomerRecordKey]
  );

  const handleSaveCustomerAddedRecord = useCallback(
    (key: string, notes: string, addedInfo: string, tags: string[]) => {
      setCustomerAddedRecords((prev) => {
        const next = {
          ...prev,
          [key]: {
            notes,
            addedInfo,
            tags,
            updatedAt: new Date().toISOString(),
          },
        };
        try {
          localStorage.setItem('kenax_admin_customer_records_v1', JSON.stringify(next));
        } catch {}
        return next;
      });
      setActionFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'কাস্টমারের অ্যাড করা তথ্য ও নোট সংরক্ষণ করা হয়েছে!'
            : 'Customer performance notes and added details saved!',
      });
    },
    [lang]
  );

  // Section 5: Reseller Sales Leaderboard State
  const [leaderboardSortBy, setLeaderboardSortBy] = useState<LeaderboardSortField>('completedSalesBdt');
  const [leaderboardPlanFilter, setLeaderboardPlanFilter] = useState('ALL');
  const [leaderboardStatusFilter, setLeaderboardStatusFilter] = useState('ALL');
  const [leaderboardDateRange, setLeaderboardDateRange] = useState<'ALL' | '7D' | '30D' | '90D'>('ALL');
  const [selectedLeaderboardProfile, setSelectedLeaderboardProfile] = useState<any | null>(null);

  // Store Governance State
  const [storeViewMode, setStoreViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  const [storeSearchQuery, setStoreSearchQuery] = useState('');
  const [storeStatusFilter, setStoreStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'SUSPENDED'>('ALL');

  // Redesigned Control Center Shell & Overview Filter State
  const [adminDateRange, setAdminDateRange] = useState<'TODAY' | '7D' | '30D' | '90D' | 'CUSTOM'>('30D');
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString());
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [expandedNavGroups, setExpandedNavGroups] = useState<Record<string, boolean>>({
    overview: true,
    vendors: true,
    catalog: true,
    orders: true,
    money: true,
    support: true,
    design: true,
    system: true,
  });

  // Reseller Products Audit State
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DUPLICATE_FLAGGED' | 'SUSPENDED'>('ALL');

  // Section 6: Subscription Plan Creation / Edit State
  const [newPlanNameEn, setNewPlanNameEn] = useState('');
  const [newPlanNameBn, setNewPlanNameBn] = useState('');
  const [newPlanMonthlyBdt, setNewPlanMonthlyBdt] = useState('1490');
  const [newPlanMaxOwn, setNewPlanMaxOwn] = useState('100');
  const [newPlanMaxImported, setNewPlanMaxImported] = useState('75');
  const [newPlanCommission, setNewPlanCommission] = useState('4');
  const [newPlanGraceDays, setNewPlanGraceDays] = useState('7');
  const [newPlanCustomDomain, setNewPlanCustomDomain] = useState(true);

  // Section 7: Feature Entitlement Simulator & Override State
  const [simFeatureKey, setSimFeatureKey] = useState('marketplace_product_import');
  const [simUserUid, setSimUserUid] = useState('usr_reseller_dhaka');
  const [overrideTargetFeature, setOverrideTargetFeature] = useState('custom_domain');
  const [overrideTargetUid, setOverrideTargetUid] = useState('usr_reseller_dhaka');
  const [overrideTargetStoreSlug, setOverrideTargetStoreSlug] = useState('');
  const [overrideGrantValue, setOverrideGrantValue] = useState<'GRANT' | 'REVOKE' | 'CLEAR'>('GRANT');

  // Section 9: External Brand, Source & Marketplace Catalog Forms
  const [brandName, setBrandName] = useState('');
  const [brandWebsite, setBrandWebsite] = useState('');
  const [brandMargin, setBrandMargin] = useState('20');
  const [brandApprovalPolicy, setBrandApprovalPolicy] = useState('MANUAL_ADMIN_APPROVAL');

  const [sourceBrandId, setSourceBrandId] = useState('1');
  const [sourceDisplayName, setSourceDisplayName] = useState('');
  const [sourceBaseUrl, setSourceBaseUrl] = useState('');
  const [sourceIntegrationType, setSourceIntegrationType] = useState('AUTHENTICATED_API');
  const [sourceAuthMethod, setSourceAuthMethod] = useState('BEARER_TOKEN');
  const [sourceSecretToken, setSourceSecretToken] = useState('');
  const [sourceSyncSchedule, setSourceSyncSchedule] = useState('EVERY_6_HOURS');
  const [sourceFieldMapping, setSourceFieldMapping] = useState(
    '{"id":"external_id","title":"product_name","sku":"sku_code","cost":"wholesale_bdt","mrp":"retail_bdt","stock":"inventory_qty"}'
  );
  const [configuringSourceId, setConfiguringSourceId] = useState<number | null>(null);
  const [configureSourceSecretInput, setConfigureSourceSecretInput] = useState('');

  const [mpBrandId, setMpBrandId] = useState('1');
  const [mpTitle, setMpTitle] = useState('');
  const [mpTitleBn, setMpTitleBn] = useState('');
  const [mpSku, setMpSku] = useState('');
  const [mpCategory, setMpCategory] = useState('Apparel');
  const [mpWholesaleBdt, setMpWholesaleBdt] = useState('1800');
  const [mpSuggestedBdt, setMpSuggestedBdt] = useState('2650');
  const [mpStock, setMpStock] = useState('45');

  // Section 1: Staff Account Creation & Granular RBAC Editor State
  // Tutorial Management State (Synced with Seller Dashboard)
  const [tutorialsList, setTutorialsList] = useState<TutorialItem[]>(() => loadSyncedTutorials());

  useEffect(() => {
    const syncTutorials = () => {
      setTutorialsList(loadSyncedTutorials());
    };
    window.addEventListener('storage', syncTutorials);
    return () => window.removeEventListener('storage', syncTutorials);
  }, []);

  const handleSaveTutorial = (tutorial: TutorialItem) => {
    setTutorialsList((prev) => {
      const existingIndex = prev.findIndex((t) => t.id === tutorial.id);
      let updated: TutorialItem[];
      if (existingIndex >= 0) {
        updated = [...prev];
        updated[existingIndex] = tutorial;
      } else {
        updated = [tutorial, ...prev];
      }
      return saveSyncedTutorials(updated);
    });
    setActionFeedback({
      type: 'success',
      text: lang === 'bn' ? 'টিউটোরিয়াল সফলভাবে সংরক্ষণ ও সেলার ড্যাশবোর্ডে সিঙ্ক করা হয়েছে!' : 'Tutorial saved and synced with Seller Dashboard!',
    });
  };

  const handleDeleteTutorial = (id: string) => {
    setTutorialsList((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      return saveSyncedTutorials(updated);
    });
    setActionFeedback({
      type: 'success',
      text: lang === 'bn' ? 'টিউটোরিয়ালটি মুছে ফেলা হয়েছে।' : 'Tutorial deleted.',
    });
  };

  // Section 10 & 11: Audit Log Filters, Permanent Deletion, 7-Day Auto-Purge & Broadcast Notifications
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [auditEntityFilter, setAuditEntityFilter] = useState('ALL');
  const [selectedAuditIds, setSelectedAuditIds] = useState<number[]>([]);
  const [auditRetentionPolicy, setAuditRetentionPolicy] = useState<AuditLogRetentionPolicy>(
    () => ({ ...DEFAULT_AUDIT_LOG_RETENTION_POLICY })
  );
  const [savingAuditRetention, setSavingAuditRetention] = useState(false);
  const [deletingAuditBusy, setDeletingAuditBusy] = useState(false);
  const [auditConfirmModal, setAuditConfirmModal] = useState<{
    mode: 'SINGLE' | 'SELECTED' | 'OLDER_THAN_DAYS' | 'ALL';
    id?: number;
    days?: number;
    countLabel?: number;
  } | null>(null);
  const [notifRecipient, setNotifRecipient] = useState('ALL_RESELLERS');
  const [notifCategory, setNotifCategory] = useState('SYSTEM');
  const [notifTitleEn, setNotifTitleEn] = useState('');
  const [notifTitleBn, setNotifTitleBn] = useState('');
  const [notifMsgEn, setNotifMsgEn] = useState('');
  const [notifMsgBn, setNotifMsgBn] = useState('');

  // High-Thinking AI Advisor State
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Category & Taxonomy State
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catLevel, setCatLevel] = useState<'CATEGORY' | 'SUB_CATEGORY' | 'CHILD_CATEGORY'>('CATEGORY');
  const [catParentId, setCatParentId] = useState<string>('');
  const [catIconName, setCatIconName] = useState('Tag');
  const [catDescEn, setCatDescEn] = useState('');

  // Reseller Category Request Review State
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [isReviewingReqId, setIsReviewingReqId] = useState<number | null>(null);

  // Brand Management State
  const [brandFormNameEn, setBrandFormNameEn] = useState('');
  const [brandFormNameBn, setBrandFormNameBn] = useState('');
  const [brandFormLogoUrl, setBrandFormLogoUrl] = useState('');
  const [brandFormWebsite, setBrandFormWebsite] = useState('');

  // Marketplace Design & Policies CMS State
  const [footerCmsDraft, setFooterCmsDraft] = useState<MarketplaceFooterCmsConfig>(
    () => loadMarketplaceDesignLocal()
  );
  const [selectedAdminPolicyId, setSelectedAdminPolicyId] = useState<string>('PRIVACY');
  const [newPolicyTitleEn, setNewPolicyTitleEn] = useState('');
  const [newPolicyTitleBn, setNewPolicyTitleBn] = useState('');
  const [newPolicyContentEn, setNewPolicyContentEn] = useState('');
  const [newPolicyContentBn, setNewPolicyContentBn] = useState('');
  const [savingFooterCms, setSavingFooterCms] = useState(false);

  // Reseller Theme & Design Permissions State
  const [themePermissionPolicy, setThemePermissionPolicy] = useState<ThemeDesignPermissionPolicy>(
    () => DEFAULT_THEME_DESIGN_PERMISSION_POLICY
  );
  const [selectedThemeScopeUid, setSelectedThemeScopeUid] = useState<string>('GLOBAL');
  const [savingThemePermissions, setSavingThemePermissions] = useState(false);

  // Reseller HR & Staff Subscription Plan Quota State
  const [hrPlanLimitsDraft, setHrPlanLimitsDraft] = useState<Record<string, number>>({
    plan_free: 1,
    plan_starter: 2,
    plan_pro: 5,
    plan_vip: 15,
  });
  const [resellerStaffOverridesDraft, setResellerStaffOverridesDraft] = useState<
    Record<string, number>
  >({});
  const [selectedOverrideResellerUid, setSelectedOverrideResellerUid] =
    useState<string>('usr_reseller_dhaka');
  const [customResellerStaffLimitInput, setCustomResellerStaffLimitInput] = useState<string>('');
  const [savingHrStaffLimits, setSavingHrStaffLimits] = useState(false);

  // Dedicated User Management State (Search, Filters, Details Modal)
  const [userMgmtSearch, setUserMgmtSearch] = useState('');
  const [userMgmtDateFilter, setUserMgmtDateFilter] = useState<'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH'>('ALL');
  const [userMgmtStatusFilter, setUserMgmtStatusFilter] = useState<string>('ALL');
  const [userMgmtRoleFilter, setUserMgmtRoleFilter] = useState<'ALL' | 'CUSTOMER' | 'RESELLER' | 'STAFF'>('ALL');
  const [selectedUserDetailModal, setSelectedUserDetailModal] = useState<any | null>(null);

  const fetchConsole = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      if (!currentTok) {
        if (!silent) {
          setActionFeedback({
            type: 'error',
            text: lang === 'bn' ? 'অ্যাডমিন সেশন পাওয়া যায়নি। পুনরায় লগইন করুন।' : 'Admin session not found. Please sign in.',
          });
        }
        onLogout?.();
        return;
      }

      const res = await fetch('/api/admin/console', {
        headers: { Authorization: `Bearer ${currentTok}` },
      });

      if (res.status === 401 || res.status === 403) {
        clearRoleToken('admin');
        onLogout?.();
        return;
      }

      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (json.footerCms && !silent) {
          setFooterCmsDraft(sanitizeMarketplaceFooterCms(json.footerCms));
        }
        if (json.themeDesignPermissionPolicy && !silent) {
          setThemePermissionPolicy(
            sanitizeThemeDesignPermissionPolicy(json.themeDesignPermissionPolicy)
          );
        }
        if (json.hrStaffPolicy && !silent) {
          if (json.hrStaffPolicy.planStaffLimits) {
            setHrPlanLimitsDraft(json.hrStaffPolicy.planStaffLimits);
          }
          if (json.hrStaffPolicy.resellerMaxStaffOverrides) {
            setResellerStaffOverridesDraft(json.hrStaffPolicy.resellerMaxStaffOverrides);
          }
        }
        if (json.auditRetentionPolicy) {
          setAuditRetentionPolicy(sanitizeAuditLogRetentionPolicy(json.auditRetentionPolicy));
        }
        if (!silent) setActionFeedback(null);
      } else if (!silent) {
        setActionFeedback({
          type: 'error',
          text: json.error || 'Failed to load Super Admin console.',
        });
      }
    } catch {
      if (!silent) {
        setActionFeedback({ type: 'error', text: 'Network error loading Super Admin console.' });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [activeToken, token, lang, onLogout]);

  const handleSaveAuditRetentionPolicy = async (
    overrides?: Partial<AuditLogRetentionPolicy>,
    runPurgeNow = false
  ) => {
    setSavingAuditRetention(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      const nextPayload = sanitizeAuditLogRetentionPolicy({
        ...auditRetentionPolicy,
        ...(overrides || {}),
      });
      const res = await fetch('/api/admin/audit-logs/retention', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
        },
        body: JSON.stringify({
          autoPurgeEnabled: nextPayload.autoPurgeEnabled,
          retentionDays: nextPayload.retentionDays,
          runPurgeNow,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({
          type: 'error',
          text: json.error || (lang === 'bn' ? 'রিটেনশন সেটিংস সংরক্ষণ ব্যর্থ।' : 'Failed to save retention policy.'),
        });
        return;
      }
      if (json.policy) {
        setAuditRetentionPolicy(sanitizeAuditLogRetentionPolicy(json.policy));
      }
      if (Array.isArray(json.auditLogs)) {
        setData((prev: any) => (prev ? { ...prev, auditLogs: json.auditLogs } : prev));
        setSelectedAuditIds([]);
      }
      const deletedCount = Number(json.deletedCount || 0);
      setActionFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? nextPayload.autoPurgeEnabled
              ? `অটো-ডিলিট ক্যাশিং চালু (${nextPayload.retentionDays} দিন) সংরক্ষিত হয়েছে${deletedCount > 0 ? ` এবং ${deletedCount}টি পুরোনো লগ মুছে ফেলা হয়েছে` : ''}।`
              : `অডিট লগ রিটেনশন সেটিংস আপডেট হয়েছে${deletedCount > 0 ? ` (${deletedCount}টি লগ মুছে ফেলা হয়েছে)` : ''}।`
            : nextPayload.autoPurgeEnabled
            ? `Auto-purge cache enabled (every ${nextPayload.retentionDays} days)${deletedCount > 0 ? ` — purged ${deletedCount} expired logs` : ''}.`
            : `Audit retention policy updated${deletedCount > 0 ? ` (${deletedCount} logs removed)` : ''}.`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: lang === 'bn' ? 'নেটওয়ার্ক সমস্যার কারণে সংরক্ষণ হয়নি।' : 'Network error saving audit retention policy.',
      });
    } finally {
      setSavingAuditRetention(false);
    }
  };

  const handleConfirmAuditDelete = async () => {
    if (!auditConfirmModal) return;
    setDeletingAuditBusy(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      let res: Response;
      if (auditConfirmModal.mode === 'SINGLE' && auditConfirmModal.id) {
        res = await fetch(`/api/admin/audit-logs/${auditConfirmModal.id}`, {
          method: 'DELETE',
          headers: {
            ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
          },
        });
      } else {
        res = await fetch('/api/admin/audit-logs/bulk-delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
          },
          body: JSON.stringify({
            mode: auditConfirmModal.mode,
            ids: selectedAuditIds,
            days: auditConfirmModal.days || auditRetentionPolicy.retentionDays,
          }),
        });
      }
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({
          type: 'error',
          text: json.error || (lang === 'bn' ? 'অডিট লগ ডিলিট ব্যর্থ হয়েছে।' : 'Failed to delete audit logs.'),
        });
        return;
      }
      if (Array.isArray(json.auditLogs)) {
        setData((prev: any) => (prev ? { ...prev, auditLogs: json.auditLogs } : prev));
      }
      setSelectedAuditIds([]);
      setAuditConfirmModal(null);
      setActionFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? auditConfirmModal.mode === 'SINGLE'
              ? `অডিট লগ #${auditConfirmModal.id} স্থায়ীভাবে ডিলিট করা হয়েছে।`
              : `${Number(json.deletedCount || 0)}টি অডিট লগ স্থায়ীভাবে ডিলিট করা হয়েছে।`
            : auditConfirmModal.mode === 'SINGLE'
            ? `Audit log #${auditConfirmModal.id} permanently deleted.`
            : `${Number(json.deletedCount || 0)} audit logs permanently deleted.`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: lang === 'bn' ? 'অডিট লগ ডিলিট করতে নেটওয়ার্ক সমস্যা হয়েছে।' : 'Network error deleting audit logs.',
      });
    } finally {
      setDeletingAuditBusy(false);
    }
  };

  const fetchSellerApplications = useCallback(async (silent = false) => {
    if (!silent) setSellerAppsLoading(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      if (!currentTok) return;
      const res = await fetch('/api/admin/seller-applications', {
        headers: { Authorization: `Bearer ${currentTok}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.applications)) {
          setSellerAppsList(json.applications);
        }
      }
    } catch {
      // fallback gracefully to data?.users
    } finally {
      if (!silent) setSellerAppsLoading(false);
    }
  }, [activeToken, token]);

  const fetchResellerApplications = useCallback(async (silent = false) => {
    if (!silent) setResellerAppsLoading(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      if (!currentTok) return;
      const res = await fetch('/api/admin/reseller-applications', {
        headers: { Authorization: `Bearer ${currentTok}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.applications)) {
          setResellerAppsList(json.applications);
        }
      }
    } catch {
      // fallback gracefully to data?.users
    } finally {
      if (!silent) setResellerAppsLoading(false);
    }
  }, [activeToken, token]);

  const handleApplicationDecision = async (
    kind: 'seller' | 'reseller',
    uid: string,
    action: 'approve' | 'reject' | 'suspend' | 'reactivate',
    reason?: string
  ) => {
    const currentTok = activeToken || token || getRoleToken('admin') || '';
    const res = await fetch(`/api/admin/${kind}-applications/${uid}/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentTok}`,
      },
      body: JSON.stringify({ reason: reason || '' }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error || 'আবেদন আপডেট করা যায়নি।');
    }
    const labelMap: Record<string, string> = {
      approve: 'অনুমোদিত হয়েছে',
      reject: 'বাতিল করা হয়েছে',
      suspend: 'স্থগিত করা হয়েছে',
      reactivate: 'পুনরায় চালু করা হয়েছে',
    };
    setActionFeedback({
      type: 'success',
      text: `${kind === 'seller' ? 'সেলার' : 'রিসেলার'} আবেদন ${labelMap[action] || 'আপডেট হয়েছে'}।`,
    });
    await Promise.all([
      fetchConsole(true),
      kind === 'seller' ? fetchSellerApplications(true) : fetchResellerApplications(true),
    ]);
  };

  const handleAdminUpdateStore = async (
    storeId: number,
    payload: { status?: string; publicDiscoveryEnabled?: boolean; domainVerified?: boolean }
  ) => {
    const currentTok = activeToken || token || getRoleToken('admin') || '';
    const res = await fetch(`/api/admin/stores/${storeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${currentTok}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error || 'স্টোরের তথ্য আপডেট করা যায়নি।');
    }
    setActionFeedback({
      type: 'success',
      text: 'স্টোরের তথ্য সফলভাবে আপডেট হয়েছে।',
    });
    await fetchConsole(true);
  };

  useEffect(() => {
    fetchConsole(false);
    fetchSellerApplications(true);
    fetchResellerApplications(true);
  }, [fetchConsole, fetchSellerApplications, fetchResellerApplications]);

  useEffect(() => {
    if (activeTab === 'SELLER_APPLICATIONS') {
      fetchSellerApplications(false);
    }
    if (activeTab === 'RESELLER_APPLICATIONS') {
      fetchResellerApplications(false);
    }
  }, [activeTab, fetchSellerApplications, fetchResellerApplications]);

  // Real-time / automatic registration monitoring without requiring manual page refresh
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      fetchConsole(true);
    }, 8000);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'zavora_last_registration') {
        fetchConsole(true);
      }
    };
    window.addEventListener('storage', handleStorage);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('zavora_registration_channel');
      bc.onmessage = () => {
        fetchConsole(true);
      };
    } catch {}

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
      if (bc) {
        try {
          bc.close();
        } catch {}
      }
    };
  }, [fetchConsole]);

  const currentAdmin = data?.currentAdmin || {
    uid: '',
    email: '',
    fullName: '',
    role: 'admin',
    rawRole: '',
    permissions: [],
  };

  const adminStaffRole = useMemo(() => {
    const raw = String(currentAdmin.rawRole || currentAdmin.role || '').toUpperCase();
    if (raw === 'ADMIN') return 'SUPER_ADMIN';
    return raw;
  }, [currentAdmin.rawRole, currentAdmin.role]);

  const hasPerm = useCallback(
    (perm: AdminPermissionKey): boolean => {
      const perms: string[] = currentAdmin.permissions || [];
      return adminStaffRole === 'SUPER_ADMIN' || perms.includes(perm);
    },
    [currentAdmin, adminStaffRole]
  );

  const effectiveFeaturePermissions = useMemo<string[]>(() => {
    if (Array.isArray(currentAdmin.featurePermissions)) {
      return currentAdmin.featurePermissions;
    }
    return resolveStaffFeaturePermissions(
      adminStaffRole,
      data?.adminRbacConfig?.rolePermissions,
      data?.adminRbacConfig?.userFeatureOverrides?.[currentAdmin.uid]
    );
  }, [currentAdmin, adminStaffRole, data?.adminRbacConfig]);

  const hasFeaturePerm = useCallback(
    (featureId: string): boolean => {
      if (adminStaffRole === 'SUPER_ADMIN') return true;
      return effectiveFeaturePermissions.includes(featureId);
    },
    [adminStaffRole, effectiveFeaturePermissions]
  );

  useEffect(() => {
    if (!data || adminStaffRole === 'SUPER_ADMIN') return;
    if (!hasAdminTabAccess(adminStaffRole, activeTab, effectiveFeaturePermissions)) {
      const candidateTabs: AdminModuleTab[] = [
        'OVERVIEW',
        'USER_MANAGEMENT',
        'ORDERS',
        'RESELLERS',
        'RESELLER_PERFORMANCE',
        'PRODUCTS',
        'REPORTS',
        'STORES',
        'STAFF',
      ];
      const nextAllowed = candidateTabs.find((tab) =>
        hasAdminTabAccess(adminStaffRole, tab, effectiveFeaturePermissions)
      );
      if (nextAllowed && nextAllowed !== activeTab) {
        setActiveTab(nextAllowed);
      }
    }
  }, [data, adminStaffRole, activeTab, effectiveFeaturePermissions]);

  // Staff Portal Login / Role Switcher Handler
  const handleAdminPortalLogin = async (emailToUse: string, passwordToUse: string) => {
    setAdminLoginBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse, password: passwordToUse }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: json.error || 'Admin authentication failed.' });
      } else {
        setRoleToken('admin', json.token);
        setActiveToken(json.token);
        if (onSwitchToken) {
          onSwitchToken(json.token, json.user);
        }
        setShowStaffSwitcherModal(false);
        setActionFeedback({
          type: 'success',
          text: `Authenticated in Admin Governance Portal as ${json.user.fullName} [${json.user.rawRole || json.user.role}].`,
        });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error during admin authentication.' });
    } finally {
      setAdminLoginBusy(false);
    }
  };

  // Update User / Customer / Reseller / Staff Account
  const handleUpdateUserAccount = async (
    uid: string,
    payload: {
      accountStatus?: string;
      planId?: string;
      role?: string;
      emailVerified?: boolean;
      phoneVerified?: boolean;
      customPermissions?: AdminPermissionKey[];
      featurePermissions?: string[] | null;
      internalNotes?: string;
      planExpiresAt?: string;
      notificationMessageEn?: string;
      notificationMessageBn?: string;
    }
  ) => {
    setActionFeedback(null);
    const res = await fetch(`/api/admin/users/${uid}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token || getRoleToken('admin') || ''}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = json.error || 'অ্যাকাউন্ট আপডেট করা যায়নি।';
      setActionFeedback({ type: 'error', text: errMsg });
      throw new Error(errMsg);
    } else {
      setActionFeedback({
        type: 'success',
        text: `${json.user?.fullName || json.user?.email || 'অ্যাকাউন্ট'} সফলভাবে আপডেট হয়েছে।`,
      });
      setSelectedResellerForReview(null);
      if (selectedUserDetailModal && selectedUserDetailModal.uid === uid) {
        setSelectedUserDetailModal((prev: any) => (prev ? { ...prev, ...json.user } : null));
      }
      fetchConsole(true);
    }
  };

  // Execute Privileged Order Override Action (Section 4)
  const handleExecutePrivilegedOrderAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetail) return;
    setActionFeedback(null);

    const res = await fetch(`/api/admin/orders/${selectedOrderDetail.id}/privileged-action`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        workflowMode: orderWorkflowMode,
        mutationType: orderMutationType,
        auditReason: orderAuditReason,
        nextStatus: orderMutationType === 'CHANGE_STATUS' ? orderNextStatus : undefined,
        refundAmountBdt: orderMutationType === 'ISSUE_REFUND' ? Number(orderRefundAmount) : undefined,
        customerName: orderMutationType === 'EDIT_CUSTOMER' ? orderEditCustomerName : undefined,
        customerPhone: orderMutationType === 'EDIT_CUSTOMER' ? orderEditCustomerPhone : undefined,
        shippingAddress: orderMutationType === 'EDIT_CUSTOMER' ? orderEditShippingAddress : undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionFeedback({
        type: 'error',
        text: json.error || 'Order override rejected by server RBAC gate.',
      });
    } else {
      setActionFeedback({
        type: 'success',
        text: `Privileged order action (${orderMutationType}) recorded in audit log for Order #${json.order.orderNumber}.`,
      });
      setSelectedOrderDetail(json.order);
      setOrderWorkflowMode('READ_ONLY');
      setOrderAuditReason('');
      fetchConsole();
    }
  };

  // Review Reselling Permission
  const handlePermissionDecision = async (id: number, status: string, note?: string) => {
    setActionFeedback(null);
    const res = await fetch(`/api/admin/permissions/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        status,
        adminReviewNote: note || `Reviewed by ${currentAdmin.email} (${status})`,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Reselling permission #${id} updated to ${status}.`,
      });
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Failed to update permission.' });
    }
  };

  // Trigger External Source Synchronization (with optional credential configuration)
  const handleSyncSource = async (sourceId: number, secretToSave?: string) => {
    setActionFeedback(null);
    const res = await fetch(`/api/admin/sources/${sourceId}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        configureSecretToken: secretToSave || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionFeedback({
        type: 'error',
        text: json.error || 'Synchronization aborted due to missing credentials.',
      });
    } else {
      setActionFeedback({
        type: 'success',
        text: `Synchronized ${json.updatedCount} catalog items (${json.duplicatesPrevented} duplicates prevented).`,
      });
      setConfiguringSourceId(null);
      setConfigureSourceSecretInput('');
    }
    fetchConsole();
  };

  // Toggle Feature Global Status or User/Store Override
  const handleUpdateFeature = async (key: string, payload: Record<string, any>) => {
    setActionFeedback(null);
    const res = await fetch(`/api/admin/features/${key}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Feature entitlement "${key}" updated across platform.`,
      });
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Feature update failed.' });
    }
  };

  // Apply User or Store Feature Override
  const handleApplyFeatureOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const feat = (data?.features || []).find((f: any) => f.key === overrideTargetFeature);
    if (!feat) return;

    const currentUserOverrides = JSON.parse(feat.userOverrides || '{}');
    const currentStoreOverrides = JSON.parse(feat.storeOverrides || '{}');

    if (overrideTargetStoreSlug.trim()) {
      const slug = overrideTargetStoreSlug.trim();
      if (overrideGrantValue === 'CLEAR') {
        delete currentStoreOverrides[slug];
      } else {
        currentStoreOverrides[slug] = overrideGrantValue === 'GRANT';
      }
      await handleUpdateFeature(overrideTargetFeature, { storeOverrides: currentStoreOverrides });
    } else {
      if (overrideGrantValue === 'CLEAR') {
        delete currentUserOverrides[overrideTargetUid];
      } else {
        currentUserOverrides[overrideTargetUid] = overrideGrantValue === 'GRANT';
      }
      await handleUpdateFeature(overrideTargetFeature, { userOverrides: currentUserOverrides });
    }
  };

  // Create or Duplicate Subscription Plan
  const handleCreatePlan = async (e: React.FormEvent, templatePlan?: any) => {
    e.preventDefault();
    setActionFeedback(null);
    const body = templatePlan
      ? {
          nameEn: `${templatePlan.nameEn} (Copy)`,
          nameBn: `${templatePlan.nameBn} (কপি)`,
          monthlyPriceBdt: templatePlan.monthlyPriceBdt,
          yearlyPriceBdt: templatePlan.yearlyPriceBdt,
          maxOwnProducts: templatePlan.maxOwnProducts,
          maxStores: templatePlan.maxStores,
          maxImportedProducts: templatePlan.maxImportedProducts,
          allowCustomDomain: templatePlan.allowCustomDomain,
          allowMarketplaceAccess: templatePlan.allowMarketplaceAccess,
          allowBrandingCustomization: templatePlan.allowBrandingCustomization,
          allowAnalytics: templatePlan.allowAnalytics,
          allowBulkActions: templatePlan.allowBulkActions,
          allowExports: templatePlan.allowExports,
          allowApiAccess: templatePlan.allowApiAccess,
          allowAiAdvisor: templatePlan.allowAiAdvisor,
          commissionRatePercent: templatePlan.commissionRatePercent,
          gracePeriodDays: templatePlan.gracePeriodDays || 7,
        }
      : {
          nameEn: newPlanNameEn,
          nameBn: newPlanNameBn || newPlanNameEn,
          monthlyPriceBdt: Number(newPlanMonthlyBdt),
          maxOwnProducts: Number(newPlanMaxOwn),
          maxImportedProducts: Number(newPlanMaxImported),
          commissionRatePercent: Number(newPlanCommission),
          gracePeriodDays: Number(newPlanGraceDays),
          allowCustomDomain: newPlanCustomDomain,
          allowAnalytics: true,
          allowExports: true,
        };

    const res = await fetch('/api/admin/plans', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Subscription plan "${json.plan.nameEn}" saved.`,
      });
      setNewPlanNameEn('');
      setNewPlanNameBn('');
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Failed to save plan.' });
    }
  };

  const handleTogglePlanStatus = async (plan: any, field: 'isActive' | 'isArchived') => {
    const res = await fetch(`/api/admin/plans/${plan.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({ [field]: !plan[field] }),
    });
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Updated plan ${plan.nameEn} (${field}=${!plan[field]}).`,
      });
      fetchConsole();
    }
  };

  // Create External Brand
  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/brands', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        name: brandName,
        officialWebsite: brandWebsite,
        minMarginPercent: Number(brandMargin),
        approvalPolicy: brandApprovalPolicy,
        verificationStatus: 'VERIFIED',
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Registered external brand "${json.brand.name}".`,
      });
      setBrandName('');
      setBrandWebsite('');
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Failed to register brand.' });
    }
  };

  // Create External Source
  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/sources', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        brandId: Number(sourceBrandId),
        displayName: sourceDisplayName,
        baseUrl: sourceBaseUrl,
        integrationType: sourceIntegrationType,
        authMethod: sourceAuthMethod,
        secretToken: sourceSecretToken,
        syncSchedule: sourceSyncSchedule,
        fieldMappingJson: sourceFieldMapping,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Added external source connector "${json.source.displayName}".`,
      });
      setSourceDisplayName('');
      setSourceBaseUrl('');
      setSourceSecretToken('');
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Failed to add source.' });
    }
  };

  // Add Product to Private Marketplace Catalog
  const handleCreateMarketplaceProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/marketplace-products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        brandId: Number(mpBrandId),
        title: mpTitle,
        titleBn: mpTitleBn || mpTitle,
        sku: mpSku,
        category: mpCategory,
        wholesaleCostBdt: Number(mpWholesaleBdt),
        suggestedRetailPriceBdt: Number(mpSuggestedBdt),
        stockQuantity: Number(mpStock),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Added "${json.product.title}" (${json.product.sku}) to Private Marketplace Catalog.`,
      });
      setMpTitle('');
      setMpTitleBn('');
      setMpSku('');
      fetchConsole();
    } else {
      setActionFeedback({ type: 'error', text: json.error || 'Failed to add catalog product.' });
    }
  };

  // Create Category & Subcategory in Catalog
  const handleCreateCategoryAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameEn.trim()) return;
    setActionFeedback(null);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken || token}`,
        },
        body: JSON.stringify({
          nameEn: catNameEn.trim(),
          nameBn: catNameBn.trim() || catNameEn.trim(),
          level: catLevel,
          parentId: catLevel === 'CATEGORY' ? null : Number(catParentId) || null,
          iconName: catIconName,
          descriptionEn: catDescEn,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: json.error || 'Failed to create category.' });
      } else {
        setActionFeedback({
          type: 'success',
          text: `Category "${json.category.nameEn}" (${json.category.level}) successfully created and active in catalog!`,
        });
        setCatNameEn('');
        setCatNameBn('');
        setCatDescEn('');
        setCatParentId('');
        fetchConsole();
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error creating category.' });
    }
  };

  // Review & Approve/Reject Reseller Category Requests
  const handleReviewCategoryRequest = async (requestId: number, action: 'APPROVE' | 'REJECT') => {
    setIsReviewingReqId(requestId);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/category-requests/${requestId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken || token}`,
        },
        body: JSON.stringify({
          action,
          adminNotes: reviewNotes[requestId] || (action === 'APPROVE' ? 'Approved and automatically added to product catalog' : 'Does not meet catalog criteria'),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: json.error || 'Failed to review request.' });
      } else {
        setActionFeedback({
          type: 'success',
          text: action === 'APPROVE'
            ? `Category request approved! Category "${json.request.suggestedNameEn}" automatically created in catalog and reseller notified.`
            : `Category request rejected. Reseller notified.`,
        });
        fetchConsole();
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error reviewing request.' });
    } finally {
      setIsReviewingReqId(null);
    }
  };

  // Register Verified Brand
  const handleCreateProductBrandAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandFormNameEn.trim()) return;
    setActionFeedback(null);
    try {
      const res = await fetch('/api/admin/product-brands', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken || token}`,
        },
        body: JSON.stringify({
          nameEn: brandFormNameEn.trim(),
          nameBn: brandFormNameBn.trim() || brandFormNameEn.trim(),
          logoUrl: brandFormLogoUrl.trim() || null,
          websiteUrl: brandFormWebsite.trim() || null,
          isVerified: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: json.error || 'Failed to register brand.' });
      } else {
        setActionFeedback({
          type: 'success',
          text: `Verified Brand "${json.brand.nameEn}" successfully added to brand catalog!`,
        });
        setBrandFormNameEn('');
        setBrandFormNameBn('');
        setBrandFormLogoUrl('');
        setBrandFormWebsite('');
        fetchConsole();
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error registering brand.' });
    }
  };

  // Moderate Reseller Product
  const handleModerateResellerProduct = async (
    id: number,
    publicationStatus: string,
    clearDuplicate = false
  ) => {
    const res = await fetch(`/api/admin/reseller-products/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        publicationStatus,
        duplicateFlagged: clearDuplicate ? false : undefined,
      }),
    });
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Reseller product #${id} status updated to ${publicationStatus}.`,
      });
      fetchConsole();
    }
  };

  // Update Store Status
  const handleUpdateStoreStatus = async (storeId: number, payload: Record<string, any>) => {
    const res = await fetch(`/api/admin/stores/${storeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setActionFeedback({ type: 'success', text: `Store #${storeId} governance settings updated.` });
      fetchConsole();
    }
  };

  // Send Targeted or Broadcast Notification
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/notifications/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify({
        recipientUid: notifRecipient,
        category: notifCategory,
        titleEn: notifTitleEn,
        titleBn: notifTitleBn || notifTitleEn,
        messageEn: notifMsgEn,
        messageBn: notifMsgBn || notifMsgEn,
      }),
    });
    if (res.ok) {
      setActionFeedback({
        type: 'success',
        text: `Notification dispatched to ${notifRecipient}.`,
      });
      setNotifTitleEn('');
      setNotifTitleBn('');
      setNotifMsgEn('');
      setNotifMsgBn('');
      fetchConsole();
    }
  };

  // Export CSV utility (requires 'export' permission)
  const handleExportCsv = (filename: string, rows: Record<string, any>[]) => {
    if (!hasPerm('export')) {
      setActionFeedback({
        type: 'error',
        text: 'Export denied: Your role lacks the "export" granular permission.',
      });
      return;
    }
    if (!rows || rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setActionFeedback({ type: 'success', text: `Exported ${rows.length} records to ${filename}.` });
  };

  const handleAskAdvisor = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/strategic-advisor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken || token}`,
        },
        body: JSON.stringify({ query: aiQuery, lang }),
      });
      const json = await res.json();
      setAiResponse(json.analysis);
    } catch {
      setAiResponse('Strategic advisor temporarily unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  // Save Marketplace Footer & Policies CMS to Server
  const handleSaveFooterCms = async (customPayload?: MarketplaceFooterCmsConfig) => {
    const payloadToSave = customPayload || footerCmsDraft;
    setSavingFooterCms(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/admin/marketplace/footer-cms', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken || token}`,
        },
        body: JSON.stringify(payloadToSave),
      });
      const json = await res.json();
      if (res.ok && json.footerCms) {
        const clean = sanitizeMarketplaceFooterCms(json.footerCms);
        setFooterCmsDraft(clean);
        saveMarketplaceDesignLocal(clean, false);
        setActionFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? 'মার্কেটপ্লেস ডিজাইন ও সকল সেকশন সফলভাবে আপডেট এবং পাবলিশ হয়েছে!'
              : 'Marketplace Design & Content Pages updated and published!',
        });
      } else {
        setActionFeedback({
          type: 'error',
          text: json.error || 'Failed to save Marketplace Footer & Policies.',
        });
      }
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'Network error saving Marketplace Footer & Policies.',
      });
    } finally {
      setSavingFooterCms(false);
    }
  };

  const handleAddNewPolicyDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicyTitleEn.trim() && !newPolicyTitleBn.trim()) return;

    const generatedId = `POLICY_${(newPolicyTitleEn || newPolicyTitleBn)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')}_${Date.now().toString().slice(-3)}`;

    const newPol: MarketplacePolicyDocument = {
      id: generatedId,
      titleEn: newPolicyTitleEn.trim() || newPolicyTitleBn.trim(),
      titleBn: newPolicyTitleBn.trim() || newPolicyTitleEn.trim(),
      contentEn: newPolicyContentEn.trim() || newPolicyContentBn.trim(),
      contentBn: newPolicyContentBn.trim() || newPolicyContentEn.trim(),
      showInFooter: true,
      isSystemDefault: false,
      updatedAt: new Date().toISOString(),
    };

    const nextDraft: MarketplaceFooterCmsConfig = {
      ...footerCmsDraft,
      policies: [...(footerCmsDraft.policies || []), newPol],
    };

    setFooterCmsDraft(nextDraft);
    setSelectedAdminPolicyId(newPol.id);
    setNewPolicyTitleEn('');
    setNewPolicyTitleBn('');
    setNewPolicyContentEn('');
    setNewPolicyContentBn('');
    await handleSaveFooterCms(nextDraft);
  };

  // Super Admin: Save Reseller Theme & Design Permission Policy
  const handleSaveThemePermissions = async (nextPolicy?: ThemeDesignPermissionPolicy) => {
    const payload = nextPolicy || themePermissionPolicy;
    setSavingThemePermissions(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      const res = await fetch('/api/admin/theme-design-permissions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentTok}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionFeedback({
          type: 'error',
          text: json.error || 'Failed to save Theme & Design permissions.',
        });
      } else {
        const updated = sanitizeThemeDesignPermissionPolicy(
          json.themeDesignPermissionPolicy || payload
        );
        setThemePermissionPolicy(updated);
        setActionFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? 'রিসেলারদের থিম ও ডিজাইন এডিট পারমিশন সফলভাবে আপডেট হয়েছে!'
              : 'Reseller Theme & Design editing permissions updated!',
        });
      }
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'Network error saving Theme & Design permissions.',
      });
    } finally {
      setSavingThemePermissions(false);
    }
  };

  const handleToggleThemeModulePermission = async (moduleKey: ThemeDesignModuleKey) => {
    let nextPolicy: ThemeDesignPermissionPolicy;
    if (selectedThemeScopeUid === 'GLOBAL') {
      const currentVal = Boolean(themePermissionPolicy.globalPermissions[moduleKey]);
      nextPolicy = {
        ...themePermissionPolicy,
        globalPermissions: {
          ...themePermissionPolicy.globalPermissions,
          [moduleKey]: !currentVal,
        },
        updatedAt: new Date().toISOString(),
      };
    } else {
      const effectivePerms = resolveResellerThemeDesignPermissions(
        themePermissionPolicy,
        selectedThemeScopeUid
      );
      const currentVal = Boolean(effectivePerms[moduleKey]);
      const existingOverrides = themePermissionPolicy.resellerOverrides[selectedThemeScopeUid] || {};
      nextPolicy = {
        ...themePermissionPolicy,
        resellerOverrides: {
          ...themePermissionPolicy.resellerOverrides,
          [selectedThemeScopeUid]: {
            ...existingOverrides,
            [moduleKey]: !currentVal,
          },
        },
        updatedAt: new Date().toISOString(),
      };
    }
    setThemePermissionPolicy(nextPolicy);
    await handleSaveThemePermissions(nextPolicy);
  };

  const handleSetAllThemePermissions = async (allowAll: boolean) => {
    let nextPolicy: ThemeDesignPermissionPolicy;
    const allMap: Record<ThemeDesignModuleKey, boolean> = {
      theme: allowAll,
      colors: allowAll,
      branding: allowAll,
      navigation: allowAll,
      mobile_nav: allowAll,
      footer: allowAll,
      cards: allowAll,
      hero_banner: allowAll,
      homepage_layout: allowAll,
      buttons: allowAll,
      categories: allowAll,
    };

    if (selectedThemeScopeUid === 'GLOBAL') {
      nextPolicy = {
        ...themePermissionPolicy,
        globalPermissions: allMap,
        updatedAt: new Date().toISOString(),
      };
    } else {
      nextPolicy = {
        ...themePermissionPolicy,
        resellerOverrides: {
          ...themePermissionPolicy.resellerOverrides,
          [selectedThemeScopeUid]: allMap,
        },
        updatedAt: new Date().toISOString(),
      };
    }
    setThemePermissionPolicy(nextPolicy);
    await handleSaveThemePermissions(nextPolicy);
  };

  const handleResetResellerThemeOverride = async (resellerUid: string) => {
    const nextOverrides = { ...themePermissionPolicy.resellerOverrides };
    delete nextOverrides[resellerUid];
    const nextPolicy: ThemeDesignPermissionPolicy = {
      ...themePermissionPolicy,
      resellerOverrides: nextOverrides,
      updatedAt: new Date().toISOString(),
    };
    setThemePermissionPolicy(nextPolicy);
    await handleSaveThemePermissions(nextPolicy);
  };

  // Super Admin: Track Your Order Permissions (Plan-based + Individual Reseller Checkboxes)
  const [trackOrderAdminPolicy, setTrackOrderAdminPolicy] =
    useState<TrackOrderAdminPermissionPolicy>(() => loadTrackOrderAdminPolicyLocal());
  const [savingTrackOrderPerms, setSavingTrackOrderPerms] = useState(false);

  useEffect(() => {
    const syncTrackPolicy = async () => {
      setTrackOrderAdminPolicy(loadTrackOrderAdminPolicyLocal());
      try {
        const res = await fetch('/api/public/track-order-permissions');
        if (res.ok) {
          const json = await res.json();
          if (json.adminPolicy) {
            setTrackOrderAdminPolicy(sanitizeTrackOrderAdminPolicy(json.adminPolicy));
          }
        }
      } catch {
        // fallback to localStorage
      }
    };
    syncTrackPolicy();
  }, []);

  const persistTrackOrderAdminPolicy = async (nextPolicy: TrackOrderAdminPermissionPolicy) => {
    setTrackOrderAdminPolicy(nextPolicy);
    saveTrackOrderAdminPolicyLocal(nextPolicy);
    setSavingTrackOrderPerms(true);
    try {
      const currentTok = activeToken || token || getRoleToken('admin') || '';
      await fetch('/api/admin/track-order-permissions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
        },
        body: JSON.stringify(nextPolicy),
      });
      setActionFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'Track Your Order পারমিশন (প্ল্যান ও রিসেলার টিকমার্ক) সফলভাবে আপডেট হয়েছে!'
            : 'Track Your Order permissions (Plan & Individual Reseller checkboxes) saved!',
      });
    } catch {
      // localStorage already updated
    } finally {
      setSavingTrackOrderPerms(false);
    }
  };

  const handleTogglePlanTrackOrderPerm = async (
    planId: string,
    field: keyof TrackOrderPermissionFlags,
    checked: boolean
  ) => {
    const currentPlanPerms = trackOrderAdminPolicy.planPermissions[planId] || {
      allowCancelRequest: true,
      allowReturnRequest: true,
      allowSpecificProductCancelReturn: true,
    };
    const nextPolicy: TrackOrderAdminPermissionPolicy = {
      ...trackOrderAdminPolicy,
      planPermissions: {
        ...trackOrderAdminPolicy.planPermissions,
        [planId]: {
          ...currentPlanPerms,
          [field]: checked,
        },
      },
      updatedAt: new Date().toISOString(),
    };
    await persistTrackOrderAdminPolicy(nextPolicy);
  };

  const handleToggleIndividualResellerTrackOrderPerm = async (
    resellerUid: string,
    planId: string | undefined,
    field: keyof TrackOrderPermissionFlags,
    checked: boolean
  ) => {
    const basePlan =
      (planId && trackOrderAdminPolicy.planPermissions[planId]) ||
      trackOrderAdminPolicy.globalDefault;
    const currentOverride = trackOrderAdminPolicy.resellerOverrides[resellerUid] || {
      ...basePlan,
    };
    const nextPolicy: TrackOrderAdminPermissionPolicy = {
      ...trackOrderAdminPolicy,
      resellerOverrides: {
        ...trackOrderAdminPolicy.resellerOverrides,
        [resellerUid]: {
          ...currentOverride,
          [field]: checked,
        },
      },
      updatedAt: new Date().toISOString(),
    };
    await persistTrackOrderAdminPolicy(nextPolicy);
  };

  const handleResetIndividualResellerTrackOrderPerm = async (resellerUid: string) => {
    const nextOverrides = { ...trackOrderAdminPolicy.resellerOverrides };
    delete nextOverrides[resellerUid];
    const nextPolicy: TrackOrderAdminPermissionPolicy = {
      ...trackOrderAdminPolicy,
      resellerOverrides: nextOverrides,
      updatedAt: new Date().toISOString(),
    };
    await persistTrackOrderAdminPolicy(nextPolicy);
  };

  // Filtered Orders for Global Order Observation (Section 4)
  const filteredOrders = useMemo(() => {
    if (!data?.orders) return [];
    const now = Date.now();
    const cutoffMs =
      orderFilterDateRange === '7D'
        ? 7 * 86400000
        : orderFilterDateRange === '30D'
        ? 30 * 86400000
        : orderFilterDateRange === '90D'
        ? 90 * 86400000
        : 0;

    return data.orders.filter((o: any) => {
      if (orderFilterReseller !== 'ALL' && o.resellerUid !== orderFilterReseller) return false;
      if (orderFilterStore !== 'ALL' && o.storeSlug !== orderFilterStore) return false;
      if (orderFilterPayment !== 'ALL' && o.paymentStatus !== orderFilterPayment) return false;
      if (orderFilterFulfillment !== 'ALL' && o.orderStatus !== orderFilterFulfillment) return false;
      if (cutoffMs > 0 && o.createdAt) {
        const ts = new Date(o.createdAt).getTime();
        if (now - ts > cutoffMs) return false;
      }
      if (orderSearchQuery.trim()) {
        const q = orderSearchQuery.toLowerCase();
        const matchOrder = o.orderNumber?.toLowerCase().includes(q);
        const matchCust = o.customerName?.toLowerCase().includes(q);
        const matchStore = o.storeSlug?.toLowerCase().includes(q);
        if (!matchOrder && !matchCust && !matchStore) return false;
      }
      return true;
    });
  }, [
    data?.orders,
    orderFilterReseller,
    orderFilterStore,
    orderFilterPayment,
    orderFilterFulfillment,
    orderFilterDateRange,
    orderSearchQuery,
  ]);

  // Filtered & Sorted Leaderboard (Section 5)
  const sortedLeaderboard = useMemo(() => {
    if (!data?.leaderboard) return [];
    const rows = [...data.leaderboard].filter((r: any) => {
      if (leaderboardPlanFilter !== 'ALL' && r.planId !== leaderboardPlanFilter) return false;
      if (leaderboardStatusFilter !== 'ALL' && r.accountStatus !== leaderboardStatusFilter)
        return false;
      return true;
    });
    rows.sort((a: any, b: any) => (b[leaderboardSortBy] || 0) - (a[leaderboardSortBy] || 0));
    return rows.map((r: any, idx: number) => ({ ...r, rank: idx + 1 }));
  }, [data?.leaderboard, leaderboardSortBy, leaderboardPlanFilter, leaderboardStatusFilter]);

  if (loading && !data) {
    return (
      <div className="zavora-admin-glass min-h-[100dvh] flex items-center justify-center">
        <div className="zavora-aurora-layer" aria-hidden="true">
          <div className="zavora-aurora-orb zavora-aurora-orb-1" />
          <div className="zavora-aurora-orb zavora-aurora-orb-2" />
          <div className="zavora-aurora-grid" />
        </div>
        <div className="relative z-10 zavora-glass-card px-8 py-6 flex flex-col items-center gap-3 text-slate-200">
          <div className="w-9 h-9 rounded-full border-2 border-emerald-400/30 border-t-emerald-300 animate-spin" />
          <p className="text-xs font-semibold tracking-wide">অ্যাডমিন প্যানেল লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};

  // Real pending/notification counts (strictly separated sellers vs resellers)
  const pendingSellerAppsCount =
    typeof stats.pendingSellerApplications === 'number'
      ? stats.pendingSellerApplications
      : sellerAppsList.filter((a: any) =>
          ['PENDING', 'INFO_REQUESTED'].includes(
            String(a.sellerApplicationStatus || a.accountStatus || '').toUpperCase()
          )
        ).length;
  const pendingResellerAppsCount =
    typeof stats.pendingResellerApplications === 'number'
      ? stats.pendingResellerApplications
      : resellerAppsList.filter((a: any) =>
          ['PENDING', 'INFO_REQUESTED'].includes(
            String(a.resellerApplicationStatus || a.accountStatus || '').toUpperCase()
          )
        ).length;
  const pendingMarketplaceCount =
    typeof stats.marketplacePendingListings === 'number' ? stats.marketplacePendingListings : 0;
  const pendingWithdrawalsCount =
    typeof stats.pendingWithdrawalsCount === 'number' ? stats.pendingWithdrawalsCount : 0;
  const openSupportTicketsCount =
    typeof stats.openSupportTicketsCount === 'number' ? stats.openSupportTicketsCount : 0;
  const totalUnreadAlerts =
    pendingSellerAppsCount +
    pendingResellerAppsCount +
    pendingMarketplaceCount +
    pendingWithdrawalsCount +
    openSupportTicketsCount;

  // Grouped Bangla Navigation Structure (8 exact groups, zero duplicate nav entries)
  const navGroups: Array<{
    groupKey: string;
    groupTitleBn: string;
    items: Array<{
      id: AdminModuleTab;
      labelBn: string;
      icon: React.FC<{ className?: string }>;
      badge?: number;
    }>;
  }> = [
    {
      groupKey: 'overview',
      groupTitleBn: 'একঝলক',
      items: [
        { id: 'OVERVIEW', labelBn: 'ড্যাশবোর্ড ওভারভিউ', icon: BarChart3 },
        { id: 'REPORTS', labelBn: 'অ্যানালিটিক্স ও রিপোর্ট', icon: FileSpreadsheet },
      ],
    },
    {
      groupKey: 'vendors',
      groupTitleBn: 'বিক্রেতা ও রিসেলার',
      items: [
        { id: 'USER_MANAGEMENT', labelBn: 'ব্যবহারকারী তালিকা', icon: Users },
        {
          id: 'SELLER_APPLICATIONS',
          labelBn: 'সেলার আবেদন',
          icon: UserCheck,
          badge: pendingSellerAppsCount,
        },
        {
          id: 'RESELLER_APPLICATIONS',
          labelBn: 'রিসেলার আবেদন',
          icon: UserCheck,
          badge: pendingResellerAppsCount,
        },
        { id: 'RESELLERS', labelBn: 'সেলার ও রিসেলার তালিকা', icon: Users },
        { id: 'RESELLER_PERFORMANCE', labelBn: 'বিক্রেতা পারফরম্যান্স', icon: TrendingUp },
        { id: 'STORES', labelBn: 'স্টোরসমূহ', icon: Store },
      ],
    },
    {
      groupKey: 'catalog',
      groupTitleBn: 'পণ্য ও মার্কেটপ্লেস',
      items: [
        { id: 'PRODUCTS', labelBn: 'পণ্য তালিকা', icon: Package },
        {
          id: 'MARKETPLACE_LISTINGS',
          labelBn: 'মার্কেটপ্লেস লিস্টিং',
          icon: ShoppingBag,
          badge: pendingMarketplaceCount,
        },
        { id: 'MARKETPLACE_CATALOG', labelBn: 'ক্যাটাগরি ও ক্যাটালগ', icon: Layers },
      ],
    },
    {
      groupKey: 'orders',
      groupTitleBn: 'অর্ডার',
      items: [
        { id: 'ORDERS', labelBn: 'সব অর্ডার', icon: ShoppingBag },
        { id: 'PRODUCT_LOSS_DAMAGE', labelBn: 'রিফান্ড ও ডিসপুট', icon: AlertTriangle },
      ],
    },
    {
      groupKey: 'money',
      groupTitleBn: 'টাকা-পয়সা',
      items: [
        {
          id: 'WITHDRAWALS',
          labelBn: 'উত্তোলন',
          icon: ArrowUpRight,
          badge: pendingWithdrawalsCount,
        },
        { id: 'PASSIVE_INCOME', labelBn: 'প্যাসিভ ইনকাম', icon: TrendingUp },
        { id: 'PLANS', labelBn: 'প্যাকেজ ও কমিশন', icon: CreditCard },
      ],
    },
    {
      groupKey: 'support',
      groupTitleBn: 'সাপোর্ট ও ইন্টিগ্রেশন',
      items: [
        {
          id: 'SUPPORT_SERVICES',
          labelBn: 'সাপোর্ট ও সার্ভিস',
          icon: Sparkles,
          badge: openSupportTicketsCount,
        },
        { id: 'INTEGRATIONS', labelBn: 'ইন্টিগ্রেশন ও সিঙ্ক', icon: Link2 },
        {
          id: 'PERMISSIONS',
          labelBn: 'পারমিশন অনুরোধ',
          icon: KeyRound,
          badge: stats.pendingPermissionRequests || 0,
        },
      ],
    },
    {
      groupKey: 'design',
      groupTitleBn: 'ডিজাইন',
      items: [
        { id: 'FOOTER_CMS', labelBn: 'মার্কেটপ্লেস ডিজাইন', icon: Palette },
        { id: 'THEME_DESIGN', labelBn: 'স্টোর থিম ও ভিলা', icon: Palette },
        { id: 'LANDING_PAGE_TEMPLATES', labelBn: 'ল্যান্ডিং পেজ টেমপ্লেট', icon: Layers },
        { id: 'THEME_PERMISSIONS', labelBn: 'থিম পারমিশন নিয়ম', icon: Sliders },
        { id: 'TRACK_YOUR_ORDER_PERMISSIONS', labelBn: 'অর্ডার ট্র্যাক পারমিশন', icon: Truck },
        { id: 'CUSTOM_DOMAINS', labelBn: 'কাস্টম ডোমেইন অনুরোধ', icon: Globe },
      ],
    },
    {
      groupKey: 'system',
      groupTitleBn: 'সিস্টেম',
      items: [
        { id: 'STAFF', labelBn: 'স্টাফ ও ভূমিকা', icon: UserCog },
        { id: 'AUDIT_LOGS', labelBn: 'নিরাপত্তা ও অডিট লগ', icon: ShieldCheck },
        { id: 'FEATURES', labelBn: 'ফিচার ফ্ল্যাগ ও হেলথ', icon: Sliders },
        { id: 'BRAND_POLICIES_CLEANUP', labelBn: 'ব্র্যান্ড ও নীতিমালা', icon: ShieldCheck },
        { id: 'TUTORIALS', labelBn: 'টিউটোরিয়াল', icon: Video },
        { id: 'SETTINGS', labelBn: 'সেটিংস ও নিরাপত্তা', icon: Settings },
      ],
    },
  ];

  const activeTabLabelBn = ADMIN_TAB_LABELS_BN[activeTab] || 'ড্যাশবোর্ড ওভারভিউ';

  return (
    <div className="zavora-admin-glass h-[100dvh] flex flex-col lg:flex-row overflow-hidden">
      {/* Ambient Aurora Mesh & Glowing Orbs */}
      <div className="zavora-aurora-layer" aria-hidden="true">
        <div className="zavora-aurora-orb zavora-aurora-orb-1" />
        <div className="zavora-aurora-orb zavora-aurora-orb-2" />
        <div className="zavora-aurora-orb zavora-aurora-orb-3" />
        <div className="zavora-aurora-grid" />
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-md z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Dark Glass Left Navigation Sidebar (Bottom-safe on mobile) */}
      <aside
        className={`zavora-glass-sidebar fixed inset-y-0 left-0 z-50 lg:relative text-slate-200 flex flex-col shrink-0 select-none h-full pb-[env(safe-area-inset-bottom)] transition-transform duration-200 lg:transition-all ${
          mobileMenuOpen ? 'translate-x-0 w-72 max-w-[85vw]' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[268px]'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between relative shrink-0">
          {!sidebarCollapsed ? (
            <div className="zavora-logo-plate rounded-xl bg-white/95 px-2.5 py-1.5 shadow-[0_6px_20px_-8px_rgba(16,185,129,0.5)]">
              <ZavoraLogo variant="compact" onClick={() => handleSelectAdminTab('OVERVIEW')} />
            </div>
          ) : (
            <div className="mx-auto zavora-logo-plate rounded-xl bg-white/95 p-1.5 shadow-[0_6px_20px_-8px_rgba(16,185,129,0.5)]">
              <ZavoraLogo iconOnly onClick={() => handleSelectAdminTab('OVERVIEW')} />
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? 'সাইডবার বড় করুন' : 'সাইডবার ছোট করুন'}
            className="hidden lg:flex w-6 h-6 rounded-full bg-slate-900/90 text-emerald-300 border border-white/20 shadow-[0_4px_14px_rgba(0,0,0,0.5)] items-center justify-center hover:bg-emerald-500/25 hover:text-white cursor-pointer absolute -right-3 top-1/2 -translate-y-1/2 z-30 transition-colors"
          >
            {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="মেনু বন্ধ করুন"
            className="lg:hidden p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 8 Grouped Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4 custom-scrollbar" aria-label="অ্যাডমিন নেভিগেশন">
          {navGroups
            .map((group) => ({
              ...group,
              items: group.items.filter((item) =>
                hasAdminTabAccess(adminStaffRole, item.id, effectiveFeaturePermissions)
              ),
            }))
            .filter((group) => group.items.length > 0)
            .map((group) => {
              const isExpanded = expandedNavGroups[group.groupKey] !== false;
              return (
                <div key={group.groupKey} className="space-y-1">
                  {!sidebarCollapsed && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNavGroups((prev) => ({
                          ...prev,
                          [group.groupKey]: !isExpanded,
                        }))
                      }
                      className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase text-slate-400/90 hover:text-emerald-200 transition-colors cursor-pointer"
                    >
                      <span>{group.groupTitleBn}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}

                  {(sidebarCollapsed || isExpanded) &&
                    group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        activeTab === item.id ||
                        (item.id === 'PLANS' && activeTab === 'PACKAGES_PAYMENT') ||
                        (item.id === 'INTEGRATIONS' && activeTab === 'SOURCES');
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAdminTab(item.id)}
                          title={sidebarCollapsed ? item.labelBn : undefined}
                          data-testid={`admin-tab-${item.id.toLowerCase()}`}
                          className={`w-full min-h-[40px] flex items-center ${
                            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                          } py-1.5 rounded-xl text-[13px] font-medium cursor-pointer ${
                            isActive
                              ? 'zavora-glass-nav-active font-semibold'
                              : 'zavora-glass-nav-item text-slate-300 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                                isActive
                                  ? 'bg-gradient-to-br from-emerald-400/35 to-indigo-500/40 text-white border border-white/25 shadow-[0_4px_12px_-4px_rgba(16,185,129,0.65)]'
                                  : 'bg-gradient-to-br from-white/10 to-white/4 text-slate-300 border border-white/10'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            {!sidebarCollapsed && <span className="truncate">{item.labelBn}</span>}
                          </div>
                          {!sidebarCollapsed && typeof item.badge === 'number' && item.badge > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/35 text-[10px] font-bold tabular-nums text-amber-200 shadow-[0_0_12px_-4px_rgba(251,191,36,0.7)] shrink-0 ml-2">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              );
            })}
        </nav>

        {/* Single User Block + Single Logout at Bottom of Sidebar */}
        <div className="p-3 border-t border-white/10 bg-slate-950/35 shrink-0">
          {!sidebarCollapsed ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full p-[2px] bg-gradient-to-br from-emerald-400 via-sky-400 to-violet-500 shrink-0 shadow-[0_0_16px_-4px_rgba(52,211,153,0.6)]">
                    <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-[11px] font-bold text-white">
                      {String(currentAdmin.fullName || 'A').trim().slice(0, 1).toUpperCase()}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {currentAdmin.fullName || 'অ্যাডমিন'}
                    </div>
                    <div className="text-[11px] text-emerald-200/80 truncate">
                      {getRoleBadgeBn(currentAdmin.role)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStaffSwitcherModal(true)}
                  className="text-[11px] text-sky-300 hover:text-white underline shrink-0 cursor-pointer"
                >
                  পরিবর্তন
                </button>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  data-testid="admin-logout-btn"
                  className="w-full h-9 px-3 rounded-xl bg-white/6 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 border border-white/12 hover:border-rose-400/40 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>লগআউট</span>
                </button>
              )}
            </div>
          ) : (
            onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="লগআউট"
                aria-label="লগআউট"
                data-testid="admin-logout-btn"
                className="w-full h-9 rounded-xl bg-white/8 hover:bg-rose-500/25 text-slate-200 hover:text-rose-200 border border-white/12 flex items-center justify-center cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )
          )}
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Floating Glass Top Bar */}
        <header className="mx-3 sm:mx-5 lg:mx-6 mt-3 h-14 sm:h-16 rounded-2xl zavora-glass-topbar px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 shrink-0 relative z-20">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-white/15 bg-white/6 text-slate-100 hover:bg-white/12 cursor-pointer shrink-0"
              aria-label="মেনু খুলুন"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1
              data-testid="admin-header-title"
              className="text-base sm:text-lg font-bold tracking-tight text-white truncate"
            >
              {activeTabLabelBn}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Search Glass Pill */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              data-testid="admin-global-search-btn"
              className="flex items-center gap-2 h-9 px-3 sm:px-3.5 rounded-full border border-white/15 bg-white/6 hover:bg-white/12 text-slate-200 text-xs font-medium cursor-pointer transition-all"
            >
              <Search className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">খুঁজুন...</span>
              <kbd className="hidden md:inline px-1.5 py-0.5 bg-slate-950/50 rounded-md border border-white/12 font-mono text-[10px] text-slate-300">
                ⌘K
              </kbd>
            </button>

            {/* Real Notification Bell with Glowing Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifDrawerOpen((prev) => !prev)}
                data-testid="admin-notification-bell"
                aria-label="অপেক্ষমাণ বিজ্ঞপ্তি"
                className="relative h-9 w-9 rounded-full border border-white/15 bg-white/6 hover:bg-white/12 text-slate-100 flex items-center justify-center cursor-pointer transition-all"
              >
                <Bell className="w-4 h-4" />
                {totalUnreadAlerts > 0 && (
                  <span
                    data-testid="admin-notification-count"
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-rose-500 to-amber-500 text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-[0_0_14px_rgba(244,63,94,0.85)]"
                  >
                    {totalUnreadAlerts > 99 ? '99+' : totalUnreadAlerts}
                  </span>
                )}
              </button>

              {notifDrawerOpen && (
                <div className="absolute right-0 mt-2.5 w-72 max-w-[calc(100vw-2rem)] rounded-2xl zavora-glass-card z-30 overflow-hidden zavora-admin-tab-enter">
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-white">অপেক্ষমাণ বিজ্ঞপ্তি</span>
                    <span className="text-[11px] font-semibold tabular-nums text-emerald-200">
                      মোট {totalUnreadAlerts}টি
                    </span>
                  </div>
                  <div className="divide-y divide-white/8 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('SELLER_APPLICATIONS')}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200">সেলার আবেদন</span>
                      <span className="font-bold tabular-nums text-amber-300">{pendingSellerAppsCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('RESELLER_APPLICATIONS')}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200">রিসেলার আবেদন</span>
                      <span className="font-bold tabular-nums text-amber-300">{pendingResellerAppsCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('MARKETPLACE_LISTINGS')}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200">মার্কেটপ্লেস লিস্টিং</span>
                      <span className="font-bold tabular-nums text-amber-300">{pendingMarketplaceCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('WITHDRAWALS')}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200">উত্তোলন অনুরোধ</span>
                      <span className="font-bold tabular-nums text-amber-300">{pendingWithdrawalsCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('SUPPORT_SERVICES')}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-white/8 cursor-pointer transition-colors"
                    >
                      <span className="text-slate-200">খোলা সাপোর্ট টিকেট</span>
                      <span className="font-bold tabular-nums text-amber-300">{openSupportTicketsCount}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Avatar Ring Indicator */}
            <button
              type="button"
              onClick={() => setShowStaffSwitcherModal(true)}
              title={`${currentAdmin.fullName || 'অ্যাডমিন'} · ${getRoleBadgeBn(currentAdmin.role)}`}
              aria-label="অ্যাডমিন প্রোফাইল"
              className="hidden sm:flex w-9 h-9 rounded-full p-[2px] bg-gradient-to-br from-emerald-400 via-sky-400 to-violet-500 shadow-[0_0_16px_-4px_rgba(99,102,241,0.75)] cursor-pointer shrink-0 hover:scale-105 transition-transform"
            >
              <span className="w-full h-full rounded-full bg-slate-950/95 flex items-center justify-center text-xs font-bold text-white">
                {String(currentAdmin.fullName || 'A').trim().slice(0, 1).toUpperCase()}
              </span>
            </button>

            {/* Primary Gradient Refresh Button */}
            <button
              type="button"
              onClick={() => {
                fetchConsole();
                fetchSellerApplications(true);
                fetchResellerApplications(true);
                setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));
              }}
              title={`সর্বশেষ আপডেট: ${lastSyncTime}`}
              className="h-9 px-3 sm:px-3.5 rounded-full zavora-btn-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>
          </div>
        </header>

        {/* Scrollable Main Content Workspace Area */}
        <main className="flex-1 overflow-y-auto px-3 sm:px-5 lg:px-6 pt-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] custom-scrollbar">
          <div key={activeTab} className="zavora-admin-tab-enter max-w-[1440px] w-full mx-auto space-y-6">

        {/* Action Feedback Banner */}
        {actionFeedback && (
          <div
            data-testid="admin-action-feedback"
            className={`p-4 rounded-2xl border flex items-center justify-between shadow-2xs ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs font-medium">
              {actionFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{actionFeedback.text}</span>
            </div>
            <button
              onClick={() => setActionFeedback(null)}
              className="text-xs font-mono uppercase underline ml-4 cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        )}

        {/* Global Search Overlay Modal (Bangla) */}
        {globalSearchOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-20 p-4"
            onClick={() => setGlobalSearchOpen(false)}
          >
            <div
              className="bg-white rounded-xl border border-slate-200 max-w-xl w-full overflow-hidden shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
                <Search className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="অর্ডার, সেলার, রিসেলার, স্টোর বা পণ্য খুঁজুন..."
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(false)}
                  aria-label="খোঁজা বন্ধ করুন"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-3 space-y-3 text-xs">
                {!globalSearchQuery.trim() ? (
                  <p className="text-slate-500 text-center py-8">
                    খুঁজতে টাইপ করুন — অর্ডার নম্বর, নাম, ইমেইল, স্টোর বা পণ্যের নাম
                  </p>
                ) : (() => {
                  const q = globalSearchQuery.trim().toLowerCase();
                  const matchedOrders = (data?.orders || []).filter((o: any) =>
                    String(o.orderNumber || "").toLowerCase().includes(q) ||
                    String(o.customerName || "").toLowerCase().includes(q)
                  ).slice(0, 4);
                  const matchedUsers = (data?.users || []).filter((u: any) =>
                    String(u.fullName || "").toLowerCase().includes(q) ||
                    String(u.email || "").toLowerCase().includes(q) ||
                    String(u.phone || "").toLowerCase().includes(q)
                  ).slice(0, 4);
                  const matchedStores = (data?.stores || []).filter((s: any) =>
                    String(s.storeName || "").toLowerCase().includes(q) ||
                    String(s.storeSlug || "").toLowerCase().includes(q)
                  ).slice(0, 4);
                  const matchedProducts = (data?.resellerProducts || []).filter((pr: any) =>
                    String(pr.title || pr.name || "").toLowerCase().includes(q) ||
                    String(pr.sku || "").toLowerCase().includes(q)
                  ).slice(0, 4);
                  const totalHits = matchedOrders.length + matchedUsers.length + matchedStores.length + matchedProducts.length;
                  if (totalHits === 0) {
                    return (
                      <p className="text-slate-500 text-center py-8">
                        “{globalSearchQuery}” এর জন্য কোনো ফলাফল পাওয়া যায়নি
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-3">
                      {matchedOrders.length > 0 && (
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 px-2 pb-1">অর্ডার</div>
                          {matchedOrders.map((o: any) => (
                            <button
                              type="button"
                              key={o.id}
                              onClick={() => {
                                setGlobalSearchOpen(false);
                                handleSelectAdminTab('ORDERS');
                              }}
                              className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between text-left"
                            >
                              <span className="font-medium text-slate-900 truncate">
                                #{o.orderNumber} — {o.customerName || "গ্রাহক"}
                              </span>
                              <span className="tabular-nums font-semibold text-slate-700 shrink-0 ml-2">
                                ৳{Number(o.totalAmountBdt || 0).toLocaleString("bn-BD")}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {matchedUsers.length > 0 && (
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 px-2 pb-1">ব্যবহারকারী</div>
                          {matchedUsers.map((u: any) => {
                            const r = String(u.role || "").toUpperCase();
                            const destTab =
                              r === "SELLER"
                                ? 'SELLER_APPLICATIONS'
                                : r === "RESELLER"
                                  ? 'RESELLERS'
                                  : 'USER_MANAGEMENT';
                            return (
                              <button
                                type="button"
                                key={u.uid}
                                onClick={() => {
                                  setGlobalSearchOpen(false);
                                  handleSelectAdminTab(destTab);
                                }}
                                className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between text-left gap-2"
                              >
                                <span className="font-medium text-slate-900 truncate">
                                  {u.fullName || u.email} {u.email ? `(${u.email})` : ""}
                                </span>
                                <span className="text-[11px] text-slate-500 shrink-0">
                                  {getRoleBadgeBn(u.role)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {matchedStores.length > 0 && (
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 px-2 pb-1">স্টোর</div>
                          {matchedStores.map((s: any) => (
                            <button
                              type="button"
                              key={s.id || s.storeSlug}
                              onClick={() => {
                                setGlobalSearchOpen(false);
                                handleSelectAdminTab('STORES');
                              }}
                              className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between text-left gap-2"
                            >
                              <span className="font-medium text-slate-900 truncate">{s.storeName}</span>
                              <span className="text-[11px] font-mono text-slate-500 shrink-0">/{s.storeSlug}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {matchedProducts.length > 0 && (
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 px-2 pb-1">পণ্য</div>
                          {matchedProducts.map((pr: any) => (
                            <button
                              type="button"
                              key={pr.id}
                              onClick={() => {
                                setGlobalSearchOpen(false);
                                handleSelectAdminTab('PRODUCTS');
                              }}
                              className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center justify-between text-left gap-2"
                            >
                              <span className="font-medium text-slate-900 truncate">{pr.title || pr.name}</span>
                              <span className="text-[11px] tabular-nums text-slate-600 shrink-0">
                                ৳{Number(pr.sellingPriceBdt || pr.priceBdt || 0).toLocaleString("bn-BD")}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Purpose-Built Admin Command Centre Overview */}
        {activeTab === 'OVERVIEW' && (
          <AdminDashboardOverview data={data} onNavigateTab={handleSelectAdminTab} />
        )}

        {/* ================================================================
            DEDICATED SECTION: USER MANAGEMENT (Customer & User Registration Monitoring)
        ================================================================ */}
        {activeTab === 'USER_MANAGEMENT' && (
          <AdminUsersView
            data={data}
            currentAdminUid={currentAdmin?.uid || ''}
            onUpdateUserStatus={async (uid, nextStatus, reason) => {
              await handleUpdateUserAccount(uid, {
                accountStatus: nextStatus,
                internalNotes: reason || undefined,
                notificationMessageBn: reason || undefined,
              });
            }}
          />
        )}

        {/* USER DETAILS, STORE-WISE ORDER SUMMARY & PROFILE MODAL */}
        {selectedUserDetailModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div
              data-testid="admin-user-detail-modal"
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 sm:p-6 space-y-5 text-xs my-8 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {String(selectedUserDetailModal.fullName || 'U')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedUserDetailModal.fullName}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-500">
                      UID: {selectedUserDetailModal.uid} · Role: {getRoleBadgeBn(selectedUserDetailModal.role)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      const u = selectedUserDetailModal;
                      setSelectedUserDetailModal(null);
                      const uNorm = normalizeAppRole(u.role);
                      if (uNorm === 'reseller' || uNorm === 'seller') {
                        openResellerReportModal(u, u.storeSlug, e);
                      } else {
                        const matchedOrd =
                          (data?.orders || []).find(
                            (o: any) =>
                              o.customerUid === u.uid ||
                              (u.phone && o.customerPhone === u.phone)
                          ) || {
                            id: u.id || 999,
                            orderNumber: `USR-${String(u.uid || '100').slice(-4).toUpperCase()}`,
                            customerUid: u.uid,
                            customerName: u.fullName || 'Customer',
                            customerPhone: u.phone || '01700000000',
                            customerEmail: u.email || '',
                            shippingAddress: u.address || 'Dhaka, Bangladesh',
                            district: 'Dhaka',
                            storeSlug: 'main',
                            paymentMethod: 'COD',
                            paymentStatus: 'UNPAID',
                            orderStatus: 'DELIVERED',
                            totalAmountBdt: u.totalSpentBdt || 0,
                            createdAt: u.createdAt || new Date().toISOString(),
                          };
                        openCustomerPerformanceModal(matchedOrd, e);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'পারফরম্যান্স দেখুন' : 'View Performance'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUserDetailModal(null)}
                    className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* User Profile, Registration Date & Created Date Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'ইমেইল অ্যাড্রেস' : 'Email Address'}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 break-all">
                    {selectedUserDetailModal.email}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedUserDetailModal.phone || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'অ্যাকাউন্ট স্ট্যাটাস ও রোল' : 'Account Status & Role'}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedUserDetailModal.accountStatus || 'APPROVED'} ({selectedUserDetailModal.role})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'রেজিস্ট্রেশন ডেট (Registration Date)' : 'Registration Date'}
                  </span>
                  <span className="font-mono text-slate-800 font-semibold">
                    {selectedUserDetailModal.registeredAt || selectedUserDetailModal.createdAt
                      ? new Date(
                          selectedUserDetailModal.registeredAt || selectedUserDetailModal.createdAt
                        ).toLocaleString()
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'ক্রিয়েট ডেট (Created Date)' : 'Created Date'}
                  </span>
                  <span className="font-mono text-slate-800 font-semibold">
                    {selectedUserDetailModal.createdAt
                      ? new Date(selectedUserDetailModal.createdAt).toLocaleString()
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'সর্বশেষ লগইন (Last Login)' : 'Last Login Time'}
                  </span>
                  <span className="font-mono text-slate-800">
                    {selectedUserDetailModal.lastLoginAt
                      ? new Date(selectedUserDetailModal.lastLoginAt).toLocaleString()
                      : '—'}
                  </span>
                </div>
                <div className="sm:col-span-3 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    {lang === 'bn' ? 'সংরক্ষিত ঠিকানা (Saved Address)' : 'Saved Address'}
                  </span>
                  <span className="text-slate-800">
                    {selectedUserDetailModal.address || 'No default address saved'}
                  </span>
                </div>
              </div>

              {/* Account Controls (Activate / Deactivate / Block / Unblock / Verify) */}
              {String(selectedUserDetailModal.rawRole || selectedUserDetailModal.role || '').toUpperCase() !== 'SUPER_ADMIN' && selectedUserDetailModal.uid !== 'usr_super_admin' && (
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'অ্যাকাউন্ট স্ট্যাটাস ও ভেরিফিকেশন কন্ট্রোল'
                      : 'Account Governance & Status Controls'}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUserAccount(selectedUserDetailModal.uid, {
                          accountStatus: 'APPROVED',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Activate / Unblock</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUserAccount(selectedUserDetailModal.uid, {
                          accountStatus: 'DISABLED',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
                    >
                      Deactivate Account
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUserAccount(selectedUserDetailModal.uid, {
                          accountStatus: 'SUSPENDED',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Block / Suspend</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUserAccount(selectedUserDetailModal.uid, {
                          emailVerified: !selectedUserDetailModal.emailVerified,
                          phoneVerified: !selectedUserDetailModal.phoneVerified,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
                    >
                      {selectedUserDetailModal.emailVerified ? 'Mark Unverified' : 'Mark Verified'}
                    </button>
                  </div>
                </div>
              )}

              {/* Store-wise Order Breakdown + Order History */}
              {(() => {
                const userOrders = (data?.orders || []).filter(
                  (o: any) =>
                    o.customerUid === selectedUserDetailModal.uid ||
                    o.resellerUid === selectedUserDetailModal.uid ||
                    (selectedUserDetailModal.phone &&
                      o.customerPhone === selectedUserDetailModal.phone)
                );

                const allStores = data?.stores || [];
                const storeStatsMap: Record<
                  string,
                  {
                    storeName: string;
                    storeSlug: string;
                    ownerUid?: string;
                    ordersCount: number;
                    totalSpentBdt: number;
                  }
                > = {};

                userOrders.forEach((ord: any) => {
                  const matchedStore = allStores.find(
                    (s: any) =>
                      (ord.storeId && Number(s.id) === Number(ord.storeId)) ||
                      (ord.storeSlug && s.slug === ord.storeSlug) ||
                      (ord.resellerUid && s.ownerUid === ord.resellerUid)
                  );
                  const storeKey = String(
                    matchedStore?.slug || ord.storeSlug || ord.storeId || 'zavora-main-marketplace'
                  );
                  const resolvedName =
                    matchedStore?.name ||
                    ord.storeName ||
                    (ord.storeId === 1
                      ? 'Dhaka Style Studio'
                      : ord.storeId === 2
                      ? 'Studio Connect BD'
                      : ord.storeSlug
                      ? ord.storeSlug
                          .split('-')
                          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
                          .join(' ')
                      : 'ZAVORA Express Marketplace');

                  if (!storeStatsMap[storeKey]) {
                    storeStatsMap[storeKey] = {
                      storeName: resolvedName,
                      storeSlug: matchedStore?.slug || ord.storeSlug || 'main',
                      ownerUid: matchedStore?.ownerUid || ord.resellerUid,
                      ordersCount: 0,
                      totalSpentBdt: 0,
                    };
                  }
                  storeStatsMap[storeKey].ordersCount += 1;
                  storeStatsMap[storeKey].totalSpentBdt += Number(ord.totalAmountBdt || 0);
                });

                const storeBreakdownList = Object.values(storeStatsMap);

                return (
                  <div className="space-y-4">
                    {/* Store-wise Order Breakdown Section */}
                    <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Store className="w-4 h-4 text-indigo-600" />
                          <span>
                            {lang === 'bn'
                              ? 'কোন স্টোর থেকে কতগুলো অর্ডার করেছে (Store-wise Order Breakdown)'
                              : 'Orders Placed Per Store (Store-wise Breakdown)'}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-mono text-[10px] font-bold">
                          {storeBreakdownList.length}{' '}
                          {lang === 'bn' ? 'টি স্টোর' : 'Store(s)'}
                        </span>
                      </div>

                      {storeBreakdownList.length === 0 ? (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 text-center text-slate-400">
                          {lang === 'bn'
                            ? 'এই ইউজার এখনো কোনো স্টোর থেকে অর্ডার করেননি।'
                            : 'No store orders recorded for this user yet.'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {storeBreakdownList.map((st) => (
                            <div
                              key={st.storeSlug}
                              className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 shadow-2xs"
                            >
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    setSelectedUserDetailModal(null);
                                    openResellerReportModal(
                                      st.ownerUid || st.storeSlug,
                                      st.storeSlug,
                                      e
                                    );
                                  }}
                                  className="font-bold text-slate-900 hover:text-indigo-600 hover:underline text-left truncate block cursor-pointer"
                                >
                                  {st.storeName}
                                </button>
                                <div className="text-[10px] font-mono text-slate-400 truncate">
                                  /store/{st.storeSlug}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-bold text-[11px]">
                                  {st.ordersCount} {lang === 'bn' ? 'টি অর্ডার' : 'Orders'}
                                </span>
                                <div className="font-mono font-bold text-emerald-700 text-[11px] mt-0.5">
                                  {formatBdt(st.totalSpentBdt, lang)}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Chronological Order History */}
                    <div className="space-y-2">
                      <div className="font-bold text-slate-900 flex items-center justify-between">
                        <span>
                          {lang === 'bn'
                            ? `ইউজারের সকল অর্ডার হিস্ট্রি (${userOrders.length})`
                            : `User's Order History (${userOrders.length})`}
                        </span>
                        <span className="font-mono text-slate-500">
                          Total Spent: {formatBdt(selectedUserDetailModal.totalSpentBdt || 0, lang)}
                        </span>
                      </div>

                      {userOrders.length === 0 ? (
                        <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-400">
                          No orders placed by this user yet.
                        </div>
                      ) : (
                        <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                          {userOrders.map((ord: any) => {
                            const matchedStore = allStores.find(
                              (s: any) =>
                                (ord.storeId && Number(s.id) === Number(ord.storeId)) ||
                                (ord.storeSlug && s.slug === ord.storeSlug)
                            );
                            const ordStoreName =
                              matchedStore?.name ||
                              ord.storeName ||
                              (ord.storeId === 1
                                ? 'Dhaka Style Studio'
                                : ord.storeId === 2
                                ? 'Studio Connect BD'
                                : ord.storeSlug || 'ZAVORA Marketplace');
                            return (
                              <div
                                key={ord.id}
                                className="p-3 flex items-center justify-between hover:bg-slate-50 gap-2"
                              >
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-slate-900">
                                      #{ord.customerOrderNumber || ord.orderNumber}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                                      {ordStoreName}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {ord.createdAt
                                      ? new Date(ord.createdAt).toLocaleString()
                                      : ''}{' '}
                                    · {ord.paymentMethod}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-mono font-bold text-slate-900">
                                    {formatBdt(ord.totalAmountBdt, lang)}
                                  </div>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {ord.orderStatus}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}


        {/* REFUNDS & DISPUTES (REAL WORKFLOW + CLEAN LOSS/DAMAGE SECTION) */}
        {activeTab === 'PRODUCT_LOSS_DAMAGE' && (
          <AdminRefundsDisputesView
            token={token}
            onRefreshConsole={() => fetchConsole(true)}
            onShowNotice={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* TUTORIAL MANAGEMENT TAB */}
        {activeTab === 'TUTORIALS' && (
          <AdminTutorialManagementView
            lang={lang}
            tutorials={tutorialsList}
            resellersList={data?.users?.filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role))) || []}
            onSaveTutorial={handleSaveTutorial}
            onDeleteTutorial={handleDeleteTutorial}
          />
        )}

        {/* ================================================================
            SELLER ENTRY APPLICATIONS MANAGEMENT (PROMPT 2)
        ================================================================ */}
        {activeTab === 'SELLER_APPLICATIONS' && (
          <AdminApplicationsView
            kind="seller"
            applications={sellerAppsList}
            loading={sellerAppsLoading}
            onRefresh={() => fetchSellerApplications(false)}
            onAction={(uid, action, reason) =>
              handleApplicationDecision('seller', uid, action, reason)
            }
          />
        )}

        {/* ================================================================
            RESELLER ENTRY APPLICATIONS MANAGEMENT (PROMPT 3)
        ================================================================ */}
        {activeTab === 'RESELLER_APPLICATIONS' && (
          <AdminApplicationsView
            kind="reseller"
            applications={resellerAppsList}
            loading={resellerAppsLoading}
            onRefresh={() => fetchResellerApplications(false)}
            onAction={(uid, action, reason) =>
              handleApplicationDecision('reseller', uid, action, reason)
            }
          />
        )}

        {/* ================================================================
            SECTION 3 & 8: RESELLER APPLICATION & PLAN ASSIGNMENT MANAGEMENT
        ================================================================ */}
        {activeTab === 'RESELLERS' && (
          <AdminVendorsManagementView
            data={data}
            currentAdminUid={currentAdmin?.uid || ''}
            onUpdateVendorStatus={async (uid, nextStatus, reason) => {
              await handleUpdateUserAccount(uid, {
                accountStatus: nextStatus,
                internalNotes: reason || undefined,
                notificationMessageBn: reason || undefined,
              });
            }}
            onUpdateVendorPlan={async (uid, planId) => {
              await handleUpdateUserAccount(uid, { planId });
            }}
            onOpenPerformance={(vendor) => {
              handleSelectAdminTab('RESELLER_PERFORMANCE');
              if (hasFeaturePerm('reseller_performance.open_detail')) {
                handleSelectResellerPerfUid(vendor.uid);
              }
            }}
          />
        )}

        {/* ================================================================
            SECTION 4: GLOBAL RESELLER ORDER OBSERVATION (READ-ONLY DEFAULT)
        ================================================================ */}
        {activeTab === 'ORDERS' && (
          selectedCustomerForReport ? (
            <AdminCustomerPerformancePageView
              lang={lang}
              customerSeedOrder={selectedCustomerForReport}
              allOrders={data?.orders || []}
              allStores={data?.stores || []}
              allUsers={data?.users || []}
              resolveOrderItemDetails={resolveOrderItemDetails}
              customerRecordKey={getCustomerRecordKey(
                selectedCustomerForReport.customerPhone,
                selectedCustomerForReport.customerName
              )}
              savedCustomerRecord={
                customerAddedRecords[
                  getCustomerRecordKey(
                    selectedCustomerForReport.customerPhone,
                    selectedCustomerForReport.customerName
                  )
                ]
              }
              initialNoteInput={customerNoteInput}
              initialAddedInfoInput={customerAddedInfoInput}
              onSaveCustomerRecord={handleSaveCustomerAddedRecord}
              onBack={() => setSelectedCustomerForReport(null)}
              onOpenResellerPerformance={(uid, slug) => {
                setSelectedCustomerForReport(null);
                openResellerReportModal(uid, slug);
              }}
              onOpenStorefront={onOpenStorefront}
              onInspectOrder={(ord) => {
                setSelectedCustomerForReport(null);
                setSelectedOrderDetail(ord);
              }}
              getWhatsAppUrl={getWhatsAppUrl}
            />
          ) : (
            <AdminOrdersView
              token={token}
              orders={data?.orders || []}
              stores={data?.stores || []}
              users={data?.users || []}
              onRefresh={() => fetchConsole(true)}
              onOpenCustomerReport={(ord) => setSelectedCustomerForReport(ord)}
              onShowNotice={(type, text) => setActionFeedback({ type, text })}
              resolveOrderItemDetails={resolveOrderItemDetails}
            />
          )
        )}

        {/* ================================================================
            SECTION 5: RESELLER SALES LEADERBOARD & PERFORMANCE RANKING
        ================================================================ */}
        {activeTab === 'LEADERBOARD' && (() => {
          const top1 = sortedLeaderboard[0];
          const top2 = sortedLeaderboard[1];
          const top3 = sortedLeaderboard[2];

          return (
            <div className="space-y-6">
              {/* Podium Showcase for Top 3 Resellers */}
              {sortedLeaderboard.length > 0 && (
                <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-900/60 pb-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-bold font-mono">
                        <Trophy className="w-3.5 h-3.5 text-amber-400" />
                        <span>PLATFORM TOP PERFORMERS</span>
                      </div>
                      <h2 className="text-xl font-black text-white mt-1">
                        {lang === 'bn' ? 'রিসেলার পারফর্মেন্স লিডারবোর্ড পডিয়াম' : 'Reseller Performance Podium'}
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {lang === 'bn' ? `মোট অ্যাক্টিভ রিসেলার: ${sortedLeaderboard.length} জন` : `Active Resellers Ranked: ${sortedLeaderboard.length}`}
                    </span>
                  </div>

                  {/* Podium Cards Grid (Top 2 | Top 1 | Top 3) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
                    {/* Rank 2 (Silver) */}
                    {top2 ? (
                      <div
                        onClick={() => setSelectedLeaderboardProfile(top2)}
                        className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-2xl p-5 cursor-pointer transition-all hover:scale-[1.02] shadow-lg flex flex-col items-center text-center relative"
                      >
                        <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-slate-300 text-slate-900 text-[10px] font-extrabold font-mono uppercase shadow-xs flex items-center gap-1">
                          <Medal className="w-3 h-3 text-slate-700" />
                          <span>RANK #2 • SILVER</span>
                        </div>
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-slate-300 to-slate-100 text-slate-900 font-black text-2xl flex items-center justify-center mt-2 shadow-md border border-white/20">
                          {top2.fullName?.charAt(0)?.toUpperCase() || 'R'}
                        </div>
                        <h3 className="font-bold text-white text-base mt-2.5 truncate w-full">
                          {top2.fullName}
                        </h3>
                        <p className="text-xs text-slate-300 font-mono">
                          {top2.storeName}
                        </p>
                        <div className="mt-3 py-2 px-3 rounded-xl bg-slate-900/60 w-full font-mono space-y-1 text-xs">
                          <div className="text-emerald-400 font-bold text-sm">
                            {formatBdt(top2.completedSalesBdt, lang)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {top2.deliveredOrderCount} Orders ({top2.fulfillmentCompletionRate}%)
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {/* Rank 1 (Gold - Center & Elevated) */}
                    {top1 ? (
                      <div
                        onClick={() => setSelectedLeaderboardProfile(top1)}
                        className="bg-gradient-to-b from-indigo-900/90 to-purple-950/90 hover:from-indigo-900 border-2 border-amber-400/80 rounded-2xl p-6 cursor-pointer transition-all hover:scale-[1.03] shadow-2xl flex flex-col items-center text-center relative md:-translate-y-2"
                      >
                        <div className="absolute -top-4 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black font-mono uppercase shadow-md flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-slate-950 fill-slate-950" />
                          <span>RANK #1 • CHAMPION</span>
                        </div>
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 text-slate-950 font-black text-3xl flex items-center justify-center mt-2 shadow-xl border-2 border-amber-200">
                          {top1.fullName?.charAt(0)?.toUpperCase() || 'C'}
                        </div>
                        <h3 className="font-extrabold text-white text-lg mt-3 truncate w-full">
                          {top1.fullName}
                        </h3>
                        <p className="text-xs text-amber-200/90 font-mono font-semibold">
                          {top1.storeName} ({top1.storeSlug ? `/store/${top1.storeSlug}` : ''})
                        </p>
                        <div className="mt-4 py-2.5 px-4 rounded-xl bg-slate-950/70 w-full font-mono space-y-1">
                          <div className="text-emerald-400 font-extrabold text-base">
                            {formatBdt(top1.completedSalesBdt, lang)}
                          </div>
                          <div className="text-xs text-slate-300 font-semibold">
                            {top1.deliveredOrderCount} Orders Delivered ({top1.fulfillmentCompletionRate}% Completion)
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {/* Rank 3 (Bronze) */}
                    {top3 ? (
                      <div
                        onClick={() => setSelectedLeaderboardProfile(top3)}
                        className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-2xl p-5 cursor-pointer transition-all hover:scale-[1.02] shadow-lg flex flex-col items-center text-center relative"
                      >
                        <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-amber-700/80 text-amber-100 text-[10px] font-extrabold font-mono uppercase shadow-xs flex items-center gap-1">
                          <Award className="w-3 h-3 text-amber-200" />
                          <span>RANK #3 • BRONZE</span>
                        </div>
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-700 to-amber-600 text-white font-black text-2xl flex items-center justify-center mt-2 shadow-md border border-white/20">
                          {top3.fullName?.charAt(0)?.toUpperCase() || 'R'}
                        </div>
                        <h3 className="font-bold text-white text-base mt-2.5 truncate w-full">
                          {top3.fullName}
                        </h3>
                        <p className="text-xs text-slate-300 font-mono">
                          {top3.storeName}
                        </p>
                        <div className="mt-3 py-2 px-3 rounded-xl bg-slate-900/60 w-full font-mono space-y-1 text-xs">
                          <div className="text-emerald-400 font-bold text-sm">
                            {formatBdt(top3.completedSalesBdt, lang)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {top3.deliveredOrderCount} Orders ({top3.fulfillmentCompletionRate}%)
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              {/* Leaderboard Filter & Sort Controls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-2xs">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1 font-bold">
                    RANK & SORT BY METRIC
                  </label>
                  <select
                    value={leaderboardSortBy}
                    onChange={(e) => setLeaderboardSortBy(e.target.value as LeaderboardSortField)}
                    data-testid="leaderboard-sort-select"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="completedSalesBdt">Highest Completed Sales (Delivered & Paid)</option>
                    <option value="totalOrderCount">Highest Total Order Count</option>
                    <option value="deliveredOrderCount">Highest Delivered Orders</option>
                    <option value="grossOrderValueBdt">Highest Gross Order Value</option>
                    <option value="platformCommissionBdt">Highest Commission Generated</option>
                    <option value="activeProductCount">Highest Active Product Count</option>
                    <option value="fulfillmentCompletionRate">Best Fulfillment Completion Rate (%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1 font-bold">
                    FILTER BY SUBSCRIPTION PLAN
                  </label>
                  <select
                    value={leaderboardPlanFilter}
                    onChange={(e) => setLeaderboardPlanFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All Plans</option>
                    <option value="plan_free">Free Plan</option>
                    <option value="plan_starter">Starter Plan</option>
                    <option value="plan_pro">Pro Plan</option>
                    <option value="plan_vip">VIP Plan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1 font-bold">
                    FILTER BY ACCOUNT STATUS
                  </label>
                  <select
                    value={leaderboardStatusFilter}
                    onChange={(e) => setLeaderboardStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1 font-bold">
                    TIME HORIZON
                  </label>
                  <select
                    value={leaderboardDateRange}
                    onChange={(e) => setLeaderboardDateRange(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">All-Time Authorized Records</option>
                    <option value="30D">Last 30 Days</option>
                    <option value="7D">Last 7 Days</option>
                  </select>
                </div>
              </div>

              {/* Full Leaderboard Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>{lang === 'bn' ? 'সম্পূর্ণ রিসেলার র্যাঙ্কিং তালিকা' : 'Full Reseller Ranking Table'}</span>
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    Showing {sortedLeaderboard.length} ranked reseller(s)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                        <th className="py-3.5 px-4 font-bold">Rank</th>
                        <th className="py-3.5 px-4 font-bold">Reseller & Store Profile</th>
                        <th className="py-3.5 px-4 font-bold">Plan / Status</th>
                        <th className="py-3.5 px-4 font-bold">Completed Sales</th>
                        <th className="py-3.5 px-4 font-bold">Gross Sales</th>
                        <th className="py-3.5 px-4 font-bold">Orders (Deliv / Total)</th>
                        <th className="py-3.5 px-4 font-bold">Commission</th>
                        <th className="py-3.5 px-4 font-bold">Fulfillment Rate</th>
                        <th className="py-3.5 px-4 text-right font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {sortedLeaderboard.map((row: any) => {
                        const rankBadge =
                          row.rank === 1 ? (
                            <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-mono font-black flex items-center justify-center text-xs shadow-2xs">
                              #1
                            </span>
                          ) : row.rank === 2 ? (
                            <span className="w-7 h-7 rounded-lg bg-slate-200 text-slate-900 border border-slate-300 font-mono font-black flex items-center justify-center text-xs shadow-2xs">
                              #2
                            </span>
                          ) : row.rank === 3 ? (
                            <span className="w-7 h-7 rounded-lg bg-amber-800/10 text-amber-800 border border-amber-300/60 font-mono font-black flex items-center justify-center text-xs shadow-2xs">
                              #3
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-slate-500 pl-1">
                              #{row.rank}
                            </span>
                          );

                        return (
                          <tr
                            key={row.resellerUid}
                            onClick={() => setSelectedLeaderboardProfile(row)}
                            className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                          >
                            <td className="py-4 px-4">{rankBadge}</td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 font-bold text-indigo-700 flex items-center justify-center text-xs shrink-0">
                                  {row.fullName?.charAt(0)?.toUpperCase() || 'R'}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900 text-sm">{row.fullName}</div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    {row.storeName} {row.storeSlug ? `(/store/${row.storeSlug})` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4 font-mono text-[11px]">
                              <span className="uppercase font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                                {row.planId.replace('plan_', '')}
                              </span>
                              <span className="mx-1.5 text-slate-300">•</span>
                              <span className="font-medium text-slate-600">{row.accountStatus}</span>
                            </td>
                            <td className="py-4 px-4 font-mono font-bold text-emerald-700 text-sm">
                              {formatBdt(row.completedSalesBdt, lang)}
                            </td>
                            <td className="py-4 px-4 font-mono text-slate-800">
                              {formatBdt(row.grossOrderValueBdt, lang)}
                            </td>
                            <td className="py-4 px-4 font-mono">
                              <span className="font-bold text-slate-900">{row.deliveredOrderCount}</span>{' '}
                              / {row.totalOrderCount}
                              {row.cancelledOrderCount > 0 && (
                                <span className="text-rose-600 ml-1 text-[11px]">
                                  ({row.cancelledOrderCount} canc.)
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 font-mono text-indigo-700 font-semibold">
                              {formatBdt(row.platformCommissionBdt, lang)}
                            </td>
                            <td className="py-4 px-4 font-mono font-bold">
                              <span
                                className={`px-2.5 py-1 rounded-md text-[11px] ${
                                  row.fulfillmentCompletionRate >= 60
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {row.fulfillmentCompletionRate}%
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <button
                                type="button"
                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border border-slate-200 text-xs font-bold transition cursor-pointer"
                              >
                                Inspect Profile
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Reseller Performance Profile Modal */}
              {selectedLeaderboardProfile && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-xs font-mono uppercase text-indigo-600 font-bold px-2.5 py-0.5 rounded bg-indigo-50 border border-indigo-200">
                          RANK #{selectedLeaderboardProfile.rank} RESELLER PERFORMANCE PROFILE
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 mt-1">
                          {selectedLeaderboardProfile.fullName} — {selectedLeaderboardProfile.storeName}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedLeaderboardProfile(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="text-[10px] font-mono uppercase text-emerald-700 font-bold">
                          COMPLETED SALES
                        </div>
                        <div className="text-xl font-bold font-mono text-emerald-900 mt-1">
                          {formatBdt(selectedLeaderboardProfile.completedSalesBdt, lang)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                          GROSS ORDER VALUE
                        </div>
                        <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                          {formatBdt(selectedLeaderboardProfile.grossOrderValueBdt, lang)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                        <div className="text-[10px] font-mono uppercase text-indigo-700 font-bold">
                          FULFILLMENT COMPLETION
                        </div>
                        <div className="text-xl font-bold font-mono text-indigo-900 mt-1">
                          {selectedLeaderboardProfile.fulfillmentCompletionRate}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      {selectedLeaderboardProfile.storeSlug ? (
                        <button
                          type="button"
                          onClick={() => onOpenStorefront(selectedLeaderboardProfile.storeSlug)}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Visit Storefront (/store/{selectedLeaderboardProfile.storeSlug})</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No published storefront</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedLeaderboardProfile(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-bold cursor-pointer transition"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ================================================================
            SECTION 8: STORES GOVERNANCE & MULTI-STOREFRONT CONTROL
        ================================================================ */}
        {activeTab === 'STORES' && (
          <AdminStoresView
            data={data}
            onUpdateStore={handleAdminUpdateStore}
            onNavigateCustomDomains={() => handleSelectAdminTab('CUSTOM_DOMAINS')}
          />
        )}

        {/* ================================================================
            SUPER ADMIN CUSTOM DOMAINS GOVERNANCE TAB
        ================================================================ */}
        {activeTab === 'CUSTOM_DOMAINS' && (
          <AdminCustomDomainsRebuildView
            token={activeToken || token}
            onOpenStorefront={(slug) => onOpenStorefront(slug)}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            SECTION 9: RESELLER PRODUCTS AUDIT & DUPLICATE REVIEW
        ================================================================ */}
        {activeTab === 'PRODUCTS' && (
          adminPerformanceProduct ? (
            <ProductPerformanceDashboardView
              productId={adminPerformanceProduct.id}
              catalogType={adminPerformanceProduct.catalogType}
              viewerRole="ADMIN"
              lang={lang}
              onBackToProducts={closeAdminProductPerformance}
              onOpenOrderInManager={() => {
                closeAdminProductPerformance();
                setActiveTab('ORDERS');
              }}
            />
          ) : (
            <AdminProductsView
              data={data}
              onApproveMarketplace={async (productId) => {
                const tok = activeToken || token || getRoleToken('admin') || '';
                const res = await fetch(`/api/admin/marketplace/listings/${productId}/approve`, {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${tok}` },
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json?.error || 'অনুমোদন করা যায়নি।');
                setActionFeedback({ type: 'success', text: 'পণ্যটি মার্কেটপ্লেসে অনুমোদিত হয়েছে।' });
                await fetchConsole(true);
              }}
              onRejectMarketplace={async (productId, reason) => {
                const tok = activeToken || token || getRoleToken('admin') || '';
                const res = await fetch(`/api/admin/marketplace/listings/${productId}/reject`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${tok}`,
                  },
                  body: JSON.stringify({ reason }),
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json?.error || 'প্রত্যাখ্যান করা যায়নি।');
                setActionFeedback({ type: 'success', text: 'পণ্যটি মার্কেটপ্লেস থেকে প্রত্যাখ্যাত হয়েছে।' });
                await fetchConsole(true);
              }}
              onOpenProductPerformance={(prod) => openAdminProductPerformance(prod, 'RESELLER')}
            />
          )
        )}

        {/* ================================================================
            PROMPT 5: MARKETPLACE LISTING APPROVAL & MASTER SWITCH
        ================================================================ */}
        {activeTab === 'MARKETPLACE_LISTINGS' && (
          <AdminMarketplaceListingsView
            token={activeToken || token || getRoleToken('admin') || ''}
            onChanged={() => fetchConsole(true)}
          />
        )}

        {/* ================================================================
            MARKETPLACE CATALOG MODULE
        ================================================================ */}
        {activeTab === 'MARKETPLACE_CATALOG' && (
          adminPerformanceProduct ? (
            <ProductPerformanceDashboardView
              productId={adminPerformanceProduct.id}
              catalogType={adminPerformanceProduct.catalogType}
              viewerRole="ADMIN"
              lang={lang}
              onBackToProducts={closeAdminProductPerformance}
              onOpenOrderInManager={() => {
                closeAdminProductPerformance();
                setActiveTab('ORDERS');
              }}
            />
          ) : (
            <AdminCategoriesCatalogView
              data={data}
              token={activeToken || token || getRoleToken('admin') || ''}
              onRefresh={() => fetchConsole(true)}
            />
          )
        )}

        {/* ================================================================
            CATEGORIES, HIERARCHY & RESELLER REQUESTS MODULE
        ================================================================ */}
        {activeTab === 'CATEGORIES' && (
          <AdminCategoriesCatalogView
            data={data}
            token={activeToken || token || getRoleToken('admin') || ''}
            onRefresh={() => fetchConsole(true)}
          />
        )}

        {/* ================================================================
            EXTERNAL BRANDS MODULE
        ================================================================ */}
        {activeTab === 'BRANDS' && (
          <div className="space-y-6">
            {hasPerm('manage_integrations') && (
              <form
                onSubmit={handleCreateBrand}
                className="bg-white p-6 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="External Brand Name"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="url"
                  required
                  value={brandWebsite}
                  onChange={(e) => setBrandWebsite(e.target.value)}
                  placeholder="https://brand-partner.com.bd"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <input
                  type="number"
                  value={brandMargin}
                  onChange={(e) => setBrandMargin(e.target.value)}
                  placeholder="Min Margin %"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <select
                  value={brandApprovalPolicy}
                  onChange={(e) => setBrandApprovalPolicy(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="MANUAL_ADMIN_APPROVAL">MANUAL_ADMIN_APPROVAL</option>
                  <option value="AUTO_FOR_PRO_VIP">AUTO_FOR_PRO_VIP</option>
                  <option value="STRICT_REVIEW">STRICT_REVIEW</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  + Register Brand
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(data?.brands || []).map((b: any) => (
                <div key={b.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">{b.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        b.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.verificationStatus}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-indigo-600">{b.officialWebsite}</div>
                  <p className="text-xs text-slate-600">{b.brandPolicyNotes}</p>
                  <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>Policy: {b.approvalPolicy}</span>
                    <span>Min Reseller Margin: {b.minMarginPercent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 9: PRODUCT SOURCE CONNECTORS & HONEST CREDENTIAL SYNC
        ================================================================ */}
        {activeTab === 'SOURCES' && (
          <AdminIntegrationsHubView
            token={activeToken || token}
            brands={data?.brands || []}
            canManage={hasPerm('manage_integrations')}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            RESELLING PERMISSIONS MODULE
        ================================================================ */}
        {activeTab === 'PERMISSIONS' && (
          <AdminPermissionRequestsView
            permissions={data?.permissions || []}
            canApprove={hasPerm('approve')}
            canReject={hasPerm('reject')}
            onDecision={async (id, decision) => {
              await handlePermissionDecision(id, decision);
            }}
          />
        )}

        {/* ================================================================
            SECTION 6: SUBSCRIPTION PLAN MANAGEMENT
        ================================================================ */}
        {activeTab === 'PLANS' && (
          <AdminPackagesCommissionView
            token={activeToken || token}
            users={data?.users || []}
            onNavigateIntegrations={() => handleSelectAdminTab('INTEGRATIONS')}
            onRefreshConsole={() => fetchConsole(true)}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            SECTION 7: SYSTEM HEALTH & FEATURE ENTITLEMENT ENGINE
        ================================================================ */}
        {activeTab === 'FEATURES' && (
          <AdminSystemHealthRebuildView
            token={activeToken || token}
            features={data?.features || []}
            users={data?.users || []}
            canManageSubscriptions={hasPerm('manage_subscriptions')}
            onUpdateFeature={handleUpdateFeature}
            onApplyOverride={async ({ key, uid, storeSlug, value }) => {
              const feat = (data?.features || []).find((f: any) => f.key === key);
              if (!feat) return;
              if (storeSlug) {
                const storeOv = JSON.parse(feat.storeOverrides || '{}');
                if (value === 'CLEAR') delete storeOv[storeSlug];
                else storeOv[storeSlug] = value === 'GRANT';
                await handleUpdateFeature(key, { storeOverrides: storeOv });
              } else {
                const userOv = JSON.parse(feat.userOverrides || '{}');
                if (value === 'CLEAR') delete userOv[uid];
                else userOv[uid] = value === 'GRANT';
                await handleUpdateFeature(key, { userOverrides: userOv });
              }
            }}
          />
        )}

        {/* ================================================================
            SECTION 1: STAFF ACCOUNTS & GRANULAR RBAC PERMISSIONS
        ================================================================ */}
        {activeTab === 'STAFF' && (
          <AdminStaffRebuildView
            token={activeToken || token}
            currentAdmin={currentAdmin}
            users={data?.users || []}
            adminRbacConfig={data?.adminRbacConfig}
            onRefreshConsole={fetchConsole}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
            onUpdateUserAccount={handleUpdateUserAccount}
          />
        )}

        {/* ================================================================
            FINANCE & WITHDRAWALS MODULES
        ================================================================ */}
        {activeTab === 'FINANCE' && (
          <div className="space-y-6">
            {!hasPerm('view_financial_data') ? (
              <div className="p-8 rounded-xl bg-rose-50 border border-rose-200 text-center text-rose-900 text-sm font-semibold">
                Access Restricted: Your staff role ({adminStaffRole}) lacks the
                &quot;view_financial_data&quot; granular permission.
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Immutable Platform Financial Ledger
                  </h3>
                  {hasPerm('export') && (
                    <button
                      onClick={() =>
                        handleExportCsv('zavora-financial-ledger.csv', data?.ledger || [])
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Ledger CSV</span>
                    </button>
                  )}
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                      <th className="py-3 px-4">Entry ID</th>
                      <th className="py-3 px-4">Reseller UID</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Settlement Status</th>
                      <th className="py-3 px-4">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {(data?.ledger || []).map((l: any) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono">#{l.id}</td>
                        <td className="py-3 px-4 font-mono text-slate-600">{l.resellerUid}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-indigo-700">
                          {l.entryType}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          {formatBdt(l.amountBdt, lang)}
                        </td>
                        <td className="py-3 px-4 font-mono">{l.settlementStatus}</td>
                        <td className="py-3 px-4 text-slate-600">{l.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            SECTION 12: WALLET, WITHDRAWAL, TOP-UP & COMMISSION GOVERNANCE
        ================================================================ */}
        {activeTab === 'WITHDRAWALS' && (
          <AdminWithdrawalsView
            token={activeToken || token}
            withdrawals={data?.withdrawals || []}
            walletSummaries={data?.walletSummaries || []}
            users={data?.users || []}
            canApprove={hasPerm('approve')}
            onRefresh={() => fetchConsole(true)}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            SECTION 12B: PASSIVE INCOME — REFERRAL CODE, 4-LEVEL TEAM & ANTI-FRAUD
        ================================================================ */}
        {activeTab === 'PASSIVE_INCOME' && (
          <AdminPassiveIncomeRebuildView
            token={activeToken || token}
            canApprove={hasPerm('approve')}
            canEdit={hasPerm('edit')}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            SECTION 12C: PROMPT 12 — SUPPORT TICKETS, GUIDELINES, LEARNING,
            CUSTOM PRINT, UTILITY RECHARGE API & FREELANCING
        ================================================================ */}
        {activeTab === 'SUPPORT_SERVICES' && (
          <AdminSupportRebuildView
            token={activeToken || token}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {activeTab === 'INTEGRATIONS' && (
          <AdminIntegrationsHubView
            token={activeToken || token}
            brands={data?.brands || []}
            canManage={hasPerm('manage_integrations')}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {activeTab === 'PACKAGES_PAYMENT' && (
          <AdminPackagesCommissionView
            token={activeToken || token}
            users={data?.users || []}
            onNavigateIntegrations={() => handleSelectAdminTab('INTEGRATIONS')}
            onRefreshConsole={() => fetchConsole(true)}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {activeTab === 'BRAND_POLICIES_CLEANUP' && (
          <AdminBrandPoliciesCleanupView token={activeToken || token} />
        )}

        {/* ================================================================
            SECTION 11: NOTIFICATIONS & BILINGUAL BROADCASTS
        ================================================================ */}
        {activeTab === 'NOTIFICATIONS' && (
          <div className="space-y-6">
            {hasPerm('edit') && (
              <form
                onSubmit={handleSendNotification}
                className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Dispatch Targeted or Platform-Wide Bilingual Notification
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={notifRecipient}
                    onChange={(e) => setNotifRecipient(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                  >
                    <option value="ALL_RESELLERS">Broadcast: ALL_RESELLERS</option>
                    {(data?.users || [])
                      .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                      .map((u: any) => (
                        <option key={u.uid} value={u.uid}>
                          Targeted: {u.fullName} ({u.email})
                        </option>
                      ))}
                  </select>
                  <select
                    value={notifCategory}
                    onChange={(e) => setNotifCategory(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                  >
                    <option value="SYSTEM">SYSTEM ANNOUNCEMENT</option>
                    <option value="ACCOUNT_GOVERNANCE">ACCOUNT APPROVAL / STATUS</option>
                    <option value="PERMISSION">RESELLING PERMISSION DECISION</option>
                    <option value="SUBSCRIPTION">PLAN & ENTITLEMENT CHANGE</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={notifTitleEn}
                    onChange={(e) => setNotifTitleEn(e.target.value)}
                    placeholder="Notification Title (English)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    value={notifTitleBn}
                    onChange={(e) => setNotifTitleBn(e.target.value)}
                    placeholder="নোটিফিকেশন শিরোনাম (বাংলা)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={notifMsgEn}
                    onChange={(e) => setNotifMsgEn(e.target.value)}
                    placeholder="Message Body (English)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    value={notifMsgBn}
                    onChange={(e) => setNotifMsgBn(e.target.value)}
                    placeholder="বার্তার বিস্তারিত (বাংলা)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Send Notification
                </button>
              </form>
            )}

            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
              {(data?.notifications || []).map((n: any) => (
                <div key={n.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {lang === 'bn' ? n.titleBn : n.titleEn}
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {lang === 'bn' ? n.messageBn : n.messageEn}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-indigo-600">
                    To: {n.recipientUid}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Real Bangla Analytics & Reports (replaces English CSV & fake AI Advisor) */}
        {activeTab === 'REPORTS' && <AdminAnalyticsView data={data} />}

        {/* ================================================================
            SECTION 10: SECURITY & AUDIT LOGS (PERMANENT DELETE + AUTO-PURGE CACHE)
        ================================================================ */}
        {activeTab === 'AUDIT_LOGS' && (
          <AdminAuditLogsRebuildView logs={data?.auditLogs || []} />
        )}

        {/* ================================================================
            MARKETPLACE DESIGN & CUSTOMIZATION SYSTEM (FORMERLY FOOTER CMS)
        ================================================================ */}
        {activeTab === 'FOOTER_CMS' && (
          <AdminMarketplaceDesignRebuildView
            lang={lang}
            token={activeToken || token}
            footerCmsDraft={footerCmsDraft}
            setFooterCmsDraft={setFooterCmsDraft}
            savingFooterCms={savingFooterCms}
            onSaveAndPublish={handleSaveFooterCms}
          />
        )}

        {/* ================================================================
            LANDING PAGE TEMPLATE & THEME & DESIGN MULTI-TEMPLATE GOVERNANCE
        ================================================================ */}
        {activeTab === 'LANDING_PAGE_TEMPLATES' && (
          <div data-testid="admin-landing-page-templates-section">
            <AdminThemesCatalogView
              lang={lang}
              mode="LANDING_PAGE_TEMPLATES"
              allStores={data?.stores || []}
              onFeedback={(type, text) => setActionFeedback({ type, text })}
            />
          </div>
        )}

        {activeTab === 'THEME_DESIGN' && (
          <div data-testid="admin-theme-design-section">
            <AdminThemesCatalogView
              lang={lang}
              mode="THEME_DESIGN"
              allStores={data?.stores || []}
              onFeedback={(type, text) => setActionFeedback({ type, text })}
            />
          </div>
        )}

        {/* ================================================================
            RESELLER THEME & DESIGN PERMISSIONS GOVERNANCE
        ================================================================ */}
        {activeTab === 'THEME_PERMISSIONS' && (
          <div data-testid="admin-theme-permissions-module">
            <AdminThemePermissionsView
              policy={themePermissionPolicy}
              resellers={(data?.users || []).filter((u: any) => normalizeAppRole(u.role) === 'reseller')}
              selectedScopeUid={selectedThemeScopeUid}
              onChangeScopeUid={setSelectedThemeScopeUid}
              saving={savingThemePermissions}
              onToggleModule={(key) => handleToggleThemeModulePermission(key)}
              onSetAll={(enabled) => handleSetAllThemePermissions(enabled)}
            />
          </div>
        )}

        {/* ================================================================
            SECTION 11B: TRACK YOUR ORDER PERMISSIONS (PLAN & INDIVIDUAL RESELLER CHECKBOXES)
        ================================================================ */}
        {activeTab === 'TRACK_YOUR_ORDER_PERMISSIONS' && (
          <div
            data-testid="admin-track-your-order-permissions-module"
            className="space-y-6 mt-6"
          >
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#EA580C] font-bold">
                    <Truck className="w-3.5 h-3.5" />
                    TRACK YOUR ORDER — CANCEL &amp; RETURN PERMISSION GOVERNANCE
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                    {lang === 'bn'
                      ? 'Track Your Order পেজ পারমিশন কন্ট্রোল (প্ল্যান অনুযায়ী ও ইন্ডিভিজুয়াল রিসেলার টিকমার্ক)'
                      : 'Track Your Order Permissions (Plan-Based & Individual Reseller Checkboxes)'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'bn'
                      ? 'এখান থেকে প্রতিটি সাবস্ক্রিপশন প্ল্যানের সাথে অথবা নির্দিষ্ট রিসেলারকে ইন্ডিভিজুয়ালি টিকমার্ক (✓) দিয়ে Cancel Request (Confirmed/Processing পর্যায়ে) এবং Return Request (Delivered হওয়ার পর) পারমিশন দিন।'
                      : 'Configure Cancel Request (active during Confirmed/Processing) and Return Request (active after Delivered) permissions per Subscription Plan or individually per Reseller using checkboxes.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {savingTrackOrderPerms
                      ? lang === 'bn'
                        ? 'সেভ হচ্ছে...'
                        : 'Saving...'
                      : lang === 'bn'
                      ? 'অটো-সিঙ্ক চালু আছে'
                      : 'Auto-Synced'}
                  </span>
                </div>
              </div>

              {/* 1. Plan-Level Checkboxes ("প্লানের সাথে সেট করে দিতে পারবে") */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {lang === 'bn'
                      ? '১. সাবস্ক্রিপশন প্ল্যান অনুযায়ী Track Your Order পারমিশন (টিকমার্ক দিন)'
                      : '1. Plan-Level Track Your Order Permissions (Checkboxes per Plan)'}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {lang === 'bn'
                      ? 'প্ল্যান কিনলে অটোমেটিক এই পারমিশন যুক্ত হবে'
                      : 'Automatically granted when a reseller subscribes to the plan'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(
                    (data?.plans && data.plans.length > 0
                      ? data.plans
                      : [
                          { id: 'plan_free', nameEn: 'Free / Trial', nameBn: 'ফ্রি ট্রায়াল' },
                          { id: 'plan_starter', nameEn: 'Starter Plan', nameBn: 'স্টার্টার প্ল্যান' },
                          { id: 'plan_pro', nameEn: 'Growth Pro', nameBn: 'গ্রোথ প্রো' },
                          { id: 'plan_vip', nameEn: 'Enterprise VIP', nameBn: 'এন্টারপ্রাইজ ভিআইপি' },
                        ]) as any[]
                  ).map((p: any) => {
                    const pPerms = trackOrderAdminPolicy.planPermissions[p.id] || {
                      allowCancelRequest: true,
                      allowReturnRequest: true,
                      allowSpecificProductCancelReturn: true,
                    };
                    return (
                      <div
                        key={p.id}
                        data-testid={`admin-track-plan-card-${p.id}`}
                        className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                          <div>
                            <span className="text-[10px] font-mono uppercase font-bold text-indigo-600 block">
                              {p.id}
                            </span>
                            <h4 className="text-sm font-bold text-slate-900">
                              {lang === 'bn' && p.nameBn ? p.nameBn : p.nameEn}
                            </h4>
                          </div>
                          <CreditCard className="w-4 h-4 text-slate-400" />
                        </div>

                        <div className="space-y-2 text-xs">
                          <label className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/90 cursor-pointer hover:border-slate-300">
                            <input
                              type="checkbox"
                              checked={pPerms.allowCancelRequest}
                              onChange={(e) =>
                                handleTogglePlanTrackOrderPerm(
                                  p.id,
                                  'allowCancelRequest',
                                  e.target.checked
                                )
                              }
                              data-testid={`admin-plan-${p.id}-cancel-checkbox`}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="font-semibold text-slate-800">
                              {lang === 'bn'
                                ? 'Cancel Request (ক্যানসেল)'
                                : 'Cancel Request'}
                            </span>
                          </label>

                          <label className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/90 cursor-pointer hover:border-slate-300">
                            <input
                              type="checkbox"
                              checked={pPerms.allowReturnRequest}
                              onChange={(e) =>
                                handleTogglePlanTrackOrderPerm(
                                  p.id,
                                  'allowReturnRequest',
                                  e.target.checked
                                )
                              }
                              data-testid={`admin-plan-${p.id}-return-checkbox`}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="font-semibold text-slate-800">
                              {lang === 'bn'
                                ? 'Return Request (রিটার্ন)'
                                : 'Return Request'}
                            </span>
                          </label>

                          <label className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-slate-200/90 cursor-pointer hover:border-slate-300">
                            <input
                              type="checkbox"
                              checked={pPerms.allowSpecificProductCancelReturn}
                              onChange={(e) =>
                                handleTogglePlanTrackOrderPerm(
                                  p.id,
                                  'allowSpecificProductCancelReturn',
                                  e.target.checked
                                )
                              }
                              data-testid={`admin-plan-${p.id}-item-checkbox`}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="font-semibold text-slate-800">
                              {lang === 'bn'
                                ? 'নির্দিষ্ট প্রোডাক্ট ক্যানসেল/রিটার্ন'
                                : 'Specific Product Cancel/Return'}
                            </span>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Individual Reseller Checkboxes ("ইন্ডিভিজুয়ালি দিতে পারবে — টিকমার্ক") */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {lang === 'bn'
                        ? '২. নির্দিষ্ট রিসেলারকে ইন্ডিভিজুয়ালি পারমিশন দিন (টিকমার্ক)'
                        : '2. Individual Reseller Permission Overrides (Checkboxes per Reseller)'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {lang === 'bn'
                        ? 'প্ল্যান ছাড়াও যেকোনো রিসেলারকে আলাদাভাবে টিকমার্ক দিয়ে Cancel Request বা Return Request চালু/বন্ধ করে দিতে পারবেন।'
                        : 'Grant or revoke Cancel Request and Return Request permissions individually for any reseller account.'}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <th className="py-3 px-4 font-bold">
                          {lang === 'bn' ? 'রিসেলার ও স্টোর' : 'Reseller & Store'}
                        </th>
                        <th className="py-3 px-4 font-bold">
                          {lang === 'bn' ? 'বর্তমান প্ল্যান' : 'Active Plan'}
                        </th>
                        <th className="py-3 px-4 font-bold text-center">
                          {lang === 'bn'
                            ? 'Cancel Request (Confirmed/Processing)'
                            : 'Cancel Request (Confirmed/Processing)'}
                        </th>
                        <th className="py-3 px-4 font-bold text-center">
                          {lang === 'bn'
                            ? 'Return Request (After Delivered)'
                            : 'Return Request (After Delivered)'}
                        </th>
                        <th className="py-3 px-4 font-bold text-center">
                          {lang === 'bn'
                            ? 'নির্দিষ্ট প্রোডাক্ট ক্যানসেল/রিটার্ন'
                            : 'Specific Item Cancel/Return'}
                        </th>
                        <th className="py-3 px-4 font-bold text-right">
                          {lang === 'bn' ? 'অ্যাকশন' : 'Action'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.users || [])
                        .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                        .map((r: any) => {
                          const planPerms =
                            (r.planId && trackOrderAdminPolicy.planPermissions[r.planId]) ||
                            trackOrderAdminPolicy.globalDefault;
                          const customOverride = trackOrderAdminPolicy.resellerOverrides[r.uid];
                          const effectiveCancel =
                            customOverride?.allowCancelRequest !== undefined
                              ? customOverride.allowCancelRequest
                              : planPerms.allowCancelRequest;
                          const effectiveReturn =
                            customOverride?.allowReturnRequest !== undefined
                              ? customOverride.allowReturnRequest
                              : planPerms.allowReturnRequest;
                          const effectiveItemLevel =
                            customOverride?.allowSpecificProductCancelReturn !== undefined
                              ? customOverride.allowSpecificProductCancelReturn
                              : planPerms.allowSpecificProductCancelReturn;

                          return (
                            <tr key={r.uid} className="hover:bg-slate-50/80">
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{r.fullName}</div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  {r.email} • {r.uid}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-semibold text-[11px]">
                                  {r.planId || 'plan_starter'}
                                </span>
                                {customOverride && (
                                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-orange-50 text-[#EA580C] text-[10px] font-bold">
                                    {lang === 'bn' ? 'ইন্ডিভিজুয়াল' : 'Custom'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={effectiveCancel}
                                    onChange={(e) =>
                                      handleToggleIndividualResellerTrackOrderPerm(
                                        r.uid,
                                        r.planId,
                                        'allowCancelRequest',
                                        e.target.checked
                                      )
                                    }
                                    data-testid={`admin-reseller-${r.uid}-cancel-checkbox`}
                                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <span className="text-[11px] font-semibold text-slate-700">
                                    {effectiveCancel
                                      ? lang === 'bn'
                                        ? 'চালু'
                                        : 'Allowed'
                                      : lang === 'bn'
                                      ? 'বন্ধ'
                                      : 'Blocked'}
                                  </span>
                                </label>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={effectiveReturn}
                                    onChange={(e) =>
                                      handleToggleIndividualResellerTrackOrderPerm(
                                        r.uid,
                                        r.planId,
                                        'allowReturnRequest',
                                        e.target.checked
                                      )
                                    }
                                    data-testid={`admin-reseller-${r.uid}-return-checkbox`}
                                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <span className="text-[11px] font-semibold text-slate-700">
                                    {effectiveReturn
                                      ? lang === 'bn'
                                        ? 'চালু'
                                        : 'Allowed'
                                      : lang === 'bn'
                                      ? 'বন্ধ'
                                      : 'Blocked'}
                                  </span>
                                </label>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={effectiveItemLevel}
                                    onChange={(e) =>
                                      handleToggleIndividualResellerTrackOrderPerm(
                                        r.uid,
                                        r.planId,
                                        'allowSpecificProductCancelReturn',
                                        e.target.checked
                                      )
                                    }
                                    data-testid={`admin-reseller-${r.uid}-item-checkbox`}
                                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <span className="text-[11px] font-semibold text-slate-700">
                                    {effectiveItemLevel
                                      ? lang === 'bn'
                                        ? 'চালু'
                                        : 'Allowed'
                                      : lang === 'bn'
                                      ? 'বন্ধ'
                                      : 'Blocked'}
                                  </span>
                                </label>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {customOverride ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleResetIndividualResellerTrackOrderPerm(r.uid)
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer"
                                  >
                                    {lang === 'bn' ? 'প্ল্যান ডিফল্টে রিসেট' : 'Reset to Plan'}
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">
                                    {lang === 'bn' ? 'প্ল্যান অনুযায়ী' : 'Follows Plan'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 12: INTERACTIVE SETTINGS & SECURITY CENTER
        ================================================================ */}
        {activeTab === 'SETTINGS' && (
          <AdminSettingsSecurityView
            token={activeToken || token}
            onOpenMarketplaceDesign={() => handleSelectAdminTab('FOOTER_CMS')}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
          />
        )}

        {/* ================================================================
            SECTION 19: XIG SERVICES HUB GOVERNANCE (ORDERS, CATALOG & CHAT)
        ================================================================ */}
        {activeTab === 'SERVICES_HUB' && (
          <AdminServicesHubSection
            lang={lang}
            token={activeToken || token || getRoleToken('admin') || ''}
            categories={data?.serviceCategories || []}
            catalog={data?.serviceCatalog || []}
            serviceOrders={data?.serviceOrders || []}
            serviceMessages={data?.serviceOrderMessages || []}
            metrics={data?.servicesHubMetrics || {}}
            onRefresh={fetchConsole}
            onFeedback={(type: 'success' | 'error', text: string) =>
              setActionFeedback({ type, text })
            }
          />
        )}

        {/* ================================================================
            SUPER ADMIN RESELLER PERFORMANCE & ANALYTICS CENTER (FULL PAGE)
        ================================================================ */}
        {activeTab === 'RESELLER_PERFORMANCE' && (
          !selectedResellerPerfUid ? (
            <AdminPerformanceView
              data={data}
              onOpenVendorDetail={(vendor, slug) => {
                if (hasFeaturePerm('reseller_performance.open_detail')) {
                  handleSelectResellerPerfUid(vendor.uid);
                } else {
                  setActionFeedback({
                    type: 'error',
                    text: 'বিস্তারিত পারফরম্যান্স দেখার অনুমতি নেই।',
                  });
                }
                void slug;
              }}
            />
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => handleSelectResellerPerfUid(null)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>সব বিক্রেতার পারফরম্যান্স তালিকায় ফিরুন</span>
              </button>
              <AdminResellerPerformanceCenterView
                lang={lang}
                users={data?.users || []}
                stores={data?.stores || []}
                orders={data?.orders || []}
                resellerProducts={data?.resellerProducts || []}
                marketplaceProducts={data?.marketplaceProducts || []}
                withdrawals={data?.withdrawals || []}
                permissions={data?.permissions || []}
                auditLogs={data?.auditLogs || []}
                plans={data?.plans || []}
                selectedResellerUid={selectedResellerPerfUid}
                onSelectResellerUid={
                  hasFeaturePerm('reseller_performance.open_detail')
                    ? handleSelectResellerPerfUid
                    : () =>
                        setActionFeedback({
                          type: 'error',
                          text: 'রিসেলারের বিস্তারিত পারফরম্যান্স দেখার অনুমতি নেই।',
                        })
                }
                onOpenStorefront={onOpenStorefront}
                onOpenProductPerformance={openAdminProductPerformance}
                onInspectOrderInConsole={(ord) => {
                  setSelectedOrderDetail(ord);
                  setOrderWorkflowMode('READ_ONLY');
                }}
                canViewFinancialData={
                  hasFeaturePerm('reseller_performance.financial_metrics') &&
                  hasPerm('view_financial_data')
                }
                canExportReports={hasFeaturePerm('reseller_performance.export') && hasPerm('export')}
                canViewUnmaskedCustomerData={hasPerm('edit_customer_data')}
              />
            </div>
          )
        )}
            <XadikFooterCredit />
          </div>
        </main>
      </div>

      {/* Separate Admin Governance Portal Login & Role Switcher Modal */}
      {showStaffSwitcherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-indigo-600 font-bold">
                  DEDICATED ADMIN GOVERNANCE AUTHENTICATION
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Sign In or Switch Staff Governance Role
                </h3>
              </div>
              <button
                onClick={() => setShowStaffSwitcherModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAdminPortalLogin(adminLoginEmail, adminLoginPassword);
              }}
              className="pt-2 space-y-3"
            >
              <div className="text-xs font-semibold text-slate-700">
                Sign In with Authorized Staff Credentials
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={adminLoginEmail}
                  onChange={(e) => setAdminLoginEmail(e.target.value)}
                  data-testid="staff-switcher-identifier-input"
                  placeholder="Email or Mobile Number"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <input
                  type="password"
                  required
                  value={adminLoginPassword}
                  onChange={(e) => setAdminLoginPassword(e.target.value)}
                  data-testid="staff-switcher-password-input"
                  placeholder="Password"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={adminLoginBusy}
                className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                {adminLoginBusy ? 'Verifying Staff Credentials...' : 'Authenticate Staff Session'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Interactive IP Geolocation Map Modal */}
      {selectedIpForMap && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-600 text-xs font-mono font-bold">
                  <MapPin className="w-4 h-4" />
                  <span>IP Geolocation Intelligence & Map Preview</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Approximate Location Estimate for IP: {selectedIpForMap.clientIp}
                </h3>
              </div>
              <button
                onClick={() => setSelectedIpForMap(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-900 rounded-xl overflow-hidden h-64 flex flex-col items-center justify-center text-center p-6 text-slate-100 border border-slate-800">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:16px_16px]"></div>
              <div className="relative z-10 space-y-3">
                <div className="w-12 h-12 rounded-full bg-indigo-600/30 border-2 border-indigo-500 flex items-center justify-center mx-auto animate-pulse">
                  <MapPin className="w-6 h-6 text-indigo-400" />
                </div>
                <div className="font-bold text-sm">
                  {selectedIpForMap.geoCity}, {selectedIpForMap.geoRegion}, {selectedIpForMap.geoCountry}
                </div>
                <div className="font-mono text-xs text-indigo-300">
                  Lat: {selectedIpForMap.geoLatitude} • Lon: {selectedIpForMap.geoLongitude}
                </div>
                <div className="text-[11px] text-slate-400 max-w-md mx-auto">
                  Disclaimer: This marker represents an approximate IP-based location estimate (Radius ~12km). It is not exact live GPS tracking.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono">
              <div>
                <span className="text-slate-400 block text-[10px]">ISP / PROVIDER</span>
                <span className="font-bold text-slate-800">{selectedIpForMap.isp}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">CONNECTION TYPE</span>
                <span className="font-bold text-slate-800">{selectedIpForMap.connectionType}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">LOOKUP PROVIDER</span>
                <span className="font-bold text-slate-800">{selectedIpForMap.geoProvider}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">PROXY STATUS</span>
                <span className="font-bold text-slate-800">
                  {selectedIpForMap.proxyDetected ? 'VPN / Proxy Detected' : 'Direct Residential IP'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href={`https://www.openstreetmap.org/?mlat=${selectedIpForMap.geoLatitude}&mlon=${selectedIpForMap.geoLongitude}#map=13/${selectedIpForMap.geoLatitude}/${selectedIpForMap.geoLongitude}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline flex items-center gap-1"
              >
                <span>Open in OpenStreetMap</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setSelectedIpForMap(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Close Map Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          GLOBAL MODAL 1: COMPREHENSIVE RESELLER REPORT & ACTIVITY CENTER
      ===================================================================== */}
      {selectedResellerForView &&
        (() => {
          const rUid = selectedResellerForView.uid || selectedResellerForView.resellerUid;
          const rStoreSlug =
            selectedResellerForView.storeSlug || selectedResellerForView.slug || 'main';
          const resellerOrders = (data?.orders || []).filter(
            (o: any) => o.resellerUid === rUid || o.storeSlug === rStoreSlug
          );
          const deliveredOrders = resellerOrders.filter(
            (o: any) => o.orderStatus === 'DELIVERED'
          );
          const cancelledOrders = resellerOrders.filter(
            (o: any) => o.orderStatus === 'CANCELLED'
          );
          const pendingOrders = resellerOrders.filter(
            (o: any) => o.orderStatus === 'PENDING' || o.orderStatus === 'PROCESSING'
          );
          const shippedOrders = resellerOrders.filter((o: any) => o.orderStatus === 'SHIPPED');
          const completedSalesBdt = deliveredOrders
            .filter((o: any) => o.paymentStatus === 'PAID')
            .reduce((sum: number, o: any) => sum + Number(o.totalAmountBdt || 0), 0);
          const grossSalesBdt = resellerOrders
            .filter((o: any) => o.orderStatus !== 'CANCELLED')
            .reduce((sum: number, o: any) => sum + Number(o.totalAmountBdt || 0), 0);
          const totalResellerProfitBdt = resellerOrders
            .filter((o: any) => o.orderStatus !== 'CANCELLED')
            .reduce((sum: number, o: any) => sum + Number(o.totalResellerProfitBdt || 0), 0);
          const totalPlatformCommBdt = resellerOrders
            .filter((o: any) => o.orderStatus !== 'CANCELLED')
            .reduce((sum: number, o: any) => sum + Number(o.platformCommissionBdt || 0), 0);
          const fulfillmentRate =
            resellerOrders.length > 0
              ? Math.round((deliveredOrders.length / resellerOrders.length) * 100)
              : 100;

          const resellerProductsList = (data?.resellerProducts || []).filter(
            (p: any) =>
              p.resellerUid === rUid ||
              p.storeSlug === rStoreSlug ||
              (!p.resellerUid && rStoreSlug === 'dhaka-heritage')
          );
          const resellerPermissions = (data?.permissions || []).filter(
            (p: any) => p.resellerUid === rUid
          );
          const resellerWithdrawals = (data?.withdrawals || []).filter(
            (w: any) => w.resellerUid === rUid
          );
          const resellerAuditLogs = (data?.auditLogs || []).filter(
            (l: any) =>
              l.targetId === rUid ||
              l.actorUid === rUid ||
              (l.detailsJson && String(l.detailsJson).includes(rUid)) ||
              (l.detailsJson && String(l.detailsJson).includes(rStoreSlug))
          );

          return (
            <div
              data-testid="reseller-report-modal"
              className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
            >
              <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
                {/* Modal Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-700 font-extrabold px-2.5 py-0.5 rounded bg-indigo-50 border border-indigo-200">
                        RESELLER COMPLETE REPORT & ACTIVITY DOSSIER
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          selectedResellerForView.accountStatus === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {selectedResellerForView.accountStatus || 'APPROVED'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                        Plan: {selectedResellerForView.planId || 'plan_pro'}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mt-1">
                      {selectedResellerForView.fullName} —{' '}
                      <span className="text-indigo-600">
                        {selectedResellerForView.storeName ||
                          selectedResellerForView.businessName ||
                          `/store/${rStoreSlug}`}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {lang === 'bn'
                        ? 'রিসেলারের সকল সেলস রিপোর্ট, অর্ডার, প্রোডাক্ট, ওয়ালেট এবং কার্যক্রমের সম্পূর্ণ বিবরণ।'
                        : 'Complete overview of reseller sales reports, orders, products, wallet ledger, and governance activities.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedResellerForView(null);
                        onOpenStorefront(rStoreSlug);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>স্টোর ভিজিট (/store/{rStoreSlug})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedResellerForView(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Sub-Navigation Tabs inside Reseller Report Modal */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      {
                        id: 'OVERVIEW',
                        label: lang === 'bn' ? 'সার্বিক রিপোর্ট ও সামারি' : 'Report Overview',
                        icon: BarChart3,
                      },
                      {
                        id: 'ORDERS',
                        label:
                          lang === 'bn'
                            ? `অর্ডার রিপোর্ট (${resellerOrders.length})`
                            : `Orders (${resellerOrders.length})`,
                        icon: ShoppingBag,
                      },
                      {
                        id: 'PRODUCTS',
                        label:
                          lang === 'bn'
                            ? `প্রোডাক্ট তালিকা (${resellerProductsList.length})`
                            : `Products (${resellerProductsList.length})`,
                        icon: Package,
                      },
                      {
                        id: 'ACTIVITIES',
                        label:
                          lang === 'bn'
                            ? 'সকল কার্যক্রম ও লগ'
                            : 'All Activities & Logs',
                        icon: Activity,
                      },
                    ].map((tb) => {
                      const Icon = tb.icon;
                      const active = resellerReportTab === tb.id;
                      return (
                        <button
                          key={tb.id}
                          type="button"
                          onClick={() => setResellerReportTab(tb.id as any)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:bg-slate-200/70'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tb.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <a
                    href={getWhatsAppUrl(
                      selectedResellerForView.phone,
                      selectedResellerForView.fullName
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>

                {/* TAB 1: OVERVIEW & FINANCIAL REPORT */}
                {resellerReportTab === 'OVERVIEW' && (
                  <div className="space-y-5">
                    {/* 6 KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                        <span className="text-[10px] font-mono uppercase text-emerald-700 font-bold block">
                          সম্পন্ন সেলস (PAID)
                        </span>
                        <span className="text-base font-extrabold font-mono text-emerald-900 mt-1 block">
                          {formatBdt(completedSalesBdt, lang)}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-mono">
                          {deliveredOrders.length} Delivered
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">
                          মোট অর্ডার ভ্যালু
                        </span>
                        <span className="text-base font-extrabold font-mono text-slate-900 mt-1 block">
                          {formatBdt(grossSalesBdt, lang)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          মোট {resellerOrders.length} টি অর্ডার
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                        <span className="text-[10px] font-mono uppercase text-indigo-700 font-bold block">
                          রিসেলার প্রফিট
                        </span>
                        <span className="text-base font-extrabold font-mono text-indigo-900 mt-1 block">
                          {formatBdt(totalResellerProfitBdt, lang)}
                        </span>
                        <span className="text-[10px] text-indigo-700 font-mono">
                          ওয়ালেট: {formatBdt(selectedResellerForView.walletBalanceBdt || 0, lang)}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200">
                        <span className="text-[10px] font-mono uppercase text-purple-700 font-bold block">
                          প্ল্যাটফর্ম কমিশন
                        </span>
                        <span className="text-base font-extrabold font-mono text-purple-900 mt-1 block">
                          {formatBdt(totalPlatformCommBdt, lang)}
                        </span>
                        <span className="text-[10px] text-purple-700 font-mono">
                          মার্কেটপ্লেস রেভিনিউ
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                        <span className="text-[10px] font-mono uppercase text-blue-700 font-bold block">
                          ডেলিভারি সাকসেস
                        </span>
                        <span className="text-base font-extrabold font-mono text-blue-900 mt-1 block">
                          {fulfillmentRate}%
                        </span>
                        <span className="text-[10px] text-blue-700 font-mono">
                          {cancelledOrders.length} বাতিল অর্ডার
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                        <span className="text-[10px] font-mono uppercase text-amber-800 font-bold block">
                          অ্যাক্টিভ প্রোডাক্ট
                        </span>
                        <span className="text-base font-extrabold font-mono text-amber-900 mt-1 block">
                          {resellerProductsList.length} টি
                        </span>
                        <span className="text-[10px] text-amber-700 font-mono">
                          {resellerPermissions.length} পারমিশন রিকোয়েস্ট
                        </span>
                      </div>
                    </div>

                    {/* Order Status Breakdown Bar */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>অর্ডার ও ডেলিভারি কার্যক্রম ব্রেকডাউন (Order Fulfillment Breakdown)</span>
                        <span className="font-mono text-indigo-600">
                          Total: {resellerOrders.length} Orders
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                          <span className="text-emerald-700 font-bold">Delivered:</span>
                          <span className="font-extrabold text-slate-900">
                            {deliveredOrders.length}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                          <span className="text-blue-700 font-bold">Shipped:</span>
                          <span className="font-extrabold text-slate-900">
                            {shippedOrders.length}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                          <span className="text-amber-700 font-bold">Pending/Proc.:</span>
                          <span className="font-extrabold text-slate-900">
                            {pendingOrders.length}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                          <span className="text-rose-700 font-bold">Cancelled:</span>
                          <span className="font-extrabold text-slate-900">
                            {cancelledOrders.length}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Information Grid Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      {/* Personal & Contact Details */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                        <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                          <UserCog className="w-4 h-4 text-indigo-600" />
                          <span>ব্যক্তিগত ও কন্টাক্ট ইনফরমেশন</span>
                        </h4>
                        <div className="space-y-1.5 font-mono">
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">FULL NAME:</span>
                            <span className="font-semibold text-slate-800">
                              {selectedResellerForView.fullName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">PHONE & EMAIL:</span>
                            <span className="font-semibold text-slate-800">
                              {selectedResellerForView.phone || 'N/A'} •{' '}
                              {selectedResellerForView.email}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">ADDRESS:</span>
                            <span className="font-semibold text-slate-800">
                              {selectedResellerForView.address || 'Dhaka, Bangladesh'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">NID / VERIFICATION:</span>
                            <span className="font-semibold text-slate-800">
                              {selectedResellerForView.nidNumber || 'Verified Partner'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Storefront & Wallet Details */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                        <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                          <Store className="w-4 h-4 text-indigo-600" />
                          <span>স্টোর, সাবস্ক্রিপশন ও ওয়ালেট ইনফো</span>
                        </h4>
                        <div className="space-y-1.5 font-mono">
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">STORE NAME:</span>
                            <span className="font-bold text-slate-900">
                              {selectedResellerForView.storeName ||
                                selectedResellerForView.businessName ||
                                'Zavora Partner Store'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">STORE SLUG:</span>
                            <span className="text-indigo-600 font-semibold">
                              /store/{rStoreSlug}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">WALLET BALANCE:</span>
                            <span className="font-bold text-emerald-700">
                              {formatBdt(selectedResellerForView.walletBalanceBdt || 0, lang)}{' '}
                              (Pending:{' '}
                              {formatBdt(selectedResellerForView.pendingSettlementBdt || 0, lang)})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 text-[10px]">PLAN EXPIRY:</span>
                            <span className="font-semibold text-slate-800">
                              {selectedResellerForView.planExpiresAt
                                ? new Date(
                                    selectedResellerForView.planExpiresAt
                                  ).toLocaleDateString()
                                : 'Active Subscription'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: RESELLER ORDERS REPORT */}
                {resellerReportTab === 'ORDERS' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <h4 className="font-bold text-slate-900">
                        রিসেলারের সকল অর্ডার তালিকা ({resellerOrders.length})
                      </h4>
                      <span className="text-slate-500 font-mono">
                        অর্ডার আইডিতে ক্লিক করলে কপি হবে
                      </span>
                    </div>
                    {resellerOrders.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-200">
                        এই রিসেলারের স্টোরে এখনো কোনো অর্ডার পাওয়া যায়নি।
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                              <th className="py-2.5 px-3 whitespace-nowrap">Order ID</th>
                              <th className="py-2.5 px-3">Customer</th>
                              <th className="py-2.5 px-3">Ordered Items</th>
                              <th className="py-2.5 px-3 whitespace-nowrap">Total</th>
                              <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                              <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {resellerOrders.map((ro: any) => {
                              const rItems = JSON.parse(ro.itemsSnapshotJson || '[]').map(
                                (it: any) => resolveOrderItemDetails(it)
                              );
                              return (
                                <tr key={ro.id} className="hover:bg-slate-50/80">
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={(e) => handleCopyOrderId(ro.orderNumber, e)}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer"
                                    >
                                      <span>{ro.orderNumber}</span>
                                      <Copy className="w-2.5 h-2.5" />
                                    </button>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        setSelectedResellerForView(null);
                                        openCustomerPerformanceModal(ro, e);
                                      }}
                                      className="font-bold text-slate-900 hover:text-indigo-600 hover:underline cursor-pointer text-left"
                                    >
                                      {ro.customerName}
                                    </button>
                                    <div className="text-[10px] font-mono text-slate-500">
                                      {ro.customerPhone}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    {rItems.slice(0, 1).map((it: any, idx: number) => (
                                      <div key={idx} className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded border border-slate-200 overflow-hidden shrink-0">
                                          <ProductVisual
                                            src={it.imageUrl}
                                            title={it.title}
                                            category={it.category}
                                          />
                                        </div>
                                        <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                                          {it.title} (×{it.quantity})
                                        </span>
                                      </div>
                                    ))}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                    {formatBdt(ro.totalAmountBdt, lang)}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold text-[10px]">
                                      {ro.orderStatus} • {ro.paymentStatus}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedResellerForView(null);
                                        handleSelectAdminTab('ORDERS');
                                        setSelectedOrderDetail(ro);
                                      }}
                                      className="px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] cursor-pointer"
                                    >
                                      অর্ডার দেখুন
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: RESELLER PRODUCTS & CATALOG REPORT */}
                {resellerReportTab === 'PRODUCTS' && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs">
                      রিসেলারের অ্যাক্টিভ ও পাবলিশড প্রোডাক্ট তালিকা ({resellerProductsList.length})
                    </h4>
                    {resellerProductsList.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-200">
                        এই রিসেলারের কোনো প্রোডাক্ট পাওয়া যায়নি।
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {resellerProductsList.map((prod: any) => (
                          <div
                            key={prod.id}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-white">
                                <ProductVisual
                                  src={prod.imageUrl}
                                  title={prod.title}
                                  category={prod.category}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">
                                  {prod.title}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  SKU: {prod.sku} • Stock: {prod.stockQty ?? 25}
                                </div>
                                <div className="text-[11px] font-mono font-bold text-indigo-700 mt-0.5">
                                  বিক্রয় মূল্য: {formatBdt(prod.sellingPriceBdt || 0, lang)}
                                </div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold shrink-0">
                              {prod.status || 'PUBLISHED'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: ALL ACTIVITIES, PERMISSIONS, WITHDRAWALS & AUDIT LOGS */}
                {resellerReportTab === 'ACTIVITIES' && (
                  <div className="space-y-4 text-xs">
                    {/* Permission & Withdrawal Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                        <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                          <KeyRound className="w-4 h-4 text-amber-500" />
                          <span>ক্যাটালগ পারমিশন রিকোয়েস্ট ({resellerPermissions.length})</span>
                        </h5>
                        {resellerPermissions.length === 0 ? (
                          <p className="text-slate-400 text-[11px]">
                            কোনো পারমিশন রিকোয়েস্ট নেই।
                          </p>
                        ) : (
                          resellerPermissions.slice(0, 4).map((pm: any, idx: number) => (
                            <div
                              key={pm.id || idx}
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                            >
                              <span>Product #{pm.marketplaceProductId}</span>
                              <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                                {pm.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                        <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-emerald-600" />
                          <span>পেআউট ও উইথড্রয়াল হিস্ট্রি ({resellerWithdrawals.length})</span>
                        </h5>
                        {resellerWithdrawals.length === 0 ? (
                          <p className="text-slate-400 text-[11px]">
                            কোনো পেআউট রিকোয়েস্ট পাওয়া যায়নি।
                          </p>
                        ) : (
                          resellerWithdrawals.slice(0, 4).map((wd: any, idx: number) => (
                            <div
                              key={wd.id || idx}
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between font-mono"
                            >
                              <span className="font-bold text-slate-900">
                                {formatBdt(wd.amountBdt || 0, lang)} ({wd.method || 'bKash'})
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                                {wd.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Recent Activity & Governance Audit Log */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                      <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-indigo-600" />
                        <span>সাম্প্রতিক রিসেলার কার্যক্রম ও সিস্টেম লগ</span>
                      </h5>
                      <div className="space-y-2 max-h-48 overflow-y-auto font-mono text-[11px]">
                        {resellerOrders.slice(0, 4).map((ord: any) => (
                          <div
                            key={`act-ord-${ord.id}`}
                            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-bold text-indigo-700 mr-2">[ORDER]</span>
                              <span className="text-slate-800">
                                Order #{ord.orderNumber} placed by {ord.customerName} (
                                {formatBdt(ord.totalAmountBdt, lang)})
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {ord.orderStatus}
                            </span>
                          </div>
                        ))}
                        {resellerAuditLogs.slice(0, 4).map((lg: any, idx: number) => (
                          <div
                            key={`act-log-${lg.id || idx}`}
                            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-bold text-purple-700 mr-2">
                                [{lg.actionType || 'AUDIT'}]
                              </span>
                              <span className="text-slate-800">
                                {lg.targetType}: {lg.targetId}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {lg.createdAt
                                ? new Date(lg.createdAt).toLocaleDateString()
                                : 'Logged'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Modal Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const u = selectedResellerForView;
                        setSelectedResellerForView(null);
                        setSelectedResellerForEditPlan(u);
                        setEditPlanId(u.planId || 'plan_basic');
                        const matchedP = (data?.plans || []).find(
                          (p: any) => p.id === u.planId
                        );
                        setEditPlanPriceBdt(
                          matchedP ? String(matchedP.monthlyPriceBdt) : '990'
                        );
                        setEditPlanExpiry(
                          u.planExpiresAt ? u.planExpiresAt.split('T')[0] : ''
                        );
                        setEditAccountStatus(u.accountStatus || 'APPROVED');
                        setEditInternalNotes(u.internalNotes || '');
                        setEditNotificationMsg('');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>এডিট প্ল্যান ও প্রাইসিং</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleExportCsv(
                          `reseller-report-${rStoreSlug}.csv`,
                          resellerOrders
                        )
                      }
                      className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-indigo-600" />
                      <span>রিপোর্ট ডাউনলোড (CSV)</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedResellerForView(null)}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold text-xs cursor-pointer hover:bg-slate-800"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* =====================================================================
          GLOBAL MODAL 2: EDIT RESELLER SUBSCRIPTION PLAN & PRICING
      ===================================================================== */}
      {selectedResellerForEditPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-extrabold px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200">
                  SUBSCRIPTION GOVERNANCE
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  এডিট প্ল্যান ও প্রাইসিং — {selectedResellerForEditPlan.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResellerForEditPlan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ১. সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন
                </label>
                <select
                  value={editPlanId}
                  onChange={(e) => {
                    const newPid = e.target.value;
                    setEditPlanId(newPid);
                    const pObj = (data?.plans || []).find((p: any) => p.id === newPid);
                    if (pObj) setEditPlanPriceBdt(String(pObj.monthlyPriceBdt));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {(data?.plans || []).map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.nameEn} — Standard ৳{p.monthlyPriceBdt}/mo ({p.commissionRatePercent}% Comm.)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ২. প্ল্যান প্রাইসিং সেটআপ (BDT ৳)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">৳</span>
                  <input
                    type="number"
                    value={editPlanPriceBdt}
                    onChange={(e) => setEditPlanPriceBdt(e.target.value)}
                    placeholder="e.g. 1990"
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ৩. মেয়াদ উত্তীর্ণের তারিখ (Expiration Date)
                </label>
                <input
                  type="date"
                  value={editPlanExpiry}
                  onChange={(e) => setEditPlanExpiry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ৪. অ্যাকাউন্ট স্ট্যাটাস
                </label>
                <select
                  value={editAccountStatus}
                  onChange={(e) => setEditAccountStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  <option value="APPROVED">APPROVED (অনুমোদিত)</option>
                  <option value="PENDING">PENDING (অপেক্ষমান)</option>
                  <option value="INFO_REQUESTED">INFO_REQUESTED (তথ্য আবশ্যক)</option>
                  <option value="SUSPENDED">SUSPENDED (স্থগিত)</option>
                  <option value="REJECTED">REJECTED (বাতিল)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ৫. এডমিন ইন্টারনাল নোট
                </label>
                <textarea
                  rows={2}
                  value={editInternalNotes}
                  onChange={(e) => setEditInternalNotes(e.target.value)}
                  placeholder="কাস্টম প্রাইসিং বা অফার সংক্রান্ত নোট..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedResellerForEditPlan(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  handleUpdateUserAccount(selectedResellerForEditPlan.uid, {
                    planId: editPlanId,
                    accountStatus: editAccountStatus,
                    internalNotes: editInternalNotes,
                    planExpiresAt: editPlanExpiry || undefined,
                    notificationMessageEn:
                      editNotificationMsg ||
                      `Your subscription plan has been updated to ${editPlanId} (৳${editPlanPriceBdt}/mo).`,
                  });
                  setSelectedResellerForEditPlan(null);
                }}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
              >
                পরিবর্তন সেভ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          GLOBAL MODAL 3: SELLER APPLICATION ACTION CONFIRMATION
      ===================================================================== */}
      {sellerConfirmModal && (
        <div
          data-testid="seller-app-confirm-modal"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {sellerConfirmModal.action === 'approve'
                    ? 'সেলার আবেদন অনুমোদন নিশ্চিত করুন'
                    : sellerConfirmModal.action === 'reject'
                    ? 'সেলার আবেদন বাতিল নিশ্চিত করুন'
                    : sellerConfirmModal.action === 'suspend'
                    ? 'সেলার স্টোর স্থগিত নিশ্চিত করুন'
                    : 'সেলার স্টোর পুনরায় চালু করুন'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  আবেদনকারী: <span className="font-bold">{sellerConfirmModal.app.fullName}</span> (
                  {sellerConfirmModal.app.storeName ||
                    sellerConfirmModal.app.sellerStoreName ||
                    sellerConfirmModal.app.businessName}
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => !sellerActionBusy && setSellerConfirmModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              {sellerConfirmModal.action === 'approve'
                ? 'অনুমোদন করলে সেলার অ্যাকাউন্ট সক্রিয় হবে এবং স্বয়ংক্রিয়ভাবে তার নিজস্ব স্টোর ও /store/<slug> লিংক তৈরি হবে।'
                : sellerConfirmModal.action === 'reject'
                ? 'বাতিল করলে আবেদনটি রিজেক্ট হবে এবং অ্যাকাউন্টটি সাধারণ কাস্টমার হিসেবে থাকবে।'
                : sellerConfirmModal.action === 'suspend'
                ? 'স্থগিত করলে সেলার ড্যাশবোর্ড, পাবলিক স্টোরফ্রন্ট এবং তার সব প্রোডাক্ট তাৎক্ষণিকভাবে বন্ধ হয়ে যাবে।'
                : 'পুনরায় চালু করলে সেলার ড্যাশবোর্ড ও পাবলিক স্টোরফ্রন্ট আবার সচল হবে।'}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={sellerActionBusy}
                onClick={() => setSellerConfirmModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={sellerActionBusy}
                data-testid="seller-app-confirm-submit-btn"
                onClick={async () => {
                  if (!sellerConfirmModal) return;
                  setSellerActionBusy(true);
                  try {
                    const currentTok =
                      activeToken || token || getRoleToken('admin') || '';
                    const res = await fetch(
                      `/api/admin/seller-applications/${encodeURIComponent(
                        sellerConfirmModal.app.uid
                      )}/${sellerConfirmModal.action}`,
                      {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
                        },
                      }
                    );
                    const json = await res.json();
                    if (!res.ok) {
                      setActionFeedback({
                        type: 'error',
                        text: json.error || 'অ্যাকশন সম্পন্ন করা যায়নি।',
                      });
                    } else {
                      setActionFeedback({
                        type: 'success',
                        text:
                          sellerConfirmModal.action === 'approve'
                            ? 'সেলার আবেদন অনুমোদিত হয়েছে এবং স্টোর তৈরি হয়েছে।'
                            : sellerConfirmModal.action === 'reject'
                            ? 'সেলার আবেদন বাতিল করা হয়েছে।'
                            : sellerConfirmModal.action === 'suspend'
                            ? 'সেলার স্টোর সাময়িকভাবে স্থগিত করা হয়েছে।'
                            : 'সেলার স্টোর পুনরায় চালু করা হয়েছে।',
                      });
                      setSellerConfirmModal(null);
                      await Promise.all([fetchConsole(true), fetchSellerApplications(true)]);
                    }
                  } catch {
                    setActionFeedback({
                      type: 'error',
                      text: 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।',
                    });
                  } finally {
                    setSellerActionBusy(false);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-white text-xs font-bold cursor-pointer transition ${
                  sellerConfirmModal.action === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : sellerConfirmModal.action === 'suspend'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {sellerActionBusy ? 'অপেক্ষা করুন...' : 'নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          GLOBAL MODAL 4: RESELLER APPLICATION ACTION CONFIRMATION
      ===================================================================== */}
      {resellerConfirmModal && (
        <div
          data-testid="reseller-app-confirm-modal"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {resellerConfirmModal.action === 'approve'
                    ? 'রিসেলার আবেদন অনুমোদন নিশ্চিত করুন'
                    : resellerConfirmModal.action === 'reject'
                    ? 'রিসেলার আবেদন বাতিল নিশ্চিত করুন'
                    : resellerConfirmModal.action === 'suspend'
                    ? 'রিসেলার স্টোর স্থগিত নিশ্চিত করুন'
                    : 'রিসেলার স্টোর পুনরায় চালু করুন'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  আবেদনকারী: <span className="font-bold">{resellerConfirmModal.app.fullName}</span> (
                  {resellerConfirmModal.app.storeName ||
                    resellerConfirmModal.app.resellerStoreName ||
                    resellerConfirmModal.app.businessName}
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => !resellerActionBusy && setResellerConfirmModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              {resellerConfirmModal.action === 'approve'
                ? 'অনুমোদন করলে রিসেলার অ্যাকাউন্ট সক্রিয় হবে এবং স্বয়ংক্রিয়ভাবে তার নিজস্ব স্টোর ও /store/<slug> লিংক তৈরি হবে।'
                : resellerConfirmModal.action === 'reject'
                ? 'বাতিল করলে আবেদনটি রিজেক্ট হবে এবং অ্যাকাউন্টটি সাধারণ কাস্টমার হিসেবে থাকবে।'
                : resellerConfirmModal.action === 'suspend'
                ? 'স্থগিত করলে রিসেলার ড্যাশবোর্ড, পাবলিক স্টোরফ্রন্ট এবং তার সব প্রোডাক্ট তাৎক্ষণিকভাবে বন্ধ হয়ে যাবে।'
                : 'পুনরায় চালু করলে রিসেলার ড্যাশবোর্ড ও পাবলিক স্টোরফ্রন্ট আবার সচল হবে।'}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={resellerActionBusy}
                onClick={() => setResellerConfirmModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                disabled={resellerActionBusy}
                data-testid="reseller-app-confirm-submit-btn"
                onClick={async () => {
                  if (!resellerConfirmModal) return;
                  setResellerActionBusy(true);
                  try {
                    const currentTok =
                      activeToken || token || getRoleToken('admin') || '';
                    const res = await fetch(
                      `/api/admin/reseller-applications/${encodeURIComponent(
                        resellerConfirmModal.app.uid
                      )}/${resellerConfirmModal.action}`,
                      {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          ...(currentTok ? { Authorization: `Bearer ${currentTok}` } : {}),
                        },
                      }
                    );
                    const json = await res.json();
                    if (!res.ok) {
                      setActionFeedback({
                        type: 'error',
                        text: json.error || 'অ্যাকশন সম্পন্ন করা যায়নি।',
                      });
                    } else {
                      setActionFeedback({
                        type: 'success',
                        text:
                          resellerConfirmModal.action === 'approve'
                            ? 'রিসেলার আবেদন অনুমোদিত হয়েছে এবং স্টোর তৈরি হয়েছে।'
                            : resellerConfirmModal.action === 'reject'
                            ? 'রিসেলার আবেদন বাতিল করা হয়েছে।'
                            : resellerConfirmModal.action === 'suspend'
                            ? 'রিসেলার স্টোর সাময়িকভাবে স্থগিত করা হয়েছে।'
                            : 'রিসেলার স্টোর পুনরায় চালু করা হয়েছে।',
                      });
                      setResellerConfirmModal(null);
                      await Promise.all([fetchConsole(true), fetchResellerApplications(true)]);
                    }
                  } catch {
                    setActionFeedback({
                      type: 'error',
                      text: 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।',
                    });
                  } finally {
                    setResellerActionBusy(false);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-white text-xs font-bold cursor-pointer transition ${
                  resellerConfirmModal.action === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : resellerConfirmModal.action === 'suspend'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {resellerActionBusy ? 'অপেক্ষা করুন...' : 'নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
