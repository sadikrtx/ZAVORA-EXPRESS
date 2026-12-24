import React, { useState, useEffect, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  Layers,
  Palette,
  Image as ImageIcon,
  Menu,
  Smartphone,
  Footprints,
  Copy,
  Wand2,
  Home,
  Pointer,
  Shapes,
  ChevronRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  CheckCircle2,
  Lock,
  Layout,
  SwatchBook,
  Upload,
  Trash2,
  Sparkles,
  Globe,
  Monitor,
  Tablet,
  Search,
  ShoppingCart,
  Heart,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Star,
} from 'lucide-react';
import {
  LanguageCode,
  ThemeDesignModuleKey,
  ResellerThemeDesignSettings,
  DEFAULT_RESELLER_THEME_DESIGN_SETTINGS,
  sanitizeResellerThemeDesignSettings,
} from '../utils/businessRules';
import {
  StudioSectionKey,
  STUDIO_FONT_FAMILIES,
  DesignOptionItem,
  StoreDesignConfig,
  GlobalDesignOptionLibrary,
  loadLocalGlobalDesignLibrary,
  getStoreThemeStudioRecord,
  saveStoreThemeDraft,
  publishStoreThemeChanges,
  isPlanAllowedForOption,
  StudioFontPreset,
  StudioHeadingWeight,
  StudioButtonShape,
  StudioButtonStyle,
  QUICK_BRAND_COLOR_PRESETS,
  QuickBrandColorPreset,
  isValidHexColor,
  getContrastRating,
  sanitizeSubdomainSlug,
} from '../utils/themeDesignStudio';
import {
  DesignOptionMiniPreview,
  StorefrontDynamicRenderer,
} from './StorefrontDynamicRenderer';
import { ResellerLandingPageTemplateStudio } from './ResellerLandingPageTemplateStudio';
import {
  StoreTemplateRecord,
  getAuthorizedTemplatesForReseller,
  getResellerStoreTheme,
  applyTemplateToResellerStore,
  publishResellerStoreTheme,
} from '../utils/themeTemplates';
import { TemplateArchitectureMiniature } from './storefront-templates/TemplateArchitectureMiniature';
import { StorefrontTemplateEngine } from './storefront-templates/StorefrontTemplateEngine';

interface ResellerThemeDesignViewProps {
  lang: LanguageCode;
  token?: string;
  apiBasePrefix?: string;
  storeSlug?: string;
  store?: {
    id?: string | number;
    slug?: string;
    name?: string;
    nameBn?: string | null;
    tagline?: string | null;
    logoUrl?: string | null;
    contactPhone?: string | null;
    whatsappNumber?: string | null;
    contactEmail?: string | null;
    address?: string | null;
    planTier?: string;
    themeStudioRecord?: any;
  };
  resellerId?: string;
  resellerPlan?: string;
  products?: any[];
  permissions: Record<ThemeDesignModuleKey, boolean>;
  initialSettings?: ResellerThemeDesignSettings;
  onPreviewStorefront: () => void;
  onSaveModuleSettings: (
    moduleKey: ThemeDesignModuleKey,
    moduleData: any
  ) => Promise<{ ok: boolean; error?: string }>;
}

interface CardItemConfig {
  key: ThemeDesignModuleKey;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  accentColor: string;
}

const SECTION_1_CARDS: CardItemConfig[] = [
  {
    key: 'theme',
    title: 'Theme (8 Templates)',
    titleBn: 'থিম (৮টি রেডি টেমপ্লেট)',
    subtitle: 'Browse & apply all 8 storefront templates',
    subtitleBn: '৮টি প্রফেশনাল স্টোরফ্রন্ট টেমপ্লেট দেখুন ও সিলেক্ট করুন',
    icon: Layers,
    accentColor: '#8B5CF6',
  },
  {
    key: 'colors',
    title: 'Colors',
    titleBn: 'কালারস ও প্যালেট',
    subtitle: 'Website & brand color palette studio',
    subtitleBn: 'ওয়েবসাইটের প্রাইমারি, সেকেন্ডারি, হেডার ও বাটন কালার সাজান',
    icon: Palette,
    accentColor: '#8B5CF6',
  },
  {
    key: 'branding',
    title: 'Branding',
    titleBn: 'ব্র্যান্ডিং ও লোগো',
    subtitle: 'Store name, logo upload, tagline & info',
    subtitleBn: 'স্টোরের নাম, লোগো আপলোড, ট্যাগলাইন ও যোগাযোগের তথ্য',
    icon: ImageIcon,
    accentColor: '#8B5CF6',
  },
];

const SECTION_2_CARDS: CardItemConfig[] = [
  {
    key: 'navigation',
    title: 'Navigation',
    titleBn: 'নেভিগেশন ও হেডার',
    subtitle: '7-Step header styles, nav tabs & header colors',
    subtitleBn: 'হেডার ডিজাইন, নেভ ট্যাব, বাটন ও হেডার কালার কাস্টমাইজ করুন',
    icon: Menu,
    accentColor: '#3B82F6',
  },
  {
    key: 'mobile_nav',
    title: 'Mobile Nav',
    titleBn: 'মোবাইল নেভিগেশন',
    subtitle: 'Bottom navigation bar tabs & quick actions',
    subtitleBn: 'মোবাইল বটম নেভিগেশন বার, ট্যাব ও হোয়াটসঅ্যাপ বাটন সেটিংস',
    icon: Smartphone,
    accentColor: '#3B82F6',
  },
  {
    key: 'footer',
    title: 'Footer',
    titleBn: 'ফুটার ডিজাইন',
    subtitle: '7-Step footer styles, links, badges & colors',
    subtitleBn: 'ফুটার স্টাইল নির্বাচন, সোশ্যাল লিংক, পেমেন্ট ব্যাজ ও লাইভ প্রিভিউ',
    icon: Footprints,
    accentColor: '#3B82F6',
  },
  {
    key: 'cards',
    title: 'Cards',
    titleBn: 'প্রোডাক্ট কার্ড ভিউ',
    subtitle: '7-Step product card styles & aspect ratio',
    subtitleBn: 'প্রোডাক্ট কার্ড ডিজাইন স্টাইল, ছবির সাইজ ও অর্ডার বাটন ভিউ',
    icon: Copy,
    accentColor: '#3B82F6',
  },
];

const SECTION_3_CARDS: CardItemConfig[] = [
  {
    key: 'hero_banner',
    title: 'Hero Banner',
    titleBn: 'হিরো ব্যানার',
    subtitle: '7-Step hero layouts, banner upload & CTA',
    subtitleBn: 'হিরো ব্যানার স্টাইল, ছবি আপলোড, শিরোনাম ও বাটন সেটিংস',
    icon: Wand2,
    accentColor: '#EC4899',
  },
  {
    key: 'homepage_layout',
    title: 'Homepage Layout',
    titleBn: 'হোমপেজ লেআউট',
    subtitle: 'Sections order, visibility & grid columns',
    subtitleBn: 'হোমপেজের সেকশন সাজানো, শো/হাইড এবং প্রোডাক্ট গ্রিড কলাম',
    icon: Home,
    accentColor: '#EC4899',
  },
  {
    key: 'buttons',
    title: 'Buttons',
    titleBn: 'বাটনস ও ফন্ট স্টাইল',
    subtitle: 'CTA button shapes, colors & typography',
    subtitleBn: 'অর্ডার বাটনের শেপ, শ্যাডো স্টাইল, বাটন টেক্সট ও ফন্ট নির্বাচন',
    icon: Pointer,
    accentColor: '#EC4899',
  },
  {
    key: 'categories',
    title: 'Categories',
    titleBn: 'ক্যাটাগরিজ স্টাইল',
    subtitle: '7-Step category layouts, icons & counts',
    subtitleBn: 'ক্যাটাগরি প্রদর্শনের ৭টি স্টাইল, আইকন ও প্রোডাক্ট কাউন্ট ব্যাজ',
    icon: Shapes,
    accentColor: '#EC4899',
  },
];

const ALL_MODULE_CARDS: CardItemConfig[] = [
  ...SECTION_1_CARDS,
  ...SECTION_2_CARDS,
  ...SECTION_3_CARDS,
];

const DEFAULT_HOMEPAGE_SECTIONS: Array<{ id: string; labelEn: string; labelBn: string }> = [
  { id: 'announcement', labelEn: 'Top Announcement Ribbon', labelBn: 'টপ অ্যানাউন্সমেন্ট বার' },
  { id: 'header', labelEn: 'Header & Navigation Bar', labelBn: 'স্টোর হেডার ও নেভিগেশন' },
  { id: 'hero', labelEn: 'Main Hero Banner Showcase', labelBn: 'মেইন হিরো ব্যানার সেকশন' },
  { id: 'categories', labelEn: 'Category Navigation Strip', labelBn: 'ক্যাটাগরি নেভিগেশন বার' },
  { id: 'featured', labelEn: 'Featured Products Grid', labelBn: 'ফিচার্ড প্রোডাক্ট গ্রিড' },
  { id: 'campaigns', labelEn: 'Flash Sale & Promotional Banner', labelBn: 'ফ্ল্যাশ সেল ও প্রমোশনাল ব্যানার' },
  { id: 'trust', labelEn: 'Delivery & Authenticity Highlights', labelBn: 'ডেলিভারি ও ট্রাস্ট ব্যাজ সেকশন' },
  { id: 'footer', labelEn: 'Storefront Footer', labelBn: 'স্টোরফ্রন্ট ফুটার' },
];

