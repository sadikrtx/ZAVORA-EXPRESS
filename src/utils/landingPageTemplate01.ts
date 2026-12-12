export type LandingPageSectionId =
  | 'announcementBar'
  | 'mainHeadline'
  | 'heroImage'
  | 'productHighlight'
  | 'heroCta'
  | 'priceBanner'
  | 'benefitsSection'
  | 'secondaryCta'
  | 'lifestyleImageSection'
  | 'nextSectionHeading'
  | 'productShowcaseSection'
  | 'customerTrustBanner'
  | 'customerPhotoGallery'
  | 'orderFormHeaderSection'
  | 'productSelectionSection'
  | 'orderFormSection'
  | 'relatedProductsSection';

export interface LandingPageImageConfig {
  desktopUrl: string;
  mobileUrl?: string;
  altText: string;
  aspectRatio: '1:1' | '4:3' | '16:9' | '3:4' | 'auto';
  objectFit: 'cover' | 'contain';
  objectPosition: 'center' | 'top' | 'bottom';
  borderRadiusPx?: number;
  maskType?: 'sharp' | 'rounded' | 'curved';
  borderColor?: string;
  borderWidthPx?: number;
  customHeightPx?: number;
  customWidthPercent?: number;
}

export interface LandingPageCtaConfig {
  label: string;
  destination:
    | 'SCROLL_TO_ORDER'
    | 'GO_TO_CHECKOUT'
    | 'OPEN_PRODUCT_DETAILS'
    | 'EXTERNAL_URL';
  externalUrl?: string;
  backgroundColor: string;
  textColor: string;
  borderColor?: string;
  borderRadiusPx: number;
  shadowIntensity: 'none' | 'sm' | 'md' | 'lg';
}

export interface BenefitRepeatableItem {
  id: string;
  text: string;
}

export interface CustomerGalleryPhotoItem {
  id: string;
  imageUrl: string;
  caption?: string;
  customerName?: string;
}

export interface SelectableProductCardItem {
  id: string;
  enabled: boolean;
  linkedMarketplaceProductId?: string;
  name: string;
  variantLabel: string;
  price: number;
  originalPrice?: number;
  thumbnailUrl: string;
  badgeText?: string; // e.g., "জনপ্রিয়"
  badgeBgColor?: string;
  badgeTextColor?: string;
  isFeaturedPopular?: boolean;
  freeDeliveryEligible?: boolean;
}

export interface DeliveryOfferRulesConfig {
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  enableFreeDeliveryOnEligibleItem: boolean;
  freeDeliveryMinQuantity: number; // 0 = disabled
  freeDeliveryMinAmountBdt: number; // 0 = disabled
  promotionalDiscountBdt: number; // optional flat promo discount
}

export interface CustomSectionBlock {
  id: string;
  enabled: boolean;
  headingText: string;
  headingBgColor: string;
  headingTextColor: string;
  bodyText: string;
  bodyTextColor: string;
  image?: LandingPageImageConfig;
}

export interface LandingPageTemplate01Config {
  templateId: 'TEMPLATE_01_MOBILE_SALES';
  version: number;
  fontFamily?: string;

  // Connected Marketplace Product
  connectedProductId: string;
  connectedProductName: string;
  connectedProductPrice: number;
  connectedProductImage: string;

  // Ordered Sections & Visibility
  sectionOrder: LandingPageSectionId[];
  sectionVisibility: Record<LandingPageSectionId, boolean>;

  // 1A. Promotional Announcement Bar (Screenshot 01)
  announcementBar: {
    enabled: boolean;
    showAnnouncementText?: boolean;
    text: string;
    highlightedText: string;
    backgroundColor: string;
    textColor: string;
    highlightColor: string;
    showCountdownTimer?: boolean;
    timerMode?: 'DURATION' | 'DEADLINE';
    showTimerDays?: boolean;
    timerDays?: number;
    timerHours?: number;
    timerMinutes?: number;
    timerSeconds?: number;
    timerTargetIso?: string;
    timerPrefixText?: string;
    timerSubtitleText?: string;
    timerExpiredText?: string;
    timerNumberLanguage?: 'BN' | 'EN';
    timerBoxBgColor?: string;
    timerBoxTextColor?: string;
  };

  // 1B. Main Headline (Screenshot 01)
  mainHeadline: {
    enabled: boolean;
    coloredPrefix: string;
    prefixColor: string;
    mainText: string;
    mainTextColor: string;
    allowLineBreakAfterPrefix: boolean;
    subtitle: string;
    subtitleColor: string;
    alignment: 'left' | 'center' | 'right';
    fontSizeScale: 'md' | 'lg' | 'xl';
  };

  // 1C. Main Product Hero Image (Screenshot 01)
  heroImage: {
    enabled: boolean;
    image: LandingPageImageConfig;
    showOverlayBadge: boolean;
    overlayBadgeText: string;
    overlayBadgeBgColor: string;
    overlayBadgeTextColor: string;
    overlayBadgeUnderline: boolean;
    showFloatingContact: boolean;
    floatingContactPhone: string;
    floatingContactBgColor: string;
    floatingContactTextColor: string;
  };

  // 1D & 1E. Product Highlight & Information (Screenshot 01)
  productHighlight: {
    enabled: boolean;
    validityText: string;
    showBackgroundHighlight: boolean;
    backgroundColor: string;
    textColor: string;
    fontSize: 'md' | 'lg' | 'xl';
    alignment: 'left' | 'center' | 'right';
    descriptionText: string;
    descriptionTextColor: string;
    highlightedWords: string;
    highlightedWordsColor: string;
  };

  // 1F. Hero Call-to-Action Button (Screenshot 01)
  heroCta: LandingPageCtaConfig;

  // 1G. Price & Discount Banner (Screenshot 01)
  priceBanner: {
    enabled: boolean;
    originalPrice: number;
    discountPercentage: number;
    discountedPrice: number;
    regularPricePrefixText: string;
    regularPriceValueText: string;
    discountedPricePrefixText: string;
    discountedPriceValueText: string;
    backgroundColor: string;
    regularTextColor: string;
    discountedPriceHighlightColor: string;
    showRedCrossStrikethrough: boolean;
    showDecorativeYellowUnderline: boolean;
  };

  // 2A & 2B. Benefits Section (Screenshot 02)
  benefitsSection: {
    enabled: boolean;
    headingText: string;
    headingBackgroundColor: string;
    headingTextColor: string;
    iconType: 'ARROW_RIGHT' | 'CHECK' | 'STAR' | 'SPARKLE';
    iconBgColor: string;
    iconColor: string;
    textColor: string;
    fontSize: 'sm' | 'md' | 'lg';
    itemSpacing: 'compact' | 'normal' | 'relaxed';
    items: BenefitRepeatableItem[];
  };

