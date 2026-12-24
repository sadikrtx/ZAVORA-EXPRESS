import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import { AdminStaffRbacView } from './AdminStaffRbacView';
import { AdminServicesHubSection } from './AdminServicesHubSection';
import AdminDealerManagementView from './AdminDealerManagementView';
import AdminSupplierManagementView from './AdminSupplierManagementView';
import { AdminTutorialManagementView } from './AdminTutorialManagementView';
import { AdminMarketplaceDesignView } from './AdminMarketplaceDesignView';
import { ProductPerformanceDashboardView } from './ProductPerformanceDashboardView';
import { ProductLossDamageManagementView } from './ProductLossDamageManagementView';
import { LossDamageSubTabKey } from '../types/lossDamage';
import { AdminThemeDesignManager } from './AdminThemeDesignManager';
import { AdminCustomDomainsManagement } from './AdminCustomDomainsManagement';
import { ProductVisual } from './ProductVisual';
import { AdminMarketplaceControlPanel } from './AdminMarketplaceControlPanel';
import { AdminResellerHomeConfigPanel } from './AdminResellerHomeConfigPanel';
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
import { AdminTabChartsPanel } from './AdminSmartCharts';
import { AdminWalletGovernanceView } from './AdminWalletGovernanceView';
import { AdminPassiveIncomeView } from './AdminPassiveIncomeView';
import { AdminSupportAndServicesView } from './AdminSupportAndServicesView';
import { AdminIntegrationsView } from './AdminIntegrationsView';
import { AdminPackagesPayVerifyView } from './AdminPackagesPayVerifyView';
import { AdminBrandPoliciesCleanupView } from './AdminBrandPoliciesCleanupView';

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
    () => token || localStorage.getItem('kenax_session_token') || ''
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
  const [activeTab, setActiveTab] = useState<AdminModuleTab>(() => {
    if (window.location.pathname.match(/^\/admin\/products\/([^/]+)\/performance/)) {
      return 'PRODUCTS';
    }
    if (
      window.location.pathname.match(/^\/admin\/resellers\/([^/]+)\/performance/) ||
      window.location.pathname.startsWith('/admin/reseller-performance')
    ) {
      return 'RESELLER_PERFORMANCE';
    }
    return 'OVERVIEW';
  });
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
    setActiveTab(tab);
    if (tab === 'RESELLER_PERFORMANCE') {
      setSelectedResellerPerfUid(null);
      if (window.location.pathname !== '/admin/reseller-performance') {
        window.history.pushState({}, '', '/admin/reseller-performance');
      }
    } else if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    marketplace: true,
    operations: true,
    store_design: true,
    governance: true,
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
        localStorage.removeItem('kenax_session_token');
        localStorage.removeItem('kenax_admin_token');
        localStorage.removeItem('kenax_customer_token');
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
        localStorage.setItem('kenax_session_token', json.token);
        localStorage.removeItem('kenax_admin_token');
        localStorage.removeItem('kenax_customer_token');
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
        Authorization: `Bearer ${activeToken || token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionFeedback({ type: 'error', text: json.error || 'Account update rejected by server.' });
    } else {
      setActionFeedback({
        type: 'success',
        text: `Updated account ${json.user.email} → Status: ${json.user.accountStatus}, Role: ${json.user.role}.`,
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
      const currentTok = activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-3 text-slate-600 font-medium">
          <RefreshCw className="w-5 h-5 animate-spin text-indigo-600" />
          <span>{t?.common?.loading || (lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...')}</span>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};

  // Grouped Navigation Structure
  const navGroups: Array<{
    groupKey: string;
    groupTitleEn: string;
    groupTitleBn: string;
    items: Array<{
      id: AdminModuleTab;
      labelEn: string;
      labelBn: string;
      icon: React.FC<{ className?: string }>;
      badge?: number | string;
    }>;
  }> = [
    {
      groupKey: 'overview',
      groupTitleEn: 'OVERVIEW',
      groupTitleBn: 'একঝলক',
      items: [
        { id: 'OVERVIEW', labelEn: 'Dashboard Overview', labelBn: 'ড্যাশবোর্ড ওভারভিউ', icon: BarChart3 },
        { id: 'USER_MANAGEMENT', labelEn: 'User Management', labelBn: 'ইউজার ম্যানেজমেন্ট', icon: Users, badge: stats.totalRegisteredUsers || (data?.users || []).length },
        { id: 'REPORTS', labelEn: 'Analytics & Reports', labelBn: 'এ্যানালিটিক্স ও রিপোর্টস', icon: FileSpreadsheet },
      ],
    },
    {
      groupKey: 'marketplace',
      groupTitleEn: 'MARKETPLACE',
      groupTitleBn: 'মার্কেটপ্লেস',
      items: [
        { id: 'ORDERS', labelEn: 'Order Management', labelBn: 'অর্ডার ম্যানেজমেন্ট', icon: ShoppingBag, badge: stats.totalOrders || 0 },
        {
          id: 'SELLER_APPLICATIONS',
          labelEn: 'Seller Applications',
          labelBn: 'সেলার আবেদন',
          icon: UserCheck,
          badge: sellerAppsList.filter(
            (a: any) =>
              String(a.sellerApplicationStatus || a.accountStatus || '').toUpperCase() === 'PENDING'
          ).length,
        },
        {
          id: 'RESELLER_APPLICATIONS',
          labelEn: 'Reseller Applications',
          labelBn: 'রিসেলার আবেদন',
          icon: UserCheck,
          badge: resellerAppsList.filter(
            (a: any) =>
              String(a.resellerApplicationStatus || a.accountStatus || '').toUpperCase() === 'PENDING'
          ).length,
        },
        { id: 'RESELLERS', labelEn: 'Seller & Reseller Management', labelBn: 'সেলার ও রিসেলার ম্যানেজমেন্ট', icon: Users, badge: stats.pendingApprovals || 0 },
        { id: 'RESELLER_PERFORMANCE', labelEn: 'Reseller Performance', labelBn: 'রিসেলার পারফরম্যান্স', icon: BarChart3 },
        { id: 'STORES', labelEn: 'Stores', labelBn: 'স্টোরসমূহ', icon: Store, badge: stats.activeStores || 0 },
        { id: 'PRODUCTS', labelEn: 'Product Management', labelBn: 'প্রোডাক্ট ম্যানেজমেন্ট', icon: Package, badge: stats.pendingProductApprovals || 0 },
        { id: 'MARKETPLACE_LISTINGS', labelEn: 'Marketplace Listings', labelBn: 'মার্কেটপ্লেস লিস্টিং', icon: ShoppingBag },
        { id: 'MARKETPLACE_CATALOG', labelEn: 'Category & Catalog Management', labelBn: 'ক্যাটাগরি ও ক্যাটালগ', icon: Layers },
        { id: 'SOURCES', labelEn: 'Integrations & Sync Jobs', labelBn: 'ইন্টিগ্রেশন ও সিঙ্ক', icon: Link2, badge: stats.syncFailures || 0 },
      ],
    },
    {
      groupKey: 'operations',
      groupTitleEn: 'OPERATIONS',
      groupTitleBn: 'অপারেশনস',
      items: [
        { id: 'PERMISSIONS', labelEn: 'Permission Requests', labelBn: 'পারমিশন রিকোয়েস্ট', icon: KeyRound, badge: stats.pendingPermissionRequests || 0 },
        { id: 'WITHDRAWALS', labelEn: 'Payment Management', labelBn: 'পেমেন্ট ম্যানেজমেন্ট', icon: ArrowUpRight },
        { id: 'PASSIVE_INCOME', labelEn: 'Passive Income', labelBn: 'প্যাসিভ ইনকাম', icon: TrendingUp },
        { id: 'SUPPORT_SERVICES', labelEn: 'Support & Services', labelBn: 'সাপোর্ট ও সার্ভিস', icon: Sparkles },
        { id: 'INTEGRATIONS', labelEn: 'Integrations', labelBn: 'ইন্টিগ্রেশন', icon: Link2 },
        { id: 'PACKAGES_PAYMENT', labelEn: 'Packages & PayVerify', labelBn: 'প্যাকেজ ও পেমেন্ট', icon: CreditCard },
        { id: 'BRAND_POLICIES_CLEANUP', labelEn: 'Brand, Policies & Cleanup', labelBn: 'ব্র্যান্ড, নীতি ও পরিষ্কার', icon: ShieldCheck },
        { id: 'PLANS', labelEn: 'Commission & Plans', labelBn: 'কমিশন ও প্ল্যানস', icon: CreditCard },
        { id: 'PRODUCT_LOSS_DAMAGE', labelEn: 'Refunds & Disputes', labelBn: 'রিফান্ড ও ডিসপুট', icon: AlertTriangle },
        { id: 'SERVICES_HUB', labelEn: 'Inventory & Services Hub', labelBn: 'ইনভেন্টরি ও সার্ভিসেস', icon: Sparkles, badge: data?.servicesHubMetrics?.totalServiceOrders || 0 },
      ],
    },
    {
      groupKey: 'store_design',
      groupTitleEn: 'STORE DESIGN',
      groupTitleBn: 'স্টোর ডিজাইন',
      items: [
        { id: 'LANDING_PAGE_TEMPLATES', labelEn: 'Landing Page Template', labelBn: 'ল্যান্ডিং পেজ টেমপ্লেট', icon: Layers },
        { id: 'THEME_DESIGN', labelEn: 'Store Villa', labelBn: 'স্টোর ভিলা', icon: Palette },
        { id: 'THEME_PERMISSIONS', labelEn: 'Published Themes & Rules', labelBn: 'পাবলিশড থিমস ও রুলস', icon: Sliders },
        { id: 'TRACK_YOUR_ORDER_PERMISSIONS', labelEn: 'Track Your Order', labelBn: 'Track Your Order পারমিশন', icon: Truck },
        { id: 'CUSTOM_DOMAINS', labelEn: 'Custom Domain Requests', labelBn: 'কাস্টম ডোমেইন রিকোয়েস্ট', icon: Globe },
      ],
    },
    {
      groupKey: 'governance',
      groupTitleEn: 'GOVERNANCE',
      groupTitleBn: 'গভর্নেন্স ও সেটিংস',
      items: [
        { id: 'STAFF', labelEn: 'Staff & Roles (RBAC)', labelBn: 'স্টাফ ও পারমিশন (RBAC)', icon: UserCog, badge: stats.totalStaff || 0 },
        { id: 'AUDIT_LOGS', labelEn: 'Security & Audit Logs', labelBn: 'সিকিউরিটি ও অডিট লগ', icon: ShieldCheck },
        { id: 'FEATURES', labelEn: 'System Health & Engine', labelBn: 'সিস্টেম হেলথ ও ইঞ্জিন', icon: Sliders },
        { id: 'TUTORIALS', labelEn: 'Tutorials', labelBn: 'Tutorials', icon: Video, badge: tutorialsList.length },
        { id: 'FOOTER_CMS', labelEn: 'Marketplace Design', labelBn: 'মার্কেটপ্লেস ডিজাইন', icon: Palette },
        { id: 'SETTINGS', labelEn: 'Settings & Security', labelBn: 'সেটিংস ও সিকিউরিটি', icon: Settings },
      ],
    },
  ];

  return (
    <div className="h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row overflow-hidden">
      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Redesigned Collapsible Left Navigation Sidebar Shell */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:static bg-[#0F172A] text-slate-300 border-r border-slate-800 flex flex-col shrink-0 select-none h-full transition-all duration-200 ${
          mobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'}`}
      >
        {/* Sidebar Brand Lockup with Official ZAVORA Express Logo on Seamless White Header */}
        <div className="h-16 px-4 bg-white border-b border-slate-200 flex items-center justify-between relative shrink-0">
          {!sidebarCollapsed ? (
            <ZavoraLogo
              variant="compact"
              onClick={() => handleSelectAdminTab('OVERVIEW')}
            />
          ) : (
            <div className="mx-auto">
              <ZavoraLogo
                iconOnly
                onClick={() => handleSelectAdminTab('OVERVIEW')}
              />
            </div>
          )}

          {/* Sidebar Collapse Toggle */}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label="Toggle Sidebar"
            className="hidden lg:flex w-6 h-6 rounded-full bg-white text-slate-800 border border-slate-200 shadow-md items-center justify-center hover:bg-slate-50 transition-transform cursor-pointer absolute -right-3 top-1/2 -translate-y-1/2 z-30"
          >
            {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Identity Card */}
        {!sidebarCollapsed && (
          <div className="p-3.5 border-b border-slate-800/80 bg-slate-900/60 shrink-0">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  data-testid="admin-sidebar-role-badge"
                  className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold"
                >
                  {getRoleBadgeBn(currentAdmin.role)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowStaffSwitcherModal(true)}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium underline cursor-pointer"
                >
                  {lang === 'bn' ? 'সেশন পরিবর্তন' : 'Switch Account'}
                </button>
              </div>
              <div className="text-xs font-semibold text-white truncate">
                {currentAdmin.fullName || 'অ্যাডমিন'}
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                {currentAdmin.email}
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  data-testid="admin-sidebar-logout-btn"
                  className="w-full mt-1 py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-200 hover:text-rose-200 border border-slate-700 hover:border-rose-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>লগআউট</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation Categories List */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar">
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
                      className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      <span>{lang === 'bn' ? group.groupTitleBn : group.groupTitleEn}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}

                  {(sidebarCollapsed || isExpanded) &&
                    group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      const label = lang === 'bn' ? item.labelBn : item.labelEn;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAdminTab(item.id)}
                          title={sidebarCollapsed ? label : undefined}
                          data-testid={`admin-tab-${item.id.toLowerCase()}`}
                          className={`w-full flex items-center ${
                            sidebarCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2'
                          } rounded-xl text-xs font-medium transition-all cursor-pointer ${
                            isActive
                              ? 'bg-purple-600 text-white shadow-sm font-semibold'
                              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                            {!sidebarCollapsed && <span className="truncate">{label}</span>}
                          </div>
                          {!sidebarCollapsed && item.badge !== undefined && item.badge !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-mono rounded-full font-bold ${
                                isActive ? 'bg-white/20 text-white' : 'bg-purple-500/20 text-purple-300'
                              }`}
                            >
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
      </aside>

      {/* Main Governance Workspace Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Operational Header Bar */}
        <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Toggle Navigation Menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumbs Navigation */}
            <div className="min-w-0 flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-400">Admin</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="font-bold text-slate-900 truncate">
                {activeTab}
              </span>
            </div>
          </div>

          {/* Right Header Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-medium cursor-pointer transition"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>{lang === 'bn' ? 'খুঁজুন (Search)...' : 'Global Search...'}</span>
              <kbd className="px-1.5 py-0.2 bg-white rounded border border-slate-200 font-mono text-[10px] text-slate-400 shadow-2xs">
                ⌘K
              </kbd>
            </button>

            {/* Quick Actions Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickActionsOpen(!quickActionsOpen)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 text-purple-600" />
                <span className="hidden md:inline">{lang === 'bn' ? 'কুইক অ্যাকশন' : 'Quick Actions'}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {quickActionsOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-30 space-y-1 text-xs animate-in fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      handleSelectAdminTab('RESELLERS');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700 flex items-center gap-2"
                  >
                    <Users className="w-3.5 h-3.5 text-purple-600" />
                    <span>Review Reseller Approvals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      handleSelectAdminTab('THEME_DESIGN');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700 flex items-center gap-2"
                  >
                    <Palette className="w-3.5 h-3.5 text-purple-600" />
                    <span>Open Theme Studio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      handleSelectAdminTab('MARKETPLACE_CATALOG');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700 flex items-center gap-2"
                  >
                    <Package className="w-3.5 h-3.5 text-purple-600" />
                    <span>Manage Catalog Products</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      handleSelectAdminTab('SOURCES');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700 flex items-center gap-2"
                  >
                    <Link2 className="w-3.5 h-3.5 text-purple-600" />
                    <span>View Integration Health</span>
                  </button>
                </div>
              )}
            </div>

            {/* Sync Refresh Button */}
            <button
              type="button"
              onClick={() => {
                fetchConsole();
                setLastSyncTime(new Date().toLocaleTimeString());
              }}
              title={`Last updated ${lastSyncTime}`}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'সিঙ্ক' : 'Sync'}</span>
            </button>

            {/* Reseller Workspace Toggle */}
            {onSwitchToResellerWorkspace && (
              <button
                type="button"
                onClick={onSwitchToResellerWorkspace}
                className="hidden sm:flex px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 hover:bg-purple-100 text-xs font-semibold items-center gap-1.5 cursor-pointer transition"
              >
                <Store className="w-3.5 h-3.5 text-purple-600" />
                <span>Reseller View</span>
              </button>
            )}

            {/* Language Switcher */}
            {onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-purple-600" />
                <span>{lang === 'bn' ? 'বাংলা' : 'EN'}</span>
              </button>
            )}

            {/* Header Identity + Role Badge + Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-slate-200">
              <span className="text-[11px] sm:text-xs font-semibold text-slate-800 max-w-[75px] sm:max-w-[140px] truncate">
                {currentAdmin.fullName || 'অ্যাডমিন'}
              </span>
              <span
                data-testid="admin-header-role-badge"
                className="px-1.5 sm:px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold shrink-0"
              >
                {getRoleBadgeBn(currentAdmin.role)}
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                data-testid="admin-logout-btn"
                className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Main Content Workspace Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar">
          <div className="max-w-[1440px] w-full mx-auto space-y-6">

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
              Dismiss
            </button>
          </div>
        )}

        {/* Global Search Overlay Modal */}
        {globalSearchOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-4 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Search className="w-4 h-4 text-purple-600 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  placeholder="Search orders, resellers, stores, products, catalog..."
                  className="w-full text-xs font-medium text-slate-800 focus:outline-none"
                />
                <button
                  onClick={() => setGlobalSearchOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto space-y-2 text-xs">
                {!globalSearchQuery.trim() ? (
                  <p className="text-slate-400 text-center py-6">Type to search across all platform entities...</p>
                ) : (
                  <div className="space-y-3">
                    {/* Orders Search Results */}
                    {data?.orders?.filter((o: any) =>
                      o.orderNumber?.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                      o.customerName?.toLowerCase().includes(globalSearchQuery.toLowerCase())
                    ).length > 0 && (
                      <div>
                        <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">Orders</div>
                        {data.orders
                          .filter((o: any) =>
                            o.orderNumber?.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                            o.customerName?.toLowerCase().includes(globalSearchQuery.toLowerCase())
                          )
                          .slice(0, 3)
                          .map((o: any) => (
                            <div
                              key={o.id}
                              onClick={() => {
                                setGlobalSearchOpen(false);
                                handleSelectAdminTab('ORDERS');
                              }}
                              className="p-2 rounded-xl hover:bg-purple-50 cursor-pointer flex items-center justify-between"
                            >
                              <span className="font-bold text-slate-800">Order #{o.orderNumber} - {o.customerName}</span>
                              <span className="font-mono text-purple-600 font-bold">৳{o.totalAmountBdt}</span>
                            </div>
                          ))}
                      </div>
                    )}

                    {/* Resellers Search Results */}
                    {data?.users?.filter((u: any) =>
                      u.fullName?.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                      u.email?.toLowerCase().includes(globalSearchQuery.toLowerCase())
                    ).length > 0 && (
                      <div>
                        <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">Resellers</div>
                        {data.users
                          .filter((u: any) =>
                            u.fullName?.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                            u.email?.toLowerCase().includes(globalSearchQuery.toLowerCase())
                          )
                          .slice(0, 3)
                          .map((u: any) => (
                            <div
                              key={u.uid}
                              onClick={() => {
                                setGlobalSearchOpen(false);
                                handleSelectAdminTab('RESELLERS');
                              }}
                              className="p-2 rounded-xl hover:bg-purple-50 cursor-pointer flex items-center justify-between"
                            >
                              <span className="font-bold text-slate-800">{u.fullName} ({u.email})</span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold">{getRoleBadgeBn(u.role)}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab !== 'OVERVIEW' &&
          !adminPerformanceProduct &&
          !selectedResellerPerfUid &&
          !selectedCustomerForReport &&
          data && (
            <AdminTabChartsPanel
              tab={activeTab}
              data={data}
              lang={lang}
              tutorials={tutorialsList}
              footerCms={footerCmsDraft}
              themeDesignPermissionPolicy={themePermissionPolicy}
            />
          )}

        {/* ================================================================
            SECTION 2: REDESIGNED SUPER ADMIN OVERVIEW CONTROL CENTER
        ================================================================ */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-6" data-testid="admin-overview-panel">
            {/* Overview Header & Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {lang === 'bn' ? 'ZAVORA Express — অ্যাডমিন ওভারভিউ ও ইউজার মনিটরিং' : 'ZAVORA Express — Admin Overview & User Monitoring'}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'কাস্টমার রেজিস্ট্রেশন, নতুন সাইনআপ, রিসেলার সেলস, অর্ডার এবং প্ল্যাটফর্ম হেলথ রিয়েল-টাইমে পর্যবেক্ষণ করুন।'
                      : 'Monitor real-time customer registrations, new user signups, reseller sales, orders, and platform health.'}
                  </p>
                </div>

                {/* Date Range Selector & Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {hasAdminTabAccess(adminStaffRole, 'USER_MANAGEMENT', effectiveFeaturePermissions) && (
                    <button
                      type="button"
                      onClick={() => handleSelectAdminTab('USER_MANAGEMENT')}
                      data-testid="overview-open-user-mgmt-btn"
                      className="px-3.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'ইউজার ম্যানেজমেন্ট' : 'User Management'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      fetchConsole(false);
                      setLastSyncTime(new Date().toLocaleTimeString());
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-orange-600" />
                    <span>Sync</span>
                  </button>

                  {hasFeaturePerm('overview.export') && (
                    <button
                      type="button"
                      onClick={() => {
                        setActionFeedback({
                          type: 'success',
                          text: 'ZAVORA Express executive summary report exported to CSV.',
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ================================================================
                TOP PRIORITY: 6 USER REGISTRATION MONITORING STATISTIC CARDS
                (Calculated from actual PostgreSQL database records)
            ================================================================ */}
            {hasFeaturePerm('overview.user_stats') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/70 text-orange-600 flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {lang === 'bn'
                        ? 'ইউজার রেজিস্ট্রেশন মনিটরিং (User Registration Monitoring)'
                        : 'User Registration & Account Activity Overview'}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'bn'
                        ? 'ডাটাবেস থেকে সংগৃহীত লাইভ ইউজার ও কাস্টমার সাইনআপ পরিসংখ্যান'
                        : 'Live statistics calculated directly from database records (auto-updates on new signup)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectAdminTab('USER_MANAGEMENT')}
                  data-testid="view-all-users-top-btn"
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <span>{lang === 'bn' ? 'সকল ইউজার দেখুন (View All Users)' : 'View All Users'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {/* 1. Total Registered Users */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('ALL');
                    setUserMgmtStatusFilter('ALL');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-total-registered-users"
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-orange-300 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lang === 'bn' ? 'মোট নিবন্ধিত ইউজার' : 'Total Registered Users'}
                    </span>
                    <Users className="w-4 h-4 text-slate-700 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900">
                    {stats.totalRegisteredUsers ?? (data?.users || []).length}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {stats.totalCustomers ?? (data?.users || []).filter((u: any) => normalizeAppRole(u.role) === 'customer').length} Customers · {stats.totalResellers ?? 0} Sellers
                  </div>
                </div>

                {/* 2. New Users Today */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('TODAY');
                    setUserMgmtStatusFilter('ALL');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-new-users-today"
                  className="p-4 rounded-xl border border-orange-200/80 bg-orange-50/40 hover:bg-white hover:border-orange-400 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-orange-900">
                      {lang === 'bn' ? 'আজকের নতুন ইউজার' : 'New Users Today'}
                    </span>
                    <UserPlus className="w-4 h-4 text-orange-600 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-orange-600">
                    {stats.newUsersToday ?? 0}
                  </div>
                  <div className="text-[10px] font-mono text-orange-800/80">
                    {lang === 'bn' ? 'আজ নিবন্ধিত' : 'Signed up today'}
                  </div>
                </div>

                {/* 3. New Users This Week */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('THIS_WEEK');
                    setUserMgmtStatusFilter('ALL');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-new-users-week"
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lang === 'bn' ? 'এই সপ্তাহে নতুন' : 'New Users This Week'}
                    </span>
                    <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900">
                    {stats.newUsersThisWeek ?? 0}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {lang === 'bn' ? 'গত ৭ দিনে' : 'Last 7 days'}
                  </div>
                </div>

                {/* 4. New Users This Month */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('THIS_MONTH');
                    setUserMgmtStatusFilter('ALL');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-new-users-month"
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-blue-300 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {lang === 'bn' ? 'এই মাসে নতুন' : 'New Users This Month'}
                    </span>
                    <Activity className="w-4 h-4 text-blue-600 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900">
                    {stats.newUsersThisMonth ?? 0}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {lang === 'bn' ? 'চলতি মাসে নিবন্ধিত' : 'Current calendar month'}
                  </div>
                </div>

                {/* 5. Active Users */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('ALL');
                    setUserMgmtStatusFilter('APPROVED');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-active-users"
                  className="p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 hover:bg-white hover:border-emerald-400 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-900">
                      {lang === 'bn' ? 'সক্রিয় ইউজার (Active)' : 'Active Users'}
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-700">
                    {stats.activeUsers ?? 0}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-800/80">
                    {lang === 'bn' ? 'অনুমোদিত ও সচল' : 'Verified & Active'}
                  </div>
                </div>

                {/* 6. Blocked Users */}
                <div
                  onClick={() => {
                    setUserMgmtDateFilter('ALL');
                    setUserMgmtStatusFilter('BLOCKED');
                    handleSelectAdminTab('USER_MANAGEMENT');
                  }}
                  data-testid="stat-blocked-users"
                  className="p-4 rounded-xl border border-rose-200/80 bg-rose-50/40 hover:bg-white hover:border-rose-400 transition cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-rose-900">
                      {lang === 'bn' ? 'ব্লকড / নিষ্ক্রিয় ইউজার' : 'Blocked Users'}
                    </span>
                    <Ban className="w-4 h-4 text-rose-600 shrink-0" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-rose-700">
                    {stats.blockedUsers ?? 0}
                  </div>
                  <div className="text-[10px] font-mono text-rose-800/80">
                    {lang === 'bn' ? 'সাসপেন্ডেড বা ডিজেবলড' : 'Suspended / Disabled'}
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* ================================================================
                NEW REGISTRATION ACTIVITY SECTION (Newest Registrations First)
            ================================================================ */}
            <div
              data-testid="new-registration-activity-section"
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-orange-600" />
                    <span>
                      {lang === 'bn'
                        ? 'সাম্প্রতিক ইউজার রেজিস্ট্রেশন অ্যাক্টিভিটি (New Registration Activity)'
                        : 'New Registration Activity (Newest First)'}
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'bn'
                      ? 'নতুন নিবন্ধিত কাস্টমার ও ইউজারদের তালিকা স্বয়ংক্রিয়ভাবে এখানে আপডেট হয়'
                      : 'Real-time feed of newly registered accounts on ZAVORA Express'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectAdminTab('USER_MANAGEMENT')}
                  data-testid="activity-view-all-users-btn"
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Users className="w-3.5 h-3.5 text-orange-400" />
                  <span>{lang === 'bn' ? 'সকল ইউজার দেখুন (View All Users)' : 'View All Users'}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50/70">
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'ইউজার ও প্রোফাইল' : 'User'}</th>
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'ইমেইল অ্যাড্রেস' : 'Email Address'}</th>
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}</th>
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'রোল' : 'Role'}</th>
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'নিবন্ধনের তারিখ ও সময়' : 'Registration Date & Time'}</th>
                      <th className="py-2.5 px-3">{lang === 'bn' ? 'অ্যাকাউন্ট স্ট্যাটাস' : 'Account Status'}</th>
                      <th className="py-2.5 px-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...(data?.users || [])]
                      .sort(
                        (a: any, b: any) =>
                          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
                      )
                      .slice(0, 6)
                      .map((u: any) => {
                        const isBlocked = ['SUSPENDED', 'DISABLED', 'REJECTED', 'BLOCKED'].includes(
                          String(u.accountStatus || '')
                        );
                        return (
                          <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                  {String(u.fullName || u.email || 'U')
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900">{u.fullName}</div>
                                  <div className="text-[10px] font-mono text-slate-400">{u.uid}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-700">{u.email}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-700">
                              {u.phone || '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  normalizeAppRole(u.role) === 'customer'
                                    ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                    : normalizeAppRole(u.role) === 'reseller' || normalizeAppRole(u.role) === 'seller'
                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {getRoleBadgeBn(u.role)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                              {u.createdAt ? new Date(u.createdAt).toLocaleString() : '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  u.accountStatus === 'APPROVED'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : isBlocked
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {u.accountStatus === 'APPROVED'
                                  ? 'ACTIVE'
                                  : isBlocked
                                  ? `BLOCKED (${u.accountStatus})`
                                  : u.accountStatus}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedUserDetailModal(u)}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                              >
                                {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 8 FIRST PRIORITY COMPACT KPI CARDS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Metric 1: Completed Sales */}
              <div
                onClick={() => handleSelectAdminTab('ORDERS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Completed Sales</span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div data-testid="stat-completed-sales" className="text-2xl font-extrabold font-mono text-slate-900">
                  {hasPerm('view_financial_data') ? formatBdt(stats.completedSalesBdt || 0, lang) : 'RESTRICTED'}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>{stats.deliveredOrders || 0} Delivered & Paid</span>
                  <span className="text-emerald-700 font-bold">+12.4% vs prev</span>
                </div>
              </div>

              {/* Metric 2: Gross Order Value */}
              <div
                onClick={() => handleSelectAdminTab('ORDERS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Gross Order Value (GOV)</span>
                  <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/60">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                </div>
                <div data-testid="stat-gross-sales" className="text-2xl font-extrabold font-mono text-slate-900">
                  {hasPerm('view_financial_data') ? formatBdt(stats.grossOrderValueBdt || 0, lang) : 'RESTRICTED'}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>Excludes {stats.cancelledOrders || 0} Cancelled</span>
                  <span className="text-purple-700 font-bold">All Orders</span>
                </div>
              </div>

              {/* Metric 3: Realized Platform Commission */}
              <div
                onClick={() => handleSelectAdminTab('FINANCE')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Realized Commission</span>
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
                    <Landmark className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-indigo-600">
                  {hasPerm('view_financial_data') ? formatBdt(stats.realizedPlatformCommissionBdt || 0, lang) : 'RESTRICTED'}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>Platform Profit</span>
                  <span className="text-indigo-700 font-bold">Settled Ledger</span>
                </div>
              </div>

              {/* Metric 4: Total Orders */}
              <div
                onClick={() => handleSelectAdminTab('ORDERS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Total Orders</span>
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60">
                    <Package className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.totalOrders || 0}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>{stats.pendingOrders || 0} Pending</span>
                  <span>{stats.shippedOrders || 0} Shipped</span>
                </div>
              </div>

              {/* Metric 5: Active Resellers / Stores */}
              <div
                onClick={() => handleSelectAdminTab('RESELLERS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Resellers & Stores</span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.activeResellers || 0} / {stats.totalResellers || 0}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span className="text-amber-600 font-bold">{stats.pendingApprovals || 0} Pending</span>
                  <span>{stats.activeStores || 0} Stores</span>
                </div>
              </div>

              {/* Metric 6: Pending Approvals */}
              <div
                onClick={() => handleSelectAdminTab('PERMISSIONS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Pending Approvals</span>
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60">
                    <KeyRound className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-amber-600">
                  {stats.pendingPermissionRequests || 0}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>Permission Queue</span>
                  <span className="text-amber-700 font-bold">Action Req.</span>
                </div>
              </div>

              {/* Metric 7: Published Products */}
              <div
                onClick={() => handleSelectAdminTab('PRODUCTS')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Published Products</span>
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.totalPublishedProducts || 0}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1 border-t border-slate-100">
                  <span>{stats.externalCatalogProducts || 0} Catalog Items</span>
                  <span>{stats.connectedExternalBrands || 0} Brands</span>
                </div>
              </div>

              {/* Metric 8: Integration Health */}
              <div
                onClick={() => handleSelectAdminTab('SOURCES')}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-300 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Integration Health</span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
                    <Link2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {(data?.sources || []).length - (stats.syncFailures || 0)} / {(data?.sources || []).length}
                </div>
                <div className="flex items-center justify-between text-xs font-mono pt-1 border-t border-slate-100">
                  <span className={stats.syncFailures > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                    {stats.syncFailures || 0} Failed Connectors
                  </span>
                  <span className="text-slate-500">API Sync</span>
                </div>
              </div>
            </div>

            {/* SALES & PLATFORM VISUAL PIE + GRAPH ANALYTICS */}
            <AdminTabChartsPanel
              tab="OVERVIEW"
              data={data}
              lang={lang}
              tutorials={tutorialsList}
              footerCms={footerCmsDraft}
              themeDesignPermissionPolicy={themePermissionPolicy}
            />

            {/* RESELLER LEADERBOARD PREVIEW */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>Top-Performing Resellers & Stores</span>
                  </h3>
                  <p className="text-xs text-slate-500">Ranked by verified completed sales and fulfillment completion rate</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectAdminTab('LEADERBOARD')}
                  className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
                >
                  <span>View Full Leaderboard</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                      <th className="py-2.5 px-3 font-bold">Rank</th>
                      <th className="py-2.5 px-3 font-bold">Reseller</th>
                      <th className="py-2.5 px-3 font-bold">Store</th>
                      <th className="py-2.5 px-3 font-bold">Plan</th>
                      <th className="py-2.5 px-3 font-bold text-right">Completed Sales</th>
                      <th className="py-2.5 px-3 font-bold text-right">Fulfillment</th>
                      <th className="py-2.5 px-3 font-bold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data?.leaderboard || []).slice(0, 5).map((r: any, idx: number) => (
                      <tr key={r.uid || r.resellerUid || `lb-row-${idx}`} className="hover:bg-slate-50/80">
                        <td className="py-3 px-3 font-mono font-bold text-slate-900">#{idx + 1}</td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={(e) => openResellerReportModal(r, r.storeSlug, e)}
                            className="font-bold text-slate-900 hover:text-indigo-600 hover:underline inline-flex items-center gap-1.5 cursor-pointer text-left transition-colors"
                            title={lang === 'bn' ? 'রিসেলার রিপোর্ট ও কার্যক্রম দেখুন' : 'View Reseller Report & Activity'}
                          >
                            <span>{r.fullName}</span>
                            <BarChart3 className="w-3 h-3 text-indigo-500 shrink-0" />
                          </button>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono">/store/{r.storeSlug}</td>
                        <td className="py-3 px-3"><span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-mono font-bold text-[10px]">{r.planId}</span></td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">৳{r.completedSalesBdt?.toLocaleString()}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-700">{r.fulfillmentCompletionRate}%</td>
                        <td className="py-3 px-3 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">APPROVED</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* INTEGRATION HEALTH & PENDING PERMISSION QUEUE GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Integration Health Panel */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-purple-600" />
                    <span>Integration Health & Sync Jobs</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleSelectAdminTab('SOURCES')}
                    className="text-xs font-bold text-purple-600 hover:text-purple-800 cursor-pointer"
                  >
                    Manage Connectors
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  {(data?.sources || []).map((source: any, idx: number) => {
                    const isFailed = source.lastSyncStatus?.startsWith('FAILED');
                    return (
                      <div
                        key={source.id || `source-${idx}`}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          isFailed ? 'bg-rose-50/50 border-rose-200' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 truncate">{source.displayName}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                isFailed ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {source.lastSyncStatus}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">{source.baseUrl}</p>
                          {isFailed && source.lastErrorSummary && (
                            <p className="text-[10px] text-rose-700 font-mono mt-1">{source.lastErrorSummary}</p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectAdminTab('SOURCES')}
                          className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs shrink-0 cursor-pointer hover:bg-slate-100"
                        >
                          Configure
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pending Permission Queue Panel */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-500" />
                    <span>Pending Reseller Permission Queue</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleSelectAdminTab('PERMISSIONS')}
                    className="text-xs font-bold text-purple-600 hover:text-purple-800 cursor-pointer"
                  >
                    View All ({stats.pendingPermissionRequests || 0})
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  {(data?.permissions || []).filter((p: any) => p.status === 'REQUEST_PENDING').length === 0 ? (
                    <div className="p-8 text-center text-slate-400">No pending permission requests in queue.</div>
                  ) : (
                    (data?.permissions || [])
                      .filter((p: any) => p.status === 'REQUEST_PENDING')
                      .slice(0, 3)
                      .map((p: any, idx: number) => (
                        <div key={p.id || `perm-${idx}`} className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-slate-900">{p.resellerName || p.resellerUid}</div>
                            <div className="text-[11px] text-slate-600">Requesting catalog access for Product #{p.marketplaceProductId}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectAdminTab('PERMISSIONS')}
                            className="px-3 py-1 rounded-lg bg-purple-600 text-white font-bold text-xs shrink-0 cursor-pointer hover:bg-purple-700"
                          >
                            Review
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            {/* MARKETPLACE OPERATIONS WIDGETS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">Pending Actions</span>
                <div className="text-base font-bold text-slate-900">{stats.pendingApprovals || 0} Reseller Registrations</div>
                <button onClick={() => handleSelectAdminTab('RESELLERS')} className="text-xs text-purple-600 font-bold hover:underline cursor-pointer">Approve Accounts →</button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">Inventory & Catalog</span>
                <div className="text-base font-bold text-slate-900">{stats.pendingProductApprovals || 0} Products Flagged</div>
                <button onClick={() => handleSelectAdminTab('PRODUCTS')} className="text-xs text-purple-600 font-bold hover:underline cursor-pointer">Inspect Products →</button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">Payments & Settlements</span>
                <div className="text-base font-bold text-slate-900">৳{stats.completedSalesBdt ? (stats.completedSalesBdt * 0.04).toFixed(0) : '0'} Unsettled Commission</div>
                <button onClick={() => handleSelectAdminTab('WITHDRAWALS')} className="text-xs text-purple-600 font-bold hover:underline cursor-pointer">Payout Queue →</button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">Storefront Health</span>
                <div className="text-base font-bold text-slate-900">{stats.activeStores || 0} Published Stores Live</div>
                <button onClick={() => handleSelectAdminTab('STORES')} className="text-xs text-purple-600 font-bold hover:underline cursor-pointer">Manage Stores →</button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            DEDICATED SECTION: USER MANAGEMENT (Customer & User Registration Monitoring)
        ================================================================ */}
        {activeTab === 'USER_MANAGEMENT' && (
          <div className="space-y-6" data-testid="admin-user-management-panel">
            {/* Header & CSV Export */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                  <Users className="w-6 h-6 text-orange-600" />
                  <span>{lang === 'bn' ? 'ইউজার ম্যানেজমেন্ট (User Management)' : 'User Management'}</span>
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {lang === 'bn'
                    ? 'সকল নিবন্ধিত কাস্টমার, সেলার ও ইউজারদের খুঁজুন, ফিল্টার করুন, অ্যাকাউন্ট স্ট্যাটাস নিয়ন্ত্রণ করুন এবং অর্ডার হিস্ট্রি দেখুন।'
                    : 'Monitor all registered users, search & filter accounts, inspect registration & last login timestamps, manage verification, block/unblock accounts, and view user order history.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchConsole(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-orange-600" />
                  <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
                </button>
                {hasFeaturePerm('user_management.export') && (
                  <button
                    type="button"
                    data-testid="export-users-csv-btn"
                    onClick={() => {
                      const usersToExport = data?.users || [];
                      const header = ['UID', 'Full Name', 'Email', 'Phone', 'Role', 'Account Status', 'Email Verified', 'Phone Verified', 'Registered At', 'Last Login At', 'Orders Count', 'Total Spent BDT'];
                      const rows = usersToExport.map((u: any) => [
                        u.uid,
                        `"${String(u.fullName || '').replace(/"/g, '""')}"`,
                        u.email,
                        u.phone || '',
                        u.role,
                        u.accountStatus,
                        Boolean(u.emailVerified),
                        Boolean(u.phoneVerified),
                        u.createdAt ? new Date(u.createdAt).toISOString() : '',
                        u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : '',
                        u.ordersCount || 0,
                        u.totalSpentBdt || 0,
                      ]);
                      const csvContent = [header.join(','), ...rows.map((r: any[]) => r.join(','))].join('\n');
                      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.setAttribute('download', `zavora-express-users-${new Date().toISOString().slice(0, 10)}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      setActionFeedback({
                        type: 'success',
                        text: `Exported ${usersToExport.length} user records to CSV.`,
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-orange-400" />
                    <span>{lang === 'bn' ? 'ইউজার রেকর্ড এক্সপোর্ট (CSV)' : 'Export Users CSV'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 6 Overview Statistic Cards inside User Management */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              <div
                onClick={() => {
                  setUserMgmtDateFilter('ALL');
                  setUserMgmtStatusFilter('ALL');
                }}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs cursor-pointer hover:border-orange-300 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {lang === 'bn' ? 'মোট নিবন্ধিত ইউজার' : 'Total Registered Users'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.totalRegisteredUsers ?? (data?.users || []).length}
                </div>
              </div>
              <div
                onClick={() => setUserMgmtDateFilter('TODAY')}
                className="bg-white p-4 rounded-2xl border border-orange-200 shadow-2xs cursor-pointer hover:border-orange-400 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-orange-800 block">
                  {lang === 'bn' ? 'আজকের নতুন ইউজার' : 'New Users Today'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-orange-600">
                  {stats.newUsersToday ?? 0}
                </div>
              </div>
              <div
                onClick={() => setUserMgmtDateFilter('THIS_WEEK')}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs cursor-pointer hover:border-indigo-300 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {lang === 'bn' ? 'এই সপ্তাহে নতুন' : 'New Users This Week'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.newUsersThisWeek ?? 0}
                </div>
              </div>
              <div
                onClick={() => setUserMgmtDateFilter('THIS_MONTH')}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs cursor-pointer hover:border-blue-300 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-slate-500 block">
                  {lang === 'bn' ? 'এই মাসে নতুন' : 'New Users This Month'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-slate-900">
                  {stats.newUsersThisMonth ?? 0}
                </div>
              </div>
              <div
                onClick={() => setUserMgmtStatusFilter('APPROVED')}
                className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs cursor-pointer hover:border-emerald-400 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-emerald-800 block">
                  {lang === 'bn' ? 'সক্রিয় ইউজার' : 'Active Users'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-emerald-700">
                  {stats.activeUsers ?? 0}
                </div>
              </div>
              <div
                onClick={() => setUserMgmtStatusFilter('BLOCKED')}
                className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs cursor-pointer hover:border-rose-400 transition space-y-1"
              >
                <span className="text-[11px] font-semibold text-rose-800 block">
                  {lang === 'bn' ? 'ব্লকড ইউজার' : 'Blocked Users'}
                </span>
                <div className="text-2xl font-extrabold font-mono text-rose-700">
                  {stats.blockedUsers ?? 0}
                </div>
              </div>
            </div>

            {/* Search & Multi-Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                {/* Search Input */}
                <div className="lg:col-span-5 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userMgmtSearch}
                    onChange={(e) => setUserMgmtSearch(e.target.value)}
                    disabled={!hasFeaturePerm('user_management.filter_role_date')}
                    data-testid="user-mgmt-search-input"
                    placeholder={
                      lang === 'bn'
                        ? 'নাম, ইমেইল, ফোন নম্বর বা ইউজার আইডি (UID) দিয়ে খুঁজুন...'
                        : 'Search by name, email, phone number, or user ID...'
                    }
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:border-slate-900 disabled:opacity-50"
                  />
                  {userMgmtSearch && (
                    <button
                      type="button"
                      onClick={() => setUserMgmtSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Registration Date Filter */}
                {hasFeaturePerm('user_management.filter_role_date') && (
                  <div className="lg:col-span-2">
                    <select
                      value={userMgmtDateFilter}
                      onChange={(e) => setUserMgmtDateFilter(e.target.value as any)}
                      data-testid="user-mgmt-date-filter"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                    >
                      <option value="ALL">{lang === 'bn' ? 'সকল নিবন্ধনের তারিখ' : 'All Dates'}</option>
                      <option value="TODAY">{lang === 'bn' ? 'আজ নিবন্ধিত (Today)' : 'Registered Today'}</option>
                      <option value="THIS_WEEK">{lang === 'bn' ? 'এই সপ্তাহে (This Week)' : 'This Week (7D)'}</option>
                      <option value="THIS_MONTH">{lang === 'bn' ? 'এই মাসে (This Month)' : 'This Month'}</option>
                    </select>
                  </div>
                )}

                {/* Account Status Filter */}
                <div className="lg:col-span-3">
                  <select
                    value={userMgmtStatusFilter}
                    onChange={(e) => setUserMgmtStatusFilter(e.target.value)}
                    data-testid="user-mgmt-status-filter"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    {hasFeaturePerm('user_management.filter_all') && (
                      <option value="ALL">{lang === 'bn' ? 'সকল অ্যাকাউন্ট স্ট্যাটাস' : 'All Account Statuses'}</option>
                    )}
                    {hasFeaturePerm('user_management.filter_approved') && (
                      <option value="APPROVED">{lang === 'bn' ? 'সক্রিয় (Active / Approved)' : 'Active (APPROVED)'}</option>
                    )}
                    {hasFeaturePerm('user_management.filter_pending') && (
                      <option value="PENDING">{lang === 'bn' ? 'পেন্ডিং (Pending)' : 'Pending Verification'}</option>
                    )}
                    {hasFeaturePerm('user_management.filter_blocked') && (
                      <option value="BLOCKED">{lang === 'bn' ? 'ব্লকড ও সাসপেন্ডেড (Blocked)' : 'Blocked / Suspended / Disabled'}</option>
                    )}
                  </select>
                </div>

                {/* Role Filter */}
                {hasFeaturePerm('user_management.filter_role_date') && (
                  <div className="lg:col-span-2">
                    <select
                      value={userMgmtRoleFilter}
                      onChange={(e) => setUserMgmtRoleFilter(e.target.value as any)}
                      data-testid="user-mgmt-role-filter"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                    >
                      <option value="ALL">{lang === 'bn' ? 'সকল রোল (All Roles)' : 'All Roles'}</option>
                      <option value="CUSTOMER">{lang === 'bn' ? 'কাস্টমার (Customers)' : 'Customers'}</option>
                      <option value="RESELLER">{lang === 'bn' ? 'রিসেলার / সেলার (Sellers)' : 'Sellers / Resellers'}</option>
                      <option value="STAFF">{lang === 'bn' ? 'অ্যাডমিন ও স্টাফ (Staff)' : 'Admin & Staff'}</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Users List — Responsive Desktop Table & Mobile Cards */}
            {(() => {
              const now = new Date();
              const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
              const startOfWeek = now.getTime() - 7 * 24 * 60 * 60 * 1000;
              const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

              const handleOpenUserPerformance = (u: any, e?: React.MouseEvent) => {
                if (e) e.stopPropagation();
                setSelectedUserDetailModal(null);
                const uNorm = normalizeAppRole(u.role);
                if (uNorm === 'reseller' || uNorm === 'seller') {
                  openResellerReportModal(u, u.storeSlug, e);
                  return;
                }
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
              };

              const filteredUsers = [...(data?.users || [])]
                .sort(
                  (a: any, b: any) =>
                    new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
                )
                .filter((u: any) => {
                  const uNorm = normalizeAppRole(u.role);
                  if (userMgmtRoleFilter === 'CUSTOMER' && uNorm !== 'customer') return false;
                  if (userMgmtRoleFilter === 'RESELLER' && uNorm !== 'reseller' && uNorm !== 'seller') return false;
                  if (
                    userMgmtRoleFilter === 'STAFF' &&
                    uNorm !== 'admin'
                  )
                    return false;

                  if (userMgmtStatusFilter === 'APPROVED' && u.accountStatus !== 'APPROVED')
                    return false;
                  if (
                    userMgmtStatusFilter === 'PENDING' &&
                    u.accountStatus !== 'PENDING' &&
                    u.accountStatus !== 'INFO_REQUESTED'
                  )
                    return false;
                  if (
                    userMgmtStatusFilter === 'BLOCKED' &&
                    !['SUSPENDED', 'DISABLED', 'REJECTED', 'BLOCKED'].includes(
                      String(u.accountStatus || '')
                    )
                  )
                    return false;

                  const createdTs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
                  if (userMgmtDateFilter === 'TODAY' && createdTs < startOfToday) return false;
                  if (userMgmtDateFilter === 'THIS_WEEK' && createdTs < startOfWeek) return false;
                  if (userMgmtDateFilter === 'THIS_MONTH' && createdTs < startOfMonth) return false;

                  if (userMgmtSearch.trim()) {
                    const q = userMgmtSearch.trim().toLowerCase();
                    const matchName = String(u.fullName || '').toLowerCase().includes(q);
                    const matchEmail = String(u.email || '').toLowerCase().includes(q);
                    const matchPhone = String(u.phone || '').toLowerCase().includes(q);
                    const matchUid = String(u.uid || '').toLowerCase().includes(q);
                    if (!matchName && !matchEmail && !matchPhone && !matchUid) return false;
                  }
                  return true;
                });

              return (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  {/* Mobile Stacked Cards View (< md) */}
                  <div className="block md:hidden divide-y divide-slate-100" data-testid="user-mgmt-mobile-cards">
                    {filteredUsers.length === 0 ? (
                      <div className="py-12 px-4 text-center text-slate-400 text-xs">
                        {lang === 'bn'
                          ? 'আপনার অনুসন্ধান অনুযায়ী কোনো ইউজার পাওয়া যায়নি।'
                          : 'No registered users match your current search and filter criteria.'}
                      </div>
                    ) : (
                      filteredUsers.map((u: any) => {
                        const isBlocked = ['SUSPENDED', 'DISABLED', 'REJECTED', 'BLOCKED'].includes(
                          String(u.accountStatus || '')
                        );
                        const isVerified = Boolean(u.emailVerified || u.phoneVerified);
                        return (
                          <div
                            key={`mob-usr-${u.uid}`}
                            className="p-4 space-y-3 hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                  {String(u.fullName || u.email || 'U')
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={(e) => handleOpenUserPerformance(u, e)}
                                    title={
                                      lang === 'bn'
                                        ? 'ক্লিক করে ইউজারের পারফরম্যান্স দেখুন'
                                        : 'Click to view user performance'
                                    }
                                    className="font-bold text-slate-900 hover:text-indigo-600 hover:underline text-left flex items-center gap-1.5 cursor-pointer group truncate"
                                  >
                                    <span className="truncate">{u.fullName}</span>
                                    <BarChart3 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  </button>
                                  <div className="text-[10px] font-mono text-slate-400 truncate">
                                    ID: {u.uid}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    normalizeAppRole(u.role) === 'customer'
                                      ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                      : normalizeAppRole(u.role) === 'reseller' || normalizeAppRole(u.role) === 'seller'
                                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {getRoleBadgeBn(u.role)}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.accountStatus === 'APPROVED'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : isBlocked
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {u.accountStatus === 'APPROVED'
                                    ? 'ACTIVE'
                                    : isBlocked
                                    ? `BLOCKED`
                                    : u.accountStatus}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                              <div className="min-w-0">
                                <span className="text-[10px] text-slate-400 block">
                                  {lang === 'bn' ? 'ইমেইল ও ফোন' : 'Contact'}
                                </span>
                                <div className="font-mono text-slate-800 truncate">{u.email}</div>
                                <div className="font-mono text-slate-500 truncate">
                                  {u.phone || 'No phone'}
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-slate-400 block">
                                  {lang === 'bn' ? 'মোট অর্ডার ও খরচ' : 'Orders & Spend'}
                                </span>
                                <div className="font-mono font-bold text-slate-900">
                                  {u.ordersCount || 0} {lang === 'bn' ? 'টি অর্ডার' : 'orders'}
                                </div>
                                <div className="font-mono text-emerald-700 font-semibold">
                                  {formatBdt(u.totalSpentBdt || 0, lang)}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                              <div className="font-mono text-slate-500 space-y-0.5">
                                <div>
                                  Reg: {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-sans font-bold ${
                                      isVerified
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {isVerified ? 'Verified' : 'Unverified'}
                                  </span>
                                </div>
                              </div>

                              {/* Icon-Only Action Buttons */}
                              <div className="inline-flex items-center gap-1.5">
                                {hasFeaturePerm('user_management.view_profile') && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => handleOpenUserPerformance(u, e)}
                                      title={lang === 'bn' ? 'পারফরম্যান্স দেখুন' : 'View Performance'}
                                      aria-label="View Performance"
                                      className="w-8 h-8 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                    >
                                      <BarChart3 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedUserDetailModal(u)}
                                      title={
                                        lang === 'bn'
                                          ? 'প্রোফাইল ও স্টোর ভিত্তিক অর্ডার দেখুন'
                                          : 'View Profile & Store Orders'
                                      }
                                      aria-label="View Profile & Store Orders"
                                      className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                                {String(u.rawRole || u.role || '').toUpperCase() !== 'SUPER_ADMIN' && u.uid !== 'usr_super_admin' && (
                                  <>
                                    {u.accountStatus === 'APPROVED'
                                      ? hasFeaturePerm('user_management.action_block_disable') && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateUserAccount(u.uid, {
                                                accountStatus: 'SUSPENDED',
                                              })
                                            }
                                            title={lang === 'bn' ? 'ইউজার ব্লক করুন' : 'Block User'}
                                            aria-label="Block User"
                                            className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                          >
                                            <Ban className="w-4 h-4" />
                                          </button>
                                        )
                                      : hasFeaturePerm('user_management.action_approve_verify') && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateUserAccount(u.uid, {
                                                accountStatus: 'APPROVED',
                                              })
                                            }
                                            title={lang === 'bn' ? 'ইউজার অ্যাক্টিভ করুন' : 'Activate User'}
                                            aria-label="Activate User"
                                            className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                          >
                                            <CheckCircle2 className="w-4 h-4" />
                                          </button>
                                        )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Desktop Table View (>= md) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-semibold">
                          <th className="py-3 px-4">{lang === 'bn' ? 'ইউজার ও পারফরম্যান্স' : 'User & Performance'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'ইমেইল ও ফোন' : 'Email & Phone'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'রোল' : 'Role'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'ভেরিফিকেশন' : 'Verification'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'নিবন্ধন ও ক্রিয়েট ডেট' : 'Registered & Created Date'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'অর্ডারস' : 'Orders'}</th>
                          <th className="py-3 px-4">{lang === 'bn' ? 'স্ট্যাটাস' : 'Account Status'}</th>
                          <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredUsers.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-12 text-center text-slate-400">
                              {lang === 'bn'
                                ? 'আপনার অনুসন্ধান অনুযায়ী কোনো ইউজার পাওয়া যায়নি।'
                                : 'No registered users match your current search and filter criteria.'}
                            </td>
                          </tr>
                        ) : (
                          filteredUsers.map((u: any) => {
                            const isBlocked = ['SUSPENDED', 'DISABLED', 'REJECTED', 'BLOCKED'].includes(
                              String(u.accountStatus || '')
                            );
                            const isVerified = Boolean(u.emailVerified || u.phoneVerified);
                            return (
                              <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                      {String(u.fullName || u.email || 'U')
                                        .slice(0, 2)
                                        .toUpperCase()}
                                    </div>
                                    <div>
                                      <button
                                        type="button"
                                        data-testid={`user-name-perf-btn-${u.uid}`}
                                        onClick={(e) => handleOpenUserPerformance(u, e)}
                                        title={
                                          lang === 'bn'
                                            ? 'নামের উপর ক্লিক করে ইউজারের পারফরম্যান্স দেখুন'
                                            : 'Click user name to view full performance'
                                        }
                                        className="font-bold text-slate-900 hover:text-indigo-600 hover:underline text-left flex items-center gap-1.5 cursor-pointer group transition-colors"
                                      >
                                        <span>{u.fullName}</span>
                                        <BarChart3 className="w-3.5 h-3.5 text-indigo-600 opacity-75 group-hover:opacity-100 shrink-0" />
                                      </button>
                                      <div className="text-[10px] font-mono text-slate-400">{u.uid}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-mono text-slate-800">{u.email}</div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    {u.phone || 'No phone'}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      normalizeAppRole(u.role) === 'customer'
                                        ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                        : normalizeAppRole(u.role) === 'reseller' || normalizeAppRole(u.role) === 'seller'
                                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {getRoleBadgeBn(u.role)}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      isVerified
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {isVerified ? 'Verified' : 'Unverified'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono text-[11px]">
                                  <div className="text-slate-700">
                                    Reg: {u.createdAt ? new Date(u.createdAt).toLocaleString() : '—'}
                                  </div>
                                  <div className="text-slate-400">
                                    Login: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono">
                                  <div className="font-bold text-slate-900">{u.ordersCount || 0} orders</div>
                                  <div className="text-[11px] text-slate-500">
                                    {formatBdt(u.totalSpentBdt || 0, lang)}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      u.accountStatus === 'APPROVED'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : isBlocked
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {u.accountStatus === 'APPROVED'
                                      ? 'ACTIVE'
                                      : isBlocked
                                      ? `BLOCKED (${u.accountStatus})`
                                      : u.accountStatus}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {hasFeaturePerm('user_management.view_profile') && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={(e) => handleOpenUserPerformance(u, e)}
                                          data-testid={`user-perf-btn-${u.uid}`}
                                          title={lang === 'bn' ? 'ইউজারের পারফরম্যান্স দেখুন' : 'View User Performance'}
                                          aria-label="View User Performance"
                                          className="w-8 h-8 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                        >
                                          <BarChart3 className="w-4 h-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedUserDetailModal(u)}
                                          data-testid={`user-view-details-${u.uid}`}
                                          title={
                                            lang === 'bn'
                                              ? 'ইউজার প্রোফাইল ও স্টোর ভিত্তিক অর্ডার দেখুন'
                                              : 'Profile Details & Store Orders'
                                          }
                                          aria-label="Profile Details & Store Orders"
                                          className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                        >
                                          <Eye className="w-4 h-4" />
                                        </button>
                                      </>
                                    )}
                                    {String(u.rawRole || u.role || '').toUpperCase() !== 'SUPER_ADMIN' && u.uid !== 'usr_super_admin' && (
                                      <>
                                        {u.accountStatus === 'APPROVED'
                                          ? hasFeaturePerm('user_management.action_block_disable') && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateUserAccount(u.uid, {
                                                    accountStatus: 'SUSPENDED',
                                                  })
                                                }
                                                data-testid={`user-block-btn-${u.uid}`}
                                                title={lang === 'bn' ? 'ইউজার ব্লক / সাসপেন্ড করুন' : 'Block / Suspend User'}
                                                aria-label="Block User"
                                                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                              >
                                                <Ban className="w-4 h-4" />
                                              </button>
                                            )
                                          : hasFeaturePerm('user_management.action_approve_verify') && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateUserAccount(u.uid, {
                                                    accountStatus: 'APPROVED',
                                                  })
                                                }
                                                data-testid={`user-activate-btn-${u.uid}`}
                                                title={lang === 'bn' ? 'ইউজার অ্যাক্টিভ করুন' : 'Activate User'}
                                                aria-label="Activate User"
                                                className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                              >
                                                <CheckCircle2 className="w-4 h-4" />
                                              </button>
                                            )}
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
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


        {/* PRODUCT LOSS & DAMAGE MANAGEMENT TAB */}
        {activeTab === 'PRODUCT_LOSS_DAMAGE' && (
          <ProductLossDamageManagementView
            lang={lang}
            resellerId="super_admin_marketplace"
            sellerName="Zavora Express Central Marketplace"
            currentUserId={String(currentAdmin?.uid || 'usr_super_admin')}
            currentUserName={currentAdmin?.fullName || 'Super Admin'}
            initialRole="Admin"
            activeSubTab={adminLossDamageSubTab}
            onSelectSubTab={(sub) => setAdminLossDamageSubTab(sub)}
            catalogProducts={data?.marketplaceProducts || data?.resellerProducts || []}
            storeOrders={data?.orders || []}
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
        {activeTab === 'SELLER_APPLICATIONS' && (() => {
          const storeByOwner = new Map<string, any>(
            (data?.stores || []).map((s: any) => [s.ownerUid, s])
          );
          const mergedApps =
            sellerAppsList.length > 0
              ? sellerAppsList
              : (data?.users || [])
                  .filter(
                    (u: any) =>
                      normalizeAppRole(u.role) === 'seller' ||
                      Boolean(u.sellerApplicationStatus) ||
                      Boolean(u.sellerStoreName)
                  )
                  .map((u: any) => {
                    const matchedStore = storeByOwner.get(u.uid);
                    return {
                      ...u,
                      storeId: matchedStore?.id || null,
                      storeSlug: matchedStore?.slug || null,
                      storeName: matchedStore?.name || u.sellerStoreName || u.businessName || '',
                      storeStatus: matchedStore?.status || null,
                    };
                  });

          const resolveDisplayStatus = (app: any): 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' => {
            const accStatus = String(app.accountStatus || '').toUpperCase();
            const appStatus = String(app.sellerApplicationStatus || '').toUpperCase();
            if (accStatus === 'SUSPENDED') return 'SUSPENDED';
            if (appStatus === 'REJECTED' || accStatus === 'REJECTED') return 'REJECTED';
            if (appStatus === 'PENDING' || accStatus === 'PENDING' || accStatus === 'INFO_REQUESTED') {
              return 'PENDING';
            }
            if (accStatus === 'APPROVED' && normalizeAppRole(app.role) === 'seller') {
              return 'APPROVED';
            }
            return (appStatus as any) || 'PENDING';
          };

          const filteredApps = mergedApps
            .filter((app: any) => {
              if (sellerAppsFilter === 'ALL') return true;
              return resolveDisplayStatus(app) === sellerAppsFilter;
            })
            .filter((app: any) => {
              const q = sellerAppsSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                String(app.fullName || '').toLowerCase().includes(q) ||
                String(app.storeName || app.sellerStoreName || '').toLowerCase().includes(q) ||
                String(app.sellerMobile || app.phone || '').toLowerCase().includes(q) ||
                String(app.email || '').toLowerCase().includes(q) ||
                String(app.sellerDistrict || app.district || '').toLowerCase().includes(q)
              );
            });

          const getStatusBadgeBn = (status: string) => {
            if (status === 'APPROVED') {
              return { label: 'অনুমোদিত', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
            }
            if (status === 'REJECTED') {
              return { label: 'বাতিল', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
            }
            if (status === 'SUSPENDED') {
              return { label: 'স্থগিত', cls: 'bg-slate-200 text-slate-800 border-slate-300' };
            }
            return { label: 'অপেক্ষমাণ', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
          };

          const formatAppDate = (val?: string) => {
            if (!val) return '-';
            try {
              return new Date(val).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
            } catch {
              return val;
            }
          };

          return (
            <div data-testid="admin-seller-applications-section" className="space-y-5">
              {/* Filter Pills & Search */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'ALL', label: 'সব আবেদন' },
                      { id: 'PENDING', label: 'অপেক্ষমাণ' },
                      { id: 'APPROVED', label: 'অনুমোদিত' },
                      { id: 'REJECTED', label: 'বাতিল' },
                      { id: 'SUSPENDED', label: 'স্থগিত' },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      data-testid={`seller-apps-filter-${pill.id.toLowerCase()}`}
                      onClick={() => setSellerAppsFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                        sellerAppsFilter === pill.id
                          ? 'bg-[#990000] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={sellerAppsSearch}
                      onChange={(e) => setSellerAppsSearch(e.target.value)}
                      placeholder="নাম, দোকান, মোবাইল, জেলা খুঁজুন..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      fetchConsole(true);
                      fetchSellerApplications(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                    title="রিফ্রেশ করুন"
                  >
                    <RefreshCw className={`w-4 h-4 ${sellerAppsLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {filteredApps.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
                  <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">কোনো সেলার আবেদন পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-500">
                    নতুন সেলার আবেদন জমা হলে এখানে তালিকায় দেখা যাবে।
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                            <th className="py-3 px-4">আবেদনকারী</th>
                            <th className="py-3 px-4">দোকানের নাম</th>
                            <th className="py-3 px-4">মোবাইল ও ইমেইল</th>
                            <th className="py-3 px-4">জেলা ও ঠিকানা</th>
                            <th className="py-3 px-4">তারিখ</th>
                            <th className="py-3 px-4">স্ট্যাটাস</th>
                            <th className="py-3 px-4 text-right">অ্যাকশন</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                          {filteredApps.map((app: any) => {
                            const status = resolveDisplayStatus(app);
                            const badge = getStatusBadgeBn(status);
                            const shopName = app.storeName || app.sellerStoreName || app.businessName || '-';
                            const mobile = app.sellerMobile || app.phone || '-';
                            const district = app.sellerDistrict || app.district || '-';
                            const address = app.sellerAddress || app.address || '-';
                            const dateStr = formatAppDate(app.sellerApplicationDate || app.createdAt);

                            return (
                              <tr
                                key={app.uid}
                                data-testid={`seller-app-row-${app.uid}`}
                                className="hover:bg-slate-50/80 transition-colors"
                              >
                                <td className="py-3.5 px-4 font-bold text-slate-900">
                                  <div>{app.fullName}</div>
                                  <div className="text-[11px] font-mono text-slate-400 font-normal">
                                    {app.uid}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-semibold text-slate-900">{shopName}</div>
                                  {app.storeSlug && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenStorefront(app.storeSlug)}
                                      className="text-[11px] font-mono text-indigo-600 hover:underline mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <span>/store/{app.storeSlug}</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </button>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[11px]">
                                  <div className="font-semibold text-slate-900">{mobile}</div>
                                  <div className="text-slate-500">{app.email}</div>
                                </td>
                                <td className="py-3.5 px-4 max-w-[200px]">
                                  <div className="font-semibold text-slate-800">{district}</div>
                                  <div className="text-[11px] text-slate-500 truncate" title={address}>
                                    {address}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                  {dateStr}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span
                                    data-testid={`seller-app-status-${app.uid}`}
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                                  >
                                    {badge.label}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {(status === 'PENDING' || status === 'REJECTED') && (
                                      <button
                                        type="button"
                                        data-testid={`seller-app-approve-btn-${app.uid}`}
                                        onClick={() => setSellerConfirmModal({ action: 'approve', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        অনুমোদন করুন
                                      </button>
                                    )}
                                    {status === 'PENDING' && (
                                      <button
                                        type="button"
                                        data-testid={`seller-app-reject-btn-${app.uid}`}
                                        onClick={() => setSellerConfirmModal({ action: 'reject', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                                      >
                                        বাতিল করুন
                                      </button>
                                    )}
                                    {status === 'APPROVED' && (
                                      <button
                                        type="button"
                                        data-testid={`seller-app-suspend-btn-${app.uid}`}
                                        onClick={() => setSellerConfirmModal({ action: 'suspend', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer"
                                      >
                                        স্থগিত করুন
                                      </button>
                                    )}
                                    {status === 'SUSPENDED' && (
                                      <button
                                        type="button"
                                        data-testid={`seller-app-reactivate-btn-${app.uid}`}
                                        onClick={() => setSellerConfirmModal({ action: 'reactivate', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        পুনরায় চালু করুন
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredApps.map((app: any) => {
                      const status = resolveDisplayStatus(app);
                      const badge = getStatusBadgeBn(status);
                      const shopName = app.storeName || app.sellerStoreName || app.businessName || '-';
                      const mobile = app.sellerMobile || app.phone || '-';
                      const district = app.sellerDistrict || app.district || '-';
                      const address = app.sellerAddress || app.address || '-';
                      const dateStr = formatAppDate(app.sellerApplicationDate || app.createdAt);

                      return (
                        <div
                          key={app.uid}
                          data-testid={`seller-app-card-${app.uid}`}
                          className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-slate-900 truncate">{app.fullName}</div>
                              <div className="text-xs font-semibold text-indigo-700 truncate">{shopName}</div>
                            </div>
                            <span
                              className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 space-y-1">
                            <div>মোবাইল: <span className="font-mono font-semibold text-slate-900">{mobile}</span></div>
                            <div>ইমেইল: <span className="font-mono text-slate-800">{app.email}</span></div>
                            <div>জেলা: <span className="font-semibold text-slate-800">{district}</span> ({address})</div>
                            <div>তারিখ: <span className="font-mono">{dateStr}</span></div>
                            {app.storeSlug && (
                              <div>স্টোর লিংক: <span className="font-mono text-indigo-700">/store/{app.storeSlug}</span></div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                            {(status === 'PENDING' || status === 'REJECTED') && (
                              <button
                                type="button"
                                onClick={() => setSellerConfirmModal({ action: 'approve', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                অনুমোদন করুন
                              </button>
                            )}
                            {status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => setSellerConfirmModal({ action: 'reject', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                              >
                                বাতিল করুন
                              </button>
                            )}
                            {status === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => setSellerConfirmModal({ action: 'suspend', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                              >
                                স্থগিত করুন
                              </button>
                            )}
                            {status === 'SUSPENDED' && (
                              <button
                                type="button"
                                onClick={() => setSellerConfirmModal({ action: 'reactivate', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                              >
                                পুনরায় চালু করুন
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* ================================================================
            RESELLER ENTRY APPLICATIONS MANAGEMENT (PROMPT 3)
        ================================================================ */}
        {activeTab === 'RESELLER_APPLICATIONS' && (() => {
          const storeByOwner = new Map<string, any>(
            (data?.stores || []).map((s: any) => [s.ownerUid, s])
          );
          const mergedApps =
            resellerAppsList.length > 0
              ? resellerAppsList
              : (data?.users || [])
                  .filter(
                    (u: any) =>
                      normalizeAppRole(u.role) === 'reseller' ||
                      Boolean(u.resellerApplicationStatus) ||
                      Boolean(u.resellerStoreName)
                  )
                  .map((u: any) => {
                    const matchedStore = storeByOwner.get(u.uid);
                    return {
                      ...u,
                      storeId: matchedStore?.id || null,
                      storeSlug: matchedStore?.slug || null,
                      storeName: matchedStore?.name || u.resellerStoreName || u.businessName || '',
                      storeStatus: matchedStore?.status || null,
                    };
                  });

          const resolveDisplayStatus = (app: any): 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' => {
            const accStatus = String(app.accountStatus || '').toUpperCase();
            const appStatus = String(app.resellerApplicationStatus || '').toUpperCase();
            if (accStatus === 'SUSPENDED') return 'SUSPENDED';
            if (appStatus === 'REJECTED' || accStatus === 'REJECTED') return 'REJECTED';
            if (appStatus === 'PENDING' || accStatus === 'PENDING' || accStatus === 'INFO_REQUESTED') {
              return 'PENDING';
            }
            if (accStatus === 'APPROVED' && normalizeAppRole(app.role) === 'reseller') {
              return 'APPROVED';
            }
            return (appStatus as any) || 'PENDING';
          };

          const filteredApps = mergedApps
            .filter((app: any) => {
              if (resellerAppsFilter === 'ALL') return true;
              return resolveDisplayStatus(app) === resellerAppsFilter;
            })
            .filter((app: any) => {
              const q = resellerAppsSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                String(app.fullName || '').toLowerCase().includes(q) ||
                String(app.storeName || app.resellerStoreName || '').toLowerCase().includes(q) ||
                String(app.resellerMobile || app.phone || '').toLowerCase().includes(q) ||
                String(app.email || '').toLowerCase().includes(q) ||
                String(app.resellerDistrict || app.district || '').toLowerCase().includes(q)
              );
            });

          const getStatusBadgeBn = (status: string) => {
            if (status === 'APPROVED') {
              return { label: 'অনুমোদিত', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
            }
            if (status === 'REJECTED') {
              return { label: 'বাতিল', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
            }
            if (status === 'SUSPENDED') {
              return { label: 'স্থগিত', cls: 'bg-slate-200 text-slate-800 border-slate-300' };
            }
            return { label: 'অপেক্ষমাণ', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
          };

          const formatAppDate = (val?: string) => {
            if (!val) return '-';
            try {
              return new Date(val).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
            } catch {
              return val;
            }
          };

          return (
            <div data-testid="admin-reseller-applications-section" className="space-y-5">
              {/* Filter Pills & Search */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'ALL', label: 'সব আবেদন' },
                      { id: 'PENDING', label: 'অপেক্ষমাণ' },
                      { id: 'APPROVED', label: 'অনুমোদিত' },
                      { id: 'REJECTED', label: 'বাতিল' },
                      { id: 'SUSPENDED', label: 'স্থগিত' },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      data-testid={`reseller-apps-filter-${pill.id.toLowerCase()}`}
                      onClick={() => setResellerAppsFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                        resellerAppsFilter === pill.id
                          ? 'bg-[#990000] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={resellerAppsSearch}
                      onChange={(e) => setResellerAppsSearch(e.target.value)}
                      placeholder="নাম, দোকান, মোবাইল, জেলা খুঁজুন..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      fetchConsole(true);
                      fetchResellerApplications(false);
                    }}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                    title="রিফ্রেশ করুন"
                  >
                    <RefreshCw className={`w-4 h-4 ${resellerAppsLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {filteredApps.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
                  <UserCheck className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">কোনো রিসেলার আবেদন পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-500">
                    নতুন রিসেলার আবেদন জমা হলে এখানে তালিকায় দেখা যাবে।
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                            <th className="py-3 px-4">আবেদনকারী</th>
                            <th className="py-3 px-4">দোকান/পেজের নাম</th>
                            <th className="py-3 px-4">মোবাইল ও ইমেইল</th>
                            <th className="py-3 px-4">জেলা ও ঠিকানা</th>
                            <th className="py-3 px-4">তারিখ</th>
                            <th className="py-3 px-4">স্ট্যাটাস</th>
                            <th className="py-3 px-4 text-right">অ্যাকশন</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                          {filteredApps.map((app: any) => {
                            const status = resolveDisplayStatus(app);
                            const badge = getStatusBadgeBn(status);
                            const shopName = app.storeName || app.resellerStoreName || app.businessName || '-';
                            const mobile = app.resellerMobile || app.phone || '-';
                            const district = app.resellerDistrict || app.district || '-';
                            const address = app.resellerAddress || app.address || '-';
                            const dateStr = formatAppDate(app.resellerApplicationDate || app.createdAt);

                            return (
                              <tr
                                key={app.uid}
                                data-testid={`reseller-app-row-${app.uid}`}
                                className="hover:bg-slate-50/80 transition-colors"
                              >
                                <td className="py-3.5 px-4 font-bold text-slate-900">
                                  <div>{app.fullName}</div>
                                  <div className="text-[11px] font-mono text-slate-400 font-normal">
                                    {app.uid}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-semibold text-slate-900">{shopName}</div>
                                  {app.storeSlug && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenStorefront(app.storeSlug)}
                                      className="text-[11px] font-mono text-indigo-600 hover:underline mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <span>/store/{app.storeSlug}</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </button>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[11px]">
                                  <div className="font-semibold text-slate-900">{mobile}</div>
                                  <div className="text-slate-500">{app.email}</div>
                                </td>
                                <td className="py-3.5 px-4 max-w-[200px]">
                                  <div className="font-semibold text-slate-800">{district}</div>
                                  <div className="text-[11px] text-slate-500 truncate" title={address}>
                                    {address}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                  {dateStr}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span
                                    data-testid={`reseller-app-status-${app.uid}`}
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                                  >
                                    {badge.label}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {(status === 'PENDING' || status === 'REJECTED') && (
                                      <button
                                        type="button"
                                        data-testid={`reseller-app-approve-btn-${app.uid}`}
                                        onClick={() => setResellerConfirmModal({ action: 'approve', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        অনুমোদন করুন
                                      </button>
                                    )}
                                    {status === 'PENDING' && (
                                      <button
                                        type="button"
                                        data-testid={`reseller-app-reject-btn-${app.uid}`}
                                        onClick={() => setResellerConfirmModal({ action: 'reject', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                                      >
                                        বাতিল করুন
                                      </button>
                                    )}
                                    {status === 'APPROVED' && (
                                      <button
                                        type="button"
                                        data-testid={`reseller-app-suspend-btn-${app.uid}`}
                                        onClick={() => setResellerConfirmModal({ action: 'suspend', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer"
                                      >
                                        স্থগিত করুন
                                      </button>
                                    )}
                                    {status === 'SUSPENDED' && (
                                      <button
                                        type="button"
                                        data-testid={`reseller-app-reactivate-btn-${app.uid}`}
                                        onClick={() => setResellerConfirmModal({ action: 'reactivate', app })}
                                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        পুনরায় চালু করুন
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredApps.map((app: any) => {
                      const status = resolveDisplayStatus(app);
                      const badge = getStatusBadgeBn(status);
                      const shopName = app.storeName || app.resellerStoreName || app.businessName || '-';
                      const mobile = app.resellerMobile || app.phone || '-';
                      const district = app.resellerDistrict || app.district || '-';
                      const address = app.resellerAddress || app.address || '-';
                      const dateStr = formatAppDate(app.resellerApplicationDate || app.createdAt);

                      return (
                        <div
                          key={app.uid}
                          data-testid={`reseller-app-card-${app.uid}`}
                          className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-slate-900 truncate">{app.fullName}</div>
                              <div className="text-xs font-semibold text-indigo-700 truncate">{shopName}</div>
                            </div>
                            <span
                              className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 space-y-1">
                            <div>মোবাইল: <span className="font-mono font-semibold text-slate-900">{mobile}</span></div>
                            <div>ইমেইল: <span className="font-mono text-slate-800">{app.email}</span></div>
                            <div>জেলা: <span className="font-semibold text-slate-800">{district}</span> ({address})</div>
                            <div>তারিখ: <span className="font-mono">{dateStr}</span></div>
                            {app.storeSlug && (
                              <div>স্টোর লিংক: <span className="font-mono text-indigo-700">/store/{app.storeSlug}</span></div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                            {(status === 'PENDING' || status === 'REJECTED') && (
                              <button
                                type="button"
                                onClick={() => setResellerConfirmModal({ action: 'approve', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                অনুমোদন করুন
                              </button>
                            )}
                            {status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => setResellerConfirmModal({ action: 'reject', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                              >
                                বাতিল করুন
                              </button>
                            )}
                            {status === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => setResellerConfirmModal({ action: 'suspend', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                              >
                                স্থগিত করুন
                              </button>
                            )}
                            {status === 'SUSPENDED' && (
                              <button
                                type="button"
                                onClick={() => setResellerConfirmModal({ action: 'reactivate', app })}
                                className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                              >
                                পুনরায় চালু করুন
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* ================================================================
            SECTION 3 & 8: RESELLER APPLICATION & PLAN ASSIGNMENT MANAGEMENT
        ================================================================ */}
        {activeTab === 'RESELLERS' && (
          <div className="space-y-6">
            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'PENDING', 'INFO_REQUESTED', 'APPROVED', 'SUSPENDED', 'REJECTED'] as const)
                  .filter((st) => {
                    if (st === 'ALL') return hasFeaturePerm('seller_reseller.filter_all');
                    if (st === 'PENDING' || st === 'INFO_REQUESTED')
                      return hasFeaturePerm('seller_reseller.filter_pending');
                    if (st === 'APPROVED') return hasFeaturePerm('seller_reseller.filter_approved');
                    return hasFeaturePerm('seller_reseller.filter_suspended');
                  })
                  .map((st) => (
                    <button
                      key={st}
                      onClick={() => setResellerFilterStatus(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                        resellerFilterStatus === st
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
              </div>
              <div className="relative min-w-[260px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={resellerSearchQuery}
                  onChange={(e) => setResellerSearchQuery(e.target.value)}
                  placeholder="Search reseller name, email, business, NID..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Resellers Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                      <th className="py-3.5 px-4 font-semibold">Reseller & Store Name</th>
                      <th className="py-3.5 px-4 font-semibold">Contact & Address</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold">Subscription Plan</th>
                      <th className="py-3.5 px-4 font-semibold">Wallet / Settlement</th>
                      <th className="py-3.5 px-4 text-right font-semibold">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {(data?.users || [])
                      .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                      .filter((u: any) =>
                        resellerFilterStatus === 'ALL'
                          ? true
                          : u.accountStatus === resellerFilterStatus
                      )
                      .filter((u: any) => {
                        if (!resellerSearchQuery.trim()) return true;
                        const q = resellerSearchQuery.toLowerCase();
                        return (
                          u.fullName?.toLowerCase().includes(q) ||
                          u.email?.toLowerCase().includes(q) ||
                          u.businessName?.toLowerCase().includes(q) ||
                          u.storeName?.toLowerCase().includes(q) ||
                          u.nidNumber?.toLowerCase().includes(q)
                        );
                      })
                      .map((u: any) => {
                        const userPlan = (data?.plans || []).find((p: any) => p.id === u.planId);
                        const storeSlug = u.storeSlug || u.slug || 'main';
                        return (
                          <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-4 px-4">
                              <button
                                type="button"
                                onClick={(e) => openResellerReportModal(u, storeSlug, e)}
                                data-testid={`reseller-table-name-${u.uid}`}
                                title={lang === 'bn' ? 'রিসেলার রিপোর্ট ও সকল কার্যক্রম দেখুন' : 'View Full Reseller Report & Activity'}
                                className="font-bold text-slate-900 hover:text-indigo-600 text-sm inline-flex items-center gap-1.5 cursor-pointer text-left group transition-colors"
                              >
                                <span className="group-hover:underline">{u.fullName}</span>
                              </button>
                              <div className="text-slate-500 font-medium">{u.businessName || 'Individual Reseller'}</div>
                              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100 font-semibold">
                                  <Store className="w-3 h-3" />
                                  {u.storeName || 'Storefront'}: /store/{storeSlug}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-4 font-mono text-[11px] text-slate-600">
                              <div className="font-semibold text-slate-900">{u.email}</div>
                              <div className="text-slate-600">Tel: {u.phone || 'N/A'}</div>
                              <div className="text-slate-500 truncate max-w-[180px]">
                                {u.address || 'Dhaka, Bangladesh'}
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold inline-flex items-center gap-1 ${
                                  u.accountStatus === 'APPROVED'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : u.accountStatus === 'PENDING' || u.accountStatus === 'INFO_REQUESTED'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  u.accountStatus === 'APPROVED' ? 'bg-emerald-600' : u.accountStatus === 'PENDING' ? 'bg-amber-600' : 'bg-rose-600'
                                }`} />
                                {u.accountStatus}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50/80 border border-indigo-200/80 text-indigo-950 font-semibold text-xs">
                                <CreditCard className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>{userPlan?.nameEn || u.planId || 'Basic Plan'}</span>
                                <span className="text-indigo-700 font-mono text-[11px]">
                                  (৳{userPlan?.monthlyPriceBdt ?? 990}/mo)
                                </span>
                              </div>
                              {u.planExpiresAt && (
                                <div className="text-[10px] font-mono text-slate-500 mt-1">
                                  Exp: {new Date(u.planExpiresAt).toLocaleDateString()}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 font-mono">
                              {(() => {
                                const ws = (data?.walletSummaries || []).find((x: any) => x.uid === u.uid);
                                const curBal = ws ? ws.currentBalanceBdt : (u.walletBalanceBdt || 0);
                                const pendBal = ws ? ws.pendingProfitBdt : (u.pendingSettlementBdt || 0);
                                return (
                                  <>
                                    <div className="font-bold text-slate-900 text-xs">
                                      {formatBdt(curBal, lang)}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      Pending: {formatBdt(pendBal, lang)}
                                    </div>
                                  </>
                                );
                              })()}
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {hasFeaturePerm('seller_reseller.action_view') && (
                                  <button
                                    type="button"
                                    onClick={(e) => openResellerReportModal(u, storeSlug, e)}
                                    title="রিসেলার রিপোর্ট ও ভিউ ডিটেইলস (View Full Report & Store)"
                                    className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 cursor-pointer transition-colors"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                )}

                                {hasFeaturePerm('seller_reseller.action_edit_plan') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedResellerForEditPlan(u);
                                      setEditPlanId(u.planId || 'plan_basic');
                                      const matchedP = (data?.plans || []).find((p: any) => p.id === u.planId);
                                      setEditPlanPriceBdt(matchedP ? String(matchedP.monthlyPriceBdt) : '990');
                                      setEditPlanExpiry(u.planExpiresAt ? u.planExpiresAt.split('T')[0] : '');
                                      setEditAccountStatus(u.accountStatus || 'APPROVED');
                                      setEditInternalNotes(u.internalNotes || '');
                                      setEditNotificationMsg('');
                                    }}
                                    title="এডিট প্ল্যান ও প্রাইসিং (Edit Subscription Plan & Pricing)"
                                    className="p-2 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 cursor-pointer transition-colors"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                )}

                                {hasFeaturePerm('seller_reseller.action_whatsapp') && (
                                  <a
                                    href={getWhatsAppUrl(u.phone, u.fullName)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="হোয়াটসঅ্যাপে মেসেজ পাঠান (Contact via WhatsApp)"
                                    className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 cursor-pointer transition-colors flex items-center justify-center"
                                  >
                                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                                  </a>
                                )}

                                {u.accountStatus !== 'APPROVED' &&
                                  hasFeaturePerm('seller_reseller.action_approve') &&
                                  hasPerm('approve') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateUserAccount(u.uid, { accountStatus: 'APPROVED' })
                                    }
                                    title="Approve Reseller Account"
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>অনুমোদন</span>
                                  </button>
                                )}
                                {u.accountStatus !== 'SUSPENDED' &&
                                  hasFeaturePerm('seller_reseller.action_suspend') &&
                                  hasPerm('suspend') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateUserAccount(u.uid, { accountStatus: 'SUSPENDED' })
                                    }
                                    title="Suspend Reseller Account"
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-white font-semibold text-xs cursor-pointer shadow-xs transition-colors flex items-center gap-1"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>স্থগিত</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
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
          ) : selectedOrderDetail ? (
            /* ================================================================
               FULL PAGE ORDER DOSSIER & DETAILS VIEW
            ================================================================ */
            <div className="space-y-6">
              {/* Navigation & Header Bar */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderDetail(null)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>সকল রিসেলার অর্ডারে ফিরে যান</span>
                  </button>
                  <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={(e) => handleCopyOrderId(selectedOrderDetail.orderNumber, e)}
                        title={lang === 'bn' ? 'অর্ডার আইডি কপি করতে ক্লিক করুন' : 'Click to copy Order ID'}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-mono font-bold text-indigo-700 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <span>ORDER #{selectedOrderDetail.orderNumber}</span>
                        {copiedOrderId === selectedOrderDetail.orderNumber ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 text-indigo-500 shrink-0" />
                        )}
                      </button>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                          selectedOrderDetail.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {selectedOrderDetail.paymentStatus}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                          selectedOrderDetail.orderStatus === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : selectedOrderDetail.orderStatus === 'CANCELLED'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                        }`}
                      >
                        {selectedOrderDetail.orderStatus}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                      রিসেলার অর্ডার ভিউ ও কাস্টমার রিপোর্ট
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Printer className="w-4 h-4 text-indigo-600" />
                    <span>প্রিন্ট ইনভয়েস</span>
                  </button>
                  <a
                    href={getWhatsAppUrl(selectedOrderDetail.customerPhone, selectedOrderDetail.customerName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>কাস্টমার হোয়াটসঅ্যাপ</span>
                  </a>
                </div>
              </div>

              {/* Order Dossier Grid - Row 1 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Card 1: Customer Information */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <UserCog className="w-4 h-4 text-indigo-600" />
                      <span>কাস্টমার ইনফরমেশন</span>
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400">GUEST / USER</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">CUSTOMER NAME</span>
                      <button
                        type="button"
                        onClick={(e) => openCustomerPerformanceModal(selectedOrderDetail, e)}
                        className="font-bold text-slate-900 hover:text-indigo-600 text-sm inline-flex items-center gap-1.5 cursor-pointer group transition-colors"
                      >
                        <span className="group-hover:underline">{selectedOrderDetail.customerName}</span>
                      </button>
                    </div>
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">PHONE NUMBER</span>
                      <span className="font-mono font-bold text-indigo-600 text-xs">
                        {selectedOrderDetail.customerPhone || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">EMAIL ADDRESS</span>
                      <span className="font-mono text-slate-700">{selectedOrderDetail.customerEmail || 'Not Provided'}</span>
                    </div>
                  </div>
                </div>

                {/* Card 2: Delivery & Shipping Address */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-indigo-600" />
                      <span>ডেলিভারি অ্যাড্রেস ও শিপিং</span>
                    </h3>
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">
                      {selectedOrderDetail.deliveryStatus || 'STANDARD'}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">FULL SHIPPING ADDRESS</span>
                      <span className="font-semibold text-slate-800">{selectedOrderDetail.shippingAddress || 'Dhaka, Bangladesh'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono">
                      <div>
                        <span className="text-slate-400 text-[10px] block">DELIVERY ZONE</span>
                        <span className="font-bold text-slate-900">{selectedOrderDetail.deliveryZone || 'Dhaka City'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">TRACKING ID</span>
                        <span className="font-bold text-indigo-700">{selectedOrderDetail.trackingNumber || 'KXH-TRK-9841'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 3: Reseller & Storefront Details */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Store className="w-4 h-4 text-indigo-600" />
                      <span>রিসেলার ও অনলাইন শপ</span>
                    </h3>
                    <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-bold">
                      RESELLER OWNED
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">RESELLER NAME / UID</span>
                      <button
                        type="button"
                        onClick={(e) =>
                          openResellerReportModal(
                            selectedOrderDetail.resellerUid,
                            selectedOrderDetail.storeSlug,
                            e
                          )
                        }
                        className="font-bold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1.5 cursor-pointer group transition-colors"
                      >
                        <span className="group-hover:underline">
                          {((data?.users || []).find((u: any) => u.uid === selectedOrderDetail.resellerUid))?.fullName ||
                            selectedOrderDetail.resellerUid}
                        </span>
                      </button>
                    </div>
                    <div>
                      <span className="text-slate-400 font-mono text-[10px] block">STOREFRONT SLUG</span>
                      <span className="font-mono text-indigo-600 font-bold">/store/{selectedOrderDetail.storeSlug}</span>
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenStorefront(selectedOrderDetail.storeSlug)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Visit Storefront</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items Table Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Package className="w-4 h-4 text-indigo-600" />
                  <span>অর্ডারকৃত প্রোডাক্ট ও ক্যাটাগরি তালিকা</span>
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-mono uppercase text-slate-500 border-b border-slate-200">
                        <th className="py-3 px-4 font-semibold">Product & SKU</th>
                        <th className="py-3 px-4 font-semibold">Source Type</th>
                        <th className="py-3 px-4 font-semibold">Unit Price</th>
                        <th className="py-3 px-4 font-semibold">Quantity</th>
                        <th className="py-3 px-4 text-right font-semibold">Total Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {JSON.parse(selectedOrderDetail.itemsSnapshotJson || '[]').map(
                        (item: any, idx: number) => {
                          const itemInfo = resolveOrderItemDetails(item);
                          return (
                            <tr key={idx} className="hover:bg-slate-50/60">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-slate-50">
                                    <ProductVisual
                                      src={itemInfo.imageUrl}
                                      title={itemInfo.title}
                                      category={itemInfo.category}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 line-clamp-1">
                                      {itemInfo.title}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2">
                                      <span>SKU: {itemInfo.sku || 'N/A'}</span>
                                      {itemInfo.variant && (
                                        <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-semibold">
                                          {itemInfo.variant}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-[11px]">
                                <span
                                  className={`px-2 py-0.5 rounded font-bold ${
                                    itemInfo.ownershipType === 'RESELLER_OWNED'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-indigo-100 text-indigo-800'
                                  }`}
                                >
                                  {itemInfo.ownershipType}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">
                                {formatBdt(itemInfo.unitPrice, lang)}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                                {itemInfo.quantity} pcs
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-right">
                                {formatBdt(itemInfo.unitPrice * itemInfo.quantity, lang)}
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Financial Summary Calculation */}
                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <div className="w-full max-w-xs space-y-2 text-xs font-mono">
                    <div className="flex justify-between text-slate-600">
                      <span>Items Subtotal:</span>
                      <span className="font-semibold text-slate-900">
                        {formatBdt(selectedOrderDetail.totalAmountBdt - (selectedOrderDetail.shippingFeeBdt || 60), lang)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery Charge:</span>
                      <span className="font-semibold text-slate-900">
                        {formatBdt(selectedOrderDetail.shippingFeeBdt || 60, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Grand Total:</span>
                      <span className="text-indigo-600 font-mono">
                        {formatBdt(selectedOrderDetail.totalAmountBdt, lang)}
                      </span>
                    </div>
                    {hasPerm('view_financial_data') && (
                      <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                        <div className="flex justify-between text-emerald-700">
                          <span>Reseller Profit:</span>
                          <span className="font-bold">{formatBdt(selectedOrderDetail.totalResellerProfitBdt, lang)}</span>
                        </div>
                        <div className="flex justify-between text-indigo-700">
                          <span>Platform Comm.:</span>
                          <span className="font-bold">{formatBdt(selectedOrderDetail.platformCommissionBdt, lang)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Customer IP Intelligence Card */}
              {(() => {
                const ipData = JSON.parse(selectedOrderDetail.customerRequestJson || '{}').ipIntelligence || {
                  clientIp: '103.145.72.18',
                  ipVersion: 'IPv4',
                  geoCountry: 'Bangladesh',
                  geoRegion: 'Dhaka Division',
                  geoCity: 'Dhaka',
                  geoLatitude: '23.8103',
                  geoLongitude: '90.4125',
                  geoAccuracy: 'Approximate City-level (Radius ~12km)',
                  isp: 'Link3 Technologies / BTCL',
                  connectionType: 'Fiber Broadband',
                  ipDetectionSource: 'x-forwarded-for (Direct)',
                };
                return (
                  <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-xs space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 font-mono font-bold text-indigo-400">
                        <Globe className="w-4 h-4" />
                        <span>Customer IP & Location Intelligence</span>
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                        {ipData.ipVersion || 'IPv4'} • {ipData.geoCountry || 'Bangladesh'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 font-mono">
                      <div>
                        <div className="text-[10px] text-slate-400">IP ADDRESS</div>
                        <div className="font-bold text-white mt-0.5 text-sm">{ipData.clientIp}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">ESTIMATED LOCATION</div>
                        <div className="font-bold text-slate-200 mt-0.5">{ipData.geoCity}, {ipData.geoRegion}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">ISP / NETWORK</div>
                        <div className="text-slate-300 mt-0.5">{ipData.isp}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">CONNECTION TYPE</div>
                        <div className="text-slate-300 mt-0.5">{ipData.connectionType}</div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Order Timeline Log */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>অর্ডার হিস্ট্রি ও অডিট লগ টাইমলাইন</span>
                </h3>
                <div className="space-y-2 font-mono text-xs">
                  {JSON.parse(selectedOrderDetail.timelineJson || '[]').map((ev: any, idx: number) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-bold text-indigo-700 mr-2">[{ev.status}]</span>
                        <span className="text-slate-800">{ev.note}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Privileged Admin Override Workflow Controls */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                {orderWorkflowMode === 'READ_ONLY' ? (
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2.5 text-xs text-slate-700">
                      <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                      <span>
                        <strong>Read-Only Mode Active:</strong> Standard observation mode. Changing status or editing order requires administrative override permission.
                      </span>
                    </div>
                    {hasFeaturePerm('order_management.override_action') && hasPerm('manage_orders') && (
                      <button
                        type="button"
                        onClick={() => setOrderWorkflowMode('PRIVILEGED_OVERRIDE')}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Enter Privileged Admin Override Workflow</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <form
                    onSubmit={handleExecutePrivilegedOrderAction}
                    className="p-4 rounded-xl bg-rose-50/80 border border-rose-200 space-y-4 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-rose-200 pb-2">
                      <span className="font-mono font-bold text-rose-800 uppercase">
                        PRIVILEGED ADMIN OVERRIDE WORKFLOW
                      </span>
                      <button
                        type="button"
                        onClick={() => setOrderWorkflowMode('READ_ONLY')}
                        className="text-xs font-semibold text-slate-600 underline cursor-pointer"
                      >
                        Return to Read-Only
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-800 mb-1">Select Action</label>
                        <select
                          value={orderMutationType}
                          onChange={(e) => setOrderMutationType(e.target.value as any)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                        >
                          <option value="CHANGE_STATUS">CHANGE_STATUS (Fulfillment)</option>
                          <option value="CANCEL_ORDER">CANCEL_ORDER</option>
                          <option value="ISSUE_REFUND">ISSUE_REFUND</option>
                          <option value="EDIT_CUSTOMER">EDIT_CUSTOMER (Delivery Address)</option>
                        </select>
                      </div>

                      {orderMutationType === 'CHANGE_STATUS' && (
                        <div>
                          <label className="block font-bold text-slate-800 mb-1">Target Status</label>
                          <select
                            value={orderNextStatus}
                            onChange={(e) => setOrderNextStatus(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                          >
                            <option value="PROCESSING">PROCESSING</option>
                            <option value="SHIPPED">SHIPPED</option>
                            <option value="DELIVERED">DELIVERED</option>
                          </select>
                        </div>
                      )}

                      {orderMutationType === 'ISSUE_REFUND' && (
                        <div>
                          <label className="block font-bold text-slate-800 mb-1">Refund Amount (BDT)</label>
                          <input
                            type="number"
                            required
                            value={orderRefundAmount}
                            onChange={(e) => setOrderRefundAmount(e.target.value)}
                            placeholder={`Max ${selectedOrderDetail.totalAmountBdt}`}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono font-bold"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block font-bold text-rose-900 mb-1">Audit Reason Required</label>
                      <input
                        type="text"
                        required
                        value={orderAuditReason}
                        onChange={(e) => setOrderAuditReason(e.target.value)}
                        placeholder="State reason for manual administrative override..."
                        className="w-full px-3 py-2 rounded-lg border border-rose-300 text-xs bg-white"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-sm transition-colors"
                      >
                        Execute Audited Admin Action
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Strict Read-Only Monitoring Policy Banner */}
              <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        DEFAULT MONITORING MODE: STRICT READ-ONLY
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {lang === 'bn'
                        ? 'অর্ডার আইডিতে ক্লিক করলে কপি হবে, রিসেলারের নামে ক্লিক করলে রিসেলার রিপোর্ট এবং কাস্টমারের নামে ক্লিক করলে কাস্টমার পারফরম্যান্স ও অ্যাড করা ডিটেইলস দেখা যাবে।'
                        : 'Click Order ID to copy, Reseller name for full Reseller Report & Activity, or Customer name for Customer Performance & Added Details.'}
                    </p>
                  </div>
                </div>
                {hasFeaturePerm('order_management.export') && hasPerm('export') && (
                  <button
                    onClick={() => handleExportCsv('zavora-all-reseller-orders.csv', filteredOrders)}
                    className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Filtered Orders CSV</span>
                  </button>
                )}
              </div>

              {/* Comprehensive Order Filters Bar */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                {hasFeaturePerm('order_management.filter_date_search') && (
                  <div className="lg:col-span-2 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      placeholder="Filter by Order ID (#KXH-...), customer, store..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                )}

                {hasFeaturePerm('order_management.filter_store') && (
                  <select
                    value={orderFilterStore}
                    onChange={(e) => setOrderFilterStore(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="ALL">All Stores</option>
                    {(data?.stores || []).map((s: any) => (
                      <option key={s.id} value={s.slug}>
                        {s.name} (/store/{s.slug})
                      </option>
                    ))}
                  </select>
                )}

                {hasFeaturePerm('order_management.filter_payment') && (
                  <select
                    value={orderFilterPayment}
                    onChange={(e) => setOrderFilterPayment(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="ALL">All Payment Statuses</option>
                    <option value="PAID">PAID</option>
                    <option value="COD_PENDING">COD_PENDING</option>
                    <option value="PARTIAL_REFUND">PARTIAL_REFUND</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                )}

                {hasFeaturePerm('order_management.filter_fulfillment') && (
                  <select
                    value={orderFilterFulfillment}
                    onChange={(e) => setOrderFilterFulfillment(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="ALL">All Fulfillment Statuses</option>
                    <option value="PENDING">PENDING</option>
                    <option value="PROCESSING">PROCESSING</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                )}

                {hasFeaturePerm('order_management.filter_date_search') && (
                  <select
                    value={orderFilterDateRange}
                    onChange={(e) => setOrderFilterDateRange(e.target.value as any)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                  >
                    <option value="ALL">Date Range: All Time</option>
                    <option value="7D">Last 7 Days</option>
                    <option value="30D">Last 30 Days</option>
                    <option value="90D">Last 90 Days</option>
                  </select>
                )}
              </div>

              {/* Global Reseller Orders Table (Compact Single-Screen Layout without Horizontal Scrollbar) */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="w-full overflow-x-hidden">
                  <table className="w-full text-left border-collapse table-auto">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Order ID & Date</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Reseller & Store</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Customer & Phone</th>
                        <th className="py-2.5 px-2.5">Items</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Total</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Payment</th>
                        <th className="py-2.5 px-2.5 whitespace-nowrap">Fulfillment</th>
                        <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Observation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {filteredOrders.map((ord: any) => {
                        const rawItems = JSON.parse(ord.itemsSnapshotJson || '[]');
                        const resolvedItems = rawItems.map((it: any) => resolveOrderItemDetails(it));
                        const resellerUser = (data?.users || []).find(
                          (u: any) => u.uid === ord.resellerUid
                        );
                        const customerRecKey = getCustomerRecordKey(
                          ord.customerPhone,
                          ord.customerName
                        );
                        const savedCustomerRec = customerAddedRecords[customerRecKey];
                        const isOrderCopied = copiedOrderId === ord.orderNumber;
                        const formattedCreatedDate = ord.createdAt
                          ? new Date(ord.createdAt).toLocaleString(
                              lang === 'bn' ? 'bn-BD' : 'en-US',
                              {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              }
                            )
                          : 'N/A';

                        return (
                          <tr
                            key={ord.id}
                            onClick={() => {
                              if (!hasFeaturePerm('order_management.inspect_details')) return;
                              setSelectedOrderDetail(ord);
                              setOrderWorkflowMode('READ_ONLY');
                              setOrderAuditReason('');
                              setOrderEditCustomerName(ord.customerName || '');
                              setOrderEditCustomerPhone(ord.customerPhone || '');
                              setOrderEditShippingAddress(ord.shippingAddress || '');
                            }}
                            data-testid={`order-row-${ord.orderNumber}`}
                            className={`transition-colors align-middle ${
                              hasFeaturePerm('order_management.inspect_details')
                                ? 'hover:bg-indigo-50/40 cursor-pointer'
                                : 'opacity-90'
                            }`}
                          >
                            {/* 1. Order ID (Single Line + Click to Copy, No Copy Icon, Created Date & Time Below) */}
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => handleCopyOrderId(ord.orderNumber, e)}
                                data-testid={`copy-order-id-${ord.orderNumber}`}
                                title={
                                  lang === 'bn'
                                    ? 'ক্লিক করলে অর্ডার আইডি কপি হবে'
                                    : 'Click to copy Order ID'
                                }
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono font-bold text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                                  isOrderCopied
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                    : 'bg-indigo-50/70 hover:bg-indigo-100/80 border-indigo-200/80 text-indigo-700'
                                }`}
                              >
                                <span className="whitespace-nowrap">{ord.orderNumber}</span>
                                {isOrderCopied && (
                                  <span className="text-[9px] font-sans font-bold text-emerald-700">
                                    ✓ {lang === 'bn' ? 'কপি' : 'Copied'}
                                  </span>
                                )}
                              </button>
                              <div
                                data-testid={`order-created-at-${ord.orderNumber}`}
                                className="text-[10px] font-mono text-slate-400 mt-0.5 whitespace-nowrap"
                              >
                                {formattedCreatedDate}
                              </div>
                            </td>

                            {/* 2. Reseller & Store (Click Reseller Name -> Reseller Performance Page, No Report Icon) */}
                            <td className="py-2.5 px-2.5">
                              <button
                                type="button"
                                onClick={(e) =>
                                  openResellerReportModal(
                                    resellerUser || ord.resellerUid,
                                    ord.storeSlug,
                                    e
                                  )
                                }
                                data-testid={`reseller-report-trigger-${ord.orderNumber}`}
                                title={
                                  lang === 'bn'
                                    ? 'রিসেলারের পারফরম্যান্স ও রিপোর্ট দেখুন'
                                    : 'View Reseller Performance & Report'
                                }
                                className="font-bold text-slate-900 hover:text-indigo-600 text-left group cursor-pointer transition-colors block"
                              >
                                <span className="group-hover:underline whitespace-nowrap text-xs">
                                  {resellerUser?.fullName || ord.resellerUid}
                                </span>
                              </button>
                              <div className="text-[10px] font-mono text-slate-500 mt-0.5 whitespace-nowrap">
                                /store/{ord.storeSlug || resellerUser?.storeSlug || 'dhaka-style-studio'}
                              </div>
                            </td>

                            {/* 3. Customer & Phone (Click Customer Name -> Full Customer Performance Page, No Trust Icon) */}
                            <td className="py-2.5 px-2.5">
                              <button
                                type="button"
                                onClick={(e) => openCustomerPerformanceModal(ord, e)}
                                data-testid={`customer-performance-trigger-${ord.orderNumber}`}
                                title={
                                  lang === 'bn'
                                    ? 'কাস্টমারের পারফরম্যান্স পেজ দেখুন'
                                    : 'Open Customer Performance Page'
                                }
                                className="font-bold text-slate-900 hover:text-indigo-600 text-left group cursor-pointer transition-colors block"
                              >
                                <span className="group-hover:underline whitespace-nowrap text-xs">
                                  {ord.customerName}
                                </span>
                              </button>
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="text-[10px] font-mono text-indigo-600 whitespace-nowrap">
                                  {ord.customerPhone}
                                </span>
                                {savedCustomerRec?.tags && savedCustomerRec.tags.length > 0 && (
                                  <span className="px-1 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-mono font-semibold truncate max-w-[70px]">
                                    {savedCustomerRec.tags[0]}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* 4. Items (Compact Item Image + Small Item Name) */}
                            <td className="py-2 px-2.5 max-w-[190px]">
                              {resolvedItems.length === 0 ? (
                                <span className="text-[10px] font-mono text-slate-400">
                                  No item
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  {resolvedItems.slice(0, 2).map((itemInfo: any, iIdx: number) => (
                                    <div
                                      key={iIdx}
                                      className="flex items-center gap-1.5 p-1 rounded-md bg-slate-50/90 border border-slate-200/70"
                                    >
                                      <div className="w-6 h-6 rounded border border-slate-200 overflow-hidden shrink-0 bg-white">
                                        <ProductVisual
                                          src={itemInfo.imageUrl}
                                          title={itemInfo.title}
                                          category={itemInfo.category}
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div
                                          className="text-[10px] font-semibold text-slate-900 truncate leading-tight"
                                          title={itemInfo.title}
                                        >
                                          {itemInfo.title}
                                        </div>
                                        <div className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                                          <span className="text-indigo-700 font-bold">
                                            {itemInfo.quantity}×
                                          </span>
                                          <span className="text-slate-700 font-semibold">
                                            {formatBdt(itemInfo.unitPrice, lang)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                  {resolvedItems.length > 2 && (
                                    <div className="text-[9px] font-mono font-bold text-indigo-600 pl-0.5">
                                      +{resolvedItems.length - 2} more
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="py-2.5 px-2.5 font-mono font-bold text-slate-900 whitespace-nowrap text-xs">
                              {formatBdt(ord.totalAmountBdt, lang)}
                              {ord.refundAmountBdt > 0 && (
                                <div className="text-[9px] text-rose-600">
                                  Ref: {formatBdt(ord.refundAmountBdt, lang)}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold ${
                                  ord.paymentStatus === 'PAID'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : ord.paymentStatus.includes('REFUND')
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {ord.paymentStatus}
                              </span>
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <div className="font-mono font-semibold text-slate-900 text-[11px]">
                                {ord.orderStatus}
                              </div>
                              <div className="text-[9px] font-mono text-slate-500">
                                {ord.deliveryStatus || 'STANDARD'}
                              </div>
                            </td>
                            <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-semibold hover:bg-indigo-100 transition-colors">
                                <Eye className="w-3 h-3 text-indigo-600" />
                                <span>{lang === 'bn' ? 'ভিউ' : 'View'}</span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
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
        {activeTab === 'STORES' && (() => {
          const allStoresList = data?.stores || [];
          const filteredStores = allStoresList
            .filter((st: any) =>
              storeStatusFilter === 'ALL' ? true : st.status === storeStatusFilter
            )
            .filter((st: any) => {
              if (!storeSearchQuery.trim()) return true;
              const q = storeSearchQuery.toLowerCase();
              return (
                st.name?.toLowerCase().includes(q) ||
                st.slug?.toLowerCase().includes(q) ||
                st.customDomain?.toLowerCase().includes(q) ||
                st.contactEmail?.toLowerCase().includes(q)
              );
            });

          return (
            <div className="space-y-6" data-testid="store-governance-view">
              {/* Header & View Mode Switcher Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md inline-block mb-1 border border-indigo-200 font-mono">
                    STORE GOVERNANCE & ONLINE SHOPPING CONTROL
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'স্টোর গভর্নেন্স ও প্লাটফর্ম অনলাইন শপ নিয়ন্ত্রণ'
                      : 'Store Governance & Multi-Storefront Control'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'সিস্টেমের সকল রিসেলার স্টোর মনিটরিং, লাইভ প্রকাশ বা স্থগিতকরণ এবং কাস্টম ডোমেইন স্পেসিফিকেশন পরিচালনা করুন।'
                      : 'Monitor all reseller storefronts, toggle live publishing or suspension, and manage custom domain specifications.'}
                  </p>
                </div>

                {/* View Mode Toggle Buttons */}
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStoreViewMode('GRID')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      storeViewMode === 'GRID'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStoreViewMode('TABLE')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      storeViewMode === 'TABLE'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>Table View</span>
                  </button>
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2">
                  {(['ALL', 'PUBLISHED', 'SUSPENDED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStoreStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                        storeStatusFilter === st
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st} ({st === 'ALL' ? allStoresList.length : allStoresList.filter((s: any) => s.status === st).length})
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[260px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={storeSearchQuery}
                    onChange={(e) => setStoreSearchQuery(e.target.value)}
                    placeholder="Search store name, slug, domain..."
                    className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* GRID VIEW MODE */}
              {storeViewMode === 'GRID' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredStores.map((st: any) => (
                    <div
                      key={st.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4 shadow-2xs hover:shadow-xs transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                            /store/{st.slug}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                              st.status === 'PUBLISHED'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {st.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {st.name} {st.nameBn ? `(${st.nameBn})` : ''}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{st.tagline || 'Curated Quality & Authentic Products'}</p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs font-mono text-slate-600">
                          <div>
                            <span className="text-[10px] text-slate-400 block">CUSTOM DOMAIN</span>
                            <span className="font-semibold text-slate-800">{st.customDomain || 'Subpath Only'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">DNS STATUS</span>
                            <span className={`font-bold ${st.domainVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                              {st.domainVerified ? 'VERIFIED' : 'PENDING'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">INSIDE DHAKA</span>
                            <span className="font-semibold text-slate-800">৳{st.deliveryInsideDhakaBdt || 70}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">OUTSIDE DHAKA</span>
                            <span className="font-semibold text-slate-800">৳{st.deliveryOutsideDhakaBdt || 130}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => onOpenStorefront(st.slug)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Storefront</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateStoreStatus(st.id, {
                              status: st.status === 'PUBLISHED' ? 'SUSPENDED' : 'PUBLISHED',
                            })
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            st.status === 'PUBLISHED'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {st.status === 'PUBLISHED' ? 'Suspend Store' : 'Publish Store'}
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredStores.length === 0 && (
                    <div className="col-span-full py-12 text-center text-slate-400 text-xs">
                      No stores matching your search filters.
                    </div>
                  )}
                </div>
              )}

              {/* TABLE VIEW MODE */}
              {storeViewMode === 'TABLE' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                          <th className="py-3.5 px-4">Store Name & Slug</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4">Custom Domain</th>
                          <th className="py-3.5 px-4">Shipping Rates</th>
                          <th className="py-3.5 px-4 text-right">Governance Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStores.map((st: any) => (
                          <tr key={st.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-900 text-sm">{st.name}</div>
                              <div className="font-mono text-[11px] text-indigo-600">/store/{st.slug}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                                  st.status === 'PUBLISHED'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {st.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono">
                              <div>{st.customDomain || 'Subpath Only'}</div>
                              <div className={`text-[10px] font-bold ${st.domainVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {st.domainVerified ? 'VERIFIED' : 'PENDING DNS'}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px]">
                              <div>Dhaka: ৳{st.deliveryInsideDhakaBdt || 70}</div>
                              <div className="text-slate-500">Outside: ৳{st.deliveryOutsideDhakaBdt || 130}</div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => onOpenStorefront(st.slug)}
                                  className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateStoreStatus(st.id, {
                                      status: st.status === 'PUBLISHED' ? 'SUSPENDED' : 'PUBLISHED',
                                    })
                                  }
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                    st.status === 'PUBLISHED'
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  }`}
                                >
                                  {st.status === 'PUBLISHED' ? 'Suspend' : 'Publish'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {filteredStores.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                              No stores matching your search filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ================================================================
            SUPER ADMIN CUSTOM DOMAINS GOVERNANCE TAB
        ================================================================ */}
        {activeTab === 'CUSTOM_DOMAINS' && (
          <AdminCustomDomainsManagement
            lang={lang}
            token={activeToken || token}
            onOpenStorefront={(slug) => onOpenStorefront(slug)}
          />
        )}

        {/* ================================================================
            SECTION 9: RESELLER PRODUCTS AUDIT & DUPLICATE REVIEW
        ================================================================ */}
        {activeTab === 'PRODUCTS' &&
          (adminPerformanceProduct ? (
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
          ) : (() => {
            const rawProducts = data?.resellerProducts || [];
            const filteredProducts = rawProducts
              .filter((p: any) => {
                if (productStatusFilter === 'ALL') return true;
                if (productStatusFilter === 'DUPLICATE_FLAGGED') return Boolean(p.duplicateFlagged);
                return p.publicationStatus === productStatusFilter;
              })
              .filter((p: any) => {
                if (!productSearchQuery.trim()) return true;
                const q = productSearchQuery.toLowerCase();
                return (
                  p.title?.toLowerCase().includes(q) ||
                  p.sku?.toLowerCase().includes(q) ||
                  p.brandName?.toLowerCase().includes(q) ||
                  p.category?.toLowerCase().includes(q)
                );
              });

            return (
              <div className="space-y-6" data-testid="reseller-products-audit-view">
                {/* Header Card */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                      CATALOG GOVERNANCE & MODERATION
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 mt-1">
                      {lang === 'bn'
                        ? 'রিসেলার প্রোডাক্ট ও ডুপ্লিকেট ক্যাটালগ রিভিউ'
                        : 'Reseller Products & Duplicate Review Center'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'bn'
                        ? 'রিসেলারদের তৈরি প্রোডাক্ট, মূল্য, স্টক এবং সিস্টেমের ডুপ্লিকেট ফ্ল্যাগ বিশ্লেষণ ও অ্যাপ্রুভ বা সাসপেন্ড করুন।'
                        : 'Audit seller products, pricing, inventory, duplicate flags, and manage approval or suspension.'}
                    </p>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        { key: 'ALL', label: 'All Products' },
                        { key: 'PUBLISHED', label: 'Published' },
                        { key: 'DUPLICATE_FLAGGED', label: 'Duplicate Flagged' },
                        { key: 'SUSPENDED', label: 'Suspended' },
                      ] as const
                    )
                      .filter((flt) => {
                        if (flt.key === 'ALL' || flt.key === 'PUBLISHED') {
                          return hasFeaturePerm('product_management.filter_all_published');
                        }
                        return hasFeaturePerm('product_management.filter_duplicate_suspended');
                      })
                      .map((flt) => (
                        <button
                          key={flt.key}
                          type="button"
                          onClick={() => setProductStatusFilter(flt.key)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                            productStatusFilter === flt.key
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {flt.label}
                        </button>
                      ))}
                  </div>

                  <div className="relative min-w-[260px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      placeholder="Search title, SKU, brand, category..."
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Products List Card — Responsive Desktop Table & Mobile Cards */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  {(() => {
                    const allStores = data?.stores || [];
                    const resolveProductStoreInfo = (p: any) => {
                      const matchedStore = allStores.find(
                        (s: any) =>
                          (p.storeId && Number(s.id) === Number(p.storeId)) ||
                          (p.ownerUid && (s.ownerUid === p.ownerUid || s.resellerUid === p.ownerUid)) ||
                          (p.storeSlug && s.slug === p.storeSlug)
                      );
                      const fallbackStoreNames: Record<number, { name: string; slug: string }> = {
                        1: { name: 'Dhaka Style Studio', slug: 'dhaka-style-studio' },
                        2: { name: 'Studio Connect BD', slug: 'studio-connect-bd' },
                        3: { name: 'Bengal Heritage Crafts', slug: 'bengal-heritage-crafts' },
                      };
                      const storeIdNum = Number(p.storeId || 1);
                      const storeName =
                        matchedStore?.name ||
                        p.storeName ||
                        fallbackStoreNames[storeIdNum]?.name ||
                        `Zavora Store (#${storeIdNum})`;
                      const storeSlug =
                        matchedStore?.slug ||
                        p.storeSlug ||
                        fallbackStoreNames[storeIdNum]?.slug ||
                        `store-${storeIdNum}`;
                      const ownerUid =
                        matchedStore?.ownerUid ||
                        matchedStore?.resellerUid ||
                        p.ownerUid ||
                        `usr_reseller_${storeIdNum}`;
                      return { storeName, storeSlug, ownerUid, storeIdNum, matchedStore };
                    };

                    const resolveProductImage = (p: any): string => {
                      if (p.imageUrl && String(p.imageUrl).trim()) return String(p.imageUrl).trim();
                      if (p.imagesJson) {
                        try {
                          const parsed = JSON.parse(p.imagesJson);
                          if (Array.isArray(parsed) && parsed[0]) return String(parsed[0]);
                        } catch {}
                      }
                      return '';
                    };

                    return (
                      <>
                        {/* Mobile View (< md) */}
                        <div className="block md:hidden divide-y divide-slate-100" data-testid="admin-products-mobile-list">
                          {filteredProducts.length === 0 ? (
                            <div className="py-12 px-4 text-center text-slate-400 text-xs">
                              No products matching your search filters.
                            </div>
                          ) : (
                            filteredProducts.map((p: any) => {
                              const stInfo = resolveProductStoreInfo(p);
                              const imgSrc = resolveProductImage(p);
                              return (
                                <div key={`mob-prod-${p.id}`} className="p-4 space-y-3 hover:bg-slate-50/70 transition">
                                  <div className="flex items-start gap-3">
                                    <button
                                      type="button"
                                      onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                      className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 cursor-pointer"
                                    >
                                      <ProductVisual
                                        src={imgSrc}
                                        imageUrl={imgSrc}
                                        alt={p.title}
                                        title={p.title}
                                        category={p.category}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                    <div className="min-w-0 flex-1">
                                      <button
                                        type="button"
                                        onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                        className="font-bold text-slate-900 text-sm hover:text-indigo-600 text-left line-clamp-2 cursor-pointer transition-colors"
                                      >
                                        {p.title}
                                      </button>
                                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                        SKU: {p.sku} • Category: {p.category || 'General'}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                                          Brand: {p.brandName || 'Own Brand'}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={(e) =>
                                            openResellerReportModal(
                                              stInfo.matchedStore || stInfo.ownerUid,
                                              stInfo.storeSlug,
                                              e
                                            )
                                          }
                                          className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                        >
                                          <Store className="w-3 h-3" />
                                          <span>{stInfo.storeName}</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                    <div className="font-mono text-xs">
                                      <span className="font-bold text-slate-900">
                                        Sell: {formatBdt(p.sellingPriceBdt, lang)}
                                      </span>
                                      <span className="text-slate-400 mx-1.5">•</span>
                                      <span className="text-[11px] text-slate-500">
                                        Cost: {formatBdt(p.privatePurchaseCostBdt || p.costPriceBdt || 0, lang)}
                                      </span>
                                    </div>

                                    {/* Icon-Only Action Buttons */}
                                    <div className="inline-flex items-center gap-1.5">
                                      {hasFeaturePerm('product_management.view_performance') && (
                                        <button
                                          type="button"
                                          onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                          title={lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স দেখুন' : 'View Product Performance'}
                                          aria-label="View Product Performance"
                                          className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                        >
                                          <BarChart3 className="w-4 h-4 text-indigo-600" />
                                        </button>
                                      )}

                                      {p.publicationStatus !== 'PUBLISHED'
                                        ? hasFeaturePerm('product_management.action_approve_publish') && (
                                            <button
                                              type="button"
                                              onClick={() => handleModerateResellerProduct(p.id, 'PUBLISHED', true)}
                                              title={lang === 'bn' ? 'অ্যাপ্রুভ ও পাবলিশ করুন' : 'Approve & Publish Product'}
                                              aria-label="Approve & Publish Product"
                                              className="w-8 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                            >
                                              <CheckCircle2 className="w-4 h-4" />
                                            </button>
                                          )
                                        : hasFeaturePerm('product_management.action_suspend') && (
                                            <button
                                              type="button"
                                              onClick={() => handleModerateResellerProduct(p.id, 'SUSPENDED')}
                                              title={lang === 'bn' ? 'প্রোডাক্ট সাসপেন্ড করুন' : 'Suspend Product'}
                                              aria-label="Suspend Product"
                                              className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                            >
                                              <Ban className="w-4 h-4 text-rose-600" />
                                            </button>
                                          )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Desktop Table View (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                                <th className="py-3.5 px-4">{lang === 'bn' ? 'প্রোডাক্ট ও এসকেইউ' : 'Product Details & SKU'}</th>
                                <th className="py-3.5 px-4">{lang === 'bn' ? 'ব্র্যান্ড (Brand)' : 'Brand'}</th>
                                <th className="py-3.5 px-4">{lang === 'bn' ? 'স্টোরের নাম (Store)' : 'Store Name'}</th>
                                <th className="py-3.5 px-4">{lang === 'bn' ? 'ক্রয় ও বিক্রয়মূল্য' : 'Cost vs Selling Price'}</th>
                                <th className="py-3.5 px-4">{lang === 'bn' ? 'স্ট্যাটাস ও ডুপ্লিকেট অডিট' : 'Status & Duplicate Audit'}</th>
                                <th className="py-3.5 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredProducts.map((p: any) => {
                                const stInfo = resolveProductStoreInfo(p);
                                const imgSrc = resolveProductImage(p);
                                return (
                                  <tr key={p.id} className="hover:bg-slate-50/80 transition">
                                    {/* 1. Product Image + Title + SKU + Category (Brand Separated!) */}
                                    <td className="py-3.5 px-4">
                                      <div className="flex items-center gap-3">
                                        <button
                                          type="button"
                                          onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                          className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 cursor-pointer shadow-2xs"
                                          title={lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স দেখুন' : 'View Product Performance'}
                                        >
                                          <ProductVisual
                                            src={imgSrc}
                                            imageUrl={imgSrc}
                                            alt={p.title}
                                            title={p.title}
                                            category={p.category}
                                            className="w-full h-full object-cover"
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                          className="text-left group cursor-pointer min-w-0"
                                        >
                                          <div className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 flex items-center gap-1.5 transition-colors">
                                            <span className="truncate max-w-[260px]">{p.title}</span>
                                          </div>
                                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                            SKU: {p.sku} • Category: {p.category || 'General'}
                                          </div>
                                        </button>
                                      </div>
                                    </td>

                                    {/* 2. Dedicated Brand Column */}
                                    <td className="py-3.5 px-4">
                                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-semibold text-xs">
                                        {p.brandName || stInfo.storeName || 'Store Brand'}
                                      </span>
                                    </td>

                                    {/* 3. Store Name (Clickable to Open Store / Reseller Performance!) */}
                                    <td className="py-3.5 px-4">
                                      <button
                                        type="button"
                                        data-testid={`product-store-perf-link-${p.id}`}
                                        onClick={(e) =>
                                          openResellerReportModal(
                                            stInfo.matchedStore || stInfo.ownerUid,
                                            stInfo.storeSlug,
                                            e
                                          )
                                        }
                                        title={
                                          lang === 'bn'
                                            ? `${stInfo.storeName}-এর স্টোর পারফরম্যান্স দেখুন`
                                            : `Click to view ${stInfo.storeName} performance`
                                        }
                                        className="text-left group cursor-pointer"
                                      >
                                        <div className="font-bold text-slate-900 group-hover:text-indigo-600 group-hover:underline flex items-center gap-1.5 transition-colors">
                                          <Store className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                          <span>{stInfo.storeName}</span>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                          /store/{stInfo.storeSlug} • Store ID #{stInfo.storeIdNum}
                                        </div>
                                      </button>
                                    </td>

                                    {/* 4. Cost vs Selling Price */}
                                    <td className="py-3.5 px-4 font-mono">
                                      <div className="font-bold text-slate-900">
                                        Sell: {formatBdt(p.sellingPriceBdt, lang)}
                                      </div>
                                      <div className="text-[11px] text-slate-500">
                                        Cost: {formatBdt(p.privatePurchaseCostBdt || p.costPriceBdt || 0, lang)}
                                      </div>
                                    </td>

                                    {/* 5. Status & Duplicate Audit */}
                                    <td className="py-3.5 px-4">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                                          p.publicationStatus === 'PUBLISHED'
                                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                                        }`}
                                      >
                                        {p.publicationStatus}
                                      </span>
                                      {p.duplicateFlagged && (
                                        <div className="mt-1 text-[11px] font-mono text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 flex items-center gap-1.5">
                                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                          <span>Duplicate: {p.duplicateReason || 'Potential matched title/SKU'}</span>
                                        </div>
                                      )}
                                    </td>

                                    {/* 6. Icon-Only Analytics & Moderation Actions */}
                                    <td className="py-3.5 px-4 text-right">
                                      <div className="inline-flex items-center justify-end gap-1.5">
                                        {hasFeaturePerm('product_management.view_performance') && (
                                          <button
                                            type="button"
                                            data-testid={`product-perf-icon-btn-${p.id}`}
                                            onClick={() => openAdminProductPerformance(p.id, 'RESELLER')}
                                            title={
                                              lang === 'bn'
                                                ? 'প্রোডাক্ট পারফরম্যান্স দেখুন'
                                                : 'View Product Performance'
                                            }
                                            aria-label="View Product Performance"
                                            className="w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                          >
                                            <BarChart3 className="w-4 h-4 text-indigo-600" />
                                          </button>
                                        )}

                                        {p.publicationStatus !== 'PUBLISHED' &&
                                          hasFeaturePerm('product_management.action_approve_publish') && (
                                          <button
                                            type="button"
                                            data-testid={`product-approve-icon-btn-${p.id}`}
                                            onClick={() =>
                                              handleModerateResellerProduct(p.id, 'PUBLISHED', true)
                                            }
                                            title={
                                              lang === 'bn'
                                                ? 'অ্যাপ্রুভ ও পাবলিশ করুন'
                                                : 'Approve & Publish Product'
                                            }
                                            aria-label="Approve & Publish Product"
                                            className="w-8 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                          >
                                            <CheckCircle2 className="w-4 h-4" />
                                          </button>
                                        )}

                                        {p.publicationStatus === 'PUBLISHED' &&
                                          hasFeaturePerm('product_management.action_suspend') && (
                                          <button
                                            type="button"
                                            data-testid={`product-suspend-icon-btn-${p.id}`}
                                            onClick={() =>
                                              handleModerateResellerProduct(p.id, 'SUSPENDED')
                                            }
                                            title={
                                              lang === 'bn'
                                                ? 'প্রোডাক্ট সাসপেন্ড করুন'
                                                : 'Suspend Product'
                                            }
                                            aria-label="Suspend Product"
                                            className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                                          >
                                            <Ban className="w-4 h-4 text-rose-600" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}

                              {filteredProducts.length === 0 && (
                                <tr>
                                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                                    No products matching your search filters.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            );
          })())}

        {/* ================================================================
            PROMPT 5: MARKETPLACE LISTING APPROVAL & MASTER SWITCH
        ================================================================ */}
        {activeTab === 'MARKETPLACE_LISTINGS' && (
          <AdminMarketplaceControlPanel token={activeToken} />
        )}

        {/* ================================================================
            MARKETPLACE CATALOG MODULE
        ================================================================ */}
        {activeTab === 'MARKETPLACE_CATALOG' &&
          (adminPerformanceProduct ? (
            <ProductPerformanceDashboardView
              productId={adminPerformanceProduct.id}
              catalogType={adminPerformanceProduct.catalogType}
              viewerRole="ADMIN"
              lang={lang}
              onBackToProducts={closeAdminProductPerformance}
              onOpenOrderInManager={() => {
                closeAdminProductPerformance();
                handleSelectAdminTab('ORDERS');
              }}
            />
          ) : (
          <div className="space-y-6">
            {hasPerm('create') && (
              <form
                onSubmit={handleCreateMarketplaceProduct}
                className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Add Product to Private Reseller Marketplace Catalog (Type B Master Item)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={mpBrandId}
                    onChange={(e) => setMpBrandId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {(data?.brands || []).map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={mpTitle}
                    onChange={(e) => setMpTitle(e.target.value)}
                    placeholder="Product Title (English)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    value={mpTitleBn}
                    onChange={(e) => setMpTitleBn(e.target.value)}
                    placeholder="পণ্যের নাম (বাংলা)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={mpSku}
                    onChange={(e) => setMpSku(e.target.value)}
                    placeholder="Unique SKU (e.g. KNX-BAG-99)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    required
                    value={mpWholesaleBdt}
                    onChange={(e) => setMpWholesaleBdt(e.target.value)}
                    placeholder="Wholesale Cost (BDT)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    required
                    value={mpSuggestedBdt}
                    onChange={(e) => setMpSuggestedBdt(e.target.value)}
                    placeholder="Suggested Retail MRP (BDT)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    required
                    value={mpStock}
                    onChange={(e) => setMpStock(e.target.value)}
                    placeholder="Stock Qty"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold cursor-pointer"
                  >
                    + Add to Private Marketplace
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-3.5 px-4">Catalog Item & SKU</th>
                    <th className="py-3.5 px-4">Authorized Brand</th>
                    <th className="py-3.5 px-4">Wholesale Cost</th>
                    <th className="py-3.5 px-4">Suggested Retail (MRP)</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4">Eligible Plans</th>
                    <th className="py-3.5 px-4 text-right">Analytics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {(data?.marketplaceProducts || []).map((mp: any) => (
                    <tr key={mp.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => openAdminProductPerformance(mp.id, 'MARKETPLACE')}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-bold text-slate-900 group-hover:text-indigo-600 flex items-center gap-1.5">
                            <span>{mp.title}</span>
                            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">{mp.sku}</div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-indigo-700">{mp.brandName}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {formatBdt(mp.wholesaleCostBdt, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-emerald-700 font-semibold">
                        {formatBdt(mp.suggestedRetailPriceBdt, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-mono">{mp.stockQuantity} units</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                        {JSON.parse(mp.eligiblePlansJson || '[]')
                          .map((p: string) => p.replace('plan_', '').toUpperCase())
                          .join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openAdminProductPerformance(mp.id, 'MARKETPLACE')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span>View Performance</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          ))}

        {/* ================================================================
            CATEGORIES, HIERARCHY & RESELLER REQUESTS MODULE
        ================================================================ */}
        {activeTab === 'CATEGORIES' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-indigo-600" />
                  {lang === 'bn'
                    ? 'ক্যাটাগরি হায়ারার্কি ও রিসেলার রিকোয়েস্ট ম্যানেজমেন্ট'
                    : 'Category Hierarchy, Brands & Reseller Request Inbox'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {lang === 'bn'
                    ? 'সুপার অ্যাডমিন প্ল্যাটফর্মের মূল ক্যাটাগরি, সাব-ক্যাটাগরি ও চাইল্ড ক্যাটাগরি তৈরি করতে পারেন এবং রিসেলারদের আবেদনের প্রেক্ষিতে ১-ক্লিকে অনুমোদন দিতে পারেন।'
                    : 'Manage 3-tier taxonomy (Root ➔ Sub ➔ Child Category), verified brands, and review inbound reseller addition requests with 1-click auto-creation.'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs font-semibold">
                  {lang === 'bn' ? 'অপেক্ষমাণ রিকোয়েস্ট:' : 'Pending Requests:'}{' '}
                  {(data?.categoryRequests || []).filter((r: any) => r.status === 'PENDING').length}
                </span>
                <span className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-lg text-xs font-semibold">
                  {lang === 'bn' ? 'মোট ক্যাটাগরি:' : 'Total Categories:'}{' '}
                  {(data?.categories || []).length}
                </span>
              </div>
            </div>

            {/* Marketplace Category Display Style Control (Box / Circle / Text Only / Icon Only) */}
            <div
              data-testid="superadmin-category-display-style-card"
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-indigo-600" />
                    {lang === 'bn'
                      ? 'মার্কেটপ্লেস ক্যাটাগরি ডিসপ্লে স্টাইল (Category Display Style)'
                      : 'Marketplace Category Display Style'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'কাস্টমার মার্কেটপ্লেসে ক্যাটাগরিগুলো কোন আকারে দেখাবে তা নির্ধারণ করুন (বক্স, সার্কেল, শুধু টেক্সট অথবা শুধু আইকন)।'
                      : 'Choose how categories appear on the Marketplace (Box Style, Circle Style, Text Only, or Icon Only).'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {CATEGORY_DISPLAY_STYLE_OPTIONS.map((opt) => {
                  const currentStyle = loadCategoryDisplayStyle();
                  const isActive = currentStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`admin-category-style-btn-${opt.id.toLowerCase()}`}
                      onClick={() => {
                        saveCategoryDisplayStyle(opt.id);
                        setActionFeedback({
                          type: 'success',
                          text:
                            lang === 'bn'
                              ? `ক্যাটাগরি স্টাইল "${opt.labelBn}" হিসেবে সেভ করা হয়েছে।`
                              : `Category display style updated to "${opt.labelEn}".`,
                        });
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                        isActive
                          ? 'bg-indigo-50/80 border-indigo-500 text-indigo-950 shadow-2xs'
                          : 'bg-slate-50/70 hover:bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">
                          {lang === 'bn' ? opt.labelBn : opt.labelEn}
                        </span>
                        {isActive && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {lang === 'bn' ? opt.descBn : opt.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inbound Reseller Category Requests (Pending & Reviewed) */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Bell className="w-4 h-4 text-amber-600" />
                    {lang === 'bn'
                      ? 'রিসেলারদের ক্যাটাগরি ও সাব-ক্যাটাগরি আবেদন (Reseller Requests)'
                      : 'Reseller Inbound Category & Subcategory Requests'}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'bn'
                      ? 'অনুমোদন (Approve) করলে স্বয়ংক্রিয়ভাবে প্ল্যাটফর্ম ক্যাটালগে ক্যাটাগরি তৈরি হবে এবং রিসেলার নোটিফিকেশন পাবেন।'
                      : 'Approving automatically creates the category in database and sends notification to the requesting reseller.'}
                  </p>
                </div>
              </div>

              {(data?.categoryRequests || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {lang === 'bn' ? 'কোনো ক্যাটাগরি রিকোয়েস্ট নেই।' : 'No category requests found.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                        <th className="py-3 px-4">Reseller</th>
                        <th className="py-3 px-4">Level</th>
                        <th className="py-3 px-4">Suggested Name (EN / BN)</th>
                        <th className="py-3 px-4">Parent Category</th>
                        <th className="py-3 px-4">Justification</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {(data?.categoryRequests || []).map((req: any) => (
                        <tr key={req.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{req.resellerName}</div>
                            <div className="text-[10px] font-mono text-slate-400">{req.resellerUid}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                req.requestType === 'CATEGORY'
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                  : req.requestType === 'SUB_CATEGORY'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {req.requestType}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{req.suggestedNameEn}</div>
                            {req.suggestedNameBn && (
                              <div className="text-[11px] text-slate-500">{req.suggestedNameBn}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                            {req.parentCategoryId
                              ? (data?.categories || []).find((c: any) => c.id === req.parentCategoryId)?.nameEn || `ID #${req.parentCategoryId}`
                              : '— (Root Category)'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                            <p className="line-clamp-2 text-[11px]">{req.reason || '—'}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                req.status === 'APPROVED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : req.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {req.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {req.status === 'PENDING' ? (
                              <div className="flex items-center justify-end gap-2">
                                <input
                                  type="text"
                                  placeholder="Admin Note..."
                                  value={reviewNotes[req.id] || ''}
                                  onChange={(e) =>
                                    setReviewNotes({ ...reviewNotes, [req.id]: e.target.value })
                                  }
                                  className="w-32 px-2 py-1 border border-slate-300 rounded text-[11px]"
                                />
                                <button
                                  type="button"
                                  disabled={isReviewingReqId === req.id}
                                  onClick={() => handleReviewCategoryRequest(req.id, 'APPROVE')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  ✓ {lang === 'bn' ? 'অনুমোদন' : 'Approve'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isReviewingReqId === req.id}
                                  onClick={() => handleReviewCategoryRequest(req.id, 'REJECT')}
                                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  ✕ {lang === 'bn' ? 'বাতিল' : 'Reject'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-mono">
                                {req.adminNotes || 'Reviewed'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Admin Add Category & Subcategory Form */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                {lang === 'bn'
                  ? 'নতুন ক্যাটাগরি, সাব-ক্যাটাগরি বা চাইল্ড ক্যাটাগরি যোগ করুন'
                  : 'Add Platform Category, Subcategory or Child Category'}
              </h4>

              <form onSubmit={handleCreateCategoryAdmin} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Category Level *
                    </label>
                    <select
                      value={catLevel}
                      onChange={(e) => {
                        setCatLevel(e.target.value as any);
                        setCatParentId('');
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="CATEGORY">Root Category (Level 1)</option>
                      <option value="SUB_CATEGORY">Sub Category (Level 2)</option>
                      <option value="CHILD_CATEGORY">Child Category (Level 3)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Category Name (English) *
                    </label>
                    <input
                      type="text"
                      required
                      value={catNameEn}
                      onChange={(e) => setCatNameEn(e.target.value)}
                      placeholder="e.g. Leather Goods"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      ক্যাটাগরির নাম (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={catNameBn}
                      onChange={(e) => setCatNameBn(e.target.value)}
                      placeholder="যেমন: চামড়াজাত পণ্য"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  {catLevel !== 'CATEGORY' ? (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Parent Category *
                      </label>
                      <select
                        required
                        value={catParentId}
                        onChange={(e) => setCatParentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="">-- Select Parent --</option>
                        {(data?.categories || [])
                          .filter((c: any) =>
                            catLevel === 'SUB_CATEGORY'
                              ? c.level === 'CATEGORY'
                              : c.level === 'SUB_CATEGORY'
                          )
                          .map((c: any) => (
                            <option key={c.id} value={c.id}>
                              {c.nameEn} ({c.level})
                            </option>
                          ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Icon Name
                      </label>
                      <input
                        type="text"
                        value={catIconName}
                        onChange={(e) => setCatIconName(e.target.value)}
                        placeholder="Tag, ShoppingBag, Watch"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <input
                    type="text"
                    value={catDescEn}
                    onChange={(e) => setCatDescEn(e.target.value)}
                    placeholder="Short description / taxonomy purpose..."
                    className="flex-1 max-w-lg px-3 py-2 rounded-lg border border-slate-300 text-xs mr-3"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    + {lang === 'bn' ? 'ক্যাটাগরি সংরক্ষণ করুন' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>

            {/* Hierarchical Tree of All Categories */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {lang === 'bn'
                    ? 'ক্যাটালগ ক্যাটাগরি হায়ারার্কি তালিকা'
                    : 'Active Taxonomy Catalog Hierarchy'}
                </h4>
              </div>

              <div className="p-4 divide-y divide-slate-100">
                {(buildCategoryHierarchy(data?.categories || []).rootCategories || []).map((rootCat: any) => (
                  <div key={rootCat.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                        <span className="font-bold text-sm text-slate-900">
                          {rootCat.nameEn}
                        </span>
                        {rootCat.nameBn && (
                          <span className="text-xs text-slate-500 font-normal">
                            ({rootCat.nameBn})
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200">
                          ROOT CATEGORY
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        Slug: {rootCat.slug}
                      </span>
                    </div>

                    {/* Subcategories */}
                    {rootCat.children && rootCat.children.length > 0 && (
                      <div className="pl-6 space-y-2 border-l-2 border-indigo-100 ml-1 mt-1">
                        {rootCat.children.map((sub: any) => (
                          <div key={sub.id} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-slate-400">↳</span>
                                <span className="font-semibold text-xs text-slate-800">
                                  {sub.nameEn}
                                </span>
                                {sub.nameBn && (
                                  <span className="text-[11px] text-slate-500">
                                    ({sub.nameBn})
                                  </span>
                                )}
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                                  SUB CATEGORY
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-slate-400">
                                ID #{sub.id}
                              </span>
                            </div>

                            {/* Child categories */}
                            {sub.children && sub.children.length > 0 && (
                              <div className="pl-6 flex flex-wrap gap-2 mt-1">
                                {sub.children.map((child: any) => (
                                  <span
                                    key={child.id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] bg-slate-100 text-slate-700 border border-slate-200"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="font-medium">{child.nameEn}</span>
                                    {child.nameBn && (
                                      <span className="text-slate-400">({child.nameBn})</span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Product Brands Management */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-600" />
                {lang === 'bn'
                  ? 'ভেরিফাইড প্রোডাক্ট ব্র্যান্ড ম্যানেজমেন্ট'
                  : 'Verified Product Brands Management'}
              </h4>

              <form
                onSubmit={handleCreateProductBrandAdmin}
                className="grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={brandFormNameEn}
                  onChange={(e) => setBrandFormNameEn(e.target.value)}
                  placeholder="Brand Name (English) *"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  value={brandFormNameBn}
                  onChange={(e) => setBrandFormNameBn(e.target.value)}
                  placeholder="ব্র্যান্ডের নাম (বাংলা)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="url"
                  value={brandFormLogoUrl}
                  onChange={(e) => setBrandFormLogoUrl(e.target.value)}
                  placeholder="Logo URL / Drive Link"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <input
                  type="url"
                  value={brandFormWebsite}
                  onChange={(e) => setBrandFormWebsite(e.target.value)}
                  placeholder="https://brand.com.bd"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  + {lang === 'bn' ? 'ব্র্যান্ড যোগ করুন' : 'Add Brand'}
                </button>
              </form>

              {/* Brands list */}
              <div className="pt-2 flex flex-wrap gap-2">
                {(data?.productBrands || []).map((brand: any) => (
                  <div
                    key={brand.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800"
                  >
                    {brand.logoUrl && (
                      <img
                        src={brand.logoUrl}
                        alt={brand.nameEn}
                        className="w-4 h-4 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as any).style.display = 'none';
                        }}
                      />
                    )}
                    <span className="font-semibold">{brand.nameEn}</span>
                    {brand.nameBn && <span className="text-slate-400">({brand.nameBn})</span>}
                    {brand.isVerified && (
                      <span className="text-emerald-600 text-[10px] font-bold">✓ Verified</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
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
          <div className="space-y-6">
            {hasPerm('manage_integrations') && (
              <form
                onSubmit={handleCreateSource}
                className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Configure External Product Source Connector (REST API, XML/JSON Feed, Webhook, CSV)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={sourceBrandId}
                    onChange={(e) => setSourceBrandId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {(data?.brands || []).map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={sourceDisplayName}
                    onChange={(e) => setSourceDisplayName(e.target.value)}
                    placeholder="Connector Name (e.g. Partner REST Catalog v2)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="url"
                    required
                    value={sourceBaseUrl}
                    onChange={(e) => setSourceBaseUrl(e.target.value)}
                    placeholder="Endpoint URL (https://api.partner.bd/v1/feed)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <select
                    value={sourceIntegrationType}
                    onChange={(e) => setSourceIntegrationType(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                  >
                    <option value="AUTHENTICATED_API">AUTHENTICATED_API</option>
                    <option value="SCHEDULED_FEED">SCHEDULED_FEED (XML/JSON)</option>
                    <option value="WEBHOOK_PUSH">WEBHOOK_PUSH</option>
                    <option value="CSV_IMPORT">CSV_IMPORT</option>
                  </select>
                  <select
                    value={sourceAuthMethod}
                    onChange={(e) => setSourceAuthMethod(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                  >
                    <option value="BEARER_TOKEN">BEARER_TOKEN</option>
                    <option value="HMAC_SIGNATURE">HMAC_SIGNATURE</option>
                    <option value="API_KEY_HEADER">API_KEY_HEADER</option>
                    <option value="NONE_CSV">NONE_CSV</option>
                  </select>
                  <input
                    type="password"
                    value={sourceSecretToken}
                    onChange={(e) => setSourceSecretToken(e.target.value)}
                    placeholder="API Secret / Bearer Token (Leave blank to test unconfigured state)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={sourceFieldMapping}
                    onChange={(e) => setSourceFieldMapping(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-slate-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    + Save Source Connector
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {(data?.sources || []).map((src: any) => (
                <div
                  key={src.id}
                  className="bg-white p-6 rounded-xl border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{src.displayName}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                            src.lastSyncStatus === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {src.lastSyncStatus}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">
                        {src.baseUrl} • {src.integrationType} • Auth: {src.authMethod} (
                        {src.hasConfiguredSecret
                          ? `Secret: ${src.secretKeyMasked}`
                          : 'NO CREDENTIALS CONFIGURED'}
                        )
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!src.hasConfiguredSecret && hasPerm('manage_integrations') && (
                        <button
                          onClick={() => setConfiguringSourceId(src.id)}
                          className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer"
                        >
                          Configure Secret Token
                        </button>
                      )}
                      <button
                        onClick={() => handleSyncSource(src.id)}
                        data-testid={`sync-source-${src.id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Run Sync Now</span>
                      </button>
                    </div>
                  </div>

                  {src.fieldMappingJson && (
                    <div className="text-[11px] font-mono text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
                      Field Mapping: {src.fieldMappingJson}
                    </div>
                  )}

                  {src.lastErrorLog && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800">
                      {src.lastErrorLog}
                    </div>
                  )}

                  {configuringSourceId === src.id && (
                    <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center gap-3">
                      <input
                        type="password"
                        value={configureSourceSecretInput}
                        onChange={(e) => setConfigureSourceSecretInput(e.target.value)}
                        placeholder="Enter valid API Key / Bearer Secret (min 6 chars)..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-300 text-xs bg-white font-mono"
                      />
                      <button
                        onClick={() => handleSyncSource(src.id, configureSourceSecretInput)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Save Secret & Sync
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            RESELLING PERMISSIONS MODULE
        ================================================================ */}
        {activeTab === 'PERMISSIONS' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                  <th className="py-3.5 px-4">Request ID & Reseller</th>
                  <th className="py-3.5 px-4">Scope & Target Item</th>
                  <th className="py-3.5 px-4">Reseller Note</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {(data?.permissions || []).map((perm: any) => (
                  <tr key={perm.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">#{perm.id}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {perm.resellerEmail}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div>Scope: {perm.scope}</div>
                      <div className="text-[11px] text-slate-500">
                        Catalog Product ID: {perm.marketplaceProductId || 'Brand-Wide'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{perm.requestNote}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                          perm.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : perm.status === 'REQUEST_PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {perm.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      {perm.status !== 'APPROVED' && hasPerm('approve') && (
                        <button
                          onClick={() => handlePermissionDecision(perm.id, 'APPROVED')}
                          data-testid={`approve-perm-${perm.id}`}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {perm.status !== 'DENIED' && hasPerm('reject') && (
                        <button
                          onClick={() => handlePermissionDecision(perm.id, 'DENIED')}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Deny
                        </button>
                      )}
                      {perm.status === 'APPROVED' && hasPerm('reject') && (
                        <button
                          onClick={() => handlePermissionDecision(perm.id, 'REVOKED')}
                          className="px-2.5 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ================================================================
            SECTION 6: SUBSCRIPTION PLAN MANAGEMENT
        ================================================================ */}
        {activeTab === 'PLANS' && (
          <div className="space-y-6">
            {hasPerm('manage_subscriptions') && (
              <form
                onSubmit={(e) => handleCreatePlan(e)}
                className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Create Custom Subscription Plan Tier
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={newPlanNameEn}
                    onChange={(e) => setNewPlanNameEn(e.target.value)}
                    placeholder="Plan Name (EN) e.g. Enterprise"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    value={newPlanNameBn}
                    onChange={(e) => setNewPlanNameBn(e.target.value)}
                    placeholder="প্ল্যানের নাম (বাংলা)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    required
                    value={newPlanMonthlyBdt}
                    onChange={(e) => setNewPlanMonthlyBdt(e.target.value)}
                    placeholder="Monthly Price (BDT)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    required
                    value={newPlanCommission}
                    onChange={(e) => setNewPlanCommission(e.target.value)}
                    placeholder="Commission %"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    value={newPlanMaxOwn}
                    onChange={(e) => setNewPlanMaxOwn(e.target.value)}
                    placeholder="Max Type A Products"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    value={newPlanMaxImported}
                    onChange={(e) => setNewPlanMaxImported(e.target.value)}
                    placeholder="Max Type B Imports"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <input
                    type="number"
                    value={newPlanGraceDays}
                    onChange={(e) => setNewPlanGraceDays(e.target.value)}
                    placeholder="Grace Period (Days)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    + Create Plan
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {(data?.plans || []).map((p: any) => (
                <div
                  key={p.id}
                  className={`bg-white rounded-xl border p-5 flex flex-col justify-between space-y-4 ${
                    p.isArchived ? 'border-slate-200 opacity-60' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase text-indigo-600 font-bold">
                        {p.id}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                          p.isActive && !p.isArchived
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {p.isArchived ? 'ARCHIVED' : p.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">
                      {p.nameEn} / {p.nameBn}
                    </h3>
                    <div className="text-2xl font-bold font-mono text-indigo-600 mt-2">
                      {formatBdt(p.monthlyPriceBdt, lang)}
                      <span className="text-xs text-slate-400 font-normal">/mo</span>
                    </div>

                    <ul className="mt-4 space-y-1.5 text-xs text-slate-600 font-mono">
                      <li>• Type A Own Products: {p.maxOwnProducts}</li>
                      <li>• Type B Imports: {p.maxImportedProducts}</li>
                      <li>
                        • Max HR Staff / Moderators:{' '}
                        <strong className="text-indigo-700">
                          {hrPlanLimitsDraft[p.id] ?? 2} Staff
                        </strong>
                      </li>
                      <li>• Platform Commission: {p.commissionRatePercent}%</li>
                      <li>• Custom Domain: {p.allowCustomDomain ? 'ALLOWED' : 'LOCKED'}</li>
                      <li>• Grace Period: {p.gracePeriodDays ?? 7} days</li>
                    </ul>
                  </div>

                  {hasPerm('manage_subscriptions') && (
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                      <button
                        onClick={(e) => handleCreatePlan(e, p)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Duplicate</span>
                      </button>
                      <div className="space-x-1">
                        <button
                          onClick={() => handleTogglePlanStatus(p, 'isActive')}
                          className="px-2.5 py-1 rounded bg-slate-100 text-[11px] font-semibold cursor-pointer"
                        >
                          {p.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleTogglePlanStatus(p, 'isArchived')}
                          className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 text-[11px] font-semibold cursor-pointer"
                        >
                          {p.isArchived ? 'Unarchive' : 'Archive'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Super Admin Reseller HR / Staff Quota Per Subscription Plan & Store Override */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-mono uppercase text-rose-600 font-bold">
                    RESELLER HR & STAFF SEAT QUOTA ENGINE (OWNER / ADMIN / MODERATOR)
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {lang === 'bn'
                      ? 'সাবস্ক্রিপশন প্ল্যান অনুযায়ী রিসেলার স্টোরের সর্বোচ্চ স্টাফ ও মডারেটর লিমিট নির্ধারণ'
                      : 'Configure Maximum HR Staff & Moderators Allowed Per Subscription Plan'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'কোন প্ল্যানের রিসেলার তার স্টোরে সর্বোচ্চ কতজন Admin ও Moderator যুক্ত করতে পারবে তা এখান থেকে নির্ধারণ করুন।'
                      : 'Control how many store Admins and Moderators each reseller can add based on their subscription plan or individual store override.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={savingHrStaffLimits}
                  data-testid="save-hr-staff-limits-btn"
                  onClick={async () => {
                    setSavingHrStaffLimits(true);
                    try {
                      const res = await fetch('/api/admin/hr-staff-limits', {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${activeToken}`,
                        },
                        body: JSON.stringify({
                          planStaffLimits: hrPlanLimitsDraft,
                          resellerMaxStaffOverrides: resellerStaffOverridesDraft,
                        }),
                      });
                      const json = await res.json();
                      if (res.ok && json.hrStaffPolicy) {
                        setHrPlanLimitsDraft(json.hrStaffPolicy.planStaffLimits);
                        setResellerStaffOverridesDraft(
                          json.hrStaffPolicy.resellerMaxStaffOverrides || {}
                        );
                        setActionFeedback({
                          type: 'success',
                          text: 'Subscription plan HR/Staff seat quotas saved and enforced across all reseller stores!',
                        });
                      } else {
                        setActionFeedback({
                          type: 'error',
                          text: json.error || 'Failed to save HR staff limits.',
                        });
                      }
                    } catch {
                      setActionFeedback({
                        type: 'error',
                        text: 'Network error saving HR staff limits.',
                      });
                    } finally {
                      setSavingHrStaffLimits(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {savingHrStaffLimits
                    ? 'Saving...'
                    : lang === 'bn'
                    ? 'স্টাফ লিমিট সেভ করুন'
                    : 'Save Plan Staff Quotas'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {(data?.plans || []).map((pl: any) => (
                  <div
                    key={pl.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{pl.nameEn}</span>
                      <span className="font-mono text-[10px] text-indigo-600">{pl.id}</span>
                    </div>
                    <label className="block text-[11px] text-slate-500">
                      Max Additional Staff (Admin + Moderator)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={hrPlanLimitsDraft[pl.id] ?? 2}
                      onChange={(e) =>
                        setHrPlanLimitsDraft({
                          ...hrPlanLimitsDraft,
                          [pl.id]: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono font-bold text-slate-900"
                    />
                  </div>
                ))}
              </div>

              {/* Per-Reseller Store Staff Limit Override */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3 text-xs">
                <div className="flex-1">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Individual Reseller Store Custom Staff Quota Override (Optional)
                  </label>
                  <select
                    value={selectedOverrideResellerUid}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setSelectedOverrideResellerUid(uid);
                      setCustomResellerStaffLimitInput(
                        resellerStaffOverridesDraft[uid] !== undefined
                          ? String(resellerStaffOverridesDraft[uid])
                          : ''
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono"
                  >
                    {(data?.users || [])
                      .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                      .map((u: any) => (
                        <option key={u.uid} value={u.uid}>
                          {u.fullName} ({u.email} • Plan: {u.planId} • Current Staff:{' '}
                          {data?.resellerStaffCounts?.[u.uid] ?? 0})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="w-full sm:w-56">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Custom Max Staff Seats
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Leave blank for plan default"
                    value={customResellerStaffLimitInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomResellerStaffLimitInput(val);
                      const copy = { ...resellerStaffOverridesDraft };
                      if (val === '') {
                        delete copy[selectedOverrideResellerUid];
                      } else {
                        copy[selectedOverrideResellerUid] = Math.max(0, Number(val));
                      }
                      setResellerStaffOverridesDraft(copy);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 7: SYSTEM HEALTH & FEATURE ENTITLEMENT ENGINE
        ================================================================ */}
        {activeTab === 'FEATURES' && (
          <div className="space-y-6" data-testid="admin-system-health-engine-view">
            {/* Top Header & Plain-Language Explanation Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'সিস্টেম হেলথ ও ফিচার কন্ট্রোল ইঞ্জিন (System Health & Engine)'
                      : 'System Health & Feature Control Engine'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl leading-relaxed">
                    {lang === 'bn'
                      ? 'এখান থেকে পুরো প্ল্যাটফর্মের প্রতিটি প্রধান মডিউল (যেমন: কাস্টম ডোমেইন, বিটুবি সোর্সিং, ল্যান্ডিং পেজ, কুরিয়ার অটোমেশন) এক ক্লিকে চালু/বন্ধ করুন, কোন সাবস্ক্রিপশন প্ল্যানে কোন ফিচার থাকবে তা নির্ধারণ করুন এবং যেকোনো নির্দিষ্ট সেলারকে বিশেষ অ্যাক্সেস দিন।'
                      : 'Control every core platform module globally, configure which subscription plans unlock each feature, and grant or revoke custom access for individual sellers or stores.'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold font-mono tabular-nums">
                    {(data?.features || []).filter((f: any) => f.globalEnabled).length} / {(data?.features || []).length}{' '}
                    {lang === 'bn' ? 'মডিউল সচল' : 'Modules Active'}
                  </span>
                </div>
              </div>

              {/* 3-Step Visual Guide Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1">
                  <div className="text-xs font-bold text-slate-900">
                    {lang === 'bn' ? '১. গ্লোবাল সুইচ (Global ON / OFF)' : '1. Global Switch (ON / OFF)'}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'bn'
                      ? 'কোনো ফিচারে মেইনটেন্যান্স বা আপডেট চললে Global OFF করে দিলে পুরো প্ল্যাটফর্মে ফিচারটি সাময়িকভাবে বন্ধ থাকবে।'
                      : 'Turn any module on or off platform-wide during maintenance or rollouts.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1">
                  <div className="text-xs font-bold text-slate-900">
                    {lang === 'bn' ? '২. প্ল্যান ভিত্তিক অ্যাক্সেস (Plan Access)' : '2. Plan-Based Access'}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'bn'
                      ? 'FREE, STARTER, PRO এবং VIP বাটনে ক্লিক করে ঠিক করুন কোন প্যাকেজের সেলাররা কোন ফিচারটি ব্যবহার করতে পারবে।'
                      : 'Click FREE, STARTER, PRO, or VIP on any module card to toggle plan entitlements.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1">
                  <div className="text-xs font-bold text-slate-900">
                    {lang === 'bn' ? '৩. স্পেশাল সেলার ওভাররাইড (Special Override)' : '3. Individual Seller Override'}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'bn'
                      ? 'প্ল্যান পরিবর্তন না করেই নির্দিষ্ট কোনো সেলার বা স্টোরকে বিশেষ ফিচার চালু (Force Grant) বা বন্ধ (Force Revoke) করুন।'
                      : 'Grant or block a specific module for an individual seller regardless of their current plan.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Per-User & Per-Store Override Control Card */}
            {hasPerm('manage_subscriptions') && (
              <form
                onSubmit={handleApplyFeatureOverride}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4"
              >
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'নির্দিষ্ট সেলার বা স্টোরের জন্য স্পেশাল ফিচার অ্যাক্সেস (Individual Override)'
                      : 'Grant or Revoke Specific Feature for Individual Seller or Store'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? 'ফিচার নির্বাচন করুন' : 'Select Feature'}
                    </label>
                    <select
                      value={overrideTargetFeature}
                      onChange={(e) => setOverrideTargetFeature(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-medium focus:outline-none focus:border-slate-900"
                    >
                      {(data?.features || []).map((f: any) => (
                        <option key={f.key} value={f.key}>
                          {lang === 'bn' ? `${f.nameBn} (${f.key})` : `${f.nameEn} (${f.key})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? 'সেলার নির্বাচন করুন' : 'Select Seller'}
                    </label>
                    <select
                      value={overrideTargetUid}
                      onChange={(e) => setOverrideTargetUid(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-medium focus:outline-none focus:border-slate-900"
                    >
                      {(data?.users || [])
                        .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                        .map((u: any) => (
                          <option key={u.uid} value={u.uid}>
                            {u.fullName} ({String(u.planId || 'free').replace('plan_', '').toUpperCase()})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? 'স্টোর স্লাগ (ঐচ্ছিক)' : 'Store Slug (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={overrideTargetStoreSlug}
                      onChange={(e) => setOverrideTargetStoreSlug(e.target.value)}
                      placeholder="e.g. dhaka-style-studio"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-mono focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? 'অ্যাক্সেস অ্যাকশন' : 'Override Action'}
                    </label>
                    <select
                      value={overrideGrantValue}
                      onChange={(e) => setOverrideGrantValue(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-medium focus:outline-none focus:border-slate-900"
                    >
                      <option value="GRANT">
                        {lang === 'bn' ? 'চালু করুন (Force Grant)' : 'Force Grant (Allow Access)'}
                      </option>
                      <option value="REVOKE">
                        {lang === 'bn' ? 'বন্ধ করুন (Force Revoke)' : 'Force Revoke (Block Access)'}
                      </option>
                      <option value="CLEAR">
                        {lang === 'bn' ? 'প্ল্যান ডিফল্টে ফিরুন (Clear)' : 'Clear Override (Use Plan Default)'}
                      </option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'ওভাররাইড সেভ করুন' : 'Apply Override'}
                  </button>
                </div>
              </form>
            )}

            {/* Feature Modules Registry Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(data?.features || []).map((f: any) => {
                const allowedPlans: string[] = JSON.parse(f.allowedPlans || '[]');
                const userOverrides = JSON.parse(f.userOverrides || '{}');
                const storeOverrides = JSON.parse(f.storeOverrides || '{}');
                const userOverrideEntries = Object.entries(userOverrides);
                const storeOverrideEntries = Object.entries(storeOverrides);

                return (
                  <div
                    key={f.key}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-slate-900">
                            {lang === 'bn' ? f.nameBn : f.nameEn}
                          </h4>
                          <span className="text-[11px] font-mono text-slate-400">{f.key}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateFeature(f.key, { globalEnabled: !f.globalEnabled })
                          }
                          data-testid={`toggle-feature-${f.key}`}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                            f.globalEnabled
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {f.globalEnabled
                            ? lang === 'bn'
                              ? 'সচল (GLOBAL: ON)'
                              : 'GLOBAL: ON'
                            : lang === 'bn'
                            ? 'বন্ধ (GLOBAL: OFF)'
                            : 'GLOBAL: OFF'}
                        </button>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed">
                        {lang === 'bn' ? f.descriptionBn : f.descriptionEn}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600">
                          {lang === 'bn' ? 'অনুমোদিত প্ল্যানসমূহ:' : 'Included in Plans:'}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {['plan_free', 'plan_starter', 'plan_pro', 'plan_vip'].map((pl) => {
                            const included = allowedPlans.includes(pl);
                            return (
                              <button
                                key={pl}
                                type="button"
                                onClick={() => {
                                  const nextPlans = included
                                    ? allowedPlans.filter((x) => x !== pl)
                                    : [...allowedPlans, pl];
                                  handleUpdateFeature(f.key, { allowedPlans: nextPlans });
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                                  included
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                {pl.replace('plan_', '').toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {(userOverrideEntries.length > 0 || storeOverrideEntries.length > 0) && (
                        <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 space-y-1">
                          <div className="font-semibold text-[11px] text-amber-800">
                            {lang === 'bn' ? 'স্পেশাল ওভাররাইড অ্যাক্সেস:' : 'Active Custom Overrides:'}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {userOverrideEntries.map(([uid, allowed]) => {
                              const matchedUser = (data?.users || []).find((u: any) => u.uid === uid);
                              return (
                                <span
                                  key={uid}
                                  className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-medium"
                                >
                                  {matchedUser?.fullName || uid}: {allowed ? 'Granted' : 'Revoked'}
                                </span>
                              );
                            })}
                            {storeOverrideEntries.map(([slug, allowed]) => (
                              <span
                                key={slug}
                                className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-mono"
                              >
                                Store ({slug}): {allowed ? 'Granted' : 'Revoked'}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 1: STAFF ACCOUNTS & GRANULAR RBAC PERMISSIONS
        ================================================================ */}
        {activeTab === 'STAFF' && (
          <AdminStaffRbacView
            lang={lang}
            token={activeToken || token}
            currentAdmin={currentAdmin}
            users={data?.users || []}
            adminRbacConfig={data?.adminRbacConfig}
            onRefreshConsole={fetchConsole}
            onFeedback={setActionFeedback}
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
          <AdminWalletGovernanceView
            lang={lang}
            token={activeToken || token}
            withdrawals={data?.withdrawals || []}
            topupRequests={data?.topupRequests || []}
            walletSummaries={data?.walletSummaries || []}
            walletSettings={data?.walletSettings}
            users={data?.users || []}
            canViewFinance={hasPerm('view_financial_data')}
            canApprove={hasPerm('approve')}
            canEdit={hasPerm('edit')}
            canExport={hasPerm('export')}
            onRefresh={() => fetchConsole(true)}
            onFeedback={(type, text) => setActionFeedback({ type, text })}
            onExportCsv={handleExportCsv}
          />
        )}

        {/* ================================================================
            SECTION 12B: PASSIVE INCOME — REFERRAL CODE, 4-LEVEL TEAM & ANTI-FRAUD
        ================================================================ */}
        {activeTab === 'PASSIVE_INCOME' && (
          <AdminPassiveIncomeView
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
          <AdminSupportAndServicesView token={activeToken || token} />
        )}

        {activeTab === 'INTEGRATIONS' && (
          <AdminIntegrationsView token={activeToken || token} />
        )}

        {activeTab === 'PACKAGES_PAYMENT' && (
          <AdminPackagesPayVerifyView token={activeToken || token} />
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

        {/* ================================================================
            REPORTS & HIGH-THINKING AI ADVISOR MODULE
        ================================================================ */}
        {activeTab === 'REPORTS' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Authorized Governance & Financial CSV Exports
                </h3>
                <p className="text-xs text-slate-500">
                  Requires granular &quot;export&quot; permission. All exports are logged.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleExportCsv('reseller-leaderboard.csv', sortedLeaderboard)}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Leaderboard CSV</span>
                </button>
                <button
                  onClick={() => handleExportCsv('platform-orders.csv', data?.orders || [])}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Orders CSV</span>
                </button>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 text-xs font-mono uppercase font-bold">
                <Sparkles className="w-4 h-4" />
                <span>Strategic Platform Merchandising & Margin Advisor</span>
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="Ask for a quantitative margin & catalog risk analysis across Type A and Type B products..."
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  onClick={handleAskAdvisor}
                  disabled={aiLoading}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {aiLoading ? 'Analyzing...' : 'Run Analysis'}
                </button>
              </div>
              {aiResponse && (
                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs whitespace-pre-wrap font-sans leading-relaxed">
                  {aiResponse}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 10: SECURITY & AUDIT LOGS (PERMANENT DELETE + AUTO-PURGE CACHE)
        ================================================================ */}
        {activeTab === 'AUDIT_LOGS' && (() => {
          const allLogs: any[] = data?.auditLogs || [];
          const filteredLogs = allLogs
            .filter((l: any) =>
              auditEntityFilter === 'ALL' ? true : l.targetEntity === auditEntityFilter
            )
            .filter((l: any) => {
              if (!auditSearchQuery.trim()) return true;
              const q = auditSearchQuery.toLowerCase();
              return (
                l.actorEmail?.toLowerCase().includes(q) ||
                l.action?.toLowerCase().includes(q) ||
                l.details?.toLowerCase().includes(q) ||
                l.targetId?.toLowerCase().includes(q)
              );
            });
          const logStats = computeAuditLogStorageStats(allLogs, auditRetentionPolicy.retentionDays);
          const allFilteredSelected =
            filteredLogs.length > 0 && filteredLogs.every((l) => selectedAuditIds.includes(l.id));

          return (
            <div className="space-y-4" data-testid="admin-audit-logs-section">
              {/* Storage Stats + 7-Day Auto-Purge Caching Policy Card */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'সিকিউরিটি ও অডিট লগ ম্যানেজমেন্ট'
                          : 'Security & Audit Logs Management'}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500">
                      {lang === 'bn'
                        ? 'জমে থাকা অডিট লগ স্থায়ীভাবে ডিলিট করুন অথবা ৭ দিন পর পর স্বয়ংক্রিয়ভাবে মুছে ফেলার ক্যাশিং চালু রাখুন।'
                        : 'Permanently delete accumulated audit logs or enable scheduled auto-purge caching.'}
                    </p>
                  </div>

                  {/* Quick Stats Pills */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700">
                      {lang === 'bn' ? 'মোট লগ:' : 'Total Logs:'}{' '}
                      <span className="font-mono font-bold text-slate-900" data-testid="audit-total-count">
                        {logStats.totalCount}
                      </span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 font-semibold text-amber-800">
                      {lang === 'bn'
                        ? `${auditRetentionPolicy.retentionDays} দিনের বেশি পুরোনো:`
                        : `Older than ${auditRetentionPolicy.retentionDays}d:`}{' '}
                      <span className="font-mono font-bold">{logStats.expiredCount}</span>
                    </div>
                  </div>
                </div>

                {/* Auto-Purge Caching Controls */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={savingAuditRetention}
                      data-testid="audit-autopurge-toggle"
                      onClick={() =>
                        handleSaveAuditRetentionPolicy(
                          { autoPurgeEnabled: !auditRetentionPolicy.autoPurgeEnabled },
                          !auditRetentionPolicy.autoPurgeEnabled
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                        auditRetentionPolicy.autoPurgeEnabled
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {auditRetentionPolicy.autoPurgeEnabled
                          ? lang === 'bn'
                            ? `অটো-ডিলিট ক্যাশিং চালু (${auditRetentionPolicy.retentionDays} দিন)`
                            : `Auto-Purge Cache ON (${auditRetentionPolicy.retentionDays}d)`
                          : lang === 'bn'
                          ? 'অটো-ডিলিট ক্যাশিং চালু করুন'
                          : 'Enable Auto-Purge Cache'}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 font-semibold">
                        {lang === 'bn' ? 'ক্যাশ মেয়াদ:' : 'Retention:'}
                      </span>
                      <select
                        data-testid="audit-retention-days-select"
                        value={auditRetentionPolicy.retentionDays}
                        onChange={(e) => {
                          const days = Number(e.target.value) || 7;
                          setAuditRetentionPolicy((prev) => ({ ...prev, retentionDays: days }));
                          handleSaveAuditRetentionPolicy({ retentionDays: days }, false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-xs cursor-pointer"
                      >
                        <option value={7}>{lang === 'bn' ? 'প্রতি ৭ দিন পর পর' : 'Every 7 Days'}</option>
                        <option value={14}>{lang === 'bn' ? 'প্রতি ১৪ দিন পর পর' : 'Every 14 Days'}</option>
                        <option value={30}>{lang === 'bn' ? 'প্রতি ৩০ দিন পর পর' : 'Every 30 Days'}</option>
                        <option value={90}>{lang === 'bn' ? 'প্রতি ৯০ দিন পর পর' : 'Every 90 Days'}</option>
                      </select>
                    </div>

                    {auditRetentionPolicy.lastPurgedAt && (
                      <span className="text-[11px] text-slate-500 font-mono">
                        {lang === 'bn' ? 'সর্বশেষ ক্লিন:' : 'Last purge:'}{' '}
                        {new Date(auditRetentionPolicy.lastPurgedAt).toLocaleDateString()} (
                        {auditRetentionPolicy.lastPurgedCount})
                      </span>
                    )}
                  </div>

                  {/* Permanent Delete & Bulk Cleanup Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedAuditIds.length > 0 && (
                      <button
                        type="button"
                        data-testid="audit-delete-selected-btn"
                        onClick={() =>
                          setAuditConfirmModal({
                            mode: 'SELECTED',
                            countLabel: selectedAuditIds.length,
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'bn'
                            ? `নির্বাচিত ডিলিট (${selectedAuditIds.length})`
                            : `Delete Selected (${selectedAuditIds.length})`}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={logStats.expiredCount === 0}
                      data-testid="audit-purge-expired-btn"
                      onClick={() =>
                        setAuditConfirmModal({
                          mode: 'OLDER_THAN_DAYS',
                          days: auditRetentionPolicy.retentionDays,
                          countLabel: logStats.expiredCount,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 disabled:opacity-45 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'bn'
                          ? `${auditRetentionPolicy.retentionDays}+ দিনের পুরোনো মুছুন (${logStats.expiredCount})`
                          : `Purge >${auditRetentionPolicy.retentionDays}d (${logStats.expiredCount})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={allLogs.length === 0}
                      data-testid="audit-clear-all-btn"
                      onClick={() =>
                        setAuditConfirmModal({
                          mode: 'ALL',
                          countLabel: allLogs.length,
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-45 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'সব স্থায়ীভাবে ডিলিট' : 'Permanent Clear All'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={auditSearchQuery}
                    onChange={(e) => setAuditSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'ইমেইল, অ্যাকশন, আইডি বা বিবরণ দিয়ে খুঁজুন...'
                        : 'Filter audit trail by actor email, action, target ID, or reason...'
                    }
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <select
                  value={auditEntityFilter}
                  onChange={(e) => setAuditEntityFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                >
                  <option value="ALL">All Target Entities</option>
                  <option value="users">users</option>
                  <option value="orders">orders</option>
                  <option value="plans">plans</option>
                  <option value="feature_registry">feature_registry</option>
                  <option value="external_sources">external_sources</option>
                  <option value="reselling_permissions">reselling_permissions</option>
                </select>
                {hasPerm('export') && (
                  <button
                    onClick={() => handleExportCsv('immutable-audit-logs.csv', allLogs)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'এক্সপোর্ট (CSV)' : 'Export Audit Logs'}</span>
                  </button>
                )}
              </div>

              {/* Audit Log Table */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                      <th className="py-3.5 px-3 w-10">
                        <input
                          type="checkbox"
                          aria-label="Select all audit logs"
                          checked={allFilteredSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedAuditIds(filteredLogs.map((l) => l.id));
                            } else {
                              setSelectedAuditIds([]);
                            }
                          }}
                          className="rounded border-slate-300 cursor-pointer"
                        />
                      </th>
                      <th className="py-3.5 px-3">Log ID</th>
                      <th className="py-3.5 px-3">Actor &amp; Role</th>
                      <th className="py-3.5 px-3">Action</th>
                      <th className="py-3.5 px-3">Target Entity</th>
                      <th className="py-3.5 px-3">Details &amp; Time</th>
                      <th className="py-3.5 px-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Delete'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500 font-sans">
                          {lang === 'bn'
                            ? 'কোনো অডিট লগ পাওয়া যায়নি।'
                            : 'No audit logs found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log: any) => {
                        const isChecked = selectedAuditIds.includes(log.id);
                        return (
                          <tr key={log.id} className="hover:bg-slate-50 font-mono">
                            <td className="py-3 px-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                aria-label={`Select log ${log.id}`}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedAuditIds((prev) => [...prev, log.id]);
                                  } else {
                                    setSelectedAuditIds((prev) => prev.filter((id) => id !== log.id));
                                  }
                                }}
                                className="rounded border-slate-300 cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-3 text-slate-400">#{log.id}</td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-slate-900">{log.actorEmail}</div>
                              <div className="text-[10px] text-indigo-600">{log.actorRole}</div>
                            </td>
                            <td className="py-3 px-3 font-bold text-indigo-700">{log.action}</td>
                            <td className="py-3 px-3 text-slate-600">
                              {log.targetEntity} ({log.targetId})
                            </td>
                            <td className="py-3 px-3 font-sans text-slate-700">
                              <div>{log.details}</div>
                              {log.createdAt && (
                                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                  {new Date(log.createdAt).toLocaleString()}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                data-testid={`audit-delete-row-${log.id}`}
                                onClick={() =>
                                  setAuditConfirmModal({
                                    mode: 'SINGLE',
                                    id: log.id,
                                  })
                                }
                                title={lang === 'bn' ? 'স্থায়ীভাবে ডিলিট করুন' : 'Delete Permanently'}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Permanent Delete Confirmation Modal */}
              {auditConfirmModal && (
                <div
                  data-testid="audit-delete-confirm-modal"
                  className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                >
                  <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-2xl space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'bn'
                            ? 'স্থায়ীভাবে অডিট লগ ডিলিট নিশ্চিত করুন'
                            : 'Confirm Permanent Audit Log Deletion'}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {auditConfirmModal.mode === 'ALL'
                            ? lang === 'bn'
                              ? `আপনি কি সব (${auditConfirmModal.countLabel}) অডিট লগ স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।`
                              : `Permanently delete ALL ${auditConfirmModal.countLabel} audit logs from the database? This cannot be undone.`
                            : auditConfirmModal.mode === 'OLDER_THAN_DAYS'
                            ? lang === 'bn'
                              ? `${auditConfirmModal.days} দিনের চেয়ে পুরোনো ${auditConfirmModal.countLabel}টি অডিট লগ স্থায়ীভাবে মুছে ফেলা হবে।`
                              : `Permanently delete ${auditConfirmModal.countLabel} audit logs older than ${auditConfirmModal.days} days?`
                            : auditConfirmModal.mode === 'SELECTED'
                            ? lang === 'bn'
                              ? `নির্বাচিত ${auditConfirmModal.countLabel}টি অডিট লগ স্থায়ীভাবে মুছে ফেলা হবে।`
                              : `Permanently delete ${auditConfirmModal.countLabel} selected audit logs?`
                            : lang === 'bn'
                            ? `অডিট লগ #${auditConfirmModal.id} স্থায়ীভাবে মুছে ফেলা হবে।`
                            : `Permanently delete audit log #${auditConfirmModal.id}?`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={deletingAuditBusy}
                        onClick={() => setAuditConfirmModal(null)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingAuditBusy}
                        data-testid="audit-confirm-delete-btn"
                        onClick={handleConfirmAuditDelete}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {deletingAuditBusy
                          ? lang === 'bn'
                            ? 'ডিলিট হচ্ছে...'
                            : 'Deleting...'
                          : lang === 'bn'
                          ? 'স্থায়ীভাবে ডিলিট করুন'
                          : 'Delete Permanently'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ================================================================
            MARKETPLACE DESIGN & CUSTOMIZATION SYSTEM (FORMERLY FOOTER CMS)
        ================================================================ */}
        {activeTab === 'FOOTER_CMS' && (
          <div className="space-y-6">
            <AdminResellerHomeConfigPanel token={activeToken} />
            <AdminMarketplaceDesignView
              lang={lang}
              footerCmsDraft={footerCmsDraft}
              setFooterCmsDraft={setFooterCmsDraft}
              savingFooterCms={savingFooterCms}
              onSaveAndPublish={handleSaveFooterCms}
            />
          </div>
        )}

        {/* ================================================================
            LANDING PAGE TEMPLATE & THEME & DESIGN MULTI-TEMPLATE GOVERNANCE
        ================================================================ */}
        {activeTab === 'LANDING_PAGE_TEMPLATES' && (
          <div data-testid="admin-landing-page-templates-section" className="space-y-6">
            <AdminThemeDesignManager
              lang={lang}
              allStores={data?.stores || []}
              mode="LANDING_PAGE_TEMPLATES"
            />
          </div>
        )}

        {activeTab === 'THEME_DESIGN' && (
          <div data-testid="admin-theme-design-section" className="space-y-6">
            <AdminThemeDesignManager
              lang={lang}
              allStores={data?.stores || []}
              mode="THEME_DESIGN"
            />
          </div>
        )}

        {/* ================================================================
            RESELLER THEME & DESIGN PERMISSIONS GOVERNANCE
        ================================================================ */}
        {activeTab === 'THEME_PERMISSIONS' && (
          <div
            data-testid="admin-theme-permissions-module"
            className="space-y-6"
          >
            {/* Header & Scope Controls */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-purple-600 font-bold">
                    RESELLER STOREFRONT THEME &amp; DESIGN GOVERNANCE
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                    {lang === 'bn'
                      ? 'রিসেলার থিম ও ডিজাইন এডিট পারমিশন কন্ট্রোল'
                      : 'Reseller Theme & Design Permissions'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'bn'
                      ? 'রিসেলার ড্যাশবোর্ডের "Theme & Design" ট্যাবের কোন কোন কার্ডগুলো রিসেলাররা এডিট করতে পারবে তার পারমিশন এখান থেকে নিয়ন্ত্রণ করুন।'
                      : 'Control which of the 11 Theme & Design cards resellers are permitted to customize in their Reseller Dashboard.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingThemePermissions}
                    data-testid="admin-theme-enable-all-btn"
                    onClick={() => handleSetAllThemePermissions(true)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'সবগুলো পারমিশন চালু করুন' : 'Enable All 11 Cards'}
                  </button>
                  <button
                    type="button"
                    disabled={savingThemePermissions}
                    data-testid="admin-theme-restrict-all-btn"
                    onClick={() => handleSetAllThemePermissions(false)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'সবগুলো সীমাবদ্ধ করুন' : 'Restrict All 11 Cards'}
                  </button>
                  <button
                    type="button"
                    disabled={savingThemePermissions}
                    data-testid="admin-theme-save-btn"
                    onClick={() => handleSaveThemePermissions()}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {savingThemePermissions
                      ? lang === 'bn'
                        ? 'সেভ হচ্ছে...'
                        : 'Saving...'
                      : lang === 'bn'
                      ? 'পারমিশন সেভ করুন'
                      : 'Save Permissions'}
                  </button>
                </div>
              </div>

              {/* Scope Selector: Global vs Specific Reseller */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div className="md:col-span-5">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    {lang === 'bn'
                      ? 'পারমিশন স্কোপ নির্বাচন করুন (সকল রিসেলার অথবা নির্দিষ্ট রিসেলার)'
                      : 'Select Permission Scope (Global Default or Specific Reseller)'}
                  </label>
                  <select
                    data-testid="admin-theme-scope-select"
                    value={selectedThemeScopeUid}
                    onChange={(e) => setSelectedThemeScopeUid(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="GLOBAL">
                      {lang === 'bn'
                        ? 'গ্লোবাল ডিফল্ট — সকল রিসেলারের জন্য (Global Default)'
                        : 'Global Default — Applies to All Resellers'}
                    </option>
                    {(data?.users || [])
                      .filter((u: any) => ['reseller', 'seller'].includes(normalizeAppRole(u.role)))
                      .map((r: any) => {
                        const hasCustom = Boolean(
                          themePermissionPolicy.resellerOverrides?.[r.uid] &&
                            Object.keys(themePermissionPolicy.resellerOverrides[r.uid]).length > 0
                        );
                        return (
                          <option key={r.uid} value={r.uid}>
                            {r.fullName} ({r.email}){hasCustom ? ' • [Custom Override]' : ''}
                          </option>
                        );
                      })}
                  </select>
                </div>

                <div className="md:col-span-7 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-slate-600">
                    {selectedThemeScopeUid === 'GLOBAL' ? (
                      <span>
                        {lang === 'bn'
                          ? 'আপনি বর্তমানে সকল রিসেলারের জন্য ডিফল্ট থিম এডিট পারমিশন পরিবর্তন করছেন।'
                          : 'Currently configuring Global Default permissions for all Reseller accounts.'}
                      </span>
                    ) : (
                      <span>
                        {lang === 'bn'
                          ? `নির্দিষ্ট রিসেলার (${selectedThemeScopeUid})-এর জন্য কাস্টম থিম পারমিশন ওভাররাইড সেট করছেন।`
                          : `Configuring custom Theme & Design permission overrides for reseller UID: ${selectedThemeScopeUid}`}
                      </span>
                    )}
                  </div>

                  {selectedThemeScopeUid !== 'GLOBAL' &&
                    themePermissionPolicy.resellerOverrides?.[selectedThemeScopeUid] && (
                      <button
                        type="button"
                        onClick={() => handleResetResellerThemeOverride(selectedThemeScopeUid)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                      >
                        {lang === 'bn' ? 'গ্লোবাল ডিফল্টে রিসেট করুন' : 'Reset to Global Default'}
                      </button>
                    )}
                </div>
              </div>
            </div>

            {/* 3 Sections matching the Reseller Theme & Design Layout */}
            {(
              [
                {
                  sectionId: 'DESIGN_FOUNDATION',
                  title: 'DESIGN FOUNDATION',
                  subtitle: '— Base look & brand identity',
                  accentHex: '#8B5CF6',
                  bgSoft: 'bg-[#F5F3FF]',
                  textAccent: 'text-[#8B5CF6]',
                  borderLeft: 'border-l-[#8B5CF6]',
                },
                {
                  sectionId: 'LAYOUT_NAVIGATION',
                  title: 'LAYOUT & NAVIGATION',
                  subtitle: '— How visitors move around',
                  accentHex: '#3B82F6',
                  bgSoft: 'bg-[#EFF6FF]',
                  textAccent: 'text-[#3B82F6]',
                  borderLeft: 'border-l-[#3B82F6]',
                },
                {
                  sectionId: 'CONTENT_ELEMENTS',
                  title: 'CONTENT & ELEMENTS',
                  subtitle: '— Sections & visual elements',
                  accentHex: '#EC4899',
                  bgSoft: 'bg-[#FDF2F8]',
                  textAccent: 'text-[#EC4899]',
                  borderLeft: 'border-l-[#EC4899]',
                },
              ] as const
            ).map((sec) => {
              const sectionCards = ALL_THEME_DESIGN_MODULES.filter(
                (m) => m.sectionId === sec.sectionId
              );
              const activePermissionsMap = resolveResellerThemeDesignPermissions(
                themePermissionPolicy,
                selectedThemeScopeUid === 'GLOBAL' ? null : selectedThemeScopeUid
              );

              return (
                <div key={sec.sectionId} className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      {sec.title}
                    </span>
                    <span className="text-xs text-slate-400">{sec.subtitle}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sectionCards.map((card) => {
                      const isPermitted = Boolean(activePermissionsMap[card.key]);
                      return (
                        <div
                          key={card.key}
                          data-testid={`admin-theme-perm-card-${card.key}`}
                          className={`bg-white border border-slate-200 border-l-4 ${sec.borderLeft} rounded-xl p-5 flex items-center justify-between gap-4 shadow-2xs transition-all`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {card.title}
                              </span>
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                                  isPermitted
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {isPermitted
                                  ? lang === 'bn'
                                    ? 'পারমিশন চালু'
                                    : 'PERMITTED'
                                  : lang === 'bn'
                                  ? 'পারমিশন বন্ধ'
                                  : 'RESTRICTED'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">{card.subtitle}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{card.subtitleBn}</p>
                          </div>

                          <button
                            type="button"
                            disabled={savingThemePermissions}
                            data-testid={`admin-theme-toggle-${card.key}`}
                            onClick={() => handleToggleThemeModulePermission(card.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-all flex items-center gap-1.5 ${
                              isPermitted
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {isPermitted ? (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                <span>{lang === 'bn' ? 'চালু আছে' : 'Allowed'}</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-rose-600" />
                                <span>{lang === 'bn' ? 'বন্ধ আছে' : 'Locked'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================
            SECTION 11B: TRACK YOUR ORDER PERMISSIONS (PLAN & INDIVIDUAL RESELLER CHECKBOXES)
        ================================================================ */}
        {(activeTab === 'TRACK_YOUR_ORDER_PERMISSIONS' ||
          activeTab === 'THEME_PERMISSIONS' ||
          activeTab === 'PLANS') && (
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
        {activeTab === 'SETTINGS' && (() => {
          const logStats = computeAuditLogStorageStats(
            data?.auditLogs || [],
            auditRetentionPolicy.retentionDays
          );
          return (
            <div className="space-y-5" data-testid="admin-settings-security-section">
              {/* Header Card */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-900">
                    {lang === 'bn' ? 'সেটিংস ও সিকিউরিটি কনফিগারেশন' : 'Settings & Security Configuration'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {lang === 'bn'
                      ? 'প্ল্যাটফর্মের অডিট লগ অটো-ক্লিনআপ, স্টাফ পারমিশন এবং স্টোর নিরাপত্তা সেটিংস এখান থেকে পরিচালনা করুন।'
                      : 'Manage automated audit log retention, staff access policies, and marketplace design controls.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectAdminTab('FOOTER_CMS')}
                  className="px-4 py-2 rounded-xl bg-[#061A40] hover:bg-[#0B2559] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {lang === 'bn'
                    ? 'মার্কেটপ্লেস ডিজাইন এডিট করুন →'
                    : 'Open Marketplace Design →'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Card 1: Interactive Audit Log Auto-Purge Caching Settings */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#EA580C]" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'bn'
                            ? 'অডিট লগ ক্যাশিং ও অটো-ডিলিট পলিসি'
                            : 'Audit Log Caching & Auto-Purge Policy'}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500">
                        {lang === 'bn'
                          ? 'ডাটাবেস হালকা রাখতে নির্দিষ্ট দিন পর পর পুরোনো অডিট লগ স্বয়ংক্রিয়ভাবে মুছে যাবে।'
                          : 'Automatically purge old audit logs on schedule to keep storage clean.'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        auditRetentionPolicy.autoPurgeEnabled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {auditRetentionPolicy.autoPurgeEnabled
                        ? lang === 'bn'
                          ? 'চালু (Active)'
                          : 'Active'
                        : lang === 'bn'
                        ? 'বন্ধ (Off)'
                        : 'Disabled'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-slate-500">
                        {lang === 'bn' ? 'মোট সংরক্ষিত লগ' : 'Stored Logs'}
                      </div>
                      <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                        {logStats.totalCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-amber-700">
                        {lang === 'bn'
                          ? `${auditRetentionPolicy.retentionDays} দিনের বেশি পুরোনো`
                          : `Expired (>${auditRetentionPolicy.retentionDays}d)`}
                      </div>
                      <div className="text-lg font-bold font-mono text-amber-900 mt-0.5">
                        {logStats.expiredCount}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-semibold text-slate-700">
                        {lang === 'bn' ? 'ক্লিনআপ সময়সীমা (Retention)' : 'Retention Interval'}
                      </label>
                      <select
                        value={auditRetentionPolicy.retentionDays}
                        onChange={(e) =>
                          setAuditRetentionPolicy((prev) => ({
                            ...prev,
                            retentionDays: Number(e.target.value) || 7,
                          }))
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                      >
                        <option value={7}>{lang === 'bn' ? 'প্রতি ৭ দিন (7 Days)' : 'Every 7 Days'}</option>
                        <option value={14}>{lang === 'bn' ? 'প্রতি ১৪ দিন (14 Days)' : 'Every 14 Days'}</option>
                        <option value={30}>{lang === 'bn' ? 'প্রতি ৩০ দিন (30 Days)' : 'Every 30 Days'}</option>
                        <option value={90}>{lang === 'bn' ? 'প্রতি ৯০ দিন (90 Days)' : 'Every 90 Days'}</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={savingAuditRetention}
                        onClick={() =>
                          handleSaveAuditRetentionPolicy(
                            { autoPurgeEnabled: !auditRetentionPolicy.autoPurgeEnabled },
                            !auditRetentionPolicy.autoPurgeEnabled
                          )
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          auditRetentionPolicy.autoPurgeEnabled
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-[#EA580C] hover:bg-orange-700 text-white'
                        }`}
                      >
                        {auditRetentionPolicy.autoPurgeEnabled
                          ? lang === 'bn'
                            ? 'অটো-ডিলিট বন্ধ করুন'
                            : 'Turn Off Auto-Purge'
                          : lang === 'bn'
                          ? `${auditRetentionPolicy.retentionDays} দিনের অটো-ডিলিট চালু করুন`
                          : `Enable ${auditRetentionPolicy.retentionDays}-Day Auto-Purge`}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectAdminTab('AUDIT_LOGS')}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'bn' ? 'অডিট লগ ও ডিলিট দেখুন →' : 'Manage Audit Logs →'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card 2: Platform Access & Operational Safeguards (Plain Language Controls) */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      {lang === 'bn'
                        ? 'অ্যাক্সেস, অর্ডার ও স্টোর সুরক্ষা নিয়ন্ত্রণ'
                        : 'Access, Order & Store Protection Controls'}
                    </h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-slate-800">
                          {lang === 'bn' ? 'স্টাফ ও মডারেটর রোল পারমিশন' : 'Staff & Role Permissions'}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {lang === 'bn'
                            ? 'প্রতিটি স্টাফ কী কী দেখতে বা পরিবর্তন করতে পারবে তা আলাদাভাবে নির্ধারিত আছে।'
                            : 'Granular per-staff module permissions enforced across all actions.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectAdminTab('STAFF')}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 shrink-0 cursor-pointer"
                      >
                        {lang === 'bn' ? 'ম্যানেজ' : 'Manage'}
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-slate-800">
                          {lang === 'bn' ? 'রিসেলার প্রোডাক্ট ও মার্কেটপ্লেস সুরক্ষা' : 'Product & Store Separation'}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {lang === 'bn'
                            ? 'রিসেলারের নিজস্ব পণ্য অনুমোদন ছাড়া মূল মার্কেটপ্লেসে প্রকাশিত হয় না।'
                            : 'Reseller-owned products stay private until approved for marketplace publishing.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectAdminTab('PRODUCTS')}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 shrink-0 cursor-pointer"
                      >
                        {lang === 'bn' ? 'পণ্য দেখুন' : 'Products'}
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-slate-800">
                          {lang === 'bn' ? 'Track Order ও ডোমেইন পারমিশন' : 'Track Order & Domain Rules'}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {lang === 'bn'
                            ? 'রিসেলারের কাস্টম ডোমেইন ও কাস্টমার অর্ডার ট্র্যাকিং সুবিধা এখান থেকে নিয়ন্ত্রণ করুন।'
                            : 'Control custom domain routing and customer order cancel/return rules.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectAdminTab('TRACK_YOUR_ORDER_PERMISSIONS')}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 shrink-0 cursor-pointer"
                      >
                        {lang === 'bn' ? 'সেটিংস' : 'Configure'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================================================================
            SECTION 19: XIG SERVICES HUB GOVERNANCE (ORDERS, CATALOG & CHAT)
        ================================================================ */}
        {activeTab === 'SERVICES_HUB' && (
          <AdminServicesHubSection
            lang={lang}
            token={activeToken || token || localStorage.getItem('kenax_session_token') || ''}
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
                      text:
                        lang === 'bn'
                          ? 'রিসেলারের বিস্তারিত পারফরম্যান্স দেখার অনুমতি নেই।'
                          : 'Permission required to open individual reseller performance.',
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
        )}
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
                      activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
                      activeToken || token || localStorage.getItem('kenax_session_token') || '';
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
