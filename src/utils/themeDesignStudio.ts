// ============================================================================
// KENAX BD — 7-STEP ADVANCED THEME & DESIGN STUDIO ENGINE
// Master Admin Option Library + Per-Store Draft/Publish Isolation + Sanitization
// ============================================================================

export type StudioSectionKey =
  | 'header'
  | 'nav'
  | 'hero'
  | 'category'
  | 'card'
  | 'footer'
  | 'colors'
  | 'checkout_page'
  | 'thank_you_page'
  | 'track_order_page'
  | 'info';

export type HeaderStyleId =
  | 'header_announcement_classic'
  | 'header_split_promo'
  | 'header_minimal_utility'
  | 'header_dark_trust_ribbon';

export type CheckoutPageStyleId =
  | 'checkout_one_page_cod'
  | 'checkout_two_column_summary'
  | 'checkout_express_minimal'
  | 'checkout_stepped_verified';

export type ThankYouPageStyleId =
  | 'thank_you_order_receipt_card'
  | 'thank_you_timeline_tracker'
  | 'thank_you_whatsapp_invoice'
  | 'thank_you_minimal_confirmation';

export type TrackOrderPageStyleId =
  | 'track_order_live_stepper'
  | 'track_order_courier_timeline'
  | 'track_order_compact_lookup'
  | 'track_order_detailed_manifest';

export type NavigationStyleId =
  | 'nav_daraz'
  | 'nav_chaldal'
  | 'nav_pickaboo_dark'
  | 'nav_rokomari'
  | 'nav_ajkerdeal'
  | 'nav_minimal'
  | 'nav_floating_search';

export type HeroStyleId =
  | 'hero_container_simple'
  | 'hero_classic_split'
  | 'hero_full_overlay'
  | 'hero_minimal_centered'
  | 'hero_gradient_bold'
  | 'hero_image_slider'
  | 'hero_promo_split';

export type CategoryStyleId =
  | 'cat_circle_grid'
  | 'cat_card_grid'
  | 'cat_pill_chips'
  | 'cat_masonry'
  | 'cat_banner_grid'
  | 'cat_minimal_list'
  | 'cat_featured_collection';

export type ProductCardStyleId =
  | 'card_grid'
  | 'card_list'
  | 'card_modern'
  | 'card_overlay'
  | 'card_minimal'
  | 'card_bold'
  | 'card_glass'
  | 'card_compact'
  | 'card_featured';

export type CardBorderRadius = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type CardShadowIntensity = 'none' | 'sm' | 'md' | 'lg';
export type CardImageAspectRatio = '1:1' | '4:5' | '3:4' | '16:9';
export type CardImageFit = 'cover' | 'contain';
export type CardButtonStyle = 'rounded' | 'square' | 'pill';
export type CardSpacingMode = 'compact' | 'normal' | 'spacious';
export type CardTitleLineLimit = 1 | 2 | 3;
export type CardOverlayGradient = 'subtle' | 'dark' | 'vibrant';

export interface ProductCardStyleConfig {
  showDiscountBadge: boolean;
  showWishlistIcon: boolean;
  showRating: boolean;
  showOldPrice: boolean;
  showAddToCart: boolean;
  showBuyNow: boolean;
  showStockStatus: boolean;
  showCategory: boolean;
  showSku: boolean;
  borderRadius: CardBorderRadius;
  shadowIntensity: CardShadowIntensity;
  borderVisibility: boolean;
  imageAspectRatio: CardImageAspectRatio;
  imageFit: CardImageFit;
  buttonStyle: CardButtonStyle;
  cardSpacing: CardSpacingMode;
  titleLineLimit: CardTitleLineLimit;
  overlayGradient: CardOverlayGradient;
}

export type FooterStyleId =
  | 'footer_multi_column'
  | 'footer_minimal'
  | 'footer_dark'
  | 'footer_compact_centered'
  | 'footer_bold_corporate'
  | 'footer_newsletter'
  | 'footer_social_links'
  | 'footer_contact_focused';

export type ColorPaletteId =
  | 'palette_classic_indigo'
  | 'palette_ocean_blue'
  | 'palette_emerald_green'
  | 'palette_sunset_orange'
  | 'palette_rose_pink'
  | 'palette_premium_charcoal'
  | 'palette_neutral_minimal'
  | 'palette_custom';

export type StudioFontPreset = 'inter' | 'poppins' | 'hind_siliguri' | 'playfair' | 'dm_sans';
export type StudioHeadingWeight = 'semibold' | 'bold' | 'extrabold';
export type StudioButtonShape = 'rounded' | 'pill' | 'sharp';
export type StudioButtonStyle = 'solid' | 'outline' | 'soft_shadow';

export interface DesignOptionChangelogEntry {
  version: string;
  note: string;
  updatedAt: string;
}

export type AnnouncementMotionMode = 'STATIC' | 'MOVING';
export type AnnouncementContactType = 'WHATSAPP' | 'PHONE' | 'NONE';
export type HeaderLogoPosition = 'LEFT' | 'CENTER' | 'RIGHT';
export type MobileHeaderLogoPosition = 'LEFT' | 'CENTER';
export type HeaderSearchPosition = 'BESIDE_LOGO' | 'BELOW_LOGO';
export type ActionItemPlacement = 'HEADER_RIGHT' | 'TOP_BAR_RIGHT' | 'HEADER_LEFT' | 'SUB_BAR' | 'NAV_BAR';
export type TrackOrderIconPlacement = ActionItemPlacement;

export interface HeaderStyleLayoutConfig {
  showAnnouncementBar: boolean;
  announcementMode: AnnouncementMotionMode;
  announcementContinuousMarquee?: boolean;
  announcementText: string;
  announcementTextBn: string;
  showAnnouncementWhatsapp: boolean;
  announcementWhatsappNumber: string;
  announcementContactType?: AnnouncementContactType;
  announcementContactNumber?: string;
  desktopLogoPosition: HeaderLogoPosition;
  mobileLogoPosition: MobileHeaderLogoPosition;
  showSearchBar: boolean;
  desktopSearchPosition: HeaderSearchPosition;
  mobileSearchPosition: HeaderSearchPosition;
  mobileSearchExpandable?: boolean;
  desktopSearchExpandable?: boolean;
  showSignIn: boolean; // Permanent (always true by default, locked in UI)
  signInPlacement?: ActionItemPlacement;
  showTrackOrder: boolean;
  trackOrderPlacement: TrackOrderIconPlacement;
  showWishlistIcon: boolean;
  wishlistPlacement?: ActionItemPlacement;
  showCartIcon: boolean;
  cartPlacement?: ActionItemPlacement;
  showCallIcon: boolean;
  callPlacement?: ActionItemPlacement;
  showHelpIcon?: boolean;
  helpPlacement?: ActionItemPlacement;
  showLanguageToggle?: boolean;
  languagePlacement?: ActionItemPlacement;
  headerThemeVariant?: 'LIGHT' | 'DARK' | 'BRAND_TINT' | 'SPLIT_ACCENT';
}

export type NavItemKey =
  | 'categories_dropdown'
  | 'home'
  | 'all_products'
  | 'flash_deals'
  | 'track_order'
  | 'customer_support'
  | 'app_offer';

export type NavItemPlacement = 'LEFT' | 'CENTER' | 'RIGHT';
export type NavThemeVariant = 'LIGHT' | 'DARK' | 'BRAND_PRIMARY' | 'GLASS' | 'CLEAN_BORDER';
export type NavActiveStyle = 'PILL' | 'UNDERLINE' | 'BOLD_TAG' | 'CONTAINER';
export type MobileNavMode = 'BOTTOM_BAR' | 'SCROLLABLE_PILLS' | 'HAMBURGER_DRAWER';

export interface NavigationStyleLayoutConfig {
  stickyNav: boolean;
  stickyOnScroll?: boolean;
  showCategoriesDropdown: boolean;
  showHomeLink: boolean;
  showAllProducts: boolean;
  showFlashDeals: boolean;
  showTrackOrder: boolean;
  showCustomerSupport: boolean;
  showAppOffer: boolean;
  showIcons: boolean;
  showBadges: boolean;
  itemsOrder: NavItemKey[];
  itemPlacements: Record<NavItemKey, NavItemPlacement>;
  categoriesPlacement?: NavItemPlacement;
  homePlacement?: NavItemPlacement;
  allProductsPlacement?: NavItemPlacement;
  flashDealsPlacement?: NavItemPlacement;
  trackOrderPlacement?: NavItemPlacement;
  customerSupportPlacement?: NavItemPlacement;
  appOfferPlacement?: NavItemPlacement;
  navThemeVariant: NavThemeVariant;
  themeVariant?: NavThemeVariant;
  activeItemStyle: NavActiveStyle;
  mobileNavMode: MobileNavMode;
}

export interface FooterStyleLayoutConfig {
  showNewsletter: boolean;
  newsletterTitle: string;
  showQuickLinks: boolean;
  showCategoriesLinks: boolean;
  showContactInfo: boolean;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  showSocialLinks: boolean;
  showPaymentBadges: boolean;
  showCopyright: boolean;
  copyrightText: string;
  showTrustBadges: boolean;
  footerThemeVariant?: 'LIGHT' | 'DARK' | 'BRAND_TINT' | 'MINIMAL';
}

export interface CheckoutPageStyleLayoutConfig {
  showExpressCodBanner: boolean;
  expressBannerText: string;
  showOrderSummaryBox: boolean;
  showCustomerNotes: boolean;
  showPromoCoupon: boolean;
  showDistrictSelector: boolean;
  showPhoneValidation: boolean;
  showTrustBadges: boolean;
  showPaymentMethodSelector: boolean;
  checkoutButtonText: string;
  layoutVariant?: 'ONE_PAGE' | 'TWO_COLUMN' | 'EXPRESS' | 'STEPPED';
}

export interface ThankYouPageStyleLayoutConfig {
  showOrderDetailsSummary: boolean;
  showDeliveryAddressDetails: boolean;
  showPdfInvoiceButton: boolean;
  showWhatsappConfirmationButton: boolean;
  showTrackOrderButton: boolean;
  showRecommendedProducts: boolean;
  thankYouHeadingText: string;
  thankYouSubheadingText: string;
  customMessage: string;
  whatsappNumber: string;
}

export interface TrackOrderPageStyleLayoutConfig {
  showOrderDetailsSummary: boolean;
  showDeliveryAddressDetails: boolean;
  showCourierTimeline: boolean;
  showSupportHotline: boolean;
  showWhatsappHelp: boolean;
  showLookupForm: boolean;
  trackerHeading: string;
  trackerSubheading: string;
  hotlinePhone: string;
}

export interface DesignOptionItem {
  id: string;
  section: Exclude<StudioSectionKey, 'info'>;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  previewRef: string;
  enabled: boolean;
  published: boolean;
  isDefault: boolean;
  allowedPlans: string[]; // e.g. ['FREE', 'STARTER', 'PRO', 'ENTERPRISE', 'plan_free', 'plan_starter', 'plan_pro', 'plan_vip']
  version: string;
  changelog: DesignOptionChangelogEntry[];
  updatedAt: string;
  headerConfig?: HeaderStyleLayoutConfig;
  navConfig?: NavigationStyleLayoutConfig;
  cardConfig?: Partial<ProductCardStyleConfig>;
  footerConfig?: FooterStyleLayoutConfig;
  checkoutPageConfig?: CheckoutPageStyleLayoutConfig;
  thankYouPageConfig?: ThankYouPageStyleLayoutConfig;
  trackOrderPageConfig?: TrackOrderPageStyleLayoutConfig;
  paletteColors?: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    pageBgColor: string;
    cardBgColor: string;
    mainTextColor: string;
    mutedTextColor: string;
    borderColor: string;
  };
}

export interface ColorsAndTypographyConfig {
  paletteId: ColorPaletteId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pageBgColor: string;
  cardBgColor: string;
  mainTextColor: string;
  mutedTextColor: string;
  borderColor: string;
  fontPreset: StudioFontPreset;
  headingWeight: StudioHeadingWeight;
  buttonShape: StudioButtonShape;
  borderRadiusPx: number; // 4, 8, 12, 16, 20
  buttonStyle: StudioButtonStyle;
}

export interface HeroSlideItem {
  id: string;
  heading: string;
  subtitle: string;
  ctaLabel: string;
  ctaDestination: string;
  imageUrl: string;
}

export interface HeroCustomizationConfig {
  heading: string;
  subtitle: string;
  ctaLabel: string;
  ctaDestination: string;
  imageUrl: string;
  backgroundStyle: string;
  textAlignment: 'left' | 'center' | 'right';
  slides: HeroSlideItem[];
}

export interface StoreInfoCustomizationConfig {
  storeLogoUrl: string;
  storeFaviconUrl?: string;
  storeName: string;
  storeTagline: string;
  storeDescription?: string;
  subdomain?: string;
  announcementEnabled: boolean;
  announcementText: string;
  contactPhone: string;
  whatsappNumber: string;
  contactEmail: string;
  contactAddress: string;
  headerBrandingText: string;
  footerBrandingText: string;
  showTrustBadges: boolean;
  trustDeliveryText: string;
  trustAuthenticText: string;
  trustSupportText: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
    tiktok: string;
  };
}

export interface StoreDesignConfig {
  headerStyleId?: HeaderStyleId;
  headerConfig?: HeaderStyleLayoutConfig;
  navStyleId: NavigationStyleId;
  navConfig?: NavigationStyleLayoutConfig;
  heroStyleId: HeroStyleId;
  categoryStyleId: CategoryStyleId;
  cardStyleId: ProductCardStyleId;
  cardConfig?: ProductCardStyleConfig;
  footerStyleId: FooterStyleId;
  footerConfig?: FooterStyleLayoutConfig;
  checkoutPageStyleId?: CheckoutPageStyleId;
  checkoutPageConfig?: CheckoutPageStyleLayoutConfig;
  thankYouPageStyleId?: ThankYouPageStyleId;
  thankYouPageConfig?: ThankYouPageStyleLayoutConfig;
  trackOrderPageStyleId?: TrackOrderPageStyleId;
  trackOrderPageConfig?: TrackOrderPageStyleLayoutConfig;
  colors: ColorsAndTypographyConfig;
  heroConfig: HeroCustomizationConfig;
  storeInfo: StoreInfoCustomizationConfig;
}