  // 2C. Secondary Call-to-Action Button (Screenshot 02)
  secondaryCta: LandingPageCtaConfig;

  // 2D. Large Product / Lifestyle Image (Screenshot 02)
  lifestyleImageSection: {
    enabled: boolean;
    image: LandingPageImageConfig;
    captionText?: string;
  };

  // 2E. Next Section Heading ("কেন আমরা অন্যদের থেকে আলাদা?") (Screenshot 02/03 top)
  nextSectionHeading: {
    enabled: boolean;
    headingText: string;
    headingBackgroundColor: string;
    headingTextColor: string;
    showBrandBadge: boolean;
    brandBadgeText: string;
    brandBadgeSubtext?: string;
    bodyText: string;
    bodyTextColor: string;
    additionalPoints: string[];
  };

  // 3. Product Showcase Section (Screenshot 03)
  productShowcaseSection: {
    enabled: boolean;
    bannerHeadingText: string;
    bannerBgColor: string;
    bannerEdgeColor: string;
    bannerTextColor: string;
    bannerFontSize: 'md' | 'lg' | 'xl';
    bannerBorderRadiusPx: number;
    imageBgColor: string;
    mainImage: LandingPageImageConfig;
    additionalImages: LandingPageImageConfig[];
    iconType: 'ARROW_RIGHT' | 'CHECK' | 'STAR' | 'SPARKLE';
    iconBgColor: string;
    iconColor: string;
    iconSizePx: number;
    benefitTextColor: string;
    benefitFontSize: 'sm' | 'md' | 'lg';
    benefitItemSpacing: 'compact' | 'normal' | 'relaxed';
    benefits: BenefitRepeatableItem[];
    cta: LandingPageCtaConfig;
  };

  // 4. Customer Trust / Social Proof Banner (Screenshot 03 & 04)
  customerTrustBanner: {
    enabled: boolean;
    headingText: string;
    highlightedText: string;
    backgroundColor: string;
    textColor: string;
    highlightColor: string;
    fontSize: 'md' | 'lg' | 'xl';
    borderRadiusPx: number;
  };

  // 5. Customer Review & Photo Gallery (Screenshot 04)
  customerPhotoGallery: {
    enabled: boolean;
    sectionTitle?: string;
    layoutMode: 'GRID' | 'HORIZONTAL';
    columnsMobile: 3 | 4 | 5;
    aspectRatio: '3:4' | '1:1' | '4:3';
    gapSize: 'tight' | 'normal' | 'relaxed';
    photos: CustomerGalleryPhotoItem[];
  };

  // 6. Order Form Header & Delivery Offer Text (Screenshot 04)
  orderFormHeaderSection: {
    enabled: boolean;
    bannerText: string;
    bannerBgColor: string;
    bannerTextColor: string;
    bannerBorderRadiusPx: number;
    bannerFontSize: 'md' | 'lg' | 'xl';
    offerPrefixText: string;
    offerHighlightText: string;
    offerSuffixText: string;
    offerTextColor: string;
    offerHighlightColor: string;
    offerAlignment: 'left' | 'center' | 'right';
    offerFontSize: 'sm' | 'md' | 'lg';
  };

  // 7. Product Selection Section ("Your Products" cards - Screenshot 04)
  productSelectionSection: {
    enabled: boolean;
    sectionTitle: string;
    sectionBgColor: string;
    titleTextColor: string;
    selectionMode: 'SINGLE' | 'MULTIPLE';
    selectedBorderColor: string;
    cardBgColor: string;
    productCards: SelectableProductCardItem[];
    deliveryRules: DeliveryOfferRulesConfig;
  };

  // Custom Added Sections
  customSections: CustomSectionBlock[];

  // 8. Integrated Direct Order Form
  orderFormSection: {
    enabled: boolean;
    headingText: string;
    headingBgColor: string;
    headingTextColor: string;
    submitButtonText: string;
    submitButtonBgColor: string;
    submitButtonTextColor: string;
    insideDhakaCharge: number;
    outsideDhakaCharge: number;
    showAlternativePhone: boolean;
    showDistrictAndThana: boolean;
  };

  // 17. Related Products Section (Max 4 products, supports 1, 2, 3, or 4 items preview & layout)
  relatedProductsSection: {
    enabled: boolean;
    sectionTitle: string;
    showSubtitle?: boolean;
    sectionSubtitle?: string;
    displayCount?: 1 | 2 | 3 | 4;
    selectedProductIds: string[]; // Store product IDs (max 4)
    layoutMode: 'GRID' | 'SCROLL';
    ctaLabel?: string;
  };

  // Floating WhatsApp Contact
  floatingWhatsapp: {
    enabled: boolean;
    phoneNumber: string;
    welcomeMessage?: string;
  };
}

