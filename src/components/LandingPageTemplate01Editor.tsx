import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Smartphone,
  Tablet,
  Monitor,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  Save,
  Send,
  History,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Layers,
  Palette,
  Type,
  Link2,
  Package,
  Copy,
  Check,
  Maximize2,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';
import {
  LandingPageTemplate01Config,
  LandingPageSectionId,
  LandingPageImageConfig,
  LandingPageCtaConfig,
  LandingPageVersionEntry,
  createDefaultTemplate01Config,
  syncTemplate01WithProduct,
  reorderTemplateSections,
  calculatePromotionalDiscount,
  calculateDiscountedPriceFromPercent,
  toBanglaDigits,
  saveTemplate01ConfigLocal,
  loadTemplate01ConfigLocal,
} from '../utils/landingPageTemplate01';
import { LandingPageTemplate01Renderer } from './LandingPageTemplate01Renderer';

interface StoreProductOption {
  id: number | string;
  title: string;
  titleBn?: string;
  sellingPriceBdt: number;
  compareAtPriceBdt?: number;
  regularPriceBdt?: number;
  originalPriceBdt?: number;
  imageUrl?: string;
  description?: string;
  shortDescription?: string;
  variants?: any[];
  specifications?: Record<string, string>;
  freeShipping?: boolean;
  sku?: string;
}

interface LandingPageTemplate01EditorProps {
  storeId?: number | string;
  storeSlug?: string;
  storeName?: string;
  lang?: 'bn' | 'en';
  initialLandingPageRecord?: any | null;
  initialConfig?: LandingPageTemplate01Config | null;
  initialProductId?: number | string;
  products: StoreProductOption[];
  onBack: () => void;
  onSaveLandingPage: (payload: {
    id?: number | null;
    title: string;
    slug: string;
    productId: number | string;
    templateType: string;
    headline: string;
    subheadline: string;
    heroImageUrl: string;
    ctaButtonText: string;
    offerBadgeText: string;
    specialPriceBdt: number;
    compareAtPriceBdt: number;
    bulletPoints: string[];
    urgencyText: string;
    guaranteeText: string;
    themePrimaryColor: string;
    status: 'PUBLISHED' | 'DRAFT';
    template01Config: LandingPageTemplate01Config;
  }) => Promise<void>;
  onCreateStoreProduct?: (customProd: {
    title: string;
    titleBn?: string;
    sellingPriceBdt: number;
    compareAtPriceBdt: number;
    category?: string;
    imageUrl?: string;
    description?: string;
    variants?: string[];
  }) => Promise<StoreProductOption | null>;
  onPlaceLiveOrder?: (orderPayload: any) => Promise<void>;
}

const SECTION_LABELS: Record<
  LandingPageSectionId,
  { title: string; titleBn: string; badge: string }
> = {
  announcementBar: {
    title: 'Promotional Announcement Bar',
    titleBn: 'প্রমোশনাল অ্যানাউন্সমেন্ট বার',
    badge: '1',
  },
  mainHeadline: {
    title: 'Main Headline',
    titleBn: 'মেইন হেডলাইন ও সাবটাইটেল',
    badge: '2',
  },
  heroImage: {
    title: 'Main Product Hero Image',
    titleBn: 'মেইন হিরো প্রোডাক্ট ইমেজ',
    badge: '3',
  },
  productHighlight: {
    title: 'Product Highlight & Validity Info',
    titleBn: 'প্রোডাক্ট হাইলাইট ও ডেসক্রিপশন',
    badge: '4',
  },
  heroCta: {
    title: 'Hero Call-to-Action Button',
    titleBn: 'হিরো অর্ডার বাটন',
    badge: '5',
  },
  priceBanner: {
    title: 'Green Price & Discount Banner',
    titleBn: 'মূল্য ও ডিসকাউন্ট ব্যানার',
    badge: '6',
  },
  benefitsSection: {
    title: 'Orange Benefits & Features List',
    titleBn: 'প্রোডাক্টের সুবিধাসমূহ ও বৈশিষ্ট্য',
    badge: '7',
  },
  secondaryCta: {
    title: 'Secondary Call-to-Action Button',
    titleBn: 'দ্বিতীয় অর্ডার বাটন',
    badge: '8',
  },
  lifestyleImageSection: {
    title: 'Large Product / Lifestyle Image',
    titleBn: 'প্রোডাক্ট লাইফস্টাইল ইমেজ',
    badge: '9',
  },
  nextSectionHeading: {
    title: 'Why Choose Us Section',
    titleBn: 'কেন আমাদের থেকে নিবেন সেকশন',
    badge: '10',
  },
  productShowcaseSection: {
    title: 'Product Showcase Section',
    titleBn: 'প্রোডাক্ট শোকেস ও বিস্তারিত',
    badge: '11',
  },
  customerTrustBanner: {
    title: 'Customer Trust / Social Proof Banner',
    titleBn: 'কাস্টমার ট্রাস্ট ও সোশ্যাল প্রুফ ব্যানার',
    badge: '12',
  },
  customerPhotoGallery: {
    title: 'Customer Review & Photo Gallery',
    titleBn: 'কাস্টমার রিভিউ ও ফটো গ্যালারি',
    badge: '13',
  },
  orderFormHeaderSection: {
    title: 'Order Form Header & Delivery Offer',
    titleBn: 'অর্ডার ফর্ম হেডার ও ডেলিভারি অফার',
    badge: '14',
  },
  productSelectionSection: {
    title: 'Product Selection Cards',
    titleBn: 'আপনার প্রোডাক্ট ও অপশন নির্বাচন',
    badge: '15',
  },
  orderFormSection: {
    title: 'Billing & Delivery Details',
    titleBn: 'ডেলিভারি ও বিলিং অ্যাড্রেস ফর্ম',
    badge: '16',
  },
  relatedProductsSection: {
    title: 'Related Products Section',
    titleBn: 'সম্পর্কিত অন্যান্য প্রোডাক্টসমূহ',
    badge: '17',
  },
};