export interface StoreThemeStudioRecord {
  storeId: string;
  storeSlug: string;
  draft: StoreDesignConfig;
  published: StoreDesignConfig;
  previousPublished: StoreDesignConfig | null;
  hasUnsavedChanges: boolean;
  hasUnpublishedChanges: boolean;
  version: number;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface GlobalDesignOptionLibrary {
  options: DesignOptionItem[];
  updatedAt: string;
  updatedBy: string;
}

export const ALL_PLANS_LIST = [
  'FREE',
  'STARTER',
  'PRO',
  'ENTERPRISE',
  'plan_free',
  'plan_starter',
  'plan_pro',
  'plan_vip',
];

export const STUDIO_FONT_FAMILIES: Record<StudioFontPreset, { label: string; css: string }> = {
  inter: {
    label: 'Inter + Noto Sans Bengali (Clean Modern)',
    css: "'Inter', 'Noto Sans Bengali', sans-serif",
  },
  poppins: {
    label: 'Poppins + Hind Siliguri (Contemporary Geometric)',
    css: "'Poppins', 'Hind Siliguri', sans-serif",
  },
  hind_siliguri: {
    label: 'Hind Siliguri (Native Bengali First)',
    css: "'Hind Siliguri', 'Inter', sans-serif",
  },
  playfair: {
    label: 'Playfair Display + Inter (Editorial Luxury)',
    css: "'Playfair Display', 'Noto Sans Bengali', serif",
  },
  dm_sans: {
    label: 'DM Sans (Crisp Retail Commerce)',
    css: "'DM Sans', 'Noto Sans Bengali', sans-serif",
  },
};

export const STUDIO_SECTIONS_META: Array<{
  stepNumber: number;
  key: StudioSectionKey;
  shortLabelEn: string;
  shortLabelBn: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}> = [
  {
    stepNumber: 1,
    key: 'header',
    shortLabelEn: 'Header',
    shortLabelBn: 'হেডার',
    titleEn: 'Header Style',
    titleBn: 'হেডার স্টাইল (Header)',
    descEn: 'Configure top announcement ribbon, hotline bar, language switcher, and branding header.',
    descBn: 'স্টোরের উপরের অ্যানাউন্সমেন্ট বার, হটলাইন এবং ব্র্যান্ডিং হেডার ডিজাইন নির্বাচন করুন।',
  },
  {
    stepNumber: 2,
    key: 'nav',
    shortLabelEn: 'Nav',
    shortLabelBn: 'ন্যাপ',
    titleEn: 'Navigation Style',
    titleBn: 'নেভিগেশন স্টাইল (Nav)',
    descEn: 'Choose how visitors search, browse categories, and access their cart in the top navigation.',
    descBn: 'স্টোরের উপরের নেভিগেশন, সার্চ বার এবং ক্যাটাগরি মেনু কেমন দেখাবে তা নির্বাচন করুন।',
  },
  {
    stepNumber: 3,
    key: 'hero',
    shortLabelEn: 'Hero',
    shortLabelBn: 'হিরো',
    titleEn: 'Hero Style',
    titleBn: 'হিরো ব্যানার লেআউট (Hero)',
    descEn: 'Select your main storefront hero banner layout and configure promotional messaging.',
    descBn: 'হোমপেজের মূল ব্যানার লেআউট, হেডিং, ছবি এবং কল-টু-অ্যাকশন বাটন সাজান।',
  },
  {
    stepNumber: 4,
    key: 'category',
    shortLabelEn: 'Category',
    shortLabelBn: 'ক্যাটাগরি',
    titleEn: 'Category Design',
    titleBn: 'ক্যাটাগরি ডিজাইন (Category)',
    descEn: 'Display your actual store categories as circular icons, cards, chips, masonry, or banners.',
    descBn: 'আপনার স্টোরের ক্যাটাগরিগুলো সার্কেল, কার্ড, চিপস বা ব্যানার আকারে প্রদর্শন করুন।',
  },
  {
    stepNumber: 5,
    key: 'card',
    shortLabelEn: 'Card',
    shortLabelBn: 'কার্ড',
    titleEn: 'Product Card Style',
    titleBn: 'প্রোডাক্ট কার্ড স্টাইল (Card)',
    descEn: 'Control how product photos, prices, genuine discounts, and Add to Cart actions appear.',
    descBn: 'প্রোডাক্টের ছবি, দাম, ডিসকাউন্ট ব্যাজ এবং অর্ডার বাটনের কার্ড ডিজাইন নির্বাচন করুন।',
  },
  {
    stepNumber: 6,
    key: 'footer',
    shortLabelEn: 'Footer',
    shortLabelBn: 'ফুটার',
    titleEn: 'Footer Style',
    titleBn: 'ফুটার স্টাইল (Footer)',
    descEn: 'Choose a clean footer layout displaying your verified contact info and store links.',
    descBn: 'নিচের ফুটার সেকশনের ডিজাইন নির্বাচন করুন।',
  },
  {
    stepNumber: 7,
    key: 'colors',
    shortLabelEn: 'Brand Colors',
    shortLabelBn: 'ব্র্যান্ড কালার্স',
    titleEn: 'Brand Colors',
    titleBn: 'ব্র্যান্ড কালার্স (Brand Colors)',
    descEn: 'Choose coordinated brand color presets or fine-tune Primary, Secondary, and Accent colors.',
    descBn: 'কোঅর্ডিনেটেড প্রিসেট প্যালেট অথবা প্রাইমারি, সেকেন্ডারি ও অ্যাকসেন্ট কালার নির্ধারণ করুন।',
  },
  {
    stepNumber: 8,
    key: 'checkout_page',
    shortLabelEn: 'Checkout Page',
    shortLabelBn: 'চেকআউট পেইজ',
    titleEn: 'Checkout Page Layout',
    titleBn: 'চেকআউট পেইজ (Checkout Page)',
    descEn: 'Select how customers enter delivery details, select Cash on Delivery / bKash, and confirm orders.',
    descBn: 'কাস্টমারের নাম, ঠিকানা, ডেলিভারি চার্জ ও অর্ডার কনফার্ম করার চেকআউট পেইজের লেআউট নির্বাচন করুন।',
  },
  {
    stepNumber: 9,
    key: 'thank_you_page',
    shortLabelEn: 'Thank You Order Received Page',
    shortLabelBn: 'থ্যাংক ইউ অর্ডার রিসিভ পেইজ',
    titleEn: 'Thank You Order Received Page',
    titleBn: 'থ্যাংক ইউ অর্ডার রিসিভ পেইজ (Thank You Order Received Page)',
    descEn: 'Configure the post-purchase order confirmation receipt, invoice download, and next-step summary.',
    descBn: 'অর্ডার সম্পন্ন হওয়ার পর কনফার্মেশন রিসিট, অর্ডার আইডি এবং ইনভয়েস পেইজের ডিজাইন নির্বাচন করুন।',
  },
  {
    stepNumber: 10,
    key: 'track_order_page',
    shortLabelEn: 'Track Order Page',
    shortLabelBn: 'ট্রাক অর্ডার পেইজ',
    titleEn: 'Track Order Page',
    titleBn: 'ট্রাক অর্ডার পেইজ (Track Order Page)',
    descEn: 'Choose the live order tracking interface where customers look up courier status by Order ID or phone.',
    descBn: 'অর্ডার আইডি বা মোবাইল নম্বর দিয়ে কুরিয়ার ও ডেলিভারি স্ট্যাটাস ট্র্যাক করার পেইজ ডিজাইন নির্বাচন করুন।',
  },
  {
    stepNumber: 11,
    key: 'info',
    shortLabelEn: 'Store Info',
    shortLabelBn: 'স্টোর ইনফো',
    titleEn: 'Store Info',
    titleBn: 'স্টোর ইনফো (Store Info)',
    descEn: 'Configure your store name, subdomain, tagline, logo, favicon, contact details, and social links.',
    descBn: 'স্টোরের নাম, সাবডোমেইন, ট্যাগলাইন, লোগো, ফেভিকন এবং যোগাযোগের তথ্য সেট করুন।',
  },
];

const INITIAL_TIMESTAMP = '2026-10-25T10:00:00.000Z';

export const DEFAULT_HEADER_STYLE_CONFIGS: Record<HeaderStyleId, HeaderStyleLayoutConfig> = {
  header_announcement_classic: {
    showAnnouncementBar: true,
    announcementMode: 'MOVING',
    announcementContinuousMarquee: true,
    announcementText: 'Cash on Delivery Available Nationwide',
    announcementTextBn: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
    showAnnouncementWhatsapp: true,
    announcementWhatsappNumber: '',
    announcementContactType: 'WHATSAPP',
    announcementContactNumber: '',
    desktopLogoPosition: 'LEFT',
    mobileLogoPosition: 'LEFT',
    showSearchBar: true,
    desktopSearchPosition: 'BESIDE_LOGO',
    mobileSearchPosition: 'BELOW_LOGO',
    mobileSearchExpandable: false,
    desktopSearchExpandable: false,
    showSignIn: true,
    signInPlacement: 'HEADER_RIGHT',
    showTrackOrder: true,
    trackOrderPlacement: 'HEADER_RIGHT',
    showWishlistIcon: true,
    wishlistPlacement: 'HEADER_RIGHT',
    showCartIcon: true,
    cartPlacement: 'HEADER_RIGHT',
    showCallIcon: true,
    callPlacement: 'TOP_BAR_RIGHT',
    showHelpIcon: false,
    helpPlacement: 'HEADER_RIGHT',
    showLanguageToggle: false,
    languagePlacement: 'HEADER_RIGHT',
    headerThemeVariant: 'LIGHT',
  },
  header_split_promo: {
    showAnnouncementBar: true,
    announcementMode: 'STATIC',
    announcementContinuousMarquee: false,
    announcementText: 'Special Flash Offer Live Now — Order Today!',
    announcementTextBn: 'স্পেশাল ফ্ল্যাশ অফার চলছে — আজই অর্ডার করুন!',
    showAnnouncementWhatsapp: true,
    announcementWhatsappNumber: '',
    announcementContactType: 'WHATSAPP',
    announcementContactNumber: '',
    desktopLogoPosition: 'CENTER',
    mobileLogoPosition: 'CENTER',
    showSearchBar: true,
    desktopSearchPosition: 'BELOW_LOGO',
    mobileSearchPosition: 'BELOW_LOGO',
    mobileSearchExpandable: false,
    desktopSearchExpandable: false,
    showSignIn: true,
    signInPlacement: 'TOP_BAR_RIGHT',
    showTrackOrder: true,
    trackOrderPlacement: 'TOP_BAR_RIGHT',
    showWishlistIcon: false,
    wishlistPlacement: 'HEADER_RIGHT',
    showCartIcon: true,
    cartPlacement: 'HEADER_RIGHT',
    showCallIcon: true,
    callPlacement: 'TOP_BAR_RIGHT',
    showHelpIcon: false,
    helpPlacement: 'HEADER_RIGHT',
    showLanguageToggle: false,
    languagePlacement: 'HEADER_RIGHT',
    headerThemeVariant: 'SPLIT_ACCENT',
  },
  header_minimal_utility: {
    showAnnouncementBar: false,
    announcementMode: 'STATIC',
    announcementContinuousMarquee: false,
    announcementText: 'Verified Store • Fast Nationwide Delivery',
    announcementTextBn: 'ভেরিফাইড স্টোর • দ্রুত ডেলিভারি সুবিধা',
    showAnnouncementWhatsapp: false,
    announcementWhatsappNumber: '',
    announcementContactType: 'NONE',
    announcementContactNumber: '',
    desktopLogoPosition: 'LEFT',
    mobileLogoPosition: 'LEFT',
    showSearchBar: true,
    desktopSearchPosition: 'BESIDE_LOGO',
    mobileSearchPosition: 'BESIDE_LOGO',
    mobileSearchExpandable: true,
    desktopSearchExpandable: false,
    showSignIn: true,
    signInPlacement: 'HEADER_RIGHT',
    showTrackOrder: true,
    trackOrderPlacement: 'HEADER_RIGHT',
    showWishlistIcon: false,
    wishlistPlacement: 'HEADER_RIGHT',
    showCartIcon: true,
    cartPlacement: 'HEADER_RIGHT',
    showCallIcon: false,
    callPlacement: 'TOP_BAR_RIGHT',
    showHelpIcon: false,
    helpPlacement: 'HEADER_RIGHT',
    showLanguageToggle: false,
    languagePlacement: 'HEADER_RIGHT',
    headerThemeVariant: 'LIGHT',
  },
  header_dark_trust_ribbon: {
    showAnnouncementBar: true,
    announcementMode: 'MOVING',
    announcementContinuousMarquee: true,
    announcementText: 'Cash on Delivery • Easy Return & Support',
    announcementTextBn: 'ক্যাশ অন ডেলিভারি • সহজ রিটার্ন ও সাপোর্ট',
    showAnnouncementWhatsapp: true,
    announcementWhatsappNumber: '',
    announcementContactType: 'PHONE',
    announcementContactNumber: '',
    desktopLogoPosition: 'CENTER',
    mobileLogoPosition: 'LEFT',
    showSearchBar: true,
    desktopSearchPosition: 'BESIDE_LOGO',
    mobileSearchPosition: 'BELOW_LOGO',
    mobileSearchExpandable: false,
    desktopSearchExpandable: false,
    showSignIn: true,
    signInPlacement: 'HEADER_RIGHT',
    showTrackOrder: true,
    trackOrderPlacement: 'SUB_BAR',
    showWishlistIcon: true,
    wishlistPlacement: 'HEADER_RIGHT',
    showCartIcon: true,
    cartPlacement: 'HEADER_RIGHT',
    showCallIcon: true,
    callPlacement: 'TOP_BAR_RIGHT',
    showHelpIcon: false,
    helpPlacement: 'HEADER_RIGHT',
    showLanguageToggle: false,
    languagePlacement: 'HEADER_RIGHT',
    headerThemeVariant: 'DARK',
  },
};

export function sanitizeHeaderStyleLayoutConfig(
  raw: any,
  fallbackId: HeaderStyleId = 'header_announcement_classic'
): HeaderStyleLayoutConfig {
  const base =
    DEFAULT_HEADER_STYLE_CONFIGS[fallbackId] ||
    DEFAULT_HEADER_STYLE_CONFIGS.header_announcement_classic;
  if (!raw || typeof raw !== 'object') {
    return { ...base };
  }

  const validPlacements: ActionItemPlacement[] = [
    'HEADER_RIGHT',
    'TOP_BAR_RIGHT',
    'HEADER_LEFT',
    'SUB_BAR',
    'NAV_BAR',
  ];

  return {
    showAnnouncementBar:
      typeof raw.showAnnouncementBar === 'boolean'
        ? raw.showAnnouncementBar
        : base.showAnnouncementBar,
    announcementMode:
      raw.announcementMode === 'MOVING' || raw.announcementMode === 'STATIC'
        ? raw.announcementMode
        : base.announcementMode,
    announcementContinuousMarquee:
      typeof raw.announcementContinuousMarquee === 'boolean'
        ? raw.announcementContinuousMarquee
        : base.announcementContinuousMarquee ?? true,
    announcementText:
      typeof raw.announcementText === 'string' && raw.announcementText.trim()
        ? raw.announcementText.trim().slice(0, 220)
        : base.announcementText,
    announcementTextBn:
      typeof raw.announcementTextBn === 'string' && raw.announcementTextBn.trim()
        ? raw.announcementTextBn.trim().slice(0, 220)
        : base.announcementTextBn,
    showAnnouncementWhatsapp:
      typeof raw.showAnnouncementWhatsapp === 'boolean'
        ? raw.showAnnouncementWhatsapp
        : base.showAnnouncementWhatsapp,
    announcementWhatsappNumber:
      typeof raw.announcementWhatsappNumber === 'string' && raw.announcementWhatsappNumber.trim()
        ? raw.announcementWhatsappNumber.trim().slice(0, 40)
        : base.announcementWhatsappNumber,
    announcementContactType:
      raw.announcementContactType === 'WHATSAPP' ||
      raw.announcementContactType === 'PHONE' ||
      raw.announcementContactType === 'NONE'
        ? raw.announcementContactType
        : base.announcementContactType || (base.showAnnouncementWhatsapp ? 'WHATSAPP' : 'NONE'),
    announcementContactNumber:
      typeof raw.announcementContactNumber === 'string' && raw.announcementContactNumber.trim()
        ? raw.announcementContactNumber.trim().slice(0, 40)
        : base.announcementContactNumber || base.announcementWhatsappNumber,
    desktopLogoPosition:
      raw.desktopLogoPosition === 'LEFT' ||
      raw.desktopLogoPosition === 'CENTER' ||
      raw.desktopLogoPosition === 'RIGHT'
        ? raw.desktopLogoPosition
        : base.desktopLogoPosition,
    mobileLogoPosition:
      raw.mobileLogoPosition === 'LEFT' || raw.mobileLogoPosition === 'CENTER'
        ? raw.mobileLogoPosition
        : base.mobileLogoPosition,
    showSearchBar:
      typeof raw.showSearchBar === 'boolean' ? raw.showSearchBar : base.showSearchBar,
    desktopSearchPosition:
      raw.desktopSearchPosition === 'BESIDE_LOGO' || raw.desktopSearchPosition === 'BELOW_LOGO'
        ? raw.desktopSearchPosition
        : base.desktopSearchPosition,
    mobileSearchPosition:
      raw.mobileSearchPosition === 'BESIDE_LOGO' || raw.mobileSearchPosition === 'BELOW_LOGO'
        ? raw.mobileSearchPosition
        : base.mobileSearchPosition,
    mobileSearchExpandable:
      typeof raw.mobileSearchExpandable === 'boolean'
        ? raw.mobileSearchExpandable
        : base.mobileSearchExpandable ?? false,
    desktopSearchExpandable:
      typeof raw.desktopSearchExpandable === 'boolean'
        ? raw.desktopSearchExpandable
        : base.desktopSearchExpandable ?? false,
    showSignIn: true, // Permanent: always true as mandated by system requirements
    signInPlacement: validPlacements.includes(raw.signInPlacement)
      ? raw.signInPlacement
      : base.signInPlacement || 'HEADER_RIGHT',
    showTrackOrder:
      typeof raw.showTrackOrder === 'boolean' ? raw.showTrackOrder : base.showTrackOrder,
    trackOrderPlacement: validPlacements.includes(raw.trackOrderPlacement)
      ? raw.trackOrderPlacement
      : base.trackOrderPlacement,
    showWishlistIcon:
      typeof raw.showWishlistIcon === 'boolean' ? raw.showWishlistIcon : base.showWishlistIcon,
    wishlistPlacement: validPlacements.includes(raw.wishlistPlacement)
      ? raw.wishlistPlacement
      : base.wishlistPlacement || 'HEADER_RIGHT',
    showCartIcon: typeof raw.showCartIcon === 'boolean' ? raw.showCartIcon : base.showCartIcon,
    cartPlacement: validPlacements.includes(raw.cartPlacement)
      ? raw.cartPlacement
      : base.cartPlacement || 'HEADER_RIGHT',
    showCallIcon: typeof raw.showCallIcon === 'boolean' ? raw.showCallIcon : base.showCallIcon,
    callPlacement: validPlacements.includes(raw.callPlacement)
      ? raw.callPlacement
      : base.callPlacement || 'TOP_BAR_RIGHT',
    showHelpIcon:
      typeof raw.showHelpIcon === 'boolean' ? raw.showHelpIcon : base.showHelpIcon ?? false,
    helpPlacement: validPlacements.includes(raw.helpPlacement)
      ? raw.helpPlacement
      : base.helpPlacement || 'HEADER_RIGHT',
    showLanguageToggle:
      typeof raw.showLanguageToggle === 'boolean'
        ? raw.showLanguageToggle
        : base.showLanguageToggle ?? false,
    languagePlacement: validPlacements.includes(raw.languagePlacement)
      ? raw.languagePlacement
      : base.languagePlacement || 'HEADER_RIGHT',
    headerThemeVariant:
      raw.headerThemeVariant === 'LIGHT' ||
      raw.headerThemeVariant === 'DARK' ||
      raw.headerThemeVariant === 'BRAND_TINT' ||
      raw.headerThemeVariant === 'SPLIT_ACCENT'
        ? raw.headerThemeVariant
        : base.headerThemeVariant,
  };
}

export const DEFAULT_NAV_STYLE_CONFIGS: Record<NavigationStyleId, NavigationStyleLayoutConfig> = {
  nav_daraz: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: true,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: true,
    showIcons: true,
    showBadges: true,
    itemsOrder: [
      'categories_dropdown',
      'home',
      'all_products',
      'flash_deals',
      'track_order',
      'customer_support',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'CENTER',
      all_products: 'CENTER',
      flash_deals: 'CENTER',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'LIGHT',
    activeItemStyle: 'PILL',
    mobileNavMode: 'BOTTOM_BAR',
  },
  nav_chaldal: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: false,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: false,
    showIcons: true,
    showBadges: false,
    itemsOrder: [
      'categories_dropdown',
      'home',
      'all_products',
      'track_order',
      'customer_support',
      'flash_deals',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'LEFT',
      all_products: 'LEFT',
      flash_deals: 'CENTER',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'CLEAN_BORDER',
    activeItemStyle: 'PILL',
    mobileNavMode: 'SCROLLABLE_PILLS',
  },
  nav_pickaboo_dark: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: true,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: true,
    showIcons: true,
    showBadges: true,
    itemsOrder: [
      'categories_dropdown',
      'home',
      'all_products',
      'flash_deals',
      'track_order',
      'customer_support',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'CENTER',
      all_products: 'CENTER',
      flash_deals: 'CENTER',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'DARK',
    activeItemStyle: 'BOLD_TAG',
    mobileNavMode: 'BOTTOM_BAR',
  },
  nav_rokomari: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: false,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: false,
    showIcons: false,
    showBadges: false,
    itemsOrder: [
      'categories_dropdown',
      'home',
      'all_products',
      'track_order',
      'customer_support',
      'flash_deals',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'CENTER',
      all_products: 'CENTER',
      flash_deals: 'RIGHT',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'CLEAN_BORDER',
    activeItemStyle: 'UNDERLINE',
    mobileNavMode: 'SCROLLABLE_PILLS',
  },
  nav_ajkerdeal: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: true,
    showTrackOrder: true,
    showCustomerSupport: false,
    showAppOffer: true,
    showIcons: true,
    showBadges: true,
    itemsOrder: [
      'flash_deals',
      'categories_dropdown',
      'home',
      'all_products',
      'track_order',
      'app_offer',
      'customer_support',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'CENTER',
      all_products: 'CENTER',
      flash_deals: 'LEFT',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'BRAND_PRIMARY',
    activeItemStyle: 'CONTAINER',
    mobileNavMode: 'BOTTOM_BAR',
  },
  nav_minimal: {
    stickyNav: false,
    showCategoriesDropdown: false,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: false,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: false,
    showIcons: false,
    showBadges: false,
    itemsOrder: [
      'home',
      'all_products',
      'track_order',
      'customer_support',
      'categories_dropdown',
      'flash_deals',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'LEFT',
      all_products: 'LEFT',
      flash_deals: 'RIGHT',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'LIGHT',
    activeItemStyle: 'UNDERLINE',
    mobileNavMode: 'HAMBURGER_DRAWER',
  },
  nav_floating_search: {
    stickyNav: true,
    showCategoriesDropdown: true,
    showHomeLink: true,
    showAllProducts: true,
    showFlashDeals: true,
    showTrackOrder: true,
    showCustomerSupport: true,
    showAppOffer: false,
    showIcons: true,
    showBadges: true,
    itemsOrder: [
      'categories_dropdown',
      'home',
      'all_products',
      'flash_deals',
      'track_order',
      'customer_support',
      'app_offer',
    ],
    itemPlacements: {
      categories_dropdown: 'LEFT',
      home: 'CENTER',
      all_products: 'CENTER',
      flash_deals: 'CENTER',
      track_order: 'RIGHT',
      customer_support: 'RIGHT',
      app_offer: 'RIGHT',
    },
    navThemeVariant: 'GLASS',
    activeItemStyle: 'PILL',
    mobileNavMode: 'BOTTOM_BAR',
  },
};

export function getDefaultNavigationStyleLayoutConfig(
  styleId?: NavigationStyleId
): NavigationStyleLayoutConfig {
  if (styleId && DEFAULT_NAV_STYLE_CONFIGS[styleId]) {
    return { ...DEFAULT_NAV_STYLE_CONFIGS[styleId] };
  }
  return { ...DEFAULT_NAV_STYLE_CONFIGS.nav_daraz };
}

export function sanitizeNavigationStyleLayoutConfig(
  raw: any,
  fallbackId: NavigationStyleId = 'nav_daraz'
): NavigationStyleLayoutConfig {
  const base = getDefaultNavigationStyleLayoutConfig(fallbackId);
  if (!raw || typeof raw !== 'object') {
    return { ...base };
  }

  const validVariants: NavThemeVariant[] = [
    'LIGHT',
    'DARK',
    'BRAND_PRIMARY',
    'GLASS',
    'CLEAN_BORDER',
  ];
  const validActiveStyles: NavActiveStyle[] = ['PILL', 'UNDERLINE', 'BOLD_TAG', 'CONTAINER'];
  const validMobileModes: MobileNavMode[] = ['BOTTOM_BAR', 'SCROLLABLE_PILLS', 'HAMBURGER_DRAWER'];
  const validPlacements: NavItemPlacement[] = ['LEFT', 'CENTER', 'RIGHT'];

  const allItems: NavItemKey[] = [
    'categories_dropdown',
    'home',
    'all_products',
    'flash_deals',
    'track_order',
    'customer_support',
    'app_offer',
  ];

  let rawOrder: NavItemKey[] = Array.isArray(raw.itemsOrder) ? raw.itemsOrder : base.itemsOrder;
  const filteredOrder = rawOrder.filter((k) => allItems.includes(k));
  allItems.forEach((k) => {
    if (!filteredOrder.includes(k)) filteredOrder.push(k);
  });

  const placements: Record<NavItemKey, NavItemPlacement> = { ...base.itemPlacements };
  if (raw.itemPlacements && typeof raw.itemPlacements === 'object') {
    allItems.forEach((k) => {
      if (validPlacements.includes(raw.itemPlacements[k])) {
        placements[k] = raw.itemPlacements[k];
      }
    });
  }

  const isSticky =
    typeof raw.stickyOnScroll === 'boolean'
      ? raw.stickyOnScroll
      : typeof raw.stickyNav === 'boolean'
        ? raw.stickyNav
        : base.stickyNav;

  const resolvedThemeVariant = validVariants.includes(raw.themeVariant)
    ? raw.themeVariant
    : validVariants.includes(raw.navThemeVariant)
      ? raw.navThemeVariant
      : base.navThemeVariant;

  const categoriesPlacement =
    raw.categoriesPlacement && validPlacements.includes(raw.categoriesPlacement)
      ? raw.categoriesPlacement
      : placements.categories_dropdown;
  const homePlacement =
    raw.homePlacement && validPlacements.includes(raw.homePlacement)
      ? raw.homePlacement
      : placements.home;
  const allProductsPlacement =
    raw.allProductsPlacement && validPlacements.includes(raw.allProductsPlacement)
      ? raw.allProductsPlacement
      : placements.all_products;
  const flashDealsPlacement =
    raw.flashDealsPlacement && validPlacements.includes(raw.flashDealsPlacement)
      ? raw.flashDealsPlacement
      : placements.flash_deals;
  const trackOrderPlacement =
    raw.trackOrderPlacement && validPlacements.includes(raw.trackOrderPlacement)
      ? raw.trackOrderPlacement
      : placements.track_order;
  const customerSupportPlacement =
    raw.customerSupportPlacement && validPlacements.includes(raw.customerSupportPlacement)
      ? raw.customerSupportPlacement
      : placements.customer_support;
  const appOfferPlacement =
    raw.appOfferPlacement && validPlacements.includes(raw.appOfferPlacement)
      ? raw.appOfferPlacement
      : placements.app_offer;

  // Sync individual placement properties back into itemPlacements dictionary
  placements.categories_dropdown = categoriesPlacement;
  placements.home = homePlacement;
  placements.all_products = allProductsPlacement;
  placements.flash_deals = flashDealsPlacement;
  placements.track_order = trackOrderPlacement;
  placements.customer_support = customerSupportPlacement;
  placements.app_offer = appOfferPlacement;

  return {
    stickyNav: isSticky,
    stickyOnScroll: isSticky,
    showCategoriesDropdown:
      typeof raw.showCategoriesDropdown === 'boolean'
        ? raw.showCategoriesDropdown
        : base.showCategoriesDropdown,
    showHomeLink:
      typeof raw.showHomeLink === 'boolean' ? raw.showHomeLink : base.showHomeLink,
    showAllProducts:
      typeof raw.showAllProducts === 'boolean' ? raw.showAllProducts : base.showAllProducts,
    showFlashDeals:
      typeof raw.showFlashDeals === 'boolean' ? raw.showFlashDeals : base.showFlashDeals,
    showTrackOrder:
      typeof raw.showTrackOrder === 'boolean' ? raw.showTrackOrder : base.showTrackOrder,
    showCustomerSupport:
      typeof raw.showCustomerSupport === 'boolean'
        ? raw.showCustomerSupport
        : base.showCustomerSupport,
    showAppOffer:
      typeof raw.showAppOffer === 'boolean' ? raw.showAppOffer : base.showAppOffer,
    showIcons: typeof raw.showIcons === 'boolean' ? raw.showIcons : base.showIcons,
    showBadges: typeof raw.showBadges === 'boolean' ? raw.showBadges : base.showBadges,
    itemsOrder: filteredOrder,
    itemPlacements: placements,
    categoriesPlacement,
    homePlacement,
    allProductsPlacement,
    flashDealsPlacement,
    trackOrderPlacement,
    customerSupportPlacement,
    appOfferPlacement,
    navThemeVariant: resolvedThemeVariant,
    themeVariant: resolvedThemeVariant,
    activeItemStyle: validActiveStyles.includes(raw.activeItemStyle)
      ? raw.activeItemStyle
      : base.activeItemStyle,
    mobileNavMode: validMobileModes.includes(raw.mobileNavMode)
      ? raw.mobileNavMode
      : base.mobileNavMode,
  };
}

export const DEFAULT_FOOTER_STYLE_CONFIG: FooterStyleLayoutConfig = {
  showNewsletter: true,
  newsletterTitle: 'সবশেষ অফার ও ডিসকাউন্ট পেতে সাবস্ক্রাইব করুন',
  showQuickLinks: true,
  showCategoriesLinks: true,
  showContactInfo: true,
  contactPhone: '',
  contactEmail: 'support@store.com',
  contactAddress: 'ঢাকা, বাংলাদেশ',
  showSocialLinks: true,
  showPaymentBadges: true,
  showCopyright: true,
  copyrightText: '© ২০২৬ জাবর এক্সপ্রেস। সর্বস্বত্ব সংরক্ষিত।',
  showTrustBadges: true,
  footerThemeVariant: 'DARK',
};

export function getDefaultFooterStyleLayoutConfig(styleId?: FooterStyleId): FooterStyleLayoutConfig {
  return { ...DEFAULT_FOOTER_STYLE_CONFIG };
}

export function sanitizeFooterStyleLayoutConfig(
  raw: any,
  fallbackId: FooterStyleId = 'footer_multi_column'
): FooterStyleLayoutConfig {
  const base = getDefaultFooterStyleLayoutConfig(fallbackId);
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    showNewsletter: typeof raw.showNewsletter === 'boolean' ? raw.showNewsletter : base.showNewsletter,
    newsletterTitle:
      typeof raw.newsletterTitle === 'string' && raw.newsletterTitle.trim()
        ? raw.newsletterTitle.trim().slice(0, 150)
        : base.newsletterTitle,
    showQuickLinks: typeof raw.showQuickLinks === 'boolean' ? raw.showQuickLinks : base.showQuickLinks,
    showCategoriesLinks:
      typeof raw.showCategoriesLinks === 'boolean' ? raw.showCategoriesLinks : base.showCategoriesLinks,
    showContactInfo: typeof raw.showContactInfo === 'boolean' ? raw.showContactInfo : base.showContactInfo,
    contactPhone:
      typeof raw.contactPhone === 'string' && raw.contactPhone.trim()
        ? raw.contactPhone.trim().slice(0, 40)
        : base.contactPhone,
    contactEmail:
      typeof raw.contactEmail === 'string' && raw.contactEmail.trim()
        ? raw.contactEmail.trim().slice(0, 100)
        : base.contactEmail,
    contactAddress:
      typeof raw.contactAddress === 'string' && raw.contactAddress.trim()
        ? raw.contactAddress.trim().slice(0, 200)
        : base.contactAddress,
    showSocialLinks: typeof raw.showSocialLinks === 'boolean' ? raw.showSocialLinks : base.showSocialLinks,
    showPaymentBadges:
      typeof raw.showPaymentBadges === 'boolean' ? raw.showPaymentBadges : base.showPaymentBadges,
    showCopyright: typeof raw.showCopyright === 'boolean' ? raw.showCopyright : base.showCopyright,
    copyrightText:
      typeof raw.copyrightText === 'string' && raw.copyrightText.trim()
        ? raw.copyrightText.trim().slice(0, 200)
        : base.copyrightText,
    showTrustBadges: typeof raw.showTrustBadges === 'boolean' ? raw.showTrustBadges : base.showTrustBadges,
    footerThemeVariant: ['LIGHT', 'DARK', 'BRAND_TINT', 'MINIMAL'].includes(raw.footerThemeVariant)
      ? raw.footerThemeVariant
      : base.footerThemeVariant,
  };
}

export const DEFAULT_CHECKOUT_PAGE_STYLE_CONFIG: CheckoutPageStyleLayoutConfig = {
  showExpressCodBanner: true,
  expressBannerText: '⚡ দ্রুত ১-ক্লিক ক্যাশ অন ডেলিভারি (অগ্রিম টাকা লাগবে না)',
  showOrderSummaryBox: true,
  showCustomerNotes: true,
  showPromoCoupon: true,
  showDistrictSelector: true,
  showPhoneValidation: true,
  showTrustBadges: true,
  showPaymentMethodSelector: true,
  checkoutButtonText: 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)',
  layoutVariant: 'ONE_PAGE',
};