export const ResellerThemeDesignView: React.FC<ResellerThemeDesignViewProps> = ({
  lang,
  token,
  apiBasePrefix = '/api/reseller',
  storeSlug,
  store,
  resellerId,
  resellerPlan = 'PRO',
  products = [],
  permissions,
  initialSettings,
  onPreviewStorefront,
  onSaveModuleSettings,
}) => {
  const isBn = lang === 'bn';
  const effectiveStoreId = String(store?.id || store?.slug || storeSlug || 'default_store');
  const effectiveStoreSlug = store?.slug || storeSlug || '';
  const effectiveStoreName = store?.name || (isBn ? 'আমার স্টোর' : 'My Store');
  const effectivePlan = store?.planTier || resellerPlan || 'PRO';
  const resolvedAuthToken = token || (typeof window !== 'undefined' ? localStorage.getItem('kenax_session_token') || '' : '');

  // 11-Module Settings State
  const [settings, setSettings] = useState<ResellerThemeDesignSettings>(() =>
    sanitizeResellerThemeDesignSettings(initialSettings || DEFAULT_RESELLER_THEME_DESIGN_SETTINGS)
  );

  // Extended Local Customization State for Header Nav Tabs, Header Colors, Mobile Nav Tabs, Footer Colors
  const [headerCustom, setHeaderCustom] = useState<{
    headerBgColor: string;
    headerTextColor: string;
    headerButtonColor: string;
    headerButtonLabel: string;
    showWishlistIcon: boolean;
    showCartBadge: boolean;
    navTabs: Array<{ id: string; labelBn: string; labelEn: string; enabled: boolean }>;
  }>({
    headerBgColor: '#FFFFFF',
    headerTextColor: '#0F172A',
    headerButtonColor: '#7C3AED',
    headerButtonLabel: isBn ? 'অর্ডার ট্র্যাক করুন' : 'Track Order',
    showWishlistIcon: true,
    showCartBadge: true,
    navTabs: [
      { id: 'home', labelBn: 'হোম', labelEn: 'Home', enabled: true },
      { id: 'products', labelBn: 'সকল প্রোডাক্ট', labelEn: 'All Products', enabled: true },
      { id: 'categories', labelBn: 'ক্যাটাগরিসমূহ', labelEn: 'Categories', enabled: true },
      { id: 'offers', labelBn: 'স্পেশাল অফার', labelEn: 'Special Offers', enabled: true },
      { id: 'track', labelBn: 'অর্ডার ট্র্যাকিং', labelEn: 'Track Order', enabled: true },
      { id: 'contact', labelBn: 'যোগাযোগ', labelEn: 'Contact', enabled: false },
    ],
  });

  const [mobileNavCustom, setMobileNavCustom] = useState<{
    barBgColor: string;
    activeTabColor: string;
    inactiveTabColor: string;
    tabs: Array<{ id: string; labelBn: string; labelEn: string; enabled: boolean }>;
  }>({
    barBgColor: '#FFFFFF',
    activeTabColor: '#7C3AED',
    inactiveTabColor: '#64748B',
    tabs: [
      { id: 'home', labelBn: 'হোম', labelEn: 'Home', enabled: true },
      { id: 'categories', labelBn: 'ক্যাটাগরি', labelEn: 'Categories', enabled: true },
      { id: 'search', labelBn: 'সার্চ', labelEn: 'Search', enabled: true },
      { id: 'cart', labelBn: 'কার্ট', labelEn: 'Cart', enabled: true },
      { id: 'whatsapp', labelBn: 'হোয়াটসঅ্যাপ', labelEn: 'WhatsApp', enabled: true },
    ],
  });

  const [footerCustom, setFooterCustom] = useState<{
    footerBgColor: string;
    footerTextColor: string;
    footerAccentColor: string;
    showNewsletter: boolean;
  }>({
    footerBgColor: '#0F172A',
    footerTextColor: '#F8FAFC',
    footerAccentColor: '#F59E0B',
    showNewsletter: true,
  });

  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});

  // 7-Step Modular Design Studio State (Unified!)
  const [library] = useState<GlobalDesignOptionLibrary>(() => loadLocalGlobalDesignLibrary());
  const initialStudioRecord = useMemo(
    () =>
      getStoreThemeStudioRecord(
        effectiveStoreId,
        {
          slug: effectiveStoreSlug,
          name: effectiveStoreName,
          tagline: store?.tagline || undefined,
          logoUrl: store?.logoUrl || undefined,
          contactPhone: store?.contactPhone || undefined,
          whatsappNumber: store?.whatsappNumber || undefined,
          contactEmail: store?.contactEmail || undefined,
          address: store?.address || undefined,
          themeStudioRecord: store?.themeStudioRecord,
        },
        library
      ),
    [effectiveStoreId, effectiveStoreSlug, effectiveStoreName, library]
  );

  const [draft, setDraft] = useState<StoreDesignConfig>(initialStudioRecord.draft);

  // Active Dedicated Full-Page Module (`null` = Main 11-Card Hub, non-null = Dedicated Full Page)
  const [activeCard, setActiveCard] = useState<CardItemConfig | null>(null);
  const [showLiveStorefrontModal, setShowLiveStorefrontModal] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (initialSettings) {
      setSettings(sanitizeResellerThemeDesignSettings(initialSettings));
    }
  }, [initialSettings]);

  // Image file upload helper (for Branding Logo, Favicon, Hero Banner)
  const handleFileUploadToDataUrl = (file: File | undefined, onLoaded: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Select a 7-Step Studio Option Card
  const handleSelectStudioOption = (option: DesignOptionItem) => {
    const allowedByPlan = isPlanAllowedForOption(option, effectivePlan);
    if (!option.enabled || !option.published || !allowedByPlan) {
      setSaveFeedback({
        type: 'error',
        text: isBn
          ? `"${option.nameBn}" অপশনটি বর্তমানে উপলব্ধ নয় বা প্ল্যান আপগ্রেড প্রয়োজন।`
          : `"${option.name}" is currently unavailable for your plan.`,
      });
      return;
    }

    setDraft((prev) => {
      const next = { ...prev };
      if (option.section === 'header') {
        next.headerStyleId = option.id as any;
      } else if (option.section === 'nav') {
        next.navStyleId = option.id as any;
      } else if (option.section === 'hero') {
        next.heroStyleId = option.id as any;
      } else if (option.section === 'category') {
        next.categoryStyleId = option.id as any;
      } else if (option.section === 'card') {
        next.cardStyleId = option.id as any;
      } else if (option.section === 'footer') {
        next.footerStyleId = option.id as any;
      } else if (option.section === 'checkout_page') {
        next.checkoutPageStyleId = option.id as any;
      } else if (option.section === 'thank_you_page') {
        next.thankYouPageStyleId = option.id as any;
      } else if (option.section === 'track_order_page') {
        next.trackOrderPageStyleId = option.id as any;
      } else if (option.section === 'colors' && option.paletteColors) {
        const pal = option.paletteColors;
        next.colors = {
          ...prev.colors,
          paletteId: option.id as any,
          primaryColor: pal.primaryColor,
          secondaryColor: pal.secondaryColor,
          accentColor: pal.accentColor,
          pageBgColor: pal.pageBgColor,
          cardBgColor: pal.cardBgColor,
          mainTextColor: pal.mainTextColor,
          mutedTextColor: pal.mutedTextColor,
          borderColor: pal.borderColor,
        };
        setSettings((s) => ({
          ...s,
          colors: {
            ...s.colors,
            primaryColor: pal.primaryColor,
            accentColor: pal.accentColor,
            backgroundColor: pal.pageBgColor,
            textColor: pal.mainTextColor,
          },
        }));
      }
      return next;
    });
  };

  // Apply Quick Brand Color Preset
  const handleApplyColorPreset = (preset: QuickBrandColorPreset) => {
    setDraft((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        paletteId: 'palette_custom',
        primaryColor: preset.primary,
        secondaryColor: preset.secondary,
        accentColor: preset.accent,
      },
    }));
    setSettings((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        primaryColor: preset.primary,
        accentColor: preset.accent,
      },
    }));
  };

  // Get selected option ID for a Studio section
  const getSelectedOptionIdForSection = (section: Exclude<StudioSectionKey, 'info'>): string => {
    switch (section) {
      case 'header':
        return draft.headerStyleId || 'header_announcement_classic';
      case 'nav':
        return draft.navStyleId;
      case 'hero':
        return draft.heroStyleId;
      case 'category':
        return draft.categoryStyleId;
      case 'card':
        return draft.cardStyleId;
      case 'footer':
        return draft.footerStyleId;
      case 'colors':
        return draft.colors.paletteId;
      case 'checkout_page':
        return draft.checkoutPageStyleId || 'checkout_one_page_cod';
      case 'thank_you_page':
        return draft.thankYouPageStyleId || 'thank_you_order_receipt_card';
      case 'track_order_page':
        return draft.trackOrderPageStyleId || 'track_order_live_stepper';
      default:
        return '';
    }
  };

  // Helper to get selected option title for Hub Card badge
  const getSelectedStyleName = (section: Exclude<StudioSectionKey, 'info'>): string => {
    const id = getSelectedOptionIdForSection(section);
    const found = library.options.find((o) => o.id === id);
    if (!found) return '';
    return isBn ? found.nameBn : found.name;
  };

  // ============================================================================
  // NEW STORE BUILDER WIZARD & READYMADE TEMPLATE STATE
  // ============================================================================
  const [builderMode, setBuilderMode] = useState<'step_wizard' | 'readymade_templates'>('step_wizard');
  const [wizardStepIndex, setWizardStepIndex] = useState<number>(0);

  // Per-section Visibility (Enable) toggles for Navbar, Hero, Category, Footer
  const [sectionVisibility, setSectionVisibility] = useState<{
    navbarVisible: boolean;
    heroVisible: boolean;
    categoryVisible: boolean;
    footerVisible: boolean;
  }>({
    navbarVisible: true,
    heroVisible: true,
    categoryVisible: true,
    footerVisible: true,
  });

  // Checkout, Receipt, and Track Order Page Options State
  const [checkoutPageOptions, setCheckoutPageOptions] = useState({
    showDeliveryAreaSelector: true,
    showOrderNoteField: true,
    enableCashOnDelivery: true,
    enableMobileBanking: true,
    showTrustGuaranteeBadge: true,
  });

  const [receiptPageOptions, setReceiptPageOptions] = useState({
    showDownloadInvoiceBtn: true,
    showWhatsAppConfirmBtn: true,
    showItemizedBreakdown: true,
    showEstimatedDeliveryDate: true,
    showTrackOrderShortcut: true,
  });

  const [trackOrderPageOptions, setTrackOrderPageOptions] = useState({
    showSevenStageStepper: true,
    showLiveCourierTrackingUrl: true,
    showDownloadInvoiceBtn: true,
    showCancelAndReturnActions: true,
    showSupportQuickAction: true,
  });

  // Readymade Templates State
  const authorizedTemplates = useMemo(
    () => getAuthorizedTemplatesForReseller(effectivePlan as any, resellerId),
    [effectivePlan, resellerId]
  );
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>('All Templates');
  const [previewReadymadeTemplate, setPreviewReadymadeTemplate] =
    useState<StoreTemplateRecord | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(() => {
    const bundle = getResellerStoreTheme(effectiveStoreId, effectivePlan as any, effectiveStoreName);
    return bundle.activeConfig.templateId;
  });

  const filteredReadymadeTemplates = useMemo(() => {
    if (templateCategoryFilter === 'All Templates') return authorizedTemplates;
    return authorizedTemplates.filter(
      (t) =>
        t.primaryCategory === templateCategoryFilter ||
        t.categories.some((c) => c.toLowerCase() === templateCategoryFilter.toLowerCase())
    );
  }, [authorizedTemplates, templateCategoryFilter]);

  const handleOpenReadymadeTemplate = (tmpl: StoreTemplateRecord) => {
    const bundle = getResellerStoreTheme(effectiveStoreId, effectivePlan as any, effectiveStoreName);
    const res = applyTemplateToResellerStore(
      effectiveStoreId,
      tmpl.id,
      effectivePlan as any,
      bundle.draftConfig || bundle.activeConfig
    );
    if (res.ok && res.newConfig) {
      publishResellerStoreTheme(
        effectiveStoreId,
        res.newConfig,
        `Opened readymade template ${tmpl.name}`
      );
      setActiveTemplateId(tmpl.id);
      // Sync template colors into Store Builder draft
      setDraft((prev) => ({
        ...prev,
        colors: {
          ...prev.colors,
          primaryColor: tmpl.defaultSettings.colors.primary || prev.colors.primaryColor,
          secondaryColor: tmpl.defaultSettings.colors.secondary || prev.colors.secondaryColor,
          accentColor: tmpl.defaultSettings.colors.accent || prev.colors.accentColor,
          pageBgColor: tmpl.defaultSettings.colors.background || prev.colors.pageBgColor,
          cardBgColor: tmpl.defaultSettings.colors.surface || prev.colors.cardBgColor,
          mainTextColor: tmpl.defaultSettings.colors.text || prev.colors.mainTextColor,
        },
      }));
    }
    setPreviewReadymadeTemplate(null);
    setBuilderMode('step_wizard');
    setWizardStepIndex(0);
    setSaveFeedback({
      type: 'success',
      text: isBn
        ? `"${tmpl.nameBn}" টেমপ্লেটটি ওপেন করা হয়েছে! এখন ধাপে ধাপে কাস্টমাইজ করুন।`
        : `Opened "${tmpl.name}" template! You can now customize each section step-by-step.`,
    });
  };

  const handlePublishStoreBuilderWizard = async () => {
    setSaving(true);
    setSaveFeedback(null);
    try {
      saveStoreThemeDraft({
        storeId: effectiveStoreId,
        storeSlug: effectiveStoreSlug,
        draftConfig: draft,
        resellerPlan: effectivePlan,
        library,
      });
      const pubRes = publishStoreThemeChanges({
        storeId: effectiveStoreId,
        storeSlug: effectiveStoreSlug,
        draftConfig: draft,
        resellerPlan: effectivePlan,
        library,
      });

      if (pubRes.ok && pubRes.record) {
        fetch(`${apiBasePrefix}/theme-studio/publish`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
          },
          body: JSON.stringify({
            storeId: effectiveStoreId,
            draftConfig: pubRes.record.published,
          }),
        }).catch(() => {});
      }

      await onSaveModuleSettings('theme', settings.theme);
      setSaveFeedback({
        type: 'success',
        text: isBn
          ? 'অভিনন্দন! আপনার স্টোর বিল্ডারের সকল কাস্টমাইজেশন সফলভাবে সেভ ও পাবলিশ হয়েছে!'
          : 'Store Builder customizations saved and published to your live storefront!',
      });
    } finally {
      setSaving(false);
    }
  };

  const WIZARD_STEPS: Array<{
    stepNumber: number;
    key: Exclude<StudioSectionKey, 'info'>;
    title: string;
    titleBn: string;
    desc: string;
    descBn: string;
  }> = [
    {
      stepNumber: 1,
      key: 'header',
      title: 'Header',
      titleBn: '১. Header (হেডার)',
      desc: 'Select what appears in the top header and choose your header style',
      descBn: 'হেডারে কী কী শো করবে এবং হেডারের ডিজাইন অপশন সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 2,
      key: 'nav',
      title: 'Navbar',
      titleBn: '২. Navbar (নেভবার)',
      desc: 'Toggle Navbar visibility (Enable) and configure navigation menu options',
      descBn: 'নেভবার ভিজিবল থাকবে কি না (Enable) এবং এর অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 3,
      key: 'hero',
      title: 'Hero Section',
      titleBn: '৩. Hero Section (হিরো সেকশন)',
      desc: 'Toggle Hero Section visibility (Enable) and customize banner layout & content',
      descBn: 'হিরো সেকশন ভিজিবল থাকবে কি না (Enable) এবং অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 4,
      key: 'category',
      title: 'Category Section',
      titleBn: '৪. Category Section (ক্যাটাগরি সেকশন)',
      desc: 'Toggle Category Section visibility (Enable) and choose category display style',
      descBn: 'ক্যাটাগরি সেকশন ভিজিবল থাকবে কি না (Enable) এবং অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 5,
      key: 'card',
      title: 'Product Card',
      titleBn: '৫. Product Card (প্রোডাক্ট কার্ড)',
      desc: 'Choose how product cards look and configure card options',
      descBn: 'প্রোডাক্টের কার্ডগুলো কেমন হবে এবং এর অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 6,
      key: 'footer',
      title: 'Footer',
      titleBn: '৬. Footer (ফুটার)',
      desc: 'Toggle Footer visibility (Enable) and configure footer layout & links',
      descBn: 'ফুটার ভিজিবল থাকবে কি না (Enable) এবং অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 7,
      key: 'colors',
      title: 'Brand Color',
      titleBn: '৭. Brand Color (ব্র্যান্ড কালার)',
      desc: 'Select your brand color palette and primary/accent colors',
      descBn: 'আপনার ব্র্যান্ডের কালার কী হবে তা সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 8,
      key: 'checkout_page',
      title: 'Checkout Page',
      titleBn: '৮. Checkout Page (চেকআউট পেজ)',
      desc: 'Select how the checkout page looks and configure checkout options',
      descBn: 'চেকআউট পেজ কেমন হবে এবং এর অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 9,
      key: 'thank_you_page',
      title: 'Order Received / Receipt Page Template',
      titleBn: '৯. Order Received / Receipt Page Template',
      desc: 'Choose how the order receipt page looks after an order is placed',
      descBn: 'অর্ডার রিসিভ করার পর রিসিপ্ট পেজ কেমন দেখাবে এবং এর অপশনগুলো সিলেক্ট করে Next দিন',
    },
    {
      stepNumber: 10,
      key: 'track_order_page',
      title: 'Track Your Order Page',
      titleBn: '১০. Track Your Order Page (অর্ডার ট্র্যাকিং পেজ)',
      desc: 'Select the Track Your Order page layout and tracking options',
      descBn: 'অর্ডার ট্র্যাকিং পেজের ডিজাইন এবং অপশনগুলো সিলেক্ট করুন',
    },
  ];

  const handleCardClick = (card: CardItemConfig) => {
    setSaveFeedback(null);
    setActiveCard(card);
  };

  const handleSaveCurrentModule = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeCard) return;

    const isAllowed = permissions[activeCard.key] !== false;
    if (!isAllowed) {
      setSaveFeedback({
        type: 'error',
        text: isBn
          ? 'এই থিম সেটিংসটি এডিট করার পারমিশন সুপার অ্যাডমিন দ্বারা বন্ধ রাখা হয়েছে।'
          : 'Super Admin has restricted editing permissions for this module.',
      });
      return;
    }

    setSaving(true);
    setSaveFeedback(null);

    try {
      // 1. Save & Publish 7-Step Studio Config so StorefrontDynamicRenderer updates immediately
      saveStoreThemeDraft({
        storeId: effectiveStoreId,
        storeSlug: effectiveStoreSlug,
        draftConfig: draft,
        resellerPlan: effectivePlan,
        library,
      });
      const pubRes = publishStoreThemeChanges({
        storeId: effectiveStoreId,
        storeSlug: effectiveStoreSlug,
        draftConfig: draft,
        resellerPlan: effectivePlan,
        library,
      });

      if (pubRes.ok && pubRes.record) {
        fetch(`${apiBasePrefix}/theme-studio/publish`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
          },
          body: JSON.stringify({
            storeId: effectiveStoreId,
            draftConfig: pubRes.record.published,
          }),
        }).catch(() => {});
      }

      // 2. Sync module settings to backend API
      const result = await onSaveModuleSettings(activeCard.key, settings[activeCard.key]);
      if (result.ok) {
        setSaveFeedback({
          type: 'success',
          text: isBn
            ? `${activeCard.titleBn} সেটিংস সফলভাবে সেভ ও লাইভ স্টোরে পাবলিশ হয়েছে!`
            : `${activeCard.title} settings saved and published to your storefront!`,
        });
      } else {
        setSaveFeedback({
          type: 'error',
          text: result.error || 'Failed to save settings.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Render visual 7-Step style cards grid for a given section ('nav', 'hero', 'category', 'card', 'footer', 'colors', 'header')
  const renderStudioStyleCardsGrid = (
    sectionKey: Exclude<StudioSectionKey, 'info'>,
    headingTitle: string,
    headingSub: string
  ) => {
    const sectionOptions = library.options.filter((o) => o.section === sectionKey);
    const selectedId = getSelectedOptionIdForSection(sectionKey);

    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span>{headingTitle}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700">
                {sectionOptions.length} {isBn ? 'টি ডিজাইন স্টাইল' : 'Styles'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{headingSub}</p>
          </div>
          {selectedId && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
              <span>{getSelectedStyleName(sectionKey)}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sectionOptions.map((option) => {
            const isSelected = selectedId === option.id;
            const isPlanAllowed = isPlanAllowedForOption(option, effectivePlan);
            const isAvailable = option.enabled && option.published && isPlanAllowed;

            return (
              <button
                key={option.id}
                type="button"
                data-testid={`studio-option-card-${option.id}`}
                onClick={() => handleSelectStudioOption(option)}
                className={`rounded-xl border p-3.5 text-left transition-all flex flex-col justify-between relative cursor-pointer ${
                  isSelected
                    ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/25 shadow-xs'
                    : isAvailable
                      ? 'border-slate-200 hover:border-purple-300 bg-white hover:shadow-2xs'
                      : 'border-slate-200 bg-slate-50 opacity-75'
                }`}
              >
                <div>
                  <div className="relative mb-3">
                    <DesignOptionMiniPreview
                      option={option}
                      primaryColor={draft.colors.primaryColor}
                    />
                    {isSelected && (
                      <span
                        data-testid={`studio-option-selected-${option.id}`}
                        className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm absolute top-2 right-2"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                    )}
                    {!isAvailable && !isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-semibold inline-flex items-center gap-1 absolute top-2 right-2">
                        <Lock className="w-2.5 h-2.5" />
                        <span>{isBn ? 'লকড' : 'Locked'}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-slate-900 truncate">
                      {isBn ? option.nameBn : option.name}
                    </h4>
                    {option.isDefault && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {isBn ? option.descriptionBn : option.description}
                  </p>
                </div>

                <div className="pt-2.5 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className={isSelected ? 'font-bold text-purple-700' : 'font-medium text-slate-400'}>
                    {isSelected
                      ? isBn
                        ? '✓ নির্বাচিত স্টাইল'
                        : '✓ Selected Style'
                      : isBn
                        ? 'নির্বাচন করতে ক্লিক করুন'
                        : 'Click to select'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">v{option.version}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================================
  // DEDICATED FULL-PAGE MODULE VIEW (WHEN ANY OF THE 11 CARDS IS CLICKED)
  // ============================================================================
  if (activeCard) {
    const ActiveIcon = activeCard.icon;
    const isLocked = permissions[activeCard.key] === false;

    return (
      <div
        data-testid="reseller-theme-design-view"
        className="bg-[#FAFAFA] min-h-[calc(100vh-4rem)] rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-6 pb-10"
      >
        {/* Full-Page Top Navigation & Action Bar */}
        <div
          data-testid="theme-card-config-modal"
          className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 space-y-3 sticky top-0 z-30 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="theme-module-back-btn"
                onClick={() => {
                  setActiveCard(null);
                  setSaveFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-extrabold transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-4 h-4 text-slate-600" />
                <span>{isBn ? 'থিম ও ডিজাইন মেনুতে ফিরুন' : 'Back to Theme & Design'}</span>
              </button>

              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-2xs shrink-0"
                  style={{ backgroundColor: activeCard.accentColor }}
                >
                  <ActiveIcon className="w-4 h-4" strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                    {isBn ? activeCard.titleBn : activeCard.title}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isBn ? activeCard.subtitleBn : activeCard.subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLiveStorefrontModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-purple-600" />
                <span>{isBn ? 'লাইভ প্রিভিউ' : 'Live Store Preview'}</span>
              </button>

              {activeCard.key !== 'theme' && !isLocked && (
                <button
                  type="button"
                  disabled={saving}
                  data-testid="theme-card-save-btn"
                  onClick={() => handleSaveCurrentModule()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {saving
                      ? isBn
                        ? 'সেভ হচ্ছে...'
                        : 'Saving...'
                      : isBn
                        ? 'সেভ ও পাবলিশ করুন'
                        : 'Save & Publish'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Module Switcher Strip (All 11 Modules) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 pb-0.5">
            {ALL_MODULE_CARDS.map((item) => {
              const ItemIcon = item.icon;
              const isCurrent = activeCard.key === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-testid={`theme-quick-switch-${item.key}`}
                  onClick={() => handleCardClick(item)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                    isCurrent
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <ItemIcon className="w-3.5 h-3.5" />
                  <span>{isBn ? item.titleBn : item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Save Feedback Banner */}
        {saveFeedback && (
          <div className="px-4 sm:px-6">
            <div
              className={`p-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
                saveFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveFeedback(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Optional Permission Notice Banner */}
        {isLocked && activeCard.key !== 'theme' && (
          <div className="px-4 sm:px-6" data-testid="theme-card-permission-locked">
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-amber-900">
                  {isBn ? 'সুপার অ্যাডমিন পারমিশন নোটিশ' : 'Super Admin Permission Notice'}
                </h4>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {isBn
                    ? `সুপার অ্যাডমিন প্যানেল থেকে "${activeCard.titleBn}" মডিউলটির গ্লোবাল পারমিশন কাস্টমাইজ করা আছে।`
                    : `Global permission for "${activeCard.title}" is managed by Super Admin.`}
                </p>
              </div>
            </div>
          </div>
        )}

        <div
          data-testid={`theme-module-page-${activeCard.key}`}
          className="px-4 sm:px-6 space-y-6"
        >
            {/* ==============================================================
                MODULE 1: THEME — ALL 8 STOREFRONT TEMPLATES FULL PAGE
            ============================================================== */}
            {activeCard.key === 'theme' && (
              <div className="space-y-6">
                <ResellerLandingPageTemplateStudio
                  storeId={effectiveStoreId}
                  storeName={effectiveStoreName}
                  storeSlug={effectiveStoreSlug}
                  resellerId={resellerId || ''}
                  resellerPlan={effectivePlan as any}
                  products={products}
                  lang={lang}
                  onPreviewStorefront={onPreviewStorefront}
                />
              </div>
            )}

            {/* ==============================================================
                MODULE 2: COLORS — WEBSITE & BRAND COLOR PALETTE STUDIO PAGE
            ============================================================== */}
            {activeCard.key === 'colors' && (
              <div className="space-y-6">
                {renderStudioStyleCardsGrid(
                  'colors',
                  isBn
                    ? '১. রেডিমেড ওয়েবসাইট কালার প্যালেট (Coordinated Color Palettes)'
                    : '1. Coordinated Storefront Color Palettes',
                  isBn
                    ? 'যেকোনো একটি প্যালেটে ক্লিক করলে পুরো ওয়েবসাইটের প্রাইমারি, সেকেন্ডারি ও ব্যাকগ্রাউন্ড কালার ম্যাচিং হয়ে সেট হবে'
                    : 'Select a curated color theme or customize individual colors below'
                )}

                {/* Quick Presets + Custom Color Pickers */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-6 shadow-2xs">
                  {/* 8 Quick Brand Color Presets */}
                  <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 space-y-3">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        <span>
                          {isBn ? 'কুইক ব্র্যান্ড কালার প্রিসেট (৮টি প্রিসেট)' : 'Quick Brand Color Presets'}
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {isBn
                          ? 'এক ক্লিকে প্রাইমারি, সেকেন্ডারি ও অ্যাকসেন্ট কালার সেট করুন'
                          : 'One-click coordinated brand palettes'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                      {QUICK_BRAND_COLOR_PRESETS.map((preset) => {
                        const isCurrent =
                          draft.colors.primaryColor.toUpperCase() === preset.primary.toUpperCase();
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`color-preset-${preset.id}`}
                            onClick={() => handleApplyColorPreset(preset)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                              isCurrent
                                ? 'border-purple-600 ring-2 ring-purple-500/20 bg-white shadow-xs'
                                : 'border-slate-200 bg-white hover:border-purple-300'
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              <span
                                className="w-4 h-4 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.primary }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.secondary }}
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.accent }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Primary, Secondary, Accent Color Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(
                      [
                        {
                          key: 'primaryColor' as const,
                          nameEn: 'Primary Brand Color',
                          nameBn: 'প্রাইমারি ব্র্যান্ড কালার (বাটন ও মেইন হাইলাইট)',
                          usage: isBn
                            ? 'অর্ডার বাটন, অ্যাক্টিভ ট্যাব, লিংক ও প্রাইস হাইলাইটে ব্যবহৃত হবে।'
                            : 'Used for primary buttons, active tabs, and main highlights.',
                          colorVal: draft.colors.primaryColor,
                        },
                        {
                          key: 'secondaryColor' as const,
                          nameEn: 'Secondary Brand Color',
                          nameBn: 'সেকেন্ডারি কালার (হেডার ও সাপোর্টিং এলিমেন্ট)',
                          usage: isBn
                            ? 'হেডার, ফুটার ও সেকেন্ডারি অ্যাকশন বাটনে ব্যবহৃত হবে।'
                            : 'Used for secondary buttons, badges, and supporting sections.',
                          colorVal: draft.colors.secondaryColor,
                        },
                        {
                          key: 'accentColor' as const,
                          nameEn: 'Accent Highlight Color',
                          nameBn: 'অ্যাকসেন্ট কালার (ডিসকাউন্ট ব্যাজ ও অফার)',
                          usage: isBn
                            ? 'ডিসকাউন্ট ব্যাজ, স্টার রেটিং ও ফ্ল্যাশ সেল ব্যানারে ব্যবহৃত হবে।'
                            : 'Used for discount badges, flash offers, and callouts.',
                          colorVal: draft.colors.accentColor,
                        },
                      ]
                    ).map((control) => {
                      const contrast = getContrastRating(control.colorVal);
                      const isValid = isValidHexColor(control.colorVal);

                      return (
                        <div
                          key={control.key}
                          className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs"
                        >
                          <div
                            className="h-20 rounded-xl border border-black/10 p-3 flex flex-col justify-between shadow-inner"
                            style={{ backgroundColor: isValid ? control.colorVal : '#7C3AED' }}
                          >
                            <span
                              className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md self-start"
                              style={{
                                backgroundColor:
                                  contrast.textChoice === '#FFFFFF'
                                    ? 'rgba(0,0,0,0.35)'
                                    : 'rgba(255,255,255,0.75)',
                                color: contrast.textChoice,
                              }}
                            >
                              {control.nameEn}
                            </span>
                            <span
                              className="font-mono text-sm font-bold self-end"
                              style={{ color: contrast.textChoice }}
                            >
                              {control.colorVal}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                              {control.nameBn}
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">{control.usage}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={isValid ? control.colorVal : '#7C3AED'}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                setDraft((p) => ({
                                  ...p,
                                  colors: {
                                    ...p.colors,
                                    paletteId: 'palette_custom',
                                    [control.key]: val,
                                  },
                                }));
                                if (control.key === 'primaryColor') {
                                  setSettings((s) => ({
                                    ...s,
                                    colors: { ...s.colors, primaryColor: val },
                                  }));
                                } else if (control.key === 'accentColor') {
                                  setSettings((s) => ({
                                    ...s,
                                    colors: { ...s.colors, accentColor: val },
                                  }));
                                }
                              }}
                              className="w-10 h-10 rounded-xl border border-slate-300 cursor-pointer p-0.5 bg-white"
                            />
                            <input
                              type="text"
                              value={control.colorVal}
                              onChange={(e) => {
                                const val = e.target.value.trim().toUpperCase();
                                setDraft((p) => ({
                                  ...p,
                                  colors: {
                                    ...p.colors,
                                    paletteId: 'palette_custom',
                                    [control.key]: val,
                                  },
                                }));
                              }}
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Surface & Neutral Colors */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <h4 className="text-xs font-extrabold text-slate-800">
                      {isBn
                        ? 'ওয়েবসাইট ব্যাকগ্রাউন্ড, কার্ড এবং টেক্সট কালার (Surface & Text Colors)'
                        : 'Website Background, Card Surface & Text Colors'}
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {(
                        [
                          { key: 'pageBgColor' as const, label: isBn ? 'পেজ ব্যাকগ্রাউন্ড' : 'Page Background' },
                          { key: 'cardBgColor' as const, label: isBn ? 'প্রোডাক্ট কার্ড ব্যাকগ্রাউন্ড' : 'Card Surface' },
                          { key: 'mainTextColor' as const, label: isBn ? 'মেইন টেক্সট কালার' : 'Main Text' },
                          { key: 'mutedTextColor' as const, label: isBn ? 'সাব-টেক্সট কালার' : 'Muted Text' },
                          { key: 'borderColor' as const, label: isBn ? 'বর্ডার কালার' : 'Border Color' },
                        ]
                      ).map((field) => (
                        <div
                          key={field.key}
                          className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center gap-2.5"
                        >
                          <input
                            type="color"
                            value={draft.colors[field.key]}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  paletteId: 'palette_custom',
                                  [field.key]: val,
                                },
                              }));
                            }}
                            className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-800 block truncate">
                              {field.label}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500 block">
                              {draft.colors[field.key]}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 3: BRANDING — STORE NAME, LOGO UPLOAD & TAGLINE PAGE
            ============================================================== */}
            {activeCard.key === 'branding' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-2xs">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {isBn
                      ? 'স্টোরের নাম, লোগো আপলোড ও ট্যাগলাইন সেটিংস'
                      : 'Store Brand Identity, Logo Upload & Tagline'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isBn
                      ? 'আপনার স্টোরের নাম, লোগো, ফেভিকন, স্লোগান এবং যোগাযোগের তথ্য এখান থেকে আপডেট করুন'
                      : 'Configure your storefront name, upload your brand logo, and set your tagline.'}
                  </p>
                </div>

                {/* Store Name, Tagline, Description */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1">
                      {isBn ? 'স্টোরের নাম (Store Name) *' : 'Store Name *'}
                    </label>
                    <input
                      type="text"
                      data-testid="branding-store-name-input"
                      value={draft.storeInfo.storeName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          storeInfo: {
                            ...p.storeInfo,
                            storeName: val,
                            subdomain: sanitizeSubdomainSlug(val),
                          },
                        }));
                        setSettings((s) => ({
                          ...s,
                          branding: { ...s.branding, storeName: val },
                        }));
                      }}
                      placeholder="e.g. Dhaka Style Studio"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                    />
                    <p className="text-[11px] font-mono text-purple-700 mt-1">
                      https://{draft.storeInfo.subdomain || sanitizeSubdomainSlug(draft.storeInfo.storeName || effectiveStoreSlug)}.zavoraexpress.com
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1">
                      {isBn ? 'স্টোর ট্যাগলাইন / স্লোগান (Tagline)' : 'Store Tagline / Slogan'}
                    </label>
                    <input
                      type="text"
                      data-testid="branding-tagline-input"
                      value={draft.storeInfo.storeTagline}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, storeTagline: val },
                        }));
                        setSettings((s) => ({
                          ...s,
                          branding: { ...s.branding, tagline: val },
                        }));
                      }}
                      placeholder={isBn ? 'যেমন: শতভাগ অরিজিনাল পণ্যের বিশ্বস্ত প্রতিষ্ঠান' : 'Authentic & Curated Merchandise'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-1">
                      {isBn ? 'স্টোরের সংক্ষিপ্ত বিবরণ (Store Description)' : 'Short Store Description'}
                    </label>
                    <input
                      type="text"
                      value={draft.storeInfo.storeDescription || ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, storeDescription: e.target.value },
                        }))
                      }
                      placeholder={isBn ? 'আপনার স্টোর সম্পর্কে সংক্ষিপ্ত বিবরণ...' : 'Brief description about your store...'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900"
                    />
                  </div>
                </div>

                {/* Store Logo Upload & Favicon Upload */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Logo Upload Card */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-slate-900">
                        {isBn ? 'স্টোর লোগো আপলোড (Store Logo)' : 'Store Brand Logo'}
                      </label>
                      {draft.storeInfo.storeLogoUrl && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ Logo Active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                        {draft.storeInfo.storeLogoUrl ? (
                          <img
                            src={draft.storeInfo.storeLogoUrl}
                            alt="Store Logo"
                            className="w-full h-full object-contain p-1.5"
                          />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-slate-300" />
                        )}
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer shadow-2xs transition">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isBn ? 'লোগো আপলোড করুন' : 'Upload Logo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleFileUploadToDataUrl(e.target.files?.[0], (dataUrl) => {
                                  setDraft((p) => ({
                                    ...p,
                                    storeInfo: { ...p.storeInfo, storeLogoUrl: dataUrl },
                                  }));
                                  setSettings((s) => ({
                                    ...s,
                                    branding: { ...s.branding, logoUrl: dataUrl },
                                  }));
                                })
                              }
                            />
                          </label>
                          {draft.storeInfo.storeLogoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, storeLogoUrl: '' },
                                }));
                                setSettings((s) => ({
                                  ...s,
                                  branding: { ...s.branding, logoUrl: '' },
                                }));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-bold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isBn ? 'মুছুন' : 'Remove'}</span>
                            </button>
                          )}
                        </div>

                        <input
                          type="text"
                          value={draft.storeInfo.storeLogoUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((p) => ({
                              ...p,
                              storeInfo: { ...p.storeInfo, storeLogoUrl: val },
                            }));
                            setSettings((s) => ({
                              ...s,
                              branding: { ...s.branding, logoUrl: val },
                            }));
                          }}
                          placeholder="Or paste direct Logo Image URL (https://...)"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Favicon Upload Card */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-slate-900">
                        {isBn ? 'ব্রাউজার ফেভিকন আইকন (Favicon)' : 'Browser Tab Favicon'}
                      </label>
                      {draft.storeInfo.storeFaviconUrl && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ Favicon Active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                        {draft.storeInfo.storeFaviconUrl ? (
                          <img
                            src={draft.storeInfo.storeFaviconUrl}
                            alt="Favicon"
                            className="w-10 h-10 object-contain"
                          />
                        ) : (
                          <Globe className="w-8 h-8 text-slate-300" />
                        )}
                      </div>

                      <div className="flex-1 space-y-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer shadow-2xs transition">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isBn ? 'ফেভিকন আপলোড করুন' : 'Upload Favicon'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleFileUploadToDataUrl(e.target.files?.[0], (dataUrl) => {
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, storeFaviconUrl: dataUrl },
                                }));
                                setSettings((s) => ({
                                  ...s,
                                  branding: { ...s.branding, faviconUrl: dataUrl },
                                }));
                              })
                            }
                          />
                        </label>

                        <input
                          type="text"
                          value={draft.storeInfo.storeFaviconUrl || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((p) => ({
                              ...p,
                              storeInfo: { ...p.storeInfo, storeFaviconUrl: val },
                            }));
                            setSettings((s) => ({
                              ...s,
                              branding: { ...s.branding, faviconUrl: val },
                            }));
                          }}
                          placeholder="Or paste Favicon URL (https://...)"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'হটলাইন / ফোন নম্বর' : 'Contact Phone'}
                    </label>
                    <input
                      type="text"
                      value={draft.storeInfo.contactPhone}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, contactPhone: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      value={draft.storeInfo.whatsappNumber}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, whatsappNumber: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'ইমেইল অ্যাড্রেস' : 'Contact Email'}
                    </label>
                    <input
                      type="email"
                      value={draft.storeInfo.contactEmail}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, contactEmail: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'স্টোরের ঠিকানা' : 'Store Address'}
                    </label>
                    <input
                      type="text"
                      value={draft.storeInfo.contactAddress}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeInfo: { ...p.storeInfo, contactAddress: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 4: NAVIGATION — 7-STEP HEADER STYLES, TABS & COLORS PAGE
            ============================================================== */}
            {activeCard.key === 'navigation' && (
              <div className="space-y-6">
                {/* 7-Step Studio Navigation Bar Styles */}
                {renderStudioStyleCardsGrid(
                  'nav',
                  isBn
                    ? '১. নেভিগেশন ও হেডার ডিজাইন স্টাইল (৭-স্টেপ স্টুডিও অপশন)'
                    : '1. Storefront Header & Navigation Bar Styles (7-Step Studio)',
                  isBn
                    ? 'আপনার ওয়েবসাইটের উপরের মেইন হেডার ও মেনু বারের ডিজাইন নির্বাচন করুন'
                    : 'Select your preferred top navigation bar layout and visual structure'
                )}

                {/* Top Announcement Header Styles */}
                {renderStudioStyleCardsGrid(
                  'header',
                  isBn
                    ? '২. টপ অ্যানাউন্সমেন্ট রিবন স্টাইল (Top Announcement Header)'
                    : '2. Top Announcement Ribbon Styles',
                  isBn
                    ? 'হেডারের একদম উপরে অফার ও হটলাইন নম্বর দেখানোর বার স্টাইল'
                    : 'Choose how the top promotional ribbon appears above the main header'
                )}

                {/* Header Navigation Tabs, Action Button & Colors */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn
                      ? '৩. হেডার মেনু ট্যাব, বাটন এবং কালার কাস্টমাইজেশন'
                      : '3. Header Navigation Tabs, Action Button & Color Customization'}
                  </h3>

                  {/* Which Nav Tabs appear in Header */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-2">
                      {isBn
                        ? 'হেডারে কোন কোন নেভ ট্যাব (Menu Tabs) দেখাবে সিলেক্ট করুন:'
                        : 'Select Navigation Tabs to Display in Header:'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {headerCustom.navTabs.map((tab) => (
                        <label
                          key={tab.id}
                          className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition ${
                            tab.enabled
                              ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={tab.enabled}
                            onChange={(e) =>
                              setHeaderCustom((prev) => ({
                                ...prev,
                                navTabs: prev.navTabs.map((t) =>
                                  t.id === tab.id ? { ...t, enabled: e.target.checked } : t
                                ),
                              }))
                            }
                            className="rounded text-blue-600"
                          />
                          <span className="text-xs">{isBn ? tab.labelBn : tab.labelEn}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Header Elements & Action Button */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হেডার অ্যাকশন বাটন টেক্সট' : 'Header CTA Button Text'}
                      </label>
                      <input
                        type="text"
                        value={headerCustom.headerButtonLabel}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, headerButtonLabel: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'টপ অ্যানাউন্সমেন্ট বার টেক্সট' : 'Top Announcement Text'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.announcementText}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, announcementText: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>

                    <div className="flex flex-col justify-center gap-2 pt-3">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.navigation.showSearchBar}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              navigation: {
                                ...settings.navigation,
                                showSearchBar: e.target.checked,
                              },
                            })
                          }
                          className="rounded text-blue-600"
                        />
                        <span>{isBn ? 'হেডারে প্রোডাক্ট সার্চ বার দেখান' : 'Show Search Bar in Header'}</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.storeInfo.announcementEnabled}
                          onChange={(e) => {
                            setDraft((p) => ({
                              ...p,
                              storeInfo: {
                                ...p.storeInfo,
                                announcementEnabled: e.target.checked,
                              },
                            }));
                            setSettings({
                              ...settings,
                              navigation: {
                                ...settings.navigation,
                                showAnnouncementBar: e.target.checked,
                              },
                            });
                          }}
                          className="rounded text-blue-600"
                        />
                        <span>{isBn ? 'টপ অ্যানাউন্সমেন্ট বার চালু রাখুন' : 'Enable Top Announcement Bar'}</span>
                      </label>
                    </div>
                  </div>

                  {/* Header Color Pickers */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={headerCustom.headerBgColor}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, headerBgColor: e.target.value }))
                        }
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'হেডার ব্যাকগ্রাউন্ড কালার' : 'Header Background Color'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {headerCustom.headerBgColor}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={headerCustom.headerTextColor}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, headerTextColor: e.target.value }))
                        }
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'হেডার মেনু টেক্সট কালার' : 'Header Menu Text Color'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {headerCustom.headerTextColor}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={draft.colors.primaryColor}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setHeaderCustom((p) => ({ ...p, headerButtonColor: val }));
                          setDraft((p) => ({
                            ...p,
                            colors: { ...p.colors, primaryColor: val },
                          }));
                        }}
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'অ্যাক্টিভ ট্যাব ও বাটন কালার' : 'Active Tab & Button Color'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {draft.colors.primaryColor}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Live Header & Navigation Preview */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      {isBn ? 'লাইভ হেডার প্রিভিউ (Live Header Preview)' : 'Live Header Preview'}
                    </span>
                    <div className="rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                      {draft.storeInfo.announcementEnabled && (
                        <div
                          style={{ backgroundColor: draft.colors.primaryColor }}
                          className="px-4 py-1.5 text-white text-xs font-bold text-center"
                        >
                          {draft.storeInfo.announcementText}
                        </div>
                      )}
                      <div
                        style={{
                          backgroundColor: headerCustom.headerBgColor,
                          color: headerCustom.headerTextColor,
                        }}
                        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="font-extrabold text-base flex items-center gap-2">
                          <span
                            style={{ backgroundColor: draft.colors.primaryColor }}
                            className="w-7 h-7 rounded-lg text-white text-xs flex items-center justify-center font-black"
                          >
                            {draft.storeInfo.storeName.slice(0, 1).toUpperCase()}
                          </span>
                          <span>{draft.storeInfo.storeName}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                          {headerCustom.navTabs
                            .filter((t) => t.enabled)
                            .map((t, idx) => (
                              <span
                                key={t.id}
                                style={
                                  idx === 0 ? { color: draft.colors.primaryColor } : undefined
                                }
                                className="cursor-pointer hover:opacity-80"
                              >
                                {isBn ? t.labelBn : t.labelEn}
                              </span>
                            ))}
                        </div>

                        <div className="flex items-center gap-2.5">
                          {settings.navigation.showSearchBar && (
                            <div className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-xs flex items-center gap-1.5">
                              <Search className="w-3.5 h-3.5" />
                              <span>{isBn ? 'খুঁজুন...' : 'Search...'}</span>
                            </div>
                          )}
                          <span
                            style={{ backgroundColor: draft.colors.primaryColor }}
                            className="px-3 py-1.5 rounded-lg text-white text-xs font-bold"
                          >
                            {headerCustom.headerButtonLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 5: MOBILE NAV — BOTTOM NAVIGATION BAR STUDIO PAGE
            ============================================================== */}
            {activeCard.key === 'mobile_nav' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {isBn
                        ? 'মোবাইল বটম নেভিগেশন বার ও কুইক অ্যাকশন সেটিংস'
                        : 'Mobile Bottom Navigation Bar & Quick Actions'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'মোবাইল ইউজারদের জন্য স্ক্রিনের নিচে কোন কোন বাটন ও অপশন চালু থাকবে তা নির্ধারণ করুন'
                        : 'Configure what mobile shoppers see in the sticky bottom navigation bar.'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <label className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                          {isBn
                            ? 'স্টিকি মোবাইল বটম নেভিগেশন বার চালু রাখুন'
                            : 'Enable Sticky Mobile Bottom Navigation Bar'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {isBn
                            ? 'মোবাইল স্ক্রিনের নিচে হোম, ক্যাটাগরি, কার্ট ও চ্যাট বাটন দেখাবে'
                            : 'Shows quick access bar at the bottom of mobile screens'}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.mobile_nav.bottomBarEnabled}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            mobile_nav: {
                              ...settings.mobile_nav,
                              bottomBarEnabled: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-blue-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                          {isBn
                            ? 'মোবাইলে কুইক হোয়াটসঅ্যাপ চ্যাট বাটন দেখান'
                            : 'Show Floating WhatsApp Quick Chat Button'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {isBn
                            ? 'কাস্টমাররা এক ক্লিকে সরাসরি আপনার হোয়াটসঅ্যাপে মেসেজ দিতে পারবে'
                            : 'Lets mobile shoppers message your store directly on WhatsApp'}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.mobile_nav.showWhatsAppQuickAction}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            mobile_nav: {
                              ...settings.mobile_nav,
                              showWhatsAppQuickAction: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                    </label>
                  </div>

                  {/* Mobile Nav Tabs Selection */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-2">
                      {isBn
                        ? 'মোবাইল নেভিগেশন বারে কোন কোন ট্যাব অন করবেন:'
                        : 'Select Tabs to Enable on Mobile Bottom Bar:'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {mobileNavCustom.tabs.map((tab) => (
                        <label
                          key={tab.id}
                          className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer ${
                            tab.enabled
                              ? 'border-blue-600 bg-blue-50/40 text-blue-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={tab.enabled}
                            onChange={(e) =>
                              setMobileNavCustom((prev) => ({
                                ...prev,
                                tabs: prev.tabs.map((t) =>
                                  t.id === tab.id ? { ...t, enabled: e.target.checked } : t
                                ),
                              }))
                            }
                            className="rounded text-blue-600"
                          />
                          <span className="text-xs">{isBn ? tab.labelBn : tab.labelEn}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Bar Style & Colors */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'বার স্টাইল' : 'Bottom Bar Style'}
                      </label>
                      <select
                        value={settings.mobile_nav.bottomNavStyle}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            mobile_nav: {
                              ...settings.mobile_nav,
                              bottomNavStyle: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="Docked_solid">Solid Docked Bar</option>
                        <option value="floating_glass">Floating Pill Bar</option>
                        <option value="compact_icons">Compact Icon Strip</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'বার ব্যাকগ্রাউন্ড কালার' : 'Bar Background'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={mobileNavCustom.barBgColor}
                          onChange={(e) =>
                            setMobileNavCustom((p) => ({ ...p, barBgColor: e.target.value }))
                          }
                          className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer"
                        />
                        <span className="text-xs font-mono">{mobileNavCustom.barBgColor}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'অ্যাক্টিভ আইকন কালার' : 'Active Tab Color'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={mobileNavCustom.activeTabColor}
                          onChange={(e) =>
                            setMobileNavCustom((p) => ({ ...p, activeTabColor: e.target.value }))
                          }
                          className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer"
                        />
                        <span className="text-xs font-mono">{mobileNavCustom.activeTabColor}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Mobile Phone Preview */}
                <div className="lg:col-span-5 bg-slate-900 rounded-2xl p-5 text-white space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 text-center">
                    {isBn ? 'মোবাইল ভিউ প্রিভিউ (Mobile Nav Preview)' : 'Live Mobile Bottom Bar Preview'}
                  </p>
                  <div className="w-[320px] mx-auto bg-slate-100 rounded-3xl border-4 border-slate-700 overflow-hidden shadow-xl">
                    <div className="h-44 bg-white p-4 flex flex-col justify-between text-slate-800 relative">
                      <div className="text-xs font-bold text-slate-400">
                        {effectiveStoreName} — Mobile Viewport
                      </div>
                      {settings.mobile_nav.showWhatsAppQuickAction && (
                        <div className="self-end w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                          <MessageCircle className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    {settings.mobile_nav.bottomBarEnabled && (
                      <div
                        style={{ backgroundColor: mobileNavCustom.barBgColor }}
                        className="px-3 py-2.5 border-t border-slate-200 flex items-center justify-around"
                      >
                        {mobileNavCustom.tabs
                          .filter((t) => t.enabled)
                          .map((t, i) => (
                            <div
                              key={t.id}
                              style={{
                                color:
                                  i === 0
                                    ? mobileNavCustom.activeTabColor
                                    : mobileNavCustom.inactiveTabColor,
                              }}
                              className="flex flex-col items-center gap-0.5 text-[10px] font-bold"
                            >
                              <Home className="w-4 h-4" />
                              <span>{isBn ? t.labelBn : t.labelEn}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 6: FOOTER — 7-STEP FOOTER STYLES, LINKS & LIVE PREVIEW
            ============================================================== */}
            {activeCard.key === 'footer' && (
              <div className="space-y-6">
                {renderStudioStyleCardsGrid(
                  'footer',
                  isBn
                    ? '১. ফুটার ডিজাইন স্টাইল নির্বাচন (৭-স্টেপ স্টুডিও অপশন)'
                    : '1. Storefront Footer Design Styles (7-Step Studio)',
                  isBn
                    ? 'যেকোনো একটি ফুটার স্টাইলে ক্লিক করে নিচে লাইভ ফুটার প্রিভিউ দেখুন'
                    : 'Click any footer architecture below and preview it live'
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn
                      ? '২. ফুটার তথ্য, সোশ্যাল মিডিয়া লিংক ও কালার সেটিংস'
                      : '2. Footer Content, Social Links, Badges & Colors'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.footer.showSocialLinks}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, showSocialLinks: e.target.checked },
                          })
                        }
                        className="rounded text-blue-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'সোশ্যাল মিডিয়া আইকন দেখান' : 'Show Social Media Icons'}
                      </span>
                    </label>

                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.footer.showPaymentBadges}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, showPaymentBadges: e.target.checked },
                          })
                        }
                        className="rounded text-blue-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn
                          ? 'পেমেন্ট মেথড ব্যাজ (bKash, Nagad, COD)'
                          : 'Show Payment Method Badges'}
                      </span>
                    </label>

                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.storeInfo.showTrustBadges}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, showTrustBadges: e.target.checked },
                          }))
                        }
                        className="rounded text-blue-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ডেলিভারি ও ট্রাস্ট ব্যাজ দেখান' : 'Show Trust & Delivery Badges'}
                      </span>
                    </label>
                  </div>

                  {/* Social Links & Copyright Text */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Facebook Page URL
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.socialLinks.facebook}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: {
                              ...p.storeInfo,
                              socialLinks: {
                                ...p.storeInfo.socialLinks,
                                facebook: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="https://facebook.com/..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Instagram URL
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.socialLinks.instagram}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: {
                              ...p.storeInfo,
                              socialLinks: {
                                ...p.storeInfo.socialLinks,
                                instagram: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="https://instagram.com/..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        YouTube Channel URL
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.socialLinks.youtube}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: {
                              ...p.storeInfo,
                              socialLinks: {
                                ...p.storeInfo.socialLinks,
                                youtube: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="https://youtube.com/..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'ফুটার কপিরাইট টেক্সট' : 'Footer Copyright Text'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.footerBrandingText}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: {
                              ...p.storeInfo,
                              footerBrandingText: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  {/* Footer Color Pickers */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={footerCustom.footerBgColor}
                        onChange={(e) =>
                          setFooterCustom((p) => ({ ...p, footerBgColor: e.target.value }))
                        }
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'ফুটার ব্যাকগ্রাউন্ড কালার' : 'Footer Background'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {footerCustom.footerBgColor}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={footerCustom.footerTextColor}
                        onChange={(e) =>
                          setFooterCustom((p) => ({ ...p, footerTextColor: e.target.value }))
                        }
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'ফুটার টেক্সট কালার' : 'Footer Text Color'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {footerCustom.footerTextColor}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                      <input
                        type="color"
                        value={footerCustom.footerAccentColor}
                        onChange={(e) =>
                          setFooterCustom((p) => ({ ...p, footerAccentColor: e.target.value }))
                        }
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {isBn ? 'ফুটার হাইলাইট কালার' : 'Footer Accent Color'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {footerCustom.footerAccentColor}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Live Footer Preview */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      {isBn
                        ? `লাইভ ফুটার প্রিভিউ (${getSelectedStyleName('footer')})`
                        : `Live Footer Preview (${getSelectedStyleName('footer')})`}
                    </span>
                    <div
                      style={{
                        backgroundColor: footerCustom.footerBgColor,
                        color: footerCustom.footerTextColor,
                      }}
                      className="rounded-2xl p-6 space-y-4 shadow-md"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <h4
                            style={{ color: footerCustom.footerAccentColor }}
                            className="font-extrabold text-base"
                          >
                            {draft.storeInfo.storeName}
                          </h4>
                          <p className="text-xs opacity-80 mt-1">
                            {draft.storeInfo.storeTagline}
                          </p>
                          <p className="text-xs opacity-70 mt-2">
                            {draft.storeInfo.contactPhone} • {draft.storeInfo.contactAddress}
                          </p>
                        </div>

                        <div>
                          <h5 className="font-bold text-xs uppercase tracking-wider opacity-90 mb-2">
                            {isBn ? 'গুরুত্বপূর্ণ লিংক' : 'Quick Links'}
                          </h5>
                          <div className="flex flex-wrap gap-3 text-xs opacity-80">
                            <span>{isBn ? 'সকল প্রোডাক্ট' : 'All Products'}</span>
                            <span>{isBn ? 'অর্ডার ট্র্যাকিং' : 'Track Order'}</span>
                            <span>{isBn ? 'রিটার্ন পলিসি' : 'Return Policy'}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {settings.footer.showPaymentBadges && (
                            <div className="flex flex-wrap gap-1.5">
                              {['bKash', 'Nagad', 'Cash on Delivery'].map((pm) => (
                                <span
                                  key={pm}
                                  className="px-2.5 py-1 rounded bg-white/10 text-[11px] font-bold"
                                >
                                  {pm}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="text-[11px] opacity-75">
                            {draft.storeInfo.footerBrandingText}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 7: CARDS — 7-STEP PRODUCT CARD STYLES & LIVE PREVIEW
            ============================================================== */}
            {activeCard.key === 'cards' && (
              <div className="space-y-6">
                {renderStudioStyleCardsGrid(
                  'card',
                  isBn
                    ? '১. প্রোডাক্ট কার্ড ডিজাইন স্টাইল (৭-স্টেপ স্টুডিও অপশন)'
                    : '1. Product Card Visual Styles (7-Step Studio)',
                  isBn
                    ? 'আপনার স্টোরে প্রোডাক্টগুলো কোন কার্ড স্টাইলে দেখাবে তা সিলেক্ট করুন'
                    : 'Choose how product cards appear across your storefront grids'
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn
                      ? '২. প্রোডাক্ট কার্ড ইমেজ রেশিও, রেডিয়াস ও বাটন সেটিংস'
                      : '2. Product Card Aspect Ratio, Radius & Quick Add Settings'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'প্রোডাক্ট ছবির সাইজ (Aspect Ratio)' : 'Product Image Aspect Ratio'}
                      </label>
                      <select
                        value={settings.cards.imageAspectRatio}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            cards: {
                              ...settings.cards,
                              imageAspectRatio: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="portrait">Portrait (4:5 Fashion &amp; Lifestyle)</option>
                        <option value="square">Square (1:1 Universal Store)</option>
                        <option value="landscape">Landscape (16:10 Electronics)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'কার্ড বর্ডার রেডিয়াস (Corner Radius)' : 'Card Corner Radius'}
                      </label>
                      <select
                        value={draft.colors.borderRadiusPx}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            colors: {
                              ...p.colors,
                              borderRadiusPx: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value={8}>8px (Standard Clean)</option>
                        <option value={12}>12px (Modern Rounded)</option>
                        <option value={16}>16px (Soft Premium)</option>
                        <option value={20}>20px (Generous Curve)</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-5">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.cards.showQuickAddButton}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              cards: {
                                ...settings.cards,
                                showQuickAddButton: e.target.checked,
                              },
                            })
                          }
                          className="rounded text-blue-600"
                        />
                        <span>
                          {isBn ? 'কার্ডে সরাসরি অর্ডার বাটন দেখান' : 'Show Quick Order Button on Card'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 8: HERO BANNER — 7-STEP HERO STYLES, IMAGE UPLOAD & CTA
            ============================================================== */}
            {activeCard.key === 'hero_banner' && (
              <div className="space-y-6">
                {renderStudioStyleCardsGrid(
                  'hero',
                  isBn
                    ? '১. হিরো ব্যানার লেআউট স্টাইল (৭-স্টেপ স্টুডিও অপশন)'
                    : '1. Hero Banner Layout Styles (7-Step Studio)',
                  isBn
                    ? 'ওয়েবসাইটের শুরুতে মেইন হিরো ব্যানারটি কেমন দেখাবে তা সিলেক্ট করুন'
                    : 'Select the main hero banner layout for the top of your storefront'
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn
                      ? '২. হিরো ব্যানারের শিরোনাম, সাবটাইটেল, বাটন ও ব্যানার ছবি আপলোড'
                      : '2. Hero Headline, Subtitle, CTA Button & Banner Image Upload'}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হিরো শিরোনাম (Hero Headline)' : 'Hero Headline'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.heading}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, heading: val },
                          }));
                          setSettings((s) => ({
                            ...s,
                            hero_banner: { ...s.hero_banner, headlineText: val },
                          }));
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'সাবটাইটেল (Hero Subtitle)' : 'Hero Subtitle'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.subtitle}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, subtitle: val },
                          }));
                          setSettings((s) => ({
                            ...s,
                            hero_banner: { ...s.hero_banner, subheadlineText: val },
                          }));
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'বাটন টেক্সট (CTA Button Label)' : 'CTA Button Label'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.ctaLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, ctaLabel: val },
                          }));
                          setSettings((s) => ({
                            ...s,
                            hero_banner: { ...s.hero_banner, ctaLabel: val },
                          }));
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold"
                      />
                    </div>
                  </div>

                  {/* Hero Banner Image Upload + Alignment */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center pt-2">
                    <div className="md:col-span-2 p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-4">
                      <div className="w-24 h-16 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                        {draft.heroConfig.imageUrl ? (
                          <img
                            src={draft.heroConfig.imageUrl}
                            alt="Hero Banner"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isBn ? 'ব্যানার ছবি আপলোড করুন' : 'Upload Banner Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleFileUploadToDataUrl(e.target.files?.[0], (dataUrl) =>
                                  setDraft((p) => ({
                                    ...p,
                                    heroConfig: { ...p.heroConfig, imageUrl: dataUrl },
                                  }))
                                )
                              }
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          value={draft.heroConfig.imageUrl}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              heroConfig: { ...p.heroConfig, imageUrl: e.target.value },
                            }))
                          }
                          placeholder="Or paste Hero Banner Image URL (https://...)"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'টেক্সট অ্যালাইনমেন্ট' : 'Text Alignment'}
                      </label>
                      <select
                        value={draft.heroConfig.textAlignment}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            heroConfig: {
                              ...p.heroConfig,
                              textAlignment: e.target.value as 'left' | 'center' | 'right',
                            },
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="left">Left Aligned</option>
                        <option value="center">Centered</option>
                        <option value="right">Right Aligned</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 9: HOMEPAGE LAYOUT — SECTION ORDERING & GRID COLUMNS
            ============================================================== */}
            {activeCard.key === 'homepage_layout' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-2xs">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {isBn
                      ? 'হোমপেজ সেকশন সাজানো (Reorder), শো/হাইড এবং প্রোডাক্ট গ্রিড কলাম'
                      : 'Homepage Section Ordering, Visibility & Product Grid Layout'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isBn
                      ? 'আপনার হোমপেজে কোন সেকশনটি আগে বা পরে থাকবে তা উপর-নিচ করুন এবং গ্রিড কলাম সেট করুন'
                      : 'Reorder storefront homepage sections and configure product grid columns.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'ডেস্কটপে প্রতি সারিতে কয়টি প্রোডাক্ট দেখাবে' : 'Desktop Product Grid Columns'}
                    </label>
                    <select
                      value={settings.homepage_layout.featuredGridColumns}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          homepage_layout: {
                            ...settings.homepage_layout,
                            featuredGridColumns: Number(e.target.value) as 3 | 4,
                          },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold bg-white"
                    >
                      <option value={3}>3 Products per Row (Large Cards)</option>
                      <option value={4}>4 Products per Row (Standard Catalog)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.homepage_layout.showTrustHighlights}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            homepage_layout: {
                              ...settings.homepage_layout,
                              showTrustHighlights: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 rounded text-pink-600"
                      />
                      <span>
                        {isBn
                          ? 'হোমপেজে ডেলিভারি ও অথেনটিসিটি ট্রাস্ট ব্যাজ দেখান'
                          : 'Display Delivery & Authenticity Trust Highlights on Homepage'}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Interactive Homepage Sections Reorder List */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-slate-800">
                    {isBn ? 'হোমপেজ সেকশন ক্রম (Homepage Sections Order):' : 'Homepage Sections Order:'}
                  </label>
                  <div className="space-y-2">
                    {(settings.homepage_layout.sectionsOrder?.length
                      ? settings.homepage_layout.sectionsOrder
                      : DEFAULT_HOMEPAGE_SECTIONS.map((s) => s.id)
                    ).map((secId, idx, arr) => {
                      const meta = DEFAULT_HOMEPAGE_SECTIONS.find((s) => s.id === secId) || {
                        id: secId,
                        labelEn: secId,
                        labelBn: secId,
                      };
                      const isHidden = Boolean(hiddenSections[secId]);

                      const moveItem = (dir: -1 | 1) => {
                        const targetIdx = idx + dir;
                        if (targetIdx < 0 || targetIdx >= arr.length) return;
                        const next = [...arr];
                        const [moved] = next.splice(idx, 1);
                        next.splice(targetIdx, 0, moved);
                        setSettings({
                          ...settings,
                          homepage_layout: {
                            ...settings.homepage_layout,
                            sectionsOrder: next,
                          },
                        });
                      };

                      return (
                        <div
                          key={secId}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            isHidden
                              ? 'border-slate-200 bg-slate-50 opacity-60'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-pink-50 text-pink-700 border border-pink-200 text-xs font-extrabold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-slate-900">
                              {isBn ? meta.labelBn : meta.labelEn}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveItem(-1)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveItem(1)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setHiddenSections((p) => ({ ...p, [secId]: !p[secId] }))
                              }
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                isHidden
                                  ? 'border-slate-200 text-slate-400'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {isHidden ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 10: BUTTONS — CTA BUTTON SHAPES, STYLES & TYPOGRAPHY
            ============================================================== */}
            {activeCard.key === 'buttons' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-2xs">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {isBn
                      ? 'বাটন স্টাইল, শেপ, কালার এবং ওয়েবসাইট ফন্ট সেটিংস'
                      : 'Storefront CTA Button Shapes, Visual Effects & Typography'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isBn
                      ? 'আপনার স্টোরের অর্ডার বাটনগুলোর কোণা, শ্যাডো স্টাইল, টেক্সট এবং ফন্ট নির্বাচন করুন'
                      : 'Customize button corner shape, visual style, CTA label, and font family.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'বাটন শেপ (Button Corner Shape)' : 'CTA Button Corner Style'}
                    </label>
                    <select
                      value={settings.buttons.buttonShape}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setSettings({
                          ...settings,
                          buttons: { ...settings.buttons, buttonShape: val },
                        });
                        setDraft((p) => ({
                          ...p,
                          colors: {
                            ...p.colors,
                            buttonShape:
                              val === 'pill'
                                ? 'pill'
                                : val === 'sharp'
                                  ? 'sharp'
                                  : 'rounded',
                          },
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                    >
                      <option value="rounded_xl">Modern Rounded (12px)</option>
                      <option value="pill">Full Capsule Pill</option>
                      <option value="sharp">Crisp Architectural Square</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'বাটন ভিজ্যুয়াল স্টাইল' : 'Button Visual Style'}
                    </label>
                    <select
                      value={draft.colors.buttonStyle}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          colors: {
                            ...p.colors,
                            buttonStyle: e.target.value as StudioButtonStyle,
                          },
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                    >
                      <option value="solid">Solid Brand Fill</option>
                      <option value="soft_shadow">Elevated Soft Glow</option>
                      <option value="outline">Clean Outline</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'মেইন অর্ডার বাটন টেক্সট' : 'Primary CTA Label Text'}
                    </label>
                    <input
                      type="text"
                      value={settings.buttons.ctaLabelText}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          buttons: { ...settings.buttons, ctaLabelText: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn ? 'ওয়েবসাইট ফন্ট ফ্যামিলি' : 'Storefront Font Family'}
                    </label>
                    <select
                      value={draft.colors.fontPreset}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          colors: {
                            ...p.colors,
                            fontPreset: e.target.value as StudioFontPreset,
                          },
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                    >
                      {(Object.keys(STUDIO_FONT_FAMILIES) as StudioFontPreset[]).map((fk) => (
                        <option key={fk} value={fk}>
                          {STUDIO_FONT_FAMILIES[fk].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live Button Preview */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs font-extrabold text-slate-600">
                    {isBn ? 'লাইভ বাটন প্রিভিউ:' : 'Live CTA Button Preview:'}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      style={{
                        backgroundColor: draft.colors.primaryColor,
                        borderRadius:
                          settings.buttons.buttonShape === 'pill'
                            ? '999px'
                            : settings.buttons.buttonShape === 'sharp'
                              ? '0px'
                              : '12px',
                      }}
                      className="px-6 py-2.5 text-white text-xs sm:text-sm font-extrabold shadow-sm"
                    >
                      {settings.buttons.ctaLabelText || (isBn ? 'এখনি অর্ডার করুন' : 'Order Now')}
                    </button>

                    <button
                      type="button"
                      style={{
                        color: draft.colors.primaryColor,
                        borderColor: draft.colors.primaryColor,
                        borderRadius:
                          settings.buttons.buttonShape === 'pill'
                            ? '999px'
                            : settings.buttons.buttonShape === 'sharp'
                              ? '0px'
                              : '12px',
                      }}
                      className="px-5 py-2.5 bg-white border-2 text-xs sm:text-sm font-extrabold"
                    >
                      {isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                MODULE 11: CATEGORIES — 7-STEP CATEGORY STYLES & COUNTS PAGE
            ============================================================== */}
            {activeCard.key === 'categories' && (
              <div className="space-y-6">
                {renderStudioStyleCardsGrid(
                  'category',
                  isBn
                    ? '১. ক্যাটাগরি প্রদর্শনের ডিজাইন স্টাইল (৭-স্টেপ স্টুডিও অপশন)'
                    : '1. Storefront Category Display Styles (7-Step Studio)',
                  isBn
                    ? 'হোমপেজে প্রোডাক্ট ক্যাটাগরিগুলো কোন ডিজাইনে দেখাবে তা নির্বাচন করুন'
                    : 'Choose how product categories are displayed on your storefront'
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn ? '২. ক্যাটাগরি বার সেটিংস' : '2. Category Display Settings'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'ক্যাটাগরি লেআউট মোড' : 'Category Layout Mode'}
                      </label>
                      <select
                        value={settings.categories.categoryLayout}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            categories: {
                              ...settings.categories,
                              categoryLayout: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="pill_carousel">Horizontal Category Pill Bar</option>
                        <option value="icon_grid">Circular Icon &amp; Label Grid</option>
                        <option value="visual_cards">Visual Category Cards</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-5">
                      <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.categories.showProductCounts}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              categories: {
                                ...settings.categories,
                                showProductCounts: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-pink-600"
                        />
                        <span>
                          {isBn
                            ? 'প্রতিটি ক্যাটাগরির পাশে প্রোডাক্ট সংখ্যা দেখান'
                            : 'Show product count next to each category'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
        </div>

        {/* Full Live Storefront Preview Modal */}
        {showLiveStorefrontModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex flex-col">
            <div className="px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded bg-purple-600 text-xs font-extrabold">
                  Live Storefront Preview
                </span>
                <span className="text-sm font-bold">{draft.storeInfo.storeName}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg ${
                    previewDevice === 'desktop' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1.5 rounded-lg ${
                    previewDevice === 'tablet' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg ${
                    previewDevice === 'mobile' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowLiveStorefrontModal(false)}
                  className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div
                className={`bg-white mx-auto rounded-2xl shadow-2xl overflow-hidden ${
                  previewDevice === 'mobile'
                    ? 'w-[375px]'
                    : previewDevice === 'tablet'
                      ? 'w-[768px]'
                      : 'w-full max-w-6xl'
                }`}
              >
                <StorefrontDynamicRenderer
                  design={draft}
                  store={{
                    id: effectiveStoreId,
                    slug: effectiveStoreSlug,
                    name: draft.storeInfo.storeName,
                  }}
                  products={products}
                  lang={lang}
                  isPreviewMode={true}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // MAIN STORE BUILDER VIEW (START STORE BUILDER WIZARD + CHOOSE READYMADE TEMPLATE)
  // ============================================================================
  const currentWizardStep = WIZARD_STEPS[wizardStepIndex] || WIZARD_STEPS[0];

  return (
    <div
      data-testid="reseller-theme-design-view"
      className="bg-[#FAFAFA] min-h-[calc(100vh-4rem)] rounded-2xl border border-gray-100 overflow-hidden shadow-xs"
    >
      {/* 1. Top Header — ONLY "Store Builder" and NO subtitle */}
      <div className="bg-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
        <div>
          <h1
            data-testid="store-builder-main-heading"
            className="text-lg sm:text-xl font-extrabold text-[#111827] leading-tight tracking-tight"
          >
            Store Builder
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLiveStorefrontModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}</span>
          </button>

          <button
            type="button"
            data-testid="theme-design-preview-btn"
            onClick={onPreviewStorefront}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#1F2937] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#1F2937]" strokeWidth={2.2} />
            <span>{isBn ? 'স্টোর ভিজিট করুন' : 'Visit Store'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            data-testid="store-builder-save-publish-btn"
            onClick={handlePublishStoreBuilderWizard}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {saving
                ? isBn
                  ? 'সেভ হচ্ছে...'
                  : 'Saving...'
                : isBn
                  ? 'সেভ ও পাবলিশ করুন'
                  : 'Save & Publish'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* Feedback Banner */}
        {saveFeedback && (
          <div
            className={`p-3.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
              saveFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveFeedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveFeedback(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 2. Two Primary Options: "Start Store Builder" & "Choose Readymade Template" */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          data-testid="store-builder-mode-selector"
        >
          <button
            type="button"
            data-testid="start-store-builder-btn"
            onClick={() => {
              setBuilderMode('step_wizard');
              setSaveFeedback(null);
            }}
            className={`p-4 sm:p-5 rounded-2xl border text-left transition-all flex items-center justify-between gap-4 cursor-pointer ${
              builderMode === 'step_wizard'
                ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-purple-500/20'
                : 'bg-white text-slate-900 border-slate-200 hover:border-purple-300 shadow-2xs'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  builderMode === 'step_wizard'
                    ? 'bg-purple-600 text-white'
                    : 'bg-purple-50 text-purple-600'
                }`}
              >
                <Wand2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold truncate">
                  Start Store Builder
                </div>
                <div
                  className={`text-xs mt-0.5 truncate ${
                    builderMode === 'step_wizard' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {isBn
                    ? `ধাপে ধাপে স্টোর কাস্টমাইজ করুন (ধাপ ${wizardStepIndex + 1}/10)`
                    : `Step-by-step store customization (Step ${wizardStepIndex + 1}/10)`}
                </div>
              </div>
            </div>
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${
                builderMode === 'step_wizard'
                  ? 'bg-white/15 text-white'
                  : 'bg-purple-50 text-purple-700'
              }`}
            >
              {builderMode === 'step_wizard' ? (isBn ? 'চলমান' : 'Active') : isBn ? 'শুরু করুন' : 'Start'}
            </span>
          </button>

          <button
            type="button"
            data-testid="choose-readymade-template-btn"
            onClick={() => {
              setBuilderMode('readymade_templates');
              setSaveFeedback(null);
            }}
            className={`p-4 sm:p-5 rounded-2xl border text-left transition-all flex items-center justify-between gap-4 cursor-pointer ${
              builderMode === 'readymade_templates'
                ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-purple-500/20'
                : 'bg-white text-slate-900 border-slate-200 hover:border-purple-300 shadow-2xs'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  builderMode === 'readymade_templates'
                    ? 'bg-purple-600 text-white'
                    : 'bg-indigo-50 text-indigo-600'
                }`}
              >
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold truncate">
                  Choose Readymade Template
                </div>
                <div
                  className={`text-xs mt-0.5 truncate ${
                    builderMode === 'readymade_templates' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {isBn
                    ? `${authorizedTemplates.length}টি রেডিমেড টেমপ্লেট প্রিভিউ ও ওপেন করুন`
                    : `Browse, preview & open ${authorizedTemplates.length} readymade templates`}
                </div>
              </div>
            </div>
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${
                builderMode === 'readymade_templates'
                  ? 'bg-white/15 text-white'
                  : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              {builderMode === 'readymade_templates'
                ? isBn
                  ? 'নির্বাচিত'
                  : 'Active'
                : isBn
                  ? 'দেখুন'
                  : 'Browse'}
            </span>
          </button>
        </div>

        {/* ====================================================================
            MODE A: CHOOSE READYMADE TEMPLATE (PREVIEW + OPEN TEMPLATE)
        ==================================================================== */}
        {builderMode === 'readymade_templates' && (
          <div className="space-y-5" data-testid="readymade-templates-section">
            {/* Category Filter Strip */}
            <div className="flex items-center justify-between flex-wrap gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                {[
                  'All Templates',
                  'Fashion',
                  'Electronics',
                  'General Store',
                  'Premium',
                  'Promotional',
                ].map((cat) => {
                  const active = templateCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-bold text-slate-500">
                {filteredReadymadeTemplates.length} {isBn ? 'টি রেডিমেড টেমপ্লেট' : 'Templates Available'}
              </span>
            </div>

            {/* Readymade Template Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredReadymadeTemplates.map((tmpl) => {
                const isCurrentActive = activeTemplateId === tmpl.id;
                return (
                  <div
                    key={tmpl.id}
                    data-testid={`reseller-template-card-${tmpl.id}`}
                    className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                      isCurrentActive
                        ? 'border-purple-600 ring-2 ring-purple-500/15 shadow-sm'
                        : 'border-slate-200 hover:border-purple-300 shadow-2xs'
                    }`}
                  >
                    <div>
                      <div className="relative">
                        <TemplateArchitectureMiniature template={tmpl} className="h-40" />
                        <div className="absolute top-2.5 left-2.5">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/85 text-white">
                            {tmpl.primaryCategory || tmpl.categories[0]}
                          </span>
                        </div>
                        {isCurrentActive && (
                          <div className="absolute top-2.5 right-2.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white shadow-xs">
                              <Check className="w-3 h-3" />
                              <span>{isBn ? 'সক্রিয়' : 'Active'}</span>
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-slate-900">
                            {isBn ? tmpl.nameBn : tmpl.name}
                          </h3>
                          <span className="font-mono text-[10px] text-slate-400">v{tmpl.version}</span>
                        </div>

                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {isBn ? tmpl.descriptionBn : tmpl.description}
                        </p>

                        <div className="pt-1 flex items-center gap-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: tmpl.defaultSettings.colors.primary }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: tmpl.defaultSettings.colors.secondary }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: tmpl.defaultSettings.colors.accent }}
                          />
                          <span className="text-[10px] text-slate-400 ml-1">
                            {tmpl.categories.slice(0, 2).join(' • ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Preview + Open Template Buttons */}
                    <div className="p-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 bg-slate-50/60">
                      <button
                        type="button"
                        onClick={() => setPreviewReadymadeTemplate(tmpl)}
                        data-testid={`reseller-preview-template-${tmpl.id}`}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenReadymadeTemplate(tmpl)}
                        data-testid={`reseller-open-template-${tmpl.id}`}
                        className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <span>Open Template</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ====================================================================
            MODE B: START STORE BUILDER — 10-STEP SEQUENTIAL WIZARD (ONE BY ONE)
        ==================================================================== */}
        {builderMode === 'step_wizard' && (
          <div className="space-y-5" data-testid="store-builder-step-wizard">
            {/* 10-Step Progress Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-extrabold">
                    Step {wizardStepIndex + 1} of {WIZARD_STEPS.length}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {isBn ? currentWizardStep.titleBn : `${currentWizardStep.stepNumber}. ${currentWizardStep.title}`}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {isBn ? currentWizardStep.descBn : currentWizardStep.desc}
                </span>
              </div>

              {/* Clickable Step Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {WIZARD_STEPS.map((st, idx) => {
                  const isCurrent = idx === wizardStepIndex;
                  const isCompleted = idx < wizardStepIndex;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      data-testid={`wizard-step-pill-${st.stepNumber}`}
                      onClick={() => setWizardStepIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        isCurrent
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : isCompleted
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-extrabold ${
                          isCurrent
                            ? 'bg-purple-500 text-white'
                            : isCompleted
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isCompleted ? '✓' : st.stepNumber}
                      </span>
                      <span>{st.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ================================================================
                STEP 1: HEADER
            ================================================================ */}
            {currentWizardStep.key === 'header' && (
              <div className="space-y-5" data-testid="wizard-step-content-header">
                {/* What appears in Header */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {isBn
                        ? '১. হেডারে কী কী শো করবে সিলেক্ট করুন (Header Elements & Options)'
                        : '1. Select What to Show in Store Header'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'হেডারে যে অপশনগুলো দেখাতে চান সেগুলোতে টিক দিন এবং নিচে স্টাইল সিলেক্ট করে Next বাটনে ক্লিক করুন'
                        : 'Choose which elements are displayed in your top header bar'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'টপ অ্যানাউন্সমেন্ট বার (Announcement Bar)' : 'Top Announcement Bar'}
                      </span>
                      <input
                        type="checkbox"
                        checked={draft.storeInfo.announcementEnabled}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, announcementEnabled: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'প্রোডাক্ট সার্চ বার (Search Bar)' : 'Product Search Bar'}
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.navigation.showSearchBar}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            navigation: { ...s.navigation, showSearchBar: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'উইশলিস্ট আইকন (Wishlist Icon)' : 'Wishlist Heart Icon'}
                      </span>
                      <input
                        type="checkbox"
                        checked={headerCustom.showWishlistIcon}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, showWishlistIcon: e.target.checked }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'শপিং কার্ট ব্যাজ (Shopping Cart Badge)' : 'Shopping Cart Counter'}
                      </span>
                      <input
                        type="checkbox"
                        checked={headerCustom.showCartBadge}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, showCartBadge: e.target.checked }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'টপ অ্যানাউন্সমেন্ট টেক্সট' : 'Announcement Ribbon Text'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.announcementText}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, announcementText: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হেডার অ্যাকশন বাটন টেক্সট' : 'Header Action Button Label'}
                      </label>
                      <input
                        type="text"
                        value={headerCustom.headerButtonLabel}
                        onChange={(e) =>
                          setHeaderCustom((p) => ({ ...p, headerButtonLabel: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Header Style Templates */}
                {renderStudioStyleCardsGrid(
                  'header',
                  isBn ? 'হেডার ডিজাইন স্টাইল নির্বাচন করুন' : 'Select Header Design Style',
                  isBn
                    ? 'আপনার স্টোরের উপরের হেডার রিবনের ডিজাইন সিলেক্ট করুন'
                    : 'Choose the visual layout for your top header bar'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 2: NAVBAR
            ================================================================ */}
            {currentWizardStep.key === 'nav' && (
              <div className="space-y-5" data-testid="wizard-step-content-nav">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  {/* Enable / Visible Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/60 border border-purple-200">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {isBn
                          ? 'নেভবার ভিজিবল রাখুন (Enable / Visible Navbar)'
                          : 'Navbar Visibility (Enable on Storefront)'}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {isBn
                          ? 'স্টোরফ্রন্টে নেভবার দেখাতে চাইলে এটি Enable রাখুন'
                          : 'Toggle whether the navigation bar is visible on your storefront'}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 cursor-pointer shadow-2xs">
                      <input
                        type="checkbox"
                        data-testid="wizard-enable-navbar-toggle"
                        checked={sectionVisibility.navbarVisible}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          setSectionVisibility((p) => ({ ...p, navbarVisible: enabled }));
                          setHiddenSections((p) => ({ ...p, header: !enabled }));
                        }}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span className="text-xs font-extrabold text-slate-900">
                        {sectionVisibility.navbarVisible
                          ? isBn
                            ? 'Enabled (ভিজিবল)'
                            : 'Enabled (Visible)'
                          : isBn
                            ? 'Disabled (লুকানো)'
                            : 'Disabled (Hidden)'}
                      </span>
                    </label>
                  </div>

                  {/* Navbar Menu Items */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 mb-2">
                      {isBn
                        ? 'নেভবারে কোন কোন মেনু আইটেম শো করবে:'
                        : 'Select Menu Items to Show in Navbar:'}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {headerCustom.navTabs.map((tab) => (
                        <label
                          key={tab.id}
                          className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition ${
                            tab.enabled
                              ? 'border-purple-600 bg-purple-50/40 text-purple-900 font-bold'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={tab.enabled}
                            onChange={(e) =>
                              setHeaderCustom((prev) => ({
                                ...prev,
                                navTabs: prev.navTabs.map((t) =>
                                  t.id === tab.id ? { ...t, enabled: e.target.checked } : t
                                ),
                              }))
                            }
                            className="rounded text-purple-600"
                          />
                          <span className="text-xs">{isBn ? tab.labelBn : tab.labelEn}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'nav',
                  isBn ? 'নেভবার ডিজাইন স্টাইল নির্বাচন করুন' : 'Select Navbar Layout Style',
                  isBn
                    ? 'আপনার স্টোরের মেইন নেভিগেশন বার কেমন হবে তা সিলেক্ট করুন'
                    : 'Choose your preferred navigation bar layout'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 3: HERO SECTION
            ================================================================ */}
            {currentWizardStep.key === 'hero' && (
              <div className="space-y-5" data-testid="wizard-step-content-hero">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  {/* Enable / Visible Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/60 border border-purple-200">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {isBn
                          ? 'হিরো সেকশন ভিজিবল রাখুন (Enable / Visible Hero Section)'
                          : 'Hero Section Visibility (Enable on Storefront)'}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {isBn
                          ? 'হোমপেজের শুরুতে মেইন হিরো ব্যানার দেখাতে চাইলে Enable রাখুন'
                          : 'Toggle whether the Hero Banner section is shown on your homepage'}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 cursor-pointer shadow-2xs">
                      <input
                        type="checkbox"
                        data-testid="wizard-enable-hero-toggle"
                        checked={sectionVisibility.heroVisible}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          setSectionVisibility((p) => ({ ...p, heroVisible: enabled }));
                          setHiddenSections((p) => ({ ...p, hero: !enabled }));
                        }}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span className="text-xs font-extrabold text-slate-900">
                        {sectionVisibility.heroVisible
                          ? isBn
                            ? 'Enabled (ভিজিবল)'
                            : 'Enabled (Visible)'
                          : isBn
                            ? 'Disabled (লুকানো)'
                            : 'Disabled (Hidden)'}
                      </span>
                    </label>
                  </div>

                  {/* Hero Section Content Inputs */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হিরো শিরোনাম (Headline)' : 'Hero Headline'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.heading}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, heading: e.target.value },
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হিরো সাবটাইটেল (Subtitle)' : 'Hero Subtitle'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.subtitle}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, subtitle: e.target.value },
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'বাটন টেক্সট (CTA Button Text)' : 'CTA Button Label'}
                      </label>
                      <input
                        type="text"
                        value={draft.heroConfig.ctaLabel}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            heroConfig: { ...p.heroConfig, ctaLabel: e.target.value },
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'hero',
                  isBn ? 'হিরো সেকশন ডিজাইন স্টাইল নির্বাচন করুন' : 'Select Hero Section Style',
                  isBn
                    ? 'আপনার স্টোরের হিরো ব্যানারের লেআউট সিলেক্ট করুন'
                    : 'Choose the hero banner layout for your storefront'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 4: CATEGORY SECTION
            ================================================================ */}
            {currentWizardStep.key === 'category' && (
              <div className="space-y-5" data-testid="wizard-step-content-category">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  {/* Enable / Visible Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/60 border border-purple-200">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {isBn
                          ? 'ক্যাটাগরি সেকশন ভিজিবল রাখুন (Enable / Visible Category Section)'
                          : 'Category Section Visibility (Enable on Storefront)'}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {isBn
                          ? 'হোমপেজে প্রোডাক্ট ক্যাটাগরি সেকশন দেখাতে চাইলে Enable রাখুন'
                          : 'Toggle whether the Category Section is displayed on your homepage'}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 cursor-pointer shadow-2xs">
                      <input
                        type="checkbox"
                        data-testid="wizard-enable-category-toggle"
                        checked={sectionVisibility.categoryVisible}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          setSectionVisibility((p) => ({ ...p, categoryVisible: enabled }));
                          setHiddenSections((p) => ({ ...p, categories: !enabled }));
                        }}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span className="text-xs font-extrabold text-slate-900">
                        {sectionVisibility.categoryVisible
                          ? isBn
                            ? 'Enabled (ভিজিবল)'
                            : 'Enabled (Visible)'
                          : isBn
                            ? 'Disabled (লুকানো)'
                            : 'Disabled (Hidden)'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'ক্যাটাগরি লেআউট মোড' : 'Category Layout Mode'}
                      </label>
                      <select
                        value={settings.categories.categoryLayout}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            categories: {
                              ...settings.categories,
                              categoryLayout: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="pill_carousel">Horizontal Category Pill Bar</option>
                        <option value="icon_grid">Circular Icon &amp; Label Grid</option>
                        <option value="visual_cards">Visual Category Cards</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-5">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.categories.showProductCounts}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              categories: {
                                ...settings.categories,
                                showProductCounts: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-purple-600"
                        />
                        <span>
                          {isBn
                            ? 'প্রতিটি ক্যাটাগরির পাশে প্রোডাক্ট সংখ্যা দেখান'
                            : 'Show product count badge on categories'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'category',
                  isBn ? 'ক্যাটাগরি সেকশন ডিজাইন স্টাইল' : 'Select Category Section Style',
                  isBn
                    ? 'প্রোডাক্ট ক্যাটাগরিগুলো কোন ডিজাইনে দেখাবে তা সিলেক্ট করুন'
                    : 'Choose how product categories are displayed'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 5: PRODUCT CARD
            ================================================================ */}
            {currentWizardStep.key === 'card' && (
              <div className="space-y-5" data-testid="wizard-step-content-card">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                    {isBn
                      ? 'প্রোডাক্ট কার্ড অপশনসমূহ (Product Card Options)'
                      : 'Product Card Display Options'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'প্রোডাক্ট ছবির অনুপাত (Image Aspect Ratio)' : 'Image Aspect Ratio'}
                      </label>
                      <select
                        value={settings.cards.imageAspectRatio}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            cards: {
                              ...settings.cards,
                              imageAspectRatio: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="portrait">Portrait (4:5 Fashion)</option>
                        <option value="square">Square (1:1 Standard)</option>
                        <option value="landscape">Landscape (16:10 Gadgets)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'প্রতি সারিতে প্রোডাক্ট সংখ্যা (Desktop Columns)' : 'Products Per Row'}
                      </label>
                      <select
                        value={settings.homepage_layout.featuredGridColumns}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            homepage_layout: {
                              ...settings.homepage_layout,
                              featuredGridColumns: Number(e.target.value) as 3 | 4,
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value={3}>3 Products per Row</option>
                        <option value={4}>4 Products per Row</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-5">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.cards.showQuickAddButton}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              cards: {
                                ...settings.cards,
                                showQuickAddButton: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 rounded text-purple-600"
                        />
                        <span>
                          {isBn ? 'কার্ডে সরাসরি অর্ডার বাটন দেখান' : 'Show Quick Order Button on Card'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'card',
                  isBn ? 'প্রোডাক্ট কার্ড ডিজাইন স্টাইল' : 'Select Product Card Style',
                  isBn
                    ? 'আপনার স্টোরের প্রোডাক্ট কার্ডগুলো কেমন দেখাবে তা সিলেক্ট করুন'
                    : 'Choose the visual layout for your product cards'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 6: FOOTER
            ================================================================ */}
            {currentWizardStep.key === 'footer' && (
              <div className="space-y-5" data-testid="wizard-step-content-footer">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  {/* Enable / Visible Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/60 border border-purple-200">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {isBn
                          ? 'ফুটার সেকশন ভিজিবল রাখুন (Enable / Visible Footer)'
                          : 'Footer Section Visibility (Enable on Storefront)'}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {isBn
                          ? 'ওয়েবসাইটের নিচে ফুটার সেকশন দেখাতে চাইলে Enable রাখুন'
                          : 'Toggle whether the Footer section is visible at the bottom of your store'}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 cursor-pointer shadow-2xs">
                      <input
                        type="checkbox"
                        data-testid="wizard-enable-footer-toggle"
                        checked={sectionVisibility.footerVisible}
                        onChange={(e) => {
                          const enabled = e.target.checked;
                          setSectionVisibility((p) => ({ ...p, footerVisible: enabled }));
                          setHiddenSections((p) => ({ ...p, footer: !enabled }));
                        }}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span className="text-xs font-extrabold text-slate-900">
                        {sectionVisibility.footerVisible
                          ? isBn
                            ? 'Enabled (ভিজিবল)'
                            : 'Enabled (Visible)'
                          : isBn
                            ? 'Disabled (লুকানো)'
                            : 'Disabled (Hidden)'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.footer.showSocialLinks}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, showSocialLinks: e.target.checked },
                          })
                        }
                        className="rounded text-purple-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'সোশ্যাল মিডিয়া লিংক দেখান' : 'Show Social Media Links'}
                      </span>
                    </label>

                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.footer.showPaymentBadges}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, showPaymentBadges: e.target.checked },
                          })
                        }
                        className="rounded text-purple-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'পেমেন্ট ব্যাজ দেখান (bKash, Nagad, COD)' : 'Show Payment Badges'}
                      </span>
                    </label>

                    <label className="p-3 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.storeInfo.showTrustBadges}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, showTrustBadges: e.target.checked },
                          }))
                        }
                        className="rounded text-purple-600"
                      />
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ট্রাস্ট ও ডেলিভারি ব্যাজ দেখান' : 'Show Trust & Delivery Badges'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'হটলাইন ফোন নম্বর' : 'Contact Phone'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.contactPhone}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, contactPhone: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'স্টোর ঠিকানা' : 'Store Address'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.contactAddress}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, contactAddress: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {isBn ? 'ফুটার কপিরাইট টেক্সট' : 'Footer Copyright Text'}
                      </label>
                      <input
                        type="text"
                        value={draft.storeInfo.footerBrandingText}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            storeInfo: { ...p.storeInfo, footerBrandingText: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'footer',
                  isBn ? 'ফুটার ডিজাইন স্টাইল নির্বাচন করুন' : 'Select Footer Design Style',
                  isBn
                    ? 'আপনার স্টোরের ফুটারের লেআউট সিলেক্ট করুন'
                    : 'Choose the visual layout for your storefront footer'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 7: BRAND COLOR
            ================================================================ */}
            {currentWizardStep.key === 'colors' && (
              <div className="space-y-5" data-testid="wizard-step-content-colors">
                {renderStudioStyleCardsGrid(
                  'colors',
                  isBn ? 'ব্র্যান্ড কালার প্যালেট নির্বাচন করুন' : 'Select Brand Color Palette',
                  isBn
                    ? 'এক ক্লিকে সম্পূর্ণ স্টোরের ব্র্যান্ড কালার সেট করুন অথবা নিচে কাস্টম কালার দিন'
                    : 'Choose a coordinated brand color palette or customize below'
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-2xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {QUICK_BRAND_COLOR_PRESETS.map((preset) => {
                      const isCurrent =
                        draft.colors.primaryColor.toUpperCase() === preset.primary.toUpperCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyColorPreset(preset)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isCurrent
                              ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/20'
                              : 'border-slate-200 bg-white hover:border-purple-300'
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className="w-4 h-4 rounded-full border border-black/10"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/10"
                              style={{ backgroundColor: preset.secondary }}
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-black/10"
                              style={{ backgroundColor: preset.accent }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                    {(
                      [
                        {
                          key: 'primaryColor' as const,
                          label: isBn ? 'প্রাইমারি ব্র্যান্ড কালার' : 'Primary Brand Color',
                          val: draft.colors.primaryColor,
                        },
                        {
                          key: 'secondaryColor' as const,
                          label: isBn ? 'সেকেন্ডারি কালার' : 'Secondary Color',
                          val: draft.colors.secondaryColor,
                        },
                        {
                          key: 'accentColor' as const,
                          label: isBn ? 'অ্যাকসেন্ট কালার' : 'Accent Highlight Color',
                          val: draft.colors.accentColor,
                        },
                      ]
                    ).map((item) => (
                      <div
                        key={item.key}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3"
                      >
                        <input
                          type="color"
                          value={isValidHexColor(item.val) ? item.val : '#7C3AED'}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setDraft((p) => ({
                              ...p,
                              colors: {
                                ...p.colors,
                                paletteId: 'palette_custom',
                                [item.key]: val,
                              },
                            }));
                          }}
                          className="w-10 h-10 rounded-xl border border-slate-300 cursor-pointer bg-white p-0.5 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <label className="block text-xs font-bold text-slate-800 truncate">
                            {item.label}
                          </label>
                          <input
                            type="text"
                            value={item.val}
                            onChange={(e) => {
                              const val = e.target.value.trim().toUpperCase();
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  paletteId: 'palette_custom',
                                  [item.key]: val,
                                },
                              }));
                            }}
                            className="mt-1 w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================
                STEP 8: CHECKOUT PAGE
            ================================================================ */}
            {currentWizardStep.key === 'checkout_page' && (
              <div className="space-y-5" data-testid="wizard-step-content-checkout_page">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {isBn
                        ? 'চেকআউট পেজের অপশনসমূহ (Checkout Page Options)'
                        : 'Checkout Page Form & Payment Options'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'চেকআউট পেজে কাস্টমারদের জন্য কোন কোন অপশন থাকবে তা সিলেক্ট করুন'
                        : 'Select which fields and payment methods appear on your checkout page'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ডেলিভারি এরিয়া সিলেক্টর (ঢাকা / ঢাকার বাইরে)' : 'Delivery Area Selector'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checkoutPageOptions.showDeliveryAreaSelector}
                        onChange={(e) =>
                          setCheckoutPageOptions((p) => ({
                            ...p,
                            showDeliveryAreaSelector: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ক্যাশ অন ডেলিভারি (Cash on Delivery)' : 'Enable Cash on Delivery'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checkoutPageOptions.enableCashOnDelivery}
                        onChange={(e) =>
                          setCheckoutPageOptions((p) => ({
                            ...p,
                            enableCashOnDelivery: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'বিকাশ / নগদ পেমেন্ট (Mobile Banking)' : 'Enable bKash / Nagad'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checkoutPageOptions.enableMobileBanking}
                        onChange={(e) =>
                          setCheckoutPageOptions((p) => ({
                            ...p,
                            enableMobileBanking: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'অর্ডার নোট বক্স (Order Note Field)' : 'Customer Order Note Field'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checkoutPageOptions.showOrderNoteField}
                        onChange={(e) =>
                          setCheckoutPageOptions((p) => ({
                            ...p,
                            showOrderNoteField: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? '১০০% সিকিউর চেকআউট ট্রাস্ট ব্যাজ' : 'Secure Checkout Trust Badge'}
                      </span>
                      <input
                        type="checkbox"
                        checked={checkoutPageOptions.showTrustGuaranteeBadge}
                        onChange={(e) =>
                          setCheckoutPageOptions((p) => ({
                            ...p,
                            showTrustGuaranteeBadge: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'checkout_page',
                  isBn ? 'চেকআউট পেজ টেমপ্লেট নির্বাচন করুন' : 'Select Checkout Page Template',
                  isBn
                    ? 'কাস্টমাররা অর্ডার করার সময় চেকআউট পেজটি কেমন দেখাবে তা সিলেক্ট করুন'
                    : 'Choose the layout and structure of your storefront checkout page'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 9: ORDER RECEIVED / RECEIPT PAGE TEMPLATE
            ================================================================ */}
            {currentWizardStep.key === 'thank_you_page' && (
              <div className="space-y-5" data-testid="wizard-step-content-thank_you_page">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {isBn
                        ? 'অর্ডার রিসিভড / রিসিপ্ট পেজের অপশনসমূহ (Order Receipt Page Options)'
                        : 'Order Received / Receipt Page Options'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'অর্ডার সম্পন্ন হওয়ার পর রিসিপ্ট পেজে কী কী অপশন দেখাবে তা সিলেক্ট করুন'
                        : 'Choose what information and actions appear on the Order Receipt page'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ইনভয়েস ডাউনলোড বাটন (Download Invoice)' : 'Downloadable Invoice Button'}
                      </span>
                      <input
                        type="checkbox"
                        checked={receiptPageOptions.showDownloadInvoiceBtn}
                        onChange={(e) =>
                          setReceiptPageOptions((p) => ({
                            ...p,
                            showDownloadInvoiceBtn: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'হোয়াটসঅ্যাপ কনফার্মেশন বাটন' : 'WhatsApp Order Confirmation'}
                      </span>
                      <input
                        type="checkbox"
                        checked={receiptPageOptions.showWhatsAppConfirmBtn}
                        onChange={(e) =>
                          setReceiptPageOptions((p) => ({
                            ...p,
                            showWhatsAppConfirmBtn: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'অর্ডার সামারি ও প্রাইস ব্রেকডাউন' : 'Itemized Receipt Breakdown'}
                      </span>
                      <input
                        type="checkbox"
                        checked={receiptPageOptions.showItemizedBreakdown}
                        onChange={(e) =>
                          setReceiptPageOptions((p) => ({
                            ...p,
                            showItemizedBreakdown: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'সম্ভাব্য ডেলিভারি তারিখ (Estimated Delivery)' : 'Estimated Delivery Date'}
                      </span>
                      <input
                        type="checkbox"
                        checked={receiptPageOptions.showEstimatedDeliveryDate}
                        onChange={(e) =>
                          setReceiptPageOptions((p) => ({
                            ...p,
                            showEstimatedDeliveryDate: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'সরাসরি ট্র্যাক অর্ডার শর্টকাট বাটন' : 'Direct Track Order Shortcut'}
                      </span>
                      <input
                        type="checkbox"
                        checked={receiptPageOptions.showTrackOrderShortcut}
                        onChange={(e) =>
                          setReceiptPageOptions((p) => ({
                            ...p,
                            showTrackOrderShortcut: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'thank_you_page',
                  isBn
                    ? 'অর্ডার রিসিভড / রিসিপ্ট পেজ টেমপ্লেট নির্বাচন করুন'
                    : 'Select Order Received / Receipt Page Template',
                  isBn
                    ? 'অর্ডার রিসিভ করার পর কাস্টমার যে রিসিপ্ট পেজ দেখবে তার ডিজাইন সিলেক্ট করুন'
                    : 'Choose how the order confirmation & receipt page looks'
                )}
              </div>
            )}

            {/* ================================================================
                STEP 10: TRACK YOUR ORDER PAGE
            ================================================================ */}
            {currentWizardStep.key === 'track_order_page' && (
              <div className="space-y-5" data-testid="wizard-step-content-track_order_page">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {isBn
                        ? 'অর্ডার ট্র্যাকিং পেজের অপশনসমূহ (Track Your Order Page Options)'
                        : 'Track Your Order Page Options'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isBn
                        ? 'ট্র্যাক অর্ডার পেজে কোন কোন ফিচার ও বাটন সক্রিয় থাকবে তা নির্ধারণ করুন'
                        : 'Configure what customers see when tracking their order status'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn
                          ? '৭-ধাপের লাইভ অর্ডার স্ট্যাটাস স্টেপার'
                          : '7-Stage Order Progress Stepper'}
                      </span>
                      <input
                        type="checkbox"
                        checked={trackOrderPageOptions.showSevenStageStepper}
                        onChange={(e) =>
                          setTrackOrderPageOptions((p) => ({
                            ...p,
                            showSevenStageStepper: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn
                          ? 'লাইভ কুরিয়ার ট্র্যাকিং লিংক বাটন (Live Courier URL)'
                          : 'Live Courier Tracking URL Button'}
                      </span>
                      <input
                        type="checkbox"
                        checked={trackOrderPageOptions.showLiveCourierTrackingUrl}
                        onChange={(e) =>
                          setTrackOrderPageOptions((p) => ({
                            ...p,
                            showLiveCourierTrackingUrl: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'ইনভয়েস ভিউ ও প্রিন্ট অপশন' : 'Invoice View & Download Tab'}
                      </span>
                      <input
                        type="checkbox"
                        checked={trackOrderPageOptions.showDownloadInvoiceBtn}
                        onChange={(e) =>
                          setTrackOrderPageOptions((p) => ({
                            ...p,
                            showDownloadInvoiceBtn: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'অর্ডার ক্যানসেল ও রিটার্ন অপশন' : 'Cancel & Return Request Tabs'}
                      </span>
                      <input
                        type="checkbox"
                        checked={trackOrderPageOptions.showCancelAndReturnActions}
                        onChange={(e) =>
                          setTrackOrderPageOptions((p) => ({
                            ...p,
                            showCancelAndReturnActions: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>

                    <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between cursor-pointer">
                      <span className="text-xs font-bold text-slate-800">
                        {isBn ? 'হেল্প ও সাপোর্ট যোগাযোগ ট্যাব' : 'Direct Support Contact Tab'}
                      </span>
                      <input
                        type="checkbox"
                        checked={trackOrderPageOptions.showSupportQuickAction}
                        onChange={(e) =>
                          setTrackOrderPageOptions((p) => ({
                            ...p,
                            showSupportQuickAction: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 rounded text-purple-600"
                      />
                    </label>
                  </div>
                </div>

                {renderStudioStyleCardsGrid(
                  'track_order_page',
                  isBn
                    ? 'ট্র্যাক ইউর অর্ডার পেজ টেমপ্লেট নির্বাচন করুন'
                    : 'Select Track Your Order Page Template',
                  isBn
                    ? 'কাস্টমাররা অর্ডার ট্র্যাক করার সময় পেজটি কেমন দেখাবে তা সিলেক্ট করুন'
                    : 'Choose the visual layout for your Track Your Order page'
                )}
              </div>
            )}

            {/* ================================================================
                SEQUENTIAL STEP NAVIGATION FOOTER (PREVIOUS / NEXT / FINISH)
            ================================================================ */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div>
                {wizardStepIndex > 0 ? (
                  <button
                    type="button"
                    data-testid="wizard-prev-step-btn"
                    onClick={() => setWizardStepIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-extrabold cursor-pointer transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{isBn ? 'পূর্ববর্তী ধাপ (Previous)' : 'Previous Step'}</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
                    {isBn ? 'ধাপ ১: হেডার কনফিগারেশন' : 'Step 1: Header Configuration'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {wizardStepIndex < WIZARD_STEPS.length - 1 ? (
                  <button
                    type="button"
                    data-testid="wizard-next-step-btn"
                    onClick={() =>
                      setWizardStepIndex((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1))
                    }
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-sm transition"
                  >
                    <span>
                      {isBn
                        ? `পরবর্তী ধাপ: ${WIZARD_STEPS[wizardStepIndex + 1].title} (Next)`
                        : `Next: ${WIZARD_STEPS[wizardStepIndex + 1].title}`}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    data-testid="wizard-finish-publish-btn"
                    onClick={handlePublishStoreBuilderWizard}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-sm transition disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {saving
                        ? isBn
                          ? 'পাবলিশ হচ্ছে...'
                          : 'Publishing...'
                        : isBn
                          ? 'সম্পন্ন করুন ও পাবলিশ করুন (Save & Publish)'
                          : 'Finish & Publish Store'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Readymade Template Live Preview Modal */}
      {previewReadymadeTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex flex-col"
          data-testid="readymade-template-preview-modal"
        >
          <div className="px-4 sm:px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded bg-purple-600 text-xs font-extrabold">
                Template Preview
              </span>
              <span className="text-sm font-bold">
                {isBn ? previewReadymadeTemplate.nameBn : previewReadymadeTemplate.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenReadymadeTemplate(previewReadymadeTemplate)}
                data-testid="modal-open-template-btn"
                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Open Template
              </button>
              <button
                type="button"
                onClick={() => setPreviewReadymadeTemplate(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="bg-white mx-auto rounded-2xl shadow-2xl overflow-hidden max-w-6xl">
              <StorefrontTemplateEngine
                config={{
                  ...previewReadymadeTemplate.defaultSettings,
                  branding: {
                    ...previewReadymadeTemplate.defaultSettings.branding,
                    storeName: draft.storeInfo.storeName,
                  },
                }}
                products={products}
                lang={lang}
                isPreview={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* Full Live Storefront Preview Modal */}
      {showLiveStorefrontModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex flex-col">
          <div className="px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded bg-purple-600 text-xs font-extrabold">
                Live Storefront Preview
              </span>
              <span className="text-sm font-bold">{draft.storeInfo.storeName}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg ${
                  previewDevice === 'desktop' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 rounded-lg ${
                  previewDevice === 'tablet' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Tablet className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg ${
                  previewDevice === 'mobile' ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowLiveStorefrontModal(false)}
                className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div
              className={`bg-white mx-auto rounded-2xl shadow-2xl overflow-hidden ${
                previewDevice === 'mobile'
                  ? 'w-[375px]'
                  : previewDevice === 'tablet'
                    ? 'w-[768px]'
                    : 'w-full max-w-6xl'
              }`}
            >
              <StorefrontDynamicRenderer
                design={draft}
                store={{
                  id: effectiveStoreId,
                  slug: effectiveStoreSlug,
                  name: draft.storeInfo.storeName,
                }}
                products={products}
                lang={lang}
                isPreviewMode={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