export interface LandingPageVersionEntry {
  versionId: string;
  savedAt: string;
  label: string;
  config: LandingPageTemplate01Config;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export interface AnnouncementCountdownResult {
  totalSecondsRemaining: number;
  days: number;
  hours: number;
  totalHours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  showDays: boolean;
  formattedBn: {
    days: string;
    hours: string;
    totalHours: string;
    minutes: string;
    seconds: string;
  };
  formattedEn: {
    days: string;
    hours: string;
    totalHours: string;
    minutes: string;
    seconds: string;
  };
}

export function calculateAnnouncementCountdown(params: {
  timerMode?: 'DURATION' | 'DEADLINE';
  showTimerDays?: boolean;
  timerDays?: number;
  timerHours?: number;
  timerMinutes?: number;
  timerSeconds?: number;
  timerTargetIso?: string;
  referenceStartMs: number;
  nowMs: number;
}): AnnouncementCountdownResult {
  const {
    timerMode = 'DURATION',
    showTimerDays = true,
    timerDays = 3,
    timerHours = 0,
    timerMinutes = 0,
    timerSeconds = 0,
    timerTargetIso,
    referenceStartMs,
    nowMs,
  } = params;

  let targetMs: number;
  if (timerMode === 'DEADLINE' && timerTargetIso) {
    const parsed = Date.parse(timerTargetIso);
    targetMs = Number.isFinite(parsed) ? parsed : referenceStartMs;
  } else {
    const d = showTimerDays === false ? 0 : Math.max(0, Number(timerDays) || 0);
    const h = Math.max(0, Number(timerHours) || 0);
    const m = Math.max(0, Number(timerMinutes) || 0);
    const s = Math.max(0, Number(timerSeconds) || 0);
    const totalDurationMs = (((d * 24 + h) * 60 + m) * 60 + s) * 1000;
    targetMs = referenceStartMs + totalDurationMs;
  }

  const diffMs = Math.max(0, targetMs - nowMs);
  const totalSecondsRemaining = Math.floor(diffMs / 1000);
  const isExpired = totalSecondsRemaining <= 0;

  const days = Math.floor(totalSecondsRemaining / 86400);
  const hours = Math.floor((totalSecondsRemaining % 86400) / 3600);
  const totalHours = Math.floor(totalSecondsRemaining / 3600);
  const displayHours = showTimerDays === false ? totalHours : hours;
  const minutes = Math.floor((totalSecondsRemaining % 3600) / 60);
  const seconds = totalSecondsRemaining % 60;

  const pad2 = (n: number) => String(n).padStart(2, '0');

  return {
    totalSecondsRemaining,
    days,
    hours: displayHours,
    totalHours,
    minutes,
    seconds,
    isExpired,
    showDays: showTimerDays !== false,
    formattedEn: {
      days: pad2(days),
      hours: pad2(displayHours),
      totalHours: pad2(totalHours),
      minutes: pad2(minutes),
      seconds: pad2(seconds),
    },
    formattedBn: {
      days: toBanglaDigits(pad2(days)),
      hours: toBanglaDigits(pad2(displayHours)),
      totalHours: toBanglaDigits(pad2(totalHours)),
      minutes: toBanglaDigits(pad2(minutes)),
      seconds: toBanglaDigits(pad2(seconds)),
    },
  };
}

export function calculatePromotionalDiscount(
  originalPrice: number,
  discountedPrice: number
): {
  originalPrice: number;
  discountedPrice: number;
  savingsAmount: number;
  discountPercent: number;
  isValidDiscount: boolean;
} {
  const orig = Number(originalPrice);
  const disc = Number(discountedPrice);
  if (!Number.isFinite(orig) || orig <= 0 || !Number.isFinite(disc) || disc < 0) {
    return {
      originalPrice: Math.max(0, orig || 0),
      discountedPrice: Math.max(0, disc || 0),
      savingsAmount: 0,
      discountPercent: 0,
      isValidDiscount: false,
    };
  }
  const clampedDisc = Math.min(orig, disc);
  const savingsAmount = Math.max(0, orig - clampedDisc);
  const discountPercent = Math.round((savingsAmount / orig) * 100);
  return {
    originalPrice: orig,
    discountedPrice: clampedDisc,
    savingsAmount,
    discountPercent,
    isValidDiscount: savingsAmount > 0,
  };
}

export function calculateDiscountedPriceFromPercent(
  originalPrice: number,
  discountPercent: number
): number {
  const orig = Number(originalPrice);
  const pct = Number(discountPercent);
  if (!Number.isFinite(orig) || orig <= 0) return 0;
  if (!Number.isFinite(pct) || pct <= 0) return orig;
  if (pct >= 100) return 0;
  return Math.round(orig * (1 - pct / 100));
}

export function reorderTemplateSections<T>(
  list: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    !Array.isArray(list) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return Array.isArray(list) ? [...list] : [];
  }
  const result = [...list];
  const [moved] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, moved);
  return result;
}

export interface SelectedProductOrderItemInput {
  card: SelectableProductCardItem;
  quantity: number;
}

export interface CalculatedTemplate01OrderSummary {
  subtotalBdt: number;
  totalQuantity: number;
  discountBdt: number;
  baseDeliveryChargeBdt: number;
  finalDeliveryChargeBdt: number;
  isFreeDeliveryApplied: boolean;
  freeDeliveryReason: string | null;
  totalPayableBdt: number;
}

export function calculateTemplate01OrderTotals(params: {
  selectedItems: SelectedProductOrderItemInput[];
  deliveryArea: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA';
  deliveryRules: DeliveryOfferRulesConfig;
}): CalculatedTemplate01OrderSummary {
  const { selectedItems, deliveryArea, deliveryRules } = params;
  const activeItems = selectedItems.filter(
    (item) => item.card && item.card.enabled && item.quantity > 0
  );

  const subtotalBdt = activeItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.card.price) || 0) * item.quantity,
    0
  );
  const totalQuantity = activeItems.reduce((sum, item) => sum + item.quantity, 0);

  const baseDeliveryChargeBdt =
    deliveryArea === 'INSIDE_DHAKA'
      ? Math.max(0, Number(deliveryRules.insideDhakaCharge) || 0)
      : Math.max(0, Number(deliveryRules.outsideDhakaCharge) || 0);

  let isFreeDeliveryApplied = false;
  let freeDeliveryReason: string | null = null;

  if (baseDeliveryChargeBdt === 0) {
    isFreeDeliveryApplied = true;
    freeDeliveryReason = 'FREE_DELIVERY_DEFAULT';
  } else if (
    deliveryRules.enableFreeDeliveryOnEligibleItem &&
    activeItems.some((item) => Boolean(item.card.freeDeliveryEligible))
  ) {
    isFreeDeliveryApplied = true;
    freeDeliveryReason = 'ELIGIBLE_ITEM_SELECTED';
  } else if (
    deliveryRules.freeDeliveryMinQuantity > 0 &&
    totalQuantity >= deliveryRules.freeDeliveryMinQuantity
  ) {
    isFreeDeliveryApplied = true;
    freeDeliveryReason = 'MIN_QUANTITY_MET';
  } else if (
    deliveryRules.freeDeliveryMinAmountBdt > 0 &&
    subtotalBdt >= deliveryRules.freeDeliveryMinAmountBdt
  ) {
    isFreeDeliveryApplied = true;
    freeDeliveryReason = 'MIN_AMOUNT_MET';
  }

  const finalDeliveryChargeBdt = isFreeDeliveryApplied ? 0 : baseDeliveryChargeBdt;
  const discountBdt = Math.min(
    subtotalBdt,
    Math.max(0, Number(deliveryRules.promotionalDiscountBdt) || 0)
  );
  const totalPayableBdt = Math.max(0, subtotalBdt - discountBdt + finalDeliveryChargeBdt);

  return {
    subtotalBdt,
    totalQuantity,
    discountBdt,
    baseDeliveryChargeBdt,
    finalDeliveryChargeBdt,
    isFreeDeliveryApplied,
    freeDeliveryReason,
    totalPayableBdt,
  };
}

export const DEFAULT_HERO_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=1000&q=85';

export const DEFAULT_LIFESTYLE_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=85';

export const DEFAULT_SHOWCASE_JAR_IMAGE =
  'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=900&q=85';

export const DEFAULT_SECTION_ORDER: LandingPageSectionId[] = [
  'announcementBar',
  'mainHeadline',
  'heroImage',
  'productHighlight',
  'heroCta',
  'priceBanner',
  'benefitsSection',
  'secondaryCta',
  'lifestyleImageSection',
  'nextSectionHeading',
  'productShowcaseSection',
  'customerTrustBanner',
  'customerPhotoGallery',
  'orderFormHeaderSection',
  'productSelectionSection',
  'orderFormSection',
  'relatedProductsSection',
];