export const LandingPageTemplate01Editor: React.FC<LandingPageTemplate01EditorProps> = ({
  storeId = 'default',
  storeSlug = 'my-store',
  storeName = 'Connect Store',
  lang = 'bn',
  initialLandingPageRecord = null,
  initialConfig = null,
  initialProductId,
  products = [],
  onBack,
  onSaveLandingPage,
  onCreateStoreProduct,
  onPlaceLiveOrder,
}) => {
  const buildProductSyncPayload = (found: StoreProductOption) => {
    const selling = Number(found.sellingPriceBdt) || 1190;
    const rawCompare =
      Number(found.compareAtPriceBdt) ||
      Number(found.regularPriceBdt) ||
      Number(found.originalPriceBdt) ||
      0;
    const compareAt = rawCompare > selling ? rawCompare : Math.round(selling * 1.18);
    return {
      id: found.id,
      name: found.titleBn || found.title,
      price: selling,
      originalPrice: compareAt,
      imageUrl: found.imageUrl,
      description: found.description,
      shortDescription: found.shortDescription,
      variants: found.variants,
      specifications: found.specifications,
      freeShipping: found.freeShipping,
    };
  };

  // Initialize Campaign Metadata
  const [editingId] = useState<number | null>(initialLandingPageRecord?.id || null);
  const [campaignTitle, setCampaignTitle] = useState<string>(() => {
    if (initialLandingPageRecord?.title) return initialLandingPageRecord.title;
    if (initialProductId) {
      const matched = products.find((p) => String(p.id) === String(initialProductId));
      if (matched) return `${matched.titleBn || matched.title} – স্পেশাল অফার`;
    }
    return 'গরুর কিমার ঝালমুড়ি মসলা – স্পেশাল অফার ক্যাম্পেইন';
  });
  const [campaignSlug, setCampaignSlug] = useState<string>(
    initialLandingPageRecord?.slug || `jhalmuri-mosla-${Math.floor(100 + Math.random() * 900)}`
  );

  // Initialize Template 01 Configuration
  const [config, setConfig] = useState<LandingPageTemplate01Config>(() => {
    if (initialConfig) return initialConfig;
    if (initialProductId) {
      const matched = products.find((p) => String(p.id) === String(initialProductId));
      if (matched) {
        const base = createDefaultTemplate01Config({
          connectedProductId: String(matched.id),
        });
        return syncTemplate01WithProduct(base, buildProductSyncPayload(matched));
      }
    }
    const localSaved = loadTemplate01ConfigLocal(
      storeId,
      initialLandingPageRecord?.slug || 'template01_draft'
    );
    if (localSaved?.current) return localSaved.current;
    return createDefaultTemplate01Config({
      connectedProductId: products[0]?.id ? String(products[0].id) : '',
    });
  });

  // Sync timer language when top-level app language changes
  const prevLangRef = useRef<'bn' | 'en'>(lang);
  useEffect(() => {
    if (prevLangRef.current !== lang) {
      prevLangRef.current = lang;
      const targetTimerLang: 'BN' | 'EN' = lang === 'en' ? 'EN' : 'BN';
      setConfig((prev) => {
        const currentPrefix = prev.announcementBar.timerPrefixText || '';
        const isDefaultPrefix =
          !currentPrefix ||
          currentPrefix === 'অফারটি শেষ হতে বাকি:' ||
          currentPrefix === 'Offer ends in:';
        const currentExpired = prev.announcementBar.timerExpiredText || '';
        const isDefaultExpired =
          !currentExpired ||
          currentExpired === 'অফারটির সময় শেষ হয়েছে!' ||
          currentExpired === 'Offer has expired!';
        return {
          ...prev,
          announcementBar: {
            ...prev.announcementBar,
            timerNumberLanguage: targetTimerLang,
            timerPrefixText: isDefaultPrefix
              ? targetTimerLang === 'BN'
                ? 'অফারটি শেষ হতে বাকি:'
                : 'Offer ends in:'
              : currentPrefix,
            timerExpiredText: isDefaultExpired
              ? targetTimerLang === 'BN'
                ? 'অফারটির সময় শেষ হয়েছে!'
                : 'Offer has expired!'
              : currentExpired,
          },
        };
      });
    }
  }, [lang]);

  // Version History Stack
  const [versionHistory, setVersionHistory] = useState<LandingPageVersionEntry[]>(() => {
    const localSaved = loadTemplate01ConfigLocal(
      storeId,
      initialLandingPageRecord?.slug || 'template01_draft'
    );
    return localSaved?.versions || [];
  });
  const [showVersionMenu, setShowVersionMenu] = useState(false);

  // Editor UI State
  const [selectedSectionId, setSelectedSectionId] =
    useState<LandingPageSectionId | null>('announcementBar');
  const [previewDevice, setPreviewDevice] = useState<'MOBILE' | 'TABLET' | 'DESKTOP'>('MOBILE');
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  const [savingState, setSavingState] = useState<'IDLE' | 'SAVING_DRAFT' | 'PUBLISHING' | 'SAVED'>(
    'IDLE'
  );
  const [imageSlotTab, setImageSlotTab] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [copiedPublicLink, setCopiedPublicLink] = useState(false);
  const [newGalleryPhotoUrl, setNewGalleryPhotoUrl] = useState('');
  const [previewExpandFullHeight, setPreviewExpandFullHeight] = useState(false);
  const [mobileWorkspaceView, setMobileWorkspaceView] = useState<'SPLIT' | 'EDITOR' | 'PREVIEW'>(
    'SPLIT'
  );
  const [showCampaignMetaMobile, setShowCampaignMetaMobile] = useState(false);
  const [showAllStepsGrid, setShowAllStepsGrid] = useState(false);
  const [openSubBlocks, setOpenSubBlocks] = useState<Record<string, boolean>>({});
  const [showCustomProductPanel, setShowCustomProductPanel] = useState(false);
  const [customProdSaving, setCustomProdSaving] = useState(false);
  const [customProdFeedback, setCustomProdFeedback] = useState<string | null>(null);
  const [customProdForm, setCustomProdForm] = useState({
    titleBn: '',
    subtitleBn: '১০০% খাঁটি ও প্রাকৃতিক উপাদানে তৈরি স্পেশাল অফার প্যাক',
    sellingPriceBdt: 990,
    compareAtPriceBdt: 1290,
    category: 'Food & Grocery',
    imageUrl:
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=85',
    description:
      '১০০% প্রিমিয়াম কোয়ালিটি এবং হাইজেনিক পরিবেশে প্রস্তুতকৃত স্পেশাল প্রোডাক্ট।\nসারাদেশে দ্রুত ক্যাশ অন ডেলিভারি সুবিধা।\nপণ্য হাতে পেয়ে দেখে মূল্য পরিশোধের নিশ্চয়তা।',
    variantsText: '৫০০ গ্রাম প্যাক, ১ কেজি ফ্যামিলি প্যাক',
  });
  const [isDeviceFileDragging, setIsDeviceFileDragging] = useState(false);
  const [showCustomProdUrlInput, setShowCustomProdUrlInput] = useState(false);

  const previewScrollContainerRef = useRef<HTMLDivElement>(null);
  const editorWorkspaceTopRef = useRef<HTMLDivElement>(null);

  const handleSelectSectionFromPreview = (sectionId: LandingPageSectionId) => {
    setSelectedSectionId(sectionId);
    setTimeout(() => {
      const accordionItem = document.querySelector(
        `[data-testid="lp-accordion-item-${sectionId}"]`
      ) as HTMLElement | null;
      if (accordionItem) {
        accordionItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 60);
  };

  const handleSelectAndScrollToSection = (
    sectionId: LandingPageSectionId,
    _toggleIfSame = false
  ) => {
    setSelectedSectionId(sectionId);
    // Keep preview in scrollable viewport mode so clicking Step 16 brings Step 16 to the TOP of the preview box without dragging the window to the bottom
    setPreviewExpandFullHeight(false);
    // Ensure section is visible if user clicks it to inspect/preview
    if (!config.sectionVisibility[sectionId]) {
      setConfig((prev) => ({
        ...prev,
        sectionVisibility: {
          ...prev.sectionVisibility,
          [sectionId]: true,
        },
      }));
    }
    setTimeout(() => {
      // Keep the editor/preview workspace aligned near the top of the browser viewport
      if (typeof window !== 'undefined' && window.scrollY > 180 && editorWorkspaceTopRef.current) {
        const rect = editorWorkspaceTopRef.current.getBoundingClientRect();
        if (rect.top < -40 || rect.top > 180) {
          window.scrollTo({
            top: Math.max(0, window.scrollY + rect.top - 12),
            behavior: 'smooth',
          });
        }
      }
      const container = previewScrollContainerRef.current;
      if (!container) return;
      const targetEl = container.querySelector(
        `[data-testid="lp-section-${sectionId}"]`
      ) as HTMLElement | null;
      if (targetEl) {
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const offsetTop = targetRect.top - containerRect.top + container.scrollTop - 8;
        container.scrollTo({ top: Math.max(0, offsetTop), behavior: 'smooth' });
      }
    }, 75);
  };

  const handleShowAllSections = () => {
    const defaults = createDefaultTemplate01Config();
    setConfig((prev) => ({
      ...prev,
      sectionOrder: [...defaults.sectionOrder],
      sectionVisibility: { ...defaults.sectionVisibility },
      announcementBar: { ...prev.announcementBar, enabled: true },
      mainHeadline: { ...prev.mainHeadline, enabled: true },
      heroImage: { ...prev.heroImage, enabled: true },
      productHighlight: { ...prev.productHighlight, enabled: true },
      priceBanner: { ...prev.priceBanner, enabled: true },
      benefitsSection: { ...prev.benefitsSection, enabled: true },
      lifestyleImageSection: { ...prev.lifestyleImageSection, enabled: true },
      nextSectionHeading: { ...prev.nextSectionHeading, enabled: true },
      productShowcaseSection: { ...prev.productShowcaseSection, enabled: true },
      customerTrustBanner: { ...prev.customerTrustBanner, enabled: true },
      customerPhotoGallery: { ...prev.customerPhotoGallery, enabled: true },
      orderFormHeaderSection: { ...prev.orderFormHeaderSection, enabled: true },
      productSelectionSection: { ...prev.productSelectionSection, enabled: true },
      orderFormSection: { ...prev.orderFormSection, enabled: true },
      relatedProductsSection: { ...prev.relatedProductsSection, enabled: true },
    }));
  };

  // Product Integration Handler
  const handleProductSelect = (productIdStr: string) => {
    if (productIdStr === 'CUSTOM_NEW' || productIdStr === 'CUSTOM_STANDALONE' || productIdStr === '') {
      setShowCustomProductPanel(true);
      setConfig((prev) => ({ ...prev, connectedProductId: 'CUSTOM_STANDALONE' }));
      return;
    }
    const found = products.find((p) => String(p.id) === String(productIdStr));
    if (!found) {
      setConfig((prev) => ({ ...prev, connectedProductId: productIdStr }));
      return;
    }
    setShowCustomProductPanel(false);
    const prodName = found.titleBn || found.title;
    setCampaignTitle(`${prodName} – স্পেশাল অফার`);
    setConfig((prev) => syncTemplate01WithProduct(prev, buildProductSyncPayload(found)));
  };

  // Apply Custom Product Standalone (Without Adding to Store Product List)
  const handleApplyCustomProductStandalone = () => {
    const prodName = customProdForm.titleBn.trim() || (lang === 'en' ? 'Special Offer Product' : 'স্পেশাল অফার প্রোডাক্ট');
    const selling = Math.max(1, Number(customProdForm.sellingPriceBdt) || 990);
    const compareAt = Math.max(selling + 50, Number(customProdForm.compareAtPriceBdt) || Math.round(selling * 1.2));
    const variantsList = customProdForm.variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setCampaignTitle(`${prodName} – স্পেশাল অফার`);
    setCampaignSlug(
      `${prodName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'custom-offer'}-${Math.floor(100 + Math.random() * 900)}`
    );
    setConfig((prev) =>
      syncTemplate01WithProduct(prev, {
        id: 'CUSTOM_STANDALONE',
        name: prodName,
        price: selling,
        originalPrice: compareAt,
        imageUrl: customProdForm.imageUrl.trim(),
        subtitle: customProdForm.subtitleBn.trim(),
        description: customProdForm.description.trim(),
        shortDescription: customProdForm.subtitleBn.trim() || customProdForm.description.split('\n')[0] || prodName,
        variants: variantsList.length > 0 ? variantsList : ['স্ট্যান্ডার্ড প্যাক'],
      })
    );
    setCustomProdFeedback(
      lang === 'en'
        ? 'Applied as Standalone Landing Page Product (Not added to Store Product List).'
        : 'স্টোরের প্রোডাক্ট লিস্টে যুক্ত না করেই ল্যান্ডিং পেজে প্রোডাক্টটি বসানো হয়েছে!'
    );
    setTimeout(() => setCustomProdFeedback(null), 4000);
  };

  // Add Custom Product to Store Product List AND Apply to Landing Page
  const handleSaveCustomProductToStoreAndApply = async () => {
    const prodName = customProdForm.titleBn.trim() || (lang === 'en' ? 'Special Offer Product' : 'স্পেশাল অফার প্রোডাক্ট');
    const selling = Math.max(1, Number(customProdForm.sellingPriceBdt) || 990);
    const compareAt = Math.max(selling + 50, Number(customProdForm.compareAtPriceBdt) || Math.round(selling * 1.2));
    const variantsList = customProdForm.variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setCustomProdSaving(true);
    try {
      let createdProd: StoreProductOption | null = null;
      if (onCreateStoreProduct) {
        createdProd = await onCreateStoreProduct({
          title: prodName,
          titleBn: prodName,
          sellingPriceBdt: selling,
          compareAtPriceBdt: compareAt,
          category: customProdForm.category || 'Food & Grocery',
          imageUrl: customProdForm.imageUrl.trim(),
          description: customProdForm.description.trim(),
          variants: variantsList.length > 0 ? variantsList : ['Standard'],
        });
      }
      const targetId = createdProd?.id ? String(createdProd.id) : 'CUSTOM_STANDALONE';
      setCampaignTitle(`${prodName} – স্পেশাল অফার`);
      setConfig((prev) =>
        syncTemplate01WithProduct(prev, {
          id: targetId,
          name: prodName,
          price: selling,
          originalPrice: compareAt,
          imageUrl: customProdForm.imageUrl.trim(),
          subtitle: customProdForm.subtitleBn.trim(),
          description: customProdForm.description.trim(),
          shortDescription: customProdForm.subtitleBn.trim() || customProdForm.description.split('\n')[0] || prodName,
          variants: variantsList.length > 0 ? variantsList : ['স্ট্যান্ডার্ড প্যাক'],
        })
      );
      setCustomProdFeedback(
        lang === 'en'
          ? 'Saved to Store Product List & applied to Landing Page!'
          : 'প্রোডাক্টটি আপনার স্টোরের প্রোডাক্ট লিস্টে যুক্ত হয়েছে এবং ল্যান্ডিং পেজে বসানো হয়েছে!'
      );
      setTimeout(() => {
        setCustomProdFeedback(null);
        setShowCustomProductPanel(false);
      }, 3000);
    } finally {
      setCustomProdSaving(false);
    }
  };

  // Section Reordering & Visibility
  const handleMoveSection = (index: number, direction: 'UP' | 'DOWN') => {
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    setConfig((prev) => ({
      ...prev,
      sectionOrder: reorderTemplateSections(prev.sectionOrder, index, targetIndex),
    }));
  };

  const handleToggleSectionVisibility = (sectionId: LandingPageSectionId) => {
    // Billing Address / Order Form cannot be turned off
    if (sectionId === 'orderFormSection') return;
    setConfig((prev) => ({
      ...prev,
      sectionVisibility: {
        ...prev.sectionVisibility,
        [sectionId]: !prev.sectionVisibility[sectionId],
      },
    }));
  };

  // Image Upload Helper (converts local file to Data URL)
  const handleFileUpload = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Multi-File Upload Helper for Customer Photo Gallery
  const handleMultipleFilesUpload = (
    files: FileList | null,
    onAllLoaded: (dataUrls: string[]) => void
  ) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const promises = fileArray.map(
      (f) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve(typeof reader.result === 'string' ? reader.result : '');
          };
          reader.readAsDataURL(f);
        })
    );
    Promise.all(promises).then((results) => {
      onAllLoaded(results.filter(Boolean));
    });
  };

  // Save Draft or Publish
  const handlePersist = async (status: 'DRAFT' | 'PUBLISHED') => {
    setSavingState(status === 'PUBLISHED' ? 'PUBLISHING' : 'SAVING_DRAFT');
    try {
      const savedEntry = saveTemplate01ConfigLocal(
        storeId,
        campaignSlug || 'template01_draft',
        config,
        status === 'PUBLISHED' ? 'Published Version' : 'Saved Draft'
      );
      setVersionHistory((prev) => [savedEntry, ...prev.slice(0, 9)]);

      const cleanSlug =
        campaignSlug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .replace(/-+/g, '-') || `lp-${Date.now()}`;

      await onSaveLandingPage({
        id: editingId,
        title: campaignTitle.trim() || config.connectedProductName || 'Landing Page Campaign',
        slug: cleanSlug,
        productId: config.connectedProductId || (products[0]?.id ?? ''),
        templateType: 'TEMPLATE_01_MOBILE_SALES',
        headline: `${config.mainHeadline.coloredPrefix} ${config.mainHeadline.mainText}`.trim(),
        subheadline: config.productHighlight.validityText || config.mainHeadline.subtitle,
        heroImageUrl: config.heroImage.image.desktopUrl,
        ctaButtonText: config.heroCta.label,
        offerBadgeText: `${config.announcementBar.text} ${config.announcementBar.highlightedText}`.trim(),
        specialPriceBdt: Number(config.priceBanner.discountedPrice) || 1190,
        compareAtPriceBdt: Number(config.priceBanner.originalPrice) || 1400,
        bulletPoints: config.benefitsSection.items.map((i) => i.text),
        urgencyText: config.announcementBar.text,
        guaranteeText: config.nextSectionHeading.headingText,
        themePrimaryColor: config.announcementBar.backgroundColor || '#D1001F',
        status,
        template01Config: config,
      });

      setSavingState('SAVED');
      setTimeout(() => setSavingState('IDLE'), 2200);
    } catch {
      setSavingState('IDLE');
    }
  };

  // Reusable Checkbox-Toggled Form Block (Shows form when checked, hides when unchecked)
  const renderCheckboxBlock = (
    blockKey: string,
    title: string,
    checked: boolean,
    onToggle: (nextChecked: boolean) => void,
    children: React.ReactNode,
    testId?: string
  ) => {
    const isBn = lang !== 'en';
    return (
      <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            {title}
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0">
            <input
              type="checkbox"
              data-testid={testId || `lp-checkbox-${blockKey}`}
              checked={checked}
              onChange={(e) => onToggle(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-800">
              {checked ? (isBn ? 'চালু' : 'ON') : isBn ? 'বন্ধ' : 'OFF'}
            </span>
          </label>
        </div>
        {checked && (
          <div className="pt-2.5 border-t border-slate-200/80 space-y-2.5">
            {children}
          </div>
        )}
      </div>
    );
  };

  const renderLocalCheckboxBlock = (
    blockKey: string,
    title: string,
    children: React.ReactNode,
    defaultChecked = true,
    testId?: string
  ) => {
    const isChecked = openSubBlocks[blockKey] ?? defaultChecked;
    return renderCheckboxBlock(
      blockKey,
      title,
      isChecked,
      (nextVal) => setOpenSubBlocks((prev) => ({ ...prev, [blockKey]: nextVal })),
      children,
      testId
    );
  };

  // Compact & Well-Proportioned Image Management Sub-Panel
  const renderImageManagerControls = (
    imageConfig: LandingPageImageConfig,
    onChange: (updated: LandingPageImageConfig) => void,
    label: string
  ) => {
    const activeUrl =
      imageSlotTab === 'MOBILE' ? imageConfig.mobileUrl || '' : imageConfig.desktopUrl;

    const updateUrl = (newUrl: string) => {
      if (imageSlotTab === 'MOBILE') {
        onChange({ ...imageConfig, mobileUrl: newUrl });
      } else {
        onChange({ ...imageConfig, desktopUrl: newUrl });
      }
    };

    const currentMask = imageConfig.maskType || 'rounded';

    const blockKey = `img-mgr-${label.replace(/\s+/g, '-').toLowerCase()}`;
    return renderLocalCheckboxBlock(
      blockKey,
      label,
      <div className="space-y-2">
        {/* Single Compact Header Row: Thumbnail + Action Buttons + Main/Mobile Switcher */}
        <div className="flex items-center justify-between gap-2 bg-slate-50/80 p-1.5 rounded-lg border border-slate-200/80">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
              {activeUrl ? (
                <img src={activeUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-4 h-4 text-slate-300" />
              )}
            </div>

            <div className="flex items-center gap-1">
              <label className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold cursor-pointer shadow-2xs transition-colors">
                <Upload className="w-3 h-3" />
                <span>{activeUrl ? 'Replace' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(e.target.files?.[0], (dataUrl) => updateUrl(dataUrl))
                  }
                />
              </label>
              {activeUrl && (
                <button
                  type="button"
                  onClick={() => updateUrl('')}
                  title="Remove Image"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600 text-[10px] font-bold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Remove</span>
                </button>
              )}
            </div>
          </div>

          {/* Compact Desktop / Mobile Switcher */}
          <div className="inline-flex rounded-md bg-white border border-slate-200 p-0.5 text-[10px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setImageSlotTab('DESKTOP')}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                imageSlotTab === 'DESKTOP'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Main
            </button>
            <button
              type="button"
              onClick={() => setImageSlotTab('MOBILE')}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                imageSlotTab === 'MOBILE'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mobile
            </button>
          </div>
        </div>

        {/* Compact Image URL Input */}
        <input
          type="text"
          value={activeUrl}
          onChange={(e) => updateUrl(e.target.value)}
          placeholder="https://example.com/product-image.jpg"
          className="w-full px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-800 focus:outline-none focus:border-red-500"
        />

        {/* Corner Mask Type (Rounded / Curved / Sharp) */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[10px] font-bold text-slate-600 shrink-0">
            Corner Mask Type
          </span>
          <div className="grid grid-cols-3 gap-1 flex-1 max-w-[210px]">
            {(['rounded', 'curved', 'sharp'] as const).map((mask) => (
              <button
                key={mask}
                type="button"
                onClick={() =>
                  onChange({
                    ...imageConfig,
                    maskType: mask,
                    borderRadiusPx: mask === 'sharp' ? 0 : mask === 'curved' ? 24 : 12,
                  })
                }
                className={`py-1 px-2 rounded-md border text-[10px] font-extrabold capitalize transition-all cursor-pointer ${
                  currentMask === mask
                    ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {mask}
              </button>
            ))}
          </div>
        </div>

        {/* Compact 3-Column Aspect Ratio, Fit & Position */}
        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
              Aspect Ratio
            </label>
            <select
              value={imageConfig.aspectRatio}
              onChange={(e) =>
                onChange({
                  ...imageConfig,
                  aspectRatio: e.target.value as LandingPageImageConfig['aspectRatio'],
                })
              }
              className="w-full px-1.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800"
            >
              <option value="1:1">1:1 Square</option>
              <option value="4:3">4:3 Standard</option>
              <option value="16:9">16:9 Wide</option>
              <option value="auto">Auto</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
              Crop / Fit
            </label>
            <select
              value={imageConfig.objectFit}
              onChange={(e) =>
                onChange({
                  ...imageConfig,
                  objectFit: e.target.value as LandingPageImageConfig['objectFit'],
                })
              }
              className="w-full px-1.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800"
            >
              <option value="contain">Contain</option>
              <option value="cover">Cover</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
              Position
            </label>
            <select
              value={imageConfig.objectPosition}
              onChange={(e) =>
                onChange({
                  ...imageConfig,
                  objectPosition: e.target.value as LandingPageImageConfig['objectPosition'],
                })
              }
              className="w-full px-1.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-800"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
        </div>
      </div>,
      true
    );
  };

  // Reusable CTA Button Configurator
  const renderCtaControls = (
    cta: LandingPageCtaConfig,
    onChange: (updated: LandingPageCtaConfig) => void,
    blockTitle = 'Call-to-Action Button Settings'
  ) =>
    renderLocalCheckboxBlock(
      `cta-${blockTitle.replace(/\s+/g, '-').toLowerCase()}`,
      blockTitle,
      <div className="space-y-2.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Button Label (Bangla/English)
          </label>
          <input
            type="text"
            value={cta.label}
            onChange={(e) => onChange({ ...cta, label: e.target.value })}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Button Action / Destination
          </label>
          <select
            value={cta.destination}
            onChange={(e) =>
              onChange({
                ...cta,
                destination: e.target.value as LandingPageCtaConfig['destination'],
              })
            }
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800 bg-white"
          >
            <option value="SCROLL_TO_ORDER">Scroll to Order Form (Recommended)</option>
            <option value="GO_TO_CHECKOUT">Go to Direct Store Checkout</option>
            <option value="OPEN_PRODUCT_DETAILS">Open Product Details</option>
            <option value="EXTERNAL_URL">Open External URL</option>
          </select>
        </div>

        {cta.destination === 'EXTERNAL_URL' && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              External Target URL
            </label>
            <input
              type="url"
              value={cta.externalUrl || ''}
              onChange={(e) => onChange({ ...cta, externalUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">Button Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cta.backgroundColor}
                onChange={(e) => onChange({ ...cta, backgroundColor: e.target.value })}
                className="w-7 h-7 rounded cursor-pointer border border-slate-200"
              />
              <span className="text-[11px] font-mono text-slate-600">{cta.backgroundColor}</span>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">Text Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={cta.textColor}
                onChange={(e) => onChange({ ...cta, textColor: e.target.value })}
                className="w-7 h-7 rounded cursor-pointer border border-slate-200"
              />
              <span className="text-[11px] font-mono text-slate-600">{cta.textColor}</span>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">Corner Radius</label>
            <select
              value={cta.borderRadiusPx}
              onChange={(e) => onChange({ ...cta, borderRadiusPx: Number(e.target.value) })}
              className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value={999}>Pill (Rounded)</option>
              <option value={14}>14px Modern</option>
              <option value={8}>8px Soft</option>
              <option value={0}>0px Sharp</option>
            </select>
          </div>
        </div>
      </div>,
      true
    );

  // Active Section Inspector Controls
  const renderActiveSectionInspector = () => {
    if (!selectedSectionId) return null;
    switch (selectedSectionId) {
      case 'announcementBar': {
        const bar = config.announcementBar;
        const activeTimerLang: 'BN' | 'EN' =
          bar.timerNumberLanguage || (lang === 'en' ? 'EN' : 'BN');
        const isBn = activeTimerLang === 'BN';
        const showPromoText = bar.showAnnouncementText !== false;
        const showTimerDays = bar.showTimerDays !== false;

        const handleSwitchTimerLanguage = (nextLang: 'BN' | 'EN') => {
          setConfig((prev) => {
            const currentPrefix = prev.announcementBar.timerPrefixText || '';
            const isDefaultPrefix =
              !currentPrefix ||
              currentPrefix === 'অফারটি শেষ হতে বাকি:' ||
              currentPrefix === 'Offer ends in:';
            const currentExpired = prev.announcementBar.timerExpiredText || '';
            const isDefaultExpired =
              !currentExpired ||
              currentExpired === 'অফারটির সময় শেষ হয়েছে!' ||
              currentExpired === 'Offer has expired!';
            return {
              ...prev,
              announcementBar: {
                ...prev.announcementBar,
                timerNumberLanguage: nextLang,
                timerPrefixText: isDefaultPrefix
                  ? nextLang === 'BN'
                    ? 'অফারটি শেষ হতে বাকি:'
                    : 'Offer ends in:'
                  : currentPrefix,
                timerExpiredText: isDefaultExpired
                  ? nextLang === 'BN'
                    ? 'অফারটির সময় শেষ হয়েছে!'
                    : 'Offer has expired!'
                  : currentExpired,
              },
            };
          });
        };

        return (
          <div className="space-y-3">
            {/* 1. Promotional Announcement Text & Bar Colors (Checkbox-Toggled) */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-900">
                  {isBn ? 'প্রমোশনাল অ্যানাউন্সমেন্ট টেক্সট' : 'Promotional Announcement Text'}
                </p>
                <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    data-testid="lp-announcement-text-toggle"
                    checked={showPromoText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        announcementBar: {
                          ...prev.announcementBar,
                          showAnnouncementText: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {showPromoText
                      ? isBn
                        ? 'চালু'
                        : 'Enabled'
                      : isBn
                        ? 'বন্ধ'
                        : 'Disabled'}
                  </span>
                </label>
              </div>

              {showPromoText && (
                <div className="space-y-3 pt-2.5 border-t border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn
                        ? 'প্রমোশনাল অ্যানাউন্সমেন্ট টেক্সট'
                        : 'Promotional Announcement Text'}
                    </label>
                    <input
                      type="text"
                      data-testid="lp-announcement-text-input"
                      value={bar.text}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          announcementBar: { ...prev.announcementBar, text: e.target.value },
                        }))
                      }
                      placeholder={
                        isBn
                          ? 'আর মাত্র ৩ দিন ২১০ টাকা ডিস্কাউন্ট +'
                          : 'Special discount available +'
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isBn
                        ? 'হাইলাইট করা শব্দ (ভিন্ন রঙের লেখা)'
                        : 'Highlighted Words (Different Color)'}
                    </label>
                    <input
                      type="text"
                      data-testid="lp-announcement-highlight-input"
                      value={bar.highlightedText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          announcementBar: {
                            ...prev.announcementBar,
                            highlightedText: e.target.value,
                          },
                        }))
                      }
                      placeholder={isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold"
                    />
                  </div>

                  {/* Bar Colors */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        {isBn ? 'বার ব্যাকগ্রাউন্ড' : 'Bar Background'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={bar.backgroundColor}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              announcementBar: {
                                ...prev.announcementBar,
                                backgroundColor: e.target.value,
                              },
                            }))
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                        />
                        <span className="text-[11px] font-mono">{bar.backgroundColor}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        {isBn ? 'মেইন টেক্সট' : 'Main Text'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={bar.textColor}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              announcementBar: { ...prev.announcementBar, textColor: e.target.value },
                            }))
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                        />
                        <span className="text-[11px] font-mono">{bar.textColor}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1">
                        {isBn ? 'হাইলাইট কালার' : 'Highlight Color'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={bar.highlightColor}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              announcementBar: {
                                ...prev.announcementBar,
                                highlightColor: e.target.value,
                              },
                            }))
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                        />
                        <span className="text-[11px] font-mono">{bar.highlightColor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Offer Countdown Timer Configuration (Checkbox-Toggled) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-red-50/70 border border-red-200">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <p
                    data-testid="lp-timer-header-title"
                    className="text-xs font-extrabold text-slate-900"
                  >
                    {isBn ? 'অফার কাউন্টডাউন টাইমার' : 'Offer Countdown Timer'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    data-testid="lp-announcement-timer-toggle"
                    checked={Boolean(bar.showCountdownTimer)}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        announcementBar: {
                          ...prev.announcementBar,
                          showCountdownTimer: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {bar.showCountdownTimer
                      ? isBn
                        ? 'চালু'
                        : 'Enabled'
                      : isBn
                        ? 'বন্ধ'
                        : 'Disabled'}
                  </span>
                </label>
              </div>

              {bar.showCountdownTimer && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  {/* Language Switcher (Bangla / English) */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700">
                      {isBn ? 'টাইমারের ভাষা' : 'Timer Language'}
                    </span>
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        data-testid="lp-timer-lang-bn"
                        onClick={() => handleSwitchTimerLanguage('BN')}
                        className={`px-3 py-1 rounded-md transition cursor-pointer ${
                          isBn
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        বাংলা
                      </button>
                      <button
                        type="button"
                        data-testid="lp-timer-lang-en"
                        onClick={() => handleSwitchTimerLanguage('EN')}
                        className={`px-3 py-1 rounded-md transition cursor-pointer ${
                          !isBn
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  {/* Timer Mode Switcher (Strictly Single-Language: Bangla OR English) */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      data-testid="lp-timer-mode-label"
                      className="text-[11px] font-bold text-slate-700"
                    >
                      {isBn ? 'টাইমার মোড' : 'Timer Mode'}
                    </span>
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        data-testid="lp-timer-mode-duration"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              timerMode: 'DURATION',
                            },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          (bar.timerMode || 'DURATION') === 'DURATION'
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? 'কত সময় বাকি' : 'Time Remaining'}
                      </button>
                      <button
                        type="button"
                        data-testid="lp-timer-mode-deadline"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              timerMode: 'DEADLINE',
                              timerTargetIso:
                                prev.announcementBar.timerTargetIso ||
                                new Date(Date.now() + 3 * 86400 * 1000)
                                  .toISOString()
                                  .slice(0, 16),
                            },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          bar.timerMode === 'DEADLINE'
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? 'নির্দিষ্ট তারিখ' : 'Specific Date'}
                      </button>
                    </div>
                  </div>

                  {/* Show Days vs Show Time Only Option */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                    <span className="text-[11px] font-bold text-slate-700">
                      {isBn ? 'সময় প্রদর্শনের ধরন' : 'Time Display Format'}
                    </span>
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        data-testid="lp-timer-show-days-true"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              showTimerDays: true,
                            },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          showTimerDays
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? 'দিন সহ সময় দেখান' : 'Show Days & Time'}
                      </button>
                      <button
                        type="button"
                        data-testid="lp-timer-show-days-false"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              showTimerDays: false,
                            },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          !showTimerDays
                            ? 'bg-red-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? 'শুধু সময় দেখান' : 'Show Time Only'}
                      </button>
                    </div>
                  </div>

                  {/* Duration Inputs OR Specific Date Picker (No Quick Presets) */}
                  {(bar.timerMode || 'DURATION') === 'DURATION' ? (
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-slate-700">
                        {isBn
                          ? 'অফারটি শেষ হতে কতক্ষণ বাকি আছে তা বসান'
                          : 'Set how much time is left before the offer ends'}
                      </label>
                      <div
                        className={`grid gap-2 ${
                          showTimerDays ? 'grid-cols-4' : 'grid-cols-3'
                        }`}
                      >
                        {showTimerDays && (
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              {isBn ? 'দিন' : 'Days'}
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={365}
                              data-testid="lp-timer-days-input"
                              value={bar.timerDays ?? 3}
                              onChange={(e) =>
                                setConfig((prev) => ({
                                  ...prev,
                                  announcementBar: {
                                    ...prev.announcementBar,
                                    timerDays: Math.max(0, Number(e.target.value) || 0),
                                  },
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-extrabold text-slate-900"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            {isBn ? 'ঘণ্টা' : 'Hours'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={showTimerDays ? 23 : 999}
                            data-testid="lp-timer-hours-input"
                            value={bar.timerHours ?? 5}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                announcementBar: {
                                  ...prev.announcementBar,
                                  timerHours: Math.max(
                                    0,
                                    Math.min(
                                      showTimerDays ? 23 : 999,
                                      Number(e.target.value) || 0
                                    )
                                  ),
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-extrabold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            {isBn ? 'মিনিট' : 'Minutes'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            data-testid="lp-timer-minutes-input"
                            value={bar.timerMinutes ?? 45}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                announcementBar: {
                                  ...prev.announcementBar,
                                  timerMinutes: Math.max(
                                    0,
                                    Math.min(59, Number(e.target.value) || 0)
                                  ),
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-extrabold text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            {isBn ? 'সেকেন্ড' : 'Seconds'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            data-testid="lp-timer-seconds-input"
                            value={bar.timerSeconds ?? 0}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                announcementBar: {
                                  ...prev.announcementBar,
                                  timerSeconds: Math.max(
                                    0,
                                    Math.min(59, Number(e.target.value) || 0)
                                  ),
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-extrabold text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-700">
                        {isBn
                          ? 'অফার শেষ হওয়ার নির্দিষ্ট তারিখ ও সময়'
                          : 'Offer End Date & Time'}
                      </label>
                      <input
                        type="datetime-local"
                        data-testid="lp-timer-deadline-input"
                        value={bar.timerTargetIso || ''}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              timerTargetIso: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-900"
                      />
                    </div>
                  )}

                  {/* Timer Label ("অফারটি শেষ হতে কতক্ষণ বাকি") */}
                  <div className="pt-1 border-t border-slate-200/80">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {isBn
                          ? 'অফারটি শেষ হতে কতক্ষণ বাকি (টাইমার টেক্সট)'
                          : 'How much time is left (Timer Label Text)'}
                      </label>
                      <input
                        type="text"
                        data-testid="lp-timer-prefix-input"
                        value={
                          bar.timerPrefixText ??
                          (isBn ? 'অফারটি শেষ হতে বাকি:' : 'Offer ends in:')
                        }
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            announcementBar: {
                              ...prev.announcementBar,
                              timerPrefixText: e.target.value,
                            },
                          }))
                        }
                        placeholder={isBn ? 'অফারটি শেষ হতে বাকি:' : 'Offer ends in:'}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      />
                    </div>
                  </div>

                  {/* Timer Box Colors */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {isBn ? 'টাইমার বক্স ব্যাকগ্রাউন্ড' : 'Timer Box Background'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={bar.timerBoxBgColor || '#8B0015'}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              announcementBar: {
                                ...prev.announcementBar,
                                timerBoxBgColor: e.target.value,
                              },
                            }))
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                        />
                        <span className="text-[11px] font-mono">
                          {bar.timerBoxBgColor || '#8B0015'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {isBn ? 'টাইমার সংখ্যার কালার' : 'Timer Digit Color'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={bar.timerBoxTextColor || '#FACC15'}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              announcementBar: {
                                ...prev.announcementBar,
                                timerBoxTextColor: e.target.value,
                              },
                            }))
                          }
                          className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                        />
                        <span className="text-[11px] font-mono">
                          {bar.timerBoxTextColor || '#FACC15'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'mainHeadline': {
        const hl = config.mainHeadline;
        return renderLocalCheckboxBlock(
          'main-headline-settings',
          'Main Headline Text & Colors',
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                First Colored Headline Part
              </label>
              <input
                type="text"
                value={hl.coloredPrefix}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    mainHeadline: { ...prev.mainHeadline, coloredPrefix: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Second Headline Part
              </label>
              <textarea
                rows={2}
                value={hl.mainText}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    mainHeadline: { ...prev.mainHeadline, mainText: e.target.value },
                  }))
                }
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hl.allowLineBreakAfterPrefix}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    mainHeadline: {
                      ...prev.mainHeadline,
                      allowLineBreakAfterPrefix: e.target.checked,
                    },
                  }))
                }
                className="rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span>Force line break between first and second headline parts</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Prefix Color
                </label>
                <input
                  type="color"
                  value={hl.prefixColor}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      mainHeadline: { ...prev.mainHeadline, prefixColor: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Main Text Color
                </label>
                <input
                  type="color"
                  value={hl.mainTextColor}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      mainHeadline: { ...prev.mainHeadline, mainTextColor: e.target.value },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Alignment
                </label>
                <select
                  value={hl.alignment}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      mainHeadline: {
                        ...prev.mainHeadline,
                        alignment: e.target.value as 'left' | 'center' | 'right',
                      },
                    }))
                  }
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="center">Center</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Font Size
                </label>
                <select
                  value={hl.fontSizeScale}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      mainHeadline: {
                        ...prev.mainHeadline,
                        fontSizeScale: e.target.value as 'md' | 'lg' | 'xl',
                      },
                    }))
                  }
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                  <option value="xl">Extra Large</option>
                </select>
              </div>
            </div>
          </div>
        );
      }

      case 'heroImage': {
        const hero = config.heroImage;
        return (
          <div className="space-y-2.5">
            {renderImageManagerControls(
              hero.image,
              (updatedImg) =>
                setConfig((prev) => ({
                  ...prev,
                  heroImage: { ...prev.heroImage, image: updatedImg },
                })),
              'Main Hero Product Image'
            )}

            {/* Overlay Promotional Brush Badge Controls */}
            {renderCheckboxBlock(
              'hero-overlay-badge',
              'Promotional Text Overlay Badge',
              hero.showOverlayBadge,
              (checked) =>
                setConfig((prev) => ({
                  ...prev,
                  heroImage: { ...prev.heroImage, showOverlayBadge: checked },
                })),
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={hero.overlayBadgeText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        heroImage: { ...prev.heroImage, overlayBadgeText: e.target.value },
                      }))
                    }
                    placeholder="কি খাবেন নাকি?"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={hero.overlayBadgeBgColor}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        heroImage: { ...prev.heroImage, overlayBadgeBgColor: e.target.value },
                      }))
                    }
                    className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono">{hero.overlayBadgeBgColor}</span>
                </div>
              </div>,
              'lp-hero-overlay-badge-toggle'
            )}

            {/* Floating Contact Phone Pill Controls */}
            {renderCheckboxBlock(
              'hero-floating-contact',
              'Floating Phone Number Pill on Hero Image',
              hero.showFloatingContact,
              (checked) =>
                setConfig((prev) => ({
                  ...prev,
                  heroImage: { ...prev.heroImage, showFloatingContact: checked },
                })),
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={hero.floatingContactPhone}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        heroImage: { ...prev.heroImage, floatingContactPhone: e.target.value },
                      }))
                    }
                    placeholder="01600086210"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={hero.floatingContactBgColor}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        heroImage: { ...prev.heroImage, floatingContactBgColor: e.target.value },
                      }))
                    }
                    className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono">{hero.floatingContactBgColor}</span>
                </div>
              </div>,
              'lp-hero-floating-contact-toggle'
            )}
          </div>
        );
      }

      case 'productHighlight': {
        const ph = config.productHighlight;
        return (
          <div className="space-y-2.5">
            {renderLocalCheckboxBlock(
              'product-highlight-validity',
              'Storage / Validity Highlight Text',
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={ph.validityText}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      productHighlight: { ...prev.productHighlight, validityText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                />
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Optional Additional Product Description
                  </label>
                  <textarea
                    rows={2}
                    value={ph.descriptionText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        productHighlight: {
                          ...prev.productHighlight,
                          descriptionText: e.target.value,
                        },
                      }))
                    }
                    placeholder="Add extra product description or storage instructions..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}

            {renderCheckboxBlock(
              'product-highlight-pill-bg',
              'Use Solid Pill Background Highlight',
              ph.showBackgroundHighlight,
              (checked) =>
                setConfig((prev) => ({
                  ...prev,
                  productHighlight: {
                    ...prev.productHighlight,
                    showBackgroundHighlight: checked,
                  },
                })),
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-600">Text Color:</span>
                <input
                  type="color"
                  value={ph.textColor}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      productHighlight: { ...prev.productHighlight, textColor: e.target.value },
                    }))
                  }
                  className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-[11px] font-mono">{ph.textColor}</span>
              </div>
            )}
          </div>
        );
      }

      case 'heroCta': {
        return renderCtaControls(
          config.heroCta,
          (updated) => setConfig((prev) => ({ ...prev, heroCta: updated })),
          'Hero Call-to-Action Button'
        );
      }

      case 'priceBanner': {
        const pb = config.priceBanner;

        const handleNumericPriceUpdate = (newOriginal: number, newDiscounted: number) => {
          const calc = calculatePromotionalDiscount(newOriginal, newDiscounted);
          setConfig((prev) => ({
            ...prev,
            priceBanner: {
              ...prev.priceBanner,
              originalPrice: newOriginal,
              discountedPrice: newDiscounted,
              discountPercentage: calc.discountPercent,
              regularPriceValueText: `${toBanglaDigits(newOriginal)} টাকা!`,
              discountedPricePrefixText: `${toBanglaDigits(calc.discountPercent)} % ছাড়ে ১ কেজি মাত্র`,
              discountedPriceValueText: `${toBanglaDigits(newDiscounted)} টাকা !`,
            },
          }));
        };

        return (
          <div className="space-y-2.5">
            {/* Numeric Pricing Auto-Sync */}
            {renderLocalCheckboxBlock(
              'price-banner-calculator',
              `Connected Promotional Pricing Calculator (${pb.discountPercentage}% OFF)`,
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Original Price (৳)
                  </label>
                  <input
                    type="number"
                    value={pb.originalPrice}
                    onChange={(e) =>
                      handleNumericPriceUpdate(Number(e.target.value) || 0, pb.discountedPrice)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={pb.discountPercentage}
                    onChange={(e) => {
                      const pct = Number(e.target.value) || 0;
                      const newDisc = calculateDiscountedPriceFromPercent(pb.originalPrice, pct);
                      handleNumericPriceUpdate(pb.originalPrice, newDisc);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Offer Price (৳)
                  </label>
                  <input
                    type="number"
                    value={pb.discountedPrice}
                    onChange={(e) =>
                      handleNumericPriceUpdate(pb.originalPrice, Number(e.target.value) || 0)
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-emerald-400 text-xs font-extrabold text-emerald-800"
                  />
                </div>
              </div>
            )}

            {/* Editable Bangla Display Texts & Colors */}
            {renderLocalCheckboxBlock(
              'price-banner-texts-colors',
              'Price Banner Display Texts & Colors',
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Regular Price Label Prefix
                    </label>
                    <input
                      type="text"
                      value={pb.regularPricePrefixText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            regularPricePrefixText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Regular Price Strikethrough Text
                    </label>
                    <input
                      type="text"
                      value={pb.regularPriceValueText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            regularPriceValueText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Discount Offer Prefix
                    </label>
                    <input
                      type="text"
                      value={pb.discountedPricePrefixText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            discountedPricePrefixText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Highlighted Yellow Price Text
                    </label>
                    <input
                      type="text"
                      value={pb.discountedPriceValueText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            discountedPriceValueText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pb.showRedCrossStrikethrough}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            showRedCrossStrikethrough: e.target.checked,
                          },
                        }))
                      }
                      className="rounded border-slate-300 text-red-600"
                    />
                    <span>Red Diagonal X Strikethrough</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pb.showDecorativeYellowUnderline}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            showDecorativeYellowUnderline: e.target.checked,
                          },
                        }))
                      }
                      className="rounded border-slate-300 text-red-600"
                    />
                    <span>Yellow Double Underline</span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Banner Background
                    </label>
                    <input
                      type="color"
                      value={pb.backgroundColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: { ...prev.priceBanner, backgroundColor: e.target.value },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Main Text Color
                    </label>
                    <input
                      type="color"
                      value={pb.regularTextColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: { ...prev.priceBanner, regularTextColor: e.target.value },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Offer Highlight
                    </label>
                    <input
                      type="color"
                      value={pb.discountedPriceHighlightColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          priceBanner: {
                            ...prev.priceBanner,
                            discountedPriceHighlightColor: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'benefitsSection': {
        const ben = config.benefitsSection;
        return (
          <div className="space-y-2.5">
            {renderLocalCheckboxBlock(
              'benefits-heading-style',
              'Orange Section Heading & Bullet Style',
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Orange Section Heading Text
                  </label>
                  <input
                    type="text"
                    value={ben.headingText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        benefitsSection: { ...prev.benefitsSection, headingText: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Header Bg Color
                    </label>
                    <input
                      type="color"
                      value={ben.headingBackgroundColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          benefitsSection: {
                            ...prev.benefitsSection,
                            headingBackgroundColor: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Bullet Icon Bg
                    </label>
                    <input
                      type="color"
                      value={ben.iconBgColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          benefitsSection: { ...prev.benefitsSection, iconBgColor: e.target.value },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">
                      Bullet Icon Style
                    </label>
                    <select
                      value={ben.iconType}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          benefitsSection: {
                            ...prev.benefitsSection,
                            iconType: e.target.value as any,
                          },
                        }))
                      }
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                    >
                      <option value="ARROW_RIGHT">Right Arrow (➔)</option>
                      <option value="CHECK">Checkmark (✓)</option>
                      <option value="STAR">Star (★)</option>
                      <option value="SPARKLE">Sparkle (✦)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Repeatable Benefit Items List */}
            {renderLocalCheckboxBlock(
              'benefits-bullet-items',
              `Repeatable Benefit Bullet Points (${ben.items.length})`,
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        benefitsSection: {
                          ...prev.benefitsSection,
                          items: [
                            ...prev.benefitsSection.items,
                            {
                              id: `ben-${Date.now()}`,
                              text: 'নতুন বৈশিষ্ট্য বা সুবিধা এখানে লিখুন!',
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Benefit</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {ben.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-1.5 p-1.5 rounded-lg bg-white border border-slate-200"
                    >
                      <span className="text-xs font-extrabold text-slate-400 w-5 text-center">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) => {
                          const updated = [...ben.items];
                          updated[idx] = { ...item, text: e.target.value };
                          setConfig((prev) => ({
                            ...prev,
                            benefitsSection: { ...prev.benefitsSection, items: updated },
                          }));
                        }}
                        className="flex-1 px-2.5 py-1 rounded bg-slate-50/70 border border-slate-200 text-xs font-semibold text-slate-800"
                      />
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const updated = reorderTemplateSections(ben.items, idx, idx - 1);
                          setConfig((prev) => ({
                            ...prev,
                            benefitsSection: { ...prev.benefitsSection, items: updated },
                          }));
                        }}
                        className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === ben.items.length - 1}
                        onClick={() => {
                          const updated = reorderTemplateSections(ben.items, idx, idx + 1);
                          setConfig((prev) => ({
                            ...prev,
                            benefitsSection: { ...prev.benefitsSection, items: updated },
                          }));
                        }}
                        className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = ben.items.filter((i) => i.id !== item.id);
                          setConfig((prev) => ({
                            ...prev,
                            benefitsSection: { ...prev.benefitsSection, items: updated },
                          }));
                        }}
                        className="p-1 rounded hover:bg-red-50 text-red-500 cursor-pointer"
                        title="Remove Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'secondaryCta': {
        return renderCtaControls(
          config.secondaryCta,
          (updated) => setConfig((prev) => ({ ...prev, secondaryCta: updated })),
          'Secondary Call-to-Action Button'
        );
      }

      case 'lifestyleImageSection': {
        const life = config.lifestyleImageSection;
        return (
          <div className="space-y-2.5">
            {renderImageManagerControls(
              life.image,
              (updatedImg) =>
                setConfig((prev) => ({
                  ...prev,
                  lifestyleImageSection: { ...prev.lifestyleImageSection, image: updatedImg },
                })),
              'Lifestyle / Served Product Image'
            )}

            {renderLocalCheckboxBlock(
              'lifestyle-image-border-mask',
              'Image Border & Corner Mask Settings',
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Border Color
                  </label>
                  <input
                    type="color"
                    value={life.image.borderColor || '#FF6B00'}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        lifestyleImageSection: {
                          ...prev.lifestyleImageSection,
                          image: {
                            ...prev.lifestyleImageSection.image,
                            borderColor: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full h-7 rounded cursor-pointer border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Border Width (px)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={life.image.borderWidthPx ?? 2}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        lifestyleImageSection: {
                          ...prev.lifestyleImageSection,
                          image: {
                            ...prev.lifestyleImageSection.image,
                            borderWidthPx: Number(e.target.value),
                          },
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Corner Radius (px)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={life.image.borderRadiusPx ?? 18}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        lifestyleImageSection: {
                          ...prev.lifestyleImageSection,
                          image: {
                            ...prev.lifestyleImageSection.image,
                            borderRadiusPx: Number(e.target.value),
                          },
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'nextSectionHeading': {
        const nextSec = config.nextSectionHeading;
        return (
          <div className="space-y-2.5">
            {renderLocalCheckboxBlock(
              'why-choose-us-heading',
              'Orange Section Heading & Supporting Text',
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Orange Section Heading ("কেন আমরা অন্যদের থেকে আলাদা?")
                  </label>
                  <input
                    type="text"
                    value={nextSec.headingText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        nextSectionHeading: {
                          ...prev.nextSectionHeading,
                          headingText: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Brand Badge Text
                    </label>
                    <input
                      type="text"
                      value={nextSec.brandBadgeText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          nextSectionHeading: {
                            ...prev.nextSectionHeading,
                            brandBadgeText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Header Background Color
                    </label>
                    <input
                      type="color"
                      value={nextSec.headingBackgroundColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          nextSectionHeading: {
                            ...prev.nextSectionHeading,
                            headingBackgroundColor: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Supporting Paragraph
                  </label>
                  <textarea
                    rows={2}
                    value={nextSec.bodyText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        nextSectionHeading: {
                          ...prev.nextSectionHeading,
                          bodyText: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
            )}

            {/* Custom Content Blocks Manager */}
            {renderLocalCheckboxBlock(
              'why-choose-us-custom-blocks',
              `Additional Content / Image Blocks (${config.customSections.length})`,
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        customSections: [
                          ...prev.customSections,
                          {
                            id: `custom-${Date.now()}`,
                            enabled: true,
                            headingText: 'আমাদের বিশেষত্ব ও কাস্টমার রিভিউ',
                            headingBgColor: '#FF6B00',
                            headingTextColor: '#FFFFFF',
                            bodyText: 'এখানে আপনার পণ্যের অতিরিক্ত বিবরণ বা ছবি যুক্ত করুন।',
                            bodyTextColor: '#111827',
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-600 text-white text-xs font-bold hover:bg-orange-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Content Block</span>
                  </button>
                </div>

                {config.customSections.map((cs, idx) => (
                  <div
                    key={cs.id}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Custom Block #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            customSections: prev.customSections.filter((item) => item.id !== cs.id),
                          }))
                        }
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Block
                      </button>
                    </div>
                    <input
                      type="text"
                      value={cs.headingText}
                      onChange={(e) => {
                        const next = [...config.customSections];
                        next[idx] = { ...cs, headingText: e.target.value };
                        setConfig((prev) => ({ ...prev, customSections: next }));
                      }}
                      placeholder="Block Heading"
                      className="w-full px-2.5 py-1.5 rounded bg-slate-50/70 border border-slate-200 text-xs font-bold"
                    />
                    <textarea
                      rows={2}
                      value={cs.bodyText}
                      onChange={(e) => {
                        const next = [...config.customSections];
                        next[idx] = { ...cs, bodyText: e.target.value };
                        setConfig((prev) => ({ ...prev, customSections: next }));
                      }}
                      placeholder="Block content text..."
                      className="w-full px-2.5 py-1.5 rounded bg-slate-50/70 border border-slate-200 text-xs"
                    />
                  </div>
                ))}
              </div>,
              config.customSections.length > 0
            )}
          </div>
        );
      }

      case 'productShowcaseSection': {
        const sc = config.productShowcaseSection;
        return (
          <div className="space-y-2.5">
            {/* A. Product Title Banner Controls */}
            {renderLocalCheckboxBlock(
              'showcase-title-banner',
              'A. Product Title Banner',
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Title Banner Heading Text
                  </label>
                  <input
                    type="text"
                    value={sc.bannerHeadingText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        productShowcaseSection: {
                          ...prev.productShowcaseSection,
                          bannerHeadingText: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                      Green Bg
                    </label>
                    <input
                      type="color"
                      value={sc.bannerBgColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productShowcaseSection: {
                            ...prev.productShowcaseSection,
                            bannerBgColor: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                      Orange Edge
                    </label>
                    <input
                      type="color"
                      value={sc.bannerEdgeColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productShowcaseSection: {
                            ...prev.productShowcaseSection,
                            bannerEdgeColor: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-7 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                      Font Size
                    </label>
                    <select
                      value={sc.bannerFontSize}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productShowcaseSection: {
                            ...prev.productShowcaseSection,
                            bannerFontSize: e.target.value as 'md' | 'lg' | 'xl',
                          },
                        }))
                      }
                      className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                    >
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                      <option value="xl">Extra Large</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                      Radius (px)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={36}
                      value={sc.bannerBorderRadiusPx}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productShowcaseSection: {
                            ...prev.productShowcaseSection,
                            bannerBorderRadiusPx: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* B. Main Product Image */}
            {renderImageManagerControls(
              sc.mainImage,
              (updatedImg) =>
                setConfig((prev) => ({
                  ...prev,
                  productShowcaseSection: {
                    ...prev.productShowcaseSection,
                    mainImage: updatedImg,
                  },
                })),
              'B. Main Product Showcase Image'
            )}

            {/* C. Repeatable Product Benefits List */}
            {renderLocalCheckboxBlock(
              'showcase-benefits-list',
              `C. Product Showcase Benefits (${sc.benefits.length})`,
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        productShowcaseSection: {
                          ...prev.productShowcaseSection,
                          benefits: [
                            ...prev.productShowcaseSection.benefits,
                            {
                              id: `sc-ben-${Date.now()}`,
                              text: 'নতুন পণ্যের বিশেষ সুবিধা এখানে লিখুন!',
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Benefit</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {sc.benefits.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-1.5 p-2 rounded-lg bg-white border border-slate-200"
                    >
                      <span className="text-xs font-extrabold text-slate-400 w-5 text-center pt-1.5">
                        {idx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) => {
                          const updated = [...sc.benefits];
                          updated[idx] = { ...item, text: e.target.value };
                          setConfig((prev) => ({
                            ...prev,
                            productShowcaseSection: {
                              ...prev.productShowcaseSection,
                              benefits: updated,
                            },
                          }));
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded bg-slate-50/70 border border-slate-200 text-xs font-semibold text-slate-800"
                      />
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const updated = reorderTemplateSections(sc.benefits, idx, idx - 1);
                            setConfig((prev) => ({
                              ...prev,
                              productShowcaseSection: {
                                ...prev.productShowcaseSection,
                                benefits: updated,
                              },
                            }));
                          }}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sc.benefits.length - 1}
                          onClick={() => {
                            const updated = reorderTemplateSections(sc.benefits, idx, idx + 1);
                            setConfig((prev) => ({
                              ...prev,
                              productShowcaseSection: {
                                ...prev.productShowcaseSection,
                                benefits: updated,
                              },
                            }));
                          }}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = sc.benefits.filter((i) => i.id !== item.id);
                            setConfig((prev) => ({
                              ...prev,
                              productShowcaseSection: {
                                ...prev.productShowcaseSection,
                                benefits: updated,
                              },
                            }));
                          }}
                          className="p-1 rounded hover:bg-red-50 text-red-500 cursor-pointer"
                          title="Remove Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* D. Showcase Order CTA Controls */}
            {renderCtaControls(
              sc.cta,
              (updatedCta) =>
                setConfig((prev) => ({
                  ...prev,
                  productShowcaseSection: {
                    ...prev.productShowcaseSection,
                    cta: updatedCta,
                  },
                })),
              'D. Product Showcase Order CTA Button'
            )}
          </div>
        );
      }

      case 'customerTrustBanner': {
        const tb = config.customerTrustBanner;
        return renderLocalCheckboxBlock(
          'customer-trust-banner-settings',
          'Customer Trust / Social Proof Banner Settings',
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Customer Trust / Social Proof Message
              </label>
              <textarea
                rows={2}
                value={tb.headingText}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    customerTrustBanner: {
                      ...prev.customerTrustBanner,
                      headingText: e.target.value,
                    },
                  }))
                }
                placeholder="বাংলাদেশ জুড়ে ৩০,০০০+ সন্তুষ্ট ক্রেতা – আপনিও কি ট্রাই করেছেন?"
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Optional Highlighted Text
              </label>
              <input
                type="text"
                value={tb.highlightedText}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    customerTrustBanner: {
                      ...prev.customerTrustBanner,
                      highlightedText: e.target.value,
                    },
                  }))
                }
                placeholder="Optional highlighted phrase..."
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Orange Bg Color
                </label>
                <input
                  type="color"
                  value={tb.backgroundColor}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      customerTrustBanner: {
                        ...prev.customerTrustBanner,
                        backgroundColor: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Text Color
                </label>
                <input
                  type="color"
                  value={tb.textColor}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      customerTrustBanner: {
                        ...prev.customerTrustBanner,
                        textColor: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-7 rounded cursor-pointer border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Corner Radius (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={36}
                  value={tb.borderRadiusPx}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      customerTrustBanner: {
                        ...prev.customerTrustBanner,
                        borderRadiusPx: Number(e.target.value) || 0,
                      },
                    }))
                  }
                  className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                />
              </div>
            </div>
          </div>
        );
      }

      case 'customerPhotoGallery': {
        const gal = config.customerPhotoGallery;
        return (
          <div className="space-y-2.5">
            {/* Upload Multiple Real Customer Photos */}
            {renderLocalCheckboxBlock(
              'customer-photos-upload-list',
              `Real Customer Photos (${gal.photos.length})`,
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-2xs shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photos</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) =>
                        handleMultipleFilesUpload(e.target.files, (dataUrls) => {
                          const newItems = dataUrls.map((url, idx) => ({
                            id: `cust-photo-${Date.now()}-${idx}`,
                            imageUrl: url,
                            caption: '',
                            customerName: '',
                          }));
                          setConfig((prev) => ({
                            ...prev,
                            customerPhotoGallery: {
                              ...prev.customerPhotoGallery,
                              photos: [...prev.customerPhotoGallery.photos, ...newItems],
                            },
                          }));
                        })
                      }
                    />
                  </label>

                  <input
                    type="text"
                    value={newGalleryPhotoUrl}
                    onChange={(e) => setNewGalleryPhotoUrl(e.target.value)}
                    placeholder="Or paste photo URL..."
                    className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGalleryPhotoUrl.trim()) return;
                      setConfig((prev) => ({
                        ...prev,
                        customerPhotoGallery: {
                          ...prev.customerPhotoGallery,
                          photos: [
                            ...prev.customerPhotoGallery.photos,
                            {
                              id: `cust-photo-${Date.now()}`,
                              imageUrl: newGalleryPhotoUrl.trim(),
                              caption: '',
                              customerName: '',
                            },
                          ],
                        },
                      }));
                      setNewGalleryPhotoUrl('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    Add URL
                  </button>
                </div>

                {/* Individual Photo Management List */}
                {gal.photos.length > 0 && (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {gal.photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-slate-200"
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.customerName || `Photo ${idx + 1}`}
                          className="w-10 h-11 rounded object-cover border border-slate-200 shrink-0"
                        />
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={photo.customerName || ''}
                            onChange={(e) => {
                              const updated = [...gal.photos];
                              updated[idx] = { ...photo, customerName: e.target.value };
                              setConfig((prev) => ({
                                ...prev,
                                customerPhotoGallery: {
                                  ...prev.customerPhotoGallery,
                                  photos: updated,
                                },
                              }));
                            }}
                            placeholder="Customer Name"
                            className="px-2 py-1 rounded bg-slate-50/70 border border-slate-200 text-[11px]"
                          />
                          <input
                            type="text"
                            value={photo.caption || ''}
                            onChange={(e) => {
                              const updated = [...gal.photos];
                              updated[idx] = { ...photo, caption: e.target.value };
                              setConfig((prev) => ({
                                ...prev,
                                customerPhotoGallery: {
                                  ...prev.customerPhotoGallery,
                                  photos: updated,
                                },
                              }));
                            }}
                            placeholder="Caption / Phone badge"
                            className="px-2 py-1 rounded bg-slate-50/70 border border-slate-200 text-[11px]"
                          />
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const updated = reorderTemplateSections(gal.photos, idx, idx - 1);
                              setConfig((prev) => ({
                                ...prev,
                                customerPhotoGallery: {
                                  ...prev.customerPhotoGallery,
                                  photos: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === gal.photos.length - 1}
                            onClick={() => {
                              const updated = reorderTemplateSections(gal.photos, idx, idx + 1);
                              setConfig((prev) => ({
                                ...prev,
                                customerPhotoGallery: {
                                  ...prev.customerPhotoGallery,
                                  photos: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = gal.photos.filter((p) => p.id !== photo.id);
                              setConfig((prev) => ({
                                ...prev,
                                customerPhotoGallery: {
                                  ...prev.customerPhotoGallery,
                                  photos: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-red-50 text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Gallery Layout Controls */}
            {renderLocalCheckboxBlock(
              'customer-photos-layout-controls',
              'Gallery Layout & Grid Settings',
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Layout Mode
                  </label>
                  <select
                    value={gal.layoutMode}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        customerPhotoGallery: {
                          ...prev.customerPhotoGallery,
                          layoutMode: e.target.value as 'GRID' | 'HORIZONTAL',
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="GRID">Multi-Row Grid</option>
                    <option value="HORIZONTAL">Horizontal Strip</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Mobile Columns
                  </label>
                  <select
                    value={gal.columnsMobile}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        customerPhotoGallery: {
                          ...prev.customerPhotoGallery,
                          columnsMobile: Number(e.target.value) as 3 | 4 | 5,
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value={5}>5 per row</option>
                    <option value={4}>4 per row</option>
                    <option value={3}>3 per row</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Aspect Ratio
                  </label>
                  <select
                    value={gal.aspectRatio}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        customerPhotoGallery: {
                          ...prev.customerPhotoGallery,
                          aspectRatio: e.target.value as '3:4' | '1:1' | '4:3',
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="3:4">3:4 Portrait</option>
                    <option value="1:1">1:1 Square</option>
                    <option value="4:3">4:3 Landscape</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Gap Spacing
                  </label>
                  <select
                    value={gal.gapSize}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        customerPhotoGallery: {
                          ...prev.customerPhotoGallery,
                          gapSize: e.target.value as 'tight' | 'normal' | 'relaxed',
                        },
                      }))
                    }
                    className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="tight">Tight (3px)</option>
                    <option value="normal">Normal (8px)</option>
                    <option value="relaxed">Relaxed (12px)</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'orderFormHeaderSection': {
        const hdr = config.orderFormHeaderSection;
        return (
          <div className="space-y-2.5">
            {renderLocalCheckboxBlock(
              'order-header-banner-text',
              'Orange Order Header Banner Text',
              <input
                type="text"
                value={hdr.bannerText}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    orderFormHeaderSection: {
                      ...prev.orderFormHeaderSection,
                      bannerText: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
              />
            )}

            {renderLocalCheckboxBlock(
              'order-header-delivery-offer',
              'Delivery Offer / Instruction Text Below Header',
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    First Part (Black Text)
                  </label>
                  <input
                    type="text"
                    value={hdr.offerPrefixText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        orderFormHeaderSection: {
                          ...prev.orderFormHeaderSection,
                          offerPrefixText: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Highlighted Words (Red Text)
                    </label>
                    <input
                      type="text"
                      value={hdr.offerHighlightText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          orderFormHeaderSection: {
                            ...prev.orderFormHeaderSection,
                            offerHighlightText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-red-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Closing Suffix
                    </label>
                    <input
                      type="text"
                      value={hdr.offerSuffixText}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          orderFormHeaderSection: {
                            ...prev.orderFormHeaderSection,
                            offerSuffixText: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'productSelectionSection': {
        const ps = config.productSelectionSection;
        const rules = ps.deliveryRules;
        const isBnPs = lang !== 'en';
        return (
          <div className="space-y-3">
            {/* Store Product Quick Auto-Fill & Option Importer */}
            <div className="p-3 rounded-xl bg-red-50/60 border border-red-200/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-900">
                  {isBnPs
                    ? 'স্টোরের প্রোডাক্ট সিলেক্ট করুন (অটোমেটিক তথ্য ও মূল্য বসবে)'
                    : 'Select Store Product (Auto-Fill Details & Price)'}
                </label>
                <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold shrink-0">
                  {isBnPs ? 'স্মার্ট সিঙ্ক' : 'Smart Sync'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-8">
                  <select
                    data-testid="lp-step15-store-product-select"
                    value={config.connectedProductId}
                    onChange={(e) => handleProductSelect(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:border-red-500 focus:outline-none"
                  >
                    <option value="CUSTOM_STANDALONE">
                      {isBnPs
                        ? '-- কাস্টম / র‍্যান্ডম প্রোডাক্ট (নিজে তৈরি করুন) --'
                        : '-- Custom / Standalone Product (Create New) --'}
                    </option>
                    {products.map((prod) => (
                      <option key={prod.id} value={String(prod.id)}>
                        {prod.titleBn || prod.title} — ৳{prod.sellingPriceBdt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4 flex gap-1.5">
                  <button
                    type="button"
                    data-testid="lp-step15-toggle-custom-product-btn"
                    onClick={() => setShowCustomProductPanel((v) => !v)}
                    className="flex-1 px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>{isBnPs ? 'কাস্টম প্রোডাক্ট' : 'Custom Product'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="lp-add-store-product-as-option-btn"
                    onClick={() => {
                      const found = products.find(
                        (p) => String(p.id) === String(config.connectedProductId)
                      );
                      const selling = found ? Number(found.sellingPriceBdt) || 990 : 990;
                      const regPrice =
                        found &&
                        (Number(found.compareAtPriceBdt) ||
                          Number(found.regularPriceBdt) ||
                          Number(found.originalPriceBdt)) > selling
                          ? Number(found.compareAtPriceBdt) ||
                            Number(found.regularPriceBdt) ||
                            Number(found.originalPriceBdt)
                          : Math.round(selling * 1.18);
                      setConfig((prev) => ({
                        ...prev,
                        productSelectionSection: {
                          ...prev.productSelectionSection,
                          productCards: [
                            ...prev.productSelectionSection.productCards,
                            {
                              id: `prod-card-${Date.now()}`,
                              enabled: true,
                              linkedMarketplaceProductId: found ? String(found.id) : '',
                              name: found
                                ? found.titleBn || found.title
                                : isBnPs
                                  ? 'নতুন প্রোডাক্ট প্যাক - ১ কেজি'
                                  : 'New Product Pack - 1 KG',
                              variantLabel: isBnPs ? '১ কেজি' : '1 KG',
                              price: selling,
                              originalPrice: regPrice,
                              thumbnailUrl:
                                found?.imageUrl || prev.productShowcaseSection.mainImage.desktopUrl,
                              badgeText: isBnPs ? 'জনপ্রিয়' : 'Popular',
                              badgeBgColor: '#C84B31',
                              badgeTextColor: '#FFFFFF',
                              isFeaturedPopular: false,
                              freeDeliveryEligible: Boolean(found?.freeShipping),
                            },
                          ],
                        },
                      }));
                    }}
                    className="px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    title={isBnPs ? 'অপশনে যুক্ত করুন' : 'Add to Options'}
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {renderLocalCheckboxBlock(
              'product-selection-cards-manager',
              isBnPs
                ? `আপনার প্রোডাক্ট ও অপশন তালিকা (${ps.productCards.length})`
                : `Your Products & Options (${ps.productCards.length})`,
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isBnPs ? 'সেকশন শিরোনাম' : 'Section Heading'}
                    </label>
                    <input
                      type="text"
                      value={ps.sectionTitle}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productSelectionSection: {
                            ...prev.productSelectionSection,
                            sectionTitle: e.target.value,
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isBnPs ? 'সিলেকশন মোড' : 'Selection Mode'}
                    </label>
                    <select
                      value={ps.selectionMode}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productSelectionSection: {
                            ...prev.productSelectionSection,
                            selectionMode: e.target.value as 'SINGLE' | 'MULTIPLE',
                          },
                        }))
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white"
                    >
                      <option value="SINGLE">
                        {isBnPs ? 'যেকোনো ১টি প্রোডাক্ট সিলেক্ট' : 'Single Product Selection'}
                      </option>
                      <option value="MULTIPLE">
                        {isBnPs ? 'একাধিক প্রোডাক্ট সিলেক্ট' : 'Multiple Products Selection'}
                      </option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="lp-add-product-option-btn"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        productSelectionSection: {
                          ...prev.productSelectionSection,
                          productCards: [
                            ...prev.productSelectionSection.productCards,
                            {
                              id: `prod-card-${Date.now()}`,
                              enabled: true,
                              linkedMarketplaceProductId: prev.connectedProductId || '',
                              name: isBnPs
                                ? 'নতুন পণ্যের প্যাক - ১ কেজি'
                                : 'New Product Pack - 1 KG',
                              variantLabel: isBnPs ? '১ কেজি' : '1 KG',
                              price: 990,
                              originalPrice: 1200,
                              thumbnailUrl: prev.productShowcaseSection.mainImage.desktopUrl,
                              badgeText: '',
                              badgeBgColor: '#C84B31',
                              badgeTextColor: '#FFFFFF',
                              isFeaturedPopular: false,
                              freeDeliveryEligible: false,
                            },
                          ],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold hover:bg-red-700 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isBnPs ? 'নতুন প্রোডাক্ট অপশন যুক্ত করুন' : 'Add Product Option'}</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {ps.productCards.map((card, idx) => (
                    <div
                      key={card.id}
                      data-testid={`lp-editor-product-option-${idx}`}
                      className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={card.enabled}
                            onChange={(e) => {
                              const updated = [...ps.productCards];
                              updated[idx] = { ...card, enabled: e.target.checked };
                              setConfig((prev) => ({
                                ...prev,
                                productSelectionSection: {
                                  ...prev.productSelectionSection,
                                  productCards: updated,
                                },
                              }));
                            }}
                            className="rounded border-slate-300 text-red-600 cursor-pointer"
                          />
                          <span>
                            {isBnPs
                              ? `প্রোডাক্ট অপশন #${idx + 1}`
                              : `Product Option #${idx + 1}`}
                          </span>
                        </label>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const copy = {
                                ...card,
                                id: `prod-card-${Date.now()}`,
                                name: `${card.name}`,
                                isFeaturedPopular: false,
                              };
                              const updated = [...ps.productCards];
                              updated.splice(idx + 1, 0, copy);
                              setConfig((prev) => ({
                                ...prev,
                                productSelectionSection: {
                                  ...prev.productSelectionSection,
                                  productCards: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                            title={isBnPs ? 'কপি করুন' : 'Duplicate Option'}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const updated = reorderTemplateSections(
                                ps.productCards,
                                idx,
                                idx - 1
                              );
                              setConfig((prev) => ({
                                ...prev,
                                productSelectionSection: {
                                  ...prev.productSelectionSection,
                                  productCards: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === ps.productCards.length - 1}
                            onClick={() => {
                              const updated = reorderTemplateSections(
                                ps.productCards,
                                idx,
                                idx + 1
                              );
                              setConfig((prev) => ({
                                ...prev,
                                productSelectionSection: {
                                  ...prev.productSelectionSection,
                                  productCards: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={ps.productCards.length <= 1}
                            onClick={() => {
                              const updated = ps.productCards.filter((c) => c.id !== card.id);
                              setConfig((prev) => ({
                                ...prev,
                                productSelectionSection: {
                                  ...prev.productSelectionSection,
                                  productCards: updated,
                                },
                              }));
                            }}
                            className="p-1 rounded hover:bg-red-50 text-red-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {card.enabled && (
                        <div className="space-y-2.5 pt-2 border-t border-slate-100">
                          {products.length > 0 && (
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                                {isBnPs
                                  ? 'স্টোরের প্রোডাক্ট থেকে তথ্য নিন'
                                  : 'Fill from Store Product'}
                              </label>
                              <select
                                value={card.linkedMarketplaceProductId || ''}
                                onChange={(e) => {
                                  const prod = products.find(
                                    (p) => String(p.id) === e.target.value
                                  );
                                  const selling = prod
                                    ? Number(prod.sellingPriceBdt) || card.price
                                    : card.price;
                                  const regPrice =
                                    prod &&
                                    (Number(prod.compareAtPriceBdt) ||
                                      Number(prod.regularPriceBdt) ||
                                      Number(prod.originalPriceBdt)) > selling
                                      ? Number(prod.compareAtPriceBdt) ||
                                        Number(prod.regularPriceBdt) ||
                                        Number(prod.originalPriceBdt)
                                      : Math.round(selling * 1.18);
                                  const updated = [...ps.productCards];
                                  updated[idx] = {
                                    ...card,
                                    linkedMarketplaceProductId: e.target.value,
                                    ...(prod
                                      ? {
                                          name: prod.titleBn || prod.title,
                                          price: selling,
                                          originalPrice: regPrice,
                                          thumbnailUrl: prod.imageUrl || card.thumbnailUrl,
                                        }
                                      : {}),
                                  };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                              >
                                <option value="">
                                  {isBnPs
                                    ? '-- কাস্টম প্যাক / অপশন --'
                                    : '-- Custom Package Option --'}
                                </option>
                                {products.map((p) => (
                                  <option key={p.id} value={String(p.id)}>
                                    {p.titleBn || p.title} (৳{p.sellingPriceBdt})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Product Name & Variant Option Label */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <div className="sm:col-span-8">
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                {isBnPs ? 'প্রোডাক্টের নাম' : 'Product Name'}
                              </label>
                              <input
                                type="text"
                                data-testid={`lp-option-name-input-${idx}`}
                                value={card.name}
                                onChange={(e) => {
                                  const updated = [...ps.productCards];
                                  updated[idx] = { ...card, name: e.target.value };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                placeholder={
                                  isBnPs
                                    ? 'যেমন: বিফ কিমা ঝাল মুড়ি মসলা - ১ কেজি'
                                    : 'e.g., Beef Jhalmuri Masala - 1 KG'
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                {isBnPs ? 'অপশন / ওজন / সাইজ' : 'Option / Size / Weight'}
                              </label>
                              <input
                                type="text"
                                data-testid={`lp-option-variant-input-${idx}`}
                                value={card.variantLabel || ''}
                                onChange={(e) => {
                                  const updated = [...ps.productCards];
                                  updated[idx] = { ...card, variantLabel: e.target.value };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                placeholder={isBnPs ? '১ কেজি / XL' : '1 KG / XL'}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white"
                              />
                            </div>
                          </div>

                          {/* Selling Price, Regular Price, Badge */}
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                {isBnPs ? 'অফার মূল্য (৳)' : 'Offer Price (৳)'}
                              </label>
                              <input
                                type="number"
                                data-testid={`lp-option-price-input-${idx}`}
                                value={card.price}
                                onChange={(e) => {
                                  const updated = [...ps.productCards];
                                  updated[idx] = { ...card, price: Number(e.target.value) || 0 };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                {isBnPs ? 'রেগুলার মূল্য (৳)' : 'Regular Price (৳)'}
                              </label>
                              <input
                                type="number"
                                data-testid={`lp-option-original-price-input-${idx}`}
                                value={card.originalPrice || ''}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  const updated = [...ps.productCards];
                                  updated[idx] = {
                                    ...card,
                                    originalPrice: val > 0 ? val : undefined,
                                  };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                placeholder="1400"
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                {isBnPs ? 'ব্যাজ টেক্সট' : 'Badge Text'}
                              </label>
                              <input
                                type="text"
                                value={card.badgeText || ''}
                                onChange={(e) => {
                                  const updated = [...ps.productCards];
                                  updated[idx] = { ...card, badgeText: e.target.value };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                placeholder={isBnPs ? 'জনপ্রিয়' : 'Popular'}
                                className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white"
                              />
                            </div>
                          </div>

                          {/* Option Image URL + Upload & Free Delivery Toggle */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pt-1">
                            <div className="sm:col-span-8 flex items-center gap-1.5">
                              {card.thumbnailUrl && (
                                <img
                                  src={card.thumbnailUrl}
                                  alt={card.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              )}
                              <input
                                type="text"
                                value={card.thumbnailUrl || ''}
                                onChange={(e) => {
                                  const updated = [...ps.productCards];
                                  updated[idx] = { ...card, thumbnailUrl: e.target.value };
                                  setConfig((prev) => ({
                                    ...prev,
                                    productSelectionSection: {
                                      ...prev.productSelectionSection,
                                      productCards: updated,
                                    },
                                  }));
                                }}
                                placeholder={isBnPs ? 'প্রোডাক্ট ছবির লিংক' : 'Product Image URL'}
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700"
                              />
                              <label className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer shrink-0 inline-flex items-center gap-1">
                                <Upload className="w-3 h-3" />
                                <span>{isBnPs ? 'ছবি' : 'Upload'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) =>
                                    handleFileUpload(e.target.files?.[0], (dataUrl) => {
                                      const updated = [...ps.productCards];
                                      updated[idx] = { ...card, thumbnailUrl: dataUrl };
                                      setConfig((prev) => ({
                                        ...prev,
                                        productSelectionSection: {
                                          ...prev.productSelectionSection,
                                          productCards: updated,
                                        },
                                      }));
                                    })
                                  }
                                />
                              </label>
                            </div>
                            <div className="sm:col-span-4 flex sm:justify-end">
                              <label className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(card.freeDeliveryEligible)}
                                  onChange={(e) => {
                                    const updated = [...ps.productCards];
                                    updated[idx] = {
                                      ...card,
                                      freeDeliveryEligible: e.target.checked,
                                    };
                                    setConfig((prev) => ({
                                      ...prev,
                                      productSelectionSection: {
                                        ...prev.productSelectionSection,
                                        productCards: updated,
                                      },
                                    }));
                                  }}
                                  className="rounded border-emerald-400 text-emerald-600 cursor-pointer"
                                />
                                <span>{isBnPs ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery Charge & Free Delivery Offer Rules */}
            {renderLocalCheckboxBlock(
              'product-selection-delivery-rules',
              isBnPs ? 'ডেলিভারি চার্জ ও ফ্রি ডেলিভারি সেটিংস' : 'Delivery Charge & Free Delivery Rules',
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isBnPs ? 'ঢাকার ভিতরে চার্জ (৳)' : 'Inside Dhaka Charge (৳)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rules.insideDhakaCharge}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productSelectionSection: {
                            ...prev.productSelectionSection,
                            deliveryRules: {
                              ...prev.productSelectionSection.deliveryRules,
                              insideDhakaCharge: Number(e.target.value) || 0,
                            },
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isBnPs ? 'ঢাকার বাইরে চার্জ (৳)' : 'Outside Dhaka Charge (৳)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rules.outsideDhakaCharge}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          productSelectionSection: {
                            ...prev.productSelectionSection,
                            deliveryRules: {
                              ...prev.productSelectionSection.deliveryRules,
                              outsideDhakaCharge: Number(e.target.value) || 0,
                            },
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.enableFreeDeliveryOnEligibleItem}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        productSelectionSection: {
                          ...prev.productSelectionSection,
                          deliveryRules: {
                            ...prev.productSelectionSection.deliveryRules,
                            enableFreeDeliveryOnEligibleItem: e.target.checked,
                          },
                        },
                      }))
                    }
                    className="rounded border-emerald-400 text-emerald-600 cursor-pointer"
                  />
                  <span>
                    {isBnPs
                      ? 'ফ্রি ডেলিভারি যুক্ত প্রোডাক্ট সিলেক্ট করলে ডেলিভারি চার্জ ফ্রি হবে'
                      : 'Enable Free Delivery when an eligible product option is selected'}
                  </span>
                </label>
              </div>
            )}
          </div>
        );
      }

      case 'orderFormSection': {
        const ord = config.orderFormSection;
        const isBnOrd = lang !== 'en';
        return (
          <div className="space-y-3">
            {/* Always-Active Billing & Delivery Form Card (Cannot be turned off) */}
            <div
              data-testid="lp-order-form-always-active-card"
              className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
            >
              <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  {isBnOrd
                    ? 'ডেলিভারি ও বিলিং অ্যাড্রেস ফর্ম সেটিংস'
                    : 'Delivery & Billing Address Form Settings'}
                </span>
                <span
                  data-testid="lp-billing-always-on-badge"
                  className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold shrink-0"
                >
                  {isBnOrd ? 'সবসময় চালু' : 'Always Active'}
                </span>
              </div>

              <div className="p-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBnOrd ? 'অর্ডার ফর্মের শিরোনাম' : 'Order Form Header Title'}
                  </label>
                  <input
                    type="text"
                    value={ord.headingText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        orderFormSection: { ...prev.orderFormSection, headingText: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBnOrd ? 'অর্ডার সাবমিট বাটনের লেখা' : 'Submit Order Button Text'}
                  </label>
                  <input
                    type="text"
                    value={ord.submitButtonText}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        orderFormSection: {
                          ...prev.orderFormSection,
                          submitButtonText: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div className="pt-1 space-y-1.5">
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                    <span>
                      {isBnOrd
                        ? 'জেলা ও থানা/এলাকা ফিল্ড দেখান'
                        : 'Show District & Area / Thana Fields'}
                    </span>
                    <input
                      type="checkbox"
                      checked={ord.showDistrictAndThana ?? true}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          orderFormSection: {
                            ...prev.orderFormSection,
                            showDistrictAndThana: e.target.checked,
                          },
                        }))
                      }
                      className="rounded border-slate-300 text-red-600 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                    <span>
                      {isBnOrd
                        ? 'বিকল্প মোবাইল নাম্বার ফিল্ড দেখান'
                        : 'Show Alternative Mobile Number Field'}
                    </span>
                    <input
                      type="checkbox"
                      checked={ord.showAlternativePhone ?? true}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          orderFormSection: {
                            ...prev.orderFormSection,
                            showAlternativePhone: e.target.checked,
                          },
                        }))
                      }
                      className="rounded border-slate-300 text-red-600 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Floating WhatsApp Settings */}
            {renderCheckboxBlock(
              'order-form-floating-whatsapp',
              isBnOrd ? 'ফ্লোটিং হোয়াটসঅ্যাপ চ্যাট বাটন' : 'Floating WhatsApp Chat Button',
              config.floatingWhatsapp.enabled,
              (checked) =>
                setConfig((prev) => ({
                  ...prev,
                  floatingWhatsapp: {
                    ...prev.floatingWhatsapp,
                    enabled: checked,
                  },
                })),
              <div>
                <label className="block text-[11px] font-semibold text-emerald-800 mb-1">
                  {isBnOrd ? 'হোয়াটসঅ্যাপ নাম্বার' : 'WhatsApp Number'}
                </label>
                <input
                  type="text"
                  value={config.floatingWhatsapp.phoneNumber}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      floatingWhatsapp: {
                        ...prev.floatingWhatsapp,
                        phoneNumber: e.target.value,
                      },
                    }))
                  }
                  placeholder="01600086210"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-xs font-bold"
                />
              </div>,
              'lp-floating-whatsapp-toggle'
            )}
          </div>
        );
      }

      case 'relatedProductsSection': {
        const rel = config.relatedProductsSection || {
          enabled: true,
          sectionTitle: 'সম্পর্কিত অন্যান্য সেরা প্রোডাক্টসমূহ',
          sectionSubtitle: 'আমাদের স্টোরের নির্বাচিত কালেকশন থেকে আপনার পছন্দের প্রোডাক্টটি বেছে নিন',
          showSubtitle: false,
          displayCount: 4,
          selectedProductIds: [],
          layoutMode: 'GRID',
          ctaLabel: 'অর্ডার করুন',
        };

        const currentDisplayCount = rel.displayCount || 4;

        const toggleProductSelect = (pIdStr: string) => {
          const current = rel.selectedProductIds || [];
          if (current.includes(pIdStr)) {
            const updated = current.filter((id) => id !== pIdStr);
            setConfig((prev) => ({
              ...prev,
              relatedProductsSection: {
                ...prev.relatedProductsSection,
                selectedProductIds: updated,
              },
            }));
          } else {
            if (current.length >= 4) return;
            const updated = [...current, pIdStr];
            setConfig((prev) => ({
              ...prev,
              relatedProductsSection: {
                ...prev.relatedProductsSection,
                selectedProductIds: updated,
                displayCount: Math.max(1, Math.min(4, updated.length)) as 1 | 2 | 3 | 4,
              },
            }));
          }
        };

        return (
          <div className="space-y-3.5">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {lang === 'bn' ? 'সেকশন টাইটেল (শিরোনাম)' : 'Section Title'}
                </label>
                <input
                  type="text"
                  value={rel.sectionTitle}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      relatedProductsSection: {
                        ...prev.relatedProductsSection,
                        sectionTitle: e.target.value,
                      },
                    }))
                  }
                  placeholder={lang === 'bn' ? 'সম্পর্কিত অন্যান্য সেরা প্রোডাক্টসমূহ' : 'Related Products'}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                  <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={Boolean(rel.showSubtitle)}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          relatedProductsSection: {
                            ...prev.relatedProductsSection,
                            showSubtitle: e.target.checked,
                          },
                        }))
                      }
                      className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                    />
                    <span>{lang === 'bn' ? 'সাবটাইটেল শো করুন (উপশিরোনাম)' : 'Show Section Subtitle'}</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    {lang === 'bn' ? '(চেক বক্স এনাবল না থাকলে সাবটাইটেল দেখাবে না)' : '(Hidden unless enabled)'}
                  </span>
                </label>

                {Boolean(rel.showSubtitle) && (
                  <input
                    type="text"
                    value={rel.sectionSubtitle || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        relatedProductsSection: {
                          ...prev.relatedProductsSection,
                          sectionSubtitle: e.target.value,
                        },
                      }))
                    }
                    placeholder={lang === 'bn' ? 'আমাদের স্টোরের নির্বাচিত কালেকশন' : 'Select from our store collection'}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800"
                  />
                )}
              </div>

              {/* 1, 2, 3, or 4 Products Layout & Preview Count Selector */}
              <div className="pt-1 border-t border-slate-200/80 space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-900">
                  {lang === 'bn'
                    ? 'কয়টি প্রোডাক্ট শো ও প্রিভিউ করতে চান? (১টি, ২টি, ৩টি অথবা ৪টি)'
                    : 'Number of Related Products to Display & Preview (1, 2, 3, or 4)'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {([1, 2, 3, 4] as const).map((cnt) => {
                    const isActive = currentDisplayCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        data-testid={`lp-related-count-btn-${cnt}`}
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            relatedProductsSection: {
                              ...prev.relatedProductsSection,
                              displayCount: cnt,
                            },
                          }))
                        }
                        className={`py-2 px-2 rounded-lg border text-xs font-extrabold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                          isActive
                            ? 'bg-red-600 text-white border-red-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>
                          {lang === 'bn' ? `${cnt}টি প্রোডাক্ট` : `${cnt} Product${cnt > 1 ? 's' : ''}`}
                        </span>
                        <span className={`text-[9px] font-medium ${isActive ? 'text-red-100' : 'text-slate-400'}`}>
                          {cnt === 1
                            ? lang === 'bn'
                              ? 'সিঙ্গেল কার্ড'
                              : 'Single'
                            : cnt === 2
                            ? lang === 'bn'
                              ? '২ কলাম'
                              : '2-Column'
                            : cnt === 3
                            ? lang === 'bn'
                              ? '৩ কলাম'
                              : '3-Column'
                            : lang === 'bn'
                            ? '৪ কলাম'
                            : '4-Column'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Store Products Multi-Select Checkbox System (Max 4) */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-red-600" />
                  <span>{lang === 'bn' ? 'রিলেটেড প্রোডাক্ট নির্বাচন করুন (সর্বোচ্চ ৪ টি)' : 'Select Related Products (Max 4)'}</span>
                </label>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  (rel.selectedProductIds || []).length >= 4
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-red-100 text-red-700'
                }`}>
                  {(rel.selectedProductIds || []).length} / 4 {lang === 'bn' ? 'টি নির্বাচিত' : 'Selected'}
                </span>
              </div>

              {products.length === 0 ? (
                <div className="p-3 bg-slate-50 rounded-lg text-slate-500 text-xs text-center font-medium">
                  {lang === 'bn'
                    ? 'স্টোরে কোনো প্রোডাক্ট পাওয়া যায়নি। স্টোরে প্রোডাক্ট যুক্ত করলে এখানে সিলেক্ট করতে পারবেন।'
                    : 'No store products found.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {products.map((prod) => {
                    const pIdStr = String(prod.id);
                    const isSelected = (rel.selectedProductIds || []).includes(pIdStr);
                    const isLimitReached = !isSelected && (rel.selectedProductIds || []).length >= 4;

                    return (
                      <label
                        key={prod.id}
                        onClick={(e) => {
                          if (isLimitReached) {
                            e.preventDefault();
                          }
                        }}
                        className={`p-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-red-500 bg-red-50/60 shadow-2xs'
                            : isLimitReached
                              ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={isLimitReached}
                          onChange={() => toggleProductSelect(pIdStr)}
                          className="rounded border-slate-300 text-red-600 focus:ring-red-500 shrink-0"
                        />
                        <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0">
                          <img
                            src={prod.imageUrl || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=300&q=80'}
                            alt={prod.titleBn || prod.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {prod.titleBn || prod.title}
                          </div>
                          <div className="text-[11px] font-extrabold text-emerald-700 font-mono">
                            ৳{prod.sellingPriceBdt}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const publicUrlPath = `/store/${storeSlug}/lp/${campaignSlug}`;

  const isBnTop = lang !== 'en';
  const totalStepsCount = config.sectionOrder.length;
  const activeStepIndexTop = Math.max(
    0,
    config.sectionOrder.indexOf(selectedSectionId || config.sectionOrder[0])
  );
  const visibleStepsCountTop = config.sectionOrder.filter(
    (id) => config.sectionVisibility[id]
  ).length;

  return (
    <div data-testid="landing-page-template01-editor" className="space-y-3.5">
      {/* Compact Studio Header & Campaign Configuration Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-3.5">
        {/* Top Row: Back, Builder Title & Header Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          {/* Top Left: Compact Back Button & Title */}
          <div className="flex items-center justify-between xl:justify-start gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isBnTop ? 'ফিরে যান' : 'Back'}</span>
              </button>
              <span className="px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-[11px] font-extrabold shrink-0">
                {isBnTop ? 'টেমপ্লেট ০১' : 'Template 01'}
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {isBnTop ? 'ল্যান্ডিং পেজ বিল্ডার' : 'Landing Page Builder'}
              </h2>
              {savingState === 'SAVED' && (
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-600 font-extrabold shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {isBnTop ? 'সেভ হয়েছে' : 'Saved'}
                </span>
              )}
            </div>

            {/* Mobile Actions: Save Draft & Publish in top row (< xl) */}
            <div className="flex xl:hidden items-center gap-1.5 shrink-0">
              {/* Save Draft */}
              <button
                type="button"
                disabled={savingState !== 'IDLE'}
                onClick={() => handlePersist('DRAFT')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-800 cursor-pointer disabled:opacity-60"
                title={isBnTop ? 'ড্রাফট সেভ করুন' : 'Save Draft'}
              >
                <Save className="w-3.5 h-3.5 text-slate-600" />
                <span>{isBnTop ? 'ড্রাফট' : 'Draft'}</span>
              </button>

              {/* Publish Changes */}
              <button
                type="button"
                data-testid="lp-publish-btn"
                disabled={savingState !== 'IDLE'}
                onClick={() => handlePersist('PUBLISHED')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer disabled:opacity-60"
                title={isBnTop ? 'পাবলিশ করুন' : 'Publish Changes'}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isBnTop ? 'পাবলিশ' : 'Publish'}</span>
              </button>
            </div>
          </div>

          {/* Right on Desktop / Dedicated Row on Mobile: Unified 4-Item Single-Line Viewport & Preview Bar + Desktop Actions */}
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2">
            {/* Viewport & Preview Switcher: মোবাইল, ট্যাবলেট, ডেস্কটপ ও প্রিভিউ এক লাইনে সুন্দর রেসপন্সিভ বার */}
            <div
              data-testid="lp-header-viewport-bar"
              className="w-full xl:w-auto rounded-xl bg-slate-100 p-1 border border-slate-200/90 shadow-2xs"
            >
              <div className="grid grid-cols-4 gap-1 w-full xl:inline-flex xl:items-center xl:w-auto">
                <button
                  type="button"
                  data-testid="lp-device-mobile-btn"
                  onClick={() => setPreviewDevice('MOBILE')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                    previewDevice === 'MOBILE'
                      ? 'bg-white text-red-600 font-extrabold shadow-2xs ring-1 ring-black/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                  title={isBnTop ? 'মোবাইল ভিউ (৩৯০ পিক্সেল)' : 'Mobile View (390px)'}
                >
                  <Smartphone className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="truncate">{isBnTop ? 'মোবাইল' : 'Mobile'}</span>
                </button>

                <button
                  type="button"
                  data-testid="lp-device-tablet-btn"
                  onClick={() => setPreviewDevice('TABLET')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                    previewDevice === 'TABLET'
                      ? 'bg-white text-orange-600 font-extrabold shadow-2xs ring-1 ring-black/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                  title={isBnTop ? 'ট্যাবলেট ভিউ (৭৬৮ পিক্সেল)' : 'Tablet View (768px)'}
                >
                  <Tablet className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span className="truncate">{isBnTop ? 'ট্যাবলেট' : 'Tablet'}</span>
                </button>

                <button
                  type="button"
                  data-testid="lp-device-desktop-btn"
                  onClick={() => setPreviewDevice('DESKTOP')}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                    previewDevice === 'DESKTOP'
                      ? 'bg-white text-emerald-600 font-extrabold shadow-2xs ring-1 ring-black/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                  title={isBnTop ? 'ডেস্কটপ ভিউ' : 'Desktop View'}
                >
                  <Monitor className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{isBnTop ? 'ডেস্কটপ' : 'Desktop'}</span>
                </button>

                <button
                  type="button"
                  data-testid="lp-device-preview-btn"
                  onClick={() => setFullScreenPreview(true)}
                  className="inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-white/80 transition-all cursor-pointer whitespace-nowrap min-w-0"
                  title={isBnTop ? 'সম্পূর্ণ স্ক্রিনে প্রিভিউ দেখুন' : 'Full Screen Preview'}
                >
                  <Maximize2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">{isBnTop ? 'প্রিভিউ' : 'Preview'}</span>
                </button>
              </div>
            </div>

            {/* Desktop-only Actions (> xl) */}
            <div className="hidden xl:flex items-center gap-2 shrink-0">
              {/* Restore Version Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowVersionMenu((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  <History className="w-3 h-3" />
                  <span>
                    {isBnTop
                      ? `ভার্সন (${versionHistory.length})`
                      : `Versions (${versionHistory.length})`}
                  </span>
                </button>
                {showVersionMenu && (
                  <div className="absolute right-0 mt-1.5 w-68 rounded-xl bg-white border border-slate-200 shadow-xl z-50 p-2 space-y-1">
                    <div className="px-2 py-1 text-[10px] font-extrabold text-slate-400">
                      {isBnTop ? 'পূর্বের সেভ করা ভার্সন ফিরিয়ে আনুন' : 'Restore Previous Saved Version'}
                    </div>
                    {versionHistory.length === 0 ? (
                      <p className="px-2 py-2.5 text-xs text-slate-500 text-center">
                        {isBnTop
                          ? 'এখনো কোনো ভার্সন সেভ করা হয়নি।'
                          : 'No saved versions yet.'}
                      </p>
                    ) : (
                      versionHistory.map((ver) => (
                        <button
                          key={ver.versionId}
                          type="button"
                          onClick={() => {
                            setConfig(ver.config);
                            setShowVersionMenu(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{ver.label}</p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(ver.savedAt).toLocaleTimeString()}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-red-600">
                            {isBnTop ? 'ফিরিয়ে আনুন' : 'Restore'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Save Draft */}
              <button
                type="button"
                disabled={savingState !== 'IDLE'}
                onClick={() => handlePersist('DRAFT')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-800 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3 h-3" />
                <span>
                  {savingState === 'SAVING_DRAFT'
                    ? isBnTop
                      ? 'সেভ হচ্ছে...'
                      : 'Saving...'
                    : isBnTop
                      ? 'ড্রাফট সেভ'
                      : 'Save Draft'}
                </span>
              </button>

              {/* Publish Changes */}
              <button
                type="button"
                data-testid="lp-publish-btn-desktop"
                disabled={savingState !== 'IDLE'}
                onClick={() => handlePersist('PUBLISHED')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3 h-3" />
                <span>
                  {savingState === 'PUBLISHING'
                    ? isBnTop
                      ? 'পাবলিশ হচ্ছে...'
                      : 'Publishing...'
                    : isBnTop
                      ? 'পাবলিশ করুন'
                      : 'Publish Changes'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Toggle for Campaign & Product Settings (< md) */}
        <div className="md:hidden mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-slate-700 truncate min-w-0">
            {campaignTitle || (isBnTop ? 'ল্যান্ডিং পেজ ক্যাম্পেইন' : 'Landing Page Campaign')}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Version History Trigger Mobile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowVersionMenu((v) => !v)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title={isBnTop ? 'ভার্সন হিস্ট্রি' : 'Version History'}
              >
                <History className="w-3 h-3 text-slate-500" />
                <span>{isBnTop ? 'ভার্সন' : 'Ver'}</span>
                <span className="text-[10px] font-extrabold text-slate-500">({versionHistory.length})</span>
              </button>
              {showVersionMenu && (
                <div className="absolute right-0 mt-1.5 w-68 rounded-xl bg-white border border-slate-200 shadow-xl z-50 p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-extrabold text-slate-400">
                    {isBnTop ? 'পূর্বের সেভ করা ভার্সন ফিরিয়ে আনুন' : 'Restore Previous Saved Version'}
                  </div>
                  {versionHistory.length === 0 ? (
                    <p className="px-2 py-2.5 text-xs text-slate-500 text-center">
                      {isBnTop
                        ? 'এখনো কোনো ভার্সন সেভ করা হয়নি।'
                        : 'No saved versions yet.'}
                    </p>
                  ) : (
                    versionHistory.map((ver) => (
                      <button
                        key={ver.versionId}
                        type="button"
                        onClick={() => {
                          setConfig(ver.config);
                          setShowVersionMenu(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 flex items-center justify-between text-xs cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{ver.label}</p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(ver.savedAt).toLocaleTimeString()}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-red-600">
                          {isBnTop ? 'ফিরিয়ে আনুন' : 'Restore'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              data-testid="lp-mobile-campaign-meta-toggle"
              onClick={() => setShowCampaignMetaMobile((v) => !v)}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>{isBnTop ? 'ক্যাম্পেইন ও প্রোডাক্ট' : 'Campaign & Product'}</span>
              {showCampaignMetaMobile ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Second Row: Compact Campaign Name, URL Slug & Connected Product Selector */}
        <div
          className={`${
            showCampaignMetaMobile ? 'grid' : 'hidden md:grid'
          } grid-cols-1 md:grid-cols-12 gap-2.5 mt-2.5 pt-2.5 border-t border-slate-100`}
        >
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
              {isBnTop ? 'ক্যাম্পেইন টাইটেল' : 'Campaign Title'}
            </label>
            <input
              type="text"
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              placeholder={isBnTop ? 'ক্যাম্পেইনের নাম লিখুন' : 'Landing Page Campaign Title'}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50 focus:bg-white"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
              {isBnTop ? 'পাবলিক লিংক স্লাগ' : 'Public URL Slug'}
            </label>
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={campaignSlug}
                onChange={(e) => setCampaignSlug(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-slate-800 bg-slate-50/50 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.origin + publicUrlPath);
                  setCopiedPublicLink(true);
                  setTimeout(() => setCopiedPublicLink(false), 2000);
                }}
                title={isBnTop ? 'পাবলিক লিংক কপি করুন' : 'Copy Public Landing Page Link'}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedPublicLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="md:col-span-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-bold text-slate-500">
                {isBnTop ? 'কানেক্টেড প্রোডাক্ট (স্টোর বা কাস্টম)' : 'Connected Product (Store or Custom)'}
              </label>
              <button
                type="button"
                data-testid="lp-open-custom-product-panel-btn"
                onClick={() => setShowCustomProductPanel((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{isBnTop ? '+ কাস্টম প্রোডাক্ট প্যানেল' : '+ Custom Product Panel'}</span>
              </button>
            </div>
            <select
              data-testid="lp-top-product-select"
              value={config.connectedProductId}
              onChange={(e) => handleProductSelect(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 bg-slate-50/50 focus:bg-white"
            >
              <option value="CUSTOM_STANDALONE">
                {isBnTop
                  ? '-- কাস্টম / র‍্যান্ডম প্রোডাক্ট (স্টোর ছাড়া বা স্টোরে যুক্ত করুন) --'
                  : '-- Custom / Standalone Product --'}
              </option>
              {products.map((prod) => (
                <option key={prod.id} value={String(prod.id)}>
                  {prod.titleBn || prod.title} — ৳{prod.sellingPriceBdt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom / Standalone Product Creation Panel */}
        {(showCustomProductPanel || config.connectedProductId === 'CUSTOM_STANDALONE' || config.connectedProductId === '') && (
          <div
            data-testid="lp-custom-product-builder-panel"
            className="mt-3.5 border border-slate-200 bg-white shadow-xs rounded-2xl p-3.5 sm:p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 shadow-2xs">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <span>{isBnTop ? 'কাস্টম প্রোডাক্টের ডিটেইলস ও সেটিংস' : 'Custom Product Details & Settings'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-black">
                      {isBnTop ? 'লাইভ এডিটর' : 'Live Editor'}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {isBnTop
                      ? 'স্টোরে প্রোডাক্ট না থাকলেও সরাসরি এখান থেকে প্রোডাক্টের নাম, সাবটাইটেল, ছবি ও ফুল ডেসক্রিপশন সেট করতে পারবেন।'
                      : 'Set custom product name, subtitle, device images, and formatted multiline description.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomProductPanel(false)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                {isBnTop ? 'বন্ধ করুন ✕' : 'Close ✕'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Product Title */}
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  {isBnTop ? 'প্রোডাক্টের নাম *' : 'Product Name *'}
                </label>
                <input
                  type="text"
                  data-testid="lp-custom-prod-name-input"
                  value={customProdForm.titleBn}
                  onChange={(e) => setCustomProdForm((p) => ({ ...p, titleBn: e.target.value }))}
                  placeholder={isBnTop ? 'যেমন: শাহী জাফরানি বাদাম মিক্স' : 'e.g. Premium Saffron Nut Mix'}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {/* Subtitle */}
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center justify-between">
                  <span>{isBnTop ? 'সাবটাইটেল / হেডলাইন স্লোগান' : 'Subtitle / Tagline'}</span>
                  <span className="text-[10px] text-slate-400 font-normal">{isBnTop ? '(ল্যান্ডিং পেজে সুন্দরভাবে দেখাবে)' : '(Visible on LP header)'}</span>
                </label>
                <input
                  type="text"
                  data-testid="lp-custom-prod-subtitle-input"
                  value={customProdForm.subtitleBn}
                  onChange={(e) => setCustomProdForm((p) => ({ ...p, subtitleBn: e.target.value }))}
                  placeholder={isBnTop ? 'যেমন: ১০০% খাঁটি ও প্রাকৃতিক উপাদানে তৈরি স্পেশাল প্যাক' : 'e.g. 100% Organic & Pure Homemade Blend'}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {/* Pricing */}
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  {isBnTop ? 'অফার মূল্য (৳) *' : 'Offer Price (৳) *'}
                </label>
                <input
                  type="number"
                  data-testid="lp-custom-prod-price-input"
                  value={customProdForm.sellingPriceBdt}
                  onChange={(e) =>
                    setCustomProdForm((p) => ({ ...p, sellingPriceBdt: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-extrabold text-emerald-700 focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  {isBnTop ? 'রেগুলার মূল্য (৳)' : 'Regular Price (৳)'}
                </label>
                <input
                  type="number"
                  data-testid="lp-custom-prod-regular-price-input"
                  value={customProdForm.compareAtPriceBdt}
                  onChange={(e) =>
                    setCustomProdForm((p) => ({ ...p, compareAtPriceBdt: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-bold text-slate-500 focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {/* Variants */}
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  {isBnTop ? 'প্যাক / ভ্যারিয়েন্ট (কমা দিয়ে)' : 'Variants (Comma separated)'}
                </label>
                <input
                  type="text"
                  data-testid="lp-custom-prod-variants-input"
                  value={customProdForm.variantsText}
                  onChange={(e) => setCustomProdForm((p) => ({ ...p, variantsText: e.target.value }))}
                  placeholder={isBnTop ? '৫০০ গ্রাম, ১ কেজি' : '500g Pack, 1 KG Pack'}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {/* Modern Upload from Device Dropzone */}
              <div className="sm:col-span-12">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center justify-between">
                  <span>{isBnTop ? 'প্রোডাক্টের প্রধান ছবি (ডিভাইস আপলোড)' : 'Main Product Image (Upload from Device)'}</span>
                  <button
                    type="button"
                    onClick={() => setShowCustomProdUrlInput((v) => !v)}
                    className="text-[10px] text-red-600 hover:underline font-bold"
                  >
                    {showCustomProdUrlInput
                      ? (isBnTop ? 'ডিভাইস ফাইল বক্সে ফিরুন' : 'Back to Device Upload')
                      : (isBnTop ? 'অথবা Image URL দিন' : 'Or enter Image URL')}
                  </button>
                </label>

                {showCustomProdUrlInput ? (
                  <input
                    type="text"
                    value={customProdForm.imageUrl}
                    onChange={(e) => setCustomProdForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800"
                  />
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDeviceFileDragging(true);
                    }}
                    onDragLeave={() => setIsDeviceFileDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDeviceFileDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) {
                        handleFileUpload(file, (dataUrl) =>
                          setCustomProdForm((p) => ({ ...p, imageUrl: dataUrl }))
                        );
                      }
                    }}
                    className={`relative border-2 border-dashed rounded-2xl p-3 sm:p-4 text-center transition-all ${
                      isDeviceFileDragging
                        ? 'border-red-500 bg-red-50/60 shadow-md'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 hover:border-slate-300'
                    }`}
                  >
                    {customProdForm.imageUrl ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 shadow-xs relative">
                            <img
                              src={customProdForm.imageUrl}
                              alt="Custom preview"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="text-left">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold mb-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {isBnTop ? 'ডিভাইস ফটো নির্বাচিত' : 'Device Photo Ready'}
                            </span>
                            <div className="text-xs font-bold text-slate-800 truncate max-w-[220px]">
                              {customProdForm.imageUrl.startsWith('data:')
                                ? (isBnTop ? 'লোকাল ডিভাইস ছবি আপলোড সম্পন্ন' : 'Uploaded Image File')
                                : customProdForm.imageUrl}
                            </div>
                            <div className="text-[10px] text-slate-500 font-medium">
                              {isBnTop ? 'হাই-রেজোলিউশন ফরম্যাট (.png / .jpg)' : 'High resolution web ready format'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isBnTop ? 'অন্য ছবি আপলোড' : 'Replace Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleFileUpload(e.target.files?.[0], (dataUrl) =>
                                  setCustomProdForm((p) => ({ ...p, imageUrl: dataUrl }))
                                )
                              }
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setCustomProdForm((p) => ({ ...p, imageUrl: '' }))}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title={isBnTop ? 'ছবি মুছুন' : 'Remove Image'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center cursor-pointer py-2">
                        <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2 shadow-2xs">
                          <Upload className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-extrabold text-slate-800">
                          {isBnTop ? 'ডিভাইস থেকে ফাইল নির্বাচন করুন বা এখানে ড্রাগ করুন' : 'Click to Browse Device Files or Drag & Drop'}
                        </span>
                        <span className="text-[11px] text-slate-500 mt-0.5">
                          {isBnTop ? 'PNG, JPG, WEBP — সর্বোচ্চ 5MB' : 'PNG, JPG, WEBP — Max 5MB'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e.target.files?.[0], (dataUrl) =>
                              setCustomProdForm((p) => ({ ...p, imageUrl: dataUrl }))
                            )
                          }
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Formatted Description */}
              <div className="sm:col-span-12">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-extrabold text-slate-700">
                    {isBnTop ? 'প্রোডাক্টের বিবরণ ও বৈশিষ্ট্য (প্রতি লাইনে ১টি পয়েন্ট)' : 'Product Description & Key Highlights (1 point per line)'}
                  </label>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    {isBnTop ? 'বুলেট পয়েন্ট আকারে পেজে দেখাবে' : 'Renders cleanly as feature list'}
                  </span>
                </div>
                <textarea
                  rows={4}
                  data-testid="lp-custom-prod-desc-input"
                  value={customProdForm.description}
                  onChange={(e) => setCustomProdForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder={
                    isBnTop
                      ? "১০০% প্রিমিয়াম কোয়ালিটি নিশ্চিত।\nসারাদেশে দ্রুত হোম ডেলিভারি।\nপণ্য হাতে পেয়ে দেখে মূল্য পরিশোধ করুন।"
                      : "100% Premium quality guaranteed.\nFast cash on delivery across Bangladesh."
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50/50 border border-slate-200 text-xs font-medium text-slate-800 leading-relaxed focus:bg-white focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            {customProdFeedback && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center gap-2 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{customProdFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                data-testid="lp-custom-prod-standalone-btn"
                onClick={handleApplyCustomProductStandalone}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {isBnTop
                    ? 'প্রোডাক্ট লিস্টে না যুক্ত করে শুধু ল্যান্ডিং পেজে বসান'
                    : 'Use for Landing Page Only (No Store Save)'}
                </span>
              </button>

              <button
                type="button"
                data-testid="lp-custom-prod-add-to-store-btn"
                disabled={customProdSaving}
                onClick={handleSaveCustomProductToStoreAndApply}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {customProdSaving
                    ? isBnTop
                      ? 'যুক্ত হচ্ছে...'
                      : 'Adding...'
                    : isBnTop
                      ? 'স্টোর লিস্টে যুক্ত করুন ও ল্যান্ডিং পেজে বসান'
                      : 'Add to Store Product List & Apply to Landing Page'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Smart Workspace Switcher (< lg) */}
      <div
        data-testid="lp-mobile-workspace-switcher"
        className="lg:hidden bg-white rounded-xl border border-slate-200 p-1.5 shadow-2xs flex items-center justify-between gap-1"
      >
        <div className="grid grid-cols-3 gap-1 w-full">
          <button
            type="button"
            data-testid="lp-mobile-tab-split"
            onClick={() => setMobileWorkspaceView('SPLIT')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold text-center transition-colors cursor-pointer ${
              mobileWorkspaceView === 'SPLIT'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {isBnTop ? 'এডিটর + প্রিভিউ' : 'Editor + Preview'}
          </button>
          <button
            type="button"
            data-testid="lp-mobile-tab-editor"
            onClick={() => setMobileWorkspaceView('EDITOR')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold text-center transition-colors cursor-pointer ${
              mobileWorkspaceView === 'EDITOR'
                ? 'bg-red-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {isBnTop
              ? `শুধু এডিটর (${activeStepIndexTop + 1}/${totalStepsCount})`
              : `Editor (${activeStepIndexTop + 1}/${totalStepsCount})`}
          </button>
          <button
            type="button"
            data-testid="lp-mobile-tab-preview"
            onClick={() => setMobileWorkspaceView('PREVIEW')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold text-center transition-colors cursor-pointer ${
              mobileWorkspaceView === 'PREVIEW'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {isBnTop ? 'শুধু প্রিভিউ' : 'Live Preview'}
          </button>
        </div>
      </div>

      {/* Main Two-Column Split Workspace: Left Controls + Right Live Preview */}
      <div
        ref={editorWorkspaceTopRef}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        {/* Left Column (5 cols on lg): Compact 16-Step One-by-One Page Wizard */}
        <div
          className={`lg:col-span-5 space-y-3 ${
            mobileWorkspaceView === 'PREVIEW' ? 'hidden lg:block' : 'block'
          }`}
        >
          {(() => {
            const isBn = lang !== 'en';
            const totalSteps = config.sectionOrder.length;
            const currentStepIdx = Math.max(
              0,
              config.sectionOrder.indexOf(
                selectedSectionId || config.sectionOrder[0]
              )
            );
            const activeSecId =
              config.sectionOrder[currentStepIdx] || config.sectionOrder[0];
            const activeMeta = SECTION_LABELS[activeSecId];
            const isActiveVisible = Boolean(config.sectionVisibility[activeSecId]);
            const stepNumber = currentStepIdx + 1;
            const prevSecId =
              currentStepIdx > 0 ? config.sectionOrder[currentStepIdx - 1] : null;
            const nextSecId =
              currentStepIdx < totalSteps - 1
                ? config.sectionOrder[currentStepIdx + 1]
                : null;
            const nextMeta = nextSecId ? SECTION_LABELS[nextSecId] : null;
            const prevMeta = prevSecId ? SECTION_LABELS[prevSecId] : null;
            const visibleCount = visibleStepsCountTop;

            return (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-3.5 space-y-3">
                {/* Compact Wizard Top Bar */}
                <div className="flex items-center justify-between gap-1.5 pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      data-testid="lp-wizard-step-counter"
                      className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-extrabold tracking-wide shrink-0"
                    >
                      {isBn
                        ? `ধাপ ${stepNumber} / ${totalSteps}`
                        : `STEP ${stepNumber} OF ${totalSteps}`}
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 truncate">
                      {isBn
                        ? `${visibleCount}/${totalSteps} চালু`
                        : `${visibleCount}/${totalSteps} Active`}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="lp-show-all-steps-btn"
                      onClick={() => {
                        setShowAllStepsGrid((prev) => {
                          const next = !prev;
                          if (next) {
                            handleShowAllSections();
                          }
                          return next;
                        });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        showAllStepsGrid
                          ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                      title="Toggle all 16 steps list"
                    >
                      {showAllStepsGrid ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                      <span>
                        {showAllStepsGrid
                          ? isBn
                            ? 'সব লুকান'
                            : 'Hide All'
                          : isBn
                            ? 'সব দেখুন'
                            : 'Show All'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig(createDefaultTemplate01Config())}
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:text-red-600 hover:border-red-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      title="Reset to Reference Screenshot Defaults"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isBn ? 'রিসেট' : 'Reset'}</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Collapsible 1..16 Step Grid (Hidden by Default, Shown on 'Show All' Click) */}
                <div className="space-y-2">
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600 transition-all duration-300 rounded-full"
                      style={{
                        width: `${Math.round((stepNumber / totalSteps) * 100)}%`,
                      }}
                    />
                  </div>
                  {showAllStepsGrid && (
                    <div
                      data-testid="lp-step-pills-bar"
                      className="grid grid-cols-4 sm:grid-cols-8 gap-1 pt-0.5 animate-fadeIn"
                    >
                      {config.sectionOrder.map((secId, idx) => {
                        const isCurrent = idx === currentStepIdx;
                        const isVis = config.sectionVisibility[secId];
                        const num = idx + 1;
                        const secMeta = SECTION_LABELS[secId];
                        const secLabel = isBn
                          ? secMeta?.titleBn || secMeta?.title || secId
                          : secMeta?.title || secId;
                        return (
                          <button
                            key={secId}
                            type="button"
                            data-testid={`lp-step-pill-${num}`}
                            onClick={() => handleSelectAndScrollToSection(secId, false)}
                            title={`${num}. ${secLabel}`}
                            className={`h-7 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center border transition-all cursor-pointer tabular-nums ${
                              isCurrent
                                ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                                : isVis
                                  ? 'bg-white text-slate-800 border-slate-200 hover:border-red-300 hover:bg-red-50/40'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-65'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Single Active Step Page Card */}
                {activeMeta && (
                  <div
                    key={activeSecId}
                    data-testid="lp-active-step-page"
                    className="lp-step-page-enter rounded-xl border border-slate-300 bg-white shadow-xs overflow-hidden"
                  >
                    {/* Compact Previous / Current Section Name / Next Step Navigation Bar */}
                    <div className="px-2.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid="lp-prev-step-btn"
                        disabled={!prevSecId}
                        onClick={() =>
                          prevSecId && handleSelectAndScrollToSection(prevSecId, false)
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors shrink-0"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>{isBn ? 'আগের ধাপ' : 'Prev'}</span>
                      </button>

                      {/* Static Current Section Name (No Dropdown) */}
                      <div
                        data-testid="lp-step-current-name"
                        className="flex-1 min-w-0 text-center px-1.5"
                      >
                        <span className="text-xs font-extrabold text-slate-800 truncate block">
                          {stepNumber}.{' '}
                          {(isBn ? activeMeta.titleBn : activeMeta.title).replace(/^\d+\.\s*/, '')}
                        </span>
                      </div>

                      {nextSecId ? (
                        <button
                          type="button"
                          data-testid="lp-next-step-btn"
                          onClick={() => handleSelectAndScrollToSection(nextSecId, false)}
                          className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-2xs cursor-pointer transition-colors shrink-0"
                        >
                          <span>
                            {isBn
                              ? `পরবর্তী (${stepNumber + 1}/${totalSteps}) →`
                              : `Next (${stepNumber + 1}/${totalSteps}) →`}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid="lp-next-step-btn"
                          onClick={() =>
                            handleSelectAndScrollToSection(config.sectionOrder[0], false)
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-2xs cursor-pointer transition-colors shrink-0"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isBn ? '১ম ধাপে যান' : 'Step 1'}</span>
                        </button>
                      )}
                    </div>

                    {/* Compact Active Step Header with Checkbox Toggle (Locked ON for orderFormSection) */}
                    <div
                      data-testid={`lp-accordion-item-${activeSecId}`}
                      className="bg-slate-900 text-white px-3 py-2.5"
                    >
                      <div
                        data-testid={`lp-section-header-${activeSecId}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2 min-w-0 select-none"
                        >
                          {activeSecId !== 'orderFormSection' && (
                            <input
                              type="checkbox"
                              checked={isActiveVisible}
                              onChange={() => handleToggleSectionVisibility(activeSecId)}
                              className="w-4 h-4 rounded border-slate-500 text-emerald-500 focus:ring-emerald-500 cursor-pointer shrink-0"
                            />
                          )}
                          <span
                            data-testid={`lp-section-badge-${activeSecId}`}
                            className="min-w-[24px] h-5 px-1.5 rounded text-[11px] font-extrabold bg-red-600 text-white inline-flex items-center justify-center shrink-0"
                          >
                            {stepNumber}
                          </span>
                          <p
                            data-testid="lp-active-step-title"
                            className="text-xs sm:text-[13px] font-extrabold text-white truncate"
                          >
                            {(isBn ? activeMeta.titleBn : activeMeta.title).replace(
                              /^\d+\.\s*/,
                              ''
                            )}
                          </p>
                        </div>

                        {/* Right Controls: Reorder Up/Down + ON/OFF Visibility Toggle (or Always Active Badge for orderFormSection) */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={currentStepIdx === 0}
                            onClick={() => handleMoveSection(currentStepIdx, 'UP')}
                            className="p-1 rounded-md hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="Move Step Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={currentStepIdx === totalSteps - 1}
                            onClick={() => handleMoveSection(currentStepIdx, 'DOWN')}
                            className="p-1 rounded-md hover:bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                            title="Move Step Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {activeSecId === 'orderFormSection' ? (
                            <span
                              data-testid="lp-step-visibility-locked-orderFormSection"
                              className="ml-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-600 text-white inline-flex items-center"
                            >
                              {isBn ? 'সবসময় চালু' : 'Always Active'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`lp-step-visibility-toggle-${activeSecId}`}
                              onClick={() => handleToggleSectionVisibility(activeSecId)}
                              className={`ml-1 px-2 py-0.5 rounded-md text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                                isActiveVisible
                                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                              }`}
                            >
                              <span>
                                {isActiveVisible ? (isBn ? 'চালু' : 'ON') : isBn ? 'বন্ধ' : 'OFF'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Active Step Page Editor Body (Shown when section checkbox is checked or orderFormSection) */}
                    {(isActiveVisible || activeSecId === 'orderFormSection') && (
                      <div
                        data-testid={`lp-inline-editor-${activeSecId}`}
                        className="p-2.5 sm:p-3 bg-white"
                      >
                        {renderActiveSectionInspector()}
                      </div>
                    )}

                    {/* Bottom Previous / Next Step Page Footer */}
                    <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid="lp-prev-step-footer-btn"
                        disabled={!prevSecId}
                        onClick={() =>
                          prevSecId && handleSelectAndScrollToSection(prevSecId, false)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors max-w-[46%] truncate"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {prevMeta
                            ? isBn
                              ? `আগের: ${currentStepIdx}. ${(prevMeta.titleBn || prevMeta.title).replace(/^\d+\.\s*/, '')}`
                              : `Prev: ${currentStepIdx}. ${prevMeta.title.replace(/^\d+\.\s*/, '')}`
                            : isBn
                              ? 'আগের ধাপ'
                              : 'Previous'}
                        </span>
                      </button>

                      {nextSecId && nextMeta ? (
                        <button
                          type="button"
                          data-testid="lp-next-step-footer-btn"
                          onClick={() => handleSelectAndScrollToSection(nextSecId, false)}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors ml-auto max-w-[52%] truncate"
                        >
                          <span className="truncate">
                            {isBn
                              ? `পরবর্তী: ${stepNumber + 1}. ${(nextMeta.titleBn || nextMeta.title).replace(/^\d+\.\s*/, '')}`
                              : `Next: ${stepNumber + 1}. ${nextMeta.title.replace(/^\d+\.\s*/, '')}`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid="lp-next-step-footer-btn"
                          onClick={() =>
                            handleSelectAndScrollToSection(config.sectionOrder[0], false)
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors ml-auto"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isBn
                              ? '১৬টি ধাপ সম্পন্ন! ১ম ধাপে যান'
                              : 'All 16 Steps Done! Back to Step 1'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Right Column (7 cols on lg): Sticky Clean Live Preview Canvas */}
        <div
          className={`lg:col-span-7 lg:sticky lg:top-3 ${
            mobileWorkspaceView === 'EDITOR' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Minimal Clean Preview Bar */}
            <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span className="text-xs font-extrabold text-slate-800 truncate">
                  {isBnTop ? 'লাইভ প্রিভিউ (স্ক্রলযোগ্য)' : 'Live Preview (Scrollable)'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="lp-scroll-preview-top-btn"
                  onClick={() =>
                    previewScrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
                  }
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 cursor-pointer"
                  title={isBnTop ? 'প্রিভিউয়ের একদম উপরে যান' : 'Scroll Preview to Top'}
                >
                  {isBnTop ? '↑ উপরে' : '↑ Top'}
                </button>
                <button
                  type="button"
                  data-testid="lp-toggle-expand-preview-btn"
                  onClick={() => setPreviewExpandFullHeight((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${
                    previewExpandFullHeight
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {previewExpandFullHeight
                    ? isBnTop
                      ? '✓ সম্পূর্ণ পেজ'
                      : '✓ Full Height'
                    : isBnTop
                      ? 'সবগুলো একসাথে দেখুন'
                      : 'Expand Full Height'}
                </button>
              </div>
            </div>

            {/* Clean Viewport Container with Bottom Scroll Runway so Step 16 aligns right at the top */}
            <div
              ref={previewScrollContainerRef}
              data-testid="lp-live-preview-scroll-container"
              className={`p-2 sm:p-4 bg-slate-50/70 overflow-x-auto scroll-smooth ${
                previewExpandFullHeight
                  ? 'overflow-y-visible'
                  : 'overflow-y-auto max-h-[760px] pb-[480px]'
              }`}
            >
              <div
                data-testid="lp-live-preview-device-frame"
                className={`bg-white mx-auto h-fit transition-all duration-300 ${
                  previewDevice === 'MOBILE'
                    ? 'w-full max-w-[390px] rounded-2xl border border-slate-200 shadow-sm overflow-hidden'
                    : previewDevice === 'TABLET'
                      ? 'w-full max-w-[768px] rounded-2xl border border-slate-200 shadow-sm overflow-hidden'
                      : 'w-full rounded-xl border border-slate-200 shadow-sm overflow-hidden'
                }`}
              >
                <LandingPageTemplate01Renderer
                  config={config}
                  products={products}
                  viewMode={previewDevice}
                  isEditorPreview={true}
                  selectedSectionId={selectedSectionId}
                  onSelectSection={handleSelectSectionFromPreview}
                  storeName={storeName}
                  onOrderSubmit={onPlaceLiveOrder}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Preview Modal before Publishing */}
      {fullScreenPreview && (
        <div
          data-testid="lp-fullscreen-preview-modal"
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex flex-col overflow-hidden animate-fadeIn"
        >
          {/* Responsive Header Bar */}
          <div className="px-3 sm:px-5 py-2.5 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between gap-2 shrink-0">
            {/* Left: Badge + Product/Campaign Title strictly in a Single Line */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="px-2 py-0.5 rounded bg-red-600 text-[10px] sm:text-xs font-extrabold uppercase shrink-0 whitespace-nowrap">
                {isBnTop ? 'ফুল প্রিভিউ' : 'Full Preview'}
              </span>
              <h3
                data-testid="lp-fullscreen-preview-title"
                className="text-xs sm:text-sm font-bold text-white truncate whitespace-nowrap min-w-0"
                title={campaignTitle || config.connectedProductName}
              >
                {campaignTitle || config.connectedProductName}
              </h3>
            </div>

            {/* Right: Responsive Viewport Switcher & Close Button */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="inline-flex items-center rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                <button
                  type="button"
                  data-testid="lp-fullscreen-mobile-btn"
                  onClick={() => setPreviewDevice('MOBILE')}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    previewDevice === 'MOBILE'
                      ? 'bg-red-600 text-white shadow-2xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title={isBnTop ? 'মোবাইল প্রিভিউ' : 'Mobile Preview'}
                >
                  <Smartphone className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="hidden sm:inline">{isBnTop ? 'মোবাইল' : 'Mobile'}</span>
                </button>
                <button
                  type="button"
                  data-testid="lp-fullscreen-desktop-btn"
                  onClick={() => setPreviewDevice('DESKTOP')}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    previewDevice === 'DESKTOP'
                      ? 'bg-red-600 text-white shadow-2xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title={isBnTop ? 'ডেস্কটপ প্রিভিউ' : 'Desktop Preview'}
                >
                  <Monitor className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="hidden sm:inline">{isBnTop ? 'ডেস্কটপ' : 'Desktop'}</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="lp-fullscreen-close-btn"
                onClick={() => setFullScreenPreview(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer transition-colors shrink-0"
                title={isBnTop ? 'প্রিভিউ বন্ধ করুন' : 'Close Preview'}
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Canvas for Preview - 100% Fluid & Mobile-Friendly */}
          <div className="flex-1 overflow-y-auto p-1.5 sm:p-5 lg:p-8 block bg-slate-950/75 w-full">
            <div
              className={`bg-white mx-auto shadow-2xl transition-all duration-200 ${
                previewDevice === 'MOBILE'
                  ? 'w-full max-w-[395px] rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden my-1 sm:my-3'
                  : 'w-full max-w-4xl rounded-xl border border-slate-200 overflow-hidden my-1 sm:my-3'
              }`}
            >
              <LandingPageTemplate01Renderer
                config={config}
                products={products}
                viewMode={previewDevice}
                isEditorPreview={false}
                storeName={storeName}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