export function getDefaultCheckoutPageStyleLayoutConfig(
  styleId?: CheckoutPageStyleId
): CheckoutPageStyleLayoutConfig {
  return { ...DEFAULT_CHECKOUT_PAGE_STYLE_CONFIG };
}

export function sanitizeCheckoutPageStyleLayoutConfig(
  raw: any,
  fallbackId: CheckoutPageStyleId = 'checkout_one_page_cod'
): CheckoutPageStyleLayoutConfig {
  const base = getDefaultCheckoutPageStyleLayoutConfig(fallbackId);
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    showExpressCodBanner:
      typeof raw.showExpressCodBanner === 'boolean' ? raw.showExpressCodBanner : base.showExpressCodBanner,
    expressBannerText:
      typeof raw.expressBannerText === 'string' && raw.expressBannerText.trim()
        ? raw.expressBannerText.trim().slice(0, 150)
        : base.expressBannerText,
    showOrderSummaryBox:
      typeof raw.showOrderSummaryBox === 'boolean' ? raw.showOrderSummaryBox : base.showOrderSummaryBox,
    showCustomerNotes:
      typeof raw.showCustomerNotes === 'boolean' ? raw.showCustomerNotes : base.showCustomerNotes,
    showPromoCoupon: typeof raw.showPromoCoupon === 'boolean' ? raw.showPromoCoupon : base.showPromoCoupon,
    showDistrictSelector:
      typeof raw.showDistrictSelector === 'boolean' ? raw.showDistrictSelector : base.showDistrictSelector,
    showPhoneValidation:
      typeof raw.showPhoneValidation === 'boolean' ? raw.showPhoneValidation : base.showPhoneValidation,
    showTrustBadges: typeof raw.showTrustBadges === 'boolean' ? raw.showTrustBadges : base.showTrustBadges,
    showPaymentMethodSelector:
      typeof raw.showPaymentMethodSelector === 'boolean'
        ? raw.showPaymentMethodSelector
        : base.showPaymentMethodSelector,
    checkoutButtonText:
      typeof raw.checkoutButtonText === 'string' && raw.checkoutButtonText.trim()
        ? raw.checkoutButtonText.trim().slice(0, 100)
        : base.checkoutButtonText,
    layoutVariant: ['ONE_PAGE', 'TWO_COLUMN', 'EXPRESS', 'STEPPED'].includes(raw.layoutVariant)
      ? raw.layoutVariant
      : base.layoutVariant,
  };
}

export const DEFAULT_THANK_YOU_PAGE_STYLE_CONFIG: ThankYouPageStyleLayoutConfig = {
  showOrderDetailsSummary: true,
  showDeliveryAddressDetails: true,
  showPdfInvoiceButton: true,
  showWhatsappConfirmationButton: true,
  showTrackOrderButton: true,
  showRecommendedProducts: true,
  thankYouHeadingText: 'আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে!',
  thankYouSubheadingText: 'ধন্যবাদ আমাদের সাথে শপিং করার জন্য। দ্রুততম সময়ে ডেলিভারি করা হবে।',
  customMessage: 'আপনার অর্ডার নম্বর #KX-9042 সংরক্ষণ করুন। যেকোনো প্রয়োজনে কল করুন।',
  whatsappNumber: '',
};

export function getDefaultThankYouPageStyleLayoutConfig(
  styleId?: ThankYouPageStyleId
): ThankYouPageStyleLayoutConfig {
  return { ...DEFAULT_THANK_YOU_PAGE_STYLE_CONFIG };
}

export function sanitizeThankYouPageStyleLayoutConfig(
  raw: any,
  fallbackId: ThankYouPageStyleId = 'thank_you_order_receipt_card'
): ThankYouPageStyleLayoutConfig {
  const base = getDefaultThankYouPageStyleLayoutConfig(fallbackId);
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    showOrderDetailsSummary:
      typeof raw.showOrderDetailsSummary === 'boolean'
        ? raw.showOrderDetailsSummary
        : base.showOrderDetailsSummary,
    showDeliveryAddressDetails:
      typeof raw.showDeliveryAddressDetails === 'boolean'
        ? raw.showDeliveryAddressDetails
        : base.showDeliveryAddressDetails,
    showPdfInvoiceButton:
      typeof raw.showPdfInvoiceButton === 'boolean' ? raw.showPdfInvoiceButton : base.showPdfInvoiceButton,
    showWhatsappConfirmationButton:
      typeof raw.showWhatsappConfirmationButton === 'boolean'
        ? raw.showWhatsappConfirmationButton
        : base.showWhatsappConfirmationButton,
    showTrackOrderButton:
      typeof raw.showTrackOrderButton === 'boolean' ? raw.showTrackOrderButton : base.showTrackOrderButton,
    showRecommendedProducts:
      typeof raw.showRecommendedProducts === 'boolean'
        ? raw.showRecommendedProducts
        : base.showRecommendedProducts,
    thankYouHeadingText:
      typeof raw.thankYouHeadingText === 'string' && raw.thankYouHeadingText.trim()
        ? raw.thankYouHeadingText.trim().slice(0, 150)
        : base.thankYouHeadingText,
    thankYouSubheadingText:
      typeof raw.thankYouSubheadingText === 'string' && raw.thankYouSubheadingText.trim()
        ? raw.thankYouSubheadingText.trim().slice(0, 200)
        : base.thankYouSubheadingText,
    customMessage:
      typeof raw.customMessage === 'string' && raw.customMessage.trim()
        ? raw.customMessage.trim().slice(0, 300)
        : base.customMessage,
    whatsappNumber:
      typeof raw.whatsappNumber === 'string' && raw.whatsappNumber.trim()
        ? raw.whatsappNumber.trim().slice(0, 40)
        : base.whatsappNumber,
  };
}