export function createDefaultTemplate01Config(
  overrides?: Partial<LandingPageTemplate01Config>
): LandingPageTemplate01Config {
  const base: LandingPageTemplate01Config = {
    templateId: 'TEMPLATE_01_MOBILE_SALES',
    version: 2,
    fontFamily: "'Hind Siliguri', 'Inter', sans-serif",

    connectedProductId: '',
    connectedProductName: 'গরুর কিমার ঝালমুড়ি মসলা (1KG)',
    connectedProductPrice: 1190,
    connectedProductImage: DEFAULT_HERO_PRODUCT_IMAGE,

    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionVisibility: {
      announcementBar: true,
      mainHeadline: true,
      heroImage: true,
      productHighlight: true,
      heroCta: true,
      priceBanner: true,
      benefitsSection: true,
      secondaryCta: true,
      lifestyleImageSection: true,
      nextSectionHeading: true,
      productShowcaseSection: true,
      customerTrustBanner: true,
      customerPhotoGallery: true,
      orderFormHeaderSection: true,
      productSelectionSection: true,
      orderFormSection: true,
      relatedProductsSection: true,
    },

    announcementBar: {
      enabled: true,
      showAnnouncementText: true,
      text: 'আর মাত্র ৩ দিন ২১০ টাকা ডিস্কাউন্ট +',
      highlightedText: 'ফ্রি ডেলিভারি',
      backgroundColor: '#D1001F',
      textColor: '#FFFFFF',
      highlightColor: '#FACC15',
      showCountdownTimer: false,
      timerMode: 'DURATION',
      showTimerDays: true,
      timerDays: 3,
      timerHours: 5,
      timerMinutes: 45,
      timerSeconds: 0,
      timerTargetIso: '',
      timerPrefixText: 'অফারটি শেষ হতে বাকি:',
      timerSubtitleText: '',
      timerExpiredText: 'অফারটির সময় শেষ হয়েছে!',
      timerNumberLanguage: 'BN',
      timerBoxBgColor: '#8B0015',
      timerBoxTextColor: '#FACC15',
    },

    mainHeadline: {
      enabled: true,
      coloredPrefix: 'গরুর কিমার ঝালমুড়ি মসলা –',
      prefixColor: '#D1001F',
      mainText: 'ঝালমুড়ি মামার মুড়ি, এখন আপনার ঘরেই',
      mainTextColor: '#111827',
      allowLineBreakAfterPrefix: false,
      subtitle: '',
      subtitleColor: '#4B5563',
      alignment: 'center',
      fontSizeScale: 'xl',
    },

    heroImage: {
      enabled: true,
      image: {
        desktopUrl: DEFAULT_HERO_PRODUCT_IMAGE,
        mobileUrl: '',
        altText: 'গরুর কিমার ঝালমুড়ি মসলা ১ কেজি জার',
        aspectRatio: '4:3',
        objectFit: 'cover',
        objectPosition: 'center',
        borderRadiusPx: 0,
      },
      showOverlayBadge: true,
      overlayBadgeText: 'কি খাবেন নাকি?',
      overlayBadgeBgColor: '#E60000',
      overlayBadgeTextColor: '#FFFFFF',
      overlayBadgeUnderline: true,
      showFloatingContact: true,
      floatingContactPhone: '01600086210',
      floatingContactBgColor: '#D90000',
      floatingContactTextColor: '#FFFFFF',
    },

    productHighlight: {
      enabled: true,
      validityText: '(১২ মাস রেখে খেতে পারবেন)',
      showBackgroundHighlight: false,
      backgroundColor: '#FEE2E2',
      textColor: '#111827',
      fontSize: 'xl',
      alignment: 'center',
      descriptionText: '',
      descriptionTextColor: '#374151',
      highlightedWords: '',
      highlightedWordsColor: '#D1001F',
    },

    heroCta: {
      label: 'এখনি অর্ডার করুন',
      destination: 'SCROLL_TO_ORDER',
      backgroundColor: '#EE0000',
      textColor: '#FFFFFF',
      borderColor: '#FFFFFF',
      borderRadiusPx: 999,
      shadowIntensity: 'lg',
    },

    priceBanner: {
      enabled: true,
      originalPrice: 1400,
      discountPercentage: 15,
      discountedPrice: 1190,
      regularPricePrefixText: 'ঝালমুড়ি মসলার রেগুলার মূল্য',
      regularPriceValueText: '১৪০০ টাকা!',
      discountedPricePrefixText: '১৫ % ছাড়ে ১ কেজি মাত্র',
      discountedPriceValueText: '১১৯০ টাকা !',
      backgroundColor: '#085E0A',
      regularTextColor: '#FFFFFF',
      discountedPriceHighlightColor: '#FACC15',
      showRedCrossStrikethrough: true,
      showDecorativeYellowUnderline: true,
    },

    benefitsSection: {
      enabled: true,
      headingText: 'কেন আপনি আমাদের মসলাই অর্ডার করবেন?',
      headingBackgroundColor: '#FF6B00',
      headingTextColor: '#FFFFFF',
      iconType: 'ARROW_RIGHT',
      iconBgColor: '#3A5A14',
      iconColor: '#FFFFFF',
      textColor: '#111827',
      fontSize: 'md',
      itemSpacing: 'normal',
      items: [
        {
          id: 'ben-1',
          text: 'প্রাকৃতিক ও স্বাস্থ্যকর – কেমিক্যাল ও প্রিজারভেটিভ মুক্ত!',
        },
        {
          id: 'ben-2',
          text: 'বীফ কিমার অনন্য স্বাদ: আসল মশলায় পারফেক্ট মিশ্রণ!',
        },
        {
          id: 'ben-3',
          text: '১০০% খাঁটি উপাদান – কেমিক্যাল বা কৃত্রিম ফ্লেভার নেই !',
        },
        {
          id: 'ben-4',
          text: 'ব্যবহার একদম সহজ – ছিটিয়ে মেশান, মজায় খান! ব্যস!',
        },
        {
          id: 'ben-5',
          text: 'ঘরেই উপভোগ করুন আসল স্ট্রিট ফুড মুড়ির মজা!',
        },
      ],
    },

    secondaryCta: {
      label: 'এখনি অর্ডার করুন',
      destination: 'SCROLL_TO_ORDER',
      backgroundColor: '#EE0000',
      textColor: '#FFFFFF',
      borderColor: '#FFFFFF',
      borderRadiusPx: 999,
      shadowIntensity: 'lg',
    },

    lifestyleImageSection: {
      enabled: true,
      image: {
        desktopUrl: DEFAULT_LIFESTYLE_PRODUCT_IMAGE,
        mobileUrl: '',
        altText: 'ঝালমুড়ি পরিবেশন ছবি',
        aspectRatio: '1:1',
        objectFit: 'cover',
        objectPosition: 'center',
        borderRadiusPx: 18,
        borderColor: '#FF6B00',
        borderWidthPx: 2,
      },
      captionText: '',
    },

    nextSectionHeading: {
      enabled: true,
      headingText: 'কেন আমরা অন্যদের থেকে আলাদা?',
      headingBackgroundColor: '#FF6B00',
      headingTextColor: '#FFFFFF',
      showBrandBadge: true,
      brandBadgeText: 'ফুডদোকান',
      brandBadgeSubtext: 'খাবারে আসুক বিশুদ্ধতা',
      bodyText: '',
      bodyTextColor: '#1F2937',
      additionalPoints: [],
    },

    // Reference Screenshot 03: Product Showcase Section
    productShowcaseSection: {
      enabled: true,
      bannerHeadingText: 'বিফ কিমা ঝালমুড়ি মসলা',
      bannerBgColor: '#367C1E',
      bannerEdgeColor: '#FF6B00',
      bannerTextColor: '#FFFFFF',
      bannerFontSize: 'xl',
      bannerBorderRadiusPx: 12,
      imageBgColor: '#FFFFFF',
      mainImage: {
        desktopUrl: DEFAULT_SHOWCASE_JAR_IMAGE,
        mobileUrl: '',
        altText: 'বিফ কিমা ঝালমুড়ি মসলা প্যাক',
        aspectRatio: '1:1',
        objectFit: 'contain',
        objectPosition: 'center',
        borderRadiusPx: 12,
        customWidthPercent: 85,
      },
      additionalImages: [],
      iconType: 'ARROW_RIGHT',
      iconBgColor: '#3A5A14',
      iconColor: '#FFFFFF',
      iconSizePx: 26,
      benefitTextColor: '#111827',
      benefitFontSize: 'md',
      benefitItemSpacing: 'normal',
      benefits: [
        {
          id: 'sc-ben-1',
          text: 'আসল গরুর কিমা ও বিশেষ মসলায় দুর্দান্ত স্বাদের গ্যারান্টি!',
        },
        {
          id: 'sc-ben-2',
          text: '১০০% হোমমেড – সম্পূর্ণ ঘরে তৈরি, কোনো ফ্যাক্টরি প্রসেসিং নয়!',
        },
        {
          id: 'sc-ben-3',
          text: 'কেমিক্যাল মুক্ত ও নিরাপদ – নিশ্চিন্তে উপভোগ করুন!',
        },
        {
          id: 'sc-ben-4',
          text: 'নিজস্ব মসলা ও রেসিপি – পারফেক্ট স্বাদের গ্যারান্টি!',
        },
        {
          id: 'sc-ben-5',
          text: 'সবার জন্য উপযুক্ত – ছোট-বড় সবাই উপভোগ করুন!',
        },
        {
          id: 'sc-ben-6',
          text: 'নিশ্চিন্তে অর্ডার করুন – ডেলিভারি ম্যানের সামনে টেস্ট করে পছন্দ হলে মূল্য পরিশোধ করুন!',
        },
      ],
      cta: {
        label: 'এখনি অর্ডার করুন',
        destination: 'SCROLL_TO_ORDER',
        backgroundColor: '#EE0000',
        textColor: '#FFFFFF',
        borderColor: '#FFFFFF',
        borderRadiusPx: 999,
        shadowIntensity: 'lg',
      },
    },

    // Reference Screenshot 03 & 04: Customer Trust / Social Proof Banner
    customerTrustBanner: {
      enabled: true,
      headingText: 'বাংলাদেশ জুড়ে অসংখ্য সন্তুষ্ট ক্রেতা – আপনিও কি ট্রাই করেছেন?',
      highlightedText: '',
      backgroundColor: '#F46F15',
      textColor: '#FFFFFF',
      highlightColor: '#FACC15',
      fontSize: 'lg',
      borderRadiusPx: 16,
    },

    // Reference Screenshot 04: Customer Photo Gallery (Seller-uploaded photos)
    customerPhotoGallery: {
      enabled: true,
      sectionTitle: '',
      layoutMode: 'GRID',
      columnsMobile: 4,
      aspectRatio: '3:4',
      gapSize: 'tight',
      photos: [],
    },

    // Reference Screenshot 04: Order Form Header & Delivery Offer Instruction
    orderFormHeaderSection: {
      enabled: true,
      bannerText: 'অর্ডার কনফার্ম করতে নিচের ফর্মটি পূরণ করুন',
      bannerBgColor: '#F46F15',
      bannerTextColor: '#FFFFFF',
      bannerBorderRadiusPx: 16,
      bannerFontSize: 'lg',
      offerPrefixText: '(শুধুমাত্র ১ কেজি অর্ডার করলেই পাবেন',
      offerHighlightText: 'ডেলিভারি চার্জ ফ্রি',
      offerSuffixText: ')',
      offerTextColor: '#111827',
      offerHighlightColor: '#DC2626',
      offerAlignment: 'center',
      offerFontSize: 'lg',
    },

    // Reference Screenshot 04: Product Selection Section ("আপনার প্রোডাক্ট নির্বাচন করুন")
    productSelectionSection: {
      enabled: true,
      sectionTitle: 'আপনার প্রোডাক্ট নির্বাচন করুন',
      sectionBgColor: '#FCEEEE',
      titleTextColor: '#27272A',
      selectionMode: 'SINGLE',
      selectedBorderColor: '#C84B31',
      cardBgColor: '#FFFDFD',
      productCards: [
        {
          id: 'prod-card-1kg',
          enabled: true,
          linkedMarketplaceProductId: '',
          name: 'বিফ কিমা ঝাল মুড়ি মসলা - ১ কেজি',
          variantLabel: '১ কেজি',
          price: 1190,
          originalPrice: 1400,
          thumbnailUrl: DEFAULT_SHOWCASE_JAR_IMAGE,
          badgeText: 'জনপ্রিয়',
          badgeBgColor: '#C84B31',
          badgeTextColor: '#FFFFFF',
          isFeaturedPopular: true,
          freeDeliveryEligible: true,
        },
        {
          id: 'prod-card-500g',
          enabled: true,
          linkedMarketplaceProductId: '',
          name: 'বিফ কিমা ঝাল মুড়ি মসালা - ৫০০ গ্রাম × ১',
          variantLabel: '৫০০ গ্রাম × ১',
          price: 790,
          originalPrice: 950,
          thumbnailUrl: DEFAULT_SHOWCASE_JAR_IMAGE,
          badgeText: '',
          badgeBgColor: '#C84B31',
          badgeTextColor: '#FFFFFF',
          isFeaturedPopular: false,
          freeDeliveryEligible: false,
        },
      ],
      deliveryRules: {
        insideDhakaCharge: 70,
        outsideDhakaCharge: 130,
        enableFreeDeliveryOnEligibleItem: true,
        freeDeliveryMinQuantity: 0,
        freeDeliveryMinAmountBdt: 0,
        promotionalDiscountBdt: 0,
      },
    },

    customSections: [],

    orderFormSection: {
      enabled: true,
      headingText: 'ডেলিভারি ও কাস্টমার তথ্য',
      headingBgColor: '#D1001F',
      headingTextColor: '#FFFFFF',
      submitButtonText: 'অর্ডার কনফার্ম করুন',
      submitButtonBgColor: '#EE0000',
      submitButtonTextColor: '#FFFFFF',
      insideDhakaCharge: 70,
      outsideDhakaCharge: 130,
      showAlternativePhone: true,
      showDistrictAndThana: true,
    },

    relatedProductsSection: {
      enabled: true,
      sectionTitle: 'সম্পর্কিত অন্যান্য সেরা প্রোডাক্টসমূহ',
      showSubtitle: false,
      sectionSubtitle: 'আমাদের স্টোরের নির্বাচিত কালেকশন থেকে আপনার পছন্দের প্রোডাক্টটি বেছে নিন',
      displayCount: 4,
      selectedProductIds: [],
      layoutMode: 'GRID',
      ctaLabel: 'অর্ডার করুন',
    },

    floatingWhatsapp: {
      enabled: true,
      phoneNumber: '01600086210',
      welcomeMessage: 'আসসালামু আলাইকুম, আমি আপনাদের ল্যান্ডিং পেজ থেকে অর্ডার করতে চাই।',
    },
  };

  if (!overrides) return base;

  return {
    ...base,
    ...overrides,
    sectionVisibility: {
      ...base.sectionVisibility,
      ...(overrides.sectionVisibility || {}),
      orderFormSection: true,
    },
    orderFormSection: {
      ...base.orderFormSection,
      ...(overrides.orderFormSection || {}),
      enabled: true,
    },
  };
}

