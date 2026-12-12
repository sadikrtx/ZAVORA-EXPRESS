/**
 * KenaX BD Marketplace — Landing Page Template Studio & Reseller Store Customization Engine
 * Core Data Models, 8 Distinct Storefront Templates, Validation, Permissions & Safe Versioning
 */

export type TemplateStatus = 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
export type TemplateAvailability = 'ALL_RESELLERS' | 'TIER_RESTRICTED' | 'DISABLED';
export type ResellerPlanTier = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export type TemplateCategoryFilter =
  | 'ALL'
  | 'Fashion'
  | 'Electronics'
  | 'General Store'
  | 'Premium'
  | 'Promotional';

export interface TemplateCustomizationPermissions {
  allowLogoEdit: boolean;
  allowStoreNameEdit: boolean;
  allowBrandColorsEdit: boolean;
  allowTypographyEdit: boolean;
  allowHeaderLayoutEdit: boolean;
  allowHeroContentEdit: boolean;
  allowHomepageSectionsEdit: boolean;
  allowSectionReorder: boolean;
  allowProductCardStyleEdit: boolean;
  allowFooterLayoutEdit: boolean;
  allowCustomCssEdit: boolean;
}

export const DEFAULT_TEMPLATE_PERMISSIONS: TemplateCustomizationPermissions = {
  allowLogoEdit: true,
  allowStoreNameEdit: true,
  allowBrandColorsEdit: true,
  allowTypographyEdit: true,
  allowHeaderLayoutEdit: true,
  allowHeroContentEdit: true,
  allowHomepageSectionsEdit: true,
  allowSectionReorder: true,
  allowProductCardStyleEdit: true,
  allowFooterLayoutEdit: true,
  allowCustomCssEdit: false,
};

export interface TemplateSectionItemConfig {
  id: string;
  type:
    | 'ANNOUNCEMENT'
    | 'HERO'
    | 'CATEGORIES'
    | 'FEATURED_PRODUCTS'
    | 'NEW_ARRIVALS'
    | 'BEST_DEALS'
    | 'CAMPAIGN_BANNERS'
    | 'BRAND_STORY'
    | 'BENEFITS_HIGHLIGHTS'
    | 'TESTIMONIALS'
    | 'TRUST_BADGES'
    | 'NEWSLETTER'
    | 'CUSTOM_PROMO';
  titleEn: string;
  titleBn: string;
  subtitleEn?: string;
  subtitleBn?: string;
  badgeEn?: string;
  badgeBn?: string;
  ctaTextEn?: string;
  ctaTextBn?: string;
  layoutVariant?: 'grid' | 'split' | 'centered' | 'compact' | 'editorial' | 'banner_pair';
  bgColor?: string;
  textColor?: string;
  enabled: boolean;
}

export interface TemplateDesignTokens {
  contentWidth: 'compact' | 'standard' | 'wide';
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  buttonStyle: 'solid' | 'outline' | 'gradient' | 'pill';
  cardShadow: 'none' | 'sm' | 'md' | 'lg';
  sectionSpacing: 'compact' | 'normal' | 'spacious';
  customCss?: string;
}

export interface TemplateSupportedCustomizations {
  colors: {
    primary: boolean;
    secondary: boolean;
    accent: boolean;
    background: boolean;
    surface: boolean;
    text: boolean;
  };
  fontPresets: Array<{ id: string; name: string; family: string; category: 'sans' | 'serif' | 'display' }>;
  headerStyles: Array<{ id: string; name: string; description: string }>;
  footerStyles: Array<{ id: string; name: string; description: string }>;
  cardStyles: Array<{ id: string; name: string; description: string }>;
  gridColumns: number[];
  supportedSections: Array<{ id: string; nameBn: string; nameEn: string; defaultVisible: boolean }>;
}

export interface ResellerStoreThemeConfig {
  templateId: string;
  templateVersion: string;
  isPublished: boolean;
  lastPublishedAt?: string;
  draftUpdatedDate?: string;
  branding: {
    storeName: string;
    storeNameBn?: string;
    tagline?: string;
    taglineBn?: string;
    logoUrl?: string;
    faviconUrl?: string;
  };
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    mutedText: string;
    border: string;
  };
  typography: {
    fontPresetId: string;
    fontFamily: string;
    headingFont?: string;
    baseFontSizePx?: number;
    headingWeight?: '500' | '600' | '700' | '800';
  };
  header: {
    style: string;
    showSearch: boolean;
    showCart: boolean;
    showAnnouncement: boolean;
    announcementText?: string;
    announcementTextBn?: string;
    announcementBgColor?: string;
    announcementTextColor?: string;
  };
  hero: {
    style: string;
    bannerImageUrl?: string;
    headline: string;
    headlineBn?: string;
    subheadline: string;
    subheadlineBn?: string;
    ctaText: string;
    ctaTextBn?: string;
    secondaryCtaText?: string;
    secondaryCtaTextBn?: string;
    ctaLink?: string;
    badgeText?: string;
    badgeTextBn?: string;
  };
  productGrid: {
    columnsDesktop: number; // 2, 3, 4, 5
    columnsTablet: number; // 2, 3
    columnsMobile: number; // 1, 2
    cardStyle: string;
    showRating: boolean;
    showDiscountBadge: boolean;
    showQuickAdd: boolean;
    showStockBadge: boolean;
  };
  sections: {
    order: string[];
    visibility: Record<string, boolean>;
    items?: TemplateSectionItemConfig[];
  };
  designTokens?: TemplateDesignTokens;
  campaignBanners?: Array<{
    id: string;
    tagEn: string;
    tagBn: string;
    titleEn: string;
    titleBn: string;
    subtitleEn: string;
    subtitleBn: string;
    ctaEn: string;
    ctaBn: string;
    accentHex: string;
  }>;
  brandStory?: {
    eyebrowEn: string;
    eyebrowBn: string;
    headingEn: string;
    headingBn: string;
    bodyEn: string;
    bodyBn: string;
    highlights: Array<{ labelEn: string; labelBn: string; valueEn: string; valueBn: string }>;
  };
  footer: {
    style: string;
    showSocialLinks: boolean;
    showPaymentBadges: boolean;
    showPolicies: boolean;
    showContactInfo: boolean;
    customNote?: string;
    customNoteBn?: string;
  };
  socialLinks: {
    facebook?: string;
    instagram?: string;
    whatsapp?: string;
    youtube?: string;
    tiktok?: string;
    phone?: string;
    email?: string;
    address?: string;
  };
}

export interface TemplateVersionSnapshot {
  version: string;
  date: string;
  notes: string;
  author?: string;
  snapshotSettings?: ResellerStoreThemeConfig;
}

export interface StoreTemplateRecord {
  id: string; // e.g., 'tmpl_minimal'
  slug: string; // e.g., 'minimal-store'
  layoutArchitecture?:
    | 'minimal'
    | 'premium'
    | 'fashion'
    | 'electronics'
    | 'beauty'
    | 'deals'
    | 'catalog'
    | 'campaign';
  name: string;
  nameBn: string;
  tagline: string;
  taglineBn: string;
  description: string;
  descriptionBn: string;
  bestSuitedForEn: string;
  bestSuitedForBn: string;
  categories: string[];
  primaryCategory?: 'General Store' | 'Premium' | 'Fashion' | 'Electronics' | 'Promotional';
  thumbnailUrl?: string;
  version: string;
  status: TemplateStatus;
  availability: TemplateAvailability;
  allowedPlans: ResellerPlanTier[];
  allowedResellerUids?: string[]; // empty or undefined = all eligible by plan
  customizationPermissions?: TemplateCustomizationPermissions;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  changelog: TemplateVersionSnapshot[];
  supportedCustomizations: TemplateSupportedCustomizations;
  defaultSettings: ResellerStoreThemeConfig;
}