export const DEFAULT_TRACK_ORDER_PAGE_STYLE_CONFIG: TrackOrderPageStyleLayoutConfig = {
  showOrderDetailsSummary: true,
  showDeliveryAddressDetails: true,
  showCourierTimeline: true,
  showSupportHotline: true,
  showWhatsappHelp: true,
  showLookupForm: true,
  trackerHeading: 'আপনার অর্ডারের বর্তমান অবস্থা ট্র্যাক করুন',
  trackerSubheading: 'অর্ডার নম্বর (#KX-9042) অথবা মোবাইল নম্বর প্রবেশ করুন',
  hotlinePhone: '',
};

export function getDefaultTrackOrderPageStyleLayoutConfig(
  styleId?: TrackOrderPageStyleId
): TrackOrderPageStyleLayoutConfig {
  return { ...DEFAULT_TRACK_ORDER_PAGE_STYLE_CONFIG };
}

export function sanitizeTrackOrderPageStyleLayoutConfig(
  raw: any,
  fallbackId: TrackOrderPageStyleId = 'track_order_live_stepper'
): TrackOrderPageStyleLayoutConfig {
  const base = getDefaultTrackOrderPageStyleLayoutConfig(fallbackId);
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    showOrderDetailsSummary:
      typeof raw.showOrderDetailsSummary === 'boolean'
        ? raw.showOrderDetailsSummary
        : base.showOrderDetailsSummary,
    showDeliveryAddressDetails:
      typeof raw.showDeliveryAddressDetails === 'boolean'
        ? raw.showDeliveryAddressDetails
        : base.showDeliveryAddressDetails,
    showCourierTimeline:
      typeof raw.showCourierTimeline === 'boolean' ? raw.showCourierTimeline : base.showCourierTimeline,
    showSupportHotline:
      typeof raw.showSupportHotline === 'boolean' ? raw.showSupportHotline : base.showSupportHotline,
    showWhatsappHelp:
      typeof raw.showWhatsappHelp === 'boolean' ? raw.showWhatsappHelp : base.showWhatsappHelp,
    showLookupForm: typeof raw.showLookupForm === 'boolean' ? raw.showLookupForm : base.showLookupForm,
    trackerHeading:
      typeof raw.trackerHeading === 'string' && raw.trackerHeading.trim()
        ? raw.trackerHeading.trim().slice(0, 150)
        : base.trackerHeading,
    trackerSubheading:
      typeof raw.trackerSubheading === 'string' && raw.trackerSubheading.trim()
        ? raw.trackerSubheading.trim().slice(0, 200)
        : base.trackerSubheading,
    hotlinePhone:
      typeof raw.hotlinePhone === 'string' && raw.hotlinePhone.trim()
        ? raw.hotlinePhone.trim().slice(0, 40)
        : base.hotlinePhone,
  };
}