function stripHtmlToPlainText(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\r\n/g, '\n')
    .trim();
}

function extractDescriptionBulletLines(
  cleanDesc: string,
  specifications?: Array<{ key: string; value: string }> | Record<string, string>
): string[] {
  const lines: string[] = [];
  if (cleanDesc) {
    const rawParts = cleanDesc
      .split(/\n|[•●▪✔✓]|(?<=[।!?])\s+/)
      .map((s) => s.replace(/^[-*•●▪✔✓\d.)\s]+/, '').trim())
      .filter((s) => s.length >= 6);
    for (const part of rawParts) {
      if (lines.length < 6 && !lines.includes(part)) {
        lines.push(part);
      }
    }
  }
  if (Array.isArray(specifications)) {
    for (const spec of specifications) {
      if (spec?.key && spec?.value) {
        const line = `${spec.key.trim()}: ${spec.value.trim()}`;
        if (lines.length < 6 && !lines.includes(line)) {
          lines.push(line);
        }
      }
    }
  } else if (specifications && typeof specifications === 'object') {
    for (const [k, v] of Object.entries(specifications)) {
      if (k && v) {
        const line = `${k.trim()}: ${String(v).trim()}`;
        if (lines.length < 6 && !lines.includes(line)) {
          lines.push(line);
        }
      }
    }
  }
  return lines;
}