// Global controlled font presets
export const CONTROLLED_FONT_PRESETS = [
  { id: 'inter', name: 'Inter Clean', family: "'Inter', sans-serif", category: 'sans' as const },
  { id: 'jakarta', name: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', sans-serif", category: 'sans' as const },
  { id: 'playfair', name: 'Playfair Editorial', family: "'Playfair Display', serif", category: 'serif' as const },
  { id: 'poppins', name: 'Poppins Modern', family: "'Poppins', sans-serif", category: 'sans' as const },
  { id: 'hind', name: 'Hind Siliguri (বাংলা)', family: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif", category: 'sans' as const },
];

// ============================================================================
// 8 PROFESSIONALLY DESIGNED LANDING PAGE TEMPLATES
// Each template has a genuinely distinct layout architecture & visual structure
// ============================================================================
export const INITIAL_STORE_TEMPLATES: StoreTemplateRecord[] = [
  // --------------------------------------------------------------------------
  // TEMPLATE 1: MODERN MINIMAL STORE
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_minimal',
    slug: 'modern-minimal-store',
    layoutArchitecture: 'minimal',
    name: 'Modern Minimal Store',
    nameBn: 'মডার্ন মিনিমাল স্টোর',
    tagline: 'Clean and spacious layout with understated elegance',
    taglineBn: 'মার্জিত স্পেস ও পরিচ্ছন্ন মিনিমাল ই-কমার্স লেআউট',
    description:
      'Clean and spacious layout featuring a large hero banner, simple navigation, featured products, category cards, minimal frameless product cards, trust badges, and a compact footer. Best for general ecommerce stores.',
    descriptionBn:
      'পরিপাটি ও প্রশস্ত লেআউট—বড় হিরো ব্যানার, সহজ নেভিগেশন, ক্যাটাগরি কার্ড, মিনিমাল প্রোডাক্ট কার্ড, ট্রাস্ট ব্যাজ এবং কম্প্যাক্ট ফুটার। সাধারণ ই-কমার্স স্টোরের জন্য সেরা।',
    bestSuitedForEn: 'General Ecommerce, Lifestyle, Home Essentials, Curated Boutiques',
    bestSuitedForBn: 'সাধারণ ই-কমার্স, লাইফস্টাইল, হোম ডেকোর ও কিউরেটেড শপ',
    categories: ['General Store', 'Lifestyle', 'Minimal', 'Fashion'],
    primaryCategory: 'General Store',
    version: '1.2.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-10-20T14:30:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.2.0', date: '2026-10-20', notes: 'Optimized touch grid columns and fluid typography scale' },
      { version: '1.1.0', date: '2026-06-15', notes: 'Added sticky minimal header and announcement bar support' },
      { version: '1.0.0', date: '2026-01-10', notes: 'Initial Modern Minimal Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'minimal_clean', name: 'Minimal Header', description: 'Logo left, search & cart right, ultra-thin border' },
        { id: 'centered_brand', name: 'Centered Brand', description: 'Prominent central logo with split navigation links' },
      ],
      footerStyles: [
        { id: 'minimal_simple', name: 'Compact Minimal Footer', description: 'Clean single-row links with store copyright and badges' },
        { id: 'multi_column', name: 'Structured Multi-Column', description: 'Categories, policies, and newsletter columns' },
      ],
      cardStyles: [
        { id: 'frameless_spacious', name: 'Frameless & Spacious', description: 'Zero border, soft hover zoom, clean text below' },
        { id: 'subtle_bordered', name: 'Subtle Neutral Border', description: '1px clean slate border with rounded 12px corners' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'ঘোষণা বার', nameEn: 'Announcement Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'বড় হিরো ব্যানার', nameEn: 'Large Hero Banner', defaultVisible: true },
        { id: 'CATEGORIES', nameBn: 'ক্যাটাগরি কার্ডস', nameEn: 'Category Cards', defaultVisible: true },
        { id: 'FEATURED', nameBn: 'নির্বাচিত পণ্য', nameEn: 'Featured Products', defaultVisible: true },
        { id: 'TRUST_HIGHLIGHTS', nameBn: 'ট্রাস্ট ব্যাজসমূহ', nameEn: 'Trust Badges', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_minimal',
      templateVersion: '1.2.0',
      isPublished: true,
      lastPublishedAt: '2026-10-20T14:30:00Z',
      branding: {
        storeName: 'Dhaka Style Studio',
        storeNameBn: 'ঢাকা স্টাইল স্টুডিও',
        tagline: 'Minimalist Everyday Essentials & Lifestyle',
        taglineBn: 'মার্জিত লাইফস্টাইল ও প্রিমিয়াম কালেকশন',
      },
      colors: {
        primary: '#18181b',
        secondary: '#52525b',
        accent: '#7c3aed',
        background: '#ffffff',
        surface: '#fafafa',
        text: '#09090b',
        mutedText: '#71717a',
        border: '#e4e4e7',
      },
      typography: {
        fontPresetId: 'inter',
        fontFamily: "'Inter', sans-serif",
        baseFontSizePx: 15,
        headingWeight: '600',
      },
      header: {
        style: 'minimal_clean',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: 'Free Shipping on orders over ৳1,999 across all 64 districts in Bangladesh',
        announcementTextBn: 'সারা বাংলাদেশে ৳১,৯৯৯+ অর্ডারে পাচ্ছেন ফ্রি হোম ডেলিভারি সুবিধা',
        announcementBgColor: '#18181b',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'minimal_editorial',
        headline: 'Timeless Quality, Everyday Elegance',
        headlineBn: 'দৈনন্দিন স্টাইলে আনুন আভিজাত্যের ছোঁয়া',
        subheadline: 'Thoughtfully designed essentials crafted with ethical materials and clean aesthetics.',
        subheadlineBn: 'সেরা মানের উপকরণ ও নিখুঁত ফিনিশিংয়ে তৈরি আপনার প্রতিদিনের প্রয়োজনীয় পণ্য।',
        ctaText: 'Explore Collection',
        ctaTextBn: 'কালেকশন দেখুন',
        secondaryCtaText: 'Browse Categories',
        secondaryCtaTextBn: 'ক্যাটাগরি দেখুন',
        badgeText: 'MODERN MINIMAL COLLECTION',
        badgeTextBn: 'মডার্ন মিনিমাল কালেকশন',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'frameless_spacious',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: ['ANNOUNCEMENT', 'HERO', 'CATEGORIES', 'FEATURED', 'TRUST_HIGHLIGHTS'],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          CATEGORIES: true,
          FEATURED: true,
          TRUST_HIGHLIGHTS: true,
        },
      },
      designTokens: {
        contentWidth: 'standard',
        borderRadius: 'lg',
        buttonStyle: 'pill',
        cardShadow: 'none',
        sectionSpacing: 'spacious',
      },
      footer: {
        style: 'minimal_simple',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'All products are quality-checked before dispatch across Bangladesh.',
        customNoteBn: 'প্রতিটি পণ্য নিজস্ব মান নিয়ন্ত্রণের পর দ্রুত ডেলিভারি করা হয়।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        whatsapp: '+8801700000000',
        phone: '01700-000000',
        email: 'support@dhakastyle.bd',
        address: 'Banani Road 11, Dhaka-1213',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 2: PREMIUM BRAND STORE
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_premium',
    slug: 'premium-brand-store',
    layoutArchitecture: 'premium',
    name: 'Premium Brand Store',
    nameBn: 'প্রিমিয়াম ব্র্যান্ড স্টোর',
    tagline: 'Elegant typography, editorial imagery & brand storytelling',
    taglineBn: 'এডিটোরিয়াল ইমেজ, ব্র্যান্ড স্টোরি ও রাজকীয় টাইপোগ্রাফি',
    description:
      'Built with elegant serif typography, large editorial-style imagery, featured collections, a dedicated brand story section, refined dark-gold product cards, and premium promotional banners. Best for fashion, lifestyle and branded stores.',
    descriptionBn:
      'আভিজাত্যপূর্ণ সেরিফ ফন্ট, বড় এডিটোরিয়াল ব্যানার, ব্র্যান্ড স্টোরি সেকশন, রিফাইন্ড প্রোডাক্ট কার্ড এবং প্রিমিয়াম প্রমোশনাল ব্যানার। ঘড়ি, জুয়েলারি ও লাক্সারি ব্র্যান্ড স্টোরের জন্য আদর্শ।',
    bestSuitedForEn: 'Branded Stores, Luxury Watches, Fine Jewelry, Designer Wear, Leather Goods',
    bestSuitedForBn: 'ব্র্যান্ডেড স্টোর, ঘড়ি, জুয়েলারি, প্রিমিয়াম লেদার ও ডিজাইনার কালেকশন',
    categories: ['Premium', 'Fashion', 'Luxury', 'Lifestyle'],
    primaryCategory: 'Premium',
    version: '2.0.1',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-10-22T09:15:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '2.0.1', date: '2026-10-22', notes: 'Added Brand Story section and refined gold borders' },
      { version: '1.0.0', date: '2026-02-01', notes: 'Initial Premium Brand Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'luxury_obsidian', name: 'Obsidian Gold Bar', description: 'Deep charcoal header with warm gold emblem and search drawer' },
        { id: 'royal_centered', name: 'Royal Crest Header', description: 'Centered serif crest with refined category links below' },
      ],
      footerStyles: [
        { id: 'concierge_luxury', name: 'VIP Concierge Footer', description: 'Includes authenticity guarantee seal and private helpline' },
      ],
      cardStyles: [
        { id: 'gold_framed_dark', name: 'Gold Framed Vault', description: 'Dark slate card with warm metallic border and serif price tag' },
        { id: 'ivory_editorial', name: 'Warm Ivory Editorial', description: 'Soft cream card surface with high-contrast serif titles' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'প্রিমিয়াম ঘোষণা বার', nameEn: 'VIP Announcement Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'এডিটোরিয়াল শোকেস হিরো', nameEn: 'Editorial Showcase Hero', defaultVisible: true },
        { id: 'CURATED_COLLECTIONS', nameBn: 'কিউরেটেড কালেকশন', nameEn: 'Featured Collections', defaultVisible: true },
        { id: 'BRAND_STORY', nameBn: 'ব্র্যান্ড স্টোরি সেকশন', nameEn: 'Brand Story Section', defaultVisible: true },
        { id: 'SIGNATURE_VAULT', nameBn: 'সিগনেচার প্রোডাক্টস', nameEn: 'Refined Product Vault', defaultVisible: true },
        { id: 'AUTHENTICITY_PROMISE', nameBn: 'অথেনটিসিটি গ্যারান্টি', nameEn: 'Authenticity Guarantee', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_premium',
      templateVersion: '2.0.1',
      isPublished: true,
      lastPublishedAt: '2026-10-22T09:15:00Z',
      branding: {
        storeName: 'Royale Atelier BD',
        storeNameBn: 'রয়্যাল অ্যাটেলিয়ার বিডি',
        tagline: 'Purveyors of Fine Timepieces & Bespoke Craft',
        taglineBn: 'আভিজাত্যপূর্ণ ঘড়ি ও প্রিমিয়াম লেদার কালেকশন',
      },
      colors: {
        primary: '#d97706',
        secondary: '#fbbf24',
        accent: '#f59e0b',
        background: '#09090b',
        surface: '#18181b',
        text: '#fafafa',
        mutedText: '#a1a1aa',
        border: '#27272a',
      },
      typography: {
        fontPresetId: 'playfair',
        fontFamily: "'Playfair Display', serif",
        headingFont: "'Playfair Display', serif",
        baseFontSizePx: 16,
        headingWeight: '600',
      },
      header: {
        style: 'luxury_obsidian',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: 'COMPLIMENTARY VIP WHITE-GLOVE DELIVERY ON ALL SIGNATURE ORDERS',
        announcementTextBn: 'সকল প্রিমিয়াম অর্ডারে ভিআইপি এক্সপ্রেস ডেলিভারি একদম ফ্রি',
        announcementBgColor: '#18181b',
        announcementTextColor: '#fbbf24',
      },
      hero: {
        style: 'opulent_showcase',
        headline: 'Crafted for the Extraordinary',
        headlineBn: 'অনন্য ব্যক্তিত্বের জন্য রাজকীয় নিদর্শন',
        subheadline: 'Discover our hand-numbered signature series with certified authenticity and lifetime concierge care.',
        subheadlineBn: '১০০% সার্টিফাইড অরিজিনাল কালেকশন ও লাইফটাইম ওয়ারেন্টি গ্যারান্টি।',
        ctaText: 'Enter The Vault',
        ctaTextBn: 'এক্সক্লুসিভ কালেকশন দেখুন',
        badgeText: 'LIMITED EDITION • 2026 ATELIER',
        badgeTextBn: 'লিমিটেড এডিশন • ২০২৬',
      },
      productGrid: {
        columnsDesktop: 3,
        columnsTablet: 2,
        columnsMobile: 1,
        cardStyle: 'gold_framed_dark',
        showRating: true,
        showDiscountBadge: false,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: [
          'ANNOUNCEMENT',
          'HERO',
          'CURATED_COLLECTIONS',
          'SIGNATURE_VAULT',
          'BRAND_STORY',
          'AUTHENTICITY_PROMISE',
        ],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          CURATED_COLLECTIONS: true,
          SIGNATURE_VAULT: true,
          BRAND_STORY: true,
          AUTHENTICITY_PROMISE: true,
        },
      },
      brandStory: {
        eyebrowEn: 'HERITAGE & CRAFTSMANSHIP',
        eyebrowBn: 'ঐতিহ্য ও নিখুঁত শিল্পকর্ম',
        headingEn: 'Every Piece Tells a Story of Mastery',
        headingBn: 'প্রতিটি সৃষ্টিতে জড়িয়ে আছে নিখুঁত কারুকাজের গল্প',
        bodyEn:
          'Founded with a commitment to uncompromising quality, each item in our collection undergoes a 14-point inspection before reaching your hands in bespoke packaging.',
        bodyBn:
          'আমরা বিশ্বাস করি প্রকৃত আভিজাত্য লুকিয়ে থাকে নিখুঁত মানের মাঝে। আমাদের প্রতিটি পণ্য সরাসরি মাস্টার আর্টিজানদের কাছ থেকে সংগৃহীত এবং প্রিমিয়াম গিফট বক্সে সরবরাহকৃত।',
        highlights: [
          { labelEn: ' Inspection Points', labelBn: 'ধাপে মান যাচাই', valueEn: '14+', valueBn: '১৪+' },
          { labelEn: 'Authentic Guarantee', labelBn: 'অরিজিনাল গ্যারান্টি', valueEn: '100%', valueBn: '১০০%' },
          { labelEn: 'Concierge Support', labelBn: 'ভিআইপি সাপোর্ট', valueEn: '24/7', valueBn: '২৪/৭' },
        ],
      },
      designTokens: {
        contentWidth: 'standard',
        borderRadius: 'xl',
        buttonStyle: 'pill',
        cardShadow: 'lg',
        sectionSpacing: 'spacious',
      },
      footer: {
        style: 'concierge_luxury',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Every item ships in a sealed luxury presentation box with certificate of authenticity.',
        customNoteBn: 'প্রতিটি পণ্যের সাথে থাকছে অফিশিয়াল অথেনটিসিটি সার্টিফিকেট এবং প্রিমিয়াম গিফট বক্স।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        whatsapp: '+8801800000000',
        phone: '01800-000000',
        email: 'concierge@royaleatelier.bd',
        address: 'Gulshan Avenue, Circle-2, Dhaka',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 3: FASHION & CLOTHING STORE
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_fashion',
    slug: 'fashion-clothing-store',
    layoutArchitecture: 'fashion',
    name: 'Fashion & Clothing Store',
    nameBn: 'ফ্যাশন ও ক্লথিং স্টোর',
    tagline: 'Lookbook hero, seasonal drops & portrait apparel cards',
    taglineBn: 'ফ্যাশন লুকবুক হিরো, নিউ অ্যারাইভালস ও অ্যাপারেল প্রোডাক্ট গ্রিড',
    description:
      'Designed specifically for apparel, panjabi, saree, shoes, bags, and accessories. Features a split fashion lookbook hero, Men/Women/Festive category tiles, new arrivals, promotional collection banners, 4:5 portrait product cards, and seasonal campaign sections.',
    descriptionBn:
      'পোশাক, পাঞ্জাবি, শাড়ি, জুতা, ব্যাগ এবং ফ্যাশন অ্যাক্সেসরিজের জন্য বিশেষভাবে তৈরি। ফ্যাশন হিরো, মেনজ/উইমেনজ ক্যাটাগরি, নিউ অ্যারাইভালস, কালেকশন ব্যানার এবং ৪:৫ পোর্ট্রেট প্রোডাক্ট কার্ড রয়েছে।',
    bestSuitedForEn: 'Clothing, Shoes, Bags, Saree, Panjabi, Boutique Apparel & Accessories',
    bestSuitedForBn: 'পোশাক, শাড়ি, পাঞ্জাবি, জুতা, ব্যাগ ও ফ্যাশন অ্যাক্সেসরিজ স্টোর',
    categories: ['Fashion', 'Clothing', 'Apparel', 'Boutique'],
    primaryCategory: 'Fashion',
    version: '1.4.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-02-18T10:00:00Z',
    updatedAt: '2026-10-25T12:00:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.4.0', date: '2026-10-25', notes: 'Added seasonal festive lookbook banner and size badge display' },
      { version: '1.0.0', date: '2026-02-18', notes: 'Initial Fashion & Clothing Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'fashion_split_nav', name: 'Fashion Lookbook Nav', description: 'Clean editorial header with Men, Women, New Arrivals & Sale links' },
      ],
      footerStyles: [
        { id: 'fashion_editorial_footer', name: 'Apparel Brand Footer', description: 'Includes size guide callout, exchange policy, and social lookbook links' },
      ],
      cardStyles: [
        { id: 'portrait_apparel_card', name: '4:5 Portrait Apparel Card', description: 'Tall fashion aspect ratio with quick size preview and hover zoom' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'সিজনাল অফার বার', nameEn: 'Seasonal Offer Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'ফ্যাশন লুকবুক হিরো', nameEn: 'Fashion Lookbook Hero', defaultVisible: true },
        { id: 'FASHION_CATEGORIES', nameBn: 'মেনজ / উইমেনজ / ফেস্টিভ ক্যাটাগরি', nameEn: 'Featured Apparel Categories', defaultVisible: true },
        { id: 'NEW_ARRIVALS', nameBn: 'নতুন কালেকশন (New Arrivals)', nameEn: 'New Arrivals Grid', defaultVisible: true },
        { id: 'COLLECTION_BANNERS', nameBn: 'প্রমোশনাল কালেকশন ব্যানার', nameEn: 'Promotional Collection Banners', defaultVisible: true },
        { id: 'SEASONAL_CAMPAIGN', nameBn: 'সিজনাল ক্যাম্পেইন সেকশন', nameEn: 'Seasonal Campaign Spotlight', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_fashion',
      templateVersion: '1.4.0',
      isPublished: true,
      lastPublishedAt: '2026-10-25T12:00:00Z',
      branding: {
        storeName: 'Vogue Heritage BD',
        storeNameBn: 'ভোগ হেরিটেজ বিডি',
        tagline: 'Contemporary Festive & Everyday Fashion',
        taglineBn: 'আধুনিক ফ্যাশন ও উৎসবের সেরা পোশাকের সম্ভার',
      },
      colors: {
        primary: '#7c2d12', // warm terracotta / espresso
        secondary: '#9a3412',
        accent: '#ea580c',
        background: '#faf8f5', // warm alabaster
        surface: '#ffffff',
        text: '#1c1917',
        mutedText: '#78716c',
        border: '#e7e5e4',
      },
      typography: {
        fontPresetId: 'jakarta',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        headingFont: "'Playfair Display', serif",
        baseFontSizePx: 15,
        headingWeight: '700',
      },
      header: {
        style: 'fashion_split_nav',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: 'FESTIVE EDIT 2026 • Easy Size Exchange Within 7 Days Across Bangladesh',
        announcementTextBn: 'ফেস্টিভ কালেকশন ২০২৬ • সারা বাংলাদেশে ৭ দিনের সহজ সাইজ এক্সচেঞ্জ সুবিধা',
        announcementBgColor: '#7c2d12',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'fashion_lookbook_split',
        headline: 'The Festive & Contemporary Wardrobe',
        headlineBn: 'উৎসব ও প্রতিদিনের ফ্যাশনে অনন্য স্টাইল',
        subheadline: 'Handloomed cottons, embroidered panjabis, artisanal sarees, and handcrafted leather footwear.',
        subheadlineBn: 'প্রিমিয়াম কটন পাঞ্জাবি, জামদানি ও মসলিন শাড়ি এবং হ্যান্ডক্রাফটেড ফ্যাশন কালেকশন।',
        ctaText: 'Shop New Arrivals',
        ctaTextBn: 'নতুন কালেকশন কিনুন',
        secondaryCtaText: 'View Lookbook',
        secondaryCtaTextBn: 'লুকবুক দেখুন',
        badgeText: 'NEW ARRIVALS • FESTIVE SERIES',
        badgeTextBn: 'নিউ অ্যারাইভালস • ফেস্টিভ সিরিজ',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'portrait_apparel_card',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: [
          'ANNOUNCEMENT',
          'HERO',
          'FASHION_CATEGORIES',
          'NEW_ARRIVALS',
          'COLLECTION_BANNERS',
          'SEASONAL_CAMPAIGN',
        ],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          FASHION_CATEGORIES: true,
          NEW_ARRIVALS: true,
          COLLECTION_BANNERS: true,
          SEASONAL_CAMPAIGN: true,
        },
      },
      designTokens: {
        contentWidth: 'wide',
        borderRadius: 'xl',
        buttonStyle: 'solid',
        cardShadow: 'sm',
        sectionSpacing: 'normal',
      },
      footer: {
        style: 'fashion_editorial_footer',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: '7-day size exchange guarantee. Trial available on Dhaka metro deliveries.',
        customNoteBn: 'সাইজ না মিললে ৭ দিনের সহজ এক্সচেঞ্জ সুবিধা এবং দ্রুত হোম ডেলিভারি।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        whatsapp: '+8801711000000',
        phone: '01711-000000',
        email: 'care@vogueheritage.bd',
        address: 'Uttara Sector 3, Dhaka',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 4: ELECTRONICS & GADGETS STORE (tmpl_modern)
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_modern',
    slug: 'electronics-gadgets-store',
    layoutArchitecture: 'electronics',
    name: 'Electronics & Gadgets Store',
    nameBn: 'ইলেকট্রনিক্স ও গ্যাজেট স্টোর',
    tagline: 'Spec-driven gadget cards, tech hero & warranty highlights',
    taglineBn: 'স্পেসিফিকেশন হাইলাইট, গ্যাজেট ডিল ও অফিশিয়াল ওয়ারেন্টি ব্যাজ',
    description:
      'Engineered for electronics, mobile accessories, audio gear, and smart gadgets. Features a product-focused hero section, category navigation bar, specification highlights, real discount badges, featured deals, and compact comparison-friendly product cards.',
    descriptionBn:
      'ইলেকট্রনিক্স, স্মার্টওয়াচ, ইয়ারবাডস ও মোবাইল অ্যাক্সেসরিজের জন্য আদর্শ। এতে রয়েছে টেক হিরো ব্যানার, স্পেসিফিকেশন হাইলাইটস, ডিসকাউন্ট ব্যাজ এবং কম্প্যারিজন-ফ্রেন্ডলি প্রোডাক্ট কার্ড।',
    bestSuitedForEn: 'Electronics, Smartwatches, Earbuds, Mobile Accessories, Computer Gear',
    bestSuitedForBn: 'ইলেকট্রনিক্স, স্মার্টওয়াচ, ইয়ারবাডস, মোবাইল অ্যাক্সেসরিজ ও গ্যাজেট শপ',
    categories: ['Electronics', 'Gadgets', 'Tech', 'Accessories'],
    primaryCategory: 'Electronics',
    version: '1.5.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-03-05T10:00:00Z',
    updatedAt: '2026-10-25T16:40:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.5.0', date: '2026-10-25', notes: 'Added specification highlights strip and comparison-friendly tech cards' },
      { version: '1.0.0', date: '2026-03-05', notes: 'Initial Electronics & Gadgets Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'mega_search_header', name: 'Tech Search Header', description: 'Prominent search bar with model/SKU lookup and quick cart badge' },
      ],
      footerStyles: [
        { id: 'tech_store_grid', name: 'Warranty & Support Footer', description: 'Highlights official warranty, replacement terms, and helpline' },
      ],
      cardStyles: [
        { id: 'modern_badge_elevated', name: 'Spec & Warranty Card', description: 'Crisp card with SKU/spec pill, savings badge, and instant buy CTA' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'টেক ডিলস বার', nameEn: 'Tech Announcement Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'প্রোডাক্ট-ফোকাসড টেক হিরো', nameEn: 'Product-Focused Tech Hero', defaultVisible: true },
        { id: 'CATEGORY_SHORTCUTS', nameBn: 'গ্যাজেট ক্যাটাগরি বার', nameEn: 'Gadget Category Navigation', defaultVisible: true },
        { id: 'BEST_DEALS', nameBn: 'ফিচার্ড গ্যাজেট ও ডিলস', nameEn: 'Featured Gadgets & Deals', defaultVisible: true },
        { id: 'TRUST_GUARANTEE', nameBn: 'অফিশিয়াল ওয়ারেন্টি ও স্পেক হাইলাইটস', nameEn: 'Warranty & Spec Highlights', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_modern',
      templateVersion: '1.5.0',
      isPublished: true,
      lastPublishedAt: '2026-10-25T16:40:00Z',
      branding: {
        storeName: 'TechVibe Gadgets BD',
        storeNameBn: 'টেকভাইব গ্যাজেটস বিডি',
        tagline: 'Authorized Smart Gadgets & Audio Gear',
        taglineBn: 'অফিশিয়াল স্মার্ট গ্যাজেট ও অরিজিনাল অ্যাক্সেসরিজ',
      },
      colors: {
        primary: '#2563eb',
        secondary: '#0f172a',
        accent: '#f97316',
        background: '#f8fafc',
        surface: '#ffffff',
        text: '#0f172a',
        mutedText: '#475569',
        border: '#e2e8f0',
      },
      typography: {
        fontPresetId: 'jakarta',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        baseFontSizePx: 14,
        headingWeight: '700',
      },
      header: {
        style: 'mega_search_header',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: '⚡ Official Warranty Included • Cash on Delivery Across All 64 Districts',
        announcementTextBn: '⚡ অফিশিয়াল ব্র্যান্ড ওয়ারেন্টি • বাংলাদেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি সুবিধা',
        announcementBgColor: '#1e3a8a',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'tech_hero_banner',
        headline: 'Next-Gen Technology for Everyday Performance',
        headlineBn: 'লেটেস্ট টেকনোলজি এখন আপনার হাতের নাগালে',
        subheadline: 'Authentic smartwatches, ANC wireless earbuds, GaN fast chargers, and creator accessories.',
        subheadlineBn: 'স্মার্টওয়াচ, ইয়ারবাডস ও ফাস্ট চার্জিং এক্সেসরিজে অফিশিয়াল ওয়ারেন্টি ও দ্রুত ডেলিভারি।',
        ctaText: 'Shop Featured Gadgets',
        ctaTextBn: 'গ্যাজেট কিনুন',
        badgeText: 'OFFICIAL WARRANTY • GENUINE TECH',
        badgeTextBn: 'অফিশিয়াল ওয়ারেন্টি • ১০০% অরিজিনাল',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'modern_badge_elevated',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: ['ANNOUNCEMENT', 'HERO', 'CATEGORY_SHORTCUTS', 'BEST_DEALS', 'TRUST_GUARANTEE'],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          CATEGORY_SHORTCUTS: true,
          BEST_DEALS: true,
          TRUST_GUARANTEE: true,
        },
      },
      designTokens: {
        contentWidth: 'wide',
        borderRadius: 'xl',
        buttonStyle: 'solid',
        cardShadow: 'md',
        sectionSpacing: 'normal',
      },
      footer: {
        style: 'tech_store_grid',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Official brand warranty covered. Hassle-free 7-day replacement guarantee.',
        customNoteBn: 'অফিশিয়াল ব্র্যান্ড ওয়ারেন্টি এবং ৭ দিনের সহজ রিপ্লেসমেন্ট সুবিধা।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        youtube: 'https://youtube.com',
        whatsapp: '+8801900000000',
        phone: '01900-000000',
        email: 'sales@techvibe.bd',
        address: 'Level 4, Multiplan Center, Dhaka',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 5: BEAUTY & LIFESTYLE STORE (tmpl_trendy)
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_trendy',
    slug: 'beauty-lifestyle-store',
    layoutArchitecture: 'beauty',
    name: 'Beauty & Lifestyle Store',
    nameBn: 'বিউটি ও লাইফস্টাইল স্টোর',
    tagline: 'Image-led skincare hero, routine categories & benefit highlights',
    taglineBn: 'স্কিনকেয়ার রুটিন ক্যাটাগরি, প্রোডাক্ট বেনিফিট ও এলিগ্যান্ট কার্ডস',
    description:
      'A radiant, image-led layout crafted for beauty, skincare, cosmetics, and wellness brands. Features an image-led hero banner, routine-based category bubbles, editorial promotional sections, dermatologist/ingredient benefits highlights, and soft rounded product cards.',
    descriptionBn:
      'বিউটি, স্কিনকেয়ার, কসমেটিকস ও লাইফস্টাইল শপের জন্য তৈরি। এতে রয়েছে ইমেজ-লেড হিরো ব্যানার, রুটিন ভিত্তিক ক্যাটাগরি শপিং, প্রোডাক্ট বেনিফিট হাইলাইটস এবং সফট এলিগ্যান্ট প্রোডাক্ট কার্ড।',
    bestSuitedForEn: 'Beauty, Skincare, Cosmetics, Organic Wellness, Fragrance & Lifestyle',
    bestSuitedForBn: 'বিউটি, স্কিনকেয়ার, কসমেটিকস, অর্গানিক ওয়েলনেস ও পারফিউম স্টোর',
    categories: ['Premium', 'Fashion', 'Beauty', 'Skincare', 'Lifestyle'],
    primaryCategory: 'Premium',
    version: '1.3.2',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-04-10T10:00:00Z',
    updatedAt: '2026-10-26T18:00:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.3.2', date: '2026-10-26', notes: 'Added skincare routine bubbles and ingredient benefit highlights' },
      { version: '1.0.0', date: '2026-04-10', notes: 'Initial Beauty & Lifestyle Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'vibrant_pill_nav', name: 'Soft Botanical Header', description: 'Curved pill navigation with soft rose accents and quick search' },
      ],
      footerStyles: [
        { id: 'social_trend_footer', name: 'Beauty Community Footer', description: 'Authenticity pledge, skincare routine links, and social handles' },
      ],
      cardStyles: [
        { id: 'rounded_trendy_bubble', name: 'Soft Rounded Beauty Cards', description: 'Generous 20px rounded corners with clean benefit badge' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'বিউটি অফার বার', nameEn: 'Beauty Offer Ribbon', defaultVisible: true },
        { id: 'STORY_BUBBLES', nameBn: 'স্কিনকেয়ার রুটিন ক্যাটাগরি', nameEn: 'Category Routine Bubbles', defaultVisible: true },
        { id: 'HERO', nameBn: 'ইমেজ-লেড বিউটি হিরো', nameEn: 'Image-Led Beauty Hero', defaultVisible: true },
        { id: 'TRENDING_NOW', nameBn: 'ফিচার্ড বিউটি কালেকশন', nameEn: 'Featured Beauty Collection', defaultVisible: true },
        { id: 'SEASONAL_OFFER', nameBn: 'প্রোডাক্ট বেনিফিট ও হাইলাইটস', nameEn: 'Product Benefits & Editorial', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_trendy',
      templateVersion: '1.3.2',
      isPublished: true,
      lastPublishedAt: '2026-10-26T18:00:00Z',
      branding: {
        storeName: 'Glow & Botanica BD',
        storeNameBn: 'গ্লো অ্যান্ড বোটানিকা বিডি',
        tagline: 'Authentic Skincare, Serums & Clean Beauty',
        taglineBn: '১০০% আসল স্কিনকেয়ার, সেরাম ও ক্লিন বিউটি কালেকশন',
      },
      colors: {
        primary: '#db2777',
        secondary: '#be185d',
        accent: '#9333ea',
        background: '#fff1f2',
        surface: '#ffffff',
        text: '#1e1b4b',
        mutedText: '#831843',
        border: '#fecdd3',
      },
      typography: {
        fontPresetId: 'poppins',
        fontFamily: "'Poppins', sans-serif",
        baseFontSizePx: 15,
        headingWeight: '600',
      },
      header: {
        style: 'vibrant_pill_nav',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: '🌸 100% Authentic Imported Skincare • Free Hydrating Sheet Mask on Orders ৳1,500+',
        announcementTextBn: '🌸 ১০০% অরিজিনাল ইমপোর্টেড স্কিনকেয়ার • ৳১,৫০০+ অর্ডারে ফ্রি শিট মাস্ক!',
        announcementBgColor: '#db2777',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'trendy_story_hero',
        headline: 'Radiant Skin Starts With Pure Ingredients',
        headlineBn: 'আপনার ত্বকে আনুন প্রাকৃতিক উজ্জ্বলতা ও সতেজতা',
        subheadline: 'Dermatologically tested serums, sunscreens, and botanical cleansers sourced directly from authorized distributors.',
        subheadlineBn: 'ডার্মাটোলজিক্যালি টেস্টেড সেরাম, সানস্ক্রিন ও ময়েশ্চারাইজার এখন দ্রুত হোম ডেলিভারিতে।',
        ctaText: 'Shop Skincare Routine',
        ctaTextBn: 'স্কিনকেয়ার কালেকশন দেখুন',
        badgeText: 'CLEAN BEAUTY • DERMATOLOGIST APPROVED',
        badgeTextBn: 'ক্লিন বিউটি • ১০০% অথেনটিক',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'rounded_trendy_bubble',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: ['ANNOUNCEMENT', 'STORY_BUBBLES', 'HERO', 'TRENDING_NOW', 'SEASONAL_OFFER'],
        visibility: {
          ANNOUNCEMENT: true,
          STORY_BUBBLES: true,
          HERO: true,
          TRENDING_NOW: true,
          SEASONAL_OFFER: true,
        },
      },
      designTokens: {
        contentWidth: 'standard',
        borderRadius: '2xl',
        buttonStyle: 'pill',
        cardShadow: 'sm',
        sectionSpacing: 'normal',
      },
      footer: {
        style: 'social_trend_footer',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Cruelty-free, dermatologically tested, 100% authentic import guarantee.',
        customNoteBn: '১০০% অরিজিনাল সার্টিফাইড বিউটি প্রোডাক্টস ও দ্রুততম হোম ডেলিভারি।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        tiktok: 'https://tiktok.com',
        whatsapp: '+8801600000000',
        phone: '01600-000000',
        email: 'hello@glowbotanica.bd',
        address: 'Dhanmondi 27, Dhaka',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 6: DEAL & DISCOUNT STORE (tmpl_deals)
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_deals',
    slug: 'deal-discount-store',
    layoutArchitecture: 'deals',
    name: 'Deal & Discount Store',
    nameBn: 'ডিল ও ডিসকাউন্ট স্টোর',
    tagline: 'High-impact promotional offers, transparent savings & strong CTAs',
    taglineBn: 'প্রমোশনাল অফার ব্যানার, রিয়েল ডিসকাউন্ট ব্যাজ ও দ্রুত অর্ডার লেআউট',
    description:
      'Built for promotional campaigns, clearance sales, and value-driven stores. Features a promotional hero banner, featured offer highlights, real discount badges calculated from actual product prices, best-selling products, clear BDT price breakdowns, and strong shopping CTAs.',
    descriptionBn:
      'ডিসকাউন্ট, অফার এবং ক্যাম্পেইন-কেন্দ্রিক স্টোরের জন্য তৈরি। প্রমোশনাল হিরো ব্যানার, পণ্যের আসল মূল্য থেকে স্বয়ংক্রিয় ছাড়ের হিসাব, বেস্ট-সেলিং প্রোডাক্ট এবং স্পষ্ট শপিং বাটন রয়েছে।',
    bestSuitedForEn: 'Discount Stores, Seasonal Clearance, Bundle Offers, Value Marts',
    bestSuitedForBn: 'ডিসকাউন্ট শপ, সিজনাল অফার, কম্বো প্যাক ও মেগা সেল স্টোর',
    categories: ['Promotional', 'General Store', 'Deals', 'Offers'],
    primaryCategory: 'Promotional',
    version: '1.1.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-05-12T10:00:00Z',
    updatedAt: '2026-10-27T11:20:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.1.0', date: '2026-10-27', notes: 'Added real savings calculator badges and best-sellers filter' },
      { version: '1.0.0', date: '2026-05-12', notes: 'Initial Deal & Discount Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'promo_deal_header', name: 'Promotional Deal Header', description: 'High-contrast header with savings filter and instant search' },
      ],
      footerStyles: [
        { id: 'value_trust_footer', name: 'Value Assurance Footer', description: 'Highlights price-match guarantee, COD delivery, and customer support' },
      ],
      cardStyles: [
        { id: 'savings_highlight_card', name: 'Savings Highlight Card', description: 'Displays exact BDT saved badge, compare-at price, and full-width Add to Cart button' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'স্পেশাল অফার বার', nameEn: 'Promotional Offer Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'প্রমোশনাল হিরো ব্যানার', nameEn: 'Promotional Hero Banner', defaultVisible: true },
        { id: 'FEATURED_OFFERS', nameBn: 'ফিচার্ড অফার হাইলাইটস', nameEn: 'Featured Offers Strip', defaultVisible: true },
        { id: 'BEST_SELLERS', nameBn: 'বেস্ট-সেলিং ও ডিসকাউন্ট পণ্য', nameEn: 'Best-Selling & Discounted Products', defaultVisible: true },
        { id: 'VALUE_GUARANTEE', nameBn: 'ডেলিভারি ও মূল্য নিশ্চয়তা', nameEn: 'Value & Delivery Guarantee', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_deals',
      templateVersion: '1.1.0',
      isPublished: true,
      lastPublishedAt: '2026-10-27T11:20:00Z',
      branding: {
        storeName: 'Bachat Mart BD',
        storeNameBn: 'বাঁচাত মার্ট বিডি',
        tagline: 'Everyday Wholesale Savings & Verified Deals',
        taglineBn: 'সাশ্রয়ী মূল্যে সেরা মানের পণ্যের বিশ্বস্ত ঠিকানা',
      },
      colors: {
        primary: '#dc2626', // red-600
        secondary: '#1e293b', // slate-800
        accent: '#d97706', // amber-600
        background: '#f8fafc',
        surface: '#ffffff',
        text: '#0f172a',
        mutedText: '#475569',
        border: '#e2e8f0',
      },
      typography: {
        fontPresetId: 'jakarta',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        baseFontSizePx: 15,
        headingWeight: '800',
      },
      header: {
        style: 'promo_deal_header',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: '🔥 SEASONAL VALUE CAMPAIGN: Direct Wholesale Prices + Cash on Delivery Nationwide',
        announcementTextBn: '🔥 সিজনাল মেগা সেভিংস: সরাসরি পাইকারি দামে খুচরা কেনাকাটা ও ক্যাশ অন ডেলিভারি!',
        announcementBgColor: '#dc2626',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'promo_campaign_hero',
        headline: 'Unbeatable Value on Verified Essentials',
        headlineBn: 'সেরা মানের পণ্যে সর্বোচ্চ সাশ্রয়ের নিশ্চয়তা',
        subheadline: 'Transparent savings directly from verified suppliers. Compare prices and order with 100% Cash on Delivery confidence.',
        subheadlineBn: 'সরাসরি সাপ্লায়ার সোর্স থেকে সাশ্রয়ী মূল্যে আসল পণ্য অর্ডার করুন। পণ্য হাতে পেয়ে মূল্য পরিশোধের সুবিধা।',
        ctaText: 'Browse Active Offers',
        ctaTextBn: 'সকল অফার দেখুন',
        badgeText: 'VERIFIED SAVINGS • DIRECT VALUE',
        badgeTextBn: 'ভেরিফাইড ডিসকাউন্ট • সাশ্রয়ী মূল্য',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'savings_highlight_card',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: ['ANNOUNCEMENT', 'HERO', 'FEATURED_OFFERS', 'BEST_SELLERS', 'VALUE_GUARANTEE'],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          FEATURED_OFFERS: true,
          BEST_SELLERS: true,
          VALUE_GUARANTEE: true,
        },
      },
      designTokens: {
        contentWidth: 'wide',
        borderRadius: 'xl',
        buttonStyle: 'solid',
        cardShadow: 'md',
        sectionSpacing: 'normal',
      },
      footer: {
        style: 'value_trust_footer',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Transparent pricing with zero hidden fees. Pay upon delivery after checking your package.',
        customNoteBn: 'কোনো লুকানো চার্জ নেই। ডেলিভারি ম্যানের সামনে পণ্য দেখে মূল্য পরিশোধ করুন।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        whatsapp: '+8801722000000',
        phone: '01722-000000',
        email: 'deals@bachatmart.bd',
        address: 'Mirpur 10, Dhaka-1216',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 7: CATALOG-FIRST STORE (tmpl_catalog)
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_catalog',
    slug: 'catalog-first-store',
    layoutArchitecture: 'catalog',
    name: 'Catalog-First Store',
    nameBn: 'ক্যাটালগ-ফার্স্ট স্টোর',
    tagline: 'Search-focused header, category sidebar & compact high-density grid',
    taglineBn: 'সার্চ-কেন্দ্রিক হেডার, সর্টিং ফিল্টার ও হাই-ডেনসিটি প্রোডাক্ট ক্যাটালগ',
    description:
      'Optimized for stores with large product inventories. Features a search-focused header, persistent category navigation bar, price & stock sorting controls, a compact multi-column product grid, and a fast mobile discovery experience.',
    descriptionBn:
      'অধিক সংখ্যক পণ্যের স্টোরের জন্য বিশেষভাবে তৈরি। এতে রয়েছে সার্চ-কেন্দ্রিক হেডার, ক্যাটাগরি ফিল্টার ও প্রাইস সর্টিং কন্ট্রোল এবং কম্প্যাক্ট মাল্টি-কলাম প্রোডাক্ট গ্রিড।',
    bestSuitedForEn: 'Large Inventories, Superstores, Grocery, Hardware, Multi-Category Wholesale',
    bestSuitedForBn: 'বড় ইনভেন্টরি, সুপারশপ, গ্রোসারি, স্টেশনারি ও মাল্টি-ক্যাটাগরি স্টোর',
    categories: ['General Store', 'Electronics', 'Catalog', 'Wholesale'],
    primaryCategory: 'General Store',
    version: '1.2.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-10-27T14:00:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.2.0', date: '2026-10-27', notes: 'Added instant price sorting, stock filter toggle, and compact 5-column desktop option' },
      { version: '1.0.0', date: '2026-06-01', notes: 'Initial Catalog-First Store release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'catalog_command_header', name: 'Catalog Search & Filter Header', description: 'Full-width search bar with SKU/category filter and quick order cart' },
      ],
      footerStyles: [
        { id: 'compact_directory_footer', name: 'Directory Utility Footer', description: 'Clean links to all departments, bulk order contact, and policies' },
      ],
      cardStyles: [
        { id: 'compact_catalog_tile', name: 'Compact High-Density Tile', description: 'Space-efficient card showing SKU, stock status, price, and 1-click Add' },
      ],
      gridColumns: [3, 4, 5],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'ডেলিভারি তথ্য বার', nameEn: 'Utility Announcement Bar', defaultVisible: true },
        { id: 'HERO', nameBn: 'ক্যাটালগ কুইক ব্যানার', nameEn: 'Compact Discovery Banner', defaultVisible: true },
        { id: 'CATALOG_WORKSPACE', nameBn: 'ফিল্টার ও মাল্টি-কলাম ক্যাটালগ গ্রিড', nameEn: 'Filterable Multi-Column Catalog', defaultVisible: true },
        { id: 'TRUST_HIGHLIGHTS', nameBn: 'সাপ্লাই ও ডেলিভারি গ্যারান্টি', nameEn: 'Fulfillment Highlights', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_catalog',
      templateVersion: '1.2.0',
      isPublished: true,
      lastPublishedAt: '2026-10-27T14:00:00Z',
      branding: {
        storeName: 'Prime Supply Catalog BD',
        storeNameBn: 'প্রাইম সাপ্লাই ক্যাটালগ বিডি',
        tagline: 'Complete A-to-Z Inventory & Fast Dispatch',
        taglineBn: 'সকল ক্যাটাগরির বিশাল সম্ভার ও দ্রুত ডেলিভারি',
      },
      colors: {
        primary: '#059669', // emerald-600
        secondary: '#065f46',
        accent: '#0284c7',
        background: '#f1f5f9',
        surface: '#ffffff',
        text: '#0f172a',
        mutedText: '#64748b',
        border: '#cbd5e1',
      },
      typography: {
        fontPresetId: 'inter',
        fontFamily: "'Inter', sans-serif",
        baseFontSizePx: 14,
        headingWeight: '700',
      },
      header: {
        style: 'catalog_command_header',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: '📦 Same-Day Dispatch in Dhaka • Search by Product Name, Category, or SKU Code',
        announcementTextBn: '📦 ঢাকায় দ্রুততম ডেলিভারি • পণ্যের নাম, ক্যাটাগরি বা SKU দিয়ে সহজেই খুঁজুন',
        announcementBgColor: '#065f46',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'compact_catalog_banner',
        headline: 'Browse Our CompleteVerified Inventory',
        headlineBn: 'এক নজরে আমাদের সম্পূর্ণ প্রোডাক্ট ক্যাটালগ',
        subheadline: 'Filter by department, sort by price, and add multiple items to your order in seconds.',
        subheadlineBn: 'ক্যাটাগরি ও দাম অনুযায়ী ফিল্টার করে আপনার প্রয়োজনীয় সব পণ্য একসাথে অর্ডার করুন।',
        ctaText: 'Jump to Full Catalog',
        ctaTextBn: 'ক্যাটালগ দেখুন',
        badgeText: 'LIVE INVENTORY • INSTANT SEARCH',
        badgeTextBn: 'লাইভ ইনভেন্টরি • ইনস্ট্যান্ট সার্চ',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'compact_catalog_tile',
        showRating: false,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: ['ANNOUNCEMENT', 'HERO', 'CATALOG_WORKSPACE', 'TRUST_HIGHLIGHTS'],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          CATALOG_WORKSPACE: true,
          TRUST_HIGHLIGHTS: true,
        },
      },
      designTokens: {
        contentWidth: 'wide',
        borderRadius: 'lg',
        buttonStyle: 'solid',
        cardShadow: 'sm',
        sectionSpacing: 'compact',
      },
      footer: {
        style: 'compact_directory_footer',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Retail & bulk orders supported with automated invoice generation.',
        customNoteBn: 'খুচরা ও পাইকারি অর্ডারের জন্য ইনস্ট্যান্ট ইনভয়েস ও কুরিয়ার ট্র্যাকিং সুবিধা।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        whatsapp: '+8801733000000',
        phone: '01733-000000',
        email: 'orders@primesupply.bd',
        address: 'Motijheel Commercial Area, Dhaka',
      },
    },
  },

  // --------------------------------------------------------------------------
  // TEMPLATE 8: CAMPAIGN & BRAND SHOWCASE (tmpl_campaign)
  // --------------------------------------------------------------------------
  {
    id: 'tmpl_campaign',
    slug: 'campaign-brand-showcase',
    layoutArchitecture: 'campaign',
    name: 'Campaign & Brand Showcase',
    nameBn: 'ক্যাম্পেইন ও ব্র্যান্ড শোকেস',
    tagline: 'Multi-banner campaigns, brand story & customer testimonials',
    taglineBn: 'মাল্টি-ক্যাম্পেইন ব্যানার, ব্র্যান্ড স্টোরি ও কাস্টমার রিভিউ শোকেস',
    description:
      'Designed for marketing-heavy launches, seasonal campaigns, and brand flagship stores. Includes a large promotional hero, configurable multi-banner campaign grid, featured product collections, brand introduction story, verified customer testimonials section, and a flexible footer.',
    descriptionBn:
      'মার্কেটিং ক্যাম্পেইন, সিজনাল লঞ্চ এবং ফ্ল্যাগশিপ ব্র্যান্ডের জন্য তৈরি। বড় প্রমোশনাল হিরো, মাল্টি-ক্যাম্পেইন ব্যানার, ফিচার্ড কালেকশন, ব্র্যান্ড পরিচিতি এবং কাস্টমার রিভিউ সেকশন রয়েছে।',
    bestSuitedForEn: 'Marketing Campaigns, Flagship Brand Launches, Festive Collections, D2C Brands',
    bestSuitedForBn: 'মার্কেটিং ক্যাম্পেইন, ব্র্যান্ড লঞ্চ, ঈদ/পূজা কালেকশন ও ফ্ল্যাগশিপ স্টোর',
    categories: ['Promotional', 'Premium', 'Campaign', 'Brand Showcase'],
    primaryCategory: 'Promotional',
    version: '1.3.0',
    status: 'PUBLISHED',
    availability: 'ALL_RESELLERS',
    allowedPlans: ['STARTER', 'PRO', 'ENTERPRISE'],
    customizationPermissions: { ...DEFAULT_TEMPLATE_PERMISSIONS },
    createdAt: '2026-07-15T10:00:00Z',
    updatedAt: '2026-10-28T08:00:00Z',
    createdBy: 'KenaX Design Systems',
    updatedBy: 'Super Admin',
    changelog: [
      { version: '1.3.0', date: '2026-10-28', notes: 'Added configurable dual campaign banners and customer review showcase' },
      { version: '1.0.0', date: '2026-07-15', notes: 'Initial Campaign & Brand Showcase release' },
    ],
    supportedCustomizations: {
      colors: { primary: true, secondary: true, accent: true, background: true, surface: true, text: true },
      fontPresets: CONTROLLED_FONT_PRESETS,
      headerStyles: [
        { id: 'campaign_flagship_header', name: 'Flagship Campaign Header', description: 'Bold brand header with campaign links, search, and shopping bag' },
      ],
      footerStyles: [
        { id: 'flagship_multi_footer', name: 'Flexible Brand Showcase Footer', description: 'Brand mission, campaign links, contact details, and social channels' },
      ],
      cardStyles: [
        { id: 'showcase_spotlight_card', name: 'Campaign Spotlight Card', description: 'Elevated product card with collection tag, rating, and prominent CTA' },
      ],
      gridColumns: [3, 4],
      supportedSections: [
        { id: 'ANNOUNCEMENT', nameBn: 'ক্যাম্পেইন হেডার বার', nameEn: 'Campaign Ribbon', defaultVisible: true },
        { id: 'HERO', nameBn: 'বড় প্রমোশনাল হিরো', nameEn: 'Large Promotional Hero', defaultVisible: true },
        { id: 'CAMPAIGN_BANNERS', nameBn: 'মাল্টি-ক্যাম্পেইন ব্যানার গ্রিড', nameEn: 'Multiple Campaign Banners', defaultVisible: true },
        { id: 'FEATURED', nameBn: 'ফিচার্ড প্রোডাক্ট কালেকশন', nameEn: 'Featured Product Collections', defaultVisible: true },
        { id: 'BRAND_STORY', nameBn: 'ব্র্যান্ড পরিচিতি / স্টোরি', nameEn: 'Brand Introduction / Story', defaultVisible: true },
        { id: 'TESTIMONIALS', nameBn: 'কাস্টমার রিভিউ ও অভিজ্ঞতা', nameEn: 'Customer Reviews & Testimonials', defaultVisible: true },
      ],
    },
    defaultSettings: {
      templateId: 'tmpl_campaign',
      templateVersion: '1.3.0',
      isPublished: true,
      lastPublishedAt: '2026-10-28T08:00:00Z',
      branding: {
        storeName: 'Aura Flagship BD',
        storeNameBn: 'অরা ফ্ল্যাগশিপ বিডি',
        tagline: 'Signature Campaigns & Curated Lifestyle Editions',
        taglineBn: 'সিগনেচার ক্যাম্পেইন ও প্রিমিয়াম লাইফস্টাইল কালেকশন',
      },
      colors: {
        primary: '#4f46e5', // indigo-600
        secondary: '#312e81', // indigo-900
        accent: '#ec4899', // pink-500
        background: '#f8fafc',
        surface: '#ffffff',
        text: '#0f172a',
        mutedText: '#475569',
        border: '#e2e8f0',
      },
      typography: {
        fontPresetId: 'jakarta',
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        baseFontSizePx: 15,
        headingWeight: '800',
      },
      header: {
        style: 'campaign_flagship_header',
        showSearch: true,
        showCart: true,
        showAnnouncement: true,
        announcementText: '🎉 GRAND LAUNCH CAMPAIGN: Exclusive Editions + Free Express Delivery Over ৳2,000',
        announcementTextBn: '🎉 গ্র্যান্ড লঞ্চ ক্যাম্পেইন: এক্সক্লুসিভ কালেকশন এবং ৳২,০০০+ অর্ডারে ফ্রি ডেলিভারি!',
        announcementBgColor: '#312e81',
        announcementTextColor: '#ffffff',
      },
      hero: {
        style: 'campaign_flagship_hero',
        headline: 'Experience Our Flagship Season Showcase',
        headlineBn: 'আমাদের সিগনেচার ক্যাম্পেইন কালেকশন এক্সপ্লোর করুন',
        subheadline: 'Discover limited-run collections, curated combo editions, and customer-loved favorites built for modern Bangladesh.',
        subheadlineBn: 'বিশেষ ক্যাম্পেইন অফার, কিউরেটেড কালেকশন এবং হাজারো সন্তুষ্ট গ্রাহকের পছন্দের পণ্যসমূহ।',
        ctaText: 'Explore Campaign Drops',
        ctaTextBn: 'ক্যাম্পেইন প্রোডাক্ট দেখুন',
        secondaryCtaText: 'Read Our Story',
        secondaryCtaTextBn: 'ব্র্যান্ড স্টোরি পড়ুন',
        badgeText: 'FLAGSHIP CAMPAIGN SHOWCASE',
        badgeTextBn: 'ফ্ল্যাগশিপ ক্যাম্পেইন শোকেস',
      },
      productGrid: {
        columnsDesktop: 4,
        columnsTablet: 3,
        columnsMobile: 2,
        cardStyle: 'showcase_spotlight_card',
        showRating: true,
        showDiscountBadge: true,
        showQuickAdd: true,
        showStockBadge: true,
      },
      sections: {
        order: [
          'ANNOUNCEMENT',
          'HERO',
          'CAMPAIGN_BANNERS',
          'FEATURED',
          'BRAND_STORY',
          'TESTIMONIALS',
        ],
        visibility: {
          ANNOUNCEMENT: true,
          HERO: true,
          CAMPAIGN_BANNERS: true,
          FEATURED: true,
          BRAND_STORY: true,
          TESTIMONIALS: true,
        },
      },
      campaignBanners: [
        {
          id: 'camp_1',
          tagEn: 'SEASONAL SPOTLIGHT',
          tagBn: 'সিজনাল স্পটলাইট',
          titleEn: 'Signature Festive Collection',
          titleBn: 'সিগনেচার ফেস্টিভ কালেকশন',
          subtitleEn: 'Handpicked premium arrivals for special occasions and gifting.',
          subtitleBn: 'উৎসব ও উপহারের জন্য বাছাইকৃত সেরা প্রিমিয়াম কালেকশন।',
          ctaEn: 'Shop Festive Edit',
          ctaBn: 'ফেস্টিভ কালেকশন দেখুন',
          accentHex: '#4f46e5',
        },
        {
          id: 'camp_2',
          tagEn: 'VALUE BUNDLES',
          tagBn: 'এক্সক্লুসিভ কম্বো',
          titleEn: 'Curated Combo Editions',
          titleBn: 'কিউরেটেড কম্বো এডিশন',
          subtitleEn: 'Pair our best-selling items together and enjoy direct bundle savings.',
          subtitleBn: 'বেস্ট-সেলিং পণ্যগুলো একসাথে কম্বো অফারে কিনুন বিশেষ ছাড়ে।',
          ctaEn: 'Explore Bundles',
          ctaBn: 'কম্বো অফার দেখুন',
          accentHex: '#db2777',
        },
      ],
      brandStory: {
        eyebrowEn: 'OUR BRAND STORY',
        eyebrowBn: 'আমাদের ব্র্যান্ডের গল্প',
        headingEn: 'Built on Quality, Community & Authentic Value',
        headingBn: 'গুণগত মান ও গ্রাহকের আস্থায় গড়ে ওঠা আমাদের পথচলা',
        bodyEn:
          'We started with a simple mission: bring verified, design-forward products to customers across all 64 districts of Bangladesh with transparent pricing and dependable doorstep delivery.',
        bodyBn:
          'বাংলাদেশের ৬৪ জেলার গ্রাহকদের কাছে সঠিক মূল্যে আসল ও মানসম্মত পণ্য পৌঁছে দেওয়ার লক্ষ্য নিয়ে আমাদের যাত্রা। প্রতিটি অর্ডার আমরা যত্নের সাথে প্যাক ও ডেলিভারি করি।',
        highlights: [
          { labelEn: 'Districts Covered', labelBn: 'জেলায় ডেলিভারি', valueEn: '64', valueBn: '৬৪' },
          { labelEn: 'Quality Checked', labelBn: 'মান নিয়ন্ত্রিত', valueEn: '100%', valueBn: '১০০%' },
          { labelEn: 'Easy Return Window', labelBn: 'সহজ রিটার্ন সুবিধা', valueEn: '7 Days', valueBn: '৭ দিন' },
        ],
      },
      designTokens: {
        contentWidth: 'wide',
        borderRadius: '2xl',
        buttonStyle: 'gradient',
        cardShadow: 'md',
        sectionSpacing: 'spacious',
      },
      footer: {
        style: 'flagship_multi_footer',
        showSocialLinks: true,
        showPaymentBadges: true,
        showPolicies: true,
        showContactInfo: true,
        customNote: 'Thank you for supporting our official flagship store. Nationwide Cash on Delivery available.',
        customNoteBn: 'আমাদের অফিশিয়াল ফ্ল্যাগশিপ স্টোর থেকে কেনাকাটার জন্য ধন্যবাদ। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        youtube: 'https://youtube.com',
        whatsapp: '+8801755000000',
        phone: '01755-000000',
        email: 'hello@auraflagship.bd',
        address: 'Gulshan-1, South Avenue, Dhaka',
      },
    },
  },
];

const MASTER_TEMPLATES_STORAGE_KEY = 'kenax_master_templates_v3';
const RESELLER_THEME_STORAGE_PREFIX = 'kenax_reseller_theme_v3_';

// In-memory fallback for Node.js test environments where window/localStorage is absent
let memoryMasterTemplates: StoreTemplateRecord[] | null = null;
const memoryResellerStoreThemes: Record<
  string,
  {
    activeConfig: ResellerStoreThemeConfig;
    draftConfig: ResellerStoreThemeConfig;
    savedByTemplateId: Record<string, ResellerStoreThemeConfig>;
    versionHistory: Array<{
      version: string;
      publishedAt: string;
      templateId: string;
      notes?: string;
      config: ResellerStoreThemeConfig;
    }>;
  }
> = {};

/**
 * Reset in-memory & localStorage state (useful for unit tests)
 */
export function resetTemplateEngineStateForTests(): void {
  memoryMasterTemplates = JSON.parse(JSON.stringify(INITIAL_STORE_TEMPLATES));
  Object.keys(memoryResellerStoreThemes).forEach((k) => delete memoryResellerStoreThemes[k]);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(MASTER_TEMPLATES_STORAGE_KEY);
    } catch {}
  }
}

/**
 * Ensure all 8 starter templates are present and normalized when loading from storage
 */
function mergeWithInitialStarterTemplates(stored: StoreTemplateRecord[]): StoreTemplateRecord[] {
  const map = new Map<string, StoreTemplateRecord>();
  stored.forEach((t) => {
    if (t && t.id) {
      map.set(t.id, {
        ...t,
        customizationPermissions: {
          ...DEFAULT_TEMPLATE_PERMISSIONS,
          ...(t.customizationPermissions || {}),
        },
      });
    }
  });

  // Ensure any new starter templates from INITIAL_STORE_TEMPLATES are seeded if missing
  INITIAL_STORE_TEMPLATES.forEach((starter) => {
    if (!map.has(starter.id)) {
      map.set(starter.id, JSON.parse(JSON.stringify(starter)));
    }
  });

  return Array.from(map.values());
}

/**
 * Get all Master Templates (Admin managed) with localStorage / memory persistence
 */
export function getMasterTemplates(): StoreTemplateRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    if (!memoryMasterTemplates) {
      memoryMasterTemplates = JSON.parse(JSON.stringify(INITIAL_STORE_TEMPLATES));
    }
    return memoryMasterTemplates!;
  }
  try {
    const raw = localStorage.getItem(MASTER_TEMPLATES_STORAGE_KEY);
    if (!raw) {
      const initial = JSON.parse(JSON.stringify(INITIAL_STORE_TEMPLATES));
      localStorage.setItem(MASTER_TEMPLATES_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const merged = mergeWithInitialStarterTemplates(parsed);
      if (merged.length !== parsed.length) {
        localStorage.setItem(MASTER_TEMPLATES_STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    }
  } catch {}
  return JSON.parse(JSON.stringify(INITIAL_STORE_TEMPLATES));
}

/**
 * Find a Master Template by ID
 */
export function getTemplateById(templateId: string): StoreTemplateRecord | undefined {
  const all = getMasterTemplates();
  return all.find((t) => t.id === templateId) || all[0];
}

/**
 * Persist Master Templates
 */
export function saveMasterTemplates(templates: StoreTemplateRecord[]): void {
  memoryMasterTemplates = JSON.parse(JSON.stringify(templates));
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.setItem(MASTER_TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
  } catch (err) {
    console.error('Failed to save master templates:', err);
  }
}

/**
 * Get only templates authorized and visible for a Reseller in the Reseller Dashboard
 */
export function normalizePlanTier(rawPlan: any): ResellerPlanTier {
  const upper = String(rawPlan || 'PRO').toUpperCase();
  if (upper.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upper.includes('PRO')) return 'PRO';
  if (upper.includes('STARTER') || upper.includes('BASIC')) return 'STARTER';
  if (upper === 'FREE' || upper.includes('FREE')) return 'FREE';
  return 'PRO';
}

export function getAuthorizedTemplatesForReseller(
  resellerPlan: ResellerPlanTier = 'PRO',
  resellerUid?: string,
  categoryFilter: TemplateCategoryFilter | string = 'ALL'
): Array<StoreTemplateRecord & { isPlanEligible: boolean }> {
  const normalizedPlan = normalizePlanTier(resellerPlan);
  const all = getMasterTemplates();
  return all
    .filter((t) => {
      if (t.status !== 'PUBLISHED') return false;
      if (t.availability === 'DISABLED') return false;
      if (
        Array.isArray(t.allowedResellerUids) &&
        t.allowedResellerUids.length > 0 &&
        resellerUid &&
        !t.allowedResellerUids.includes(resellerUid)
      ) {
        return false;
      }
      if (categoryFilter && categoryFilter !== 'ALL') {
        const q = categoryFilter.toLowerCase();
        const matchPrimary = t.primaryCategory?.toLowerCase() === q;
        const matchCats = t.categories.some((c) => c.toLowerCase().includes(q));
        if (!matchPrimary && !matchCats) return false;
      }
      return true;
    })
    .map((t) => ({
      ...t,
      isPlanEligible:
        !Array.isArray(t.allowedPlans) ||
        t.allowedPlans.length === 0 ||
        t.allowedPlans.includes(normalizedPlan),
    }));
}

/**
 * Sanitize Custom CSS to prevent script injection or external imports
 */
export function sanitizeCustomCss(css: string | undefined): string {
  if (!css || typeof css !== 'string') return '';
  return css
    .replace(/<[^>]*>?/gm, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\s*\(\s*['"]?\s*data:text\/html[^)]*\)/gi, '')
    .trim()
    .slice(0, 4000);
}

/**
 * Super Admin creates a new Master Template (from blank, starter layout, or custom settings)
 */
export function createMasterTemplate(
  data: Partial<StoreTemplateRecord> & {
    name: string;
    nameBn?: string;
    slug: string;
    baseTemplateId?: string;
  },
  actorName = 'Super Admin'
): { ok: boolean; template?: StoreTemplateRecord; error?: string } {
  const current = getMasterTemplates();
  const cleanName = (data.name || '').trim();
  const cleanSlug = (data.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!cleanName || !cleanSlug) {
    return { ok: false, error: 'Template name and valid URL slug are required.' };
  }

  if (current.some((t) => t.slug === cleanSlug || (data.id && t.id === data.id))) {
    return { ok: false, error: 'A template with this slug or ID already exists.' };
  }

  const baseSource =
    current.find((t) => t.id === data.baseTemplateId) ||
    INITIAL_STORE_TEMPLATES.find((t) => t.id === data.baseTemplateId) ||
    INITIAL_STORE_TEMPLATES[0];

  const newId = data.id || `tmpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();

  const clonedDefaults: ResellerStoreThemeConfig = JSON.parse(
    JSON.stringify(data.defaultSettings || baseSource.defaultSettings)
  );
  clonedDefaults.templateId = newId;
  clonedDefaults.templateVersion = '1.0.0';

  const newRecord: StoreTemplateRecord = {
    id: newId,
    slug: cleanSlug,
    layoutArchitecture: data.layoutArchitecture || baseSource.layoutArchitecture || 'minimal',
    name: cleanName,
    nameBn: (data.nameBn || cleanName).trim(),
    tagline: data.tagline || baseSource.tagline || 'Custom storefront layout',
    taglineBn: data.taglineBn || baseSource.taglineBn || 'কাস্টম স্টোরফ্রন্ট লেআউট',
    description: data.description || baseSource.description || 'Admin created custom template',
    descriptionBn: data.descriptionBn || baseSource.descriptionBn || 'অ্যাডমিন কর্তৃক তৈরি কাস্টম থিম',
    bestSuitedForEn: data.bestSuitedForEn || baseSource.bestSuitedForEn || 'General merchandise',
    bestSuitedForBn: data.bestSuitedForBn || baseSource.bestSuitedForBn || 'সাধারণ পণ্য',
    categories: data.categories && data.categories.length > 0 ? data.categories : baseSource.categories,
    primaryCategory: data.primaryCategory || baseSource.primaryCategory || 'General Store',
    version: '1.0.0',
    status: data.status || 'DRAFT', // Newly created templates default to DRAFT
    availability: data.availability || 'ALL_RESELLERS',
    allowedPlans: data.allowedPlans || ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
    allowedResellerUids: data.allowedResellerUids || [],
    customizationPermissions: {
      ...DEFAULT_TEMPLATE_PERMISSIONS,
      ...(baseSource.customizationPermissions || {}),
      ...(data.customizationPermissions || {}),
    },
    createdAt: now,
    updatedAt: now,
    createdBy: actorName,
    updatedBy: actorName,
    changelog: [
      {
        version: '1.0.0',
        date: now.slice(0, 10),
        notes: 'Template created in Template Studio',
        author: actorName,
        snapshotSettings: JSON.parse(JSON.stringify(clonedDefaults)),
      },
    ],
    supportedCustomizations: JSON.parse(
      JSON.stringify(data.supportedCustomizations || baseSource.supportedCustomizations)
    ),
    defaultSettings: sanitizeThemeConfig(clonedDefaults, [baseSource]),
  };

  const updatedList = [newRecord, ...current];
  saveMasterTemplates(updatedList);
  return { ok: true, template: newRecord };
}

/**
 * Duplicate an existing Master Template independently
 */
export function duplicateMasterTemplate(
  sourceTemplateId: string,
  customName?: string,
  customSlug?: string,
  actorName = 'Super Admin'
): { ok: boolean; template?: StoreTemplateRecord; error?: string } {
  const current = getMasterTemplates();
  const source = current.find((t) => t.id === sourceTemplateId);
  if (!source) {
    return { ok: false, error: 'Source template not found.' };
  }

  const suffix = Math.random().toString(36).slice(2, 6);
  const name = customName?.trim() || `${source.name} (Copy)`;
  const slug =
    customSlug?.trim() ||
    `${source.slug}-copy-${suffix}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');

  return createMasterTemplate(
    {
      name,
      nameBn: `${source.nameBn} (কপি)`,
      slug,
      baseTemplateId: source.id,
      layoutArchitecture: source.layoutArchitecture,
      tagline: source.tagline,
      taglineBn: source.taglineBn,
      description: source.description,
      descriptionBn: source.descriptionBn,
      bestSuitedForEn: source.bestSuitedForEn,
      bestSuitedForBn: source.bestSuitedForBn,
      categories: [...source.categories],
      primaryCategory: source.primaryCategory,
      status: 'DRAFT',
      availability: source.availability,
      allowedPlans: [...source.allowedPlans],
      customizationPermissions: {
        ...DEFAULT_TEMPLATE_PERMISSIONS,
        ...(source.customizationPermissions || {}),
      },
      supportedCustomizations: JSON.parse(JSON.stringify(source.supportedCustomizations)),
      defaultSettings: JSON.parse(JSON.stringify(source.defaultSettings)),
    },
    actorName
  );
}

/**
 * Import a validated JSON template configuration
 */
export function importMasterTemplateJson(
  rawJson: string,
  actorName = 'Super Admin'
): { ok: boolean; template?: StoreTemplateRecord; error?: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON structure.' };
    }
    const name = String(parsed.name || '').trim();
    if (!name) {
      return { ok: false, error: 'Imported template JSON must include a valid "name" field.' };
    }
    const slug =
      String(parsed.slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') +
      '-' +
      Math.random().toString(36).slice(2, 5);

    return createMasterTemplate(
      {
        name,
        nameBn: String(parsed.nameBn || name),
        slug,
        layoutArchitecture: parsed.layoutArchitecture || 'minimal',
        tagline: parsed.tagline,
        description: parsed.description,
        categories: Array.isArray(parsed.categories) ? parsed.categories : ['General Store'],
        primaryCategory: parsed.primaryCategory || 'General Store',
        status: 'DRAFT',
        allowedPlans: Array.isArray(parsed.allowedPlans)
          ? parsed.allowedPlans
          : ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'],
        customizationPermissions: parsed.customizationPermissions,
        defaultSettings: parsed.defaultSettings,
      },
      actorName
    );
  } catch (err: any) {
    return { ok: false, error: 'Invalid JSON syntax: ' + (err?.message || 'Parse failed') };
  }
}

/**
 * Super Admin updates a Master Template (never overwrites existing reseller tenant customizations)
 */
export function updateMasterTemplate(
  templateId: string,
  updates: Partial<StoreTemplateRecord> & { changelogNote?: string },
  actorName = 'Super Admin'
): { ok: boolean; template?: StoreTemplateRecord; error?: string } {
  const current = getMasterTemplates();
  const idx = current.findIndex((t) => t.id === templateId);
  if (idx === -1) return { ok: false, template: undefined, error: 'Template not found' };

  const prev = current[idx];
  const now = new Date().toISOString();
  const changelog: TemplateVersionSnapshot[] = [...(prev.changelog || [])];

  const nextSettings = updates.defaultSettings
    ? sanitizeThemeConfig(updates.defaultSettings, current)
    : prev.defaultSettings;

  if (updates.version && updates.version !== prev.version) {
    // Ensure the previous version entry in changelog retains its snapshotSettings
    const prevEntryIdx = changelog.findIndex((c) => c.version === prev.version);
    if (prevEntryIdx > -1 && !changelog[prevEntryIdx].snapshotSettings) {
      changelog[prevEntryIdx] = {
        ...changelog[prevEntryIdx],
        snapshotSettings: JSON.parse(JSON.stringify(prev.defaultSettings)),
      };
    }
    changelog.unshift({
      version: updates.version,
      date: now.slice(0, 10),
      notes: updates.changelogNote || updates.description || 'Version updated in Template Studio',
      author: actorName,
      snapshotSettings: JSON.parse(JSON.stringify(nextSettings)),
    });
  }

  const updatedRecord: StoreTemplateRecord = {
    ...prev,
    ...updates,
    id: prev.id,
    defaultSettings: {
      ...nextSettings,
      templateId: prev.id,
      templateVersion: updates.version || prev.version,
    },
    customizationPermissions: {
      ...DEFAULT_TEMPLATE_PERMISSIONS,
      ...(prev.customizationPermissions || {}),
      ...(updates.customizationPermissions || {}),
    },
    updatedAt: now,
    updatedBy: actorName,
    changelog,
  };

  current[idx] = updatedRecord;
  saveMasterTemplates(current);
  return { ok: true, template: updatedRecord };
}

/**
 * Restore a Master Template to a previous version snapshot
 */
export function restoreMasterTemplateVersion(
  templateId: string,
  targetVersion: string,
  actorName = 'Super Admin'
): { ok: boolean; template?: StoreTemplateRecord; error?: string } {
  const current = getMasterTemplates();
  const idx = current.findIndex((t) => t.id === templateId);
  if (idx === -1) return { ok: false, error: 'Template not found.' };

  const tmpl = current[idx];
  const entry = tmpl.changelog.find((c) => c.version === targetVersion);
  if (!entry) {
    return { ok: false, error: `Version ${targetVersion} not found in changelog.` };
  }

  const initialSeed = INITIAL_STORE_TEMPLATES.find((t) => t.id === templateId);
  const restoredSettings = entry.snapshotSettings
    ? JSON.parse(JSON.stringify(entry.snapshotSettings))
    : initialSeed
    ? JSON.parse(JSON.stringify(initialSeed.defaultSettings))
    : tmpl.defaultSettings;

  const parts = tmpl.version.split('.').map((n) => parseInt(n, 10) || 0);
  const nextVer = `${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;

  return updateMasterTemplate(
    templateId,
    {
      version: nextVer,
      defaultSettings: restoredSettings,
      changelogNote: `Restored configuration from v${targetVersion}`,
    },
    actorName
  );
}

/**
 * Publish / Unpublish Master Template
 */
export function toggleMasterTemplatePublish(templateId: string, publish: boolean): boolean {
  const current = getMasterTemplates();
  const t = current.find((item) => item.id === templateId);
  if (!t) return false;
  t.status = publish ? 'PUBLISHED' : 'DRAFT';
  t.updatedAt = new Date().toISOString();
  saveMasterTemplates(current);
  return true;
}

/**
 * Safely archive a master template
 */
export function archiveMasterTemplate(templateId: string, activeStoreCount = 0): { ok: boolean; error?: string } {
  if (activeStoreCount > 0) {
    return {
      ok: false,
      error: `Cannot archive template: It is actively in use by ${activeStoreCount} store(s). Please migrate those stores first.`,
    };
  }
  const current = getMasterTemplates();
  const t = current.find((item) => item.id === templateId);
  if (!t) return { ok: false, error: 'Template not found' };
  t.status = 'ARCHIVED';
  t.availability = 'DISABLED';
  t.updatedAt = new Date().toISOString();
  saveMasterTemplates(current);
  return { ok: true };
}

/**
 * Enforce Super Admin Customization Permissions on a Reseller's edited config
 */
export function enforceResellerPermissionsOnConfig(
  proposedConfig: ResellerStoreThemeConfig,
  baseConfig: ResellerStoreThemeConfig,
  template?: StoreTemplateRecord
): ResellerStoreThemeConfig {
  const perms: TemplateCustomizationPermissions = {
    ...DEFAULT_TEMPLATE_PERMISSIONS,
    ...(template?.customizationPermissions || {}),
  };

  const result: ResellerStoreThemeConfig = JSON.parse(JSON.stringify(proposedConfig));

  if (!perms.allowLogoEdit) {
    result.branding.logoUrl = baseConfig.branding.logoUrl;
    result.branding.faviconUrl = baseConfig.branding.faviconUrl;
  }
  if (!perms.allowStoreNameEdit) {
    result.branding.storeName = baseConfig.branding.storeName;
    result.branding.storeNameBn = baseConfig.branding.storeNameBn;
    result.branding.tagline = baseConfig.branding.tagline;
    result.branding.taglineBn = baseConfig.branding.taglineBn;
  }
  if (!perms.allowBrandColorsEdit) {
    result.colors = JSON.parse(JSON.stringify(baseConfig.colors));
  }
  if (!perms.allowTypographyEdit) {
    result.typography = JSON.parse(JSON.stringify(baseConfig.typography));
  }
  if (!perms.allowHeaderLayoutEdit) {
    result.header.style = baseConfig.header.style;
  }
  if (!perms.allowHeroContentEdit) {
    result.hero = JSON.parse(JSON.stringify(baseConfig.hero));
  }
  if (!perms.allowHomepageSectionsEdit) {
    result.sections.visibility = JSON.parse(JSON.stringify(baseConfig.sections.visibility));
    result.campaignBanners = baseConfig.campaignBanners
      ? JSON.parse(JSON.stringify(baseConfig.campaignBanners))
      : undefined;
    result.brandStory = baseConfig.brandStory
      ? JSON.parse(JSON.stringify(baseConfig.brandStory))
      : undefined;
  }
  if (!perms.allowSectionReorder) {
    result.sections.order = [...baseConfig.sections.order];
  }
  if (!perms.allowProductCardStyleEdit) {
    result.productGrid = JSON.parse(JSON.stringify(baseConfig.productGrid));
  }
  if (!perms.allowFooterLayoutEdit) {
    result.footer.style = baseConfig.footer.style;
  }
  if (!perms.allowCustomCssEdit && result.designTokens) {
    result.designTokens.customCss = baseConfig.designTokens?.customCss || '';
  }

  return result;
}

/**
 * Internal helper to read raw reseller store theme bundle
 */
function readResellerThemeBundle(storeId: string, storeNameFallback = 'Dhaka Style Studio') {
  const templates = getMasterTemplates();
  const defaultMaster = templates.find((t) => t.status === 'PUBLISHED') || templates[0];

  const defaultTheme: ResellerStoreThemeConfig = {
    ...JSON.parse(JSON.stringify(defaultMaster.defaultSettings)),
    branding: {
      ...defaultMaster.defaultSettings.branding,
      storeName: storeNameFallback,
    },
  };

  if (!storeId) {
    return {
      activeConfig: defaultTheme,
      draftConfig: defaultTheme,
      savedByTemplateId: { [defaultTheme.templateId]: defaultTheme },
      versionHistory: [] as Array<{
        version: string;
        publishedAt: string;
        templateId: string;
        notes?: string;
        config: ResellerStoreThemeConfig;
      }>,
    };
  }

  if (typeof window === 'undefined' || !window.localStorage) {
    if (!memoryResellerStoreThemes[storeId]) {
      memoryResellerStoreThemes[storeId] = {
        activeConfig: defaultTheme,
        draftConfig: defaultTheme,
        savedByTemplateId: { [defaultTheme.templateId]: defaultTheme },
        versionHistory: [],
      };
    }
    return memoryResellerStoreThemes[storeId];
  }

  try {
    const raw = localStorage.getItem(`${RESELLER_THEME_STORAGE_PREFIX}${storeId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      const active = sanitizeThemeConfig(parsed.activeConfig || defaultTheme, templates);
      const draft = sanitizeThemeConfig(parsed.draftConfig || active, templates);
      return {
        activeConfig: active,
        draftConfig: draft,
        savedByTemplateId: parsed.savedByTemplateId || { [active.templateId]: active },
        versionHistory: Array.isArray(parsed.versionHistory) ? parsed.versionHistory : [],
      };
    }
  } catch {}

  return {
    activeConfig: defaultTheme,
    draftConfig: defaultTheme,
    savedByTemplateId: { [defaultTheme.templateId]: defaultTheme },
    versionHistory: [],
  };
}

function writeResellerThemeBundle(
  storeId: string,
  bundle: {
    activeConfig: ResellerStoreThemeConfig;
    draftConfig: ResellerStoreThemeConfig;
    savedByTemplateId: Record<string, ResellerStoreThemeConfig>;
    versionHistory: Array<{
      version: string;
      publishedAt: string;
      templateId: string;
      notes?: string;
      config: ResellerStoreThemeConfig;
    }>;
  }
) {
  if (!storeId) return;
  memoryResellerStoreThemes[storeId] = JSON.parse(JSON.stringify(bundle));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(`${RESELLER_THEME_STORAGE_PREFIX}${storeId}`, JSON.stringify(bundle));
    } catch (err) {
      console.error('Failed to persist reseller theme bundle:', err);
    }
  }
}

/**
 * Get Reseller Theme Configuration (Active, Draft, Saved Per-Template Map, and Version History) strictly isolated by storeId
 */
export function getResellerStoreTheme(
  storeId: string,
  _resellerPlan: ResellerPlanTier = 'PRO',
  storeNameFallback = 'Dhaka Style Studio'
): {
  activeConfig: ResellerStoreThemeConfig;
  draftConfig: ResellerStoreThemeConfig;
  savedByTemplateId: Record<string, ResellerStoreThemeConfig>;
  versionHistory: Array<{
    version: string;
    publishedAt: string;
    templateId: string;
    notes?: string;
    config: ResellerStoreThemeConfig;
  }>;
} {
  return readResellerThemeBundle(storeId, storeNameFallback);
}

/**
 * Save Reseller Draft Theme (Changes in preview before publishing, enforcing Super Admin permissions)
 */
export function saveResellerDraftTheme(storeId: string, draftConfig: ResellerStoreThemeConfig): void {
  if (!storeId) return;
  const templates = getMasterTemplates();
  const master = templates.find((t) => t.id === draftConfig.templateId) || templates[0];
  const existing = readResellerThemeBundle(storeId);

  const baseForPerms =
    existing.savedByTemplateId[draftConfig.templateId] ||
    existing.activeConfig ||
    master.defaultSettings;

  const permittedDraft = enforceResellerPermissionsOnConfig(draftConfig, baseForPerms, master);
  const sanitizedDraft = sanitizeThemeConfig(
    {
      ...permittedDraft,
      draftUpdatedDate: new Date().toISOString(),
    },
    templates
  );

  writeResellerThemeBundle(storeId, {
    activeConfig: existing.activeConfig,
    draftConfig: sanitizedDraft,
    savedByTemplateId: {
      ...existing.savedByTemplateId,
      [sanitizedDraft.templateId]: sanitizedDraft,
    },
    versionHistory: existing.versionHistory,
  });
}

/**
 * Publish Reseller Store Theme (Makes draft live and records version history snapshot)
 */
export function publishResellerStoreTheme(
  storeId: string,
  publishedConfig: ResellerStoreThemeConfig,
  notes = 'Published storefront customization'
): { ok: boolean; config: ResellerStoreThemeConfig; error?: string } {
  if (!storeId) {
    return { ok: false, config: publishedConfig, error: 'Invalid store context.' };
  }
  try {
    const templates = getMasterTemplates();
    const master = templates.find((t) => t.id === publishedConfig.templateId) || templates[0];
    const existing = readResellerThemeBundle(storeId);

    const baseForPerms =
      existing.savedByTemplateId[publishedConfig.templateId] ||
      existing.activeConfig ||
      master.defaultSettings;

    const permitted = enforceResellerPermissionsOnConfig(publishedConfig, baseForPerms, master);
    const now = new Date().toISOString();
    const liveConfig: ResellerStoreThemeConfig = sanitizeThemeConfig(
      {
        ...permitted,
        isPublished: true,
        lastPublishedAt: now,
        draftUpdatedDate: now,
      },
      templates
    );

    const nextHistory = [
      {
        version: `v${existing.versionHistory.length + 1}.0 (${liveConfig.templateId})`,
        publishedAt: now,
        templateId: liveConfig.templateId,
        notes,
        config: JSON.parse(JSON.stringify(liveConfig)),
      },
      ...existing.versionHistory,
    ].slice(0, 20);

    writeResellerThemeBundle(storeId, {
      activeConfig: liveConfig,
      draftConfig: liveConfig,
      savedByTemplateId: {
        ...existing.savedByTemplateId,
        [liveConfig.templateId]: liveConfig,
      },
      versionHistory: nextHistory,
    });
    return { ok: true, config: liveConfig };
  } catch (err: any) {
    return { ok: false, config: publishedConfig, error: err?.message || 'Storage error' };
  }
}

/**
 * Restore a previous Reseller Storefront Theme version from history
 */
export function restoreResellerThemeVersion(
  storeId: string,
  versionLabel: string
): { ok: boolean; config?: ResellerStoreThemeConfig; error?: string } {
  const existing = readResellerThemeBundle(storeId);
  const entry = existing.versionHistory.find((v: { version: string; config: ResellerStoreThemeConfig }) => v.version === versionLabel);
  if (!entry) {
    return { ok: false, error: 'Selected version snapshot was not found.' };
  }
  return publishResellerStoreTheme(
    storeId,
    entry.config,
    `Rolled back to ${versionLabel}`
  );
}

/**
 * Reset Reseller Customizations back to Template Defaults (preserving store name & logo)
 */
export function resetResellerThemeToDefaults(
  storeId: string,
  templateId: string,
  storeName?: string
): ResellerStoreThemeConfig {
  const templates = getMasterTemplates();
  const master = templates.find((t) => t.id === templateId) || templates[0];
  const existing = readResellerThemeBundle(storeId);
  const fresh: ResellerStoreThemeConfig = {
    ...JSON.parse(JSON.stringify(master.defaultSettings)),
    branding: {
      ...master.defaultSettings.branding,
      storeName:
        storeName ||
        existing.activeConfig?.branding?.storeName ||
        master.defaultSettings.branding.storeName,
      logoUrl:
        existing.activeConfig?.branding?.logoUrl || master.defaultSettings.branding.logoUrl,
    },
    isPublished: true,
    lastPublishedAt: new Date().toISOString(),
  };
  publishResellerStoreTheme(storeId, fresh, `Reset to ${master.name} defaults`);
  return fresh;
}

/**
 * Apply / Select a Master Template for a Reseller's Store
 * - Preserves previous template's customization in `savedByTemplateId`
 * - Restores existing customization if reseller previously configured `templateId`
 * - Migrates store branding & social links cleanly without affecting products or orders
 */
export function applyTemplateToResellerStore(
  storeId: string,
  templateId: string,
  resellerPlan: ResellerPlanTier = 'PRO',
  currentConfig?: ResellerStoreThemeConfig
): { ok: boolean; newConfig?: ResellerStoreThemeConfig; warnings: string[]; error?: string } {
  const normalizedPlan = normalizePlanTier(resellerPlan);
  const templates = getMasterTemplates();
  const targetTemplate = templates.find((t) => t.id === templateId);

  if (!targetTemplate) {
    return { ok: false, warnings: [], error: 'The selected template does not exist.' };
  }

  if (targetTemplate.status !== 'PUBLISHED') {
    return { ok: false, warnings: [], error: 'This template is currently in Draft/Archived status and unavailable.' };
  }

  if (
    targetTemplate.availability === 'DISABLED' ||
    (targetTemplate.allowedPlans && !targetTemplate.allowedPlans.includes(normalizedPlan))
  ) {
    return {
      ok: false,
      warnings: [],
      error: `This template requires a ${targetTemplate.allowedPlans.join(' or ')} plan. Your current plan is ${normalizedPlan}.`,
    };
  }

  const warnings: string[] = [];
  const bundle = readResellerThemeBundle(storeId);
  const sourceBranding = currentConfig?.branding || bundle.draftConfig?.branding || bundle.activeConfig?.branding;
  const sourceSocial = currentConfig?.socialLinks || bundle.draftConfig?.socialLinks || bundle.activeConfig?.socialLinks;

  // Save current draft into savedByTemplateId before switching so work is never lost
  if (bundle.draftConfig?.templateId) {
    bundle.savedByTemplateId[bundle.draftConfig.templateId] = JSON.parse(
      JSON.stringify(bundle.draftConfig)
    );
  }

  // If the reseller previously customized this target template, restore their saved config!
  const previouslySavedForTarget = bundle.savedByTemplateId[targetTemplate.id];
  const baseDefaults: ResellerStoreThemeConfig = previouslySavedForTarget
    ? JSON.parse(JSON.stringify(previouslySavedForTarget))
    : JSON.parse(JSON.stringify(targetTemplate.defaultSettings));

  if (previouslySavedForTarget) {
    warnings.push(
      `Restored your previous customizations for "${targetTemplate.name}".`
    );
  }

  const newConfig: ResellerStoreThemeConfig = {
    ...baseDefaults,
    templateId: targetTemplate.id,
    templateVersion: baseDefaults.templateVersion || targetTemplate.version,
    isPublished: false, // Remains draft until reseller previews and clicks Publish
    branding: {
      ...baseDefaults.branding,
      storeName: sourceBranding?.storeName || baseDefaults.branding.storeName,
      storeNameBn: sourceBranding?.storeNameBn || baseDefaults.branding.storeNameBn,
      tagline: sourceBranding?.tagline || baseDefaults.branding.tagline,
      taglineBn: sourceBranding?.taglineBn || baseDefaults.branding.taglineBn,
      logoUrl: sourceBranding?.logoUrl || baseDefaults.branding.logoUrl,
    },
    socialLinks: {
      ...baseDefaults.socialLinks,
      ...(sourceSocial || {}),
    },
  };

  bundle.draftConfig = sanitizeThemeConfig(newConfig, templates);
  bundle.savedByTemplateId[targetTemplate.id] = bundle.draftConfig;
  writeResellerThemeBundle(storeId, bundle);

  return { ok: true, newConfig: bundle.draftConfig, warnings };
}

/**
 * Upgrade a Reseller's assigned template to the latest Master Template version explicitly
 * (Only runs when reseller clicks "Upgrade Template Version", preserving branding & copy)
 */
export function upgradeResellerTemplateVersion(
  storeId: string,
  templateId: string
): { ok: boolean; upgradedConfig?: ResellerStoreThemeConfig; error?: string } {
  const templates = getMasterTemplates();
  const master = templates.find((t) => t.id === templateId);
  if (!master) return { ok: false, error: 'Master template not found.' };

  const bundle = readResellerThemeBundle(storeId);
  const current = bundle.draftConfig;

  const upgraded: ResellerStoreThemeConfig = sanitizeThemeConfig(
    {
      ...JSON.parse(JSON.stringify(master.defaultSettings)),
      templateId: master.id,
      templateVersion: master.version,
      branding: {
        ...master.defaultSettings.branding,
        ...current.branding,
      },
      colors: {
        ...master.defaultSettings.colors,
        ...current.colors,
      },
      hero: {
        ...master.defaultSettings.hero,
        headline: current.hero.headline || master.defaultSettings.hero.headline,
        headlineBn: current.hero.headlineBn || master.defaultSettings.hero.headlineBn,
        subheadline: current.hero.subheadline || master.defaultSettings.hero.subheadline,
        subheadlineBn: current.hero.subheadlineBn || master.defaultSettings.hero.subheadlineBn,
        ctaText: current.hero.ctaText || master.defaultSettings.hero.ctaText,
        ctaTextBn: current.hero.ctaTextBn || master.defaultSettings.hero.ctaTextBn,
      },
      socialLinks: {
        ...master.defaultSettings.socialLinks,
        ...current.socialLinks,
      },
    },
    templates
  );

  saveResellerDraftTheme(storeId, upgraded);
  return { ok: true, upgradedConfig: upgraded };
}

/**
 * Validate and Sanitize Hex Colors, HTML, & Code Injection
 */
export function sanitizeThemeConfig(
  config: ResellerStoreThemeConfig,
  templates: StoreTemplateRecord[] = INITIAL_STORE_TEMPLATES
): ResellerStoreThemeConfig {
  const hexPattern = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

  const safeColor = (c: string | undefined, fallback: string) => {
    if (!c || typeof c !== 'string') return fallback;
    const trimmed = c.trim();
    return hexPattern.test(trimmed) ? trimmed : fallback;
  };

  const stripHtml = (s: string | undefined, maxLen = 200) => {
    if (!s || typeof s !== 'string') return '';
    return s
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<[^>]*>?/gm, '')
      .trim()
      .slice(0, maxLen);
  };

  const template = templates.find((t) => t.id === config?.templateId) || templates[0];
  const defaults = template.defaultSettings;

  return {
    ...defaults,
    ...config,
    branding: {
      storeName: stripHtml(config?.branding?.storeName || defaults.branding.storeName, 60),
      storeNameBn: stripHtml(config?.branding?.storeNameBn || defaults.branding.storeNameBn, 60),
      tagline: stripHtml(config?.branding?.tagline || defaults.branding.tagline, 120),
      taglineBn: stripHtml(config?.branding?.taglineBn || defaults.branding.taglineBn, 120),
      logoUrl: config?.branding?.logoUrl || defaults.branding.logoUrl,
      faviconUrl: config?.branding?.faviconUrl || defaults.branding.faviconUrl,
    },
    colors: {
      primary: safeColor(config?.colors?.primary, defaults.colors.primary),
      secondary: safeColor(config?.colors?.secondary, defaults.colors.secondary),
      accent: safeColor(config?.colors?.accent, defaults.colors.accent),
      background: safeColor(config?.colors?.background, defaults.colors.background),
      surface: safeColor(config?.colors?.surface, defaults.colors.surface),
      text: safeColor(config?.colors?.text, defaults.colors.text),
      mutedText: safeColor(config?.colors?.mutedText, defaults.colors.mutedText),
      border: safeColor(config?.colors?.border, defaults.colors.border),
    },
    header: {
      ...defaults.header,
      ...(config?.header || {}),
      announcementText: stripHtml(config?.header?.announcementText ?? defaults.header.announcementText, 160),
      announcementTextBn: stripHtml(config?.header?.announcementTextBn ?? defaults.header.announcementTextBn, 160),
      announcementBgColor: safeColor(config?.header?.announcementBgColor, defaults.header.announcementBgColor || defaults.colors.primary),
      announcementTextColor: safeColor(config?.header?.announcementTextColor, defaults.header.announcementTextColor || '#ffffff'),
    },
    hero: {
      ...defaults.hero,
      ...(config?.hero || {}),
      headline: stripHtml(config?.hero?.headline ?? defaults.hero.headline, 120),
      headlineBn: stripHtml(config?.hero?.headlineBn ?? defaults.hero.headlineBn, 120),
      subheadline: stripHtml(config?.hero?.subheadline ?? defaults.hero.subheadline, 260),
      subheadlineBn: stripHtml(config?.hero?.subheadlineBn ?? defaults.hero.subheadlineBn, 260),
      ctaText: stripHtml(config?.hero?.ctaText ?? defaults.hero.ctaText, 45),
      ctaTextBn: stripHtml(config?.hero?.ctaTextBn ?? defaults.hero.ctaTextBn, 45),
      badgeText: stripHtml(config?.hero?.badgeText ?? defaults.hero.badgeText, 60),
      badgeTextBn: stripHtml(config?.hero?.badgeTextBn ?? defaults.hero.badgeTextBn, 60),
    },
    designTokens: {
      contentWidth: config?.designTokens?.contentWidth || defaults.designTokens?.contentWidth || 'standard',
      borderRadius: config?.designTokens?.borderRadius || defaults.designTokens?.borderRadius || 'xl',
      buttonStyle: config?.designTokens?.buttonStyle || defaults.designTokens?.buttonStyle || 'solid',
      cardShadow: config?.designTokens?.cardShadow || defaults.designTokens?.cardShadow || 'sm',
      sectionSpacing: config?.designTokens?.sectionSpacing || defaults.designTokens?.sectionSpacing || 'normal',
      customCss: sanitizeCustomCss(config?.designTokens?.customCss),
    },
  };
}

/**
 * Calculate how many stores are actively using each template
 */
export function calculateTemplateUsageStats(
  templates: StoreTemplateRecord[],
  storesList: Array<{ id: string; themeTemplateId?: string }>
): Record<string, { storeCount: number; percentage: number }> {
  const counts: Record<string, number> = {};
  templates.forEach((t) => {
    counts[t.id] = 0;
  });

  let totalMapped = 0;
  storesList.forEach((st) => {
    const tId = st.themeTemplateId && counts[st.themeTemplateId] !== undefined ? st.themeTemplateId : 'tmpl_minimal';
    counts[tId] = (counts[tId] || 0) + 1;
    totalMapped += 1;
  });

  const result: Record<string, { storeCount: number; percentage: number }> = {};
  templates.forEach((t) => {
    const count = counts[t.id] || 0;
    result[t.id] = {
      storeCount: count,
      percentage: totalMapped > 0 ? Math.round((count / totalMapped) * 100) : 0,
    };
  });

  return result;
}