export const INITIAL_DESIGN_OPTIONS: DesignOptionItem[] = [
  // ==========================================================================
  // STEP 1: HEADER STYLE OPTIONS (4 OPTIONS)
  // ==========================================================================
  {
    id: 'header_announcement_classic',
    section: 'header',
    name: 'Classic Announcement & Hotline Header',
    nameBn: 'ক্লাসিক অ্যানাউন্সমেন্ট ও হটলাইন হেডার',
    description: 'Top announcement ribbon with support phone, WhatsApp quick link, and delivery promise.',
    descriptionBn: 'উপরে অফার অ্যানাউন্সমেন্ট বার, কাস্টমার সাপোর্ট নম্বর এবং হোয়াটসঅ্যাপ কুইক লিংকসহ হেডার।',
    previewRef: 'header_announcement_classic',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    headerConfig: { ...DEFAULT_HEADER_STYLE_CONFIGS.header_announcement_classic },
  },
  {
    id: 'header_split_promo',
    section: 'header',
    name: 'Split Promo & Order Track Header',
    nameBn: 'স্প্লিট প্রোমো ও ট্র্যাক অর্ডার হেডার',
    description: 'Left promotional badge with right-aligned Track Order and hotline links.',
    descriptionBn: 'বাম পাশে স্পেশাল প্রোমো ব্যাজ এবং ডান পাশে ট্র্যাক অর্ডার ও হেল্পলাইন শর্টকাট।',
    previewRef: 'header_split_promo',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    headerConfig: { ...DEFAULT_HEADER_STYLE_CONFIGS.header_split_promo },
  },
  {
    id: 'header_minimal_utility',
    section: 'header',
    name: 'Minimal Clean Utility Bar',
    nameBn: 'মিনিমাল ক্লিন ইউটিলিটি হেডার',
    description: 'Ultra-clean slim top bar highlighting verified store badge and fast nationwide COD.',
    descriptionBn: 'স্লিম ও ক্লিন টপ বার যা ভেরিফাইড স্টোর ব্যাজ ও ক্যাশ অন ডেলিভারি বার্তা প্রদর্শন করে।',
    previewRef: 'header_minimal_utility',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    headerConfig: { ...DEFAULT_HEADER_STYLE_CONFIGS.header_minimal_utility },
  },
  {
    id: 'header_dark_trust_ribbon',
    section: 'header',
    name: 'Dark Contrast Trust Ribbon',
    nameBn: 'ডার্ক কনট্রাস্ট ট্রাস্ট রিবন হেডার',
    description: 'High-contrast dark slate top header with 100% authentic product & return guarantee.',
    descriptionBn: 'হাই-কনট্রাস্ট ডার্ক হেডার যেখানে ১০০% অরিজিনাল পণ্য ও সহজ রিটার্ন গ্যারান্টি হাইলাইট থাকে।',
    previewRef: 'header_dark_trust_ribbon',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    headerConfig: { ...DEFAULT_HEADER_STYLE_CONFIGS.header_dark_trust_ribbon },
  },

  // ==========================================================================
  // STEP 2: NAVIGATION STYLE (7 OPTIONS)
  // ==========================================================================
  {
    id: 'nav_daraz',
    section: 'nav',
    name: 'Classic Marketplace',
    nameBn: 'ক্লাসিক মার্কেটপ্লেস নেভিগেশন',
    description: 'Utility bar, prominent search, and category navigation.',
    descriptionBn: 'উপরে ইউটিলিটি বার, বড় সার্চ বক্স এবং ক্যাটাগরি নেভিগেশন বার।',
    previewRef: 'nav_daraz',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.0',
    changelog: [{ version: '1.2.0', note: 'Utility bar + mega search navigation', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_daraz },
  },
  {
    id: 'nav_chaldal',
    section: 'nav',
    name: 'Clean Quick Search',
    nameBn: 'ক্লিন কুইক সার্চ হেডার',
    description: 'Clean minimal header with a rounded search field.',
    descriptionBn: 'রাউন্ডেড সার্চ ফিল্ড ও কুইক কার্টসহ পরিচ্ছন্ন মিনিমাল হেডার।',
    previewRef: 'nav_chaldal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Rounded quick-search daily commerce header', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_chaldal },
  },
  {
    id: 'nav_pickaboo_dark',
    section: 'nav',
    name: 'Dark Contrast Bar',
    nameBn: 'ডার্ক কনট্রাস্ট নেভিগেশন',
    description: 'Dark navigation bar with contrasting search and icons.',
    descriptionBn: 'গাঢ় রঙের প্রিমিয়াম নেভিগেশন বার ও হাই-কনট্রাস্ট সার্চ ও আইকন।',
    previewRef: 'nav_pickaboo_dark',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.2',
    changelog: [{ version: '1.1.2', note: 'High-contrast dark header with luminous search bar', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_pickaboo_dark },
  },
  {
    id: 'nav_rokomari',
    section: 'nav',
    name: 'Catalog Ribbon Header',
    nameBn: 'ক্যাটালগ রিবন হেডার',
    description: 'Editorial catalog header with prominent search and categories.',
    descriptionBn: 'মাঝখানে প্রশস্ত সার্চ বার এবং নিচে স্পষ্ট ক্যাটাগরি রিবন।',
    previewRef: 'nav_rokomari',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.5',
    changelog: [{ version: '1.0.5', note: 'Editorial catalog header with bottom category strip', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_rokomari },
  },
  {
    id: 'nav_ajkerdeal',
    section: 'nav',
    name: 'Compact Promo Bar',
    nameBn: 'কমপ্যাক্ট প্রোমো নেভিগেশন',
    description: 'Compact promotional navigation with category shortcuts.',
    descriptionBn: 'ক্যাটাগরি শর্টকাট ও অফার হাইলাইটসহ কমপ্যাক্ট নেভিগেশন।',
    previewRef: 'nav_ajkerdeal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.3',
    changelog: [{ version: '1.0.3', note: 'Compact deal-focused header with quick tags', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_ajkerdeal },
  },
  {
    id: 'nav_minimal',
    section: 'nav',
    name: 'Minimal Navigation',
    nameBn: 'মিনিমাল নেভিগেশন',
    description: 'Clean logo, essential links, and compact controls.',
    descriptionBn: 'পরিচ্ছন্ন লোগো, প্রয়োজনীয় লিংক এবং ছিমছাম কন্ট্রোল।',
    previewRef: 'nav_minimal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.3.0',
    changelog: [{ version: '1.3.0', note: 'Boutique minimal navigation bar', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_minimal },
  },
  {
    id: 'nav_floating_search',
    section: 'nav',
    name: 'Modern Floating Search',
    nameBn: 'মডার্ন ফ্লোটিং সার্চ হেডার',
    description: 'A contemporary header with a prominent search area.',
    descriptionBn: 'আধুনিক ফ্লোটিং সার্চ ডক এবং এলিভেটেড নেভিগেশন কন্টেইনার।',
    previewRef: 'nav_floating_search',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Floating pill header with integrated search bar', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    navConfig: { ...DEFAULT_NAV_STYLE_CONFIGS.nav_floating_search },
  },

  // ==========================================================================
  // STEP 2: HERO STYLE (7 OPTIONS)
  // ==========================================================================
  {
    id: 'hero_container_simple',
    section: 'hero',
    name: 'Container Simple',
    nameBn: 'কন্টেইনার সিম্পল ব্যানার',
    description: 'A contained banner with centered text.',
    descriptionBn: 'রাউন্ডেড কন্টেইনারের ভেতর মাঝখানে সাজানো টেক্সট ও বাটন।',
    previewRef: 'hero_container_simple',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Contained rounded banner with centered typography', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_classic_split',
    section: 'hero',
    name: 'Classic Split',
    nameBn: 'ক্লাসিক স্প্লিট ব্যানার',
    description: 'Text and call-to-action on one side, image on the other.',
    descriptionBn: 'একপাশে হেডিং ও অ্যাকশন বাটন এবং অন্যপাশে ফিচারড প্রোডাক্ট বা ব্যানার ছবি।',
    previewRef: 'hero_classic_split',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.1',
    changelog: [{ version: '1.2.1', note: 'Balanced 2-column split hero layout', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_full_overlay',
    section: 'hero',
    name: 'Full Width Overlay',
    nameBn: 'ফুল-উইডথ ওভারলে ব্যানার',
    description: 'Full-width image with readable overlay text.',
    descriptionBn: 'পুরো স্ক্রিনজুড়ে ব্যাকগ্রাউন্ড ইমেজ এবং তার ওপর স্পষ্ট ওভারলে টেক্সট।',
    previewRef: 'hero_full_overlay',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.8',
    changelog: [{ version: '1.0.8', note: 'Edge-to-edge backdrop with high-contrast scrim overlay', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_minimal_centered',
    section: 'hero',
    name: 'Minimal Centered',
    nameBn: 'মিনিমাল সেন্টারড হিরো',
    description: 'A centered heading and concise call-to-action.',
    descriptionBn: 'হালকা ব্যাকগ্রাউন্ডে মাঝখানে মার্জিত শিরোনাম ও সংক্ষিপ্ত বাটন।',
    previewRef: 'hero_minimal_centered',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.4',
    changelog: [{ version: '1.0.4', note: 'Clean editorial centered hero section', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_gradient_bold',
    section: 'hero',
    name: 'Gradient Bold',
    nameBn: 'গ্র্যাডিয়েন্ট বোল্ড হিরো',
    description: 'A bold gradient background with prominent typography.',
    descriptionBn: 'ভাইব্রেন্ট ব্র্যান্ড গ্র্যাডিয়েন্ট ব্যাকগ্রাউন্ড এবং বোল্ড টাইপোগ্রাফি।',
    previewRef: 'hero_gradient_bold',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.5',
    changelog: [{ version: '1.1.5', note: 'Dynamic brand gradient showcase banner', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_image_slider',
    section: 'hero',
    name: 'Image Slider',
    nameBn: 'ইমেজ স্লাইডার ক্যারোসেল',
    description: 'A carousel with configurable slides and accessible controls.',
    descriptionBn: 'একাধিক স্লাইড পরিবর্তনযোগ্য ইন্টারঅ্যাক্টিভ হিরো স্লাইডার।',
    previewRef: 'hero_image_slider',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.3.0',
    changelog: [{ version: '1.3.0', note: 'Multi-slide interactive carousel with prev/next & dots', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'hero_promo_split',
    section: 'hero',
    name: 'Promotional Split',
    nameBn: 'প্রোমোশনাল স্প্লিট ক্যাম্পেইন',
    description: 'Text, promotional content, and a visual product area.',
    descriptionBn: 'প্রধান ব্যানারের সাথে প্রোমোশনাল হাইলাইট কার্ড ও ফিচারড প্রোডাক্ট স্প্লিট।',
    previewRef: 'hero_promo_split',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Main campaign banner + side promotional product spotlight', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // STEP 3: CATEGORY DESIGN (7 OPTIONS)
  // ==========================================================================
  {
    id: 'cat_circle_grid',
    section: 'category',
    name: 'Circle Grid',
    nameBn: 'সার্কেল গ্রিড ক্যাটাগরি',
    description: 'Circular category images and labels.',
    descriptionBn: 'গোলাকার আইকন/ছবি ও নামের সুন্দর ক্যাটাগরি গ্রিড।',
    previewRef: 'cat_circle_grid',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Circular avatar-style category grid', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_card_grid',
    section: 'category',
    name: 'Card Grid',
    nameBn: 'কার্ড গ্রিড ক্যাটাগরি',
    description: 'Rectangular image cards with category names.',
    descriptionBn: 'আয়তাকার প্রিমিয়াম কার্ডে ছবি, ক্যাটাগরির নাম ও আইটেম সংখ্যা।',
    previewRef: 'cat_card_grid',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.9',
    changelog: [{ version: '1.0.9', note: 'Structured rectangular category cards', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_pill_chips',
    section: 'category',
    name: 'Pill Chips',
    nameBn: 'পিল চিপস ক্যাটাগরি',
    description: 'Compact horizontal category chips.',
    descriptionBn: 'কম জায়গায় দ্রুত ফিল্টার করার জন্য হরাইজন্টাল পিল চিপস।',
    previewRef: 'cat_pill_chips',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.6',
    changelog: [{ version: '1.0.6', note: 'Fast-switching horizontal pill selector', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_masonry',
    section: 'category',
    name: 'Masonry',
    nameBn: 'ম্যাসনরি ক্যাটাগরি টাইলস',
    description: 'Variable-size category tiles.',
    descriptionBn: 'ছোট-বড় অ্যাসিমেট্রিক গ্রিড টাইলসে আকর্ষণীয় ক্যাটাগরি প্রদর্শন।',
    previewRef: 'cat_masonry',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.2',
    changelog: [{ version: '1.1.2', note: 'Featured wide tile + compact masonry grid', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_banner_grid',
    section: 'category',
    name: 'Banner Grid',
    nameBn: 'ব্যানার গ্রিড ক্যাটাগরি',
    description: 'Larger category banners.',
    descriptionBn: 'বড় ওয়াইডস্ক্রিন ব্যানার কার্ডে ক্যাটাগরি ও শপ নাও বাটন।',
    previewRef: 'cat_banner_grid',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.5',
    changelog: [{ version: '1.0.5', note: 'Wide landscape category banners', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_minimal_list',
    section: 'category',
    name: 'Minimal List',
    nameBn: 'মিনিমাল লিস্ট ক্যাটাগরি',
    description: 'Simple category names with small icons or images.',
    descriptionBn: 'ছোট থাম্বনেইল ও নামের ছিমছাম মিনিমাল ক্যাটাগরি লিস্ট।',
    previewRef: 'cat_minimal_list',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.3',
    changelog: [{ version: '1.0.3', note: 'Clean minimal inline list with item counts', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'cat_featured_collection',
    section: 'category',
    name: 'Featured Collection',
    nameBn: 'ফিচারড কালেকশন ব্লক',
    description: 'Editorial-style collection blocks.',
    descriptionBn: 'এডিটোরিয়াল লুকবুক স্টাইলে সাজানো প্রিমিয়াম কালেকশন ব্লক।',
    previewRef: 'cat_featured_collection',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.0',
    changelog: [{ version: '1.2.0', note: 'Editorial collection showcase blocks', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // STEP 4: PRODUCT CARD STYLE (7 PRIMARY OPTIONS + LEGACY)
  // ==========================================================================
  {
    id: 'card_grid',
    section: 'card',
    name: 'Grid Card',
    nameBn: 'গ্রিড কার্ড',
    description: 'Product card',
    descriptionBn: 'স্ট্যান্ডার্ড গ্রিড কার্ড — ছবি, ডিসকাউন্ট ব্যাজ, দাম এবং অ্যাকশন বাটন।',
    previewRef: 'card_grid',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.0',
    changelog: [{ version: '1.2.0', note: 'Balanced retail product grid card', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_list',
    section: 'card',
    name: 'List Card',
    nameBn: 'লিস্ট কার্ড',
    description: 'Product card',
    descriptionBn: 'হরাইজন্টাল লেআউট — বাম পাশে ছবি এবং ডান পাশে বিস্তারিত বিবরণ ও বাটন।',
    previewRef: 'card_list',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Horizontal side-by-side product list layout', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_modern',
    section: 'card',
    name: 'Modern Card',
    nameBn: 'মডার্ন কার্ড',
    description: 'Clean, rounded, spacious. Big shadows and smooth zoom on hover',
    descriptionBn: 'পরিচ্ছন্ন, রাউন্ডেড এবং স্পেসিয়াস। সফট শ্যাডো ও স্মুথ জুম এফেক্ট।',
    previewRef: 'card_modern',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.3.1',
    changelog: [{ version: '1.3.1', note: 'Soft-shadow elevated modern card', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_overlay',
    section: 'card',
    name: 'Overlay Card',
    nameBn: 'ওভারলে কার্ড',
    description: 'Full-bleed image with elegant overlay. Info and buttons appear over image',
    descriptionBn: 'ফুল-ব্লিড ইমেজ এবং মার্জিত গ্র্যাডিয়েন্ট ওভারলে। ছবির ওপরেই সব তথ্য।',
    previewRef: 'card_overlay',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.8',
    changelog: [{ version: '1.0.8', note: 'Full-bleed visual card with bottom gradient overlay', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_minimal',
    section: 'card',
    name: 'Minimal Card',
    nameBn: 'মিনিমাল কার্ড',
    description: 'Clean white background, thin borders, subtle typography. Inspired by editorial style',
    descriptionBn: 'সাদা ব্যাকগ্রাউন্ড, সূক্ষ্ম বর্ডার ও মিনিমাল টাইপোগ্রাফি।',
    previewRef: 'card_minimal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.4',
    changelog: [{ version: '1.1.4', note: 'Editorial gallery style minimal card', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_bold',
    section: 'card',
    name: 'Bold Card',
    nameBn: 'বোল্ড কার্ড',
    description: 'Vibrant pricing, rating stars, deal badges. Inspired by Amazon. Best for sales',
    descriptionBn: 'হাই-ইম্প্যাক্ট প্রাইসিং, স্টার রেটিং ও হট ডিল ব্যাজ।',
    previewRef: 'card_bold',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Bold promotional card with deal badges', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_glass',
    section: 'card',
    name: 'Glass Card',
    nameBn: 'গ্লাস কার্ড',
    description: 'Modern glassmorphism with gradient accents. Inspired by SaaS themes',
    descriptionBn: 'আধুনিক গ্লাস মরফিজম সারফেস ও ভাইব্রেন্ট গ্র্যাডিয়েন্ট অ্যাকসেন্ট।',
    previewRef: 'card_glass',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Frosted glassmorphism card with gradient buttons', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_compact',
    section: 'card',
    name: 'Compact Card',
    nameBn: 'কমপ্যাক্ট হাই-ডেনসিটি কার্ড',
    description: 'Space-efficient product cards.',
    descriptionBn: 'এক সাথে অনেক প্রোডাক্ট দেখানোর জন্য কমপ্যাক্ট ও দ্রুত স্ক্যানযোগ্য কার্ড।',
    previewRef: 'card_compact',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.7',
    changelog: [{ version: '1.0.7', note: 'High-density 4-5 column space-efficient card', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'card_featured',
    section: 'card',
    name: 'Featured Product Card',
    nameBn: 'ফিচারড হাইলাইট প্রোডাক্ট কার্ড',
    description: 'A larger highlighted product layout.',
    descriptionBn: 'বড় ছবি, ক্যাটাগরি ট্যাগ, স্টক স্ট্যাটাস ও ডুয়াল বাটনসহ ফিচারড লেআউট।',
    previewRef: 'card_featured',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.0',
    changelog: [{ version: '1.2.0', note: 'Showcase-grade large product card', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // STEP 5: FOOTER STYLE (7 OPTIONS + 1 LEGACY)
  // ==========================================================================
  {
    id: 'footer_multi_column',
    section: 'footer',
    name: 'Standard 4-Column',
    nameBn: 'স্ট্যান্ডার্ড ৪-কলাম ফুটার',
    description: 'Brand description, quick links, customer service, and contact details.',
    descriptionBn: 'ব্র্যান্ড পরিচিতি, প্রয়োজনীয় লিংক, কাস্টমার সার্ভিস ও কন্টাক্ট ইনফো।',
    previewRef: 'footer_multi_column',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.2.0',
    changelog: [{ version: '1.2.0', note: 'Standard 4-column structured e-commerce footer', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_minimal',
    section: 'footer',
    name: 'Minimal Simple',
    nameBn: 'মিনিমাল সিম্পল ফুটার',
    description: 'Compact footer with essential links.',
    descriptionBn: 'কমপ্যাক্ট লেআউট এবং প্রয়োজনীয় শর্টকাট লিংক।',
    previewRef: 'footer_minimal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Clean minimal single-row compact footer', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_dark',
    section: 'footer',
    name: 'Modern Gradient',
    nameBn: 'মডার্ন গ্র্যাডিয়েন্ট / ডার্ক ফুটার',
    description: 'Modern dark footer, social icons, and organized columns.',
    descriptionBn: 'আধুনিক ডার্ক ও গ্র্যাডিয়েন্ট লুক, সোশ্যাল আইকন ও সুবিন্যস্ত কলাম।',
    previewRef: 'footer_dark',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.0',
    changelog: [{ version: '1.1.0', note: 'Modern dark gradient high-contrast footer', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_compact_centered',
    section: 'footer',
    name: 'Compact Centered',
    nameBn: 'কমপ্যাক্ট সেন্টার্ড ফুটার',
    description: 'Centered layout with contact and social links.',
    descriptionBn: 'মাঝখানে সাজানো লোগো, ট্যাগলাইন, হটলাইন ও সোশ্যাল লিংক।',
    previewRef: 'footer_compact_centered',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Centered compact brand footer layout', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_bold_corporate',
    section: 'footer',
    name: 'Bold Corporate',
    nameBn: 'বোল্ড কর্পোরেট ফুটার',
    description: 'Prominent brand area, organized link groups, and business information.',
    descriptionBn: 'বড় ব্র্যান্ড ইনফো প্যানেল, কর্পোরেট ব্যাজ ও সুশৃঙ্খল ক্যাটাগরি মেনু।',
    previewRef: 'footer_bold_corporate',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Bold corporate trust footer with multi-tier info', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_newsletter',
    section: 'footer',
    name: 'Newsletter Footer',
    nameBn: 'নিউজলেটার ফুটার',
    description: 'Newsletter signup section with real subscriber integration.',
    descriptionBn: 'নতুন অফার ও প্রমোশনের লাইভ সাবস্ক্রিপশন বক্সসহ ফুটার।',
    previewRef: 'footer_newsletter',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.1.1',
    changelog: [{ version: '1.1.1', note: 'Newsletter callout + structured links', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_social_links',
    section: 'footer',
    name: 'Social Footer',
    nameBn: 'সোশ্যাল ফুটার',
    description: 'Social links and store contact information.',
    descriptionBn: 'সরাসরি সোশ্যাল প্রোফাইল ব্যাজ এবং যোগাযোগের বিবরণ।',
    previewRef: 'footer_social_links',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.6',
    changelog: [{ version: '1.0.6', note: 'Social-first commerce footer', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'footer_contact_focused',
    section: 'footer',
    name: 'Contact-Focused Footer',
    nameBn: 'কন্টাক্ট-ফোকাসড ফুটার',
    description: 'Prominently highlights store phone, WhatsApp support, and location cards.',
    descriptionBn: 'হটলাইন নম্বর, হোয়াটসঅ্যাপ ও ঠিকানা কার্ড আকারে বড় করে দেখানো ফুটার।',
    previewRef: 'footer_contact_focused',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.9',
    changelog: [{ version: '1.0.9', note: 'Direct support & phone/WhatsApp action cards in footer', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // STEP 6: COLORS & TYPOGRAPHY PRESET PALETTES (8 OPTIONS)
  // ==========================================================================
  {
    id: 'palette_classic_indigo',
    section: 'colors',
    name: 'Classic Indigo',
    nameBn: 'ক্লাসিক ইন্ডিগো',
    description: 'Trustworthy royal indigo primary with crisp slate surfaces.',
    descriptionBn: 'বিশ্বস্ত রয়্যাল ইন্ডিগো প্রাইমারি এবং পরিচ্ছন্ন সাদা ও স্লেট সারফেস।',
    previewRef: 'palette_classic_indigo',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Default high-contrast Classic Indigo palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#4F46E5',
      secondaryColor: '#1E1B4B',
      accentColor: '#7C3AED',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#64748B',
      borderColor: '#E2E8F0',
    },
  },
  {
    id: 'palette_ocean_blue',
    section: 'colors',
    name: 'Ocean Blue',
    nameBn: 'ওশান ব্লু',
    description: 'Vibrant sky and deep ocean blue ideal for tech and general retail.',
    descriptionBn: 'ইলেকট্রনিক্স ও জেনারেল শপের জন্য আকর্ষণীয় ওশান ব্লু থিম।',
    previewRef: 'palette_ocean_blue',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Ocean Blue commerce palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#0284C7',
      secondaryColor: '#0C4A6E',
      accentColor: '#0EA5E9',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#475569',
      borderColor: '#E2E8F0',
    },
  },
  {
    id: 'palette_emerald_green',
    section: 'colors',
    name: 'Emerald Green',
    nameBn: 'এমেরাল্ড গ্রিন',
    description: 'Fresh organic emerald tones suited for grocery, health, and lifestyle.',
    descriptionBn: 'গ্রোসারি, অর্গানিক ফুড ও লাইফস্টাইল শপের জন্য সতেজ সবুজ প্যালেট।',
    previewRef: 'palette_emerald_green',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Emerald Green fresh palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#059669',
      secondaryColor: '#064E3B',
      accentColor: '#10B981',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#475569',
      borderColor: '#E2E8F0',
    },
  },
  {
    id: 'palette_sunset_orange',
    section: 'colors',
    name: 'Sunset Orange',
    nameBn: 'সানসেট অরেঞ্জ',
    description: 'Energetic warm orange and amber accents for high-conversion deals.',
    descriptionBn: 'দ্রুত সেলস ও ফ্ল্যাশ ডিল স্টোরের জন্য এনার্জেটিক অরেঞ্জ প্যালেট।',
    previewRef: 'palette_sunset_orange',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Sunset Orange high-energy palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#EA580C',
      secondaryColor: '#7C2D12',
      accentColor: '#F97316',
      pageBgColor: '#FFFBF7',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#1C1917',
      mutedTextColor: '#57534E',
      borderColor: '#E7E5E4',
    },
  },
  {
    id: 'palette_rose_pink',
    section: 'colors',
    name: 'Rose Pink',
    nameBn: 'রোজ পিঙ্ক',
    description: 'Contemporary rose and berry tones crafted for beauty, fashion, and gifts.',
    descriptionBn: 'ফ্যাশন, কসমেটিকস ও গিফট শপের জন্য আধুনিক রোজ পিঙ্ক কালার।',
    previewRef: 'palette_rose_pink',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Rose Pink fashion & beauty palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#E11D48',
      secondaryColor: '#881337',
      accentColor: '#F43F5E',
      pageBgColor: '#FFFBFD',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#64748B',
      borderColor: '#FCE7F3',
    },
  },
  {
    id: 'palette_premium_charcoal',
    section: 'colors',
    name: 'Premium Charcoal',
    nameBn: 'প্রিমিয়াম চারকোল ও গোল্ড',
    description: 'Refined dark charcoal primary paired with warm gold highlights.',
    descriptionBn: 'লাক্সারি ঘড়ি, পারফিউম ও প্রিমিয়াম ব্র্যান্ডের জন্য চারকোল ও গোল্ড প্যালেট।',
    previewRef: 'palette_premium_charcoal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Premium Charcoal luxury palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#18181B',
      secondaryColor: '#09090B',
      accentColor: '#D97706',
      pageBgColor: '#FAFAFA',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#09090B',
      mutedTextColor: '#52525B',
      borderColor: '#E4E4E7',
    },
  },
  {
    id: 'palette_neutral_minimal',
    section: 'colors',
    name: 'Neutral Minimal',
    nameBn: 'নিউট্রাল মিনিমাল',
    description: 'Calm monochrome slate and soft stone borders for distraction-free shopping.',
    descriptionBn: 'শান্ত ও মার্জিত মনোক্রোম লুকের জন্য নিউট্রাল মিনিমাল প্যালেট।',
    previewRef: 'palette_neutral_minimal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Neutral Minimal monochrome palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#334155',
      secondaryColor: '#0F172A',
      accentColor: '#475569',
      pageBgColor: '#FFFFFF',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#64748B',
      borderColor: '#E2E8F0',
    },
  },
  {
    id: 'palette_custom',
    section: 'colors',
    name: 'Custom Brand Colors',
    nameBn: 'কাস্টম ব্র্যান্ড কালার',
    description: 'Full manual control over primary, secondary, accent, background, and text colors.',
    descriptionBn: 'আপনার নিজস্ব ব্র্যান্ডের প্রাইমারি, সেকেন্ডারি, ব্যাকগ্রাউন্ড ও টেক্সট কালার সেট করুন।',
    previewRef: 'palette_custom',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Custom brand color picker palette', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
    paletteColors: {
      primaryColor: '#6D28D9',
      secondaryColor: '#1E1B4B',
      accentColor: '#9333EA',
      pageBgColor: '#F8FAFC',
      cardBgColor: '#FFFFFF',
      mainTextColor: '#0F172A',
      mutedTextColor: '#64748B',
      borderColor: '#E2E8F0',
    },
  },

  // ==========================================================================
  // CHECKOUT PAGE OPTIONS (4 OPTIONS)
  // ==========================================================================
  {
    id: 'checkout_one_page_cod',
    section: 'checkout_page',
    name: 'One-Page Fast COD Checkout',
    nameBn: 'ওয়ান-পেইজ ফাস্ট ক্যাশ অন ডেলিভারি চেকআউট',
    description: 'Streamlined single-page BD checkout with Inside/Outside Dhaka shipping & instant order confirmation.',
    descriptionBn: 'দ্রুত অর্ডার কনফার্ম করার জন্য এক পেইজে নাম, মোবাইল, ঠিকানা ও ডেলিভারি এরিয়া নির্বাচনসহ চেকআউট।',
    previewRef: 'checkout_one_page_cod',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'checkout_two_column_summary',
    section: 'checkout_page',
    name: 'Two-Column Split Summary Checkout',
    nameBn: 'টু-কলাম অর্ডার সামারি চেকআউট',
    description: 'Desktop split layout with customer shipping form on the left and sticky itemized summary on the right.',
    descriptionBn: 'বাম পাশে কাস্টমারের ডেলিভারি ফর্ম এবং ডান পাশে আইটেম ও বিলের বিস্তারিত স্টিকি সামারি কার্ড।',
    previewRef: 'checkout_two_column_summary',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'checkout_express_minimal',
    section: 'checkout_page',
    name: 'Express Mobile-First Checkout',
    nameBn: 'এক্সপ্রেস মোবাইল-ফার্স্ট চেকআউট',
    description: 'High-conversion compact checkout optimized for social commerce and mobile buyers.',
    descriptionBn: 'ফেসবুক ও মোবাইল ক্রেতাদের জন্য মাত্র ৩টি ইনপুট ফিল্ডে দ্রুত অর্ডার সম্পন্ন করার চেকআউট পেইজ।',
    previewRef: 'checkout_express_minimal',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'checkout_stepped_verified',
    section: 'checkout_page',
    name: 'Stepped Verified Payment Checkout',
    nameBn: 'স্টেপড ভেরিফাইড পেমেন্ট চেকআউট',
    description: 'Guided 3-step checkout with Delivery Address, Payment Method (COD / bKash / Nagad), and Review.',
    descriptionBn: 'ডেলিভারি ঠিকানা, পেমেন্ট মেথড (ক্যাশ অন ডেলিভারি / বিকাশ / নগদ) এবং অর্ডার রিভিউসহ ৩-ধাপের চেকআউট।',
    previewRef: 'checkout_stepped_verified',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // THANK YOU ORDER RECEIVED PAGE OPTIONS (4 OPTIONS)
  // ==========================================================================
  {
    id: 'thank_you_order_receipt_card',
    section: 'thank_you_page',
    name: 'Verified Order Receipt & Invoice Card',
    nameBn: 'ভেরিফাইড অর্ডার রিসিট ও ইনভয়েস কার্ড',
    description: 'Clean printable order confirmation receipt with one-click Order ID copy and itemized breakdown.',
    descriptionBn: 'অর্ডার আইডি কপি, প্রোডাক্ট লিস্ট, ডেলিভারি চার্জ ও প্রিন্টেবল রিসিটসহ থ্যাংক ইউ পেইজ।',
    previewRef: 'thank_you_order_receipt_card',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'thank_you_timeline_tracker',
    section: 'thank_you_page',
    name: 'Order Received + Next Steps Timeline',
    nameBn: 'অর্ডার রিসিভড ও ডেলিভারি টাইমলাইন পেইজ',
    description: 'Shows celebratory confirmation banner with visual 4-step fulfillment timeline and Track Order CTA.',
    descriptionBn: 'অর্ডার কনফার্মেশন মেসেজের সাথে ভিজ্যুয়াল ৪-ধাপের ডেলিভারি প্রগ্রেস ও ট্র্যাক অর্ডার বাটন।',
    previewRef: 'thank_you_timeline_tracker',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'thank_you_whatsapp_invoice',
    section: 'thank_you_page',
    name: 'WhatsApp Support & Instant Invoice Page',
    nameBn: 'হোয়াটসঅ্যাপ সাপোর্ট ও ইনস্ট্যান্ট ইনভয়েস পেইজ',
    description: 'Confirmation card featuring direct WhatsApp order verification button and PDF receipt summary.',
    descriptionBn: 'সরাসরি হোয়াটসঅ্যাপে অর্ডার কনফার্ম করার বাটন এবং ডাউনলোডেবল ইনভয়েস সামারি কার্ড।',
    previewRef: 'thank_you_whatsapp_invoice',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'thank_you_minimal_confirmation',
    section: 'thank_you_page',
    name: 'Minimalist Centered Order Confirmation',
    nameBn: 'মিনিমালিস্ট সেন্টার্ড অর্ডার কনফার্মেশন',
    description: 'Focused distraction-free confirmation card with estimated delivery window and Continue Shopping link.',
    descriptionBn: 'সংক্ষিপ্ত ও পরিচ্ছন্ন অর্ডার রিসিভড কার্ড যেখানে সম্ভাব্য ডেলিভারি সময় ও শপিংয়ে ফেরার বাটন থাকে।',
    previewRef: 'thank_you_minimal_confirmation',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },

  // ==========================================================================
  // TRACK ORDER PAGE OPTIONS (4 OPTIONS)
  // ==========================================================================
  {
    id: 'track_order_live_stepper',
    section: 'track_order_page',
    name: 'Live Stepper Order Tracker',
    nameBn: 'লাইভ স্টেপার ট্র্যাক অর্ডার পেইজ',
    description: 'Search by Order ID or phone number to view real-time horizontal fulfillment progress bar.',
    descriptionBn: 'অর্ডার আইডি বা ফোন নম্বর দিয়ে সার্চ করে লাইভ ডেলিভারি স্টেটাস দেখার আধুনিক পেইজ।',
    previewRef: 'track_order_live_stepper',
    enabled: true,
    published: true,
    isDefault: true,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'track_order_courier_timeline',
    section: 'track_order_page',
    name: 'Courier Milestone Vertical Timeline',
    nameBn: 'কুরিয়ার মাইলস্টোন টাইমলাইন ট্র্যাকার',
    description: 'Detailed vertical courier log showing packaging, Steadfast/Pathao dispatch, and hub updates.',
    descriptionBn: 'প্যাকেজিং, কুরিয়ার হ্যান্ডওভার এবং ডেলিভারি হাব আপডেটের বিস্তারিত ভার্টিক্যাল টাইমলাইন।',
    previewRef: 'track_order_courier_timeline',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'track_order_compact_lookup',
    section: 'track_order_page',
    name: 'Compact Dual-Input Quick Lookup',
    nameBn: 'কম্প্যাক্ট কুইক অর্ডার লুকআপ পেইজ',
    description: 'Fast single-card lookup with instant status badge, rider contact info, and COD payable amount.',
    descriptionBn: 'এক ক্লিকে অর্ডারের বর্তমান অবস্থা, ডেলিভারি চার্জ ও প্রদেয় টাকার পরিমাণ দেখার কম্প্যাক্ট পেইজ।',
    previewRef: 'track_order_compact_lookup',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'track_order_detailed_manifest',
    section: 'track_order_page',
    name: 'Detailed Order Manifest & Support Tracker',
    nameBn: 'ডিটেইলড অর্ডার ম্যানিফেস্ট ও সাপোর্ট ট্র্যাকার',
    description: 'Full order manifest view with item thumbnails, shipping address verification, and support helpline.',
    descriptionBn: 'অর্ডারকৃত পণ্যের ছবি, ডেলিভারি ঠিকানা এবং সরাসরি কাস্টমার কেয়ার হেল্পলাইনসহ ট্র্যাকিং পেইজ।',
    previewRef: 'track_order_detailed_manifest',
    enabled: true,
    published: true,
    isDefault: false,
    allowedPlans: ALL_PLANS_LIST,
    version: '1.0.0',
    changelog: [{ version: '1.0.0', note: 'Initial release', updatedAt: INITIAL_TIMESTAMP }],
    updatedAt: INITIAL_TIMESTAMP,
  },
];

export const SEEDED_DESIGN_OPTIONS: DesignOptionItem[] = INITIAL_DESIGN_OPTIONS;

// ============================================================================
// QUICK BRAND COLOR PRESETS (8 COORDINATED PALETTES)
// ============================================================================

export interface QuickBrandColorPreset {
  id: string;
  name: string;
  nameBn: string;
  primary: string;
  secondary: string;
  accent: string;
  pageBg?: string;
  cardBg?: string;
}

export const QUICK_BRAND_COLOR_PRESETS: QuickBrandColorPreset[] = [
  { id: 'indigo', name: 'Indigo', nameBn: 'ইন্ডিগো', primary: '#4F46E5', secondary: '#1E1B4B', accent: '#7C3AED' },
  { id: 'rose', name: 'Rose', nameBn: 'রোজ', primary: '#E11D48', secondary: '#881337', accent: '#FB7185' },
  { id: 'emerald', name: 'Emerald', nameBn: 'এমেরাল্ড', primary: '#059669', secondary: '#064E3B', accent: '#10B981' },
  { id: 'dark', name: 'Dark', nameBn: 'ডার্ক', primary: '#0F172A', secondary: '#334155', accent: '#6366F1' },
  { id: 'sunset', name: 'Sunset', nameBn: 'সানসেট', primary: '#EA580C', secondary: '#7C2D12', accent: '#F59E0B' },
  { id: 'ocean', name: 'Ocean', nameBn: 'ওশান', primary: '#0284C7', secondary: '#0C4A6E', accent: '#38BDF8' },
  { id: 'purple', name: 'Purple', nameBn: 'পার্পল', primary: '#7C3AED', secondary: '#3B0764', accent: '#A855F7' },
  { id: 'forest', name: 'Forest', nameBn: 'ফরেস্ট', primary: '#15803D', secondary: '#14532D', accent: '#84CC16' },
];

// ============================================================================
// SAFE SANITIZERS & VALIDATORS
// ============================================================================

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function isValidHexColor(input: unknown): boolean {
  if (typeof input !== 'string') return false;
  return HEX_COLOR_REGEX.test(input.trim());
}

export function calculateColorLuminance(hex: string): number {
  if (!isValidHexColor(hex)) return 0.5;
  let c = hex.trim().replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((ch) => ch + ch).join('');
  }
  const num = parseInt(c, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const a = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function getContrastRating(hex: string): {
  ratio: number;
  level: 'AAA' | 'AA' | 'Low';
  textChoice: '#FFFFFF' | '#0F172A';
  isAccessible: boolean;
} {
  const lum = calculateColorLuminance(hex);
  const contrastWhite = (1.0 + 0.05) / (lum + 0.05);
  const contrastBlack = (lum + 0.05) / (0.0 + 0.05);
  const bestChoice = contrastWhite >= contrastBlack ? '#FFFFFF' : '#0F172A';
  const ratio = Math.max(contrastWhite, contrastBlack);
  const level: 'AAA' | 'AA' | 'Low' = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Low';
  return {
    ratio: parseFloat(ratio.toFixed(1)),
    level,
    textChoice: bestChoice,
    isAccessible: ratio >= 4.5,
  };
}

export function sanitizeSubdomainSlug(input: string): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'my-store';
}

export function sanitizeHexColor(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  return HEX_COLOR_REGEX.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function sanitizeSafeText(input: unknown, fallback = '', maxLength = 300): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeSafeUrl(input: unknown, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:text/html') ||
    trimmed.startsWith('vbscript:')
  ) {
    return fallback;
  }
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed.slice(0, 500);
  }
  return fallback;
}

// ============================================================================
// PRODUCT CARD STYLE CONFIGURATION HELPERS
// ============================================================================

export function getDefaultProductCardStyleConfig(
  styleId?: ProductCardStyleId
): ProductCardStyleConfig {
  switch (styleId) {
    case 'card_list':
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: true,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: false,
        showStockStatus: true,
        showCategory: true,
        showSku: false,
        borderRadius: 'lg',
        shadowIntensity: 'sm',
        borderVisibility: true,
        imageAspectRatio: '1:1',
        imageFit: 'cover',
        buttonStyle: 'rounded',
        cardSpacing: 'normal',
        titleLineLimit: 1,
        overlayGradient: 'subtle',
      };
    case 'card_modern':
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: false,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: false,
        showStockStatus: true,
        showCategory: true,
        showSku: false,
        borderRadius: '2xl',
        shadowIntensity: 'md',
        borderVisibility: true,
        imageAspectRatio: '4:5',
        imageFit: 'cover',
        buttonStyle: 'rounded',
        cardSpacing: 'spacious',
        titleLineLimit: 2,
        overlayGradient: 'subtle',
      };
    case 'card_overlay':
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: false,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: false,
        showStockStatus: false,
        showCategory: false,
        showSku: false,
        borderRadius: 'xl',
        shadowIntensity: 'md',
        borderVisibility: false,
        imageAspectRatio: '3:4',
        imageFit: 'cover',
        buttonStyle: 'rounded',
        cardSpacing: 'compact',
        titleLineLimit: 2,
        overlayGradient: 'dark',
      };
    case 'card_minimal':
      return {
        showDiscountBadge: false,
        showWishlistIcon: true,
        showRating: false,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: false,
        showStockStatus: false,
        showCategory: true,
        showSku: false,
        borderRadius: 'sm',
        shadowIntensity: 'none',
        borderVisibility: true,
        imageAspectRatio: '1:1',
        imageFit: 'contain',
        buttonStyle: 'square',
        cardSpacing: 'compact',
        titleLineLimit: 1,
        overlayGradient: 'subtle',
      };
    case 'card_bold':
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: true,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: true,
        showStockStatus: true,
        showCategory: true,
        showSku: true,
        borderRadius: 'md',
        shadowIntensity: 'sm',
        borderVisibility: true,
        imageAspectRatio: '1:1',
        imageFit: 'cover',
        buttonStyle: 'rounded',
        cardSpacing: 'compact',
        titleLineLimit: 2,
        overlayGradient: 'vibrant',
      };
    case 'card_glass':
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: false,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: false,
        showStockStatus: true,
        showCategory: true,
        showSku: false,
        borderRadius: 'xl',
        shadowIntensity: 'md',
        borderVisibility: true,
        imageAspectRatio: '4:5',
        imageFit: 'cover',
        buttonStyle: 'pill',
        cardSpacing: 'normal',
        titleLineLimit: 2,
        overlayGradient: 'vibrant',
      };
    case 'card_grid':
    default:
      return {
        showDiscountBadge: true,
        showWishlistIcon: true,
        showRating: true,
        showOldPrice: true,
        showAddToCart: true,
        showBuyNow: true,
        showStockStatus: true,
        showCategory: true,
        showSku: false,
        borderRadius: 'xl',
        shadowIntensity: 'sm',
        borderVisibility: true,
        imageAspectRatio: '1:1',
        imageFit: 'cover',
        buttonStyle: 'rounded',
        cardSpacing: 'normal',
        titleLineLimit: 2,
        overlayGradient: 'subtle',
      };
  }
}

export function sanitizeProductCardStyleConfig(
  raw: any,
  styleId?: ProductCardStyleId
): ProductCardStyleConfig {
  const fallback = getDefaultProductCardStyleConfig(styleId);
  if (!raw || typeof raw !== 'object') return fallback;

  const validRadii: CardBorderRadius[] = ['sm', 'md', 'lg', 'xl', '2xl'];
  const validShadows: CardShadowIntensity[] = ['none', 'sm', 'md', 'lg'];
  const validAspects: CardImageAspectRatio[] = ['1:1', '4:5', '3:4', '16:9'];
  const validFits: CardImageFit[] = ['cover', 'contain'];
  const validButtons: CardButtonStyle[] = ['rounded', 'square', 'pill'];
  const validSpacings: CardSpacingMode[] = ['compact', 'normal', 'spacious'];
  const validLineLimits: CardTitleLineLimit[] = [1, 2, 3];
  const validGradients: CardOverlayGradient[] = ['subtle', 'dark', 'vibrant'];

  return {
    showDiscountBadge:
      typeof raw.showDiscountBadge === 'boolean'
        ? raw.showDiscountBadge
        : fallback.showDiscountBadge,
    showWishlistIcon:
      typeof raw.showWishlistIcon === 'boolean'
        ? raw.showWishlistIcon
        : fallback.showWishlistIcon,
    showRating:
      typeof raw.showRating === 'boolean' ? raw.showRating : fallback.showRating,
    showOldPrice:
      typeof raw.showOldPrice === 'boolean' ? raw.showOldPrice : fallback.showOldPrice,
    showAddToCart:
      typeof raw.showAddToCart === 'boolean' ? raw.showAddToCart : fallback.showAddToCart,
    showBuyNow:
      typeof raw.showBuyNow === 'boolean' ? raw.showBuyNow : fallback.showBuyNow,
    showStockStatus:
      typeof raw.showStockStatus === 'boolean'
        ? raw.showStockStatus
        : fallback.showStockStatus,
    showCategory:
      typeof raw.showCategory === 'boolean' ? raw.showCategory : fallback.showCategory,
    showSku: typeof raw.showSku === 'boolean' ? raw.showSku : fallback.showSku,
    borderRadius: validRadii.includes(raw.borderRadius)
      ? raw.borderRadius
      : fallback.borderRadius,
    shadowIntensity: validShadows.includes(raw.shadowIntensity)
      ? raw.shadowIntensity
      : fallback.shadowIntensity,
    borderVisibility:
      typeof raw.borderVisibility === 'boolean'
        ? raw.borderVisibility
        : fallback.borderVisibility,
    imageAspectRatio: validAspects.includes(raw.imageAspectRatio)
      ? raw.imageAspectRatio
      : fallback.imageAspectRatio,
    imageFit: validFits.includes(raw.imageFit) ? raw.imageFit : fallback.imageFit,
    buttonStyle: validButtons.includes(raw.buttonStyle)
      ? raw.buttonStyle
      : fallback.buttonStyle,
    cardSpacing: validSpacings.includes(raw.cardSpacing)
      ? raw.cardSpacing
      : fallback.cardSpacing,
    titleLineLimit: validLineLimits.includes(raw.titleLineLimit)
      ? raw.titleLineLimit
      : fallback.titleLineLimit,
    overlayGradient: validGradients.includes(raw.overlayGradient)
      ? raw.overlayGradient
      : fallback.overlayGradient,
  };
}

// ============================================================================
// DEFAULT STORE DESIGN CONFIGURATION BUILDER
// ============================================================================

export function getDefaultOptionForSection<T extends string>(
  library: GlobalDesignOptionLibrary,
  section: Exclude<StudioSectionKey, 'info'>,
  hardFallback: T
): T {
  const sectionOpts = library.options.filter(
    (o) => o.section === section && o.enabled && o.published
  );
  const explicitDefault = sectionOpts.find((o) => o.isDefault);
  if (explicitDefault) return explicitDefault.id as T;
  if (sectionOpts.length > 0) return sectionOpts[0].id as T;
  return hardFallback;
}

export function createDefaultStoreDesignConfig(
  storeMeta?: {
    name?: string;
    tagline?: string;
    logoUrl?: string;
    coverUrl?: string;
    storeDescription?: string;
    contactPhone?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    address?: string;
    primaryColor?: string;
    accentColor?: string;
  },
  library: GlobalDesignOptionLibrary = {
    options: INITIAL_DESIGN_OPTIONS,
    updatedAt: INITIAL_TIMESTAMP,
    updatedBy: 'SYSTEM',
  }
): StoreDesignConfig {
  const defaultHeader = getDefaultOptionForSection<HeaderStyleId>(
    library,
    'header',
    'header_announcement_classic'
  );
  const defaultNav = getDefaultOptionForSection<NavigationStyleId>(library, 'nav', 'nav_daraz');
  const defaultHero = getDefaultOptionForSection<HeroStyleId>(library, 'hero', 'hero_classic_split');
  const defaultCategory = getDefaultOptionForSection<CategoryStyleId>(
    library,
    'category',
    'cat_circle_grid'
  );
  const defaultCard = getDefaultOptionForSection<ProductCardStyleId>(library, 'card', 'card_grid');
  const defaultFooter = getDefaultOptionForSection<FooterStyleId>(
    library,
    'footer',
    'footer_multi_column'
  );
  const defaultCheckoutPage = getDefaultOptionForSection<CheckoutPageStyleId>(
    library,
    'checkout_page',
    'checkout_one_page_cod'
  );
  const defaultThankYouPage = getDefaultOptionForSection<ThankYouPageStyleId>(
    library,
    'thank_you_page',
    'thank_you_order_receipt_card'
  );
  const defaultTrackOrderPage = getDefaultOptionForSection<TrackOrderPageStyleId>(
    library,
    'track_order_page',
    'track_order_live_stepper'
  );
  const defaultPalette = getDefaultOptionForSection<ColorPaletteId>(
    library,
    'colors',
    'palette_classic_indigo'
  );

  const paletteItem =
    library.options.find((o) => o.id === defaultPalette)?.paletteColors ||
    INITIAL_DESIGN_OPTIONS.find((o) => o.id === 'palette_classic_indigo')!.paletteColors!;

  const storeName = sanitizeSafeText(storeMeta?.name, 'Zavora Store', 100);

  const headerOptionItem = library.options.find(
    (o) => o.section === 'header' && o.id === defaultHeader
  );

  return {
    headerStyleId: defaultHeader,
    headerConfig: sanitizeHeaderStyleLayoutConfig(headerOptionItem?.headerConfig, defaultHeader),
    navStyleId: defaultNav,
    navConfig: getDefaultNavigationStyleLayoutConfig(defaultNav),
    heroStyleId: defaultHero,
    categoryStyleId: defaultCategory,
    cardStyleId: defaultCard,
    cardConfig: getDefaultProductCardStyleConfig(defaultCard),
    footerStyleId: defaultFooter,
    checkoutPageStyleId: defaultCheckoutPage,
    thankYouPageStyleId: defaultThankYouPage,
    trackOrderPageStyleId: defaultTrackOrderPage,
    colors: {
      paletteId: defaultPalette,
      primaryColor: sanitizeHexColor(storeMeta?.primaryColor, paletteItem.primaryColor),
      secondaryColor: paletteItem.secondaryColor,
      accentColor: sanitizeHexColor(storeMeta?.accentColor, paletteItem.accentColor),
      pageBgColor: paletteItem.pageBgColor,
      cardBgColor: paletteItem.cardBgColor,
      mainTextColor: paletteItem.mainTextColor,
      mutedTextColor: paletteItem.mutedTextColor,
      borderColor: paletteItem.borderColor,
      fontPreset: 'inter',
      headingWeight: 'bold',
      buttonShape: 'rounded',
      borderRadiusPx: 12,
      buttonStyle: 'solid',
    },
    heroConfig: {
      heading: `${storeName} — প্রিমিয়াম কালেকশন`,
      subtitle:
        sanitizeSafeText(storeMeta?.storeDescription || storeMeta?.tagline, '') ||
        'ক্যাশ অন ডেলিভারি এবং সারা বাংলাদেশে দ্রুত হোম ডেলিভারি।',
      ctaLabel: 'কালেকশন দেখুন',
      ctaDestination: '#catalog-grid',
      imageUrl: sanitizeSafeUrl(
        storeMeta?.coverUrl,
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80'
      ),
      backgroundStyle: 'brand_gradient',
      textAlignment: 'left',
      slides: [
        {
          id: 'slide_1',
          heading: `${storeName} — এক্সক্লুসিভ কালেকশন`,
          subtitle:
            sanitizeSafeText(storeMeta?.storeDescription, '') ||
            'ক্যাশ অন ডেলিভারি সুবিধা সহ দ্রুত হোম ডেলিভারি।',
          ctaLabel: 'এখনই কিনুন',
          ctaDestination: '#catalog-grid',
          imageUrl: sanitizeSafeUrl(
            storeMeta?.coverUrl,
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80'
          ),
        },
        {
          id: 'slide_2',
          heading: 'নতুন অ্যারাইভাল ও স্পেশাল অফার',
          subtitle: 'পছন্দের প্রোডাক্ট অর্ডার করুন ঘরে বসেই।',
          ctaLabel: 'অফার দেখুন',
          ctaDestination: '#catalog-grid',
          imageUrl: sanitizeSafeUrl(
            storeMeta?.coverUrl,
            'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=80'
          ),
        },
      ],
    },
    storeInfo: {
      storeLogoUrl: sanitizeSafeUrl(storeMeta?.logoUrl, ''),
      storeFaviconUrl: '',
      storeName,
      storeTagline: sanitizeSafeText(storeMeta?.tagline, '', 160),
      storeDescription: sanitizeSafeText(storeMeta?.storeDescription, '', 600),
      subdomain: sanitizeSubdomainSlug(storeName),
      announcementEnabled: false,
      announcementText: '',
      contactPhone: sanitizeSafeText(storeMeta?.contactPhone, '', 40),
      whatsappNumber: sanitizeSafeText(
        storeMeta?.whatsappNumber || storeMeta?.contactPhone,
        '',
        40
      ),
      contactEmail: sanitizeSafeText(storeMeta?.contactEmail, '', 100),
      contactAddress: sanitizeSafeText(storeMeta?.address, '', 200),
      headerBrandingText: storeName,
      footerBrandingText: `© ${new Date().getFullYear()} ${storeName}. Powered by ZAVORA Express`,
      showTrustBadges: true,
      trustDeliveryText: 'দ্রুত সারা দেশে ডেলিভারি (২৪-৭২ ঘণ্টা)',
      trustAuthenticText: '',
      trustSupportText: 'ক্যাশ অন ডেলিভারি ও সহজ রিটার্ন সুবিধা',
      socialLinks: {
        facebook: '',
        instagram: '',
        youtube: '',
        tiktok: '',
      },
    },
  };
}

// ============================================================================
// SANITIZE & RESOLVE STORE DESIGN CONFIG WITH FALLBACKS
// ============================================================================

export function isPlanAllowedForOption(option: DesignOptionItem, planIdOrTier?: string): boolean {
  if (!planIdOrTier) return true;
  if (!Array.isArray(option.allowedPlans) || option.allowedPlans.length === 0) return true;
  const normalized = planIdOrTier.trim().toLowerCase();
  return option.allowedPlans.some((p) => {
    const candidate = p.toLowerCase();
    if (candidate === normalized) return true;
    if (normalized === 'plan_free' && candidate === 'free') return true;
    if (normalized === 'free' && candidate === 'plan_free') return true;
    if (normalized === 'plan_starter' && candidate === 'starter') return true;
    if (normalized === 'starter' && candidate === 'plan_starter') return true;
    if (normalized === 'plan_pro' && candidate === 'pro') return true;
    if (normalized === 'pro' && candidate === 'plan_pro') return true;
    if ((normalized === 'plan_vip' || normalized === 'vip') && candidate === 'enterprise')
      return true;
    if (normalized === 'enterprise' && (candidate === 'plan_vip' || candidate === 'vip'))
      return true;
    return false;
  });
}

export function sanitizeStoreDesignConfig(
  raw: any,
  storeMeta?: {
    name?: string;
    tagline?: string;
    logoUrl?: string;
    coverUrl?: string;
    storeDescription?: string;
    contactPhone?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    address?: string;
    primaryColor?: string;
    accentColor?: string;
  },
  library: GlobalDesignOptionLibrary = {
    options: INITIAL_DESIGN_OPTIONS,
    updatedAt: INITIAL_TIMESTAMP,
    updatedBy: 'SYSTEM',
  }
): StoreDesignConfig {
  const defaults = createDefaultStoreDesignConfig(storeMeta, library);
  if (!raw || typeof raw !== 'object') return defaults;

  const isValidOptionId = (section: Exclude<StudioSectionKey, 'info'>, id: unknown): boolean => {
    if (typeof id !== 'string') return false;
    return library.options.some((o) => o.section === section && o.id === id);
  };

  const headerStyleId: HeaderStyleId = isValidOptionId('header', raw.headerStyleId)
    ? raw.headerStyleId
    : defaults.headerStyleId || 'header_announcement_classic';
  const navStyleId: NavigationStyleId = isValidOptionId('nav', raw.navStyleId)
    ? raw.navStyleId
    : defaults.navStyleId;
  const heroStyleId: HeroStyleId = isValidOptionId('hero', raw.heroStyleId)
    ? raw.heroStyleId
    : defaults.heroStyleId;
  const categoryStyleId: CategoryStyleId = isValidOptionId('category', raw.categoryStyleId)
    ? raw.categoryStyleId
    : defaults.categoryStyleId;
  const cardStyleId: ProductCardStyleId = isValidOptionId('card', raw.cardStyleId)
    ? raw.cardStyleId
    : defaults.cardStyleId;
  const footerStyleId: FooterStyleId = isValidOptionId('footer', raw.footerStyleId)
    ? raw.footerStyleId
    : defaults.footerStyleId;
  const checkoutPageStyleId: CheckoutPageStyleId = isValidOptionId('checkout_page', raw.checkoutPageStyleId)
    ? raw.checkoutPageStyleId
    : defaults.checkoutPageStyleId || 'checkout_one_page_cod';
  const thankYouPageStyleId: ThankYouPageStyleId = isValidOptionId('thank_you_page', raw.thankYouPageStyleId)
    ? raw.thankYouPageStyleId
    : defaults.thankYouPageStyleId || 'thank_you_order_receipt_card';
  const trackOrderPageStyleId: TrackOrderPageStyleId = isValidOptionId('track_order_page', raw.trackOrderPageStyleId)
    ? raw.trackOrderPageStyleId
    : defaults.trackOrderPageStyleId || 'track_order_live_stepper';

  const rawColors = raw.colors && typeof raw.colors === 'object' ? raw.colors : {};
  const paletteId: ColorPaletteId = isValidOptionId('colors', rawColors.paletteId)
    ? rawColors.paletteId
    : defaults.colors.paletteId;

  const validFonts: StudioFontPreset[] = [
    'inter',
    'poppins',
    'hind_siliguri',
    'playfair',
    'dm_sans',
  ];
  const fontPreset: StudioFontPreset = validFonts.includes(rawColors.fontPreset)
    ? rawColors.fontPreset
    : defaults.colors.fontPreset;

  const validWeights: StudioHeadingWeight[] = ['semibold', 'bold', 'extrabold'];
  const headingWeight: StudioHeadingWeight = validWeights.includes(rawColors.headingWeight)
    ? rawColors.headingWeight
    : defaults.colors.headingWeight;

  const validShapes: StudioButtonShape[] = ['rounded', 'pill', 'sharp'];
  const buttonShape: StudioButtonShape = validShapes.includes(rawColors.buttonShape)
    ? rawColors.buttonShape
    : defaults.colors.buttonShape;

  const validBtnStyles: StudioButtonStyle[] = ['solid', 'outline', 'soft_shadow'];
  const buttonStyle: StudioButtonStyle = validBtnStyles.includes(rawColors.buttonStyle)
    ? rawColors.buttonStyle
    : defaults.colors.buttonStyle;

  const radiusNum = Number(rawColors.borderRadiusPx);
  const borderRadiusPx =
    !isNaN(radiusNum) && radiusNum >= 0 && radiusNum <= 32
      ? Math.round(radiusNum)
      : defaults.colors.borderRadiusPx;

  const rawHero = raw.heroConfig && typeof raw.heroConfig === 'object' ? raw.heroConfig : {};
  const rawInfo = raw.storeInfo && typeof raw.storeInfo === 'object' ? raw.storeInfo : {};
  const rawSocial =
    rawInfo.socialLinks && typeof rawInfo.socialLinks === 'object' ? rawInfo.socialLinks : {};

  const slides: HeroSlideItem[] =
    Array.isArray(rawHero.slides) && rawHero.slides.length > 0
      ? rawHero.slides.slice(0, 6).map((s: any, idx: number) => ({
          id: sanitizeSafeText(s?.id, `slide_${idx + 1}`, 40),
          heading: sanitizeSafeText(
            s?.heading,
            defaults.heroConfig.slides[0]?.heading || defaults.heroConfig.heading,
            140
          ),
          subtitle: sanitizeSafeText(
            s?.subtitle,
            defaults.heroConfig.slides[0]?.subtitle || defaults.heroConfig.subtitle,
            240
          ),
          ctaLabel: sanitizeSafeText(s?.ctaLabel, 'এখনই কিনুন', 50),
          ctaDestination: sanitizeSafeUrl(s?.ctaDestination, '#catalog-grid'),
          imageUrl: sanitizeSafeUrl(s?.imageUrl, defaults.heroConfig.imageUrl),
        }))
      : defaults.heroConfig.slides;

  const matchedHeaderOpt = library.options.find(
    (o) => o.section === 'header' && o.id === headerStyleId
  );

  return {
    headerStyleId,
    headerConfig: sanitizeHeaderStyleLayoutConfig(
      raw.headerConfig || matchedHeaderOpt?.headerConfig,
      headerStyleId
    ),
    navStyleId,
    navConfig: sanitizeNavigationStyleLayoutConfig(raw.navConfig, navStyleId),
    heroStyleId,
    categoryStyleId,
    cardStyleId,
    cardConfig: sanitizeProductCardStyleConfig(raw.cardConfig, cardStyleId),
    footerStyleId,
    checkoutPageStyleId,
    thankYouPageStyleId,
    trackOrderPageStyleId,
    colors: {
      paletteId,
      primaryColor: sanitizeHexColor(rawColors.primaryColor, defaults.colors.primaryColor),
      secondaryColor: sanitizeHexColor(rawColors.secondaryColor, defaults.colors.secondaryColor),
      accentColor: sanitizeHexColor(rawColors.accentColor, defaults.colors.accentColor),
      pageBgColor: sanitizeHexColor(rawColors.pageBgColor, defaults.colors.pageBgColor),
      cardBgColor: sanitizeHexColor(rawColors.cardBgColor, defaults.colors.cardBgColor),
      mainTextColor: sanitizeHexColor(rawColors.mainTextColor, defaults.colors.mainTextColor),
      mutedTextColor: sanitizeHexColor(rawColors.mutedTextColor, defaults.colors.mutedTextColor),
      borderColor: sanitizeHexColor(rawColors.borderColor, defaults.colors.borderColor),
      fontPreset,
      headingWeight,
      buttonShape,
      borderRadiusPx,
      buttonStyle,
    },
    heroConfig: {
      heading: sanitizeSafeText(rawHero.heading, defaults.heroConfig.heading, 140),
      subtitle: sanitizeSafeText(rawHero.subtitle, defaults.heroConfig.subtitle, 260),
      ctaLabel: sanitizeSafeText(rawHero.ctaLabel, defaults.heroConfig.ctaLabel, 60),
      ctaDestination: sanitizeSafeUrl(rawHero.ctaDestination, defaults.heroConfig.ctaDestination),
      imageUrl: sanitizeSafeUrl(rawHero.imageUrl, defaults.heroConfig.imageUrl),
      backgroundStyle: sanitizeSafeText(
        rawHero.backgroundStyle,
        defaults.heroConfig.backgroundStyle,
        50
      ),
      textAlignment:
        rawHero.textAlignment === 'center' || rawHero.textAlignment === 'right'
          ? rawHero.textAlignment
          : 'left',
      slides,
    },
    storeInfo: {
      storeLogoUrl: sanitizeSafeUrl(rawInfo.storeLogoUrl, defaults.storeInfo.storeLogoUrl),
      storeFaviconUrl: sanitizeSafeUrl(rawInfo.storeFaviconUrl, defaults.storeInfo.storeFaviconUrl || ''),
      storeName: sanitizeSafeText(rawInfo.storeName, defaults.storeInfo.storeName, 100),
      storeTagline: sanitizeSafeText(rawInfo.storeTagline, defaults.storeInfo.storeTagline, 180),
      storeDescription: (() => {
        const cleanDesc = sanitizeSafeText(rawInfo.storeDescription, defaults.storeInfo.storeDescription || '', 400);
        return /short description (about|of) your store/i.test(cleanDesc) ? '' : cleanDesc;
      })(),
      subdomain: sanitizeSubdomainSlug(rawInfo.subdomain || defaults.storeInfo.subdomain || rawInfo.storeName || defaults.storeInfo.storeName),
      announcementEnabled:
        typeof rawInfo.announcementEnabled === 'boolean'
          ? rawInfo.announcementEnabled
          : defaults.storeInfo.announcementEnabled,
      announcementText: sanitizeSafeText(
        rawInfo.announcementText,
        defaults.storeInfo.announcementText,
        220
      ),
      contactPhone: sanitizeSafeText(rawInfo.contactPhone, defaults.storeInfo.contactPhone, 40),
      whatsappNumber: sanitizeSafeText(
        rawInfo.whatsappNumber,
        defaults.storeInfo.whatsappNumber,
        40
      ),
      contactEmail: sanitizeSafeText(rawInfo.contactEmail, defaults.storeInfo.contactEmail, 100),
      contactAddress: sanitizeSafeText(
        rawInfo.contactAddress,
        defaults.storeInfo.contactAddress,
        220
      ),
      headerBrandingText: sanitizeSafeText(
        rawInfo.headerBrandingText,
        defaults.storeInfo.headerBrandingText,
        100
      ),
      footerBrandingText: sanitizeSafeText(
        rawInfo.footerBrandingText,
        defaults.storeInfo.footerBrandingText,
        180
      ),
      showTrustBadges:
        typeof rawInfo.showTrustBadges === 'boolean'
          ? rawInfo.showTrustBadges
          : defaults.storeInfo.showTrustBadges,
      trustDeliveryText: sanitizeSafeText(
        rawInfo.trustDeliveryText,
        defaults.storeInfo.trustDeliveryText,
        120
      ),
      trustAuthenticText: (() => {
        const cleanTrust = sanitizeSafeText(
          rawInfo.trustAuthenticText,
          defaults.storeInfo.trustAuthenticText,
          120
        );
        return /১০০%\s*(কোয়ালিটি|কোয়ালিটি|অরিজিনাল)|100%\s*(authentic|original)|authentic quality/i.test(cleanTrust)
          ? ''
          : cleanTrust;
      })(),
      trustSupportText: sanitizeSafeText(
        rawInfo.trustSupportText,
        defaults.storeInfo.trustSupportText,
        120
      ),
      socialLinks: {
        facebook: sanitizeSafeUrl(rawSocial.facebook, ''),
        instagram: sanitizeSafeUrl(rawSocial.instagram, ''),
        youtube: sanitizeSafeUrl(rawSocial.youtube, ''),
        tiktok: sanitizeSafeUrl(rawSocial.tiktok, ''),
      },
    },
  };
}

/**
 * Resolves a StoreDesignConfig for live storefront rendering.
 * If any selected option is missing from the library, falls back safely to the section default.
 * Note: Per specification Section 7, disabling an option prevents NEW selections without
 * unexpectedly breaking stores already using it.
 */
export function resolveActiveStorefrontDesign(
  config: StoreDesignConfig | null | undefined,
  storeMeta?: {
    name?: string;
    tagline?: string;
    logoUrl?: string;
    contactPhone?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    address?: string;
    primaryColor?: string;
    accentColor?: string;
  },
  library?: GlobalDesignOptionLibrary
): StoreDesignConfig {
  return sanitizeStoreDesignConfig(config, storeMeta, library);
}

/**
 * Validates whether a reseller is permitted to select/save/publish a target design configuration
 * compared to their current configuration.
 * - Cannot newly select a disabled or unpublished option (unless their store was already using it).
 * - Cannot newly select an option restricted from their subscription plan.
 */
export function validateResellerDesignSelection(params: {
  nextConfig: StoreDesignConfig;
  currentPublishedConfig?: StoreDesignConfig | null;
  library: GlobalDesignOptionLibrary;
  resellerPlan?: string;
}): { valid: boolean; error?: string } {
  const { nextConfig, currentPublishedConfig, library, resellerPlan } = params;

  const checks: Array<{
    section: Exclude<StudioSectionKey, 'info'>;
    selectedId: string;
    prevId?: string;
    label: string;
  }> = [
    {
      section: 'nav',
      selectedId: nextConfig.navStyleId,
      prevId: currentPublishedConfig?.navStyleId,
      label: 'Navigation Style',
    },
    {
      section: 'hero',
      selectedId: nextConfig.heroStyleId,
      prevId: currentPublishedConfig?.heroStyleId,
      label: 'Hero Style',
    },
    {
      section: 'category',
      selectedId: nextConfig.categoryStyleId,
      prevId: currentPublishedConfig?.categoryStyleId,
      label: 'Category Design',
    },
    {
      section: 'card',
      selectedId: nextConfig.cardStyleId,
      prevId: currentPublishedConfig?.cardStyleId,
      label: 'Product Card Style',
    },
    {
      section: 'footer',
      selectedId: nextConfig.footerStyleId,
      prevId: currentPublishedConfig?.footerStyleId,
      label: 'Footer Style',
    },
    {
      section: 'colors',
      selectedId: nextConfig.colors.paletteId,
      prevId: currentPublishedConfig?.colors?.paletteId,
      label: 'Color Palette',
    },
  ];

  for (const item of checks) {
    const opt = library.options.find(
      (o) => o.section === item.section && o.id === item.selectedId
    );
    if (!opt) {
      return {
        valid: false,
        error: `Selected ${item.label} ("${item.selectedId}") does not exist in the master library.`,
      };
    }

    const isNewlySelected = !item.prevId || item.prevId !== item.selectedId;
    if (isNewlySelected && (!opt.enabled || !opt.published)) {
      return {
        valid: false,
        error: `The option "${opt.name}" (${item.label}) is currently disabled or unpublished by Super Admin and cannot be newly selected.`,
      };
    }

    if (isNewlySelected && !isPlanAllowedForOption(opt, resellerPlan)) {
      return {
        valid: false,
        error: `Your current subscription plan (${resellerPlan || 'FREE'}) does not include access to "${opt.name}". Please upgrade your plan or choose another style.`,
      };
    }
  }

  return { valid: true };
}

// ============================================================================
// LOCAL STORAGE & STATE MANAGEMENT HELPERS (Synchronized with Backend API)
// ============================================================================

const GLOBAL_LIBRARY_STORAGE_KEY = 'kenax_theme_studio_library_v1';
const STORE_STUDIO_RECORD_PREFIX = 'kenax_store_theme_studio_v1_';

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {}
  return null;
}

const memoryStoreFallback = new Map<string, string>();

function readRawKey(key: string): string | null {
  const storage = getSafeStorage();
  if (storage) {
    return storage.getItem(key);
  }
  return memoryStoreFallback.get(key) ?? null;
}

function writeRawKey(key: string, value: string): void {
  const storage = getSafeStorage();
  if (storage) {
    storage.setItem(key, value);
  }
  memoryStoreFallback.set(key, value);
}

export function sanitizeGlobalDesignLibrary(raw: any): GlobalDesignOptionLibrary {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.options)) {
    return {
      options: INITIAL_DESIGN_OPTIONS.map((o) => ({ ...o, changelog: [...o.changelog] })),
      updatedAt: INITIAL_TIMESTAMP,
      updatedBy: 'SYSTEM',
    };
  }

  const mergedOptions: DesignOptionItem[] = INITIAL_DESIGN_OPTIONS.map((seed) => {
    const custom = raw.options.find((r: any) => r && r.id === seed.id);
    if (!custom) return { ...seed, changelog: [...seed.changelog] };
    return {
      ...seed,
      name: sanitizeSafeText(custom.name, seed.name, 80),
      nameBn: sanitizeSafeText(custom.nameBn, seed.nameBn, 80),
      description: sanitizeSafeText(custom.description, seed.description, 220),
      descriptionBn: sanitizeSafeText(custom.descriptionBn, seed.descriptionBn, 220),
      enabled: typeof custom.enabled === 'boolean' ? custom.enabled : seed.enabled,
      published: typeof custom.published === 'boolean' ? custom.published : seed.published,
      isDefault: typeof custom.isDefault === 'boolean' ? custom.isDefault : seed.isDefault,
      allowedPlans: Array.isArray(custom.allowedPlans) ? custom.allowedPlans : seed.allowedPlans,
      version: sanitizeSafeText(custom.version, seed.version, 20),
      changelog: Array.isArray(custom.changelog) ? custom.changelog : seed.changelog,
      updatedAt: typeof custom.updatedAt === 'string' ? custom.updatedAt : seed.updatedAt,
      headerConfig:
        seed.section === 'header'
          ? sanitizeHeaderStyleLayoutConfig(
              custom.headerConfig || seed.headerConfig,
              seed.id as HeaderStyleId
            )
          : undefined,
      paletteColors: custom.paletteColors || seed.paletteColors,
    };
  });

  return {
    options: mergedOptions,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : 'SUPER_ADMIN',
  };
}

export function loadLocalGlobalDesignLibrary(): GlobalDesignOptionLibrary {
  try {
    const raw = readRawKey(GLOBAL_LIBRARY_STORAGE_KEY);
    if (raw) {
      return sanitizeGlobalDesignLibrary(JSON.parse(raw));
    }
  } catch {}
  return sanitizeGlobalDesignLibrary(null);
}

export function saveLocalGlobalDesignLibrary(
  library: GlobalDesignOptionLibrary
): GlobalDesignOptionLibrary {
  const sanitized = sanitizeGlobalDesignLibrary(library);
  writeRawKey(GLOBAL_LIBRARY_STORAGE_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export function updateGlobalDesignOption(
  libraryOrOptionId: GlobalDesignOptionLibrary | string,
  optionIdOrUpdates:
    | string
    | Partial<{
        name: string;
        nameBn: string;
        description: string;
        descriptionBn: string;
        enabled: boolean;
        published: boolean;
        isDefault: boolean;
        allowedPlans: string[];
        bumpVersionNote: string;
        status?: string;
      }>,
  updatesOrActor?: any,
  actorArg = 'SUPER_ADMIN'
): GlobalDesignOptionLibrary {
  let library: GlobalDesignOptionLibrary;
  let optionId: string;
  let updates: any;
  let actor = actorArg;

  if (typeof libraryOrOptionId === 'string') {
    library = loadLocalGlobalDesignLibrary();
    optionId = libraryOrOptionId;
    updates = (optionIdOrUpdates as any) || {};
    actor = typeof updatesOrActor === 'string' ? updatesOrActor : 'SUPER_ADMIN';
  } else {
    library = libraryOrOptionId || loadLocalGlobalDesignLibrary();
    optionId = typeof optionIdOrUpdates === 'string' ? optionIdOrUpdates : '';
    updates = updatesOrActor || {};
  }

  const optionsList = Array.isArray(library?.options) ? library.options : INITIAL_DESIGN_OPTIONS;
  const target = optionsList.find((o) => o.id === optionId);
  if (!target) return library;

  const now = new Date().toISOString();
  const nextOptions = optionsList.map((opt) => {
    // If setting a new default for this section, clear isDefault on other options in the same section
    if (updates.isDefault === true && opt.section === target.section && opt.id !== optionId) {
      return { ...opt, isDefault: false };
    }
    if (opt.id !== optionId) return opt;

    let nextVersion = opt.version;
    let nextChangelog = [...(opt.changelog || [])];
    if (updates.bumpVersionNote && updates.bumpVersionNote.trim()) {
      const parts = opt.version.split('.').map((n: string) => parseInt(n, 10) || 0);
      parts[2] = (parts[2] || 0) + 1;
      nextVersion = `${parts[0]}.${parts[1]}.${parts[2]}`;
      nextChangelog = [
        {
          version: nextVersion,
          note: sanitizeSafeText(updates.bumpVersionNote, 'Updated option settings', 160),
          updatedAt: now,
        },
        ...nextChangelog,
      ];
    }

    const nextPublished =
      typeof updates.published === 'boolean'
        ? updates.published
        : updates.status === 'PUBLISHED'
        ? true
        : updates.status === 'DRAFT'
        ? false
        : opt.published;

    return {
      ...opt,
      name: updates.name !== undefined ? sanitizeSafeText(updates.name, opt.name, 80) : opt.name,
      nameBn:
        updates.nameBn !== undefined
          ? sanitizeSafeText(updates.nameBn, opt.nameBn, 80)
          : opt.nameBn,
      description:
        updates.description !== undefined
          ? sanitizeSafeText(updates.description, opt.description, 220)
          : opt.description,
      descriptionBn:
        updates.descriptionBn !== undefined
          ? sanitizeSafeText(updates.descriptionBn, opt.descriptionBn, 220)
          : opt.descriptionBn,
      enabled: updates.enabled !== undefined ? updates.enabled : opt.enabled,
      published: nextPublished,
      isDefault: updates.isDefault !== undefined ? updates.isDefault : opt.isDefault,
      allowedPlans: updates.allowedPlans !== undefined ? updates.allowedPlans : opt.allowedPlans,
      headerConfig:
        opt.section === 'header'
          ? sanitizeHeaderStyleLayoutConfig(
              updates.headerConfig !== undefined ? updates.headerConfig : opt.headerConfig,
              opt.id as HeaderStyleId
            )
          : opt.headerConfig,
      version: nextVersion,
      changelog: nextChangelog,
      updatedAt: now,
    };
  });

  const updatedLib: GlobalDesignOptionLibrary = {
    options: nextOptions,
    updatedAt: now,
    updatedBy: actor,
  };
  return saveLocalGlobalDesignLibrary(updatedLib);
}

// ============================================================================
// PER-STORE ISOLATED STUDIO RECORD OPERATIONS
// ============================================================================

export function getStoreThemeStudioRecord(
  storeId: string | number,
  storeMeta?: {
    slug?: string;
    name?: string;
    tagline?: string;
    logoUrl?: string;
    coverUrl?: string;
    storeDescription?: string;
    contactPhone?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    address?: string;
    primaryColor?: string;
    accentColor?: string;
    themeStudioRecord?: any;
  },
  library?: GlobalDesignOptionLibrary
): StoreThemeStudioRecord {
  const lib = library || loadLocalGlobalDesignLibrary();
  const normalizedStoreId = String(storeId || 'default_store');
  const key = `${STORE_STUDIO_RECORD_PREFIX}${normalizedStoreId}`;

  // 1. Check local storage first for immediate responsiveness, or server-provided themeStudioRecord
  let rawRecord: any = null;
  try {
    const rawStr = readRawKey(key);
    if (rawStr) rawRecord = JSON.parse(rawStr);
  } catch {}

  if (!rawRecord && storeMeta?.themeStudioRecord) {
    rawRecord = storeMeta.themeStudioRecord;
  }

  const defaultConfig = createDefaultStoreDesignConfig(storeMeta, lib);

  if (!rawRecord || typeof rawRecord !== 'object') {
    const now = new Date().toISOString();
    const initial: StoreThemeStudioRecord = {
      storeId: normalizedStoreId,
      storeSlug: storeMeta?.slug || 'store',
      draft: defaultConfig,
      published: defaultConfig,
      previousPublished: null,
      hasUnsavedChanges: false,
      hasUnpublishedChanges: false,
      version: 1,
      updatedBy: 'SYSTEM',
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
    };
    writeRawKey(key, JSON.stringify(initial));
    return initial;
  }

  const draft = sanitizeStoreDesignConfig(rawRecord.draft, storeMeta, lib);
  const published = sanitizeStoreDesignConfig(rawRecord.published, storeMeta, lib);
  const previousPublished = rawRecord.previousPublished
    ? sanitizeStoreDesignConfig(rawRecord.previousPublished, storeMeta, lib)
    : null;

  return {
    storeId: normalizedStoreId,
    storeSlug: sanitizeSafeText(rawRecord.storeSlug || storeMeta?.slug, 'store', 100),
    draft,
    published,
    previousPublished,
    hasUnsavedChanges: false,
    hasUnpublishedChanges: Boolean(rawRecord.hasUnpublishedChanges),
    version: Number(rawRecord.version) || 1,
    updatedBy: sanitizeSafeText(rawRecord.updatedBy, 'RESELLER', 80),
    createdAt: typeof rawRecord.createdAt === 'string' ? rawRecord.createdAt : INITIAL_TIMESTAMP,
    updatedAt: typeof rawRecord.updatedAt === 'string' ? rawRecord.updatedAt : INITIAL_TIMESTAMP,
    publishedAt: typeof rawRecord.publishedAt === 'string' ? rawRecord.publishedAt : null,
  };
}

export function saveStoreThemeDraft(params: {
  storeId: string | number;
  storeSlug?: string;
  draftConfig: StoreDesignConfig;
  actor?: string;
  resellerPlan?: string;
  library?: GlobalDesignOptionLibrary;
}): { ok: boolean; record?: StoreThemeStudioRecord; error?: string } {
  const lib = params.library || loadLocalGlobalDesignLibrary();
  const current = getStoreThemeStudioRecord(
    params.storeId,
    { slug: params.storeSlug },
    lib
  );
  const sanitizedDraft = sanitizeStoreDesignConfig(params.draftConfig, undefined, lib);

  const validation = validateResellerDesignSelection({
    nextConfig: sanitizedDraft,
    currentPublishedConfig: current.published,
    library: lib,
    resellerPlan: params.resellerPlan,
  });

  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const now = new Date().toISOString();
  const nextRecord: StoreThemeStudioRecord = {
    ...current,
    storeSlug: params.storeSlug || current.storeSlug,
    draft: sanitizedDraft,
    // Strictly preserve published configuration when saving a draft!
    published: current.published,
    hasUnsavedChanges: false,
    hasUnpublishedChanges: JSON.stringify(sanitizedDraft) !== JSON.stringify(current.published),
    updatedBy: params.actor || 'RESELLER',
    updatedAt: now,
  };

  writeRawKey(`${STORE_STUDIO_RECORD_PREFIX}${String(params.storeId)}`, JSON.stringify(nextRecord));
  return { ok: true, record: nextRecord };
}

export function publishStoreThemeChanges(params: {
  storeId: string | number;
  storeSlug?: string;
  draftConfig?: StoreDesignConfig;
  actor?: string;
  resellerPlan?: string;
  library?: GlobalDesignOptionLibrary;
}): { ok: boolean; record?: StoreThemeStudioRecord; error?: string } {
  const lib = params.library || loadLocalGlobalDesignLibrary();
  const current = getStoreThemeStudioRecord(
    params.storeId,
    { slug: params.storeSlug },
    lib
  );
  const candidate = params.draftConfig
    ? sanitizeStoreDesignConfig(params.draftConfig, undefined, lib)
    : current.draft;

  const validation = validateResellerDesignSelection({
    nextConfig: candidate,
    currentPublishedConfig: current.published,
    library: lib,
    resellerPlan: params.resellerPlan,
  });

  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const now = new Date().toISOString();
  const nextRecord: StoreThemeStudioRecord = {
    ...current,
    storeSlug: params.storeSlug || current.storeSlug,
    previousPublished: current.published,
    draft: candidate,
    published: candidate,
    hasUnsavedChanges: false,
    hasUnpublishedChanges: false,
    version: current.version + 1,
    updatedBy: params.actor || 'RESELLER',
    updatedAt: now,
    publishedAt: now,
  };

  writeRawKey(`${STORE_STUDIO_RECORD_PREFIX}${String(params.storeId)}`, JSON.stringify(nextRecord));
  return { ok: true, record: nextRecord };
}

export function resetStoreThemeToDefaults(params: {
  storeId: string | number;
  storeMeta?: {
    slug?: string;
    name?: string;
    tagline?: string;
    logoUrl?: string;
    contactPhone?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    address?: string;
  };
  actor?: string;
  library?: GlobalDesignOptionLibrary;
}): StoreThemeStudioRecord {
  const lib = params.library || loadLocalGlobalDesignLibrary();
  const current = getStoreThemeStudioRecord(params.storeId, params.storeMeta, lib);
  const defaults = createDefaultStoreDesignConfig(params.storeMeta, lib);
  const now = new Date().toISOString();

  const nextRecord: StoreThemeStudioRecord = {
    ...current,
    draft: defaults,
    hasUnsavedChanges: false,
    hasUnpublishedChanges: JSON.stringify(defaults) !== JSON.stringify(current.published),
    updatedBy: params.actor || 'RESELLER',
    updatedAt: now,
  };

  writeRawKey(`${STORE_STUDIO_RECORD_PREFIX}${String(params.storeId)}`, JSON.stringify(nextRecord));
  return nextRecord;
}

export function restorePreviousPublishedTheme(params: {
  storeId: string | number;
  actor?: string;
  library?: GlobalDesignOptionLibrary;
}): { ok: boolean; record?: StoreThemeStudioRecord; error?: string } {
  const lib = params.library || loadLocalGlobalDesignLibrary();
  const current = getStoreThemeStudioRecord(params.storeId, undefined, lib);
  if (!current.previousPublished) {
    return { ok: false, error: 'No previous published configuration available to restore.' };
  }

  const now = new Date().toISOString();
  const restored = current.previousPublished;
  const nextRecord: StoreThemeStudioRecord = {
    ...current,
    draft: restored,
    published: restored,
    previousPublished: current.published,
    hasUnsavedChanges: false,
    hasUnpublishedChanges: false,
    version: current.version + 1,
    updatedBy: params.actor || 'RESELLER',
    updatedAt: now,
    publishedAt: now,
  };

  writeRawKey(`${STORE_STUDIO_RECORD_PREFIX}${String(params.storeId)}`, JSON.stringify(nextRecord));
  return { ok: true, record: nextRecord };
}

export function computeDesignOptionUsageStats(
  libraryOrStores?: any,
  storesListArg?: any
): Record<string, number> {
  let library: GlobalDesignOptionLibrary;
  let storesList: Array<{ id?: string | number; slug?: string; themeStudioRecord?: any }>;

  if (Array.isArray(libraryOrStores) && !storesListArg) {
    // Shorthand: computeDesignOptionUsageStats(storesList)
    storesList = libraryOrStores.map((item) =>
      typeof item === 'object' && item !== null ? item : { id: String(item) }
    );
    library = loadLocalGlobalDesignLibrary();
  } else {
    library =
      libraryOrStores && Array.isArray(libraryOrStores.options)
        ? libraryOrStores
        : loadLocalGlobalDesignLibrary();
    storesList = Array.isArray(storesListArg) ? storesListArg : [];
  }

  const optionsList = Array.isArray(library?.options) ? library.options : INITIAL_DESIGN_OPTIONS;
  const counts: Record<string, number> = {};
  for (const opt of optionsList) {
    counts[opt.id] = 0;
  }

  for (const st of storesList) {
    const storeObj = typeof st === 'object' && st !== null ? st : { id: String(st) };
    const rec = getStoreThemeStudioRecord(storeObj.id || storeObj.slug || 'default', storeObj, library);
    const pub = rec.published;
    if (pub && counts[pub.navStyleId] !== undefined) counts[pub.navStyleId]++;
    if (pub && counts[pub.heroStyleId] !== undefined) counts[pub.heroStyleId]++;
    if (pub && counts[pub.categoryStyleId] !== undefined) counts[pub.categoryStyleId]++;
    if (pub && counts[pub.cardStyleId] !== undefined) counts[pub.cardStyleId]++;
    if (pub && counts[pub.footerStyleId] !== undefined) counts[pub.footerStyleId]++;
    if (pub?.colors && counts[pub.colors.paletteId] !== undefined) counts[pub.colors.paletteId]++;
  }

  return counts;
}