export function syncTemplate01WithProduct(
  config: LandingPageTemplate01Config,
  product: {
    id: string | number;
    name: string;
    price: number;
    originalPrice?: number;
    imageUrl?: string;
    description?: string;
    shortDescription?: string;
    subtitle?: string;
    variants?: any;
    specifications?: Array<{ key: string; value: string }> | Record<string, string>;
    freeShipping?: boolean;
  }
): LandingPageTemplate01Config {
  const discountedPrice = Number(product.price) || 1190;
  const originalPrice =
    product.originalPrice && Number(product.originalPrice) > discountedPrice
      ? Number(product.originalPrice)
      : Math.round(discountedPrice * 1.18);

  const calc = calculatePromotionalDiscount(originalPrice, discountedPrice);
  const heroImg = product.imageUrl || config.heroImage.image.desktopUrl;

  const cleanDesc = stripHtmlToPlainText(product.description || product.shortDescription);
  const cleanShortDesc = stripHtmlToPlainText(product.shortDescription || product.description);
  const summaryDescription =
    cleanShortDesc.length > 0
      ? cleanShortDesc.slice(0, 320)
      : cleanDesc.length > 0
        ? cleanDesc.slice(0, 320)
        : config.productHighlight.descriptionText;

  // Parse variants if available on the store product (supports string[], object[], or comma-separated string)
  interface NormalizedVariant {
    label: string;
    price: number;
    originalPrice: number;
    imageUrl?: string;
  }
  const parsedVariants: NormalizedVariant[] = [];
  if (Array.isArray(product.variants)) {
    for (const v of product.variants) {
      if (typeof v === 'string' && v.trim()) {
        parsedVariants.push({
          label: v.trim(),
          price: discountedPrice,
          originalPrice: calc.originalPrice,
        });
      } else if (v && typeof v === 'object') {
        const lbl = String(v.label || v.name || v.title || v.value || v.size || v.weight || '').trim();
        if (lbl) {
          const vPrice = Number(v.price || v.sellingPriceBdt || discountedPrice) || discountedPrice;
          const vOrig =
            Number(v.originalPrice || v.compareAtPriceBdt || v.regularPriceBdt || 0) > vPrice
              ? Number(v.originalPrice || v.compareAtPriceBdt || v.regularPriceBdt)
              : calc.originalPrice > vPrice
                ? calc.originalPrice
                : Math.round(vPrice * 1.18);
          parsedVariants.push({
            label: lbl,
            price: vPrice,
            originalPrice: vOrig,
            imageUrl: v.imageUrl || v.thumbnailUrl,
          });
        }
      }
    }
  } else if (typeof product.variants === 'string' && product.variants.trim().length > 0) {
    product.variants
      .split(/[,|/]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((lbl) => {
        parsedVariants.push({
          label: lbl,
          price: discountedPrice,
          originalPrice: calc.originalPrice,
        });
      });
  }

  let updatedCards: SelectableProductCardItem[];
  if (parsedVariants.length > 0) {
    updatedCards = parsedVariants.map((vItem, idx) => ({
      id: `prod-card-${product.id}-${idx + 1}`,
      enabled: true,
      linkedMarketplaceProductId: String(product.id),
      name: `${product.name} - ${vItem.label}`,
      variantLabel: vItem.label,
      price: vItem.price,
      originalPrice: vItem.originalPrice,
      thumbnailUrl: vItem.imageUrl || heroImg,
      badgeText: idx === 0 ? 'জনপ্রিয়' : '',
      badgeBgColor: '#C84B31',
      badgeTextColor: '#FFFFFF',
      isFeaturedPopular: idx === 0,
      freeDeliveryEligible: idx === 0 ? Boolean(product.freeShipping ?? true) : Boolean(product.freeShipping),
    }));
  } else {
    const isWeightFoodProduct =
      /(মসলা|mosla|masala|মধু|honey|ঘি|ghee|তেল|oil|আচার|চাল|ডাল|গুড়|বীজ|চা|কফি|বাদাম|কেজি|গ্রাম|kg|gm)/i.test(
        product.name
      );
    updatedCards = config.productSelectionSection.productCards.map((card, index) => {
      if (index === 0) {
        const optLabel = isWeightFoodProduct ? '১ কেজি' : 'স্ট্যান্ডার্ড প্যাক';
        const displayTitle = isWeightFoodProduct ? `${product.name} - ১ কেজি` : product.name;
        return {
          ...card,
          linkedMarketplaceProductId: String(product.id),
          name: displayTitle,
          variantLabel: optLabel,
          price: discountedPrice,
          originalPrice: calc.originalPrice,
          thumbnailUrl: heroImg,
          freeDeliveryEligible: product.freeShipping ?? card.freeDeliveryEligible,
        };
      }
      if (index === 1) {
        if (isWeightFoodProduct) {
          const halfPrice = Math.max(100, Math.round(discountedPrice * 0.65));
          const halfOrig = Math.max(halfPrice + 50, Math.round(calc.originalPrice * 0.68));
          return {
            ...card,
            linkedMarketplaceProductId: String(product.id),
            name: `${product.name} - ৫০০ গ্রাম`,
            variantLabel: '৫০০ গ্রাম',
            price: halfPrice,
            originalPrice: halfOrig,
            thumbnailUrl: heroImg,
          };
        }
        const comboPrice = Math.round(discountedPrice * 1.9);
        const comboOrig = Math.round(calc.originalPrice * 2);
        return {
          ...card,
          linkedMarketplaceProductId: String(product.id),
          name: `${product.name} (কম্বো প্যাক - ২টি)`,
          variantLabel: 'কম্বো প্যাক (২টি)',
          price: comboPrice,
          originalPrice: comboOrig,
          thumbnailUrl: heroImg,
          freeDeliveryEligible: true,
        };
      }
      return card;
    });
  }

  const extractedBullets = extractDescriptionBulletLines(cleanDesc, product.specifications);
  const updatedBenefitItems =
    extractedBullets.length > 0
      ? extractedBullets.map((line, i) => ({
          id: `ben-prod-${i + 1}`,
          text: line,
        }))
      : config.benefitsSection.items;

  const updatedShowcaseBenefits =
    extractedBullets.length > 0
      ? extractedBullets.map((line, i) => ({
          id: `sc-ben-prod-${i + 1}`,
          text: line,
        }))
      : config.productShowcaseSection.benefits;

  return {
    ...config,
    connectedProductId: String(product.id),
    connectedProductName: product.name,
    connectedProductPrice: discountedPrice,
    connectedProductImage: heroImg,
    announcementBar: {
      ...config.announcementBar,
      text: `আর মাত্র ৩ দিন ${toBanglaDigits(calc.savingsAmount)} টাকা ডিস্কাউন্ট +`,
    },
    mainHeadline: {
      ...config.mainHeadline,
      coloredPrefix: `${product.name} –`,
      mainText:
        product.subtitle ||
        (cleanShortDesc && cleanShortDesc.length <= 90
          ? cleanShortDesc
          : config.mainHeadline.mainText),
      subtitle: product.subtitle || cleanShortDesc || config.mainHeadline.subtitle,
    },
    heroImage: {
      ...config.heroImage,
      image: {
        ...config.heroImage.image,
        desktopUrl: heroImg,
        altText: product.name,
      },
    },
    productHighlight: {
      ...config.productHighlight,
      validityText: product.subtitle ? product.subtitle : config.productHighlight.validityText,
      descriptionText: cleanDesc.length > 0 ? cleanDesc : summaryDescription,
    },
    priceBanner: {
      ...config.priceBanner,
      originalPrice: calc.originalPrice,
      discountedPrice: calc.discountedPrice,
      discountPercentage: calc.discountPercent,
      regularPricePrefixText: `${product.name}-এর রেগুলার মূল্য`,
      regularPriceValueText: `${toBanglaDigits(calc.originalPrice)} টাকা!`,
      discountedPricePrefixText: `${toBanglaDigits(calc.discountPercent)}% ছাড়ে বিশেষ অফার মূল্য মাত্র`,
      discountedPriceValueText: `${toBanglaDigits(calc.discountedPrice)} টাকা !`,
    },
    benefitsSection: {
      ...config.benefitsSection,
      items: updatedBenefitItems,
    },
    lifestyleImageSection: {
      ...config.lifestyleImageSection,
      image: {
        ...config.lifestyleImageSection.image,
        desktopUrl: product.imageUrl || config.lifestyleImageSection.image.desktopUrl,
        altText: product.name,
      },
    },
    nextSectionHeading: {
      ...config.nextSectionHeading,
      bodyText: cleanDesc || config.nextSectionHeading.bodyText,
    },
    productShowcaseSection: {
      ...config.productShowcaseSection,
      bannerHeadingText: product.name,
      mainImage: {
        ...config.productShowcaseSection.mainImage,
        desktopUrl: heroImg,
        altText: product.name,
      },
      benefits: updatedShowcaseBenefits,
    },
    productSelectionSection: {
      ...config.productSelectionSection,
      productCards: updatedCards,
    },
  };
}

function mergeWithDefaults(partial: any): LandingPageTemplate01Config {
  const defaults = createDefaultTemplate01Config();
  if (!partial || typeof partial !== 'object') return defaults;

  // Ensure any newly introduced section IDs in DEFAULT_SECTION_ORDER are present in sectionOrder
  const existingOrder: LandingPageSectionId[] = Array.isArray(partial.sectionOrder)
    ? [...partial.sectionOrder]
    : [...DEFAULT_SECTION_ORDER];
  for (const secId of DEFAULT_SECTION_ORDER) {
    if (!existingOrder.includes(secId)) {
      const orderFormIdx = existingOrder.indexOf('orderFormSection');
      if (orderFormIdx !== -1 && secId !== 'orderFormSection') {
        existingOrder.splice(orderFormIdx, 0, secId);
      } else {
        existingOrder.push(secId);
      }
    }
  }

  const mergedVisibility: Record<LandingPageSectionId, boolean> = {
    ...defaults.sectionVisibility,
  };
  if (partial.sectionVisibility && typeof partial.sectionVisibility === 'object') {
    for (const secId of DEFAULT_SECTION_ORDER) {
      if (typeof partial.sectionVisibility[secId] === 'boolean') {
        mergedVisibility[secId] = partial.sectionVisibility[secId];
      }
    }
  }
  // Billing Address / Order Form must always remain enabled & visible
  mergedVisibility.orderFormSection = true;

  const mergedOrderForm = {
    ...defaults.orderFormSection,
    ...(partial.orderFormSection || {}),
    enabled: true,
  };
  if (
    mergedOrderForm.headingText === 'ডেলিভারি ও কাস্টমার তথ্য (Billing & Delivery Details)'
  ) {
    mergedOrderForm.headingText = 'ডেলিভারি ও কাস্টমার তথ্য';
  }

  const mergedProductSelection = {
    ...defaults.productSelectionSection,
    ...(partial.productSelectionSection || {}),
    productCards: Array.isArray(partial.productSelectionSection?.productCards)
      ? partial.productSelectionSection.productCards
      : defaults.productSelectionSection.productCards,
    deliveryRules: {
      ...defaults.productSelectionSection.deliveryRules,
      ...(partial.productSelectionSection?.deliveryRules || {}),
    },
  };
  if (mergedProductSelection.sectionTitle === 'Your Products') {
    mergedProductSelection.sectionTitle = 'আপনার প্রোডাক্ট নির্বাচন করুন';
  }

  return {
    ...defaults,
    ...partial,
    sectionOrder: existingOrder,
    sectionVisibility: mergedVisibility,
    announcementBar: { ...defaults.announcementBar, ...(partial.announcementBar || {}) },
    mainHeadline: { ...defaults.mainHeadline, ...(partial.mainHeadline || {}) },
    heroImage: {
      ...defaults.heroImage,
      ...(partial.heroImage || {}),
      image: { ...defaults.heroImage.image, ...(partial.heroImage?.image || {}) },
    },
    productHighlight: { ...defaults.productHighlight, ...(partial.productHighlight || {}) },
    heroCta: { ...defaults.heroCta, ...(partial.heroCta || {}) },
    priceBanner: { ...defaults.priceBanner, ...(partial.priceBanner || {}) },
    benefitsSection: {
      ...defaults.benefitsSection,
      ...(partial.benefitsSection || {}),
      items: Array.isArray(partial.benefitsSection?.items)
        ? partial.benefitsSection.items
        : defaults.benefitsSection.items,
    },
    secondaryCta: { ...defaults.secondaryCta, ...(partial.secondaryCta || {}) },
    lifestyleImageSection: {
      ...defaults.lifestyleImageSection,
      ...(partial.lifestyleImageSection || {}),
      image: {
        ...defaults.lifestyleImageSection.image,
        ...(partial.lifestyleImageSection?.image || {}),
      },
    },
    nextSectionHeading: {
      ...defaults.nextSectionHeading,
      ...(partial.nextSectionHeading || {}),
    },
    productShowcaseSection: {
      ...defaults.productShowcaseSection,
      ...(partial.productShowcaseSection || {}),
      mainImage: {
        ...defaults.productShowcaseSection.mainImage,
        ...(partial.productShowcaseSection?.mainImage || {}),
      },
      benefits: Array.isArray(partial.productShowcaseSection?.benefits)
        ? partial.productShowcaseSection.benefits
        : defaults.productShowcaseSection.benefits,
      cta: {
        ...defaults.productShowcaseSection.cta,
        ...(partial.productShowcaseSection?.cta || {}),
      },
    },
    customerTrustBanner: {
      ...defaults.customerTrustBanner,
      ...(partial.customerTrustBanner || {}),
    },
    customerPhotoGallery: {
      ...defaults.customerPhotoGallery,
      ...(partial.customerPhotoGallery || {}),
      photos: Array.isArray(partial.customerPhotoGallery?.photos)
        ? partial.customerPhotoGallery.photos
        : defaults.customerPhotoGallery.photos,
    },
    orderFormHeaderSection: {
      ...defaults.orderFormHeaderSection,
      ...(partial.orderFormHeaderSection || {}),
    },
    productSelectionSection: mergedProductSelection,
    orderFormSection: mergedOrderForm,
    relatedProductsSection: {
      ...defaults.relatedProductsSection,
      ...(partial.relatedProductsSection || {}),
      selectedProductIds: Array.isArray(partial.relatedProductsSection?.selectedProductIds)
        ? partial.relatedProductsSection.selectedProductIds.slice(0, 4)
        : defaults.relatedProductsSection.selectedProductIds,
    },
    floatingWhatsapp: {
      ...defaults.floatingWhatsapp,
      ...(partial.floatingWhatsapp || {}),
    },
  };
}

const LOCAL_STORAGE_KEY_PREFIX = 'connect_mp_lp_template01_v4_';

export function saveTemplate01ConfigLocal(
  storeId: string | number,
  slug: string,
  config: LandingPageTemplate01Config,
  label = 'Saved Version'
): LandingPageVersionEntry {
  const entry: LandingPageVersionEntry = {
    versionId: `ver_${Date.now()}`,
    savedAt: new Date().toISOString(),
    label,
    config: JSON.parse(JSON.stringify(config)),
  };

  try {
    const key = `${LOCAL_STORAGE_KEY_PREFIX}${storeId}_${slug}`;
    const existingRaw = localStorage.getItem(key);
    const parsed = existingRaw ? JSON.parse(existingRaw) : { versions: [] };
    const versions: LandingPageVersionEntry[] = Array.isArray(parsed.versions)
      ? parsed.versions
      : [];
    const updatedVersions = [entry, ...versions].slice(0, 12);
    localStorage.setItem(
      key,
      JSON.stringify({
        current: config,
        versions: updatedVersions,
      })
    );
  } catch {
    // ignore storage quota errors
  }

  return entry;
}

export function loadTemplate01ConfigLocal(
  storeId: string | number,
  slug: string
): {
  current: LandingPageTemplate01Config;
  versions: LandingPageVersionEntry[];
} | null {
  try {
    const key = `${LOCAL_STORAGE_KEY_PREFIX}${storeId}_${slug}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.current) {
      return {
        current: mergeWithDefaults(parsed.current),
        versions: Array.isArray(parsed.versions) ? parsed.versions : [],
      };
    }
  } catch {
    // ignore parse error
  }
  return null;
}

export function serializeTemplate01IntoLandingPagePayload(
  config: LandingPageTemplate01Config
): string {
  return JSON.stringify({
    __isTemplate01Config: true,
    config,
  });
}

export function parseTemplate01FromLandingPageRecord(
  lpRecord: any
): LandingPageTemplate01Config | null {
  if (!lpRecord) return null;
  try {
    if (lpRecord.bulletPointsJson) {
      const parsed = JSON.parse(lpRecord.bulletPointsJson);
      if (parsed && parsed.__isTemplate01Config && parsed.config) {
        return mergeWithDefaults(parsed.config);
      }
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0];
        if (typeof first === 'string' && first.includes('__isTemplate01Config')) {
          const inner = JSON.parse(first);
          if (inner && inner.__isTemplate01Config && inner.config) {
            return mergeWithDefaults(inner.config);
          }
        }
      }
    }
  } catch {
    // ignore parse error
  }
  return null;
}
