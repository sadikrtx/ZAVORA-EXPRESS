import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ShoppingBag,
  Heart,
  Search,
  SlidersHorizontal,
  Star,
  CheckCircle2,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  User,
  Package,
  MapPin,
  Lock,
  HelpCircle,
  FileText,
  Phone,
  Mail,
  Globe,
  X,
  Scale,
  Tag,
  Clock,
  AlertCircle,
  Printer,
  LogOut,
  LogIn,
  UserPlus,
  KeyRound,
  MessageSquare,
  Tags,
  Copy,
  Check,
  Flame,
  Sparkles,
  Award,
  Percent,
  LayoutDashboard,
  ShieldAlert,
  Store,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ZoomIn,
  Shirt,
  Smartphone,
  Watch,
  Home,
  Footprints,
  Layers,
  Sliders,
  ListChecks,
  ExternalLink,
  RefreshCw,
  Eye,
  ShoppingBasket,
} from 'lucide-react';
import { CustomerSellerChatDrawer } from './CustomerSellerChatDrawer';
import { getRoleToken, setRoleToken, clearRoleToken } from '../utils/roleSession';
import {
  LanguageCode,
  formatBdt,
  formatNumber,
  SanitizedCustomerProduct,
  SanitizedCustomerOrderView,
  DEFAULT_MARKETPLACE_FOOTER_CMS,
  DEFAULT_MARKETPLACE_DESIGN,
  sanitizeMarketplaceFooterCms,
  sanitizeMarketplaceDesign,
  loadMarketplaceDesignLocal,
  resolveProductCardButtonConfig,
  resolveHeroSlideEffectiveConfig,
  sanitizeRichTextHtml,
  getRelatedMarketplaceProducts,
  MarketplaceFooterCmsConfig,
  CategoryDisplayStyle,
  loadCategoryDisplayStyle,
  loadProductStockStatusOverrides,
  resolveProductStockStatusBadge,
  canDeleteCheckoutItem,
  ProductStockAvailabilityStatus,
  computeCatalogPriceBounds,
  hasActiveMarketplaceFilters,
  matchesMarketplaceCategory,
  resolveProductDiscountPercent,
  filterAndSortMarketplaceProducts,
  MarketplaceFilterState,
  MarketplacePriceBracket,
  MarketplaceSortOption,
  normalizeAppRole,
  getRoleBadgeBn,
  BANGLADESH_DISTRICTS,
  deriveCityZoneFromDistrict,
  getOrderStatusLabelBn,
  normalizeBdMobileNumber,
  normalizeOrderStatusKey,
} from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';
import { ZavoraLogo } from './ZavoraLogo';
import {
  loadTrackOrderAdminPolicyLocal,
  loadResellerTrackOrderSettingsLocal,
  resolveEffectiveTrackOrderPermissions,
  isCancelRequestAllowedForStatus,
  isReturnRequestAllowedForStatus,
  sanitizeTrackOrderAdminPolicy,
  sanitizeResellerTrackOrderSettings,
  TrackOrderAdminPermissionPolicy,
  ResellerTrackOrderStoreSettings,
} from '../utils/trackOrderPermissions';

// Official Payment Method Vector Logos
const CodLogo = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="5" width="20" height="14" rx="3" fill="#10B981" />
    <circle cx="12" cy="12" r="3" fill="#FFFFFF" opacity="0.9" />
    <path d="M6 9H7M17 15H18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const BkashLogo = () => (
  <svg className="w-6 h-6 shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="20" fill="#E2136E" />
    <path d="M22 28L48 50L22 72V28Z" fill="white" />
    <path d="M78 28L52 50L78 72V28Z" fill="white" />
    <path d="M50 20L75 42H25L50 20Z" fill="white" />
  </svg>
);

const NagadLogo = () => (
  <svg className="w-6 h-6 shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="20" fill="#F7921E" />
    <circle cx="50" cy="50" r="28" fill="white" />
    <path d="M50 28C37.8 28 28 37.8 28 50C28 62.2 37.8 72 50 72C62.2 72 72 62.2 72 50" stroke="#D12027" strokeWidth="8" strokeLinecap="round" />
  </svg>
);

interface CustomerMarketplaceViewProps {
  lang: LanguageCode;
  onToggleLang: () => void;
  sessionToken?: string | null;
  sessionUser?: any | null;
  initialProductParam?: string | null;
  onProductUrlChange?: (product: { id: number; title?: string } | null) => void;
  onAuthSuccess?: (payload: { token: string; user: any }) => void;
  onLogout?: () => void;
  onNavigateWorkspace?: (
    target: 'SELLER_DASHBOARD' | 'RESELLER_DASHBOARD' | 'SUPER_ADMIN' | 'PLATFORM_HOME'
  ) => void;
}

type CustomerNavSection =
  | 'MARKETPLACE'
  | 'PRODUCT_DETAIL'
  | 'CART'
  | 'WISHLIST'
  | 'COMPARE'
  | 'CHECKOUT'
  | 'MY_ORDERS'
  | 'TRACK_ORDER'
  | 'ACCOUNT_PROFILE'
  | 'SUPPORT_POLICIES';

type PolicySubPage = string;

export interface CartItemState {
  productId: number;
  quantity: number;
  selectedVariant: string;
}

const DISTRICTS_BD = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Gazipur',
  'Narayanganj',
  'Cumilla',
];

export const CustomerMarketplaceView: React.FC<CustomerMarketplaceViewProps> = ({
  lang,
  onToggleLang,
  sessionToken,
  sessionUser,
  initialProductParam,
  onProductUrlChange,
  onAuthSuccess,
  onLogout,
  onNavigateWorkspace,
}) => {
  const [activeSection, setActiveSection] = useState<CustomerNavSection>('MARKETPLACE');
  const [activePolicyPage, setActivePolicyPage] = useState<PolicySubPage>('PRIVACY');
  const [footerCms, setFooterCms] = useState<MarketplaceFooterCmsConfig>(() =>
    loadMarketplaceDesignLocal()
  );
  const [footerCmsLoaded, setFooterCmsLoaded] = useState(false);
  const [brandLoaded, setBrandLoaded] = useState(false);
  const [publicBrand, setPublicBrand] = useState<{
    hotline?: string;
    whatsapp?: string;
    email?: string;
    address?: string;
    facebookUrl?: string;
    youtubeUrl?: string;
    telegramUrl?: string;
  } | null>(null);
  const mpDesign = useMemo(
    () => sanitizeMarketplaceDesign(footerCms.design || DEFAULT_MARKETPLACE_DESIGN),
    [footerCms.design]
  );
  const [activeHeroSlideIdx, setActiveHeroSlideIdx] = useState(0);

  useEffect(() => {
    if (!mpDesign.hero.enabled || !mpDesign.hero.autoSlide) return;
    const activeCount = mpDesign.hero.slides.filter((s) => s.enabled).length;
    if (activeCount <= 1) return;
    const delayMs = Math.max(2, Number(mpDesign.hero.slideDurationSec) || 5) * 1000;
    const timer = window.setInterval(() => {
      setActiveHeroSlideIdx((prev) => (prev + 1) % activeCount);
    }, delayMs);
    return () => window.clearInterval(timer);
  }, [mpDesign.hero.enabled, mpDesign.hero.autoSlide, mpDesign.hero.slideDurationSec, mpDesign.hero.slides]);

  // Catalog & Filters State (persisted across language switches)
  const [products, setProducts] = useState<SanitizedCustomerProduct[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('kenax_recent_searches');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : ['Saree', 'Headphones', 'Tea Set'];
    } catch {
      return ['Saree', 'Headphones', 'Tea Set'];
    }
  });

  const searchContainerRefDesktop = useRef<HTMLDivElement | null>(null);
  const searchContainerRefMobile = useRef<HTMLDivElement | null>(null);

  const addRecentSearch = useCallback((term: string) => {
    if (!term || !term.trim()) return;
    const cleaned = term.trim();
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== cleaned.toLowerCase());
      const next = [cleaned, ...filtered].slice(0, 6);
      try {
        localStorage.setItem('kenax_recent_searches', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('kenax_recent_searches');
    } catch {
      // ignore
    }
  }, []);

  const removeSingleRecentSearch = useCallback((term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((s) => s !== term);
      try {
        localStorage.setItem('kenax_recent_searches', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Popular Trending Keywords
  const popularKeywords = useMemo(
    () => ['Saree', 'Headphones', 'Tea Set', 'Watch', 'Leather Briefcase', 'Kurti', 'Electronics'],
    []
  );

  // Live Predictive Search Matches
  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { products: [], categories: [], phrases: [] };

    const matchedProducts = products
      .filter((p) => {
        const hay = `${p.title} ${p.titleBn || ''} ${p.category} ${p.publicCode} ${p.sku}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);

    const matchedCategories = categories.filter((c) => c.toLowerCase().includes(q)).slice(0, 3);

    const phrases = Array.from(
      new Set(
        products
          .map((p) => (lang === 'bn' && p.titleBn ? p.titleBn : p.title))
          .filter((t) => t.toLowerCase().includes(q))
      )
    ).slice(0, 4);

    return {
      products: matchedProducts,
      categories: matchedCategories,
      phrases,
    };
  }, [products, categories, searchQuery, lang]);

  // Click outside to hide search popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchContainerRefDesktop.current &&
        !searchContainerRefDesktop.current.contains(target) &&
        searchContainerRefMobile.current &&
        !searchContainerRefMobile.current.contains(target)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');
  const [selectedChildCategory, setSelectedChildCategory] = useState<string>('ALL');
  const [priceFilter, setPriceFilter] = useState<MarketplacePriceBracket>('ALL');
  const [minPriceSliderVal, setMinPriceSliderVal] = useState<number>(0);
  const [maxPriceSliderVal, setMaxPriceSliderVal] = useState<number>(15000);
  const [minDiscountFilter, setMinDiscountFilter] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<MarketplaceSortOption>('popular');

  // Dynamic Catalog Price Bounds & Unified Filter/Reset State
  const priceBounds = useMemo(
    () =>
      computeCatalogPriceBounds(
        products,
        mpDesign.filtering.maxPriceLimit || 15000,
        mpDesign.filtering.minPriceLimit || 0
      ),
    [products, mpDesign.filtering.maxPriceLimit, mpDesign.filtering.minPriceLimit]
  );

  const prevPriceBoundsRef = useRef(priceBounds);
  useEffect(() => {
    const prev = prevPriceBoundsRef.current;
    if (prev.minLimit !== priceBounds.minLimit && minPriceSliderVal <= prev.minLimit) {
      setMinPriceSliderVal(priceBounds.minLimit);
    }
    if (prev.maxLimit !== priceBounds.maxLimit && maxPriceSliderVal >= prev.maxLimit) {
      setMaxPriceSliderVal(priceBounds.maxLimit);
    }
    prevPriceBoundsRef.current = priceBounds;
  }, [priceBounds, minPriceSliderVal, maxPriceSliderVal]);

  const currentFilterState: MarketplaceFilterState = useMemo(
    () => ({
      searchQuery,
      selectedCategory,
      selectedSubCategory,
      selectedChildCategory,
      priceFilter,
      minPrice: minPriceSliderVal,
      maxPrice: maxPriceSliderVal,
      minDiscount: minDiscountFilter,
      inStockOnly,
      minRating: minRatingFilter,
      sortBy,
    }),
    [
      searchQuery,
      selectedCategory,
      selectedSubCategory,
      selectedChildCategory,
      priceFilter,
      minPriceSliderVal,
      maxPriceSliderVal,
      minDiscountFilter,
      inStockOnly,
      minRatingFilter,
      sortBy,
    ]
  );

  const hasActiveFilters = useMemo(
    () => hasActiveMarketplaceFilters(currentFilterState, priceBounds),
    [currentFilterState, priceBounds]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count += 1;
    if (selectedCategory !== 'ALL') count += 1;
    if (selectedSubCategory !== 'ALL') count += 1;
    if (selectedChildCategory !== 'ALL') count += 1;
    if (
      priceFilter !== 'ALL' ||
      minPriceSliderVal > priceBounds.minLimit ||
      maxPriceSliderVal < priceBounds.maxLimit
    ) {
      count += 1;
    }
    if (minDiscountFilter > 0) count += 1;
    if (inStockOnly) count += 1;
    if (minRatingFilter > 0) count += 1;
    return count;
  }, [
    searchQuery,
    selectedCategory,
    selectedSubCategory,
    selectedChildCategory,
    priceFilter,
    minPriceSliderVal,
    maxPriceSliderVal,
    priceBounds,
    minDiscountFilter,
    inStockOnly,
    minRatingFilter,
  ]);

  const handleResetAllFilters = useCallback(() => {
    setSearchQuery('');
    setSearchFocused(false);
    setSelectedCategory('ALL');
    setSelectedSubCategory('ALL');
    setSelectedChildCategory('ALL');
    setPriceFilter('ALL');
    setMinPriceSliderVal(priceBounds.minLimit);
    setMaxPriceSliderVal(priceBounds.maxLimit);
    setMinDiscountFilter(0);
    setInStockOnly(false);
    setMinRatingFilter(0);
    setSortBy('popular');
  }, [priceBounds]);

  // Tabbed Curated Showcase & Quick View Modal State
  const [activeCuratedTab, setActiveCuratedTab] = useState<
    'featured' | 'trending' | 'new_arrivals' | 'offers'
  >('featured');
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<SanitizedCustomerProduct | null>(null);
  const [quickViewVariant, setQuickViewVariant] = useState<string>('Standard');
  const [quickViewQty, setQuickViewQty] = useState<number>(1);

  const openQuickView = useCallback((prod: SanitizedCustomerProduct) => {
    setQuickViewProduct(prod);
    setQuickViewVariant(prod.variants?.[0]?.options?.[0] || 'Standard');
    setQuickViewQty(1);
  }, []);

  // Selected Product Detail State & Multi-Level Product Navigation History Stack
  const [selectedProduct, setSelectedProduct] = useState<SanitizedCustomerProduct | null>(null);
  const [productHistoryStack, setProductHistoryStack] = useState<SanitizedCustomerProduct[]>([]);
  const [detailVariant, setDetailVariant] = useState<string>('Standard');
  const [detailQty, setDetailQty] = useState<number>(1);
  const [pdpActiveTab, setPdpActiveTab] = useState<'DESCRIPTION' | 'SPECIFICATIONS' | 'REVIEWS'>('DESCRIPTION');
  const [imageZoomActive, setImageZoomActive] = useState(false);
  const [imageZoomPos, setImageZoomPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [sellerChatOpen, setSellerChatOpen] = useState(false);

  // Cart, Wishlist, and Compare State (zero pre-filled items for new visitors)
  const [cart, setCart] = useState<CartItemState[]>(() => {
    try {
      const saved = localStorage.getItem('kenax_customer_cart');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('kenax_customer_wishlist');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<number[]>([]);

  // Customer Authentication & Account State (Isolated to zavora_session_customer)
  const [customerToken, setCustomerToken] = useState<string | null>(
    () => sessionToken ?? getRoleToken('customer')
  );
  const [customerProfile, setCustomerProfile] = useState<any | null>(sessionUser || null);
  const [customerOrders, setCustomerOrders] = useState<SanitizedCustomerOrderView[]>([]);
  const [customerTickets, setCustomerTickets] = useState<any[]>([]);

  // Auth Modal / Forms
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'LOGIN' | 'REGISTER' | 'RESET'>('LOGIN');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetPhone, setResetPhone] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetStep, setResetStep] = useState<'EMAIL' | 'VERIFY_CODE' | 'NEW_PASSWORD'>('EMAIL');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetDemoCode, setResetDemoCode] = useState<string | null>(null);
  const [authModalMessage, setAuthModalMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    gateUrl?: string;
    gateLabel?: string;
  } | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Checkout State
  const [chkName, setChkName] = useState('');
  const [chkPhone, setChkPhone] = useState('');
  const [chkAltPhone, setChkAltPhone] = useState('');
  const [chkEmail, setChkEmail] = useState('');
  const [chkDistrict, setChkDistrict] = useState('');
  const [chkThanaArea, setChkThanaArea] = useState('');
  const [chkCityZone, setChkCityZone] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'>('INSIDE_DHAKA');
  const [platformDeliveryCharges, setPlatformDeliveryCharges] = useState({
    insideDhakaBdt: 70,
    outsideDhakaBdt: 130,
  });
  const [chkAddress, setChkAddress] = useState('');
  const [chkInstructions, setChkInstructions] = useState('');
  const [chkCoupon, setChkCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [appliedCouponDetails, setAppliedCouponDetails] = useState<any | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [chkPaymentMethod, setChkPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD'>('COD');
  const [chkAdvanceDelivery, setChkAdvanceDelivery] = useState(false);
  const chkIdempKeyRef = useRef<string>('');
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  // bKash / Nagad Mobile Banking Payment Modal State
  const [bkashNagadModalOpen, setBkashNagadModalOpen] = useState(false);
  const [bkashSenderPhone, setBkashSenderPhone] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [copiedBkashPhone, setCopiedBkashPhone] = useState(false);
  const [bkashSubmitting, setBkashSubmitting] = useState(false);

  // Order Tracking & Invoice & Request Modal State
  const [trackOrderInput, setTrackOrderInput] = useState('');
  const [trackPhoneInput, setTrackPhoneInput] = useState('');
  const [trackSearchMode, setTrackSearchMode] = useState<
    'ORDER_ONLY' | 'PHONE_ONLY' | 'ORDER_AND_PHONE'
  >('ORDER_ONLY');
  const [trackedOrderResult, setTrackedOrderResult] = useState<SanitizedCustomerOrderView | null>(
    null
  );
  const [recentTrackableOrders, setRecentTrackableOrders] = useState<SanitizedCustomerOrderView[]>(
    []
  );
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackDeliveryHighlighted, setTrackDeliveryHighlighted] = useState(false);
  const [invoiceModalOrder, setInvoiceModalOrder] = useState<SanitizedCustomerOrderView | null>(
    null
  );
  const [requestModalOrder, setRequestModalOrder] = useState<SanitizedCustomerOrderView | null>(
    null
  );
  const [orderRequestType, setOrderRequestType] = useState<
    'CANCEL_REQUEST' | 'RETURN_REQUEST' | 'REFUND_REQUEST' | 'GENERAL_SUPPORT'
  >('CANCEL_REQUEST');
  const [orderRequestScope, setOrderRequestScope] = useState<'FULL_ORDER' | 'SPECIFIC_ITEMS'>(
    'FULL_ORDER'
  );
  const [selectedRequestItemKeys, setSelectedRequestItemKeys] = useState<string[]>([]);
  const [orderRequestReason, setOrderRequestReason] = useState('');
  const [orderRequestBusy, setOrderRequestBusy] = useState(false);

  // Track Order Permissions (Super Admin + Reseller Store Settings)
  const [trackOrderAdminPolicy, setTrackOrderAdminPolicy] =
    useState<TrackOrderAdminPermissionPolicy>(() => loadTrackOrderAdminPolicyLocal());
  const [resellerTrackOrderSettings, setResellerTrackOrderSettings] =
    useState<ResellerTrackOrderStoreSettings>(() => loadResellerTrackOrderSettingsLocal());

  const refreshTrackOrderPermissions = useCallback(async () => {
    setTrackOrderAdminPolicy(loadTrackOrderAdminPolicyLocal());
    setResellerTrackOrderSettings(loadResellerTrackOrderSettingsLocal());
    try {
      const res = await fetch('/api/public/track-order-permissions');
      if (res.ok) {
        const data = await res.json();
        if (data.adminPolicy) {
          setTrackOrderAdminPolicy(sanitizeTrackOrderAdminPolicy(data.adminPolicy));
        }
        if (data.resellerSettingsMap) {
          const activeSettings =
            data.resellerSettingsMap['reseller_demo_1'] ||
            data.resellerSettingsMap['DEFAULT'] ||
            Object.values(data.resellerSettingsMap)[0];
          if (activeSettings) {
            setResellerTrackOrderSettings(sanitizeResellerTrackOrderSettings(activeSettings));
          }
        }
      }
    } catch {
      // fallback to localStorage
    }
  }, []);

  useEffect(() => {
    refreshTrackOrderPermissions();
    const onPermEvent = () => {
      setTrackOrderAdminPolicy(loadTrackOrderAdminPolicyLocal());
      setResellerTrackOrderSettings(loadResellerTrackOrderSettingsLocal());
    };
    window.addEventListener('zavora-track-order-permissions-updated', onPermEvent);
    window.addEventListener('storage', onPermEvent);
    return () => {
      window.removeEventListener('zavora-track-order-permissions-updated', onPermEvent);
      window.removeEventListener('storage', onPermEvent);
    };
  }, [refreshTrackOrderPermissions]);

  // Category Display Style (Controlled by Super Admin / Store Settings: BOX | CIRCLE | TEXT_ONLY | ICON_ONLY)
  const [categoryDisplayStyle, setCategoryDisplayStyle] = useState<CategoryDisplayStyle>(() =>
    loadCategoryDisplayStyle()
  );
  // Product Stock Status Overrides (IN_STOCK | OUT_OF_STOCK | COMING_SOON)
  const [stockStatusOverrides, setStockStatusOverrides] = useState<
    Record<string, ProductStockAvailabilityStatus>
  >(() => loadProductStockStatusOverrides());
  // Mobile Filter Drawer Toggle
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    const syncDisplayAndStockSettings = () => {
      setCategoryDisplayStyle(loadCategoryDisplayStyle());
      setStockStatusOverrides(loadProductStockStatusOverrides());
      setFooterCms(loadMarketplaceDesignLocal());
    };
    window.addEventListener('zavora-category-style-updated', syncDisplayAndStockSettings);
    window.addEventListener('zavora-product-stock-status-updated', syncDisplayAndStockSettings);
    window.addEventListener('zavora-marketplace-design-updated', syncDisplayAndStockSettings);
    window.addEventListener('storage', syncDisplayAndStockSettings);
    return () => {
      window.removeEventListener('zavora-category-style-updated', syncDisplayAndStockSettings);
      window.removeEventListener('zavora-product-stock-status-updated', syncDisplayAndStockSettings);
      window.removeEventListener('zavora-marketplace-design-updated', syncDisplayAndStockSettings);
      window.removeEventListener('storage', syncDisplayAndStockSettings);
    };
  }, []);

  // Mouse & Touch Drag-to-Scroll Handler for Curated Product Strips
  const dragScrollStateRef = useRef<{
    isDown: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  }>({
    isDown: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false,
  });

  const handleStripMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    dragScrollStateRef.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      startY: e.pageY - el.offsetTop,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
  };

  const handleStripMouseLeaveOrUp = () => {
    dragScrollStateRef.current.isDown = false;
  };

  const handleStripMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragScrollStateRef.current.isDown) return;
    const el = e.currentTarget;
    const x = e.pageX - el.offsetLeft;
    const y = e.pageY - el.offsetTop;
    const walkX = (x - dragScrollStateRef.current.startX) * 1.4;
    const walkY = (y - dragScrollStateRef.current.startY) * 1.2;
    if (Math.abs(walkX) > 5 || Math.abs(walkY) > 5) {
      dragScrollStateRef.current.moved = true;
      e.preventDefault();
      el.scrollLeft = dragScrollStateRef.current.scrollLeft - walkX;
      el.scrollTop = dragScrollStateRef.current.scrollTop - walkY;
    }
  };

  // Address Book & Profile Edit State
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [newAddrLabel, setNewAddrLabel] = useState('Home');
  const [newAddrRecipient, setNewAddrRecipient] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');
  const [newAddrDistrict, setNewAddrDistrict] = useState('');
  const [newAddrZone, setNewAddrZone] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA'>('INSIDE_DHAKA');
  const [newAddrFull, setNewAddrFull] = useState('');

  // Support Ticket Form State
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supOrderNum, setSupOrderNum] = useState('');
  const [supType, setSupType] = useState('GENERAL_SUPPORT');
  const [supSubject, setSupSubject] = useState('');
  const [supMessage, setSupMessage] = useState('');

  // Global Feedback Banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Load White-Label Marketplace Catalog & Footer CMS
  const fetchCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const res = await fetch('/api/customer/marketplace/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(Array.isArray(data.products) ? data.products : []);
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        if (data.footerCms) {
          setFooterCms(sanitizeMarketplaceFooterCms(data.footerCms));
        }
      }
    } catch (e) {
      console.error('Failed to load marketplace catalog:', e);
    } finally {
      setLoadingCatalog(false);
      setFooterCmsLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
    fetch('/api/public/brand')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.brand) setPublicBrand(d.brand);
      })
      .catch(() => {})
      .finally(() => setBrandLoaded(true));
    fetch('/api/public/delivery-charges')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Number(d.insideDhakaBdt) >= 0 && Number(d.outsideDhakaBdt) >= 0) {
          setPlatformDeliveryCharges({
            insideDhakaBdt: Number(d.insideDhakaBdt),
            outsideDhakaBdt: Number(d.outsideDhakaBdt),
          });
        }
      })
      .catch(() => {});
  }, [fetchCatalog]);

  // Direct shareable URL loader: /product/<slug-or-id>
  useEffect(() => {
    if (!initialProductParam) {
      if (activeSection === 'PRODUCT_DETAIL') {
        setActiveSection('MARKETPLACE');
        setSelectedProduct(null);
      }
      return;
    }
    let cancelled = false;
    const loadByParam = async () => {
      try {
        const res = await fetch(
          `/api/customer/marketplace/products/${encodeURIComponent(initialProductParam)}`
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data?.product && !cancelled) {
          setSelectedProduct(data.product);
          setDetailVariant(data.product.variants?.[0]?.options?.[0] || 'Standard');
          setDetailQty(1);
          setPdpActiveTab('DESCRIPTION');
          setImageZoomActive(false);
          setActiveSection('PRODUCT_DETAIL');
        }
      } catch (e) {
        console.error('Load product by URL failed:', e);
      }
    };
    loadByParam();
    return () => {
      cancelled = true;
    };
  }, [initialProductParam]);

  useEffect(() => {
    if (sessionToken !== undefined) {
      setCustomerToken(sessionToken || null);
      if (!sessionToken) {
        setCustomerProfile(null);
        setCustomerOrders([]);
        setCustomerTickets([]);
      }
    }
  }, [sessionToken]);

  useEffect(() => {
    if (sessionUser !== undefined) {
      setCustomerProfile((prev: any) => sessionUser || prev);
      if (!sessionUser && !sessionToken) {
        setCustomerProfile(null);
      }
    }
  }, [sessionUser, sessionToken]);

  // Load Authenticated Customer Account
  const fetchCustomerMe = useCallback(async (tok: string) => {
    try {
      const res = await fetch('/api/customer/me', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCustomerProfile(data.customer);
        setCustomerOrders(data.orders || []);
        setCustomerTickets(data.supportTickets || []);
        setProfileFullName(data.customer.fullName || '');
        setProfilePhone(data.customer.phone || '');
        setProfileAddress(data.customer.address || '');
        // Pre-populate checkout fields if empty
        setChkName((prev) => prev || data.customer.fullName || '');
        setChkPhone((prev) => prev || data.customer.phone || '');
        setChkEmail((prev) => prev || data.customer.email || '');
        setChkAddress((prev) => prev || data.customer.address || '');
        if (Array.isArray(data.customer.wishlist) && data.customer.wishlist.length > 0) {
          setWishlist(data.customer.wishlist);
        }
      } else if (res.status === 401 || res.status === 403) {
        clearRoleToken('customer');
        setCustomerToken(null);
        setCustomerProfile(null);
      }
    } catch {
      // ignore network error
    }
  }, []);

  useEffect(() => {
    if (customerToken) {
      fetchCustomerMe(customerToken);
    }
  }, [customerToken, fetchCustomerMe]);

  // Persist Cart & Wishlist to localStorage and sync to backend when authenticated
  const syncCustomerStateToServer = useCallback(
    async (nextWishlist: number[], nextCart: CartItemState[]) => {
      localStorage.setItem('kenax_customer_wishlist', JSON.stringify(nextWishlist));
      localStorage.setItem('kenax_customer_cart', JSON.stringify(nextCart));
      if (customerToken) {
        try {
          await fetch('/api/customer/sync-state', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ wishlist: nextWishlist, cart: nextCart }),
          });
        } catch {
          // ignore
        }
      }
    },
    [customerToken]
  );

  // 3-Level Category Hierarchy (Main Category with Icon -> Sub-Category -> Child Category)
  const categoryTree = useMemo(
    () => [
      {
        id: 'Apparel',
        labelEn: 'All Fashion',
        labelBn: 'অল ফ্যাশন ও পোশাক',
        icon: Shirt,
        badgeColor: 'bg-rose-50 text-rose-600 border-rose-200',
        subCategories: [
          {
            id: 'womens-fashion',
            labelEn: "Women's Fashion",
            labelBn: 'নারীদের ফ্যাশন',
            keywords: ['saree', 'kurti', 'jamdani', 'silk', 'women', 'শাড়ি', 'কুর্তি'],
            childCategories: [
              { id: 'jamdani-saree', labelEn: 'Jamdani & Silk Saree', labelBn: 'জামদানি ও সিল্ক শাড়ি', keyword: 'saree' },
              { id: 'designer-kurti', labelEn: 'Embroidered Kurti', labelBn: 'এমব্রয়ডারি কুর্তি', keyword: 'kurti' },
              { id: 'festive-salwar', labelEn: 'Festive Three-Piece', labelBn: 'ফেস্টিভ থ্রি-পিস', keyword: 'embroidered' },
            ],
          },
          {
            id: 'mens-fashion',
            labelEn: "Men's Fashion",
            labelBn: 'পুরুষদের ফ্যাশন',
            keywords: ['panjabi', 'shirt', 'polo', 'men', 'পাঞ্জাবি', 'শার্ট'],
            childCategories: [
              { id: 'premium-panjabi', labelEn: 'Royal Cotton Panjabi', labelBn: 'প্রিমিয়াম কটন পাঞ্জাবি', keyword: 'cotton' },
              { id: 'casual-shirt', labelEn: 'Casual & Formal Shirt', labelBn: 'ক্যাজুয়াল ও ফরমাল শার্ট', keyword: 'linen' },
              { id: 'ethnic-vest', labelEn: 'Ethnic & Festive Wear', labelBn: 'এথনিক ও ফেস্টিভ কালেকশন', keyword: 'handloom' },
            ],
          },
          {
            id: 'traditional-handloom',
            labelEn: 'Traditional Handloom',
            labelBn: 'ঐতিহ্যবাহী তাঁত ও হ্যান্ডলুম',
            keywords: ['handloom', 'dhakai', 'muslin', 'তাঁত', 'মসলিন'],
            childCategories: [
              { id: 'dhakai-jamdani', labelEn: 'Dhakai Jamdani', labelBn: 'ঢাকাই জামদানি', keyword: 'jamdani' },
              { id: 'handloom-cotton', labelEn: 'Handloom Cotton', labelBn: 'হ্যান্ডলুম কটন', keyword: 'cotton' },
            ],
          },
        ],
      },
      {
        id: 'Electronics',
        labelEn: 'Electronics & Gadgets',
        labelBn: 'ইলেকট্রনিক্স ও গ্যাজেট',
        icon: Smartphone,
        badgeColor: 'bg-sky-50 text-sky-600 border-sky-200',
        subCategories: [
          {
            id: 'audio-gear',
            labelEn: 'Headphones & Audio',
            labelBn: 'হেডফোন ও অডিও গিয়ার',
            keywords: ['headphone', 'wireless', 'anc', 'audio', 'হেডফোন'],
            childCategories: [
              { id: 'anc-headphones', labelEn: 'ANC Over-Ear Headphones', labelBn: 'নয়েজ ক্যান্সেলিং হেডফোন', keyword: 'headphone' },
              { id: 'tws-earbuds', labelEn: 'True Wireless Earbuds', labelBn: 'ওয়্যারলেস ইয়ারবাডস', keyword: 'wireless' },
            ],
          },
          {
            id: 'smart-devices',
            labelEn: 'Smart Accessories',
            labelBn: 'স্মার্ট অ্যাক্সেসরিজ',
            keywords: ['smart', 'bluetooth', 'charger', 'power'],
            childCategories: [
              { id: 'bluetooth-5', labelEn: 'Bluetooth 5.3 Gear', labelBn: 'ব্লুটুথ ৫.৩ ডিভাইস', keyword: 'bluetooth' },
            ],
          },
        ],
      },
      {
        id: 'Accessories',
        labelEn: 'Bags, Watches & Leather',
        labelBn: 'ব্যাগ, ঘড়ি ও লেদার সামগ্রী',
        icon: Watch,
        badgeColor: 'bg-amber-50 text-amber-600 border-amber-200',
        subCategories: [
          {
            id: 'leather-bags',
            labelEn: 'Executive Leather Bags',
            labelBn: 'এক্সিকিউটিভ লেদার ব্যাগ',
            keywords: ['leather', 'briefcase', 'bag', 'messenger', 'ব্রিফকেস'],
            childCategories: [
              { id: 'laptop-briefcase', labelEn: 'Laptop Briefcase', labelBn: 'ল্যাপটপ ব্রিফকেস', keyword: 'briefcase' },
              { id: 'crossbody-bag', labelEn: 'Crossbody & Office Bag', labelBn: 'অফিস ও মেসেঞ্জার ব্যাগ', keyword: 'leather' },
            ],
          },
          {
            id: 'luxury-watches',
            labelEn: 'Chronograph Watches',
            labelBn: 'ক্রোনোগ্রাফ ও প্রিমিয়াম ঘড়ি',
            keywords: ['watch', 'chronograph', 'strap', 'ঘড়ি'],
            childCategories: [
              { id: 'steel-watch', labelEn: 'Stainless Steel Watch', labelBn: 'স্টেইনলেস স্টিল ঘড়ি', keyword: 'watch' },
            ],
          },
        ],
      },
      {
        id: 'Footwear',
        labelEn: 'Footwear & Sneakers',
        labelBn: 'জুতা ও স্নিকার্স',
        icon: Footprints,
        badgeColor: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        subCategories: [
          {
            id: 'running-sneakers',
            labelEn: 'Running & Sports Shoes',
            labelBn: 'রানিং ও স্পোর্টস স্নিকার্স',
            keywords: ['sneaker', 'running', 'shoe', 'mesh', 'স্নিকার্স'],
            childCategories: [
              { id: 'knit-sneakers', labelEn: 'Breathable Knit Sneakers', labelBn: 'ব্রিদেবল নিট স্নিকার্স', keyword: 'sneaker' },
              { id: 'casual-loafers', labelEn: 'Casual & Formal Loafers', labelBn: 'ক্যাজুয়াল ও ফরমাল লোফার', keyword: 'footwear' },
            ],
          },
        ],
      },
      {
        id: 'Home & Living',
        labelEn: 'Home & Dining Decor',
        labelBn: 'হোম ও ডাইনিং ডেকোর',
        icon: Home,
        badgeColor: 'bg-purple-50 text-purple-600 border-purple-200',
        subCategories: [
          {
            id: 'ceramic-tableware',
            labelEn: 'Ceramic & Dining Sets',
            labelBn: 'সিরামিক ও ডাইনিং সেট',
            keywords: ['ceramic', 'tea', 'dining', 'cup', 'সিরামিক', 'টি সেট'],
            childCategories: [
              { id: 'tea-set', labelEn: 'Artisan Tea Sets', labelBn: 'আর্টিজান টি সেট', keyword: 'tea' },
              { id: 'home-decor', labelEn: 'Handcrafted Decor', labelBn: 'হ্যান্ডক্রাফটেড হোম ডেকোর', keyword: 'ceramic' },
            ],
          },
        ],
      },
      {
        id: 'Food & Grocery',
        labelEn: 'Food & Grocery',
        labelBn: 'ফুড ও গ্রোসারি',
        icon: ShoppingBasket,
        badgeColor: 'bg-lime-50 text-lime-700 border-lime-200',
        subCategories: [
          {
            id: 'organic-pantry',
            labelEn: 'Organic & Special Offers',
            labelBn: 'অর্গানিক ও স্পেশাল আইটেম',
            keywords: ['food', 'grocery', 'organic', 'special', 'offer', 'honey'],
            childCategories: [
              { id: 'special-deals-pantry', labelEn: 'Flash Pantry Deals', labelBn: 'স্পেশাল ডিল', keyword: 'offer' },
            ],
          },
        ],
      },
    ],
    []
  );

  const activeCategoryNode = useMemo(
    () => categoryTree.find((c) => c.id.toLowerCase() === selectedCategory.toLowerCase()) || null,
    [categoryTree, selectedCategory]
  );

  const activeSubCategoryNode = useMemo(
    () =>
      activeCategoryNode?.subCategories.find((s) => s.id === selectedSubCategory) || null,
    [activeCategoryNode, selectedSubCategory]
  );

  const categoryProductCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: products.length };
    for (const node of categoryTree) {
      counts[node.id] = products.filter((p) =>
        matchesMarketplaceCategory(p.category, node.id)
      ).length;
    }
    return counts;
  }, [products, categoryTree]);

  // Filtered & Sorted Products (Unified Pure Engine)
  const filteredProducts = useMemo(
    () =>
      filterAndSortMarketplaceProducts(
        products,
        currentFilterState,
        categoryTree,
        stockStatusOverrides
      ),
    [products, currentFilterState, categoryTree, stockStatusOverrides]
  );

  // Cart Enriched Items & Totals
  const enrichedCart = useMemo(() => {
    return cart
      .map((c) => {
        const prod = products.find((p) => p.id === c.productId);
        if (!prod) return null;
        return {
          ...c,
          product: prod,
          lineTotalBdt: prod.sellingPriceBdt * c.quantity,
        };
      })
      .filter(Boolean) as {
      productId: number;
      quantity: number;
      selectedVariant: string;
      product: SanitizedCustomerProduct;
      lineTotalBdt: number;
    }[];
  }, [cart, products]);

  const cartSubtotalBdt = useMemo(
    () => enrichedCart.reduce((acc, item) => acc + item.lineTotalBdt, 0),
    [enrichedCart]
  );

  const cartDiscountBdt = useMemo(() => {
    if (!appliedCoupon || !appliedCouponDetails?.isValid) return 0;
    return Math.max(0, Number(appliedCouponDetails?.discountBdt || 0));
  }, [appliedCoupon, appliedCouponDetails]);

  const perParcelDeliveryFeeBdt = useMemo(() => {
    if (!chkDistrict) return 0;
    const zone = deriveCityZoneFromDistrict(chkDistrict);
    return zone === 'INSIDE_DHAKA'
      ? platformDeliveryCharges.insideDhakaBdt
      : platformDeliveryCharges.outsideDhakaBdt;
  }, [chkDistrict, platformDeliveryCharges]);

  const cartParcelGroups = useMemo(() => {
    const groups = new Map<string, { groupKey: string; label: string; items: typeof enrichedCart; subtotalBdt: number; deliveryFeeBdt: number }>();
    for (const item of enrichedCart) {
      const gKey = String((item.product as any).parcelGroup || 'G1');
      if (!groups.has(gKey)) {
        const idx = groups.size + 1;
        groups.set(gKey, {
          groupKey: gKey,
          label: lang === 'bn' ? `পার্সেল ${idx}` : `Parcel ${idx}`,
          items: [],
          subtotalBdt: 0,
          deliveryFeeBdt: 0,
        });
      }
      const g = groups.get(gKey)!;
      g.items.push(item);
      g.subtotalBdt += item.lineTotalBdt;
    }
    const list = Array.from(groups.values());
    const freeShip = Boolean(appliedCouponDetails?.isFreeShipping || appliedCouponDetails?.freeShipping);
    for (const g of list) {
      g.deliveryFeeBdt = freeShip ? 0 : perParcelDeliveryFeeBdt;
    }
    return list;
  }, [enrichedCart, appliedCouponDetails, perParcelDeliveryFeeBdt, lang]);

  const cartDeliveryFeeBdt = useMemo(() => {
    if (enrichedCart.length === 0) return 0;
    if (appliedCouponDetails?.isFreeShipping || appliedCouponDetails?.freeShipping) return 0;
    return cartParcelGroups.reduce((sum, g) => sum + g.deliveryFeeBdt, 0);
  }, [enrichedCart.length, appliedCouponDetails, cartParcelGroups]);

  const handleApplyCouponInCheckout = async () => {
    if (!chkCoupon.trim()) {
      setCouponFeedback({
        type: 'error',
        text: lang === 'bn' ? 'দয়া করে কুপন কোড প্রবেশ করান।' : 'Please enter a coupon code.',
      });
      return;
    }

    try {
      const res = await fetch('/api/customer/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          couponCode: chkCoupon.trim(),
          subtotalBdt: cartSubtotalBdt,
          shippingChargeBdt: cartDeliveryFeeBdt || perParcelDeliveryFeeBdt,
        }),
      });

      const data = await res.json();
      if (res.ok && data.isValid) {
        setAppliedCoupon(data.coupon?.code || chkCoupon.trim().toUpperCase());
        setAppliedCouponDetails(data);
        setCouponFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `কুপন কোড "${data.coupon?.code || chkCoupon.trim().toUpperCase()}" সফলভাবে যুক্ত হয়েছে!`
              : `Coupon code "${data.coupon?.code || chkCoupon.trim().toUpperCase()}" applied successfully!`,
        });
      } else {
        setAppliedCoupon(null);
        setAppliedCouponDetails(null);
        setCouponFeedback({
          type: 'error',
          text: data?.errorBn || data?.error || 'এই কুপন কোডটি সঠিক নয়।',
        });
      }
    } catch {
      setAppliedCoupon(null);
      setAppliedCouponDetails(null);
      setCouponFeedback({
        type: 'error',
        text: lang === 'bn' ? 'কুপন যাচাই করা যায়নি। আবার চেষ্টা করুন।' : 'Could not validate coupon right now.',
      });
    }
  };

  const cartTotalPayableBdt = Math.max(
    0,
    cartSubtotalBdt - cartDiscountBdt + cartDeliveryFeeBdt
  );

  // Cart Actions
  const handleAddToCart = (
    product: SanitizedCustomerProduct,
    qty = 1,
    variant = 'Standard',
    openCheckout = false
  ) => {
    if (!product.inStock || product.stockQuantity < 1) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
            : 'Sorry, this product is currently out of stock.',
      });
      return;
    }

    const defaultVar =
      variant !== 'Standard'
        ? variant
        : product.variants?.[0]?.options?.[0] || 'Standard';

    const existingIdx = cart.findIndex(
      (c) => c.productId === product.id && c.selectedVariant === defaultVar
    );

    let nextCart: CartItemState[];
    if (existingIdx >= 0) {
      const updatedQty = Math.min(
        product.stockQuantity,
        cart[existingIdx].quantity + qty
      );
      nextCart = cart.map((c, idx) =>
        idx === existingIdx ? { ...c, quantity: updatedQty } : c
      );
    } else {
      nextCart = [
        ...cart,
        {
          productId: product.id,
          quantity: Math.min(product.stockQuantity, qty),
          selectedVariant: defaultVar,
        },
      ];
    }

    setCart(nextCart);
    syncCustomerStateToServer(wishlist, nextCart);

    if (openCheckout) {
      setConfirmedOrder(null);
      setActiveSection('CHECKOUT');
    } else {
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? `"${product.titleBn || product.title}" শপিং ব্যাগে যোগ করা হয়েছে।`
            : `"${product.title}" added to your shopping bag.`,
      });
    }
  };

  const handleUpdateCartQty = (productId: number, variant: string, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    const maxStock = prod ? prod.stockQuantity : 99;

    const nextCart = cart
      .map((c) => {
        if (c.productId === productId && c.selectedVariant === variant) {
          const nextQ = c.quantity + delta;
          if (nextQ < 1) return null;
          return { ...c, quantity: Math.min(maxStock, nextQ) };
        }
        return c;
      })
      .filter(Boolean) as CartItemState[];

    setCart(nextCart);
    syncCustomerStateToServer(wishlist, nextCart);
  };

  const handleRemoveFromCart = (productId: number, variant: string) => {
    const nextCart = cart.filter(
      (c) => !(c.productId === productId && c.selectedVariant === variant)
    );
    setCart(nextCart);
    syncCustomerStateToServer(wishlist, nextCart);
  };

  const handleToggleWishlist = (productId: number) => {
    const exists = wishlist.includes(productId);
    const nextWishlist = exists
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];
    setWishlist(nextWishlist);
    syncCustomerStateToServer(nextWishlist, cart);
    setFeedback({
      type: 'success',
      text: exists
        ? lang === 'bn'
          ? 'উইশলিস্ট থেকে সরানো হয়েছে।'
          : 'Removed from your wishlist.'
        : lang === 'bn'
        ? 'উইশলিস্টে সংরক্ষিত হয়েছে।'
        : 'Saved to your wishlist.',
    });
  };

  const handleToggleCompare = (productId: number) => {
    if (compareIds.includes(productId)) {
      setCompareIds(compareIds.filter((id) => id !== productId));
    } else {
      if (compareIds.length >= 4) {
        setFeedback({
          type: 'error',
          text:
            lang === 'bn'
              ? 'একসাথে সর্বোচ্চ ৪টি পণ্যের তুলনা করা যায়।'
              : 'You can compare up to 4 products at a time.',
        });
        return;
      }
      setCompareIds([...compareIds, productId]);
    }
  };

  const openProductDetail = (prod: SanitizedCustomerProduct, fromHistoryBack = false) => {
    if (!fromHistoryBack) {
      if (activeSection === 'PRODUCT_DETAIL' && selectedProduct && selectedProduct.id !== prod.id) {
        setProductHistoryStack((prev) => [...prev, selectedProduct]);
      } else if (activeSection !== 'PRODUCT_DETAIL') {
        setProductHistoryStack([]);
      }
    }
    setSelectedProduct(prod);
    setDetailVariant(prod.variants?.[0]?.options?.[0] || 'Standard');
    setDetailQty(1);
    setPdpActiveTab('DESCRIPTION');
    setImageZoomActive(false);
    setActiveSection('PRODUCT_DETAIL');
    if (!fromHistoryBack && onProductUrlChange) {
      onProductUrlChange({ id: prod.id, title: prod.title });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProductDetailBack = () => {
    if (productHistoryStack.length > 0) {
      const previousProduct = productHistoryStack[productHistoryStack.length - 1];
      setProductHistoryStack((prev) => prev.slice(0, -1));
      setSelectedProduct(previousProduct);
      setDetailVariant(previousProduct.variants?.[0]?.options?.[0] || 'Standard');
      setDetailQty(1);
      setPdpActiveTab('DESCRIPTION');
      setImageZoomActive(false);
      if (onProductUrlChange) {
        onProductUrlChange({ id: previousProduct.id, title: previousProduct.title });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setActiveSection('MARKETPLACE');
      setSelectedProduct(null);
      if (onProductUrlChange) {
        onProductUrlChange(null);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const relatedProductsForDetail = useMemo(
    () => getRelatedMarketplaceProducts(products, selectedProduct, 8),
    [products, selectedProduct]
  );

  const openPolicyPageFromFooter = (policyId: string) => {
    setActivePolicyPage(policyId);
    setActiveSection('SUPPORT_POLICIES');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit Product Review
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setReviewSubmitting(true);
    try {
      const res = await fetch(
        `/api/customer/marketplace/products/${selectedProduct.id}/reviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reviewerName: reviewName || customerProfile?.fullName || 'Verified Buyer',
            rating: reviewRating,
            commentEn: reviewComment,
            commentBn: reviewComment,
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.product) {
        setSelectedProduct(data.product);
        setProducts((prev) =>
          prev.map((p) => (p.id === data.product.id ? data.product : p))
        );
        setReviewComment('');
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? 'আপনার রিভিউ সফলভাবে প্রকাশিত হয়েছে!'
              : 'Your verified product review has been published!',
        });
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Confirm bKash / Nagad Mobile Banking Order
  const handleConfirmBkashNagadOrder = async () => {
    if (enrichedCart.length === 0) return;
    const cleanPhone = chkPhone.replace(/\D/g, '').slice(0, 11);
    const cleanSenderPhone = bkashSenderPhone.replace(/\D/g, '').slice(0, 11);

    if (!/^01[3-9]\d{8}$/.test(cleanSenderPhone)) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'প্রেরকের মোবাইল নম্বর অবশ্যই ১১ ডিজিট এবং 013-019 দিয়ে শুরু হতে হবে।'
            : 'Sender phone number must be valid 11 digits starting with 013-019.',
      });
      return;
    }

    if (!bkashTrxId.trim()) {
      setFeedback({
        type: 'error',
        text: lang === 'bn' ? 'দয়া করে ট্রানজ্যাকশন আইডি (TrxID) দিন।' : 'Please enter the Transaction ID (TrxID).',
      });
      return;
    }

    setBkashSubmitting(true);
    setFeedback(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      if (!chkIdempKeyRef.current) {
        chkIdempKeyRef.current = `mkt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      }
      const derivedZone = deriveCityZoneFromDistrict(chkDistrict);
      const res = await fetch('/api/customer/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: chkName,
          customerPhone: cleanPhone,
          altCustomerPhone: '',
          customerEmail: chkEmail,
          shippingAddress: chkAddress,
          district: chkDistrict,
          thanaArea: chkThanaArea,
          cityZone: derivedZone,
          deliveryInstructions: chkInstructions,
          paymentMethod: chkPaymentMethod,
          advanceDeliverySelected: chkAdvanceDelivery,
          senderPhone: cleanSenderPhone,
          transactionId: bkashTrxId.trim(),
          couponCode: appliedCoupon,
          idempotencyKey: chkIdempKeyRef.current,
          items: enrichedCart.map((c) => ({
            productId: c.productId,
            quantity: c.quantity,
            selectedVariant: c.selectedVariant,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text:
            (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
            'Order could not be completed.',
        });
      } else {
        chkIdempKeyRef.current = '';
        setBkashNagadModalOpen(false);
        setConfirmedOrder(data.order);
        setCart([]);
        localStorage.setItem('kenax_customer_cart', '[]');
        fetchCatalog();
        if (customerToken) {
          fetchCustomerMe(customerToken);
        }
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `আপনার পেমেন্ট যুক্ত অর্ডার সফলভাবে সম্পন্ন হয়েছে! অর্ডার নম্বর: ${data.order.orderNumber}`
              : `Order confirmed with payment details! Order Number: ${data.order.orderNumber}`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error during checkout.' });
    } finally {
      setBkashSubmitting(false);
    }
  };

  // Submit Unified White-Label Checkout
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enrichedCart.length === 0) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'আপনার কার্ট খালি। অর্ডার করার আগে অন্তত একটি পণ্য যোগ করুন।'
            : 'Your cart is empty. Please add at least one product before placing an order.',
      });
      return;
    }

    if (!chkDistrict) {
      setFeedback({
        type: 'error',
        text: lang === 'bn' ? 'অনুগ্রহ করে জেলা নির্বাচন করুন।' : 'Please select your district.',
      });
      return;
    }

    if (!chkName.trim()) {
      setFeedback({
        type: 'error',
        text: lang === 'bn' ? 'দয়া করে আপনার নাম প্রদান করুন।' : 'Please enter your full name.',
      });
      return;
    }

    const cleanPhone = chkPhone.replace(/\D/g, '').slice(0, 11);
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে সঠিক মোবাইল নম্বর প্রদান করুন (০১৩-০১৯ দিয়ে শুরু হতে হবে)।'
            : 'Please enter a valid mobile number starting with 013-019.',
      });
      return;
    }

    if (!chkAddress.trim()) {
      setFeedback({
        type: 'error',
        text: lang === 'bn' ? 'দয়া করে আপনার সম্পূর্ণ ডেলিভারি ঠিকানা দিন।' : 'Please enter your delivery address.',
      });
      return;
    }

    // If bKash or Nagad, open mobile banking payment modal
    if (chkPaymentMethod === 'BKASH' || chkPaymentMethod === 'NAGAD') {
      setBkashSenderPhone(cleanPhone);
      setBkashTrxId('');
      setBkashNagadModalOpen(true);
      return;
    }

    // Cash on Delivery (COD) proceeds directly
    setCheckoutSubmitting(true);
    setFeedback(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }
      if (!chkIdempKeyRef.current) {
        chkIdempKeyRef.current = `mkt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      }
      const derivedZone = deriveCityZoneFromDistrict(chkDistrict);

      const res = await fetch('/api/customer/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: chkName,
          customerPhone: cleanPhone,
          altCustomerPhone: '',
          customerEmail: chkEmail,
          shippingAddress: chkAddress,
          district: chkDistrict,
          thanaArea: chkThanaArea,
          cityZone: derivedZone,
          deliveryInstructions: chkInstructions,
          paymentMethod: 'COD',
          advanceDeliverySelected: chkAdvanceDelivery,
          couponCode: appliedCoupon,
          idempotencyKey: chkIdempKeyRef.current,
          items: enrichedCart.map((c) => ({
            productId: c.productId,
            quantity: c.quantity,
            selectedVariant: c.selectedVariant,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text:
            (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
            'Order could not be completed.',
        });
      } else {
        chkIdempKeyRef.current = '';
        setConfirmedOrder(data.order);
        setCart([]);
        localStorage.setItem('kenax_customer_cart', '[]');
        fetchCatalog();
        if (customerToken) {
          fetchCustomerMe(customerToken);
        }
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `ক্যাশ অন ডেলিভারি অর্ডারটি সফলভাবে সম্পন্ন হয়েছে! অর্ডার নম্বর: ${data.order.orderNumber}`
              : `COD Order confirmed! Order Number: ${data.order.orderNumber}`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error during checkout.' });
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  // Track Order Handler (Strictly Requires BOTH Order Number and 11-digit Mobile Number)
  const handleTrackOrder = useCallback(
    async (
      e?: React.FormEvent,
      overrideOrderNumber?: string,
      silent?: boolean,
      _preserveQuickSelectList?: boolean
    ) => {
      if (e) e.preventDefault();
      if (!silent) setFeedback(null);

      const rawOrderInput = (overrideOrderNumber ?? trackOrderInput).trim();
      const rawPhoneInput = trackPhoneInput.trim();
      const normalizedPhone = normalizeBdMobileNumber(rawPhoneInput);

      if (
        !rawOrderInput ||
        rawOrderInput.toUpperCase() === 'LATEST' ||
        rawOrderInput.toUpperCase() === 'PHONE_ONLY' ||
        !normalizedPhone
      ) {
        if (!silent) {
          setTrackedOrderResult(null);
          setRecentTrackableOrders([]);
          setFeedback({
            type: 'error',
            text:
              lang === 'bn'
                ? 'অর্ডার ট্র্যাক করতে অর্ডার নম্বর এবং ১১ ডিজিটের মোবাইল নম্বর দুটোই দিন।'
                : 'Please enter both your Order Number and 11-digit Mobile Number to track.',
          });
        }
        return;
      }

      setTrackLoading(true);
      try {
        const params = new URLSearchParams({
          orderNumber: rawOrderInput,
          phone: normalizedPhone,
        });

        const res = await fetch(`/api/customer/orders/track?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          if (!silent) {
            setTrackedOrderResult(null);
            setRecentTrackableOrders([]);
            setFeedback({
              type: 'error',
              text:
                (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
                'অর্ডার নম্বর বা মোবাইল নম্বর সঠিক নয়।',
            });
          }
        } else {
          setTrackSearchMode('ORDER_AND_PHONE');
          if (data.order) {
            setTrackedOrderResult(data.order);
            if (overrideOrderNumber && overrideOrderNumber !== 'LATEST') {
              setTrackOrderInput(data.order.orderNumber);
            }
          }
          setRecentTrackableOrders([]);
        }
      } catch {
        if (!silent) {
          setFeedback({ type: 'error', text: 'অর্ডার স্ট্যাটাস খুঁজে পাওয়া যায়নি।' });
        }
      } finally {
        setTrackLoading(false);
      }
    },
    [trackOrderInput, trackPhoneInput, lang]
  );

  // Sync permissions when visiting Track Order / My Orders (never auto-fetch 'LATEST')
  useEffect(() => {
    if (activeSection === 'TRACK_ORDER' || activeSection === 'MY_ORDERS') {
      refreshTrackOrderPermissions();
    }
  }, [activeSection]);

  // Customer Login / Register / Reset Handlers
  const handleCustomerLogin = async (emailToUse: string, passwordToUse: string) => {
    setAuthBusy(true);
    setFeedback(null);
    setAuthModalMessage(null);
    try {
      const res = await fetch('/api/customer/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse, password: passwordToUse }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error || 'Customer sign-in failed.';
        setAuthModalMessage({
          type: 'error',
          text: errMsg,
          gateUrl: data?.gateUrl,
          gateLabel: data?.gateLabel,
        });
        setFeedback({ type: 'error', text: errMsg });
      } else {
        setRoleToken('customer', data.token);
        setCustomerToken(data.token);
        setCustomerProfile(data.customer);
        onAuthSuccess?.({ token: data.token, user: data.customer });
        setAuthModalOpen(false);
        setAuthModalMessage(null);
        fetchCustomerMe(data.token);
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `স্বাগতম, ${data.customer.fullName}!`
              : `Welcome back, ${data.customer.fullName}!`,
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setFeedback(null);
    setAuthModalMessage(null);
    try {
      const res = await fetch('/api/customer/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          phone: regPhone,
          address: regAddress,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error || 'Registration failed.';
        setAuthModalMessage({ type: 'error', text: errMsg });
        setFeedback({ type: 'error', text: errMsg });
      } else {
        setRoleToken('customer', data.token);
        localStorage.setItem('zavora_last_registration', String(Date.now()));
        try {
          const bc = new BroadcastChannel('zavora_registration_channel');
          bc.postMessage({ type: 'NEW_USER_REGISTERED', customer: data.customer, timestamp: Date.now() });
          bc.close();
        } catch {}
        setCustomerToken(data.token);
        setCustomerProfile(data.customer);
        onAuthSuccess?.({ token: data.token, user: data.customer });
        setAuthModalOpen(false);
        setAuthModalMessage(null);
        fetchCustomerMe(data.token);
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `অভিনন্দন ${data.customer.fullName}! ZAVORA Express-এ আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।`
              : `Welcome to ZAVORA Express, ${data.customer.fullName}! Your account is now active.`,
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOpenForgotPassword = () => {
    const prefilled = loginEmail.trim() || customerProfile?.email || '';
    if (prefilled) {
      setResetEmail(prefilled);
    }
    setResetStep('EMAIL');
    setResetOtpCode('');
    setResetDemoCode(null);
    setResetNewPassword('');
    setResetConfirmPassword('');
    setAuthModalMessage(null);
    setAuthTab('RESET');
  };

  const handleSendResetVerificationCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setAuthBusy(true);
    setAuthModalMessage(null);
    try {
      const res = await fetch('/api/customer/auth/send-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
          'Failed to send verification code.';
        setAuthModalMessage({ type: 'error', text: errMsg });
      } else {
        setResetDemoCode(null);
        setResetStep('VERIFY_CODE');
        setAuthModalMessage({
          type: 'info',
          text:
            lang === 'bn'
              ? data.messageBn || data.message
              : data.message || 'Verification code sent to your email.',
        });
      }
    } catch {
      setAuthModalMessage({
        type: 'error',
        text:
          lang === 'bn'
            ? 'সার্ভারের সাথে সংযোগ করা যায়নি।'
            : 'Network error while sending verification code.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOtpCode.trim()) return;
    setAuthBusy(true);
    setAuthModalMessage(null);
    try {
      const res = await fetch('/api/customer/auth/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail.trim(),
          code: resetOtpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
          'Invalid verification code.';
        setAuthModalMessage({ type: 'error', text: errMsg });
      } else {
        setResetStep('NEW_PASSWORD');
        setAuthModalMessage({
          type: 'success',
          text:
            lang === 'bn'
              ? data.messageBn || 'ভেরিফিকেশন কোড যাচাই সফল হয়েছে! এখন নতুন পাসওয়ার্ড দিন।'
              : data.message || 'Code verified! Enter your new password below.',
        });
      }
    } catch {
      setAuthModalMessage({
        type: 'error',
        text:
          lang === 'bn'
            ? 'কোড যাচাই করতে সমস্যা হয়েছে।'
            : 'Failed to verify code.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCustomerPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmPassword && resetNewPassword !== resetConfirmPassword) {
      setAuthModalMessage({
        type: 'error',
        text:
          lang === 'bn'
            ? 'নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না।'
            : 'New password and confirm password do not match.',
      });
      return;
    }
    setAuthBusy(true);
    setFeedback(null);
    setAuthModalMessage(null);
    try {
      const res = await fetch('/api/customer/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail.trim(),
          code: resetOtpCode.trim() || undefined,
          phone: resetPhone.trim() || undefined,
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          (lang === 'bn' && data.errorBn ? data.errorBn : data.error) ||
          'Password reset failed.';
        setAuthModalMessage({ type: 'error', text: errMsg });
        setFeedback({ type: 'error', text: errMsg });
      } else {
        const successMsg =
          lang === 'bn'
            ? data.messageBn || data.message
            : data.message;
        setFeedback({ type: 'success', text: successMsg });
        setAuthModalMessage({ type: 'success', text: successMsg });
        setAuthTab('LOGIN');
        setLoginEmail(resetEmail.trim());
        setLoginPassword('');
        setResetStep('EMAIL');
        setResetOtpCode('');
        setResetDemoCode(null);
        setResetNewPassword('');
        setResetConfirmPassword('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  // Post-Order Cancel / Return / Refund Request Handler
  const handleSubmitOrderRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestModalOrder) return;

    const allItems = requestModalOrder.items || [];
    const selectedItemsPayload =
      orderRequestScope === 'SPECIFIC_ITEMS'
        ? allItems.filter((it, idx) =>
            selectedRequestItemKeys.includes(`${it.publicCode || it.title}-${idx}`)
          )
        : allItems;

    if (
      (orderRequestType === 'CANCEL_REQUEST' || orderRequestType === 'RETURN_REQUEST') &&
      orderRequestScope === 'SPECIFIC_ITEMS' &&
      selectedItemsPayload.length === 0
    ) {
      setFeedback({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে অন্তত একটি প্রোডাক্ট সিলেক্ট করুন।'
            : 'Please select at least one product for your request.',
      });
      return;
    }

    setOrderRequestBusy(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch(
        `/api/customer/orders/${requestModalOrder.orderNumber}/request`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            requestType: orderRequestType,
            requestScope: orderRequestScope,
            selectedItems: selectedItemsPayload,
            reason: orderRequestReason,
            customerPhone: requestModalOrder.customerPhone,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to submit request.' });
      } else {
        setFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `আপনার আবেদন গৃহীত হয়েছে (টিকেট: ${data.ticketNumber})।`
              : `Your request has been recorded (Ticket: ${data.ticketNumber}).`,
        });
        setRequestModalOrder(null);
        setOrderRequestReason('');
        setOrderRequestScope('FULL_ORDER');
        setSelectedRequestItemKeys([]);
        if (trackedOrderResult?.orderNumber === data.order.orderNumber) {
          setTrackedOrderResult(data.order);
        }
        setRecentTrackableOrders((prev) =>
          prev.map((ro) => (ro.orderNumber === data.order.orderNumber ? data.order : ro))
        );
        if (customerToken) {
          fetchCustomerMe(customerToken);
        }
      }
    } finally {
      setOrderRequestBusy(false);
    }
  };

  // Save Customer Profile & Address Book
  const handleSaveCustomerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    const res = await fetch('/api/customer/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        fullName: profileFullName,
        phone: profilePhone,
        address: profileAddress,
        newPassword: profileNewPassword || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCustomerProfile(data.customer);
      setProfileNewPassword('');
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'প্রোফাইল ও নিরাপত্তা সেটিংস আপডেট হয়েছে।'
            : 'Profile and security settings updated.',
      });
    }
  };

  const handleAddAddressBookEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken || !customerProfile) return;
    const existingAddresses = Array.isArray(customerProfile.addresses)
      ? customerProfile.addresses
      : [];
    const nextAddresses = [
      ...existingAddresses,
      {
        id: `addr_${Date.now()}`,
        label: newAddrLabel,
        recipientName: newAddrRecipient || customerProfile.fullName,
        phone: newAddrPhone || customerProfile.phone,
        altPhone: '',
        district: newAddrDistrict,
        cityZone: newAddrZone,
        fullAddress: newAddrFull,
        isDefault: existingAddresses.length === 0,
      },
    ];
    const res = await fetch('/api/customer/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ addresses: nextAddresses }),
    });
    if (res.ok) {
      const data = await res.json();
      setCustomerProfile(data.customer);
      setNewAddrFull('');
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? 'নতুন ডেলিভারি ঠিকানা অ্যাড্রেস বুকে যুক্ত হয়েছে।'
            : 'New delivery address added to your address book.',
      });
    }
  };

  const handleSubmitSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/customer/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerUid: customerProfile?.uid || null,
        customerName: supName || customerProfile?.fullName,
        customerPhone: supPhone || customerProfile?.phone,
        customerEmail: supEmail || customerProfile?.email,
        customerOrderNumber: supOrderNum,
        requestType: supType,
        subject: supSubject,
        message: supMessage,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSupSubject('');
      setSupMessage('');
      setFeedback({
        type: 'success',
        text:
          lang === 'bn'
            ? `কাস্টমার সাপোর্ট টিকেট জমা হয়েছে (${data.ticket.ticketNumber})।`
            : `Support ticket submitted (${data.ticket.ticketNumber}).`,
      });
      if (customerToken) fetchCustomerMe(customerToken);
    }
  };
  const wishlistProducts = useMemo(
    () => (Array.isArray(products) && Array.isArray(wishlist) ? products.filter((p) => wishlist.includes(p.id)) : []),
    [products, wishlist]
  );

  const compareProducts = useMemo(
    () => (Array.isArray(products) && Array.isArray(compareIds) ? products.filter((p) => compareIds.includes(p.id)) : []),
    [products, compareIds]
  );

  const renderInteractiveSearchBar = (isMobile = false) => {
    const isQueryEmpty = searchQuery.trim() === '';

    return (
      <div
        ref={isMobile ? searchContainerRefMobile : searchContainerRefDesktop}
        className={`relative w-full ${isMobile ? 'flex md:hidden' : 'hidden md:flex flex-1 max-w-xl'}`}
      >
        <Search
          className={`w-4 h-4 text-slate-400 absolute ${
            isMobile ? 'left-3' : 'left-3.5'
          } top-1/2 -translate-y-1/2 z-10 pointer-events-none`}
        />

        <input
          type="text"
          value={searchQuery}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchFocused(true);
            if (activeSection !== 'MARKETPLACE') setActiveSection('MARKETPLACE');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && searchQuery.trim()) {
              addRecentSearch(searchQuery.trim());
              setSearchFocused(false);
            } else if (e.key === 'Escape') {
              setSearchFocused(false);
            }
          }}
          data-testid={isMobile ? 'customer-mobile-search-input' : 'customer-search-input'}
          placeholder={
            lang === 'bn'
              ? mpDesign.header.searchPlaceholderBn ||
                'পণ্যের নাম, ক্যাটাগরি বা কোড (ZVR-...) দিয়ে খুঁজুন...'
              : mpDesign.header.searchPlaceholderEn ||
                'Search products by name, category, or SKU code...'
          }
          className={`w-full ${
            isMobile ? 'pl-9 pr-8 py-2' : 'pl-10 pr-9 py-2.5'
          } text-xs rounded-xl border border-slate-200 bg-slate-50/90 focus:bg-white focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/15 transition-all ${
            isMobile ? 'shadow-xs' : ''
          }`}
        />

        {/* Clear Search Input Button */}
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchFocused(true);
            }}
            className={`absolute ${
              isMobile ? 'right-2.5' : 'right-3'
            } top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 z-10`}
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Search Suggestions Popover Dropdown */}
        {searchFocused && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-xs max-h-[420px] overflow-y-auto divide-y divide-slate-100">
            {isQueryEmpty ? (
              <div className="p-3.5 space-y-4">
                {/* 1. Recent Searches */}
                {recentSearches.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-slate-500 font-semibold text-[11px]">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{lang === 'bn' ? 'সাম্প্রতিক সার্চ (Recent Searches)' : 'Recent Searches'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        {lang === 'bn' ? 'সব মুছুন' : 'Clear All'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <div
                          key={term}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-900 border border-slate-200/80 text-slate-700 cursor-pointer group transition-colors"
                        >
                          <span
                            onClick={() => {
                              setSearchQuery(term);
                              addRecentSearch(term);
                              setSearchFocused(false);
                            }}
                            className="font-medium"
                          >
                            {term}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeSingleRecentSearch(term);
                            }}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Popular Search Trends */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold text-[11px]">
                    <Tag className="w-3.5 h-3.5 text-amber-500" />
                    <span>{lang === 'bn' ? 'জনপ্রিয় ট্রেন্ডিং সার্চ (Popular Trends)' : 'Popular Search Trends'}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {popularKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => {
                          setSearchQuery(kw);
                          addRecentSearch(kw);
                          setSearchFocused(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50/70 hover:bg-indigo-100 text-indigo-900 border border-indigo-200/60 font-semibold cursor-pointer transition-colors"
                      >
                        🔥 {kw}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Popular Categories */}
                {categories.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    <div className="text-slate-500 font-semibold text-[11px] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{lang === 'bn' ? 'ক্যাটাগরি অনুযায়ী প্রডাক্ট ব্রাউজ করুন' : 'Browse Popular Categories'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {categories.slice(0, 6).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat);
                            setSearchQuery('');
                            setSearchFocused(false);
                            if (activeSection !== 'MARKETPLACE') setActiveSection('MARKETPLACE');
                          }}
                          className="p-2 rounded-lg border border-slate-200 hover:border-indigo-300 bg-slate-50 hover:bg-white text-left font-semibold text-slate-800 flex items-center justify-between cursor-pointer transition-colors"
                        >
                          <span className="truncate">{cat}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* When Query is Typed */
              <div className="divide-y divide-slate-100">
                {/* Matched Categories */}
                {searchSuggestions.categories.length > 0 && (
                  <div className="p-2 bg-slate-50/80">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                      {lang === 'bn' ? 'ক্যাটাগরি ফিল্টার' : 'Matched Categories'}
                    </div>
                    {searchSuggestions.categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          setSearchFocused(false);
                          if (activeSection !== 'MARKETPLACE') setActiveSection('MARKETPLACE');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white font-semibold text-indigo-900 flex items-center gap-2 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{lang === 'bn' ? `"${cat}" ক্যাটাগরির সকল পণ্য দেখুন` : `Search in ${cat}`}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Matched Keyword Phrases */}
                {searchSuggestions.phrases.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                      {lang === 'bn' ? 'সাজেস্টেড কিউওয়ার্ড' : 'Suggested Keywords'}
                    </div>
                    {searchSuggestions.phrases.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => {
                          setSearchQuery(phrase);
                          addRecentSearch(phrase);
                          setSearchFocused(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 text-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-medium truncate">{phrase}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Live Product Results */}
                {searchSuggestions.products.length > 0 ? (
                  <div className="p-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                      {lang === 'bn' ? 'পণ্য সরাসরি দেখুন' : 'Live Products'}
                    </div>
                    {searchSuggestions.products.map((prod) => (
                      <div
                        key={prod.id}
                        onClick={() => {
                          addRecentSearch(searchQuery.trim());
                          openProductDetail(prod);
                          setSearchFocused(false);
                        }}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group"
                      >
                        <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                          <ProductVisual
                            title={prod.title}
                            category={prod.category}
                            imageUrl={prod.images?.[0]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-slate-900 group-hover:text-indigo-700 truncate">
                            {lang === 'bn' && prod.titleBn ? prod.titleBn : prod.title}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="text-indigo-600 font-medium">{prod.category}</span>
                            <span>•</span>
                            <span className="font-mono text-emerald-700 font-bold">
                              {formatBdt(prod.sellingPriceBdt, lang)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  searchSuggestions.categories.length === 0 &&
                  searchSuggestions.phrases.length === 0 && (
                    <div className="p-6 text-center text-slate-500 space-y-1">
                      <p className="font-bold text-slate-700">
                        {lang === 'bn' ? `"${searchQuery}" দিয়ে কোনো পণ্য পাওয়া যায়নি` : `No results for "${searchQuery}"`}
                      </p>
                      <p className="text-[11px]">
                        {lang === 'bn' ? 'বানান চেক করুন অথবা জনপ্রিয় ক্যাটাগরি ব্রাউজ করুন।' : 'Check spelling or browse top categories.'}
                      </p>
                    </div>
                  )
                )}

                {/* View All Matches Footer */}
                {searchSuggestions.products.length > 0 && (
                  <div className="p-2 bg-slate-50 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        addRecentSearch(searchQuery.trim());
                        setSearchFocused(false);
                        if (activeSection !== 'MARKETPLACE') setActiveSection('MARKETPLACE');
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-[#1E1B4B] text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>
                        {lang === 'bn'
                          ? `"${searchQuery}" এর সকল ফলাফল দেখুন`
                          : `View all results for "${searchQuery}"`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col overflow-x-hidden">
      {/* Top ZAVORA Express Platform Trust & Partner Navigation Banner */}
      {mpDesign.navigation.showAnnouncementBar && (
        <div
          style={
            mpDesign.navigation.announcementBgColor
              ? { backgroundColor: mpDesign.navigation.announcementBgColor }
              : undefined
          }
          className="bg-[#061A40] text-slate-200 text-[10px] sm:text-[11px] py-1.5 px-3 sm:px-8 border-b border-[#0B2559]"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2">
            <div className="hidden sm:flex items-center gap-2 sm:gap-4 truncate">
              <span className="inline-flex items-center gap-1.5 font-medium truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                <span className="truncate">
                  {lang === 'bn'
                    ? mpDesign.navigation.announcementTextBn ||
                      'ZAVORA Express · মাল্টি-ভেন্ডর অনলাইন মার্কেটপ্লেস'
                    : mpDesign.navigation.announcementTextEn ||
                      'ZAVORA Express · Multi-Vendor Online Marketplace'}
                </span>
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-slate-300">
                <Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {lang === 'bn'
                  ? '৳৩,৫০০+ ফ্রি ডেলিভারি · ক্যাশ অন ডেলিভারি সুবিধা'
                  : 'Free Delivery ৳3,500+ · Cash on Delivery Nationwide'}
              </span>
            </div>
            <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 text-[10px] sm:text-xs shrink-0">
              {onNavigateWorkspace &&
                customerProfile &&
                customerToken &&
                (() => {
                  const signedRole = normalizeAppRole(
                    customerProfile?.role || sessionUser?.role
                  );
                  if (signedRole === 'seller') {
                    return (
                      <button
                        onClick={() => onNavigateWorkspace('SELLER_DASHBOARD')}
                        data-testid="top-nav-seller-dashboard"
                        className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold cursor-pointer shrink-0 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Store className="w-3 h-3 text-[#FF7A00]" />
                        <span>সেলার ড্যাশবোর্ড</span>
                      </button>
                    );
                  }
                  if (signedRole === 'reseller') {
                    return (
                      <button
                        onClick={() => onNavigateWorkspace('RESELLER_DASHBOARD')}
                        data-testid="top-nav-reseller-dashboard"
                        className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold cursor-pointer shrink-0 flex items-center gap-1 whitespace-nowrap"
                      >
                        <Store className="w-3 h-3 text-[#FF7A00]" />
                        <span>রিসেলার ড্যাশবোর্ড</span>
                      </button>
                    );
                  }
                  if (signedRole === 'admin') {
                    return (
                      <button
                        onClick={() => onNavigateWorkspace('SUPER_ADMIN')}
                        data-testid="top-nav-admin-dashboard"
                        className="px-2 py-0.5 rounded bg-[#EA580C]/25 hover:bg-[#EA580C]/35 border border-[#FF6B00]/40 text-orange-200 font-semibold cursor-pointer shrink-0 flex items-center gap-1 whitespace-nowrap"
                      >
                        <ShieldAlert className="w-3 h-3 text-[#FF7A00]" />
                        <span>অ্যাডমিন প্যানেল</span>
                      </button>
                    );
                  }
                  return null;
                })()}
              <div className="flex items-center gap-2 sm:gap-3 ml-auto sm:ml-0">
                <button
                  onClick={() => setActiveSection('TRACK_ORDER')}
                  data-testid="customer-nav-track-order"
                  className="hover:text-white underline cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {lang === 'bn' ? 'অর্ডার ট্র্যাক' : 'Track Order'}
                </button>
                <button
                  onClick={() => {
                    setActivePolicyPage('CUSTOMER_SUPPORT');
                    setActiveSection('SUPPORT_POLICIES');
                  }}
                  data-testid="customer-nav-support"
                  className="hover:text-white underline cursor-pointer shrink-0 hidden sm:inline whitespace-nowrap"
                >
                  {lang === 'bn' ? 'কাস্টমার সাপোর্ট' : 'Support'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main ZAVORA Express Customer Marketplace Header */}
      <header
        className={`${
          mpDesign.header.stickyHeader !== false ? 'sticky top-0 z-30' : 'relative z-30'
        } bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs`}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-8 py-2 sm:py-2.5 flex flex-col gap-1.5 sm:gap-2">
          <div className="flex items-center justify-between gap-2 sm:gap-6">
            {/* Official ZAVORA Express Brand Identity — Resets All Filters cleanly */}
            <div
              onClick={() => {
                handleResetAllFilters();
                setActiveSection('MARKETPLACE');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              data-testid="customer-logo-home"
              className="cursor-pointer shrink-0 flex items-center scale-90 origin-left sm:scale-100"
            >
              <ZavoraLogo variant="header" />
            </div>

            {/* Desktop Global Product Search Bar */}
            {renderInteractiveSearchBar(false)}

            {/* Customer Navigation Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {compareIds.length > 0 && (
                <button
                  onClick={() => setActiveSection('COMPARE')}
                  data-testid="customer-nav-compare"
                  className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hidden sm:flex items-center gap-1 cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-orange-600" />
                  <span className="hidden sm:inline">
                    {lang === 'bn' ? 'তুলনা' : 'Compare'}
                  </span>
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-orange-50 text-orange-800">
                    {compareIds.length}
                  </span>
                </button>
              )}

              <button
                onClick={() => setActiveSection('WISHLIST')}
                data-testid="customer-nav-wishlist"
                aria-label={lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
                className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                <span className="hidden sm:inline">
                  {lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-rose-50 text-rose-700">
                  {wishlist.length}
                </span>
              </button>

              <button
                onClick={() => setActiveSection('CART')}
                data-testid="customer-nav-cart"
                aria-label={lang === 'bn' ? 'কার্ট' : 'Cart'}
                className="h-8 sm:h-9 px-2 sm:px-3.5 rounded-lg bg-[#061A40] hover:bg-[#0B2559] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#FF7A00]" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'কার্ট' : 'Cart'}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-[#EA580C] text-white font-bold">
                  {enrichedCart.reduce((acc, c) => acc + c.quantity, 0)}
                </span>
              </button>

              {customerProfile ? (
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button
                    onClick={() => setActiveSection('MY_ORDERS')}
                    data-testid="customer-nav-my-orders"
                    className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 hidden sm:flex items-center gap-1 cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5 text-orange-600" />
                    <span className="hidden lg:inline">
                      {lang === 'bn' ? 'আমার অর্ডার' : 'My Orders'}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveSection('ACCOUNT_PROFILE')}
                    data-testid="customer-nav-profile"
                    className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-xs font-semibold text-orange-950 flex items-center gap-1.5 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span className="max-w-[68px] sm:max-w-[110px] truncate text-[11px] sm:text-xs">
                      {customerProfile.fullName}
                    </span>
                    <span
                      data-testid="header-user-role-badge"
                      className="px-1.5 py-0.5 rounded bg-white/90 border border-orange-200 text-[10px] font-bold text-[#EA580C] shrink-0"
                    >
                      {getRoleBadgeBn(customerProfile.role || sessionUser?.role)}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setAuthTab('LOGIN');
                      setAuthModalOpen(true);
                    }}
                    aria-label={lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
                    className="sm:hidden h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setAuthTab('LOGIN');
                        setAuthModalOpen(true);
                      }}
                      data-testid="customer-open-auth-btn"
                      className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 text-slate-600" />
                      <span>{lang === 'bn' ? 'লগইন' : 'Login'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setAuthTab('REGISTER');
                        setAuthModalOpen(true);
                      }}
                      data-testid="customer-open-register-btn"
                      className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-[11px] sm:text-xs font-bold text-white flex items-center gap-1 cursor-pointer shadow-2xs"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'রেজিস্টার' : 'Register'}</span>
                    </button>
                  </div>
                </>
              )}

              <button
                onClick={onToggleLang}
                data-testid="customer-lang-toggle"
                className="h-8 sm:h-9 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-orange-600" />
                <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Bar (Always visible on mobile view) */}
          {renderInteractiveSearchBar(true)}
        </div>
      </header>

      {/* Feedback Notification Bar */}
      {feedback && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-4">
          <div
            data-testid="customer-feedback-banner"
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button onClick={() => setFeedback(null)} className="text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-8 py-4 sm:py-6 pb-20 md:pb-8 space-y-6 sm:space-y-8">
        {/* ====================================================================
            SECTION 2: ZAVORA EXPRESS CUSTOMER MARKETPLACE HOMEPAGE & CATALOG
        ==================================================================== */}
        {activeSection === 'MARKETPLACE' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Promotional Hero Banner + Interactive Voucher Box */}
            {mpDesign.hero.enabled && (() => {
              const activeSlides = mpDesign.hero.slides.filter((s) => s.enabled);
              const slideCount = Math.max(1, activeSlides.length);
              const safeIdx = activeHeroSlideIdx % slideCount;
              const currentSlide = activeSlides[safeIdx] || mpDesign.hero.slides[0];
              const resolvedHero = resolveHeroSlideEffectiveConfig(mpDesign.hero, currentSlide);
              const showRightPromo = resolvedHero.showRightPromoBox;
              const spotlightProds = resolvedHero.showSpotlightProducts ? products.slice(0, 2) : [];

              const handleHeroBannerClick = () => {
                const link = (currentSlide?.buttonLink || '#catalog').trim();
                if (link.startsWith('http://') || link.startsWith('https://')) {
                  window.location.assign(link);
                  return;
                }
                const el = document.getElementById('marketplace-catalog-anchor');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              };

              const handleCopyVoucher = (code: string) => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(code).catch(() => {});
                }
                setCopiedPromoCode(code);
                setTimeout(() => {
                  setCopiedPromoCode((prev) => (prev === code ? null : prev));
                }, 2000);
              };

              return (
                <div
                  data-testid="storefront-hero-section"
                  className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5"
                >
                  <div
                    data-testid="storefront-hero-main-card"
                    style={{
                      backgroundColor: currentSlide?.bgColor || '#061A40',
                      color: currentSlide?.textColor || '#FFFFFF',
                    }}
                    className={`${
                      showRightPromo ? 'lg:col-span-8' : 'lg:col-span-12'
                    } rounded-2xl bg-gradient-to-br from-[#061A40] via-[#09204F] to-[#102E6B] text-white ${
                      resolvedHero.isFullImageMode ? 'p-0' : 'p-5 sm:p-7'
                    } flex flex-col justify-between gap-5 border border-[#0D2B66] relative overflow-hidden shadow-sm`}
                  >
                    {resolvedHero.isFullImageMode ? (
                      <div
                        data-testid="storefront-hero-full-image-wrapper"
                        className="relative w-full min-h-[220px] sm:min-h-[300px] lg:min-h-[340px] flex items-center justify-center bg-[#061A40]"
                      >
                        <button
                          type="button"
                          onClick={handleHeroBannerClick}
                          aria-label={
                            lang === 'bn'
                              ? currentSlide?.titleBn || 'হিরো ব্যানার'
                              : currentSlide?.titleEn || 'Hero Banner'
                          }
                          className="w-full h-full block cursor-pointer text-left"
                        >
                          {resolvedHero.hasAnyImage ? (
                            <picture className="w-full h-full block">
                              {resolvedHero.effectiveMobileImg && (
                                <source
                                  media="(max-width: 767px)"
                                  srcSet={resolvedHero.effectiveMobileImg}
                                />
                              )}
                              <img
                                src={resolvedHero.effectiveDesktopImg || resolvedHero.effectiveMobileImg}
                                alt={
                                  lang === 'bn'
                                    ? currentSlide?.titleBn || 'Marketplace Hero Banner'
                                    : currentSlide?.titleEn || 'Marketplace Hero Banner'
                                }
                                referrerPolicy="no-referrer"
                                data-testid="storefront-hero-banner-img"
                                className="w-full h-[220px] sm:h-[300px] lg:h-[340px] object-cover block"
                              />
                            </picture>
                          ) : (
                            <div className="w-full h-[220px] sm:h-[300px] lg:h-[340px] flex flex-col items-center justify-center p-6 text-center space-y-2">
                              <Sparkles className="w-8 h-8 text-[#FF7A00]" />
                              <div className="text-lg sm:text-2xl font-extrabold text-white">
                                {lang === 'bn' ? currentSlide?.titleBn : currentSlide?.titleEn}
                              </div>
                            </div>
                          )}
                        </button>

                        {activeSlides.length > 1 && (
                          <div
                            data-testid="hero-slider-dots"
                            className="absolute inset-x-4 bottom-3 flex items-center justify-between pointer-events-none z-20"
                          >
                            {mpDesign.hero.showArrows ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveHeroSlideIdx((prev) => (prev - 1 + slideCount) % slideCount)
                                }
                                aria-label="Previous slide"
                                className="pointer-events-auto w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                            ) : (
                              <span />
                            )}
                            {mpDesign.hero.showDots && (
                              <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/45">
                                {activeSlides.map((s, sIdx) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setActiveHeroSlideIdx(sIdx)}
                                    aria-label={`Slide ${sIdx + 1}`}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${
                                      safeIdx === sIdx
                                        ? 'w-6 bg-[#FF7A00]'
                                        : 'w-2 bg-white/50 hover:bg-white/80'
                                    }`}
                                  />
                                ))}
                              </div>
                            )}
                            {mpDesign.hero.showArrows ? (
                              <button
                                type="button"
                                onClick={() => setActiveHeroSlideIdx((prev) => (prev + 1) % slideCount)}
                                aria-label="Next slide"
                                className="pointer-events-auto w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            ) : (
                              <span />
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {resolvedHero.hasAnyImage && resolvedHero.imagePosition === 'background' && (
                          <>
                            <picture className="absolute inset-0 w-full h-full pointer-events-none">
                              {resolvedHero.effectiveMobileImg && (
                                <source
                                  media="(max-width: 767px)"
                                  srcSet={resolvedHero.effectiveMobileImg}
                                />
                              )}
                              <img
                                src={resolvedHero.effectiveDesktopImg || resolvedHero.effectiveMobileImg}
                                alt={
                                  lang === 'bn'
                                    ? currentSlide?.titleBn || 'Hero Background'
                                    : currentSlide?.titleEn || 'Hero Background'
                                }
                                referrerPolicy="no-referrer"
                                data-testid="storefront-hero-bg-img"
                                className="w-full h-full object-cover"
                              />
                            </picture>
                            <div className="absolute inset-0 bg-gradient-to-r from-[#061A40]/92 via-[#061A40]/72 to-[#061A40]/35 pointer-events-none" />
                          </>
                        )}

                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center relative z-10">
                          {resolvedHero.hasAnyImage && resolvedHero.imagePosition === 'left' && (
                            <div className="xl:col-span-5 h-48 sm:h-56 rounded-xl overflow-hidden border border-white/15 bg-black/20">
                              <img
                                src={resolvedHero.effectiveDesktopImg || resolvedHero.effectiveMobileImg}
                                alt={lang === 'bn' ? currentSlide?.titleBn : currentSlide?.titleEn}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div
                            className={`${
                              resolvedHero.hasAnyImage && resolvedHero.imagePosition !== 'background'
                                ? 'xl:col-span-7'
                                : spotlightProds.length > 0
                                ? 'xl:col-span-8'
                                : 'xl:col-span-12'
                            } space-y-3 min-w-0`}
                          >
                            <div className="inline-flex max-w-full items-center gap-1.5 text-[10px] sm:text-[11px] font-mono uppercase tracking-wide px-2.5 py-1 rounded-md bg-[#EA580C]/20 border border-[#FF7A00]/35 text-orange-200 leading-snug">
                              <Sparkles className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                              <span className="break-words">
                                {(() => {
                                  const rawBadge = (currentSlide?.badgeText || '').trim();
                                  const isStaleDiscountBadge = /up to\s*\d+%|flash festival/i.test(rawBadge);
                                  if (!rawBadge || isStaleDiscountBadge) {
                                    return lang === 'bn'
                                      ? 'ZAVORA Express · ক্যাশ অন ডেলিভারি'
                                      : 'ZAVORA EXPRESS MARKETPLACE';
                                  }
                                  return rawBadge;
                                })()}
                              </span>
                            </div>
                            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                              {lang === 'bn'
                                ? currentSlide?.titleBn ||
                                  'ZAVORA Express — ফ্যাশন, ইলেকট্রনিক্স ও লাইফস্টাইল মার্কেটপ্লেস'
                                : currentSlide?.titleEn ||
                                  'ZAVORA Express — Multi-Vendor Online Shopping'}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed max-w-xl">
                              {lang === 'bn'
                                ? (currentSlide?.subtitleBn || '').replace('শতভাগ মান নিয়ন্ত্রিত।', 'মান যাচাই করে সরবরাহ করা হয়।') ||
                                  'একাধিক সেলারের পণ্য এক জায়গায় দেখুন, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি ও ৭ দিনের রিটার্ন সুবিধা সহ।'
                                : (currentSlide?.subtitleEn || '').replace(/verified authentic products/gi, 'curated products') ||
                                  'Browse products from multiple sellers with nationwide Cash on Delivery and 7-day return support.'}
                            </p>
                          </div>

                          {resolvedHero.hasAnyImage && resolvedHero.imagePosition === 'right' && (
                            <div className="xl:col-span-5 h-48 sm:h-56 rounded-xl overflow-hidden border border-white/15 bg-black/20">
                              <img
                                src={resolvedHero.effectiveDesktopImg || resolvedHero.effectiveMobileImg}
                                alt={lang === 'bn' ? currentSlide?.titleBn : currentSlide?.titleEn}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          {/* Subtle Desktop Product Showcase Preview inside Hero */}
                          {(!resolvedHero.hasAnyImage || resolvedHero.imagePosition === 'background') &&
                            spotlightProds.length > 0 && (
                              <div className="hidden xl:grid xl:col-span-4 grid-cols-2 gap-2.5">
                                {spotlightProds.map((sp) => (
                                  <button
                                    key={`hero-sp-${sp.id}`}
                                    type="button"
                                    onClick={() => openProductDetail(sp)}
                                    className="group bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl p-2 text-left transition-all cursor-pointer backdrop-blur-xs"
                                  >
                                    <div className="h-20 rounded-lg overflow-hidden bg-white/90 mb-1.5">
                                      <ProductVisual
                                        title={sp.title}
                                        category={sp.category}
                                        imageUrl={sp.images?.[0]}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      />
                                    </div>
                                    <div className="text-[11px] font-semibold text-white line-clamp-1">
                                      {lang === 'bn' && sp.titleBn ? sp.titleBn : sp.title}
                                    </div>
                                    <div className="text-[11px] font-mono font-bold text-[#FF9B42]">
                                      {formatBdt(sp.sellingPriceBdt, lang)}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 relative z-10">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleHeroBannerClick}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#FF6B00] hover:from-[#D9460F] hover:to-[#EA580C] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'bn'
                                  ? currentSlide?.buttonTextBn || 'কালেকশন দেখুন'
                                  : currentSlide?.buttonTextEn || 'Explore Collection'}
                              </span>
                            </button>
                            {!customerProfile && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAuthTab('REGISTER');
                                  setAuthModalOpen(true);
                                }}
                                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <UserPlus className="w-3.5 h-3.5 text-[#FF7A00]" />
                                <span>
                                  {lang === 'bn' ? 'ফ্রি অ্যাকাউন্ট খুলুন' : 'Create Account'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setActiveSection('TRACK_ORDER')}
                              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Truck className="w-3.5 h-3.5 text-emerald-400" />
                              <span>
                                {lang === 'bn' ? 'অর্ডার ট্র্যাক' : 'Track Order'}
                              </span>
                            </button>
                          </div>

                          {activeSlides.length > 1 && (
                            <div className="flex items-center gap-2" data-testid="hero-slider-dots">
                              {mpDesign.hero.showArrows && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveHeroSlideIdx((prev) => (prev - 1 + slideCount) % slideCount)
                                  }
                                  aria-label="Previous slide"
                                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                              )}
                              {mpDesign.hero.showDots && (
                                <div className="flex items-center gap-1.5">
                                  {activeSlides.map((s, sIdx) => (
                                    <button
                                      key={s.id}
                                      type="button"
                                      onClick={() => setActiveHeroSlideIdx(sIdx)}
                                      aria-label={`Slide ${sIdx + 1}`}
                                      className={`h-2 rounded-full transition-all cursor-pointer ${
                                        safeIdx === sIdx
                                          ? 'w-6 bg-[#FF7A00]'
                                          : 'w-2 bg-white/35 hover:bg-white/60'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                              {mpDesign.hero.showArrows && (
                                <button
                                  type="button"
                                  onClick={() => setActiveHeroSlideIdx((prev) => (prev + 1) % slideCount)}
                                  aria-label="Next slide"
                                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right 4 Cols: 1-Click Copyable Vouchers */}
                  {showRightPromo && (
                    <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-2xs">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-600">
                          <Percent className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'bn'
                              ? 'স্পেশাল ডিসকাউন্ট ও কুপন'
                              : 'Special Offers & Vouchers'}
                          </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                          {lang === 'bn'
                            ? mpDesign.hero.promoBoxTitleBn
                            : mpDesign.hero.promoBoxTitleEn}
                        </h2>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {lang === 'bn'
                            ? mpDesign.hero.promoBoxSubtitleBn
                            : mpDesign.hero.promoBoxSubtitleEn}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                        {lang === 'bn'
                          ? 'বর্তমানে কোনো সক্রিয় কুপন নেই। ক্যাম্পেইন চালু হলে এখানে দেখানো হবে।'
                          : 'No active coupon codes right now. Live promotions will appear here.'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Unified Tabbed Curated Spotlight Showcase (Zero Product Duplication — Clean Storefront Rhythm) */}
            {!loadingCatalog && !hasActiveFilters && products.length > 0 && (() => {
              const curatedTabs: {
                id: 'featured' | 'trending' | 'new_arrivals' | 'offers';
                labelBn: string;
                labelEn: string;
                badgeBn: string;
                badgeEn: string;
                badgeClass: string;
                icon: React.FC<{ className?: string }>;
                items: SanitizedCustomerProduct[];
                onViewAll: () => void;
              }[] = [
                {
                  id: 'featured',
                  labelBn: 'ফিচার্ড',
                  labelEn: 'Featured',
                  badgeBn: 'FEATURED',
                  badgeEn: 'FEATURED',
                  badgeClass: 'bg-[#061A40] text-white',
                  icon: Sparkles,
                  items: products.slice(0, 6),
                  onViewAll: () => {
                    handleResetAllFilters();
                    document.getElementById('marketplace-catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  id: 'trending',
                  labelBn: 'বেস্ট সেলিং',
                  labelEn: 'Best Sellers',
                  badgeBn: 'TOP PICK',
                  badgeEn: 'BEST SELLER',
                  badgeClass: 'bg-rose-600 text-white',
                  icon: Flame,
                  items: [...products].sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0)).slice(0, 6),
                  onViewAll: () => {
                    handleResetAllFilters();
                    setSortBy('popular');
                    document.getElementById('marketplace-catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  id: 'new_arrivals',
                  labelBn: 'নতুন কালেকশন',
                  labelEn: 'New Arrivals',
                  badgeBn: 'NEW',
                  badgeEn: 'NEW',
                  badgeClass: 'bg-emerald-600 text-white',
                  icon: Award,
                  items: [...products].sort((a, b) => b.id - a.id).slice(0, 6),
                  onViewAll: () => {
                    handleResetAllFilters();
                    setSortBy('newest');
                    document.getElementById('marketplace-catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  id: 'offers',
                  labelBn: 'স্পেশাল অফার',
                  labelEn: 'Special Offers',
                  badgeBn: 'DEAL',
                  badgeEn: 'DEAL',
                  badgeClass: 'bg-[#EA580C] text-white',
                  icon: Percent,
                  items: [...products]
                    .sort((a, b) => resolveProductDiscountPercent(b) - resolveProductDiscountPercent(a))
                    .slice(0, 6),
                  onViewAll: () => {
                    handleResetAllFilters();
                    setMinDiscountFilter(10);
                    document.getElementById('marketplace-catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
              ];

              const currentTab = curatedTabs.find((t) => t.id === activeCuratedTab) || curatedTabs[0];

              return (
                <section
                  data-testid="marketplace-curated-spotlight"
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {curatedTabs.map((tab) => {
                        const TabIcon = tab.icon;
                        const isActive = currentTab.id === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            data-testid={`curated-tab-${tab.id}`}
                            onClick={() => setActiveCuratedTab(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-[#061A40] text-white shadow-2xs'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
                            }`}
                          >
                            <TabIcon className={`w-3.5 h-3.5 ${isActive ? 'text-[#FF7A00]' : 'text-slate-500'}`} />
                            <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={currentTab.onViewAll}
                      className="text-xs font-bold text-[#EA580C] hover:text-orange-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>{lang === 'bn' ? 'সবগুলো দেখুন' : 'View All'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div
                    data-testid="featured-scroll-container"
                    onMouseDown={handleStripMouseDown}
                    onMouseLeave={handleStripMouseLeaveOrUp}
                    onMouseUp={handleStripMouseLeaveOrUp}
                    onMouseMove={handleStripMouseMove}
                    className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 select-none"
                  >
                    {currentTab.items.map((prod) => {
                      const discPct = resolveProductDiscountPercent(prod);
                      return (
                        <div
                          key={`curated-${currentTab.id}-${prod.id}`}
                          onClick={() => openProductDetail(prod)}
                          className="group border border-slate-200/90 hover:border-orange-300 hover:-translate-y-0.5 hover:shadow-sm rounded-xl p-2.5 flex flex-col justify-between gap-2 cursor-pointer transition-all bg-slate-50/40 hover:bg-white"
                        >
                          <div className="h-28 sm:h-32 rounded-lg bg-slate-100 overflow-hidden relative">
                            <ProductVisual
                              title={prod.title}
                              category={prod.category}
                              imageUrl={prod.images?.[0]}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform pointer-events-none"
                            />
                            {discPct > 0 ? (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#EA580C] text-white text-[9px] font-bold font-mono">
                                -{discPct}%
                              </span>
                            ) : (
                              <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${currentTab.badgeClass}`}>
                                {lang === 'bn' ? currentTab.badgeBn : currentTab.badgeEn}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-[#EA580C] transition-colors">
                              {lang === 'bn' && prod.titleBn ? prod.titleBn : prod.title}
                            </p>
                            <div className="flex items-center justify-between gap-1 mt-1">
                              <span className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#061A40]">
                                {formatBdt(prod.sellingPriceBdt, lang)}
                              </span>
                              <span className="text-[10px] text-amber-500 font-bold flex items-center gap-0.5 shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {prod.ratingAverage}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {/* Multi-Level Categories with Product Counts & Category Alias Matching */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#061A40] text-white flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#061A40]">
                    {lang === 'bn' ? 'ক্যাটাগরি অনুযায়ী শপিং করুন' : 'Shop by Category'}
                  </h3>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    data-testid="category-clear-all-filters-btn"
                    onClick={handleResetAllFilters}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{lang === 'bn' ? 'সকল ফিল্টার রিসেট' : 'Clear All Filters'}</span>
                  </button>
                )}
              </div>

              {/* Level 1: Main Categories */}
              <div
                data-testid={`customer-categories-grid-${categoryDisplayStyle.toLowerCase()}`}
                className={
                  categoryDisplayStyle === 'ICON_ONLY'
                    ? 'flex flex-wrap items-center gap-2.5'
                    : categoryDisplayStyle === 'CIRCLE'
                    ? 'grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3'
                    : 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5'
                }
              >
                {(() => {
                  const allLabel = lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories';
                  const isAllSelected = selectedCategory === 'ALL';
                  const selectAll = () => {
                    setSelectedCategory('ALL');
                    setSelectedSubCategory('ALL');
                    setSelectedChildCategory('ALL');
                  };

                  if (categoryDisplayStyle === 'CIRCLE') {
                    return (
                      <button
                        type="button"
                        onClick={selectAll}
                        data-testid="customer-category-all"
                        className={`group p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${
                          isAllSelected
                            ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                            : 'bg-slate-50/70 hover:bg-indigo-50/60 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                            isAllSelected
                              ? 'bg-white/15 text-[#FF7A00]'
                              : 'bg-orange-50 text-[#EA580C] border border-orange-200'
                          }`}
                        >
                          <ShoppingBag className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-extrabold truncate max-w-full">{allLabel}</span>
                        <span className={`text-[10px] font-mono ${isAllSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          ({products.length})
                        </span>
                      </button>
                    );
                  }

                  if (categoryDisplayStyle === 'TEXT_ONLY') {
                    return (
                      <button
                        type="button"
                        onClick={selectAll}
                        data-testid="customer-category-all"
                        className={`px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isAllSelected
                            ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                            : 'bg-slate-50/70 hover:bg-indigo-50/70 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span className="text-xs font-extrabold truncate">{allLabel}</span>
                        <span className="text-[10px] font-mono opacity-75">({products.length})</span>
                      </button>
                    );
                  }

                  if (categoryDisplayStyle === 'ICON_ONLY') {
                    return (
                      <button
                        type="button"
                        onClick={selectAll}
                        title={`${allLabel} (${products.length})`}
                        aria-label={allLabel}
                        data-testid="customer-category-all"
                        className={`w-12 h-12 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                          isAllSelected
                            ? 'bg-[#061A40] text-[#FF7A00] border-[#061A40] shadow-xs'
                            : 'bg-slate-50/80 hover:bg-indigo-50 text-[#EA580C] border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <ShoppingBag className="w-5 h-5" />
                      </button>
                    );
                  }

                  return (
                    <button
                      type="button"
                      onClick={selectAll}
                      data-testid="customer-category-all"
                      className={`group p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isAllSelected
                          ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                          : 'bg-slate-50/70 hover:bg-indigo-50/60 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isAllSelected
                            ? 'bg-white/15 text-[#FF7A00]'
                            : 'bg-orange-50 text-[#EA580C] border border-orange-200 group-hover:bg-white'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] sm:text-xs font-extrabold truncate">{allLabel}</div>
                        <div className={`text-[10px] font-mono ${isAllSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {products.length} {lang === 'bn' ? 'টি পণ্য' : 'items'}
                        </div>
                      </div>
                    </button>
                  );
                })()}

                {categoryTree.map((catNode) => {
                  const IconComp = catNode.icon;
                  const isSelected = selectedCategory.toLowerCase() === catNode.id.toLowerCase();
                  const catTitle = lang === 'bn' ? catNode.labelBn : catNode.labelEn;
                  const catCount = categoryProductCounts[catNode.id] || 0;
                  const catTestSlug = catNode.id.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                  const handleSelectCat = () => {
                    setSelectedCategory(catNode.id);
                    setSelectedSubCategory('ALL');
                    setSelectedChildCategory('ALL');
                  };

                  if (categoryDisplayStyle === 'CIRCLE') {
                    return (
                      <button
                        key={catNode.id}
                        type="button"
                        onClick={handleSelectCat}
                        data-testid={`customer-category-${catTestSlug}`}
                        className={`group p-3 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${
                          isSelected
                            ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                            : 'bg-slate-50/70 hover:bg-indigo-50/60 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 ${
                            isSelected ? 'bg-white/15 text-[#FF7A00] border-white/20' : catNode.badgeColor
                          }`}
                        >
                          <IconComp className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-extrabold truncate max-w-full">{catTitle}</span>
                        <span className={`text-[10px] font-mono ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          ({catCount})
                        </span>
                      </button>
                    );
                  }

                  if (categoryDisplayStyle === 'TEXT_ONLY') {
                    return (
                      <button
                        key={catNode.id}
                        type="button"
                        onClick={handleSelectCat}
                        data-testid={`customer-category-${catTestSlug}`}
                        className={`px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                            : 'bg-slate-50/70 hover:bg-indigo-50/70 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span className="text-xs font-extrabold truncate">{catTitle}</span>
                        <span className="text-[10px] font-mono opacity-75">({catCount})</span>
                      </button>
                    );
                  }

                  if (categoryDisplayStyle === 'ICON_ONLY') {
                    return (
                      <button
                        key={catNode.id}
                        type="button"
                        onClick={handleSelectCat}
                        title={`${catTitle} (${catCount})`}
                        aria-label={catTitle}
                        data-testid={`customer-category-${catTestSlug}`}
                        className={`w-12 h-12 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#061A40] text-[#FF7A00] border-[#061A40] shadow-xs'
                            : `${catNode.badgeColor} hover:border-indigo-300 hover:shadow-2xs`
                        }`}
                      >
                        <IconComp className="w-5 h-5" />
                      </button>
                    );
                  }

                  return (
                    <button
                      key={catNode.id}
                      type="button"
                      onClick={handleSelectCat}
                      data-testid={`customer-category-${catTestSlug}`}
                      className={`group p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'bg-[#061A40] text-white border-[#061A40] shadow-xs'
                          : 'bg-slate-50/70 hover:bg-indigo-50/60 text-slate-800 hover:text-[#061A40] border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          isSelected ? 'bg-white/15 text-[#FF7A00] border-white/20' : catNode.badgeColor
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] sm:text-xs font-extrabold truncate">{catTitle}</div>
                        <div className={`text-[10px] font-mono ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {catCount} {lang === 'bn' ? 'টি পণ্য' : 'items'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Level 2: Sub-Categories */}
              {activeCategoryNode && (
                <div
                  data-testid="customer-subcategories-panel"
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#061A40]">
                      <span className="px-2 py-0.5 rounded bg-[#EA580C]/10 text-[#EA580C] text-[10px] font-extrabold uppercase">
                        {lang === 'bn' ? 'সাব-ক্যাটাগরি' : 'Sub-Categories'}
                      </span>
                      <span>
                        {lang === 'bn' ? activeCategoryNode.labelBn : activeCategoryNode.labelEn}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubCategory('ALL');
                        setSelectedChildCategory('ALL');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        selectedSubCategory === 'ALL'
                          ? 'bg-[#EA580C] text-white border-[#EA580C]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {lang === 'bn' ? 'সকল সাব-ক্যাটাগরি' : 'All Sub-Categories'}
                    </button>
                    {activeCategoryNode.subCategories.map((sub) => {
                      const isSubActive = selectedSubCategory === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          data-testid={`customer-subcategory-${sub.id}`}
                          onClick={() => {
                            setSelectedSubCategory(sub.id);
                            setSelectedChildCategory('ALL');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSubActive
                              ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
                          }`}
                        >
                          <span>{lang === 'bn' ? sub.labelBn : sub.labelEn}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                              isSubActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {sub.childCategories.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Level 3: Child Categories */}
                  {activeSubCategoryNode && activeSubCategoryNode.childCategories.length > 0 && (
                    <div
                      data-testid="customer-childcategories-panel"
                      className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-2"
                    >
                      <span className="text-[11px] font-extrabold text-slate-600 mr-1">
                        {lang === 'bn' ? 'চাইল্ড ক্যাটাগরি:' : 'Child Categories:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedChildCategory('ALL')}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                          selectedChildCategory === 'ALL'
                            ? 'bg-[#061A40] text-white border-[#061A40]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {lang === 'bn' ? 'সবগুলো' : 'All'}
                      </button>
                      {activeSubCategoryNode.childCategories.map((child) => {
                        const isChildActive = selectedChildCategory === child.id;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            data-testid={`customer-childcategory-${child.id}`}
                            onClick={() => setSelectedChildCategory(child.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                              isChildActive
                                ? 'bg-[#061A40] text-white border-[#061A40]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
                            }`}
                          >
                            {lang === 'bn' ? child.labelBn : child.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Left-Sidebar Filters + Active Chips + Mobile Filter Drawer & Product Grid */}
            <div id="marketplace-catalog-anchor" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Sidebar Filters (Desktop View) */}
              <aside
                data-testid="marketplace-desktop-filter-sidebar"
                className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-4 space-y-5 sticky top-20 shadow-2xs"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#061A40] uppercase tracking-wider">
                    <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
                    <span>{lang === 'bn' ? 'ফিল্টারসমূহ' : 'Filters'}</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-mono">
                        {activeFilterCount}
                      </span>
                    )}
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      data-testid="desktop-sidebar-reset-filters-btn"
                      onClick={handleResetAllFilters}
                      className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                    </button>
                  )}
                </div>

                {/* Price Range Filter Group (Dual Min/Max Interactive Sliders + Quick Brackets) */}
                {mpDesign.filtering.enablePriceFilter && (
                  <div className="space-y-3" data-testid="marketplace-price-filter-group">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-800">
                        {lang === 'bn' ? 'মূল্য সীমা (Price Range)' : 'Price Range'}
                      </h4>
                      <span className="text-[11px] font-mono font-bold text-[#EA580C] tabular-nums">
                        ৳{minPriceSliderVal.toLocaleString()} – ৳{maxPriceSliderVal.toLocaleString()}
                      </span>
                    </div>

                    {mpDesign.filtering.priceFilterMode !== 'PRESET_BRACKETS_ONLY' && (() => {
                      const span = Math.max(1, priceBounds.maxLimit - priceBounds.minLimit);
                      const minPct = Math.max(0, Math.min(100, ((minPriceSliderVal - priceBounds.minLimit) / span) * 100));
                      const maxPct = Math.max(0, Math.min(100, ((maxPriceSliderVal - priceBounds.minLimit) / span) * 100));
                      const stepVal = mpDesign.filtering.priceStep || 100;
                      const minNearMax = minPriceSliderVal >= priceBounds.minLimit + span * 0.82;
                      return (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                          <div className="relative h-7 flex items-center" data-testid="dual-price-range-track">
                            <div className="w-full h-1.5 rounded-full bg-slate-200 relative overflow-hidden">
                              <div
                                className="absolute top-0 bottom-0 bg-[#EA580C] rounded-full"
                                style={{
                                  left: `${minPct}%`,
                                  right: `${Math.max(0, 100 - maxPct)}%`,
                                }}
                              />
                            </div>
                            <input
                              type="range"
                              aria-label={lang === 'bn' ? 'সর্বনিম্ন মূল্য' : 'Minimum price'}
                              min={priceBounds.minLimit}
                              max={priceBounds.maxLimit}
                              step={stepVal}
                              value={minPriceSliderVal}
                              onChange={(e) => {
                                setPriceFilter('ALL');
                                const nextMin = Math.min(
                                  Number(e.target.value),
                                  Math.max(priceBounds.minLimit, maxPriceSliderVal - stepVal)
                                );
                                setMinPriceSliderVal(nextMin);
                              }}
                              data-testid="customer-min-price-slider"
                              className={`dual-range-input dual-range-input-min absolute inset-0 w-full h-7 m-0 ${
                                minNearMax ? 'z-30' : 'z-20'
                              }`}
                            />
                            <input
                              type="range"
                              aria-label={lang === 'bn' ? 'সর্বোচ্চ মূল্য' : 'Maximum price'}
                              min={priceBounds.minLimit}
                              max={priceBounds.maxLimit}
                              step={stepVal}
                              value={maxPriceSliderVal}
                              onChange={(e) => {
                                setPriceFilter('ALL');
                                const nextMax = Math.max(
                                  Number(e.target.value),
                                  Math.min(priceBounds.maxLimit, minPriceSliderVal + stepVal)
                                );
                                setMaxPriceSliderVal(nextMax);
                              }}
                              data-testid="customer-price-range-slider"
                              className={`dual-range-input dual-range-input-max absolute inset-0 w-full h-7 m-0 ${
                                minNearMax ? 'z-20' : 'z-30'
                              }`}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                            <span>৳{priceBounds.minLimit.toLocaleString()}</span>
                            <span>৳{priceBounds.maxLimit.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })()}

                    {mpDesign.filtering.priceFilterMode !== 'SLIDER_ONLY' && (
                      <div className="space-y-1.5">
                        {[
                          { id: 'ALL', label: lang === 'bn' ? 'সকল মূল্য সীমা' : 'All Prices' },
                          { id: 'UNDER_2000', label: lang === 'bn' ? '৳২,০০০ এর নিচে' : 'Under ৳2,000' },
                          { id: '2000_3500', label: lang === 'bn' ? '৳২,০০০ – ৳৩,৫০০' : '৳2,000 – ৳3,500' },
                          { id: 'OVER_3500', label: lang === 'bn' ? '৳৩,৫০০ এর উপরে' : 'Above ৳3,500' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPriceFilter(opt.id as MarketplacePriceBracket);
                              setMinPriceSliderVal(priceBounds.minLimit);
                              setMaxPriceSliderVal(priceBounds.maxLimit);
                            }}
                            className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                              priceFilter === opt.id
                                ? 'bg-orange-50 border-orange-300 text-[#EA580C] font-bold'
                                : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {priceFilter === opt.id && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#EA580C]" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Availability Toggle */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800">
                    {lang === 'bn' ? 'স্টক স্ট্যাটাস (Availability)' : 'Availability'}
                  </h4>
                  <button
                    type="button"
                    data-testid="customer-instock-toggle-desktop"
                    onClick={() => setInStockOnly((prev) => !prev)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                      inStockOnly
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50/70 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${inStockOnly ? 'bg-white' : 'bg-emerald-500'}`} />
                      <span>{lang === 'bn' ? 'শুধু ইন স্টক (In Stock Only)' : 'In Stock Only'}</span>
                    </span>
                    {inStockOnly && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Discount Percentage Filter Group */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800">
                    {lang === 'bn' ? 'ডিসকাউন্ট অফার (Discount)' : 'Discount Offers'}
                  </h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { val: 0, label: lang === 'bn' ? 'সবগুলো' : 'All' },
                      { val: 10, label: '10%+ Off' },
                      { val: 15, label: '15%+ Off' },
                      { val: 20, label: '20%+ Off' },
                    ].map((d) => (
                      <button
                        key={d.val}
                        type="button"
                        data-testid={`desktop-discount-filter-${d.val}`}
                        onClick={() => setMinDiscountFilter(d.val)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          minDiscountFilter === d.val
                            ? 'bg-[#061A40] text-white border-[#061A40]'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rating Filter Group */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800">
                    {lang === 'bn' ? 'কাস্টমার রেটিং (Rating)' : 'Customer Rating'}
                  </h4>
                  <div className="space-y-1.5">
                    {[
                      { val: 0, label: lang === 'bn' ? 'সকল রেটিং (All Ratings)' : 'All Ratings' },
                      { val: 4.5, label: '★ 4.5 & Up' },
                      { val: 4.8, label: '★ 4.8 & Up' },
                    ].map((r) => (
                      <button
                        key={r.val}
                        type="button"
                        data-testid={`desktop-rating-filter-${r.val}`}
                        onClick={() => setMinRatingFilter(r.val)}
                        className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                          minRatingFilter === r.val
                            ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                            : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span>{r.label}</span>
                        {minRatingFilter === r.val && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />}
                      </button>
                    ))}
                  </div>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    data-testid="desktop-sidebar-reset-bottom-btn"
                    onClick={handleResetAllFilters}
                    className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'সকল ফিল্টার রিসেট করুন' : 'Reset All Filters'}</span>
                  </button>
                )}
              </aside>

              {/* Right Column: Filter Status + Active Filter Chips + Sort Header + Product Grid */}
              <div className="lg:col-span-9 space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    {/* Mobile Filter Button + Active Filter Summary */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="mobile-filter-toggle-btn"
                        onClick={() => setMobileFilterOpen((prev) => !prev)}
                        className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{lang === 'bn' ? 'ফিল্টার' : 'Filters'}</span>
                        {activeFilterCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#EA580C] text-white text-[10px] font-mono">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                      <span
                        data-testid="catalog-results-count"
                        className="text-xs font-semibold text-slate-700 tabular-nums"
                      >
                        {lang === 'bn'
                          ? `${filteredProducts.length} টি পণ্য পাওয়া গেছে`
                          : `Showing ${filteredProducts.length} items`}
                      </span>
                    </div>

                    {/* Sort Control + Inline Quick Reset */}
                    <div className="flex items-center gap-2">
                      {hasActiveFilters && (
                        <button
                          type="button"
                          data-testid="toolbar-reset-filters-btn"
                          onClick={handleResetAllFilters}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                        </button>
                      )}
                      <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                        {lang === 'bn' ? 'সাজান:' : 'Sort by:'}
                      </span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as MarketplaceSortOption)}
                        data-testid="customer-sort-select"
                        className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold bg-[#061A40] text-white cursor-pointer"
                      >
                        <option value="popular">
                          {lang === 'bn' ? 'জনপ্রিয় (Popular)' : 'Most Popular'}
                        </option>
                        <option value="newest">
                          {lang === 'bn' ? 'নতুন (Newest)' : 'Newest Arrivals'}
                        </option>
                        <option value="price_asc">
                          {lang === 'bn' ? 'দাম: কম থেকে বেশি' : 'Price: Low to High'}
                        </option>
                        <option value="price_desc">
                          {lang === 'bn' ? 'দাম: বেশি থেকে কম' : 'Price: High to Low'}
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Active Filter Chips Bar (Shows all applied filters with 1-click individual removal + Reset All) */}
                  {hasActiveFilters && mpDesign.filtering.showActiveFilterTags !== false && (
                    <div
                      data-testid="active-filter-chips-bar"
                      className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100"
                    >
                      <span className="text-[11px] font-bold text-slate-500 mr-1">
                        {lang === 'bn' ? 'সক্রিয় ফিল্টার:' : 'Active:'}
                      </span>
                      {searchQuery.trim() && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
                        >
                          <span>"{searchQuery.trim()}"</span>
                          <X className="w-3 h-3 text-slate-500" />
                        </button>
                      )}
                      {selectedCategory !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory('ALL');
                            setSelectedSubCategory('ALL');
                            setSelectedChildCategory('ALL');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-[#061A40] text-[11px] font-bold cursor-pointer"
                        >
                          <span>
                            {activeCategoryNode
                              ? lang === 'bn'
                                ? activeCategoryNode.labelBn
                                : activeCategoryNode.labelEn
                              : selectedCategory}
                          </span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {selectedSubCategory !== 'ALL' && activeSubCategoryNode && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubCategory('ALL');
                            setSelectedChildCategory('ALL');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-bold cursor-pointer"
                        >
                          <span>
                            {lang === 'bn'
                              ? activeSubCategoryNode.labelBn
                              : activeSubCategoryNode.labelEn}
                          </span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {selectedChildCategory !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => setSelectedChildCategory('ALL')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-bold cursor-pointer"
                        >
                          <span>{selectedChildCategory}</span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {priceFilter !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => setPriceFilter('ALL')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-bold cursor-pointer"
                        >
                          <span>
                            {priceFilter === 'UNDER_2000'
                              ? '< ৳2,000'
                              : priceFilter === '2000_3500'
                              ? '৳2,000 – ৳3,500'
                              : '> ৳3,500'}
                          </span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {(minPriceSliderVal > priceBounds.minLimit ||
                        maxPriceSliderVal < priceBounds.maxLimit) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMinPriceSliderVal(priceBounds.minLimit);
                            setMaxPriceSliderVal(priceBounds.maxLimit);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-mono font-bold cursor-pointer"
                        >
                          <span>
                            ৳{minPriceSliderVal}–৳{maxPriceSliderVal}
                          </span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {minDiscountFilter > 0 && (
                        <button
                          type="button"
                          onClick={() => setMinDiscountFilter(0)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-bold cursor-pointer"
                        >
                          <span>{minDiscountFilter}%+ Off</span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {inStockOnly && (
                        <button
                          type="button"
                          onClick={() => setInStockOnly(false)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold cursor-pointer"
                        >
                          <span>{lang === 'bn' ? 'ইন স্টক' : 'In Stock'}</span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {minRatingFilter > 0 && (
                        <button
                          type="button"
                          onClick={() => setMinRatingFilter(0)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                        >
                          <span>★ {minRatingFilter}+</span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {sortBy !== 'popular' && (
                        <button
                          type="button"
                          onClick={() => setSortBy('popular')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          <span>
                            {sortBy === 'newest'
                              ? lang === 'bn'
                                ? 'নতুন আগে'
                                : 'Newest'
                              : sortBy === 'price_asc'
                              ? lang === 'bn'
                                ? 'কম দাম আগে'
                                : 'Price ↑'
                              : lang === 'bn'
                              ? 'বেশি দাম আগে'
                              : 'Price ↓'}
                          </span>
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Mobile / Tablet Responsive Filter Controls (Includes Price Range, Discount, Rating, Stock & Reset) */}
                  <div
                    className={`${
                      mobileFilterOpen ? 'flex' : 'hidden sm:flex'
                    } lg:hidden flex-col gap-3 pt-3 border-t border-slate-100`}
                  >
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                      <select
                        value={priceFilter}
                        onChange={(e) => {
                          setPriceFilter(e.target.value as MarketplacePriceBracket);
                          setMinPriceSliderVal(priceBounds.minLimit);
                          setMaxPriceSliderVal(priceBounds.maxLimit);
                        }}
                        data-testid="customer-price-filter"
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          priceFilter !== 'ALL'
                            ? 'bg-orange-50 border-orange-300 text-[#EA580C]'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value="ALL">
                          {lang === 'bn' ? 'সকল মূল্য সীমা' : 'Price: All'}
                        </option>
                        <option value="UNDER_2000">
                          {lang === 'bn' ? '৳২,০০০ এর নিচে' : 'Under ৳2,000'}
                        </option>
                        <option value="2000_3500">
                          {lang === 'bn' ? '৳২,০০০ – ৳৩,৫০০' : '৳2,000 – ৳3,500'}
                        </option>
                        <option value="OVER_3500">
                          {lang === 'bn' ? '৳৩,৫০০ এর উপরে' : 'Above ৳3,500'}
                        </option>
                      </select>

                      <select
                        value={minDiscountFilter}
                        onChange={(e) => setMinDiscountFilter(Number(e.target.value))}
                        data-testid="mobile-discount-filter"
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          minDiscountFilter > 0
                            ? 'bg-orange-50 border-orange-300 text-[#EA580C]'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value={0}>
                          {lang === 'bn' ? 'সব ডিসকাউন্ট' : 'Discount: All'}
                        </option>
                        <option value={10}>10%+ Off</option>
                        <option value={15}>15%+ Off</option>
                        <option value={20}>20%+ Off</option>
                      </select>

                      <select
                        value={minRatingFilter}
                        onChange={(e) => setMinRatingFilter(Number(e.target.value))}
                        data-testid="mobile-rating-filter"
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          minRatingFilter > 0
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value={0}>
                          {lang === 'bn' ? 'সকল রেটিং' : 'Rating: All'}
                        </option>
                        <option value={4.5}>★ 4.5 &amp; Up</option>
                        <option value={4.8}>★ 4.8 &amp; Up</option>
                      </select>

                      <button
                        type="button"
                        data-testid="customer-instock-toggle"
                        onClick={() => setInStockOnly((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer select-none ${
                          inStockOnly
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${inStockOnly ? 'bg-white' : 'bg-emerald-500'}`} />
                        <span>{lang === 'bn' ? 'শুধু ইন স্টক' : 'In Stock Only'}</span>
                      </button>
                    </div>

                    {/* Mobile Single-Track Dual-Thumb Price Range Slider + Reset */}
                    {(() => {
                      const span = Math.max(1, priceBounds.maxLimit - priceBounds.minLimit);
                      const minPct = Math.max(0, Math.min(100, ((minPriceSliderVal - priceBounds.minLimit) / span) * 100));
                      const maxPct = Math.max(0, Math.min(100, ((maxPriceSliderVal - priceBounds.minLimit) / span) * 100));
                      const stepVal = mpDesign.filtering.priceStep || 100;
                      const minNearMax = minPriceSliderVal >= priceBounds.minLimit + span * 0.82;
                      return (
                        <div className="space-y-2.5 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700">
                              {lang === 'bn' ? 'মূল্য সীমা:' : 'Price Range:'}
                            </span>
                            <span className="text-xs font-mono font-bold text-[#EA580C] tabular-nums">
                              ৳{minPriceSliderVal.toLocaleString()} – ৳{maxPriceSliderVal.toLocaleString()}
                            </span>
                          </div>

                          <div className="relative h-7 flex items-center" data-testid="mobile-dual-price-range-track">
                            <div className="w-full h-1.5 rounded-full bg-slate-200 relative overflow-hidden">
                              <div
                                className="absolute top-0 bottom-0 bg-[#EA580C] rounded-full"
                                style={{
                                  left: `${minPct}%`,
                                  right: `${Math.max(0, 100 - maxPct)}%`,
                                }}
                              />
                            </div>
                            <input
                              type="range"
                              aria-label={lang === 'bn' ? 'সর্বনিম্ন মূল্য' : 'Minimum price'}
                              min={priceBounds.minLimit}
                              max={priceBounds.maxLimit}
                              step={stepVal}
                              value={minPriceSliderVal}
                              onChange={(e) => {
                                setPriceFilter('ALL');
                                const nextMin = Math.min(
                                  Number(e.target.value),
                                  Math.max(priceBounds.minLimit, maxPriceSliderVal - stepVal)
                                );
                                setMinPriceSliderVal(nextMin);
                              }}
                              data-testid="mobile-min-price-slider"
                              className={`dual-range-input dual-range-input-min absolute inset-0 w-full h-7 m-0 ${
                                minNearMax ? 'z-30' : 'z-20'
                              }`}
                            />
                            <input
                              type="range"
                              aria-label={lang === 'bn' ? 'সর্বোচ্চ মূল্য' : 'Maximum price'}
                              min={priceBounds.minLimit}
                              max={priceBounds.maxLimit}
                              step={stepVal}
                              value={maxPriceSliderVal}
                              onChange={(e) => {
                                setPriceFilter('ALL');
                                const nextMax = Math.max(
                                  Number(e.target.value),
                                  Math.min(priceBounds.maxLimit, minPriceSliderVal + stepVal)
                                );
                                setMaxPriceSliderVal(nextMax);
                              }}
                              data-testid="mobile-max-price-slider"
                              className={`dual-range-input dual-range-input-max absolute inset-0 w-full h-7 m-0 ${
                                minNearMax ? 'z-20' : 'z-30'
                              }`}
                            />
                          </div>

                          {hasActiveFilters && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                data-testid="mobile-reset-filters-btn"
                                onClick={handleResetAllFilters}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{lang === 'bn' ? 'সকল ফিল্টার রিসেট' : 'Reset All'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Product Grid */}
                {loadingCatalog ? (
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="h-64 sm:h-80 rounded-xl bg-white border border-slate-200 p-3 sm:p-4 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div
                    data-testid="empty-catalog-state"
                    className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-3"
                  >
                    <Package className="w-10 h-10 text-slate-400 mx-auto" />
                    <h3 className="text-base font-bold text-slate-800">
                      {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching products found'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      {lang === 'bn'
                        ? 'আপনার নির্বাচিত ফিল্টারের সাথে কোনো পণ্য মেলেনি। সকল ফিল্টার রিসেট করে সম্পূর্ণ ক্যাটালগ দেখুন।'
                        : 'No items match your active filters. Reset filters to view the full catalog.'}
                    </p>
                    <button
                      type="button"
                      data-testid="empty-state-reset-filters-btn"
                      onClick={handleResetAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#061A40] hover:bg-[#0B2559] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'সকল ফিল্টার রিসেট করুন' : 'Reset All Filters'}</span>
                    </button>
                  </div>
                ) : (
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-2 ${
                      mpDesign.responsive.desktopGridCols === 4
                        ? 'lg:grid-cols-4'
                        : mpDesign.responsive.desktopGridCols === 5
                        ? 'lg:grid-cols-5'
                        : 'lg:grid-cols-3'
                    } gap-3 sm:gap-5`}
                  >
                    {filteredProducts.map((product) => {
                      const isWished = wishlist.includes(product.id);
                      const isCompared = compareIds.includes(product.id);
                      const stockBadge = resolveProductStockStatusBadge(product, lang, stockStatusOverrides);
                      const discPct = resolveProductDiscountPercent(product);
                      const cardRadiusClass =
                        mpDesign.productCard.cardBorderRadius === '2xl'
                          ? 'rounded-2xl'
                          : mpDesign.productCard.cardBorderRadius === 'md'
                          ? 'rounded-lg'
                          : mpDesign.productCard.cardBorderRadius === 'none'
                          ? 'rounded-none'
                          : 'rounded-xl';

                      return (
                        <div
                          key={product.id}
                          data-testid={`customer-product-card-${product.id}`}
                          className={`bg-white border border-slate-200 ${cardRadiusClass} overflow-hidden flex flex-col justify-between hover:border-orange-300 hover:-translate-y-0.5 hover:shadow-md transition-all group`}
                        >
                          <div>
                            {/* Product Image Stage */}
                            <div className="relative h-40 sm:h-52 bg-slate-100 overflow-hidden">
                              <div
                                onClick={() => openProductDetail(product)}
                                className="w-full h-full cursor-pointer"
                              >
                                <ProductVisual
                                  title={product.title}
                                  category={product.category}
                                  imageUrl={product.images?.[0]}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>

                              {/* Discount Badge */}
                              {mpDesign.productCard.showDiscountBadge !== false && discPct > 0 && (
                                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#EA580C] text-white text-[10px] font-bold font-mono shadow-2xs">
                                  -{discPct}% OFF
                                </span>
                              )}

                              {/* Quick Action Icons: Wishlist, Compare, Quick View */}
                              <div className="absolute top-2 right-2 flex flex-col gap-1">
                                {mpDesign.productCard.showWishlistBtn !== false && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleWishlist(product.id)}
                                    data-testid={`wishlist-toggle-${product.id}`}
                                    title={lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
                                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border shadow-xs cursor-pointer transition-colors ${
                                      isWished
                                        ? 'bg-rose-600 text-white border-rose-600'
                                        : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white hover:text-rose-600'
                                    }`}
                                  >
                                    <Heart className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {mpDesign.productCard.showCompareBtn !== false && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCompare(product.id)}
                                    title={lang === 'bn' ? 'তুলনা করুন' : 'Compare'}
                                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border shadow-xs cursor-pointer transition-colors ${
                                      isCompared
                                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                                        : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white hover:text-[#EA580C]'
                                    }`}
                                  >
                                    <Scale className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openQuickView(product)}
                                  data-testid={`quick-view-btn-${product.id}`}
                                  title={lang === 'bn' ? 'কুইক ভিউ' : 'Quick View'}
                                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 text-slate-700 border border-slate-200 hover:bg-[#061A40] hover:text-white hover:border-[#061A40] flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Card Details */}
                            <div className="p-3 sm:p-4 space-y-1.5">
                              {(mpDesign.productCard.showCategoryName !== false ||
                                mpDesign.productCard.showProductCode !== false) && (
                                <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 gap-1">
                                  {mpDesign.productCard.showCategoryName !== false && (
                                    <span className="font-semibold text-[#EA580C] truncate">
                                      {product.category}
                                    </span>
                                  )}
                                  {mpDesign.productCard.showProductCode !== false && (
                                    <span className="font-mono text-[9px] sm:text-[11px] hidden xs:inline shrink-0">
                                      {product.publicCode}
                                    </span>
                                  )}
                                </div>
                              )}

                              <h3
                                onClick={() => openProductDetail(product)}
                                className="text-xs sm:text-sm font-bold text-[#061A40] line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] hover:text-[#EA580C] cursor-pointer leading-snug transition-colors"
                              >
                                {lang === 'bn' && product.titleBn ? product.titleBn : product.title}
                              </h3>

                              {mpDesign.productCard.showDescription && (
                                <p className="text-[11px] text-slate-500 line-clamp-1">
                                  {lang === 'bn' && product.descriptionBn
                                    ? product.descriptionBn
                                    : product.description}
                                </p>
                              )}

                              {/* Rating & Stock Status */}
                              {(mpDesign.productCard.showRating !== false ||
                                mpDesign.productCard.showStockStatus !== false) && (
                                <div className="flex items-center justify-between text-[10px] sm:text-xs pt-0.5">
                                  {mpDesign.productCard.showRating !== false ? (
                                    product.ratingCount > 0 ? (
                                      <div className="flex items-center gap-1 text-amber-500 font-semibold">
                                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                        <span className="tabular-nums">{product.ratingAverage}</span>
                                        {mpDesign.productCard.showReviewCount !== false && (
                                          <span className="text-slate-400 font-normal">
                                            ({product.ratingCount})
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        নতুন পণ্য
                                      </span>
                                    )
                                  ) : (
                                    <span />
                                  )}
                                  {mpDesign.productCard.showStockStatus !== false && (
                                    <span className={`text-[10px] sm:text-[11px] font-semibold ${stockBadge.textClass}`}>
                                      {product.inStock ? stockBadge.label : 'স্টক আউট'}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-1 pt-1 text-[10px]">
                                <span
                                  data-testid={`verified-seller-badge-${product.id}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold"
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>Zavora Verified Seller</span>
                                </span>
                                <span className="text-slate-500 inline-flex items-center gap-1">
                                  <Truck className="w-3 h-3" />
                                  <span>১-৪ দিন</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Price & Actions Footer */}
                          <div className="p-3 sm:px-4 sm:pb-4 sm:pt-2.5 border-t border-slate-100 space-y-2.5">
                            <div className="flex items-baseline gap-1.5 sm:gap-2">
                              <span className="text-sm sm:text-lg font-bold font-mono tabular-nums text-[#061A40]">
                                {formatBdt(product.sellingPriceBdt, lang)}
                              </span>
                              {mpDesign.productCard.showRegularPrice !== false &&
                                product.compareAtPriceBdt && (
                                  <span className="text-[10px] sm:text-xs font-mono text-slate-400 line-through tabular-nums">
                                    {formatBdt(product.compareAtPriceBdt, lang)}
                                  </span>
                                )}
                            </div>

                            {(() => {
                              const btnCfg = resolveProductCardButtonConfig(
                                mpDesign.productCard,
                                lang
                              );
                              const triggerAction = (
                                type: typeof btnCfg.primaryType,
                                prod: SanitizedCustomerProduct
                              ) => {
                                if (type === 'VIEW_DETAILS') {
                                  openProductDetail(prod);
                                } else if (type === 'QUICK_VIEW') {
                                  openQuickView(prod);
                                } else if (type === 'ORDER_NOW' || type === 'BUY_NOW') {
                                  handleAddToCart(prod, 1, undefined, true);
                                } else {
                                  handleAddToCart(prod, 1);
                                }
                              };
                              return (
                                <div
                                  className={`grid gap-1.5 sm:gap-2 ${
                                    btnCfg.showPrimary && btnCfg.showSecondary
                                      ? 'grid-cols-2'
                                      : 'grid-cols-1'
                                  }`}
                                >
                                  {btnCfg.showSecondary && (
                                    <button
                                      type="button"
                                      onClick={() => triggerAction(btnCfg.secondaryType, product)}
                                      data-testid={`view-product-btn-${product.id}`}
                                      className={`${btnCfg.sizeClass} min-h-[34px] sm:min-h-[36px] ${btnCfg.shapeClass} border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer text-center truncate transition-colors`}
                                    >
                                      {btnCfg.secondaryLabel}
                                    </button>
                                  )}
                                  {btnCfg.showPrimary && (
                                    <button
                                      type="button"
                                      disabled={!stockBadge.canPurchase}
                                      onClick={() => triggerAction(btnCfg.primaryType, product)}
                                      data-testid={`add-to-cart-btn-${product.id}`}
                                      style={{
                                        backgroundColor: btnCfg.primaryBgColor,
                                        color: btnCfg.primaryTextColor,
                                      }}
                                      className={`${btnCfg.sizeClass} min-h-[34px] sm:min-h-[36px] ${btnCfg.shapeClass} hover:opacity-90 disabled:opacity-40 font-semibold cursor-pointer text-center truncate transition-all`}
                                    >
                                      {btnCfg.primaryLabel}
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            SECTION 3: PRODUCT DETAILS PAGE (WHITE-LABEL)
        ==================================================================== */}
        {activeSection === 'PRODUCT_DETAIL' && selectedProduct && (() => {
          const pdpStockBadge = resolveProductStockStatusBadge(
            selectedProduct,
            lang,
            stockStatusOverrides
          );
          return (
          <div className="space-y-6 sm:space-y-8">
            {/* Top Navigation Bar: Icon-Only Back Button + Product Category, Code & SKU */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-testid="pdp-top-back-btn"
                  onClick={handleProductDetailBack}
                  title={lang === 'bn' ? 'ফিরে যান' : 'Back'}
                  aria-label={lang === 'bn' ? 'ফিরে যান' : 'Back'}
                  className="w-9 h-9 rounded-lg bg-[#061A40] hover:bg-[#EA580C] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <span
                  data-testid="pdp-top-category-badge"
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold"
                >
                  {selectedProduct.category}
                </span>

                <span
                  data-testid="pdp-top-code-sku"
                  className="font-mono text-xs text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg"
                >
                  Code: {selectedProduct.publicCode} · SKU: {selectedProduct.sku}
                </span>
              </div>

              {productHistoryStack.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setProductHistoryStack([]);
                    setActiveSection('MARKETPLACE');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-[#EA580C] cursor-pointer"
                >
                  {lang === 'bn' ? 'সকল পণ্যে ফিরে যান →' : 'Return to Main Marketplace →'}
                </button>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              {/* Left 5 Columns: Interactive Hover Zoom Image Gallery (No Hover-to-Zoom Text Overlay) */}
              <div className="lg:col-span-5 space-y-3">
                <div
                  data-testid="pdp-image-zoom-container"
                  onMouseEnter={() => setImageZoomActive(true)}
                  onMouseLeave={() => setImageZoomActive(false)}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                    setImageZoomPos({ x, y });
                  }}
                  className="relative h-80 sm:h-96 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 cursor-zoom-in select-none"
                >
                  <div
                    className="w-full h-full transition-transform duration-200 ease-out"
                    style={{
                      transform: imageZoomActive ? 'scale(1.95)' : 'scale(1)',
                      transformOrigin: `${imageZoomPos.x}% ${imageZoomPos.y}%`,
                    }}
                  >
                    <ProductVisual
                      title={selectedProduct.title}
                      category={selectedProduct.category}
                      imageUrl={selectedProduct.images?.[0]}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{lang === 'bn' ? 'মানসম্মত পণ্য' : 'Quality Checked'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>{lang === 'bn' ? 'দ্রুত ডেলিভারি' : 'Fast Delivery'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{lang === 'bn' ? '৭ দিনের রিটার্ন' : '7-Day Return'}</span>
                  </div>
                </div>
              </div>

              {/* Right 7 Columns: Specifications, Variant Selector, Pricing & Actions */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span
                    data-testid="pdp-stock-status-badge"
                    className={`px-3 py-1 rounded-lg font-bold ${pdpStockBadge.badgeClass}`}
                  >
                    {selectedProduct.inStock ? 'ইন স্টক' : 'স্টক আউট'}
                  </span>
                  <span
                    data-testid="pdp-verified-seller-badge"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Zavora Verified Seller</span>
                  </span>
                  <div className="flex items-center gap-1 text-amber-600 font-bold bg-amber-50/80 border border-amber-200 px-2.5 py-1 rounded-lg">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>
                      {selectedProduct.ratingCount > 0
                        ? `${selectedProduct.ratingAverage} / 5.0 (${selectedProduct.ratingCount})`
                        : 'নতুন পণ্য'}
                    </span>
                  </div>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {lang === 'bn' && selectedProduct.titleBn
                    ? selectedProduct.titleBn
                    : selectedProduct.title}
                </h1>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-baseline gap-3">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {formatBdt(selectedProduct.sellingPriceBdt, lang)}
                  </span>
                  {selectedProduct.compareAtPriceBdt && (
                    <>
                      <span className="text-sm font-mono text-slate-400 line-through">
                        {formatBdt(selectedProduct.compareAtPriceBdt, lang)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-xs font-bold font-mono">
                        {lang === 'bn'
                          ? `${selectedProduct.discountPercent}% ছাড়`
                          : `SAVE ${selectedProduct.discountPercent}%`}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'bn' && selectedProduct.descriptionBn
                    ? selectedProduct.descriptionBn
                    : selectedProduct.description}
                </p>

                {/* Variant Selection */}
                {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase">
                      {selectedProduct.variants[0].label ||
                        (lang === 'bn' ? 'অপশন নির্বাচন করুন' : 'Select Option')}:{' '}
                      <span className="text-indigo-700">{detailVariant}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(selectedProduct.variants?.[0]?.options || []).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setDetailVariant(opt)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            detailVariant === opt
                              ? 'bg-[#1E1B4B] text-white border-[#1E1B4B]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity Selector & Primary Actions */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => setDetailQty(Math.max(1, detailQty - 1))}
                      className="p-2.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-4 text-sm font-mono font-bold">{detailQty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQty(Math.min(selectedProduct.stockQuantity, detailQty + 1))
                      }
                      className="p-2.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!pdpStockBadge.canPurchase}
                    onClick={() =>
                      handleAddToCart(selectedProduct, detailQty, detailVariant, false)
                    }
                    data-testid="detail-add-to-cart-btn"
                    className="px-6 py-2.5 rounded-lg bg-[#061A40] hover:bg-[#EA580C] disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    {lang === 'bn' ? 'শপিং ব্যাগে যোগ করুন' : 'Add to Cart'}
                  </button>

                  <button
                    type="button"
                    disabled={!pdpStockBadge.canPurchase}
                    onClick={() =>
                      handleAddToCart(selectedProduct, detailQty, detailVariant, true)
                    }
                    data-testid="detail-buy-now-btn"
                    className="px-6 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'bn' ? 'এখনই কিনুন' : 'Buy Now'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(selectedProduct.id)}
                    className="p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-rose-600 cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    data-testid="open-seller-chat-btn"
                    onClick={() => setSellerChatOpen(true)}
                    className="px-4 py-2.5 rounded-lg border border-[#061A40] bg-white hover:bg-slate-50 text-[#061A40] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>সেলারের সাথে চ্যাট</span>
                  </button>
                </div>

                {/* Delivery & Return Policy Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-indigo-600" />
                      <span>
                        {lang === 'bn' ? 'ডেলিভারি চার্জ ও সময়' : 'Delivery & Charges'}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      {lang === 'bn'
                        ? `ঢাকার ভেতরে: ${formatBdt(platformDeliveryCharges.insideDhakaBdt, lang)} (১–২ দিন) · ঢাকার বাইরে: ${formatBdt(platformDeliveryCharges.outsideDhakaBdt, lang)} (২–৪ দিন)।`
                        : `Inside Dhaka: ${formatBdt(platformDeliveryCharges.insideDhakaBdt, lang)} (1–2 Days) · Outside Dhaka: ${formatBdt(platformDeliveryCharges.outsideDhakaBdt, lang)} (2–4 Days).`}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4 text-emerald-600" />
                      <span>
                        {lang === 'bn'
                          ? 'রিটার্ন ও ওয়ারেন্টি নীতিমালা'
                          : 'Return & Replacement Policy'}
                      </span>
                    </div>
                    <p className="text-slate-600">{selectedProduct.returnPolicy}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Structured Product Details: Description, Specifications & Customer Reviews Tabs + Sections */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  data-testid="pdp-tab-description"
                  onClick={() => setPdpActiveTab('DESCRIPTION')}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                    pdpActiveTab === 'DESCRIPTION'
                      ? 'bg-[#061A40] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn' ? 'পণ্যের বিবরণ (Description)' : 'Product Description'}
                </button>
                <button
                  type="button"
                  data-testid="pdp-tab-specifications"
                  onClick={() => setPdpActiveTab('SPECIFICATIONS')}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                    pdpActiveTab === 'SPECIFICATIONS'
                      ? 'bg-[#061A40] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn' ? 'স্পেসিফিকেশন (Specifications)' : 'Specifications'}
                </button>
                <button
                  type="button"
                  data-testid="pdp-tab-reviews"
                  onClick={() => setPdpActiveTab('REVIEWS')}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                    pdpActiveTab === 'REVIEWS'
                      ? 'bg-[#061A40] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn'
                    ? `কাস্টমার রিভিউ (${(selectedProduct.reviews || []).length})`
                    : `Customer Reviews (${(selectedProduct.reviews || []).length})`}
                </button>
              </div>

              {/* Description & Specifications Content */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="space-y-2" data-testid="pdp-description-panel">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#061A40]">
                      {lang === 'bn' ? 'পণ্যের বিস্তারিত বিবরণ (Description)' : 'Detailed Product Description'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {lang === 'bn' && selectedProduct.descriptionBn
                        ? selectedProduct.descriptionBn
                        : selectedProduct.description}
                    </p>
                  </div>

                  {/* Specifications Table */}
                  <div className="space-y-2 pt-2" data-testid="pdp-specifications-panel">
                    <h3 className="text-sm font-extrabold text-[#061A40]">
                      {lang === 'bn' ? 'পণ্যের স্পেসিফিকেশন (Technical Specifications)' : 'Product Specifications'}
                    </h3>
                    <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                      {[
                        {
                          label: lang === 'bn' ? 'ক্যাটাগরি' : 'Category',
                          value: selectedProduct.category,
                        },
                        {
                          label: lang === 'bn' ? 'প্রোডাক্ট কোড ও SKU' : 'Product Code & SKU',
                          value: `${selectedProduct.publicCode} / ${selectedProduct.sku}`,
                        },
                        {
                          label: lang === 'bn' ? 'উপলব্ধ ভ্যারিয়েন্ট' : 'Available Options',
                          value:
                            selectedProduct.variants?.[0]?.options?.join(', ') || 'Standard Edition',
                        },
                        {
                          label: lang === 'bn' ? 'স্টক স্ট্যাটাস' : 'Stock Availability',
                          value: pdpStockBadge.label,
                        },
                        {
                          label: lang === 'bn' ? 'কোয়ালিটি ও ওয়ারেন্টি' : 'Quality & Return Policy',
                          value: selectedProduct.returnPolicy || '7-Day Easy Replacement & Refund',
                        },
                      ].map((row, idx) => (
                        <div
                          key={row.label}
                          className={`grid grid-cols-3 px-3.5 py-2.5 ${
                            idx % 2 === 0 ? 'bg-slate-50/80' : 'bg-white'
                          } border-b last:border-b-0 border-slate-100`}
                        >
                          <span className="font-bold text-slate-600">{row.label}</span>
                          <span className="col-span-2 font-semibold text-slate-900">{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Customer Reviews List & Write Review Form */}
                <div className="lg:col-span-5 space-y-4" data-testid="pdp-reviews-panel">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {lang === 'bn'
                          ? `কাস্টমার রিভিউ (${(selectedProduct.reviews || []).length})`
                          : `Customer Reviews (${(selectedProduct.reviews || []).length})`}
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                        {selectedProduct.ratingCount > 0
                          ? `★ ${selectedProduct.ratingAverage} / 5.0`
                          : 'নতুন'}
                      </span>
                    </div>
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      {(selectedProduct.reviews || []).length === 0 ? (
                        <div
                          data-testid="pdp-no-reviews-empty"
                          className="p-4 rounded-xl bg-white border border-slate-200 text-center text-xs text-slate-500"
                        >
                          এখনো কোনো রিভিউ নেই। প্রথম রিভিউ দিন!
                        </div>
                      ) : (
                        (selectedProduct.reviews || []).map((rev) => (
                          <div
                            key={rev.id}
                            className="p-3 rounded-xl bg-white border border-slate-200 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{rev.reviewerName}</span>
                              <span className="text-amber-500 font-bold">{'★'.repeat(rev.rating)}</span>
                            </div>
                            <p className="text-slate-700">
                              {lang === 'bn' && rev.commentBn ? rev.commentBn : rev.commentEn}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmitReview}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                      {lang === 'bn' ? 'আপনার মতামত ও রেটিং দিন' : 'Write a Customer Review'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'আপনার নাম' : 'Your Name'} *
                        </label>
                        <input
                          type="text"
                          required
                          value={reviewName}
                          onChange={(e) => setReviewName(e.target.value)}
                          placeholder={customerProfile?.fullName || 'Enter your name'}
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'রেটিং' : 'Rating'}
                        </label>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value={5}>5 Stars — Excellent</option>
                          <option value={4}>4 Stars — Good</option>
                          <option value={3}>3 Stars — Average</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'মতামত' : 'Review Comment'} *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="w-full py-2 rounded-lg bg-[#061A40] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      {lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
                    </button>
                  </form>
                </div>
              </div>
            </div>

            {/* Related Products Section with Prominent Back Button Above & Vertical Mobile Stack (No Horizontal Scrollbar) */}
            {relatedProductsForDetail.length > 0 && (
              <div
                data-testid="related-products-section"
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="related-products-back-btn"
                        onClick={handleProductDetailBack}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#061A40] hover:bg-[#EA580C] text-white text-xs font-extrabold transition-colors cursor-pointer shadow-2xs"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>
                          {productHistoryStack.length > 0
                            ? lang === 'bn'
                              ? `ব্যাক (${
                                  productHistoryStack[productHistoryStack.length - 1].titleBn ||
                                  productHistoryStack[productHistoryStack.length - 1].title
                                })`
                              : `Back (${productHistoryStack[productHistoryStack.length - 1].title})`
                            : lang === 'bn'
                            ? 'ব্যাক (মেইন মার্কেটপ্লেস)'
                            : 'Back (Main Marketplace)'}
                        </span>
                      </button>
                      <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-orange-50 text-[#EA580C] font-bold border border-orange-200">
                        {lang === 'bn' ? 'রিলেটেড প্রোডাক্ট' : 'RELATED PRODUCTS'}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1.5">
                      {lang === 'bn'
                        ? 'সম্পর্কিত আরও বিভিন্ন ধরনের পণ্য (Related Products)'
                        : 'Related Products You May Also Like'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProductHistoryStack([]);
                      setSelectedCategory('ALL');
                      setActiveSection('MARKETPLACE');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{lang === 'bn' ? 'সকল পণ্য দেখুন' : 'View All Products'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Vertical Stack of Horizontal Cards on Mobile (No Horizontal Scrollbar), 4-Col Grid on Desktop */}
                <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
                  {relatedProductsForDetail.map((relProd) => {
                    const isWished = wishlist.includes(relProd.id);
                    const hasDiscount =
                      relProd.compareAtPriceBdt &&
                      relProd.compareAtPriceBdt > relProd.sellingPriceBdt;
                    return (
                      <div
                        key={relProd.id}
                        data-testid={`related-product-card-${relProd.id}`}
                        className="group bg-white border border-slate-200 hover:border-orange-300 rounded-xl overflow-hidden flex flex-row sm:flex-col justify-between transition-all hover:shadow-md"
                      >
                        {/* Image Side (Compact Horizontal on Mobile, Top Aspect on Desktop) */}
                        <div
                          onClick={() => openProductDetail(relProd)}
                          className="relative w-28 sm:w-full shrink-0 sm:aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                        >
                          <ProductVisual
                            title={relProd.title}
                            category={relProd.category}
                            imageUrl={(relProd as any).imageUrl || relProd.images?.[0]}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute top-1.5 left-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-semibold">
                              {relProd.category}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleWishlist(relProd.id);
                            }}
                            aria-label="Save to Wishlist"
                            className={`hidden sm:flex absolute top-2 right-2 w-7 h-7 rounded-full items-center justify-center border transition-colors cursor-pointer ${
                              isWished
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-white'
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Content & Actions Side */}
                        <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500">
                              <span className="font-mono truncate">{relProd.publicCode || relProd.sku}</span>
                              <span className="flex items-center gap-0.5 text-amber-600 font-semibold shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {relProd.ratingAverage}
                              </span>
                            </div>

                            <h3
                              onClick={() => openProductDetail(relProd)}
                              className="text-xs sm:text-sm font-bold text-slate-900 hover:text-[#EA580C] line-clamp-2 cursor-pointer leading-snug"
                            >
                              {lang === 'bn' && relProd.titleBn ? relProd.titleBn : relProd.title}
                            </h3>

                            <div className="flex items-baseline gap-1.5 pt-0.5">
                              <span className="text-sm sm:text-base font-extrabold text-[#061A40] font-mono">
                                {formatBdt(relProd.sellingPriceBdt, lang)}
                              </span>
                              {hasDiscount && (
                                <span className="text-[10px] sm:text-xs text-slate-400 line-through font-mono">
                                  {formatBdt(relProd.compareAtPriceBdt!, lang)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-1.5 sm:gap-2">
                            <button
                              type="button"
                              onClick={() => openProductDetail(relProd)}
                              data-testid={`related-view-btn-${relProd.id}`}
                              className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer truncate"
                            >
                              {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
                            </button>
                            <button
                              type="button"
                              disabled={!relProd.inStock}
                              onClick={() => handleAddToCart(relProd, 1)}
                              data-testid={`related-add-cart-${relProd.id}`}
                              className="py-1.5 px-2 rounded-lg bg-[#061A40] hover:bg-[#EA580C] disabled:bg-slate-300 text-white text-[11px] font-semibold cursor-pointer truncate transition-colors"
                            >
                              {relProd.inStock
                                ? lang === 'bn'
                                  ? '+ ব্যাগ'
                                  : '+ Bag'
                                : lang === 'bn'
                                ? 'স্টক শেষ'
                                : 'Sold Out'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          );
        })()}

        {/* ====================================================================
            SECTION 4: UNIFIED SHOPPING CART (ZERO RESELLER GROUPING)
        ==================================================================== */}
        {activeSection === 'CART' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900">
                {lang === 'bn' ? 'আপনার শপিং ব্যাগ' : 'Your Unified Shopping Bag'}
              </h1>
              <button
                onClick={() => setActiveSection('MARKETPLACE')}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                ← {lang === 'bn' ? 'আরও কেনাকাটা করুন' : 'Continue Shopping'}
              </button>
            </div>

            {enrichedCart.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-800">
                  {lang === 'bn'
                    ? 'আপনার শপিং ব্যাগ বর্তমানে খালি'
                    : 'Your shopping bag is currently empty'}
                </h3>
                <button
                  onClick={() => setActiveSection('MARKETPLACE')}
                  className="px-5 py-2.5 rounded-lg bg-[#1E1B4B] text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'পণ্য ব্রাউজ করুন' : 'Explore Products'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Cart Items List */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {enrichedCart.map((item) => (
                    <div
                      key={`${item.productId}-${item.selectedVariant}`}
                      data-testid={`cart-item-row-${item.productId}`}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                          <ProductVisual
                            title={item.product.title}
                            category={item.product.category}
                            imageUrl={item.product.images?.[0]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-slate-900">
                            {lang === 'bn' && item.product.titleBn
                              ? item.product.titleBn
                              : item.product.title}
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            Variant: {item.selectedVariant} · Unit:{' '}
                            {formatBdt(item.product.sellingPriceBdt, lang)}
                          </div>
                          <div className="flex items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (!wishlist.includes(item.productId)) {
                                  handleToggleWishlist(item.productId);
                                }
                                handleRemoveFromCart(item.productId, item.selectedVariant);
                              }}
                              className="text-[11px] text-indigo-700 hover:underline cursor-pointer"
                            >
                              {lang === 'bn' ? 'উইশলিস্টে সরান' : 'Save to Wishlist'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveFromCart(item.productId, item.selectedVariant)
                              }
                              className="text-[11px] text-red-600 hover:underline cursor-pointer"
                            >
                              {lang === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center">
                        <div className="flex items-center border border-slate-200 rounded-lg">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQty(item.productId, item.selectedVariant, -1)
                            }
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-mono font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQty(item.productId, item.selectedVariant, 1)
                            }
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-right font-mono font-bold text-sm text-slate-900 w-24">
                          {formatBdt(item.lineTotalBdt, lang)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Summary & Proceed to Checkout */}
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-slate-900">
                    {lang === 'bn' ? 'অর্ডার সারসংক্ষেপ' : 'Order Summary'}
                  </h2>

                  {/* Coupon Code Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chkCoupon}
                      onChange={(e) => setChkCoupon(e.target.value.toUpperCase())}
                      placeholder={lang === 'bn' ? 'কুপন কোড লিখুন' : 'Enter coupon code'}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCouponInCheckout}
                      className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      {lang === 'bn' ? 'প্রয়োগ' : 'Apply'}
                    </button>
                  </div>

                  <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}
                      </span>
                      <span className="font-mono font-semibold">
                        {formatBdt(cartSubtotalBdt, lang)}
                      </span>
                    </div>
                    {cartDiscountBdt > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Discount ({appliedCoupon})</span>
                        <span className="font-mono">-{formatBdt(cartDiscountBdt, lang)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Estimated Delivery'}
                      </span>
                      <span className="font-mono font-semibold">
                        {cartDeliveryFeeBdt === 0
                          ? lang === 'bn'
                            ? 'ফ্রি ডেলিভারি'
                            : 'FREE'
                          : formatBdt(cartDeliveryFeeBdt, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2.5">
                      <span>{lang === 'bn' ? 'সর্বমোট প্রদেয়' : 'Total Payable'}</span>
                      <span className="font-mono text-indigo-700">
                        {formatBdt(cartTotalPayableBdt, lang)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      setActiveSection('CHECKOUT');
                    }}
                    data-testid="proceed-to-checkout-btn"
                    className="w-full py-3 rounded-xl bg-[#1E1B4B] hover:bg-indigo-900 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>
                      {lang === 'bn' ? 'চেকআউট সম্পন্ন করুন' : 'Proceed to Unified Checkout'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            SECTION 5: CUSTOMER WISHLIST
        ==================================================================== */}
        {activeSection === 'WISHLIST' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900">
                {lang === 'bn' ? 'আপনার পছন্দের তালিকা (Wishlist)' : 'Your Saved Wishlist'}
              </h1>
              <button
                onClick={() => setActiveSection('MARKETPLACE')}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                ← {lang === 'bn' ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}
              </button>
            </div>

            {wishlistProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                <Heart className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm text-slate-600">
                  {lang === 'bn'
                    ? 'আপনার উইশলিস্টে এখনো কোনো পণ্য যোগ করা হয়নি।'
                    : 'No products saved in your wishlist yet.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {(Array.isArray(wishlistProducts) ? wishlistProducts : []).map((prod) => (
                  <div
                    key={prod.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="h-44 rounded-lg bg-slate-100 overflow-hidden">
                        <ProductVisual
                          title={prod.title}
                          category={prod.category}
                          imageUrl={prod.images?.[0]}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {lang === 'bn' && prod.titleBn ? prod.titleBn : prod.title}
                      </h3>
                      <div className="text-base font-bold font-mono text-indigo-700">
                        {formatBdt(prod.sellingPriceBdt, lang)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleAddToCart(prod, 1);
                          handleToggleWishlist(prod.id);
                        }}
                        className="flex-1 py-2 rounded-lg bg-[#1E1B4B] text-white text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'bn' ? 'ব্যাগে সরান' : 'Move to Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleWishlist(prod.id)}
                        className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            PRODUCT COMPARISON VIEW
        ==================================================================== */}
        {activeSection === 'COMPARE' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-slate-900">
                {lang === 'bn' ? 'পণ্য তুলনা (Product Comparison)' : 'Product Comparison'}
              </h1>
              <button
                onClick={() => setActiveSection('MARKETPLACE')}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                ← {lang === 'bn' ? 'মার্কেটপ্লেসে ফিরুন' : 'Back to Marketplace'}
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="p-4 font-bold text-slate-600">
                      {lang === 'bn' ? 'বৈশিষ্ট্য' : 'Attribute'}
                    </th>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <th key={p.id} className="p-4 font-bold text-slate-900 min-w-[200px]">
                        {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-4 font-semibold text-slate-600">
                      {lang === 'bn' ? 'মূল্য (৳)' : 'Price (BDT)'}
                    </td>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <td key={p.id} className="p-4 font-mono font-bold text-indigo-700">
                        {formatBdt(p.sellingPriceBdt, lang)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-600">
                      {lang === 'bn' ? 'ক্যাটাগরি ও কোড' : 'Category & Code'}
                    </td>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <td key={p.id} className="p-4">
                        {p.category} ({p.publicCode})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-600">
                      {lang === 'bn' ? 'রেটিং' : 'Rating'}
                    </td>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <td key={p.id} className="p-4 font-semibold text-amber-600">
                        ★ {p.ratingAverage} ({p.ratingCount} {lang === 'bn' ? 'রিভিউ' : 'reviews'})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-600">
                      {lang === 'bn' ? 'স্টক স্ট্যাটাস' : 'Availability'}
                    </td>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <td key={p.id} className="p-4">
                        {p.inStock
                          ? lang === 'bn'
                            ? 'ইন স্টক'
                            : 'In Stock'
                          : lang === 'bn'
                          ? 'স্টক আউট'
                          : 'Out of Stock'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-600">
                      {lang === 'bn' ? 'অ্যাকশন' : 'Action'}
                    </td>
                    {(Array.isArray(compareProducts) ? compareProducts : []).map((p) => (
                      <td key={p.id} className="p-4">
                        <button
                          onClick={() => handleAddToCart(p, 1)}
                          className="px-3 py-1.5 rounded bg-[#1E1B4B] text-white font-semibold cursor-pointer"
                        >
                          {lang === 'bn' ? '+ কার্টে যোগ করুন' : '+ Add to Cart'}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
            SECTION 6: UNIFIED MULTI-RESELLER CHECKOUT (WHITE-LABEL)
        ==================================================================== */}
        {activeSection === 'CHECKOUT' && (
          <div className="space-y-6">
            {confirmedOrder ? (
              <div
                data-testid="customer-order-confirmation-card"
                className="bg-white border border-emerald-200 rounded-2xl p-8 max-w-2xl mx-auto text-center space-y-5"
              >
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!'
                    : 'Your Zavora Express Order is Confirmed!'}
                </h1>
                <p className="text-xs text-slate-600">
                  {lang === 'bn'
                    ? 'আপনার অর্ডারটি Zavora Express ফুলফিলমেন্ট সিস্টেমে নথিভুক্ত হয়েছে।'
                    : 'Your order has been verified and queued for dispatch by Zavora Express.'}
                </p>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{lang === 'bn' ? 'অর্ডার নম্বর:' : 'Order Number:'}</span>
                    <span
                      data-testid="confirmed-customer-order-number"
                      className="font-mono font-bold text-indigo-700"
                    >
                      {confirmedOrder.orderNumber}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{lang === 'bn' ? 'অর্ডার স্ট্যাটাস:' : 'Status:'}</span>
                    <span className="font-bold text-emerald-700">
                      {confirmedOrder.orderStatus || 'PLACED'}
                    </span>
                  </div>
                  {confirmedOrder.estimatedDeliveryBn && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'bn' ? 'সম্ভাব্য ডেলিভারি:' : 'Estimated Delivery:'}</span>
                      <span className="font-semibold text-slate-900">
                        {confirmedOrder.estimatedDeliveryBn}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">{lang === 'bn' ? 'ক্রেতা:' : 'Customer:'}</span>
                    <span className="font-semibold">
                      {confirmedOrder.customerName} ({confirmedOrder.customerPhone})
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 shrink-0">{lang === 'bn' ? 'ডেলিভারি ঠিকানা:' : 'Delivery Address:'}</span>
                    <span className="font-medium text-right">
                      {[confirmedOrder.shippingAddress, confirmedOrder.thanaArea, confirmedOrder.district]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                  {Array.isArray(confirmedOrder.storeParcels) && confirmedOrder.storeParcels.length > 1 && (
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <div className="text-[11px] font-bold text-slate-700">
                        {lang === 'bn'
                          ? `মোট ${confirmedOrder.storeParcels.length} টি পার্সেলে ডেলিভারি হবে`
                          : `Will be delivered in ${confirmedOrder.storeParcels.length} parcels`}
                      </div>
                      {confirmedOrder.storeParcels.map((p: any, idx: number) => (
                        <div key={p.parcelId || idx} className="flex justify-between text-[11px] text-slate-600">
                          <span>{lang === 'bn' ? `পার্সেল ${idx + 1}` : `Parcel ${idx + 1}`}</span>
                          <span className="font-mono">
                            {formatBdt(p.subtotalBdt, lang)} + ডেলিভারি {formatBdt(p.deliveryChargeBdt, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm">
                    <span>{lang === 'bn' ? `সর্বমোট প্রদেয় (${confirmedOrder.paymentMethod}):` : `Total Payable (${confirmedOrder.paymentMethod}):`}</span>
                    <span className="font-mono text-emerald-700">
                      {formatBdt(confirmedOrder.totalAmountBdt, lang)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setInvoiceModalOrder(confirmedOrder)}
                    data-testid="open-customer-invoice-btn"
                    className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{lang === 'bn' ? 'অফিসিয়াল ইনভয়েস দেখুন' : 'View Official Invoice'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackOrderInput(confirmedOrder.orderNumber);
                      setTrackedOrderResult(confirmedOrder);
                      setActiveSection('TRACK_ORDER');
                    }}
                    className="px-4 py-2.5 rounded-lg bg-[#1E1B4B] text-white text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'bn' ? 'অর্ডার ট্র্যাক করুন' : 'Track Order Status'}
                  </button>
                </div>
              </div>
            ) : enrichedCart.length === 0 ? (
              <div
                data-testid="empty-checkout-guard"
                className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto"
              >
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-900">
                    {lang === 'bn' ? 'আপনার কার্ট খালি আছে' : 'Your cart is empty'}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {lang === 'bn'
                      ? 'অর্ডার কনফার্ম করার আগে মার্কেটপ্লেস থেকে অন্তত একটি পণ্য কার্টে যোগ করুন।'
                      : 'Please add at least one product from the marketplace before placing an order.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('MARKETPLACE')}
                  className="px-5 py-2.5 rounded-xl bg-[#061A40] hover:bg-[#0B2559] text-white text-xs font-bold cursor-pointer"
                >
                  {lang === 'bn' ? 'পণ্য দেখুন' : 'Browse Products'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handlePlaceOrder}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h2 className="text-lg font-bold text-slate-900">
                      {lang === 'bn'
                        ? 'ডেলিভারি ও ক্রেতার তথ্য'
                        : 'Delivery & Customer Information'}
                    </h2>
                    {customerProfile?.addresses?.length > 0 && (
                      <select
                        onChange={(e) => {
                          const addr = customerProfile.addresses.find(
                            (a: any) => a.id === e.target.value
                          );
                          if (addr) {
                            const nextDistrict = addr.district || '';
                            setChkName(addr.recipientName);
                            setChkPhone(addr.phone);
                            setChkDistrict(nextDistrict);
                            setChkThanaArea(addr.thanaArea || '');
                            setChkCityZone(nextDistrict ? deriveCityZoneFromDistrict(nextDistrict) : 'INSIDE_DHAKA');
                            setChkAddress(addr.fullAddress);
                          }
                        }}
                        className="px-2.5 py-1 border border-indigo-200 rounded-lg text-xs bg-indigo-50 text-indigo-900 font-semibold"
                      >
                        <option value="">
                          {lang === 'bn' ? 'সংরক্ষিত ঠিকানা বেছে নিন' : 'Fill from Address Book'}
                        </option>
                        {(customerProfile?.addresses || []).map((a: any) => (
                          <option key={a.id} value={a.id}>
                            {a.label} — {a.fullAddress}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'গ্রাহকের পূর্ণ নাম *' : 'Customer Full Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={chkName}
                        onChange={(e) => setChkName(e.target.value)}
                        data-testid="checkout-name-input"
                        placeholder={lang === 'bn' ? 'আপনার নাম লিখুন' : 'Enter your name'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                      </label>
                      <input
                        type="tel"
                        required
                        value={chkPhone}
                        onChange={(e) => setChkPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        data-testid="checkout-phone-input"
                        placeholder="017XXXXXXXX"
                        maxLength={11}
                        className={`w-full px-3 py-2 border rounded-lg text-xs font-mono tracking-wider ${
                          chkPhone && (!/^01[3-9]/.test(chkPhone) || chkPhone.length < 11)
                            ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:border-rose-600'
                            : 'border-slate-300 bg-white text-slate-900 focus:border-indigo-600'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'জেলা (District) *' : 'District *'}
                      </label>
                      <select
                        required
                        value={chkDistrict}
                        data-testid="checkout-district-select"
                        onChange={(e) => {
                          const next = e.target.value;
                          setChkDistrict(next);
                          if (next) setChkCityZone(deriveCityZoneFromDistrict(next));
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-medium text-slate-900"
                      >
                        <option value="">
                          {lang === 'bn' ? 'জেলা নির্বাচন করুন' : 'Select District'}
                        </option>
                        {BANGLADESH_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'থানা / এলাকা *' : 'Thana / Area *'}
                      </label>
                      <input
                        type="text"
                        value={chkThanaArea}
                        data-testid="checkout-thana-input"
                        onChange={(e) => setChkThanaArea(e.target.value)}
                        placeholder={lang === 'bn' ? 'যেমন: মিরপুর, উত্তরা, টঙ্গী' : 'e.g. Mirpur, Uttara, Tongi'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-700">
                      {!chkDistrict
                        ? lang === 'bn'
                          ? 'ডেলিভারি জোন দেখতে জেলা নির্বাচন করুন'
                          : 'Select district to view delivery zone'
                        : deriveCityZoneFromDistrict(chkDistrict) === 'INSIDE_DHAKA'
                        ? lang === 'bn'
                          ? 'ডেলিভারি জোন: ঢাকার ভিতরে'
                          : 'Delivery Zone: Inside Dhaka'
                        : lang === 'bn'
                        ? 'ডেলিভারি জোন: ঢাকার বাইরে'
                        : 'Delivery Zone: Outside Dhaka'}
                    </span>
                    <span className="font-mono font-bold text-indigo-700">
                      {chkDistrict
                        ? `${formatBdt(perParcelDeliveryFeeBdt, lang)} / ${lang === 'bn' ? 'পার্সেল' : 'parcel'}`
                        : '—'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'সম্পূর্ণ ডেলিভারি ঠিকানা *' : 'Full Delivery Address *'}
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={chkAddress}
                      onChange={(e) => setChkAddress(e.target.value)}
                      data-testid="checkout-address-input"
                      placeholder="House, Road, Area, Thana"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {lang === 'bn'
                        ? 'ডেলিভারি নির্দেশনা (ঐচ্ছিক)'
                        : 'Delivery Instructions (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={chkInstructions}
                      onChange={(e) => setChkInstructions(e.target.value)}
                      placeholder="e.g. Call before delivery, leave with security guard"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-2">
                      {lang === 'bn' ? 'পেমেন্ট মাধ্যম (Payment Method)' : 'Payment Method'}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                      <button
                        type="button"
                        onClick={() => setChkPaymentMethod('COD')}
                        className={`p-2.5 sm:p-3 rounded-2xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          chkPaymentMethod === 'COD'
                            ? 'bg-emerald-50/90 border-emerald-600 text-emerald-950 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <CodLogo />
                        <span className="text-[10px] sm:text-xs font-bold leading-tight text-center">
                          {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setChkPaymentMethod('BKASH')}
                        className={`p-2.5 sm:p-3 rounded-2xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          chkPaymentMethod === 'BKASH'
                            ? 'bg-pink-50/90 border-[#E2136E] text-[#E2136E] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <BkashLogo />
                        <span className="text-[10px] sm:text-xs font-bold leading-tight text-center">
                          bKash
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setChkPaymentMethod('NAGAD')}
                        className={`p-2.5 sm:p-3 rounded-2xl border text-xs font-bold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          chkPaymentMethod === 'NAGAD'
                            ? 'bg-amber-50/90 border-[#F7921E] text-[#D12027] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <NagadLogo />
                        <span className="text-[10px] sm:text-xs font-bold leading-tight text-center">
                          Nagad
                        </span>
                      </button>
                    </div>
                    {chkPaymentMethod === 'COD' && (
                      <label className="mt-2.5 flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={chkAdvanceDelivery}
                          onChange={(e) => setChkAdvanceDelivery(e.target.checked)}
                          className="mt-0.5 accent-amber-700"
                        />
                        <span>
                          {lang === 'bn'
                            ? `অগ্রিম ডেলিভারি চার্জ (${formatBdt(cartDeliveryFeeBdt, lang)}) দিয়ে কনফার্ম করুন`
                            : `Confirm with advance delivery charge (${formatBdt(cartDeliveryFeeBdt, lang)})`}
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Right 5 Columns: Unified Order Summary */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'অর্ডার সামারি (Zavora Bag)'
                      : 'Zavora Express Order Summary'}
                  </h3>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                    {enrichedCart.map((it) => {
                      const canDelete = canDeleteCheckoutItem(enrichedCart.length);
                      return (
                        <div
                          key={`${it.productId}-${it.selectedVariant}`}
                          data-testid={`checkout-summary-item-${it.productId}`}
                          className="py-3 flex items-center justify-between text-xs gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                              <ProductVisual
                                title={it.product.title}
                                category={it.product.category}
                                imageUrl={it.product.images?.[0]}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-slate-900 truncate">
                                {lang === 'bn' && it.product.titleBn
                                  ? it.product.titleBn
                                  : it.product.title}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                                {it.selectedVariant} × {it.quantity}
                              </div>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <div className="inline-flex items-center border border-slate-200 rounded-md bg-slate-50">
                                  <button
                                    type="button"
                                    disabled={it.quantity <= 1}
                                    onClick={() => handleUpdateCartQty(it.productId, it.selectedVariant, -1)}
                                    className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-2 text-[11px] font-mono font-bold text-slate-900">
                                    {it.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateCartQty(it.productId, it.selectedVariant, 1)}
                                    className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="font-mono font-bold text-slate-900">
                              {formatBdt(it.lineTotalBdt, lang)}
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                data-testid={`checkout-delete-item-${it.productId}`}
                                onClick={() => handleRemoveFromCart(it.productId, it.selectedVariant)}
                                title={lang === 'bn' ? 'প্রোডাক্ট ডিলিট করুন' : 'Remove item'}
                                className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Coupon Code Input Section */}
                  <div className="pt-3 border-t border-slate-100">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                      <Tags className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{lang === 'bn' ? 'কুপন বা প্রমো কোড (Coupon Code)' : 'Have a Promo / Coupon Code?'}</span>
                    </label>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200/80 p-2.5 rounded-xl">
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-700 font-mono font-bold text-xs bg-emerald-100 px-2 py-0.5 rounded-md">
                            {appliedCoupon}
                          </span>
                          <span className="text-xs font-semibold text-emerald-800">
                            {lang === 'bn' ? 'কুপন কোড যুক্ত হয়েছে!' : 'Coupon Applied!'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setAppliedCouponDetails(null);
                            setCouponFeedback(null);
                          }}
                          className="text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                        >
                          {lang === 'bn' ? 'রিমুভ' : 'Remove'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={chkCoupon}
                            onChange={(e) => setChkCoupon(e.target.value.toUpperCase())}
                            placeholder={
                              lang === 'bn'
                                ? 'কুপন কোড লিখুন'
                                : 'Enter coupon code'
                            }
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCouponInCheckout}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-2xs shrink-0"
                          >
                            {lang === 'bn' ? 'আবেদন করুন' : 'Apply'}
                          </button>
                        </div>
                        {couponFeedback && (
                          <div
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                              couponFeedback.type === 'error'
                                ? 'text-rose-600 bg-rose-50 border border-rose-200/60'
                                : 'text-emerald-700 bg-emerald-50 border border-emerald-200/60'
                            }`}
                          >
                            {couponFeedback.text}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {cartParcelGroups.length > 1 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="text-[11px] font-bold text-slate-700">
                        {lang === 'bn'
                          ? `মাল্টি-স্টোর পার্সেল (${cartParcelGroups.length} টি পার্সেল)`
                          : `Multi-store Parcels (${cartParcelGroups.length} parcels)`}
                      </div>
                      {cartParcelGroups.map((pg) => (
                        <div
                          key={pg.groupKey}
                          data-testid={`checkout-parcel-group-${pg.groupKey}`}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between"
                        >
                          <span className="font-semibold text-slate-800">
                            {pg.label} ({pg.items.length} {lang === 'bn' ? 'টি পণ্য' : 'items'})
                          </span>
                          <span className="font-mono text-slate-700">
                            {formatBdt(pg.subtotalBdt, lang)} + ডেলিভারি {formatBdt(pg.deliveryFeeBdt, lang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2 text-xs border-t border-slate-200 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-600">{lang === 'bn' ? 'পণ্যের মূল্য' : 'Subtotal'}</span>
                      <span className="font-mono font-semibold">
                        {formatBdt(cartSubtotalBdt, lang)}
                      </span>
                    </div>
                    {cartDiscountBdt > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>{lang === 'bn' ? `কুপন ছাড় (${appliedCoupon})` : `Coupon Discount (${appliedCoupon})`}</span>
                        <span className="font-mono">-{formatBdt(cartDiscountBdt, lang)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery Charge'}
                        {cartParcelGroups.length > 1 ? ` (${cartParcelGroups.length}×)` : ''}
                      </span>
                      <span className="font-mono font-semibold">
                        {enrichedCart.length === 0 || !chkDistrict
                          ? '—'
                          : appliedCouponDetails?.isFreeShipping || appliedCouponDetails?.freeShipping
                          ? lang === 'bn'
                            ? 'ফ্রি'
                            : 'FREE'
                          : formatBdt(cartDeliveryFeeBdt, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                      <span>{lang === 'bn' ? 'সর্বমোট প্রদেয়' : 'Total Payable'}</span>
                      <span className="font-mono text-indigo-700">
                        {formatBdt(cartTotalPayableBdt, lang)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={checkoutSubmitting || enrichedCart.length === 0}
                    data-testid="confirm-customer-order-btn"
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                  >
                    {checkoutSubmitting
                      ? lang === 'bn'
                        ? 'প্রসেসিং হচ্ছে...'
                        : 'Processing...'
                      : lang === 'bn'
                      ? 'অর্ডার কনফার্ম করুন'
                      : 'Confirm Marketplace Order'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ====================================================================
            SECTION 7: CUSTOMER ORDERS & TRACKING (ZERO RESELLER IDENTITY)
        ==================================================================== */}
        {(activeSection === 'MY_ORDERS' || activeSection === 'TRACK_ORDER') && (
          <div className="space-y-5 sm:space-y-6">
            {/* Top Search & Order Selector Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 text-[#EA580C] text-[11px] font-bold tracking-wide uppercase mb-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'লাইভ অর্ডার ট্র্যাকার' : 'Real-Time Order Tracker'}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'ZAVORA Express অর্ডার ট্র্যাকিং ও স্ট্যাটাস'
                      : 'Track Your ZAVORA Express Order'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? 'আপনার অর্ডার নম্বর দিয়ে অর্ডারের বর্তমান ধাপ, ডেলিভারি স্ট্যাটাস, ইনভয়েস এবং কুরিয়ারের লাইভ আপডেট দেখুন।'
                      : 'Enter your Order ID to view real-time fulfillment stages, delivery details, invoice, and courier updates.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('MARKETPLACE');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'শপে ফিরে যান' : 'Back to Marketplace'}
                </button>
              </div>

              <form
                onSubmit={(e) => handleTrackOrder(e)}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3"
              >
                <div className="sm:col-span-5 relative">
                  <Package className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={trackOrderInput}
                    onChange={(e) => setTrackOrderInput(e.target.value)}
                    data-testid="track-order-number-input"
                    required
                    placeholder={
                      lang === 'bn'
                        ? 'অর্ডার নম্বর (যেমন: ZVR-2026-1001)'
                        : 'Order Number (e.g. ZVR-2026-1001)'
                    }
                    className="w-full pl-10 pr-8 py-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-slate-900/10"
                  />
                  {trackOrderInput && (
                    <button
                      type="button"
                      onClick={() => setTrackOrderInput('')}
                      title={lang === 'bn' ? 'মুছে ফেলুন' : 'Clear Order ID'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="sm:col-span-4 relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    value={trackPhoneInput}
                    onChange={(e) => setTrackPhoneInput(e.target.value)}
                    data-testid="track-order-phone-input"
                    required
                    placeholder={
                      lang === 'bn'
                        ? '১১ ডিজিটের মোবাইল নম্বর (01XXXXXXXXX)'
                        : '11-digit Mobile Number (01XXXXXXXXX)'
                    }
                    className="w-full pl-10 pr-8 py-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-slate-900/10"
                  />
                  {trackPhoneInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrackPhoneInput('');
                        setRecentTrackableOrders([]);
                      }}
                      title={lang === 'bn' ? 'মুছে ফেলুন' : 'Clear Mobile Number'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="sm:col-span-3 flex gap-2">
                  <button
                    type="submit"
                    disabled={trackLoading}
                    data-testid="track-order-submit-btn"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Search className="w-4 h-4" />
                    <span>
                      {trackLoading
                        ? lang === 'bn'
                          ? 'খোঁজা হচ্ছে...'
                          : 'Searching...'
                        : lang === 'bn'
                        ? 'অর্ডার খুঁজুন'
                        : 'Track Order'}
                    </span>
                  </button>
                  {trackedOrderResult && (
                    <button
                      type="button"
                      onClick={() =>
                        handleTrackOrder(
                          undefined,
                          trackedOrderResult.orderNumber,
                          false,
                          trackSearchMode !== 'ORDER_ONLY'
                        )
                      }
                      title={lang === 'bn' ? 'স্ট্যাটাস রিফ্রেশ করুন' : 'Refresh Order Status'}
                      data-testid="track-order-refresh-btn"
                      className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center justify-center"
                    >
                      <RefreshCw className={`w-4 h-4 ${trackLoading ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                </div>
              </form>

              {/* Quick Select — STRICTLY shown ONLY when searching by Mobile Number or Order ID + Mobile Number */}
              {(trackSearchMode === 'PHONE_ONLY' || trackSearchMode === 'ORDER_AND_PHONE') &&
                recentTrackableOrders.length > 0 && (
                  <div
                    data-testid="track-order-quick-select-panel"
                    className="pt-3 border-t border-slate-100 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <Phone className="w-3.5 h-3.5 text-[#EA580C]" />
                          {lang === 'bn'
                            ? `এই মোবাইল নাম্বারের অর্ডারসমূহ (${recentTrackableOrders.length}টি)`
                            : `Orders Found for This Mobile Number (${recentTrackableOrders.length})`}
                        </span>
                        {trackSearchMode === 'ORDER_AND_PHONE' && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-orange-50 text-[#EA580C] font-semibold border border-orange-200">
                            {lang === 'bn'
                              ? 'সার্চকৃত অর্ডারটি প্রথমে দেখানো হচ্ছে • অন্য অর্ডার দেখতে ক্লিক করুন'
                              : 'Searched Order ID shown first • Click any order below to switch'}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {lang === 'bn'
                          ? 'যেকোনো অর্ডারে ক্লিক করে বিস্তারিত স্ট্যাটাস দেখুন'
                          : 'Select an order to inspect its live status'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {recentTrackableOrders.map((ro) => {
                        const isSelected = trackedOrderResult?.orderNumber === ro.orderNumber;
                        const st = (ro.orderStatus || 'PENDING').toUpperCase();
                        return (
                          <button
                            key={ro.orderNumber}
                            type="button"
                            onClick={() => {
                              setTrackedOrderResult(ro);
                              setTrackOrderInput(ro.orderNumber);
                            }}
                            data-testid={`quick-track-order-${ro.orderNumber}`}
                            className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                              isSelected
                                ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-xs ring-2 ring-[#0F172A]/15'
                                : 'bg-slate-50/80 hover:bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold truncate">
                                  {ro.orderNumber}
                                </span>
                                {isSelected && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#EA580C] text-white font-sans font-bold">
                                    {lang === 'bn' ? 'দেখছেন' : 'Viewing'}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isSelected ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {new Date(ro.createdAt).toLocaleDateString(
                                  lang === 'bn' ? 'bn-BD' : 'en-US',
                                  { month: 'short', day: 'numeric', year: 'numeric' }
                                )}{' '}
                                • {formatBdt(ro.totalAmountBdt, lang)}
                              </div>
                            </div>

                            <span
                              className={`shrink-0 text-[10px] px-2 py-1 rounded-lg font-sans font-bold uppercase tracking-wide ${
                                isSelected
                                  ? 'bg-white/15 text-white'
                                  : st === 'DELIVERED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : st === 'CANCELLED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : st === 'CONFIRMED' || st === 'PROCESSING'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {st === 'OUT_FOR_DELIVERY' ? 'OUT FOR DELIVERY' : st}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* Active Tracked Order Details View */}
            {trackedOrderResult ? (
              (() => {
                const rawStatus = normalizeOrderStatusKey(trackedOrderResult.orderStatus || 'PLACED');
                const isCancelled = rawStatus === 'CANCELLED';
                const isReturnRequested =
                  rawStatus === 'RETURNED' ||
                  rawStatus === 'RETURN_RECEIVED' ||
                  rawStatus === 'PARTIAL_RETURNED';

                // Normalize stage index (0 to 4) synced with unified order flow
                const getStageIndex = (st: string): number => {
                  if (st === 'PLACED') return 0;
                  if (st === 'CONFIRMED') return 1;
                  if (st === 'PROCESSING' || st === 'ON_HOLD') return 2;
                  if (
                    st === 'HANDED_TO_COURIER' ||
                    st === 'IN_COURIER' ||
                    st === 'OUT_FOR_DELIVERY' ||
                    st === 'REDELIVERY'
                  )
                    return 3;
                  if (st === 'DELIVERED' || st === 'PARTIAL_DELIVERED') return 4;
                  return 0;
                };
                const currentStageIndex = getStageIndex(rawStatus);

                const orderStages = [
                  {
                    key: 'PLACED',
                    titleEn: 'Order Placed',
                    titleBn: 'অপেক্ষমাণ',
                    descEn: 'Order received & registered',
                    descBn: 'অর্ডার গ্রহণ করা হয়েছে',
                  },
                  {
                    key: 'CONFIRMED',
                    titleEn: 'Confirmed',
                    titleBn: 'নিশ্চিত',
                    descEn: 'Verified & confirmed',
                    descBn: 'অর্ডার নিশ্চিত করা হয়েছে',
                  },
                  {
                    key: 'PROCESSING',
                    titleEn: 'Processing',
                    titleBn: 'প্রসেসিং',
                    descEn: 'Quality check & packaging',
                    descBn: 'প্যাকেজিং ও প্রস্তুত চলছে',
                  },
                  {
                    key: 'OUT_FOR_DELIVERY',
                    titleEn:
                      rawStatus === 'HANDED_TO_COURIER' || rawStatus === 'IN_COURIER'
                        ? 'In Courier'
                        : 'Out for Delivery',
                    titleBn:
                      rawStatus === 'HANDED_TO_COURIER'
                        ? 'কুরিয়ারে দেওয়া হয়েছে'
                        : rawStatus === 'IN_COURIER'
                        ? 'কুরিয়ারে আছে'
                        : 'ডেলিভারি ম্যানের কাছে',
                    descEn: 'With courier for delivery',
                    descBn: 'ডেলিভারির পথে রয়েছে',
                  },
                  {
                    key: 'DELIVERED',
                    titleEn: 'Delivered',
                    titleBn: 'ডেলিভারি হয়েছে',
                    descEn: 'Handed over to customer',
                    descBn: 'সফলভাবে ডেলিভারি সম্পন্ন',
                  },
                ];

                const currentBadge = {
                  labelEn: getOrderStatusLabelBn(rawStatus),
                  labelBn: getOrderStatusLabelBn(rawStatus),
                  cls:
                    rawStatus === 'DELIVERED' || rawStatus === 'PARTIAL_DELIVERED'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : rawStatus === 'CANCELLED'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : rawStatus === 'ON_HOLD' ||
                        rawStatus === 'RETURNED' ||
                        rawStatus === 'RETURN_RECEIVED' ||
                        rawStatus === 'PARTIAL_RETURNED'
                      ? 'bg-amber-50 text-amber-900 border-amber-300'
                      : rawStatus === 'OUT_FOR_DELIVERY'
                      ? 'bg-orange-50 text-[#EA580C] border-orange-200'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200',
                };

                // Strictly check if Reseller pasted a non-empty Live Courier URL
                const rawLiveUrl = (trackedOrderResult.liveTrackingUrl || '').trim();
                const hasLiveUrl = rawLiveUrl.length > 0;
                const formattedLiveUrl =
                  hasLiveUrl && !/^https?:\/\//i.test(rawLiveUrl)
                    ? `https://${rawLiveUrl}`
                    : rawLiveUrl;

                // Resolve Super Admin + Reseller Store Settings permissions for Cancel & Return
                const effectiveTrackPerms = resolveEffectiveTrackOrderPermissions(
                  trackOrderAdminPolicy,
                  resellerTrackOrderSettings,
                  (trackedOrderResult as any).resellerUid || 'reseller_demo_1',
                  null
                );
                // Cancel Request is strictly ONLY shown when status is CONFIRMED or PROCESSING and permitted
                const canShowCancelBtn =
                  effectiveTrackPerms.cancelEnabledOnTrackPage &&
                  isCancelRequestAllowedForStatus(rawStatus);
                // Return Request is strictly ONLY shown AFTER status is DELIVERED and permitted
                const canShowReturnBtn =
                  effectiveTrackPerms.returnEnabledOnTrackPage &&
                  isReturnRequestAllowedForStatus(rawStatus);

                return (
                  <div data-testid="tracked-order-card" className="space-y-5">
                    {/* 1. Order Header + Dynamic Action Bar (Invoice, Support, plus status-gated Cancel / Return) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono font-extrabold text-base sm:text-lg text-[#0F172A]">
                              {trackedOrderResult.orderNumber}
                            </span>
                            <span
                              data-testid="tracked-order-status-badge"
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${currentBadge.cls}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {lang === 'bn' ? currentBadge.labelBn : currentBadge.labelEn}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-mono font-semibold">
                              {trackedOrderResult.paymentMethod} •{' '}
                              {trackedOrderResult.paymentStatus}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              {lang === 'bn' ? 'অর্ডার তারিখ:' : 'Placed on:'}{' '}
                              <strong className="text-slate-700 font-medium">
                                {new Date(trackedOrderResult.createdAt).toLocaleDateString(
                                  lang === 'bn' ? 'bn-BD' : 'en-US',
                                  {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  }
                                )}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>
                              {lang === 'bn' ? 'মোট আইটেম:' : 'Total Items:'}{' '}
                              <strong className="text-slate-700 font-medium">
                                {(trackedOrderResult.items || []).reduce(
                                  (acc, item) => acc + item.quantity,
                                  0
                                )}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>
                              {lang === 'bn' ? 'সর্বমোট বিল:' : 'Total Payable:'}{' '}
                              <strong className="text-[#0F172A] font-mono font-bold">
                                {formatBdt(trackedOrderResult.totalAmountBdt, lang)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        {/* Conditional Live URL Button in Header (ONLY rendered when reseller provided Live URL) */}
                        {hasLiveUrl && (
                          <a
                            href={formattedLiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="track-order-live-url-btn"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D9460F] text-white text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer shrink-0"
                          >
                            <Globe className="w-4 h-4" />
                            <span>
                              {lang === 'bn'
                                ? 'Live URL (লাইভ কুরিয়ার ট্র্যাকিং)'
                                : 'Live URL (Track Courier Live)'}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      {/* Order Action Buttons (Delivery button removed; Invoice & Support always visible; Cancel/Return shown per status & permissions) */}
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                          {lang === 'bn'
                            ? 'অর্ডার অপশন ও অ্যাকশনসমূহ'
                            : 'Order Quick Actions'}
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {/* 1. Invoice (Always Visible) */}
                          <button
                            type="button"
                            data-testid="track-action-invoice-btn"
                            onClick={() => setInvoiceModalOrder(trackedOrderResult)}
                            className="flex-1 sm:flex-initial min-w-[130px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-all cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span>{lang === 'bn' ? 'ইনভয়েস (Invoice)' : 'Invoice'}</span>
                          </button>

                          {/* 2. Cancel Request (ONLY visible when status is CONFIRMED or PROCESSING & permitted by Admin + Reseller) */}
                          {canShowCancelBtn && (
                            <button
                              type="button"
                              data-testid="track-action-cancel-btn"
                              onClick={() => {
                                setOrderRequestType('CANCEL_REQUEST');
                                setOrderRequestScope('FULL_ORDER');
                                setSelectedRequestItemKeys([]);
                                setRequestModalOrder(trackedOrderResult);
                              }}
                              className="flex-1 sm:flex-initial min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs font-semibold transition-all cursor-pointer"
                            >
                              <X className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>
                                {lang === 'bn'
                                  ? 'ক্যানসেল রিকোয়েস্ট (Cancel)'
                                  : 'Cancel Request'}
                              </span>
                            </button>
                          )}

                          {/* 3. Return Request (ONLY visible AFTER order is DELIVERED & permitted by Admin + Reseller) */}
                          {canShowReturnBtn && (
                            <button
                              type="button"
                              data-testid="track-action-return-btn"
                              onClick={() => {
                                setOrderRequestType('RETURN_REQUEST');
                                setOrderRequestScope('FULL_ORDER');
                                setSelectedRequestItemKeys([]);
                                setRequestModalOrder(trackedOrderResult);
                              }}
                              className="flex-1 sm:flex-initial min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-800 text-xs font-semibold transition-all cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>
                                {lang === 'bn'
                                  ? 'রিটার্ন রিকোয়েস্ট (Return)'
                                  : 'Return Request'}
                              </span>
                            </button>
                          )}

                          {/* 4. Support (Always Visible) */}
                          <button
                            type="button"
                            data-testid="open-order-request-modal-btn"
                            onClick={() => {
                              setOrderRequestType('GENERAL_SUPPORT');
                              setOrderRequestScope('FULL_ORDER');
                              setSelectedRequestItemKeys([]);
                              setRequestModalOrder(trackedOrderResult);
                            }}
                            className="flex-1 sm:flex-initial min-w-[130px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-800 text-xs font-semibold transition-all cursor-pointer"
                          >
                            <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                            <span>{lang === 'bn' ? 'সাপোর্ট (Support)' : 'Support'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 2. Compact Connected Order Timeline (No Subtitle, Connected Stepper Line for Mobile & Desktop) */}
                    <div
                      data-testid="order-progress-stepper-card"
                      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {lang === 'bn' ? 'অর্ডার টাইমলাইন (Order Timeline)' : 'Order Timeline'}
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {lang === 'bn' ? currentBadge.labelBn : currentBadge.labelEn}
                        </span>
                      </div>

                      {/* Alert Banner if Cancelled or Return Requested */}
                      {(isCancelled || isReturnRequested) && (
                        <div
                          className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
                            isCancelled
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : 'bg-amber-50 border-amber-200 text-amber-900'
                          }`}
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div className="text-xs space-y-0.5">
                            <div className="font-bold">
                              {isCancelled
                                ? lang === 'bn'
                                  ? 'এই অর্ডারটি ক্যানসেল (বাতিল) করা হয়েছে'
                                  : 'This order has been Cancelled'
                                : lang === 'bn'
                                ? 'এই অর্ডারের জন্য রিটার্ন রিকোয়েস্ট প্রক্রিয়াধীন রয়েছে'
                                : 'Return Request is currently being processed'}
                            </div>
                            <p className="opacity-90 text-[11px]">
                              {lang === 'bn'
                                ? 'যেকোনো সহায়তার জন্য উপরে সাপোর্ট বাটনে ক্লিক করুন।'
                                : 'Need assistance? Click Support above to reach our team.'}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Compact Connected Timeline — Horizontal Connected Line on Desktop/Tablet & Sleek Connected Vertical/Horizontal on Mobile */}
                      <div className="pt-1 pb-1">
                        {/* Desktop & Tablet Horizontal Connected Stepper */}
                        <div className="hidden sm:flex items-start justify-between relative">
                          {orderStages.map((stage, idx) => {
                            const isCompleted =
                              !isCancelled && (idx < currentStageIndex || currentStageIndex === 4);
                            const isCurrent =
                              !isCancelled && idx === currentStageIndex && currentStageIndex !== 4;
                            const isDoneOrActive = isCompleted || isCurrent;
                            const isLineActive =
                              !isCancelled && idx < currentStageIndex;

                            return (
                              <div
                                key={stage.key}
                                data-testid={`order-step-${stage.key}`}
                                className="flex-1 flex flex-col items-center text-center relative"
                              >
                                {/* Connecting Line to Next Step ("একটা দাড়ি") */}
                                {idx < orderStages.length - 1 && (
                                  <div
                                    className={`h-0.5 w-full absolute top-4 left-1/2 z-0 transition-colors ${
                                      isLineActive ? 'bg-emerald-500' : 'bg-slate-200'
                                    }`}
                                  />
                                )}

                                {/* Step Circle */}
                                <div
                                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                                    isCompleted
                                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                      : isCurrent
                                      ? 'bg-[#EA580C] border-[#EA580C] text-white ring-4 ring-orange-100'
                                      : 'bg-white border-slate-300 text-slate-500'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                  ) : (
                                    <span>{idx + 1}</span>
                                  )}
                                </div>

                                {/* Step Title & Compact Status */}
                                <div className="mt-2 px-1">
                                  <div
                                    className={`text-xs font-bold leading-tight ${
                                      isDoneOrActive ? 'text-slate-900' : 'text-slate-400'
                                    }`}
                                  >
                                    {lang === 'bn' ? stage.titleBn : stage.titleEn}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                                    {lang === 'bn' ? stage.descBn : stage.descEn}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Mobile Compact Connected Stepper (Connected with vertical line "একটা দাড়ি") */}
                        <div className="sm:hidden space-y-0">
                          {orderStages.map((stage, idx) => {
                            const isCompleted =
                              !isCancelled && (idx < currentStageIndex || currentStageIndex === 4);
                            const isCurrent =
                              !isCancelled && idx === currentStageIndex && currentStageIndex !== 4;
                            const isDoneOrActive = isCompleted || isCurrent;
                            const isLineActive =
                              !isCancelled && idx < currentStageIndex;

                            return (
                              <div
                                key={stage.key}
                                className="flex items-start gap-3 relative pb-3.5 last:pb-0"
                              >
                                {/* Vertical Connecting Line ("একটা দাড়ি") */}
                                {idx < orderStages.length - 1 && (
                                  <div
                                    className={`w-0.5 absolute left-[13px] top-7 bottom-0 transition-colors ${
                                      isLineActive ? 'bg-emerald-500' : 'bg-slate-200'
                                    }`}
                                  />
                                )}

                                {/* Compact Step Node */}
                                <div
                                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 border-2 ${
                                    isCompleted
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : isCurrent
                                      ? 'bg-[#EA580C] border-[#EA580C] text-white ring-3 ring-orange-100'
                                      : 'bg-white border-slate-300 text-slate-500'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                  ) : (
                                    <span>{idx + 1}</span>
                                  )}
                                </div>

                                {/* Compact Step Text */}
                                <div className="flex-1 min-w-0 flex items-center justify-between gap-2 pt-0.5">
                                  <div className="min-w-0">
                                    <span
                                      className={`text-xs font-bold block truncate ${
                                        isDoneOrActive ? 'text-slate-900' : 'text-slate-400'
                                      }`}
                                    >
                                      {lang === 'bn' ? stage.titleBn : stage.titleEn}
                                    </span>
                                    <span className="text-[11px] text-slate-400 block truncate">
                                      {lang === 'bn' ? stage.descBn : stage.descEn}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                      isCompleted
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : isCurrent
                                        ? 'bg-orange-50 text-[#EA580C] border border-orange-200'
                                        : 'bg-slate-100 text-slate-400'
                                    }`}
                                  >
                                    {isCompleted
                                      ? lang === 'bn'
                                        ? 'সম্পন্ন'
                                        : 'Done'
                                      : isCurrent
                                      ? lang === 'bn'
                                        ? 'চলমান'
                                        : 'Active'
                                      : lang === 'bn'
                                      ? 'বাকি'
                                      : 'Pending'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Courier & Conditional Live Tracking URL Banner */}
                      {(trackedOrderResult.courierPartner ||
                        trackedOrderResult.courierTrackingId ||
                        hasLiveUrl) && (
                        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                          <div className="flex items-start sm:items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                              <Truck className="w-4 h-4" />
                            </div>
                            <div className="text-xs space-y-0.5">
                              <div className="font-bold text-slate-900">
                                {lang === 'bn' ? 'কুরিয়ার ও শিপমেন্ট তথ্য' : 'Courier & Shipment Info'}
                              </div>
                              <div className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                                {trackedOrderResult.courierPartner && (
                                  <span>
                                    {lang === 'bn' ? 'কুরিয়ার:' : 'Courier:'}{' '}
                                    <strong className="text-slate-900">
                                      {trackedOrderResult.courierPartner}
                                    </strong>
                                  </span>
                                )}
                                {trackedOrderResult.courierTrackingId && (
                                  <span>
                                    {lang === 'bn' ? 'ট্র্যাকিং আইডি:' : 'Tracking ID:'}{' '}
                                    <strong className="font-mono text-slate-900">
                                      {trackedOrderResult.courierTrackingId}
                                    </strong>
                                  </span>
                                )}
                                {!trackedOrderResult.courierPartner &&
                                  !trackedOrderResult.courierTrackingId &&
                                  trackedOrderResult.courierTrackingInfo && (
                                    <span className="font-mono text-slate-800">
                                      {trackedOrderResult.courierTrackingInfo}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>

                          {/* Strictly render Live URL link ONLY if reseller provided a live tracking URL */}
                          {hasLiveUrl && (
                            <a
                              href={formattedLiveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid="courier-banner-live-url-link"
                              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                            >
                              <span>
                                {lang === 'bn'
                                  ? 'Live URL • কুরিয়ার ট্র্যাক করুন'
                                  : 'Live URL • Open Courier Tracker'}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 3. Main 2-Column Content Grid: Order Items + Status History (Left) & Order Summary + Delivery Info (Right) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Left Column: Ordered Items & Status History Timeline */}
                      <div className="lg:col-span-7 space-y-5">
                        {/* Order Items Card */}
                        <div
                          data-testid="tracked-order-items-card"
                          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <ShoppingBag className="w-4 h-4 text-[#EA580C]" />
                              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                {lang === 'bn'
                                  ? `অর্ডার আইটেমসমূহ (${(trackedOrderResult.items || []).length})`
                                  : `Order Items (${(trackedOrderResult.items || []).length})`}
                              </h3>
                            </div>
                            <span className="text-xs font-mono text-slate-500">
                              {trackedOrderResult.orderNumber}
                            </span>
                          </div>

                          <div className="divide-y divide-slate-100">
                            {(trackedOrderResult.items || []).map((it, idx) => {
                              const matchedProd = products.find(
                                (p) =>
                                  p.publicCode === it.publicCode ||
                                  p.title.toLowerCase() === it.title.toLowerCase()
                              );
                              const itemThumb =
                                it.imageUrl ||
                                (matchedProd?.images && matchedProd.images[0]) ||
                                '';

                              return (
                                <div
                                  key={`${it.publicCode}-${idx}`}
                                  className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 sm:gap-4"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                                      {itemThumb ? (
                                        <img
                                          src={itemThumb}
                                          alt={it.title}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : matchedProd ? (
                                        <ProductVisual
                                          src={matchedProd.images?.[0]}
                                          title={matchedProd.title}
                                          category={matchedProd.category}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <Package className="w-6 h-6 text-slate-400" />
                                      )}
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                      <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                                        {it.title}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                        {it.selectedVariant && (
                                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                            {it.selectedVariant}
                                          </span>
                                        )}
                                        {it.publicCode && (
                                          <span className="font-mono text-slate-400">
                                            #{it.publicCode}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-xs text-slate-600 font-mono">
                                        {formatBdt(it.unitPriceBdt, lang)} × {it.quantity}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="text-right shrink-0 space-y-1.5">
                                    <div>
                                      <div className="text-xs sm:text-sm font-mono font-bold text-slate-900">
                                        {formatBdt(it.lineTotalBdt, lang)}
                                      </div>
                                      <div className="text-[11px] text-slate-400">
                                        {lang === 'bn'
                                          ? `পরিমাণ: ${it.quantity}`
                                          : `Qty: ${it.quantity}`}
                                      </div>
                                    </div>

                                    {/* Specific Product Cancel / Return Quick Action */}
                                    {canShowCancelBtn &&
                                      effectiveTrackPerms.itemLevelCancelReturnEnabled && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const itemKey = `${it.publicCode || it.title}-${idx}`;
                                            setOrderRequestType('CANCEL_REQUEST');
                                            setOrderRequestScope('SPECIFIC_ITEMS');
                                            setSelectedRequestItemKeys([itemKey]);
                                            setRequestModalOrder(trackedOrderResult);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-semibold cursor-pointer transition-colors"
                                        >
                                          <X className="w-3 h-3" />
                                          <span>
                                            {lang === 'bn' ? 'প্রোডাক্ট ক্যানসেল' : 'Cancel Item'}
                                          </span>
                                        </button>
                                      )}

                                    {canShowReturnBtn &&
                                      effectiveTrackPerms.itemLevelCancelReturnEnabled && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const itemKey = `${it.publicCode || it.title}-${idx}`;
                                            setOrderRequestType('RETURN_REQUEST');
                                            setOrderRequestScope('SPECIFIC_ITEMS');
                                            setSelectedRequestItemKeys([itemKey]);
                                            setRequestModalOrder(trackedOrderResult);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-semibold cursor-pointer transition-colors"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          <span>
                                            {lang === 'bn' ? 'প্রোডাক্ট রিটার্ন' : 'Return Item'}
                                          </span>
                                        </button>
                                      )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Order Status Timeline / History Card */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-indigo-600" />
                              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                {lang === 'bn'
                                  ? 'অর্ডার স্ট্যাটাস টাইমলাইন'
                                  : 'Order Status History'}
                              </h3>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {lang === 'bn' ? 'লাইভ অর্ডার আপডেট' : 'Live Updates'}
                            </span>
                          </div>

                          <div className="space-y-3 pl-2">
                            {(trackedOrderResult.timeline || [])
                              .slice()
                              .reverse()
                              .map((tl, idx) => (
                                <div
                                  key={idx}
                                  className="relative pl-5 pb-2 last:pb-0 border-l-2 border-slate-200 last:border-transparent"
                                >
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full absolute -left-[6px] top-1 ${
                                      idx === 0
                                        ? 'bg-[#EA580C] ring-4 ring-orange-100'
                                        : 'bg-slate-300'
                                    }`}
                                  />
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-slate-900">
                                      {getOrderStatusLabelBn(tl.status)}
                                    </span>
                                    {tl.timestamp && (
                                      <span className="text-[11px] text-slate-400 font-mono">
                                        {new Date(tl.timestamp).toLocaleString(
                                          lang === 'bn' ? 'bn-BD' : 'en-US',
                                          {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          }
                                        )}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-600 mt-0.5">{tl.note}</p>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Order Summary & Delivery Details */}
                      <div className="lg:col-span-5 space-y-5">
                        {/* Order Summary Card */}
                        <div
                          data-testid="tracked-order-summary-card"
                          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-[#0F172A]" />
                              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                {lang === 'bn'
                                  ? 'অর্ডার সামারি (Order Summary)'
                                  : 'Order Summary'}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setInvoiceModalOrder(trackedOrderResult)}
                              className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                            >
                              {lang === 'bn' ? 'ইনভয়েস দেখুন' : 'View Invoice'}
                            </button>
                          </div>

                          <div className="space-y-2.5 text-xs sm:text-sm">
                            <div className="flex items-center justify-between text-slate-600">
                              <span>{lang === 'bn' ? 'সাবটোটাল (Subtotal)' : 'Subtotal'}</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatBdt(trackedOrderResult.subtotalBdt, lang)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-600">
                              <span>
                                {lang === 'bn'
                                  ? 'ডেলিভারি চার্জ (Delivery Charge)'
                                  : 'Delivery Charge'}
                              </span>
                              <span className="font-mono font-semibold text-slate-900">
                                {formatBdt(trackedOrderResult.shippingChargeBdt, lang)}
                              </span>
                            </div>
                            {trackedOrderResult.discountBdt > 0 && (
                              <div className="flex items-center justify-between text-emerald-700">
                                <span>{lang === 'bn' ? 'ডিসকাউন্ট (Discount)' : 'Discount'}</span>
                                <span className="font-mono font-semibold">
                                  -{formatBdt(trackedOrderResult.discountBdt, lang)}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center justify-between text-slate-600 pt-1 border-t border-slate-100">
                              <span>
                                {lang === 'bn' ? 'পেমেন্ট মেথড' : 'Payment Method'}
                              </span>
                              <span className="font-mono font-semibold text-slate-800">
                                {trackedOrderResult.paymentMethod} (
                                {trackedOrderResult.paymentStatus})
                              </span>
                            </div>
                            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-sm sm:text-base">
                                {lang === 'bn' ? 'সর্বমোট (Total Amount)' : 'Total Amount'}
                              </span>
                              <span
                                data-testid="tracked-order-total-bdt"
                                className="font-mono font-extrabold text-base sm:text-lg text-[#0F172A]"
                              >
                                {formatBdt(trackedOrderResult.totalAmountBdt, lang)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Delivery Information Card */}
                        <div
                          id="track-delivery-info-card"
                          data-testid="tracked-order-delivery-card"
                          className={`bg-white border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 transition-all ${
                            trackDeliveryHighlighted
                              ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#EA580C]" />
                              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                {lang === 'bn'
                                  ? 'ডেলিভারি তথ্য (Delivery Details)'
                                  : 'Delivery Details'}
                              </h3>
                            </div>
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {trackedOrderResult.cityZone === 'INSIDE_DHAKA'
                                ? lang === 'bn'
                                  ? 'ঢাকার ভেতরে'
                                  : 'Inside Dhaka'
                                : lang === 'bn'
                                ? 'ঢাকার বাইরে'
                                : 'Outside Dhaka'}
                            </span>
                          </div>

                          <div className="space-y-3 text-xs sm:text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="text-[11px] text-slate-400 font-medium">
                                  {lang === 'bn' ? 'প্রাপকের নাম' : 'Recipient Name'}
                                </div>
                                <div className="font-bold text-slate-900 mt-0.5">
                                  {trackedOrderResult.customerName}
                                </div>
                              </div>
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="text-[11px] text-slate-400 font-medium">
                                  {lang === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                                </div>
                                <div className="font-mono font-bold text-slate-900 mt-0.5">
                                  {trackedOrderResult.customerPhone}
                                </div>
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                              <div className="text-[11px] text-slate-400 font-medium">
                                {lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Shipping Address'}
                              </div>
                              <div className="font-semibold text-slate-800 leading-relaxed">
                                {trackedOrderResult.shippingAddress}, {trackedOrderResult.district}
                              </div>
                              {trackedOrderResult.deliveryInstructions && (
                                <div className="text-xs text-slate-500 pt-1 border-t border-slate-200/70">
                                  {lang === 'bn' ? 'নির্দেশনা:' : 'Note:'}{' '}
                                  {trackedOrderResult.deliveryInstructions}
                                </div>
                              )}
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] text-slate-400 font-medium">
                                  {lang === 'bn' ? 'সম্ভাব্য ডেলিভারি' : 'Estimated Delivery'}
                                </span>
                                <span className="text-[11px] font-semibold text-emerald-700">
                                  {trackedOrderResult.estimatedDeliveryBn || '২–৪ কার্যদিবস'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] text-slate-400 font-medium">
                                  {lang === 'bn' ? 'কুরিয়ার ট্র্যাকিং' : 'Courier Dispatch'}
                                </span>
                                <span className="text-[11px] font-mono font-semibold text-slate-700">
                                  {trackedOrderResult.courierTrackingId
                                    ? `${trackedOrderResult.courierPartner ? `${trackedOrderResult.courierPartner} • ` : ''}${trackedOrderResult.courierTrackingId}`
                                    : trackedOrderResult.courierTrackingInfo ||
                                      (lang === 'bn'
                                        ? 'ডিসপ্যাচের পর যুক্ত হবে'
                                        : 'Assigned upon dispatch')}
                                </span>
                              </div>

                              {/* Strictly render Live URL button ONLY if Reseller provided a Live URL */}
                              {hasLiveUrl && (
                                <a
                                  href={formattedLiveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-testid="delivery-card-live-url-btn"
                                  className="w-full py-2.5 px-3.5 rounded-xl bg-[#EA580C] hover:bg-[#D9460F] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                  <Globe className="w-4 h-4" />
                                  <span>
                                    {lang === 'bn'
                                      ? 'Live URL (কুরিয়ারের লাইভ ইউআরএল দেখুন)'
                                      : 'Live URL (View Live Courier Tracking)'}
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-800">
                  {lang === 'bn'
                    ? 'অর্ডার নম্বর দিয়ে আপনার অর্ডারটি খুঁজুন'
                    : 'Enter your Order Number above to view live order status'}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {lang === 'bn'
                    ? 'উপরে আপনার অর্ডার আইডি লিখে "অর্ডার খুঁজুন" বাটনে ক্লিক করুন অথবা সাম্প্রতিক অর্ডার থেকে সিলেক্ট করুন।'
                    : 'Type your Order ID above and click Track Order, or select one of the recent orders.'}
                </p>
              </div>
            )}

            {/* Authenticated Customer Order History */}
            {customerProfile && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? `আমার সকল অর্ডার (${(customerOrders || []).length})`
                    : `My Order History (${(customerOrders || []).length})`}
                </h3>
                <div className="space-y-3">
                  {(customerOrders || []).map((ord) => {
                    const ordLiveUrl = (ord.liveTrackingUrl || '').trim();
                    const ordHasLive = ordLiveUrl.length > 0;
                    const ordFormattedLive =
                      ordHasLive && !/^https?:\/\//i.test(ordLiveUrl)
                        ? `https://${ordLiveUrl}`
                        : ordLiveUrl;

                    return (
                      <div
                        key={ord.orderNumber}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs hover:border-slate-300 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-[#0F172A] text-sm">
                              {ord.orderNumber}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-semibold">
                              {getOrderStatusLabelBn(ord.orderStatus)}
                            </span>
                            {ord.courierTrackingId && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-semibold">
                                ট্র্যাকিং: {ord.courierTrackingId}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-600">
                            {(ord.items || [])
                              .map((i) => `${i.title}${i.selectedVariant ? ` (${i.selectedVariant})` : ''} ×${i.quantity}`)
                              .join(', ')}
                          </div>
                          <div className="text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span>
                              {lang === 'bn' ? 'ঠিকানা:' : 'Address:'} {ord.shippingAddress}, {ord.district}
                            </span>
                            {ord.estimatedDeliveryBn && (
                              <span className="text-emerald-700 font-medium">
                                সম্ভাব্য ডেলিভারি: {ord.estimatedDeliveryBn}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 mr-1">
                            {formatBdt(ord.totalAmountBdt, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTrackOrderInput(ord.orderNumber);
                              setTrackPhoneInput(ord.customerPhone || '');
                              setTrackedOrderResult(ord);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold cursor-pointer"
                          >
                            {lang === 'bn' ? 'টাইমলাইন ও ট্র্যাক' : 'Track & Timeline'}
                          </button>
                          {ordHasLive && (
                            <a
                              href={ordFormattedLive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-[#EA580C] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Live URL</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setInvoiceModalOrder(ord)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
                          >
                            {lang === 'bn' ? 'ইনভয়েস' : 'Invoice'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOrderRequestType('CANCEL_REQUEST');
                              setRequestModalOrder(ord);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold cursor-pointer"
                          >
                            {lang === 'bn' ? 'ক্যানসেল / রিটার্ন' : 'Cancel / Return'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            SECTION 10: CUSTOMER PROFILE, ADDRESS BOOK & SECURITY
        ==================================================================== */}
        {activeSection === 'ACCOUNT_PROFILE' && customerProfile && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'কাস্টমার প্রোফাইল ও নিরাপত্তা'
                    : 'Customer Profile & Security'}
                </h2>
                <button
                  data-testid="customer-signout-btn"
                  onClick={() => {
                    clearRoleToken('customer');
                    setCustomerToken(null);
                    setCustomerProfile(null);
                    setActiveSection('MARKETPLACE');
                    onLogout?.();
                  }}
                  className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
                </button>
              </div>
              <form onSubmit={handleSaveCustomerProfile} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profileFullName}
                    onChange={(e) => setProfileFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Primary Address
                  </label>
                  <input
                    type="text"
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Change Password (optional)
                  </label>
                  <input
                    type="password"
                    value={profileNewPassword}
                    onChange={(e) => setProfileNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1E1B4B] text-white font-semibold cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'অ্যাড্রেস বুক (Address Book)' : 'Saved Address Book'}
              </h2>
              <div className="space-y-2 text-xs">
                {(customerProfile.addresses || []).map((addr: any) => (
                  <div
                    key={addr.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {addr.label} — {addr.recipientName} ({addr.phone})
                      </div>
                      <div className="text-slate-600">
                        {addr.fullAddress}, {addr.district} ({addr.cityZone})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <form
                onSubmit={handleAddAddressBookEntry}
                className="space-y-2.5 pt-3 border-t border-slate-200 text-xs"
              >
                <div className="font-bold text-slate-800">+ Add New Address</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder="Label (Home / Office)"
                    className="px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                  <select
                    value={newAddrDistrict}
                    onChange={(e) => setNewAddrDistrict(e.target.value)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  >
                    {DISTRICTS_BD.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={newAddrFull}
                  onChange={(e) => setNewAddrFull(e.target.value)}
                  placeholder="Full Street Address"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  Add to Address Book
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ====================================================================
            SECTION 11: OFFICIAL PLATFORM POLICIES & CUSTOMER SUPPORT (DYNAMIC CMS)
        ==================================================================== */}
        {activeSection === 'SUPPORT_POLICIES' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="marketplace-policies-view">
            {/* Left Policy Navigation */}
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-3 space-y-1 self-start">
              <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-slate-100 mb-1">
                {lang === 'bn' ? 'টার্মস ও প্রাইভেসি পলিসি' : 'Legal & Privacy Policies'}
              </div>
              {(footerCms.policies || []).map((pol) => {
                const isSelected =
                  activePolicyPage === pol.id ||
                  (activePolicyPage === 'PRIVACY_POLICY' && pol.id === 'PRIVACY') ||
                  (activePolicyPage === 'TERMS_CONDITIONS' && pol.id === 'TERMS') ||
                  (activePolicyPage === 'RETURN_REFUND_POLICY' && pol.id === 'RETURN_REFUND') ||
                  (activePolicyPage === 'SHIPPING_POLICY' && pol.id === 'SHIPPING') ||
                  (activePolicyPage === 'CANCELLATION_POLICY' && pol.id === 'CANCELLATION') ||
                  (activePolicyPage === 'ABOUT_US' && pol.id === 'ABOUT') ||
                  (activePolicyPage === 'CONTACT_US' && pol.id === 'CONTACT');
                return (
                  <button
                    key={pol.id}
                    onClick={() => setActivePolicyPage(pol.id)}
                    data-testid={`policy-tab-${pol.id.toLowerCase()}`}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1E1B4B] text-white'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'bn' ? pol.titleBn || pol.titleEn : pol.titleEn || pol.titleBn}
                  </button>
                );
              })}

              <div className="pt-2 mt-2 border-t border-slate-100">
                <button
                  onClick={() => setActivePolicyPage('CUSTOMER_SUPPORT')}
                  data-testid="policy-tab-customer_support"
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activePolicyPage === 'CUSTOMER_SUPPORT'
                      ? 'bg-[#1E1B4B] text-white'
                      : 'text-indigo-700 bg-indigo-50/60 hover:bg-indigo-100/70'
                  }`}
                >
                  {lang === 'bn' ? 'কাস্টমার সাপোর্ট টিকেট' : 'Submit Support Ticket'}
                </button>
              </div>
            </div>

            {/* Right Policy Content Area */}
            <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl p-6 lg:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
              {activePolicyPage === 'CUSTOMER_SUPPORT' ? (
                <form onSubmit={handleSubmitSupportTicket} className="space-y-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                      24/7 CUSTOMER CARE DESK
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                      {lang === 'bn'
                        ? 'কাস্টমার সাপোর্ট টিকেট জমা দিন'
                        : 'Submit a Zavora Express Support Ticket'}
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      required
                      value={supName}
                      onChange={(e) => setSupName(e.target.value)}
                      placeholder={customerProfile?.fullName || 'Your Full Name *'}
                      className="px-3.5 py-2.5 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={supPhone}
                      onChange={(e) => setSupPhone(e.target.value)}
                      placeholder={customerProfile?.phone || 'Mobile Number *'}
                      className="px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      value={supOrderNum}
                      onChange={(e) => setSupOrderNum(e.target.value)}
                      placeholder="Order Number (e.g. ZVR-2026-1001)"
                      className="px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      required
                      value={supSubject}
                      onChange={(e) => setSupSubject(e.target.value)}
                      placeholder="Subject *"
                      className="px-3.5 py-2.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={supMessage}
                    onChange={(e) => setSupMessage(e.target.value)}
                    placeholder="How can Zavora Express Customer Care help you?"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-xs"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#1E1B4B] text-white text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'bn' ? 'সাপোর্ট টিকেট পাঠান' : 'Submit Support Ticket'}
                  </button>
                </form>
              ) : (
                (() => {
                  const normalizedTarget =
                    activePolicyPage === 'PRIVACY_POLICY'
                      ? 'PRIVACY'
                      : activePolicyPage === 'TERMS_CONDITIONS'
                      ? 'TERMS'
                      : activePolicyPage === 'RETURN_REFUND_POLICY'
                      ? 'RETURN_REFUND'
                      : activePolicyPage === 'SHIPPING_POLICY'
                      ? 'SHIPPING'
                      : activePolicyPage === 'CANCELLATION_POLICY'
                      ? 'CANCELLATION'
                      : activePolicyPage === 'ABOUT_US'
                      ? 'ABOUT'
                      : activePolicyPage === 'CONTACT_US'
                      ? 'CONTACT'
                      : activePolicyPage;

                  const activePol =
                    (footerCms.policies || []).find((p) => p.id === normalizedTarget) ||
                    (footerCms.policies || [])[0];

                  if (!activePol) return null;

                  return (
                    <div className="space-y-5" data-testid={`policy-content-${activePol.id.toLowerCase()}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                            ZAVORA EXPRESS OFFICIAL POLICY • {activePol.id}
                          </span>
                          <h2 className="text-xl font-bold text-slate-900 mt-1">
                            {lang === 'bn'
                              ? activePol.titleBn || activePol.titleEn
                              : activePol.titleEn || activePol.titleBn}
                          </h2>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                          {lang === 'bn' ? 'ভেরিফাইড অফিশিয়াল পলিসি' : 'Verified Official Policy'}
                        </span>
                      </div>

                      {(() => {
                        const rawBody =
                          lang === 'bn'
                            ? activePol.contentBn || activePol.contentEn
                            : activePol.contentEn || activePol.contentBn;
                        const isRichHtml = /<\/?[a-z][\s\S]*>/i.test(rawBody || '');
                        return isRichHtml ? (
                          <div
                            style={{
                              fontFamily:
                                activePol.fontFamily || 'Inter, Hind Siliguri, sans-serif',
                              fontSize: activePol.fontSize || '14px',
                            }}
                            className="text-sm text-slate-700 leading-relaxed bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 prose prose-sm max-w-none space-y-2"
                            dangerouslySetInnerHTML={{
                              __html: sanitizeRichTextHtml(rawBody || ''),
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              fontFamily:
                                activePol.fontFamily || 'Inter, Hind Siliguri, sans-serif',
                              fontSize: activePol.fontSize || '14px',
                            }}
                            className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/70 p-5 rounded-xl border border-slate-200/80"
                          >
                            {rawBody}
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <div className="text-slate-400 font-mono text-[10px] uppercase">
                            {lang === 'bn' ? 'কাস্টমার কেয়ার হটলাইন' : 'SUPPORT HOTLINE'}
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5 font-mono">
                            {footerCms.supportPhone}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <div className="text-slate-400 font-mono text-[10px] uppercase">
                            {lang === 'bn' ? 'অফিশিয়াল সাপোর্ট ইমেইল' : 'OFFICIAL EMAIL'}
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5 font-mono">
                            {footerCms.supportEmail}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <div className="text-slate-400 font-mono text-[10px] uppercase">
                            {lang === 'bn' ? 'সাপোর্ট সময়সূচী' : 'SERVICE HOURS'}
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {lang === 'bn' ? footerCms.supportHoursBn : footerCms.supportHoursEn}
                          </div>
                        </div>
                      </div>

                      {/* All Policies Directory Grid on the Main Page */}
                      <div className="pt-5 border-t border-slate-200 space-y-3" data-testid="all-policies-main-grid">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#061A40]">
                            {lang === 'bn'
                              ? 'সকল অফিশিয়াল পলিসি ও নিয়মাবলী (সবগুলো এক নজরে)'
                              : 'All Official Marketplace Policies'}
                          </h3>
                          <span className="text-[11px] text-slate-500">
                            {lang === 'bn'
                              ? `${(footerCms.policies || []).length}টি পলিসি`
                              : `${(footerCms.policies || []).length} Policies`}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {(footerCms.policies || []).map((polItem) => {
                            const isCurrent = polItem.id === activePol.id;
                            return (
                              <button
                                key={polItem.id}
                                type="button"
                                onClick={() => {
                                  setActivePolicyPage(polItem.id);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                  isCurrent
                                    ? 'border-[#EA580C] bg-orange-50/50 text-[#061A40]'
                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <FileText
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isCurrent ? 'text-[#EA580C]' : 'text-slate-400'
                                    }`}
                                  />
                                  <span className="text-xs font-semibold truncate">
                                    {lang === 'bn'
                                      ? polItem.titleBn || polItem.titleEn
                                      : polItem.titleEn || polItem.titleBn}
                                  </span>
                                </div>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        )}
      </main>

      {/* ====================================================================
          COMPREHENSIVE WHITE-LABEL CUSTOMER MARKETPLACE FOOTER
          Managed dynamically from Super Admin Dashboard (Terms, Privacy, Social,
          Quick Links, Top Categories, My Account)
      ==================================================================== */}
      <footer
        data-testid="marketplace-footer"
        className="bg-white text-slate-600 border-t border-slate-200 mt-16"
      >
        {/* Top Trust & Service Highlights Strip in ZAVORA Deep Royal Navy */}
        <div className="bg-[#061A40] text-white border-b border-[#0B2559]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#EA580C]/20 border border-[#FF7A00]/35 flex items-center justify-center text-[#FF7A00] shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white">
                  {lang === 'bn' ? 'মানসম্মত পণ্য ক্যাটালগ' : 'Quality-Checked Product Catalog'}
                </div>
                <div className="text-slate-300 text-[11px]">
                  {lang === 'bn' ? 'একাধিক সেলারের বাছাইকৃত পণ্য' : 'Selected items from multiple sellers'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white">
                  {lang === 'bn' ? 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি' : 'Nationwide Cash on Delivery'}
                </div>
                <div className="text-slate-300 text-[11px]">
                  {lang === 'bn' ? 'ঢাকায় ২৪–৪৮ ঘণ্টা এবং ৬৪ জেলায় দ্রুত ডেলিভারি' : 'Fast home delivery across all 64 districts'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-white">
                  {lang === 'bn' ? '৭ দিনের সহজ রিটার্ন ও রিপ্লেসমেন্ট' : '7-Day Easy Return & Refund'}
                </div>
                <div className="text-slate-300 text-[11px]">
                  {lang === 'bn' ? 'ত্রুটিপূর্ণ বা ভুল পণ্যে দ্রুত সমাধান' : 'Hassle-free replacement & refund protection'}
                </div>
              </div>
            </div>

            {!(footerCmsLoaded && brandLoaded) ? (
              <div className="flex items-center gap-3 animate-pulse">
                <div className="w-9 h-9 rounded-lg bg-white/10 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-28 rounded bg-white/15" />
                  <div className="h-2.5 w-36 rounded bg-white/10" />
                </div>
              </div>
            ) : (publicBrand?.hotline || footerCms.supportPhone) ? (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white font-mono">
                    {publicBrand?.hotline || footerCms.supportPhone}
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    {lang === 'bn' ? footerCms.supportHoursBn : footerCms.supportHoursEn}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-white">
                    {lang === 'bn' ? 'সাপোর্ট টিকেট সুবিধা' : 'Support Ticket Desk'}
                  </div>
                  <div className="text-slate-300 text-[11px]">
                    {lang === 'bn' ? footerCms.supportHoursBn : footerCms.supportHoursEn}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compact Main 5-Column Footer Links Grid (Brand + Social Icons -> Quick Links -> Categories -> My Account -> Terms & Privacy) */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-7 sm:py-8 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-12 gap-6 text-xs">
          {/* Column 1: Brand Info, Contact & Official Social Media Icons (3 cols) */}
          <div className="col-span-2 lg:col-span-3 space-y-2.5">
            <ZavoraLogo
              variant="footer"
              onClick={() => {
                setSelectedCategory('ALL');
                setActiveSection('MARKETPLACE');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            <p className="text-slate-600 leading-snug text-[11px] line-clamp-2">
              {lang === 'bn' ? footerCms.aboutDescriptionBn : footerCms.aboutDescriptionEn}
            </p>

            {!(footerCmsLoaded && brandLoaded) ? (
              <div className="space-y-1.5 animate-pulse" aria-busy="true">
                <div className="h-3 w-20 rounded bg-slate-200" />
                <div className="h-3 w-40 rounded bg-slate-200" />
                <div className="h-3 w-32 rounded bg-slate-200" />
              </div>
            ) : (() => {
              const addr = (publicBrand?.address || (lang === 'bn' ? footerCms.headquartersAddressBn : footerCms.headquartersAddressEn) || '').trim();
              const phone = (publicBrand?.hotline || footerCms.supportPhone || '').trim();
              const email = (publicBrand?.email || footerCms.supportEmail || '').trim();
              if (!addr && !phone && !email) return null;
              return (
                <div data-testid="footer-contact-block" className="pt-1 space-y-1.5 text-slate-700 text-[11px]">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#061A40]">
                    {lang === 'bn' ? 'যোগাযোগ' : 'Contact'}
                  </div>
                  {phone && (
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                      className="flex items-center gap-1.5 font-mono font-semibold text-[#061A40] hover:text-[#EA580C]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                      <span>{phone}</span>
                    </a>
                  )}
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="flex items-center gap-1.5 font-mono text-slate-700 hover:text-[#EA580C] break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                      <span>{email}</span>
                    </a>
                  )}
                  {addr && (
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>{addr}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Official Social Media Icons Only (Hide Empty Links) */}
            {(footerCmsLoaded && brandLoaded) && (() => {
              const waDigits = String(publicBrand?.whatsapp || '').replace(/\D/g, '');
              const socialItems = [
                {
                  key: 'facebook',
                  label: 'Facebook',
                  url: (publicBrand?.facebookUrl || footerCms.socialLinks?.facebook || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                    </svg>
                  ),
                },
                {
                  key: 'instagram',
                  label: 'Instagram',
                  url: (footerCms.socialLinks?.instagram || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25zM12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                    </svg>
                  ),
                },
                {
                  key: 'youtube',
                  label: 'YouTube',
                  url: (publicBrand?.youtubeUrl || footerCms.socialLinks?.youtube || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M21.58 7.19a2.51 2.51 0 0 0-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42a2.51 2.51 0 0 0-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81a2.51 2.51 0 0 0 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42a2.51 2.51 0 0 0 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z" />
                    </svg>
                  ),
                },
                {
                  key: 'whatsapp',
                  label: 'WhatsApp',
                  url: (waDigits ? `https://wa.me/${waDigits}` : footerCms.socialLinks?.whatsapp || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.83-.11-.42-.13-.97-.31-1.66-.61-2.92-1.26-4.82-4.2-4.97-4.4-.15-.2-1.19-1.58-1.19-3.01 0-1.43.75-2.13 1.01-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12.99 2.06 1.3 2.35 1.45.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.71-.17 1.39z" />
                    </svg>
                  ),
                },
                {
                  key: 'tiktok',
                  label: 'TikTok',
                  url: (footerCms.socialLinks?.tiktok || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
                    </svg>
                  ),
                },
                {
                  key: 'telegram',
                  label: 'Telegram',
                  url: (publicBrand?.telegramUrl || '').trim(),
                  icon: (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                    </svg>
                  ),
                },
              ].filter((soc) => /^https?:\/\//i.test(soc.url));
              if (socialItems.length === 0) return null;
              return (
                <div className="pt-1 flex items-center gap-2" data-testid="footer-social-links">
                  {socialItems.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={soc.label}
                      title={soc.label}
                      data-testid={`footer-social-${soc.key}`}
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#EA580C] text-[#061A40] hover:text-white border border-slate-200 hover:border-[#EA580C] flex items-center justify-center transition-colors"
                    >
                      {soc.icon}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Column 2: Quick Links (কুইক লিংকস) (2 cols) */}
          <div className="lg:col-span-2 space-y-2" data-testid="footer-quick-links">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#061A40]">
              {lang === 'bn' ? 'কুইক লিংকস' : 'Quick Links'}
            </h4>
            <ul className="space-y-1.5 text-slate-600">
              <li>
                <button
                  onClick={() => {
                    handleResetAllFilters();
                    setActiveSection('MARKETPLACE');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'মার্কেটপ্লেস হোম' : 'Marketplace Home'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    handleResetAllFilters();
                    setSortBy('newest');
                    setActiveSection('MARKETPLACE');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'নতুন কালেকশন' : 'New Arrivals'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveSection('TRACK_ORDER');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'অর্ডার ট্র্যাকিং' : 'Track Your Order'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => openPolicyPageFromFooter('FAQ')}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'FAQ & Help'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => openPolicyPageFromFooter('CUSTOMER_SUPPORT')}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'কাস্টমার সাপোর্ট' : 'Customer Support'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Categories (ক্যাটাগরিসমূহ — Right Next to Quick Links) (2 cols) */}
          <div className="lg:col-span-2 space-y-2" data-testid="footer-top-categories">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#061A40]">
              {lang === 'bn' ? 'ক্যাটাগরিসমূহ' : 'Categories'}
            </h4>
            <ul className="space-y-1.5 text-slate-600">
              {categoryTree.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setSelectedSubCategory('ALL');
                      setSelectedChildCategory('ALL');
                      setActiveSection('MARKETPLACE');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    data-testid={`footer-category-${cat.id.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                    className="hover:text-[#EA580C] transition-colors cursor-pointer text-left"
                  >
                    {lang === 'bn' ? cat.labelBn : cat.labelEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: My Account Features (মাই অ্যাকাউন্ট — After Categories) (2 cols) */}
          <div className="lg:col-span-2 space-y-2" data-testid="footer-my-account">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#061A40]">
              {lang === 'bn' ? 'মাই অ্যাকাউন্ট' : 'My Account'}
            </h4>
            <ul className="space-y-1.5 text-slate-600">
              <li>
                <button
                  onClick={() => {
                    if (customerProfile) {
                      setActiveSection('ACCOUNT_PROFILE');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      setAuthTab('LOGIN');
                      setAuthModalOpen(true);
                    }
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {customerProfile
                    ? lang === 'bn'
                      ? 'আমার প্রোফাইল ও ঠিকানা'
                      : 'My Profile & Address'
                    : lang === 'bn'
                    ? 'লগইন / রেজিস্টার'
                    : 'Sign In / Register'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveSection('MY_ORDERS');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'অর্ডার হিস্ট্রি' : 'Order History'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveSection('WISHLIST');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn'
                    ? `উইশলিস্ট (${wishlist.length})`
                    : `Wishlist (${wishlist.length})`}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveSection('CART');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn'
                    ? `শপিং ব্যাগ (${cart.length})`
                    : `Shopping Bag (${cart.length})`}
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setConfirmedOrder(null);
                    setActiveSection('CHECKOUT');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'দ্রুত চেকআউট' : 'Express Checkout'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 5: Compact Terms & Privacy Section (প্রাইভেসি পলিসি ও টার্মস অ্যান্ড কন্ডিশন) */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3 space-y-2" data-testid="footer-policies-links">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#061A40]">
              {lang === 'bn' ? 'পলিসি ও শর্তাবলী' : 'Legal & Policies'}
            </h4>
            <ul className="space-y-1.5 text-slate-600">
              <li>
                <a
                  href="/policy/privacy"
                  data-testid="footer-policy-link-privacy"
                  className="hover:text-[#EA580C] transition-colors text-left flex items-center gap-1.5"
                >
                  <FileText className="w-3 h-3 text-[#EA580C] shrink-0" />
                  <span>{lang === 'bn' ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/policy/terms"
                  data-testid="footer-policy-link-terms"
                  className="hover:text-[#EA580C] transition-colors text-left flex items-center gap-1.5"
                >
                  <FileText className="w-3 h-3 text-[#EA580C] shrink-0" />
                  <span>{lang === 'bn' ? 'ব্যবহারের শর্তাবলি' : 'Terms & Conditions'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/policy/return-refund"
                  data-testid="footer-policy-link-return_refund"
                  className="hover:text-[#EA580C] transition-colors text-left flex items-center gap-1.5"
                >
                  <FileText className="w-3 h-3 text-[#EA580C] shrink-0" />
                  <span>{lang === 'bn' ? 'রিটার্ন ও রিফান্ড নীতি' : 'Return & Refund Policy'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/policy/delivery"
                  data-testid="footer-policy-link-delivery"
                  className="hover:text-[#EA580C] transition-colors text-left flex items-center gap-1.5"
                >
                  <FileText className="w-3 h-3 text-[#EA580C] shrink-0" />
                  <span>{lang === 'bn' ? 'ডেলিভারি নীতি' : 'Delivery Policy'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/policy/faq"
                  data-testid="footer-policy-link-faq"
                  className="text-[#EA580C] hover:text-orange-700 font-semibold transition-colors text-left inline-flex items-center gap-1"
                >
                  <span>{lang === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'FAQ & Help'}</span>
                  <ChevronRight className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Compact Bottom Copyright & Payment Badges Bar */}
        <div className="border-t border-slate-200 bg-[#F8FAFC]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-600">
            <div>
              {lang === 'bn' ? footerCms.copyrightTextBn : footerCms.copyrightTextEn}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1">
                {lang === 'bn' ? 'পেমেন্ট মেথড:' : 'Verified Payments:'}
              </span>
              <span className="px-2 py-0.5 rounded bg-white text-[#061A40] font-mono text-[10px] border border-slate-200 font-semibold">
                Cash on Delivery
              </span>
              <span className="px-2 py-0.5 rounded bg-pink-50 text-pink-700 font-mono text-[10px] border border-pink-200 font-semibold">
                bKash
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 font-mono text-[10px] border border-orange-200 font-semibold">
                Nagad
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around text-[10px] font-semibold text-slate-600 shadow-lg">
        <button
          onClick={() => {
            setActiveSection('MARKETPLACE');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 p-1 rounded-lg cursor-pointer ${
            activeSection === 'MARKETPLACE' ? 'text-indigo-900 font-bold' : 'hover:text-slate-900'
          }`}
        >
          <ShoppingBag className="w-5 h-5 text-indigo-900" />
          <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
        </button>

        <button
          onClick={() => {
            setActiveSection('WISHLIST');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 p-1 rounded-lg cursor-pointer relative ${
            activeSection === 'WISHLIST' ? 'text-indigo-900 font-bold' : 'hover:text-slate-900'
          }`}
        >
          <Heart className="w-5 h-5 text-rose-500" />
          <span>{lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}</span>
          {wishlist.length > 0 && (
            <span className="absolute -top-0.5 right-1 px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono">
              {wishlist.length}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setActiveSection('CART');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 p-1 rounded-lg cursor-pointer relative ${
            activeSection === 'CART' ? 'text-indigo-900 font-bold' : 'hover:text-slate-900'
          }`}
        >
          <ShoppingBag className="w-5 h-5 text-indigo-700" />
          <span>{lang === 'bn' ? 'কার্ট' : 'Cart'}</span>
          {enrichedCart.reduce((acc, c) => acc + c.quantity, 0) > 0 && (
            <span className="absolute -top-0.5 right-1 px-1 rounded-full bg-indigo-600 text-white text-[9px] font-mono">
              {enrichedCart.reduce((acc, c) => acc + c.quantity, 0)}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            if (customerProfile) {
              setActiveSection('MY_ORDERS');
            } else {
              setActiveSection('TRACK_ORDER');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 p-1 rounded-lg cursor-pointer ${
            activeSection === 'MY_ORDERS' || activeSection === 'TRACK_ORDER' ? 'text-indigo-900 font-bold' : 'hover:text-slate-900'
          }`}
        >
          <Package className="w-5 h-5 text-emerald-600" />
          <span>{lang === 'bn' ? 'অর্ডার' : 'Orders'}</span>
        </button>

        <button
          onClick={() => {
            if (customerProfile) {
              setActiveSection('ACCOUNT_PROFILE');
            } else {
              setAuthTab('LOGIN');
              setAuthModalOpen(true);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 p-1 rounded-lg cursor-pointer ${
            activeSection === 'ACCOUNT_PROFILE' ? 'text-indigo-900 font-bold' : 'hover:text-slate-900'
          }`}
        >
          <User className="w-5 h-5 text-indigo-600" />
          <span>{customerProfile ? (lang === 'bn' ? 'প্রোফাইল' : 'Account') : (lang === 'bn' ? 'সাইন ইন' : 'Sign In')}</span>
        </button>
      </nav>

      {/* ====================================================================
          MODAL 1: WHITE-LABEL PRINTABLE CUSTOMER INVOICE (ZERO RESELLER INFO)
      ==================================================================== */}
      {invoiceModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div
            data-testid="white-label-customer-invoice"
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <ZavoraLogo variant="compact" />
                <div>
                  <div className="font-bold text-sm text-slate-900">
                    ZAVORA Express — Official Customer Invoice
                  </div>
                  <div className="text-[11px] text-slate-500">
                    support@zavoraexpress.com · Hotline: 09612-880099
                  </div>
                </div>
              </div>
              <button
                onClick={() => setInvoiceModalOrder(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <div className="text-slate-500">Order Number</div>
                <div className="font-mono font-bold text-indigo-700">
                  {invoiceModalOrder.orderNumber}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Billed To</div>
                <div className="font-semibold text-slate-900">
                  {invoiceModalOrder.customerName} ({invoiceModalOrder.customerPhone})
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {invoiceModalOrder.items.map((it, idx) => (
                <div key={idx} className="py-2 flex justify-between">
                  <span>
                    {it.title} ({it.selectedVariant}) × {it.quantity}
                  </span>
                  <span className="font-mono font-semibold">
                    {formatBdt(it.lineTotalBdt, lang)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatBdt(invoiceModalOrder.subtotalBdt, lang)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="font-mono">
                  {formatBdt(invoiceModalOrder.shippingChargeBdt, lang)}
                </span>
              </div>
              {invoiceModalOrder.discountBdt > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono">
                    -{formatBdt(invoiceModalOrder.discountBdt, lang)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-slate-900 pt-1">
                <span>Total Amount</span>
                <span className="font-mono">
                  {formatBdt(invoiceModalOrder.totalAmountBdt, lang)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-[#1E1B4B] text-white font-semibold cursor-pointer"
              >
                Print Invoice
              </button>
              <button
                onClick={() => setInvoiceModalOrder(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: CANCEL / RETURN / REFUND REQUEST MODAL (FULL ORDER OR SPECIFIC ITEMS)
      ==================================================================== */}
      {requestModalOrder &&
        (() => {
          const modalOrderStatus = (requestModalOrder.orderStatus || 'PENDING').toUpperCase();
          const modalEffectivePerms = resolveEffectiveTrackOrderPermissions(
            trackOrderAdminPolicy,
            resellerTrackOrderSettings,
            (requestModalOrder as any).resellerUid || 'reseller_demo_1',
            null
          );
          const modalAllowCancel =
            modalEffectivePerms.cancelEnabledOnTrackPage &&
            isCancelRequestAllowedForStatus(modalOrderStatus);
          const modalAllowReturn =
            modalEffectivePerms.returnEnabledOnTrackPage &&
            isReturnRequestAllowedForStatus(modalOrderStatus);
          const modalItems = requestModalOrder.items || [];

          return (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <form
                onSubmit={handleSubmitOrderRequest}
                className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 text-xs shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {orderRequestType === 'CANCEL_REQUEST'
                        ? lang === 'bn'
                          ? 'অর্ডার ক্যানসেল রিকোয়েস্ট'
                          : 'Cancel Order Request'
                        : orderRequestType === 'RETURN_REQUEST'
                        ? lang === 'bn'
                          ? 'প্রোডাক্ট রিটার্ন রিকোয়েস্ট'
                          : 'Return Order Request'
                        : lang === 'bn'
                        ? 'অর্ডার সাপোর্ট ও সহায়তা'
                        : 'Order Support Request'}{' '}
                      — <span className="font-mono">{requestModalOrder.orderNumber}</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {orderRequestType === 'CANCEL_REQUEST'
                        ? lang === 'bn'
                          ? 'অর্ডারটি Confirmed বা Processing পর্যায়ে থাকায় আপনি সম্পূর্ণ অর্ডার অথবা নির্দিষ্ট প্রোডাক্ট ক্যানসেল রিকোয়েস্ট পাঠাতে পারবেন।'
                          : 'Your order is in Confirmed/Processing stage. You may request to cancel the full order or specific items.'
                        : orderRequestType === 'RETURN_REQUEST'
                        ? lang === 'bn'
                          ? 'অর্ডারটি ডেলিভারি সম্পন্ন হয়েছে। আপনি সম্পূর্ণ অর্ডার অথবা নির্দিষ্ট প্রোডাক্ট রিটার্ন রিকোয়েস্ট পাঠাতে পারবেন।'
                          : 'Your order has been Delivered. You may request a return for the full order or specific items.'
                        : lang === 'bn'
                        ? 'আপনার অর্ডার সংক্রান্ত যেকোনো জিজ্ঞাসা বা সমস্যার কথা নিচে লিখুন।'
                        : 'Describe your inquiry or issue regarding this order below.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRequestModalOrder(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'আবেদনের ধরন (Request Type)' : 'Request Type'}
                  </label>
                  <select
                    value={orderRequestType}
                    onChange={(e) => setOrderRequestType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white text-slate-900 font-medium focus:outline-none focus:border-slate-900"
                  >
                    {modalAllowCancel && (
                      <option value="CANCEL_REQUEST">
                        {lang === 'bn'
                          ? 'ক্যানসেল রিকোয়েস্ট (Cancel Order Request)'
                          : 'Cancel Order Request'}
                      </option>
                    )}
                    {modalAllowReturn && (
                      <option value="RETURN_REQUEST">
                        {lang === 'bn'
                          ? 'রিটার্ন রিকোয়েস্ট (Return / Replacement Request)'
                          : 'Return / Replacement Request'}
                      </option>
                    )}
                    <option value="GENERAL_SUPPORT">
                      {lang === 'bn'
                        ? 'অর্ডার ও ডেলিভারি সাপোর্ট (Order Support)'
                        : 'Order Delivery Support'}
                    </option>
                  </select>
                </div>

                {/* Scope Selector: Full Order vs Specific Products (Checkboxes) */}
                {(orderRequestType === 'CANCEL_REQUEST' ||
                  orderRequestType === 'RETURN_REQUEST') &&
                  modalEffectivePerms.itemLevelCancelReturnEnabled &&
                  modalItems.length > 0 && (
                    <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                      <label className="block font-semibold text-slate-800">
                        {orderRequestType === 'CANCEL_REQUEST'
                          ? lang === 'bn'
                            ? 'আপনি কি সম্পূর্ণ অর্ডার নাকি নির্দিষ্ট প্রোডাক্ট ক্যানসেল করতে চান?'
                            : 'Do you want to cancel the full order or specific product(s)?'
                          : lang === 'bn'
                          ? 'আপনি কি সম্পূর্ণ অর্ডার নাকি নির্দিষ্ট প্রোডাক্ট রিটার্ন করতে চান?'
                          : 'Do you want to return the full order or specific product(s)?'}
                      </label>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOrderRequestScope('FULL_ORDER');
                            setSelectedRequestItemKeys([]);
                          }}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            orderRequestScope === 'FULL_ORDER'
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'bn' ? 'সম্পূর্ণ অর্ডার (Full Order)' : 'Full Order'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOrderRequestScope('SPECIFIC_ITEMS');
                            if (selectedRequestItemKeys.length === 0 && modalItems[0]) {
                              setSelectedRequestItemKeys([
                                `${modalItems[0].publicCode || modalItems[0].title}-0`,
                              ]);
                            }
                          }}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            orderRequestScope === 'SPECIFIC_ITEMS'
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <ListChecks className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'bn'
                              ? 'নির্দিষ্ট প্রোডাক্ট (Specific Items)'
                              : 'Specific Product(s)'}
                          </span>
                        </button>
                      </div>

                      {orderRequestScope === 'SPECIFIC_ITEMS' && (
                        <div className="space-y-2 pt-1 max-h-44 overflow-y-auto">
                          <div className="text-[11px] text-slate-500 font-medium">
                            {lang === 'bn'
                              ? 'টিকমার্ক (✓) দিয়ে প্রোডাক্ট সিলেক্ট করুন:'
                              : 'Select product(s) using the checkboxes below:'}
                          </div>
                          {modalItems.map((it, idx) => {
                            const itemKey = `${it.publicCode || it.title}-${idx}`;
                            const isChecked = selectedRequestItemKeys.includes(itemKey);
                            return (
                              <label
                                key={itemKey}
                                className={`flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                                  isChecked
                                    ? 'bg-white border-[#0F172A] ring-1 ring-[#0F172A]/10'
                                    : 'bg-white/70 border-slate-200 hover:bg-white'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedRequestItemKeys((prev) => [...prev, itemKey]);
                                      } else {
                                        setSelectedRequestItemKeys((prev) =>
                                          prev.filter((k) => k !== itemKey)
                                        );
                                      }
                                    }}
                                    className="w-4 h-4 rounded text-[#0F172A] focus:ring-[#0F172A]"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 truncate">
                                      {it.title}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {it.selectedVariant ? `${it.selectedVariant} • ` : ''}
                                      {lang === 'bn'
                                        ? `পরিমাণ: ${it.quantity}`
                                        : `Qty: ${it.quantity}`}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-mono font-bold text-slate-800 shrink-0">
                                  {formatBdt(it.lineTotalBdt, lang)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {lang === 'bn' ? 'কারণ ও বিস্তারিত বিবরণ *' : 'Reason / Details *'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={orderRequestReason}
                    onChange={(e) => setOrderRequestReason(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'কেন ক্যানসেল বা রিটার্ন করতে চাচ্ছেন তা সংক্ষেপে লিখুন...'
                        : 'Please describe the reason for your request...'
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setRequestModalOrder(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                  >
                    {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    disabled={orderRequestBusy}
                    data-testid="submit-order-request-btn"
                    className="px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {orderRequestBusy
                      ? lang === 'bn'
                        ? 'পাঠানো হচ্ছে...'
                        : 'Submitting...'
                      : lang === 'bn'
                      ? 'রিকোয়েস্ট সাবমিট করুন'
                      : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          );
        })()}

      {/* ====================================================================
          MODAL 3: CUSTOMER AUTHENTICATION (SIGN IN, SIGN UP, FORGOT PASSWORD OTP)
      ==================================================================== */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            data-testid="customer-auth-modal"
            className="relative bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 space-y-5 text-xs shadow-2xl border border-slate-200/90 my-8"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                setAuthModalMessage(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg p-1.5 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Centered Official ZAVORA Express Logo at the Top */}
            <div className="flex flex-col items-center text-center pt-1 space-y-2">
              <ZavoraLogo variant="auth" />
              <div className="space-y-1 pt-1">
                <h3 className="text-base sm:text-lg font-extrabold text-[#061A40] tracking-tight">
                  {authTab === 'LOGIN'
                    ? lang === 'bn'
                      ? 'সাইন ইন করুন (Sign In)'
                      : 'Sign In to ZAVORA Express'
                    : authTab === 'REGISTER'
                    ? lang === 'bn'
                      ? 'নতুন অ্যাকাউন্ট তৈরি করুন (Sign Up)'
                      : 'Create Your Account'
                    : lang === 'bn'
                    ? 'পাসওয়ার্ড রিসেট করুন (Forgot Password)'
                    : 'Forgot Your Password?'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {authTab === 'LOGIN'
                    ? lang === 'bn'
                      ? 'আপনার ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্টে প্রবেশ করুন'
                      : 'Enter your email and password to access your account'
                    : authTab === 'REGISTER'
                    ? lang === 'bn'
                      ? 'দ্রুত চেকআউট ও অর্ডার ট্র্যাকিংয়ের জন্য রেজিস্টার করুন'
                      : 'Fill in your details below to register a new account'
                    : lang === 'bn'
                    ? 'ইমেইলে পাঠানো ভেরিফিকেশন কোড দিয়ে নতুন পাসওয়ার্ড সেট করুন'
                    : 'Verify your email with a 6-digit code to reset your password'}
                </p>
              </div>
            </div>

            {/* Inline Status / Feedback Alert */}
            {authModalMessage && (
              <div
                data-testid="auth-modal-feedback"
                className={`p-3 rounded-xl border text-xs font-medium flex items-start gap-2 ${
                  authModalMessage.type === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : authModalMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-blue-50 border-blue-200 text-blue-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p>{authModalMessage.text}</p>
                  {authModalMessage.gateUrl && (
                    <a
                      href={authModalMessage.gateUrl}
                      data-testid="customer-auth-gate-link"
                      className="inline-flex items-center gap-1 underline font-bold text-rose-800 hover:text-rose-900"
                    >
                      {authModalMessage.gateLabel || 'সঠিক লগইন পেজে যান'} →
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* ==============================================================
                VIEW 1: SIGN IN FORM
            ============================================================== */}
            {authTab === 'LOGIN' && (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCustomerLogin(loginEmail, loginPassword);
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? 'ইমেইল অ্যাড্রেস *' : 'Email Address *'}
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      data-testid="customer-login-email-input"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-[#061A40] focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        {lang === 'bn' ? 'পাসওয়ার্ড *' : 'Password *'}
                      </label>
                      <button
                        type="button"
                        onClick={handleOpenForgotPassword}
                        data-testid="forgot-password-link-btn"
                        className="text-[11px] font-semibold text-[#EA580C] hover:text-orange-700 hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'Forgot password? (পাসওয়ার্ড ভুলে গেছেন?)' : 'Forgot password?'}
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="customer-login-password-input"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-[#061A40] focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authBusy}
                    data-testid="customer-login-submit-btn"
                    className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                  >
                    {authBusy
                      ? lang === 'bn'
                        ? 'সাইন ইন হচ্ছে...'
                        : 'Signing In...'
                      : lang === 'bn'
                      ? 'সাইন ইন (Sign In)'
                      : 'Sign In'}
                  </button>
                </form>

                {/* Bottom "Don't have an account? Sign up" prompt */}
                <div className="pt-3 border-t border-slate-200/80 text-center text-xs text-slate-600">
                  <span>
                    {lang === 'bn' ? "Don't have an account? " : "Don't have an account? "}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMessage(null);
                      setAuthTab('REGISTER');
                    }}
                    data-testid="switch-to-signup-btn"
                    className="font-extrabold text-[#EA580C] hover:text-orange-700 hover:underline cursor-pointer ml-1"
                  >
                    {lang === 'bn' ? 'Sign up (রেজিস্টার করুন)' : 'Sign up'}
                  </button>
                </div>
              </div>
            )}

            {/* ==============================================================
                VIEW 2: SIGN UP (REGISTER) FORM
            ============================================================== */}
            {authTab === 'REGISTER' && (
              <div className="space-y-4">
                <form onSubmit={handleCustomerRegister} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={lang === 'bn' ? 'আপনার নাম লিখুন' : 'Enter your full name'}
                      data-testid="customer-reg-name-input"
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'ইমেইল অ্যাড্রেস *' : 'Email Address *'}
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      data-testid="customer-reg-email-input"
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number (017XXXXXXXX) *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                      placeholder="017XXXXXXXX"
                      maxLength={11}
                      data-testid="customer-reg-phone-input"
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-mono tracking-wider focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}
                    </label>
                    <input
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder={lang === 'bn' ? 'বাড়ি, রোড, এলাকা, জেলা' : 'House, Road, Area, City'}
                      data-testid="customer-reg-address-input"
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *' : 'Password (min 6 chars) *'}
                    </label>
                    <input
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="customer-reg-password-input"
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    data-testid="customer-reg-submit-btn"
                    className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-bold cursor-pointer shadow-xs transition-colors"
                  >
                    {authBusy
                      ? lang === 'bn'
                        ? 'অ্যাকাউন্ট তৈরি হচ্ছে...'
                        : 'Creating Account...'
                      : lang === 'bn'
                      ? 'সাইন আপ সম্পন্ন করুন (Sign Up)'
                      : 'Sign Up'}
                  </button>
                </form>

                {/* Bottom "Already have an account? Sign in" prompt */}
                <div className="pt-3 border-t border-slate-200/80 text-center text-xs text-slate-600">
                  <span>
                    {lang === 'bn' ? 'Already have an account? ' : 'Already have an account? '}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMessage(null);
                      setAuthTab('LOGIN');
                    }}
                    data-testid="switch-to-signin-btn"
                    className="font-extrabold text-[#061A40] hover:text-[#EA580C] hover:underline cursor-pointer ml-1"
                  >
                    {lang === 'bn' ? 'Sign in (সাইন ইন করুন)' : 'Sign in'}
                  </button>
                </div>
              </div>
            )}

            {/* ==============================================================
                VIEW 3: FORGOT PASSWORD — 3-STEP EMAIL VERIFICATION CODE FLOW
            ============================================================== */}
            {authTab === 'RESET' && (
              <div className="space-y-4">
                {/* 3-Step Progress Bar */}
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
                  <div
                    className={`py-1.5 px-2 rounded-lg text-center border ${
                      resetStep === 'EMAIL'
                        ? 'bg-[#061A40] text-white border-[#061A40]'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    1. {lang === 'bn' ? 'ইমেইল' : 'Email'}
                  </div>
                  <div
                    className={`py-1.5 px-2 rounded-lg text-center border ${
                      resetStep === 'VERIFY_CODE'
                        ? 'bg-[#061A40] text-white border-[#061A40]'
                        : resetStep === 'NEW_PASSWORD'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    2. {lang === 'bn' ? 'কোড ভেরিফাই' : 'Verify Code'}
                  </div>
                  <div
                    className={`py-1.5 px-2 rounded-lg text-center border ${
                      resetStep === 'NEW_PASSWORD'
                        ? 'bg-[#061A40] text-white border-[#061A40]'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    3. {lang === 'bn' ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                  </div>
                </div>

                {/* STEP 1: ENTER EMAIL & SEND VERIFICATION CODE */}
                {resetStep === 'EMAIL' && (
                  <form onSubmit={handleSendResetVerificationCode} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {lang === 'bn'
                          ? 'আপনার রেজিস্টার্ড ইমেইল অ্যাড্রেস দিন *'
                          : 'Enter Your Registered Email Address *'}
                      </label>
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        data-testid="reset-email-input"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-[#061A40]"
                      />
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        {lang === 'bn'
                          ? 'আমাদের ব্যাকএন্ড থেকে আপনার এই ইমেইলে ৬-ডিজিটের একটি ভেরিফিকেশন কোড পাঠানো হবে।'
                          : 'Our backend will send a 6-digit verification code to this email address.'}
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy}
                      data-testid="send-reset-code-btn"
                      className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      {authBusy
                        ? lang === 'bn'
                          ? 'ভেরিফিকেশন কোড পাঠানো হচ্ছে...'
                          : 'Sending Verification Code...'
                        : lang === 'bn'
                        ? 'ভেরিফিকেশন কোড পাঠান (Send Code)'
                        : 'Send Verification Code'}
                    </button>
                  </form>
                )}

                {/* STEP 2: ENTER & VERIFY 6-DIGIT CODE */}
                {resetStep === 'VERIFY_CODE' && (
                  <form onSubmit={handleVerifyResetCode} className="space-y-3.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 block">
                          {lang === 'bn' ? 'ইমেইল অ্যাড্রেস:' : 'Verification Email:'}
                        </span>
                        <span className="font-mono font-bold text-slate-800 truncate block">
                          {resetEmail}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setResetStep('EMAIL');
                          setAuthModalMessage(null);
                        }}
                        className="text-[11px] font-semibold text-[#EA580C] hover:underline cursor-pointer shrink-0"
                      >
                        {lang === 'bn' ? 'পরিবর্তন' : 'Change'}
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {lang === 'bn'
                          ? '৬-ডিজিট ভেরিফিকেশন কোড দিন *'
                          : 'Enter 6-Digit Verification Code *'}
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={resetOtpCode}
                        onChange={(e) => setResetOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="123456"
                        data-testid="reset-otp-code-input"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-sm font-bold tracking-[0.3em] text-center focus:outline-none focus:border-[#061A40]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={authBusy || resetOtpCode.trim().length < 6}
                        data-testid="verify-reset-code-btn"
                        className="flex-1 py-2.5 rounded-xl bg-[#061A40] hover:bg-slate-900 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                      >
                        {authBusy
                          ? lang === 'bn'
                            ? 'ভেরিফাই হচ্ছে...'
                            : 'Verifying...'
                          : lang === 'bn'
                          ? 'ভেরিফাই করুন (Verify)'
                          : 'Verify Code'}
                      </button>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={handleSendResetVerificationCode}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                      >
                        {lang === 'bn' ? 'পুনরায় পাঠান' : 'Resend'}
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 3: SET NEW PASSWORD AFTER VERIFICATION */}
                {resetStep === 'NEW_PASSWORD' && (
                  <form onSubmit={handleCustomerPasswordReset} className="space-y-3.5">
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center justify-between">
                      <span>
                        {lang === 'bn'
                          ? `ইমেইল ভেরিফাইড: ${resetEmail}`
                          : `Verified Email: ${resetEmail}`}
                      </span>
                      <span className="font-mono text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded">
                        VERIFIED
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {lang === 'bn'
                          ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *'
                          : 'New Password (minimum 6 characters) *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="••••••••"
                        data-testid="reset-new-password-input"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-[#061A40]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {lang === 'bn'
                          ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন *'
                          : 'Confirm New Password *'}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        data-testid="reset-confirm-password-input"
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-[#061A40]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={authBusy}
                      data-testid="reset-password-submit-btn"
                      className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      {authBusy
                        ? lang === 'bn'
                          ? 'পাসওয়ার্ড আপডেট হচ্ছে...'
                          : 'Updating Password...'
                        : lang === 'bn'
                        ? 'পাসওয়ার্ড রিসেট সম্পন্ন করুন (Reset Password)'
                        : 'Reset Password'}
                    </button>
                  </form>
                )}

                {/* Back to Sign In link */}
                <div className="pt-3 border-t border-slate-200/80 text-center text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMessage(null);
                      setAuthTab('LOGIN');
                    }}
                    data-testid="back-to-signin-from-reset-btn"
                    className="font-bold text-[#061A40] hover:text-[#EA580C] hover:underline cursor-pointer"
                  >
                    {lang === 'bn' ? '← সাইন ইন পেজে ফিরে যান (Back to Sign In)' : '← Back to Sign In'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Banking Payment Modal (bKash & Nagad) */}
      {bkashNagadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100">
            {/* Header with Official Branding */}
            <div
              className={`p-5 text-white flex items-center justify-between ${
                chkPaymentMethod === 'BKASH'
                  ? 'bg-[#E2136E]'
                  : 'bg-gradient-to-r from-[#F7921E] to-[#D12027]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-bold">
                  {chkPaymentMethod === 'BKASH' ? <BkashLogo /> : <NagadLogo />}
                </div>
                <div>
                  <h3 className="text-base font-black tracking-wide leading-tight">
                    {chkPaymentMethod === 'BKASH' ? 'bKash Official Payment' : 'Nagad Official Payment'}
                  </h3>
                  <p className="text-[11px] text-white/90">
                    {lang === 'bn' ? 'অফিসিয়াল মোবাইল ব্যাংকিং চেকআউট' : 'Official Mobile Banking Checkout'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBkashNagadModalOpen(false)}
                className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {/* Payable Total */}
              <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  {lang === 'bn' ? 'মোট প্রদানযোগ্য মূল্য' : 'Total Amount Payable'}
                </span>
                <span className="text-lg font-black font-mono text-indigo-700">
                  {formatBdt(cartTotalPayableBdt, lang)}
                </span>
              </div>

              {/* Merchant/Personal Number & Copy Button */}
              <div className="bg-amber-50/80 border border-amber-200/90 p-4 rounded-2xl space-y-2">
                <div className="text-xs font-bold text-amber-900 flex items-center justify-between">
                  <span>
                    {chkPaymentMethod === 'BKASH' ? 'bKash Personal / Agent' : 'Nagad Personal / Agent'}
                  </span>
                  <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-md font-bold">
                    Send Money / Cash Out
                  </span>
                </div>

                <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-200">
                  <span className="font-mono font-black text-base text-slate-900 tracking-wider">
                    {chkPaymentMethod === 'BKASH' ? '01712998877' : '01822334455'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const targetNum = chkPaymentMethod === 'BKASH' ? '01712998877' : '01822334455';
                      navigator.clipboard.writeText(targetNum);
                      setCopiedBkashPhone(true);
                      setTimeout(() => setCopiedBkashPhone(false), 2000);
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    {copiedBkashPhone ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                        <span>{lang === 'bn' ? 'কপি হয়েছে!' : 'Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'কপি করুন' : 'Copy'}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-amber-900/90 leading-relaxed font-medium">
                  {lang === 'bn'
                    ? `উপরের নম্বরে ৳${cartTotalPayableBdt.toLocaleString('en-US')} টাকা Send Money অথবা Cash Out করুন। এরপর আপনার প্রেরক মোবাইল নম্বর ও ট্রানজ্যাকশন আইডি (TrxID) নিচে দিন।`
                    : `Send Money or Cash Out ৳${cartTotalPayableBdt.toLocaleString('en-US')} to the number above. Then enter your sender number and Transaction ID (TrxID) below.`}
                </p>
              </div>

              {/* Sender Mobile Number Input */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {chkPaymentMethod === 'BKASH'
                    ? lang === 'bn'
                      ? 'প্রেরকের বিকাশ মোবাইল নম্বর *'
                      : 'bKash Sender Mobile Number *'
                    : lang === 'bn'
                    ? 'প্রেরকের নগদ মোবাইল নম্বর *'
                    : 'Nagad Sender Mobile Number *'}
                </label>
                <input
                  type="tel"
                  required
                  value={bkashSenderPhone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 11);
                    setBkashSenderPhone(val);
                  }}
                  placeholder="017XXXXXXXX"
                  maxLength={11}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition ${
                    bkashSenderPhone && (!/^01[3-9]/.test(bkashSenderPhone) || bkashSenderPhone.length < 11)
                      ? 'border-rose-400 bg-rose-50/50 text-rose-900 focus:border-rose-600'
                      : 'border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:border-indigo-600'
                  }`}
                />
                {bkashSenderPhone && !/^01[3-9]/.test(bkashSenderPhone) && (
                  <p className="text-[10px] font-medium text-rose-600 mt-1">
                    {lang === 'bn'
                      ? 'মোবাইল নম্বর অবশ্যই 013-019 দিয়ে শুরু হতে হবে'
                      : 'Mobile number must start with 013-019'}
                  </p>
                )}
              </div>

              {/* Transaction ID Input */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {lang === 'bn' ? 'ট্রানজ্যাকশন আইডি (TrxID) *' : 'Transaction ID (TrxID) *'}
                </label>
                <input
                  type="text"
                  required
                  value={bkashTrxId}
                  onChange={(e) => setBkashTrxId(e.target.value.toUpperCase())}
                  placeholder="e.g. 8N7A6B5C"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono font-bold text-xs text-slate-900 focus:border-indigo-600 transition"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  disabled={
                    bkashSubmitting ||
                    !bkashSenderPhone ||
                    !/^01[3-9]\d{8}$/.test(bkashSenderPhone) ||
                    !bkashTrxId.trim()
                  }
                  onClick={handleConfirmBkashNagadOrder}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs transition shadow-sm cursor-pointer"
                >
                  {bkashSubmitting
                    ? lang === 'bn'
                      ? 'অর্ডার প্রসেস হচ্ছে...'
                      : 'Processing Order...'
                    : lang === 'bn'
                    ? 'অর্ডার কনফার্ম করুন'
                    : 'Confirm Marketplace Order'}
                </button>

                <button
                  type="button"
                  onClick={() => setBkashNagadModalOpen(false)}
                  className="w-full py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                >
                  {lang === 'bn' ? 'পরে করবেন / বাতিল করুন' : 'Cancel / Decide Later'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 5: FAST PRODUCT QUICK VIEW MODAL
      ==================================================================== */}
      {quickViewProduct && (() => {
        const qvStock = resolveProductStockStatusBadge(
          quickViewProduct,
          lang,
          stockStatusOverrides
        );
        const qvDiscount = resolveProductDiscountPercent(quickViewProduct);
        const variantsList = quickViewProduct.variants || [];
        return (
          <div
            data-testid="product-quick-view-modal"
            className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-slate-200 shadow-2xl grid grid-cols-1 sm:grid-cols-12 relative">
              <button
                type="button"
                data-testid="quick-view-close-btn"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close Quick View"
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/95 border border-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer shadow-xs"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="sm:col-span-5 bg-slate-100 h-56 sm:h-auto relative">
                <ProductVisual
                  title={quickViewProduct.title}
                  category={quickViewProduct.category}
                  imageUrl={quickViewProduct.images?.[0]}
                  className="w-full h-full object-cover"
                />
                {qvDiscount > 0 && (
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-[#EA580C] text-white text-[11px] font-bold font-mono">
                    -{qvDiscount}% OFF
                  </span>
                )}
              </div>

              <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4 text-xs">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 pr-8">
                    <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#EA580C] font-bold text-[11px]">
                      {quickViewProduct.category}
                    </span>
                    <span className={`text-[11px] font-bold ${qvStock.textClass}`}>
                      {qvStock.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-500 font-bold text-[11px]">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {quickViewProduct.ratingAverage} ({quickViewProduct.ratingCount})
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-[#061A40] leading-snug">
                    {lang === 'bn' && quickViewProduct.titleBn
                      ? quickViewProduct.titleBn
                      : quickViewProduct.title}
                  </h3>

                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold font-mono tabular-nums text-[#061A40]">
                      {formatBdt(quickViewProduct.sellingPriceBdt, lang)}
                    </span>
                    {quickViewProduct.compareAtPriceBdt && (
                      <span className="text-xs font-mono text-slate-400 line-through">
                        {formatBdt(quickViewProduct.compareAtPriceBdt, lang)}
                      </span>
                    )}
                  </div>

                  <p className="text-slate-600 leading-relaxed line-clamp-3">
                    {lang === 'bn' && quickViewProduct.descriptionBn
                      ? quickViewProduct.descriptionBn
                      : quickViewProduct.description}
                  </p>

                  {variantsList.length > 0 && variantsList[0]?.options?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-bold text-slate-700">
                        {variantsList[0].label}:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {variantsList[0].options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setQuickViewVariant(opt)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                              quickViewVariant === opt
                                ? 'bg-[#061A40] text-white border-[#061A40]'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setQuickViewQty((q) => Math.max(1, q - 1))}
                        className="px-2.5 py-2 text-slate-700 hover:bg-slate-200/70 rounded-l-xl cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-mono font-bold text-xs tabular-nums">
                        {quickViewQty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuickViewQty((q) =>
                            Math.min(Math.max(1, quickViewProduct.stockQuantity || 10), q + 1)
                          )
                        }
                        className="px-2.5 py-2 text-slate-700 hover:bg-slate-200/70 rounded-r-xl cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!qvStock.canPurchase}
                      data-testid="quick-view-add-to-bag-btn"
                      onClick={() => {
                        handleAddToCart(quickViewProduct, quickViewQty, quickViewVariant, false);
                        setQuickViewProduct(null);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl border border-[#061A40] text-[#061A40] hover:bg-slate-50 font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      {lang === 'bn' ? '+ ব্যাগে যোগ করুন' : '+ Add to Bag'}
                    </button>

                    <button
                      type="button"
                      disabled={!qvStock.canPurchase}
                      data-testid="quick-view-buy-now-btn"
                      onClick={() => {
                        handleAddToCart(quickViewProduct, quickViewQty, quickViewVariant, true);
                        setQuickViewProduct(null);
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-bold text-xs cursor-pointer disabled:opacity-40"
                    >
                      {lang === 'bn' ? 'অর্ডার করুন' : 'Order Now'}
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="quick-view-full-details-btn"
                    onClick={() => {
                      const target = quickViewProduct;
                      setQuickViewProduct(null);
                      openProductDetail(target);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1"
                  >
                    <span>{lang === 'bn' ? 'সম্পূর্ণ বিস্তারিত দেখুন' : 'View Full Product Details'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {selectedProduct && (
        <CustomerSellerChatDrawer
          open={sellerChatOpen}
          onClose={() => setSellerChatOpen(false)}
          product={selectedProduct}
          customerToken={customerToken}
          customerProfile={customerProfile}
          onRequireLogin={() => {
            setSellerChatOpen(false);
            setAuthTab('LOGIN');
            setAuthModalOpen(true);
          }}
        />
      )}
    </div>
  );
};
