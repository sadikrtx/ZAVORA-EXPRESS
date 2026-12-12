import React, { useState, useRef, useEffect } from 'react';
import {
  Layout,
  Sparkles,
  Layers,
  Grid,
  ShoppingBag,
  SlidersHorizontal,
  Compass,
  FileText,
  Type,
  Smartphone,
  Monitor,
  Tablet,
  CheckCircle2,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Save,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Highlighter,
  Link2,
  Minus,
  Eraser,
  Heart,
  Scale,
  Star,
  Search,
  ShieldCheck,
  Truck,
  Phone,
  Mail,
  MapPin,
  Package,
  Upload,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import {
  MarketplaceFooterCmsConfig,
  MarketplacePolicyDocument,
  MarketplaceDesignSystem,
  MarketplaceHeroSlideItem,
  MarketplaceHomepageSectionConfig,
  MarketplaceProductCardPreset,
  MarketplaceProductCardActionType,
  MarketplaceCategoryStylePreset,
  DEFAULT_MARKETPLACE_DESIGN,
  DEFAULT_MARKETPLACE_FOOTER_CMS,
  sanitizeMarketplaceDesign,
  sanitizeRichTextHtml,
  resolveProductCardButtonConfig,
  resolveHeroSlideEffectiveConfig,
  saveCategoryDisplayStyle,
  saveMarketplaceDesignLocal,
} from '../utils/businessRules';
import { readAndOptimizeImageFile } from '../utils/imageUploadHelper';
import {
  MarketplaceModulePreviewRenderer,
  MarketplacePreviewTargetMode,
} from './MarketplaceModulePreviewRenderer';

export type MarketplaceDesignSectionTab =
  | 'HEADER'
  | 'HERO'
  | 'BODY_SECTIONS'
  | 'CATEGORIES'
  | 'PRODUCT_SECTIONS'
  | 'PRODUCT_CARD'
  | 'FILTERS'
  | 'NAVIGATION'
  | 'FOOTER'
  | 'CONTENT_PAGES'
  | 'TYPOGRAPHY'
  | 'RESPONSIVE';

interface AdminMarketplaceDesignViewProps {
  lang: 'en' | 'bn';
  footerCmsDraft: MarketplaceFooterCmsConfig;
  setFooterCmsDraft: React.Dispatch<React.SetStateAction<MarketplaceFooterCmsConfig>>;
  savingFooterCms: boolean;
  onSaveAndPublish: (customPayload?: MarketplaceFooterCmsConfig) => Promise<void>;
}

const PRODUCT_CARD_PRESET_LIST: Array<{
  id: MarketplaceProductCardPreset;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
}> = [
  {
    id: 'CLASSIC_ECOMMERCE',
    nameEn: '1. Classic E-Commerce Card',
    nameBn: '১. ক্লাসিক ই-কমার্স কার্ড (ডিফল্ট)',
    descEn: 'Balanced retail card with category, rating, price & dual action buttons',
    descBn: 'ক্যাটাগরি, রেটিং, দাম এবং ২টি অ্যাকশন বাটনসহ স্ট্যান্ডার্ড কার্ড',
  },
  {
    id: 'MODERN_MINIMAL',
    nameEn: '2. Modern Minimal Card',
    nameBn: '২. মডার্ন মিনিমাল কার্ড',
    descEn: 'Clean borderless aesthetic focusing on imagery, title & single CTA',
    descBn: 'পরিষ্কার বর্ডারলেস ডিজাইন, ছবি ও সিঙ্গেল বাটন ফোকাসড',
  },
  {
    id: 'COMPACT',
    nameEn: '3. Compact High-Density Card',
    nameBn: '৩. কম্প্যাক্ট প্রোডাক্ট কার্ড',
    descEn: 'Space-saving layout ideal for large catalogs and mobile grids',
    descBn: 'অধিক প্রোডাক্ট একসাথে দেখানোর জন্য কমপ্যাক্ট ডিজাইন',
  },
  {
    id: 'PREMIUM',
    nameEn: '4. Premium Luxury Card',
    nameBn: '৪. প্রিমিয়াম লাক্সারি কার্ড',
    descEn: 'Refined dark/gold accents with elevated hover shadow',
    descBn: 'প্রিমিয়াম বর্ডার ও শ্যাডোসহ আকর্ষণীয় কার্ড স্টাইল',
  },
  {
    id: 'IMAGE_FOCUSED',
    nameEn: '5. Image-Focused Card',
    nameBn: '৫. ইমেজ-ফোকাসড কার্ড',
    descEn: 'Tall portrait product photo with streamlined bottom bar',
    descBn: 'বড় প্রোডাক্ট ছবি এবং নিচে সংক্ষিপ্ত তথ্য',
  },
  {
    id: 'DETAILED',
    nameEn: '6. Detailed Specification Card',
    nameBn: '৬. ডিটেইলড প্রোডাক্ট কার্ড',
    descEn: 'Shows short description, SKU code, stock status, rating & buttons',
    descBn: 'সংক্ষিপ্ত বিবরণ, প্রোডাক্ট কোড, স্টক ও রেটিংসহ বিস্তারিত কার্ড',
  },
  {
    id: 'HORIZONTAL',
    nameEn: '7. Horizontal List Card',
    nameBn: '৭. হরাইজন্টাল কার্ড',
    descEn: 'Side-by-side image and product details layout',
    descBn: 'বামে ছবি এবং ডানে পণ্যের তথ্য ও বাটন',
  },
  {
    id: 'GRID_BORDERED',
    nameEn: '8. Grid Structured Card',
    nameBn: '৮. গ্রিড স্ট্রাকচার্ড কার্ড',
    descEn: 'Crisp divided cells for price and action buttons',
    descBn: 'স্পষ্ট বর্ডার ও গ্রিড ডিভাইডারসহ কার্ড',
  },
  {
    id: 'FASHION',
    nameEn: '9. Fashion & Apparel Card',
    nameBn: '৯. ফ্যাশন স্টোর কার্ড',
    descEn: 'Portrait 4:5 lookbook ratio tailored for clothing & sarees',
    descBn: 'পোশাক ও শাড়ির জন্য ৪:৫ পোর্ট্রেট ফ্যাশন কার্ড',
  },
  {
    id: 'ELECTRONICS',
    nameEn: '10. Electronics & Gadget Card',
    nameBn: '১০. ইলেকট্রনিক্স ও গ্যাজেট কার্ড',
    descEn: 'Highlights SKU code, warranty/stock badge & technical clarity',
    descBn: 'গ্যাজেট ও ইলেকট্রনিক্স পণ্যের জন্য টেকনিক্যাল কার্ড',
  },
];

export const AdminMarketplaceDesignView: React.FC<AdminMarketplaceDesignViewProps> = ({
  lang,
  footerCmsDraft,
  setFooterCmsDraft,
  savingFooterCms,
  onSaveAndPublish,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<MarketplaceDesignSectionTab>('HEADER');
  const [previewDevice, setPreviewDevice] = useState<'DESKTOP' | 'TABLET' | 'MOBILE'>('DESKTOP');
  const [showLivePreviewModal, setShowLivePreviewModal] = useState(false);
  const [previewModuleMode, setPreviewModuleMode] = useState<MarketplacePreviewTargetMode>('ALL');
  const [previewHeroSlideIdx, setPreviewHeroSlideIdx] = useState<number>(0);
  const [inlineSectionPreviewOpen, setInlineSectionPreviewOpen] = useState<boolean>(true);
  const [uploadingImageKey, setUploadingImageKey] = useState<string | null>(null);
  const [selectedAdminPolicyId, setSelectedAdminPolicyId] = useState<string>('PRIVACY');
  const [policyEditLang, setPolicyEditLang] = useState<'bn' | 'en'>('bn');
  const [newPolicyTitleBn, setNewPolicyTitleBn] = useState('');
  const [newPolicyTitleEn, setNewPolicyTitleEn] = useState('');
  const [newPolicyContentBn, setNewPolicyContentBn] = useState('');
  const [newPolicyContentEn, setNewPolicyContentEn] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'info';
    text: string;
  } | null>(null);

  const richEditorRef = useRef<HTMLDivElement | null>(null);
  const topPreviewRef = useRef<HTMLDivElement | null>(null);
  const inlinePreviewRef = useRef<HTMLDivElement | null>(null);

  const handleUploadImageField = async (
    uploadKey: string,
    file: File | undefined,
    onDone: (dataUrl: string) => void,
    options?: { maxWidth?: number; maxHeight?: number }
  ) => {
    if (!file) return;
    setUploadingImageKey(uploadKey);
    try {
      const dataUrl = await readAndOptimizeImageFile(file, options);
      onDone(dataUrl);
      setStatusBanner({
        type: 'success',
        text:
          lang === 'bn'
            ? `"${file.name}" ইমেজ সফলভাবে আপলোড হয়েছে! পরিবর্তিত ডিজাইন স্থায়ী করতে "সেভ ও পাবলিশ করুন" চাপুন।`
            : `Image "${file.name}" uploaded! Click "Save & Publish Design" to push live.`,
      });
    } catch {
      setStatusBanner({
        type: 'info',
        text:
          lang === 'bn'
            ? 'ইমেজ লোড করা যায়নি, অনুগ্রহ করে সঠিক ইমেজ ফাইল (JPG/PNG/WEBP) নির্বাচন করুন।'
            : 'Could not read image file. Please select a valid JPG/PNG/WEBP image.',
      });
    } finally {
      setUploadingImageKey(null);
    }
  };

  const design: MarketplaceDesignSystem = sanitizeMarketplaceDesign(
    footerCmsDraft.design || DEFAULT_MARKETPLACE_DESIGN
  );

  const updateDesign = (patch: Partial<MarketplaceDesignSystem>) => {
    const nextDesign = sanitizeMarketplaceDesign({
      ...design,
      ...patch,
    });
    setFooterCmsDraft((prev) => ({
      ...prev,
      design: nextDesign,
    }));
  };

  // Sync rich-text editor HTML whenever selected policy or language changes
  const activePolicy: MarketplacePolicyDocument | undefined =
    (footerCmsDraft.policies || []).find((p) => p.id === selectedAdminPolicyId) ||
    (footerCmsDraft.policies || [])[0];

  useEffect(() => {
    if (!richEditorRef.current || !activePolicy) return;
    const rawContent =
      policyEditLang === 'bn'
        ? activePolicy.contentBn || activePolicy.contentEn || ''
        : activePolicy.contentEn || activePolicy.contentBn || '';
    const htmlContent = /<\/?[a-z][\s\S]*>/i.test(rawContent)
      ? rawContent
      : rawContent
          .split('\n')
          .map((line) => (line.trim() ? `<p>${line}</p>` : '<br/>'))
          .join('');
    if (richEditorRef.current.innerHTML !== htmlContent) {
      richEditorRef.current.innerHTML = htmlContent;
    }
  }, [activeSubTab, selectedAdminPolicyId, policyEditLang, activePolicy?.id]);

  const updateActivePolicy = (patch: Partial<MarketplacePolicyDocument>) => {
    if (!activePolicy) return;
    const nextPolicies = (footerCmsDraft.policies || []).map((p) =>
      p.id === activePolicy.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
    );
    setFooterCmsDraft((prev) => ({
      ...prev,
      policies: nextPolicies,
    }));
  };

  const execRichCommand = (command: string, value?: string) => {
    if (!richEditorRef.current) return;
    richEditorRef.current.focus();
    try {
      document.execCommand(command, false, value);
      const cleaned = sanitizeRichTextHtml(richEditorRef.current.innerHTML);
      if (policyEditLang === 'bn') {
        updateActivePolicy({ contentBn: cleaned });
      } else {
        updateActivePolicy({ contentEn: cleaned });
      }
    } catch {
      // ignore if execCommand unsupported in headless env
    }
  };

  const handleRichPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData('text/html');
    const textData = e.clipboardData.getData('text/plain');
    const rawToSanitize = htmlData && htmlData.trim().length > 0 ? htmlData : textData;
    const sanitizedHtml = sanitizeRichTextHtml(rawToSanitize);

    if (richEditorRef.current) {
      try {
        document.execCommand('insertHTML', false, sanitizedHtml);
      } catch {
        richEditorRef.current.innerHTML += sanitizedHtml;
      }
      const nextHtml = sanitizeRichTextHtml(richEditorRef.current.innerHTML);
      if (policyEditLang === 'bn') {
        updateActivePolicy({ contentBn: nextHtml });
      } else {
        updateActivePolicy({ contentEn: nextHtml });
      }
    }
  };

  const handleSaveDraftOnly = () => {
    saveMarketplaceDesignLocal(footerCmsDraft, true);
    setStatusBanner({
      type: 'info',
      text:
        lang === 'bn'
          ? 'ড্রাফট হিসেবে সংরক্ষিত হয়েছে। কাস্টমার মার্কেটপ্লেসে লাইভ করতে "Save & Publish" বাটনে ক্লিক করুন।'
          : 'Saved as draft locally. Click "Save & Publish" to push live to the marketplace.',
    });
  };

  const handlePublishAll = async () => {
    const nextPayload: MarketplaceFooterCmsConfig = {
      ...footerCmsDraft,
      design: {
        ...design,
        lastPublishedAt: new Date().toISOString(),
      },
    };
    setFooterCmsDraft(nextPayload);
    saveMarketplaceDesignLocal(nextPayload, false);
    if (
      nextPayload.design?.categoryDesign?.stylePreset &&
      ['BOX', 'CIRCLE', 'TEXT_ONLY', 'ICON_ONLY'].includes(
        nextPayload.design.categoryDesign.stylePreset
      )
    ) {
      saveCategoryDisplayStyle(nextPayload.design.categoryDesign.stylePreset as any);
    }
    await onSaveAndPublish(nextPayload);
    setStatusBanner({
      type: 'success',
      text:
        lang === 'bn'
          ? 'মার্কেটপ্লেস ডিজাইন ও সকল সেকশন সফলভাবে সেভ এবং লাইভ পাবলিশ হয়েছে!'
          : 'Marketplace Design & all sections saved and published live!',
    });
  };

  const handleResetDefaultDesign = () => {
    const restored: MarketplaceFooterCmsConfig = {
      ...DEFAULT_MARKETPLACE_FOOTER_CMS,
      design: DEFAULT_MARKETPLACE_DESIGN,
    };
    setFooterCmsDraft(restored);
    saveMarketplaceDesignLocal(restored, true);
    setStatusBanner({
      type: 'info',
      text:
        lang === 'bn'
          ? 'ডিফল্ট ZAVORA Express ডিজাইন রিস্টোর করা হয়েছে। লাইভ করতে সেভ ও পাবলিশ করুন।'
          : 'Restored default ZAVORA Express design configuration.',
    });
  };

  const handleCreateCustomPolicyPage = async () => {
    const titleEn = newPolicyTitleEn.trim() || newPolicyTitleBn.trim();
    const titleBn = newPolicyTitleBn.trim() || newPolicyTitleEn.trim();
    if (!titleEn && !titleBn) return;

    const newId = `PAGE_${Date.now().toString().slice(-5)}`;
    const newPol: MarketplacePolicyDocument = {
      id: newId,
      slug: (titleEn || newId).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      titleEn: titleEn || 'Custom Policy Page',
      titleBn: titleBn || 'কাস্টম পলিসি পেজ',
      contentEn: sanitizeRichTextHtml(newPolicyContentEn || newPolicyContentBn || titleEn),
      contentBn: sanitizeRichTextHtml(newPolicyContentBn || newPolicyContentEn || titleBn),
      showInFooter: true,
      isSystemDefault: false,
      status: 'PUBLISHED',
      fontFamily: 'Inter, Hind Siliguri, sans-serif',
      fontSize: '14px',
      updatedAt: new Date().toISOString(),
    };

    const nextDraft: MarketplaceFooterCmsConfig = {
      ...footerCmsDraft,
      policies: [...(footerCmsDraft.policies || []), newPol],
    };
    setFooterCmsDraft(nextDraft);
    setSelectedAdminPolicyId(newPol.id);
    setNewPolicyTitleBn('');
    setNewPolicyTitleEn('');
    setNewPolicyContentBn('');
    setNewPolicyContentEn('');
    saveMarketplaceDesignLocal(nextDraft, false);
    await onSaveAndPublish(nextDraft);
  };

  const applyCardPreset = (preset: MarketplaceProductCardPreset) => {
    const base = { ...design.productCard, preset };
    if (preset === 'MODERN_MINIMAL') {
      base.showProductCode = false;
      base.showDescription = false;
      base.secondaryButtonType = 'NONE';
      base.primaryButtonType = 'ADD_TO_CART';
      base.buttonShape = 'pill';
    } else if (preset === 'COMPACT') {
      base.imageHeight = 'sm';
      base.showDescription = false;
      base.showCompareBtn = false;
      base.buttonSize = 'sm';
    } else if (preset === 'DETAILED') {
      base.showDescription = true;
      base.showProductCode = true;
      base.showStockStatus = true;
      base.showRating = true;
      base.secondaryButtonType = 'VIEW_DETAILS';
    } else if (preset === 'IMAGE_FOCUSED' || preset === 'FASHION') {
      base.imageAspectRatio = '4:5';
      base.imageHeight = 'lg';
      base.hoverImageEffect = 'zoom';
    } else if (preset === 'ELECTRONICS') {
      base.showProductCode = true;
      base.showStockStatus = true;
      base.showCompareBtn = true;
      base.primaryButtonType = 'ORDER_NOW';
      base.primaryButtonTextEn = 'Order Now';
      base.primaryButtonTextBn = 'অর্ডার নাও';
    } else if (preset === 'CLASSIC_ECOMMERCE') {
      base.showProductCode = true;
      base.showDescription = false;
      base.primaryButtonType = 'ADD_TO_CART';
      base.primaryButtonTextEn = '+ Bag';
      base.primaryButtonTextBn = '+ ব্যাগ';
      base.secondaryButtonType = 'VIEW_DETAILS';
      base.secondaryButtonTextEn = 'Details';
      base.secondaryButtonTextBn = 'বিস্তারিত';
    }
    updateDesign({ productCard: base });
  };

  const SECTION_TABS: Array<{
    id: MarketplaceDesignSectionTab;
    num: string;
    labelEn: string;
    labelBn: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'HEADER', num: '01', labelEn: 'Header Design', labelBn: '১. হেডার ডিজাইন', icon: Layout },
    { id: 'HERO', num: '02', labelEn: 'Hero Section & Slider', labelBn: '২. হিরো ও স্লাইডার', icon: Sparkles },
    { id: 'BODY_SECTIONS', num: '03', labelEn: 'Homepage Body', labelBn: '৩. হোমপেজ বডি সেকশন', icon: Layers },
    { id: 'CATEGORIES', num: '04', labelEn: 'Category Design', labelBn: '৪. ক্যাটাগরি ডিজাইন', icon: Grid },
    { id: 'PRODUCT_SECTIONS', num: '05', labelEn: 'Product Sections', labelBn: '৫. প্রোডাক্ট সেকশন', icon: Package },
    { id: 'PRODUCT_CARD', num: '06', labelEn: 'Product Card Design', labelBn: '৬. প্রোডাক্ট কার্ড ডিজাইন', icon: ShoppingBag },
    { id: 'FILTERS', num: '07', labelEn: 'Product Filtering', labelBn: '৭. প্রোডাক্ট ফিল্টারিং', icon: SlidersHorizontal },
    { id: 'NAVIGATION', num: '08', labelEn: 'Navigation Design', labelBn: '৮. নেভিগেশন ডিজাইন', icon: Compass },
    { id: 'FOOTER', num: '09', labelEn: 'Footer Design', labelBn: '৯. ফুটার ডিজাইন', icon: Layout },
    { id: 'CONTENT_PAGES', num: '10', labelEn: 'Content Pages (Rich Editor)', labelBn: '১০. কন্টেন্ট ও পলিসি পেজ', icon: FileText },
    { id: 'TYPOGRAPHY', num: '11', labelEn: 'Typography & Colors', labelBn: '১১. টাইপোগ্রাফি ও গ্লোবাল স্টাইল', icon: Type },
    { id: 'RESPONSIVE', num: '12', labelEn: 'Responsive & Preview', labelBn: '১২. রেসপনসিভ ও লাইভ প্রিভিউ', icon: Smartphone },
  ];

  const cardBtnPreview = resolveProductCardButtonConfig(design.productCard, lang);

  return (
    <div className="space-y-6" data-testid="admin-footer-cms-module">
      {/* Top Action Header Bar */}
      <div
        data-testid="admin-marketplace-design-header"
        className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
              STORE SETTINGS → MARKETPLACE DESIGN SYSTEM
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
              12 MODULES ACTIVE
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            {lang === 'bn'
              ? 'মার্কেটপ্লেস ডিজাইন ও কাস্টমাইজেশন সিস্টেম (Marketplace Design)'
              : 'Marketplace Design & Complete Storefront Customization'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'bn'
              ? 'হেডার, হিরো স্লাইডার, হোমপেজ বডি সেকশন, ক্যাটাগরি স্টাইল, প্রোডাক্ট কার্ড বাটন, প্রাইস রেঞ্জ ফিল্টার, ফুটার এবং কন্টেন্ট পেজ (Rich Copy-Paste সহ) এখান থেকে নিয়ন্ত্রণ করুন।'
              : 'Customize Header, Hero Slider, Homepage Body Order, Category Styles, Product Card Buttons, Interactive Filters, Footer, and Rich-Text Content Pages.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowLivePreviewModal((prev) => !prev)}
            data-testid="toggle-marketplace-preview-btn"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Eye className="w-4 h-4 text-indigo-600" />
            <span>{lang === 'bn' ? 'লাইভ প্রিভিউ' : 'Live Preview'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveDraftOnly}
            data-testid="save-draft-design-btn"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4 text-slate-500" />
            <span>{lang === 'bn' ? 'ড্রাফট সেভ' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaultDesign}
            title={lang === 'bn' ? 'ডিফল্ট রিস্টোর করুন' : 'Restore Default'}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
          </button>

          <button
            type="button"
            disabled={savingFooterCms}
            onClick={handlePublishAll}
            data-testid="save-footer-cms-btn"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {savingFooterCms
                ? lang === 'bn'
                  ? 'পাবলিশ হচ্ছে...'
                  : 'Publishing...'
                : lang === 'bn'
                ? 'সেভ ও পাবলিশ করুন'
                : 'Save & Publish Design'}
            </span>
          </button>
        </div>
      </div>

      {/* Status Notification */}
      {statusBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-indigo-50 border-indigo-200 text-indigo-900'
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer font-bold px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Collapsible Live Storefront Preview Drawer (All Modules + Individual Module Tabs + Multi-Device) */}
      {showLivePreviewModal && (
        <div
          ref={topPreviewRef}
          data-testid="marketplace-live-preview-panel"
          className="bg-slate-900 text-white rounded-2xl p-5 space-y-4 border border-slate-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-orange-400 font-bold">
                LIVE INTERACTIVE STOREFRONT & MODULE PREVIEW
              </span>
              <h3 className="text-sm font-bold text-white">
                {lang === 'bn'
                  ? 'মার্কেটপ্লেস লাইভ প্রিভিউ (যেকোনো সেকশন আলাদাভাবে বা সম্পূর্ণ পেজ একসাথে দেখুন)'
                  : 'Real-Time Marketplace Preview (Inspect Individual Sections or Full Storefront)'}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'DESKTOP', label: 'Desktop (1440px)', icon: Monitor },
                  { id: 'TABLET', label: 'Tablet (768px)', icon: Tablet },
                  { id: 'MOBILE', label: 'Mobile (375px)', icon: Smartphone },
                ] as const
              ).map((dev) => {
                const DevIcon = dev.icon;
                const active = previewDevice === dev.id;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => setPreviewDevice(dev.id)}
                    data-testid={`preview-device-${dev.id.toLowerCase()}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <DevIcon className="w-3.5 h-3.5" />
                    <span>{dev.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowLivePreviewModal(false)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Clickable Module Preview Selector Tabs */}
          <div
            data-testid="live-preview-module-tabs"
            className="flex flex-wrap items-center gap-1.5 pb-1"
          >
            <button
              type="button"
              onClick={() => setPreviewModuleMode('ALL')}
              data-testid="preview-module-tab-all"
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                previewModuleMode === 'ALL'
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {lang === 'bn' ? 'সব সেকশন (Full Storefront)' : 'All Sections (Full Page)'}
            </button>
            {SECTION_TABS.map((tab) => {
              const active = previewModuleMode === tab.id;
              return (
                <button
                  key={`prev-tab-${tab.id}`}
                  type="button"
                  onClick={() => setPreviewModuleMode(tab.id)}
                  data-testid={`preview-module-tab-${tab.id.toLowerCase()}`}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {lang === 'bn' ? tab.labelBn : tab.labelEn}
                </button>
              );
            })}
          </div>

          {/* Simulated Storefront / Module Viewport */}
          <div className="flex justify-center bg-slate-950/60 p-4 rounded-xl overflow-x-auto">
            <div
              style={{
                width:
                  previewDevice === 'MOBILE'
                    ? '375px'
                    : previewDevice === 'TABLET'
                    ? '768px'
                    : '100%',
                backgroundColor: design.typography.backgroundColor,
                color: design.typography.textColor,
              }}
              className="rounded-xl overflow-hidden border border-slate-700 shadow-xl transition-all duration-300 text-slate-900 bg-white"
            >
              <MarketplaceModulePreviewRenderer
                mode={previewModuleMode}
                design={design}
                footerCms={footerCmsDraft}
                lang={lang}
                previewDevice={previewDevice}
                selectedHeroSlideIdx={previewHeroSlideIdx}
                onSelectHeroSlideIdx={setPreviewHeroSlideIdx}
                selectedPolicyId={activePolicy?.id}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main 12-Section Layout: Left Module Navigation + Right Configuration Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: 12 Marketplace Design Sections */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-3 space-y-1 shadow-2xs lg:sticky lg:top-4">
          <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold border-b border-slate-100 mb-1">
            {lang === 'bn' ? 'মার্কেটপ্লেস ডিজাইন মডিউল (১২টি)' : 'Design Modules (12)'}
          </div>
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(tab.id);
                  setPreviewModuleMode(tab.id);
                }}
                data-testid={`mp-design-tab-${tab.id.toLowerCase()}`}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#061A40] text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#FF7A00]' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isActive ? 'bg-white/15 text-orange-300' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.num}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Configuration Area (9 Columns) */}
        <div className="lg:col-span-9 space-y-6">
          {/* Dedicated Live Preview Card for the Currently Selected Module */}
          {(() => {
            const activeTabMeta = SECTION_TABS.find((t) => t.id === activeSubTab);
            return (
              <div
                ref={inlinePreviewRef}
                data-testid="active-module-inline-preview"
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs"
              >
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-900">
                      {lang === 'bn'
                        ? `আলাদা লাইভ প্রিভিউ: ${activeTabMeta?.labelBn || ''}`
                        : `Live Section Preview: ${activeTabMeta?.labelEn || ''}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewModuleMode(activeSubTab);
                        setShowLivePreviewModal(true);
                      }}
                      data-testid="open-fullscreen-module-preview-btn"
                      className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
                    >
                      {lang === 'bn' ? 'মাল্টি-ডিভাইস ভিউ' : 'Multi-Device View'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInlineSectionPreviewOpen((prev) => !prev)}
                      data-testid="toggle-inline-module-preview-btn"
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      {inlineSectionPreviewOpen
                        ? lang === 'bn'
                          ? 'প্রিভিউ লুকান'
                          : 'Hide Preview'
                        : lang === 'bn'
                        ? 'প্রিভিউ দেখুন'
                        : 'Show Preview'}
                    </button>
                  </div>
                </div>
                {inlineSectionPreviewOpen && (
                  <div className="border-t border-slate-100">
                    <MarketplaceModulePreviewRenderer
                      mode={activeSubTab}
                      design={design}
                      footerCms={footerCmsDraft}
                      lang={lang}
                      previewDevice="DESKTOP"
                      selectedHeroSlideIdx={previewHeroSlideIdx}
                      onSelectHeroSlideIdx={setPreviewHeroSlideIdx}
                      selectedPolicyId={activePolicy?.id}
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* =================================================================
              SECTION 1: HEADER DESIGN
          ================================================================= */}
          {activeSubTab === 'HEADER' && (
            <div
              data-testid="mp-design-panel-header"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 01 • HEADER & SEARCH BAR CUSTOMIZATION
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '১. মার্কেটপ্লেস হেডার ও সার্চ বার ডিজাইন'
                    : '1. Marketplace Header & Search Bar Design'}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মার্কেটপ্লেস লোগো টেক্সট' : 'Marketplace Logo Text'}
                  </label>
                  <input
                    type="text"
                    value={design.header.logoText}
                    onChange={(e) =>
                      updateDesign({ header: { ...design.header, logoText: e.target.value } })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'কাস্টম লোগো ইমেজ আপলোড বা URL (ঐচ্ছিক)'
                      : 'Custom Logo Image Upload or URL (Optional)'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={design.header.logoUrl}
                      onChange={(e) =>
                        updateDesign({ header: { ...design.header, logoUrl: e.target.value } })
                      }
                      placeholder="https://... বা পাশের আপলোড বাটনে ক্লিক করুন"
                      className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
                    />
                    <label className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadImageField(
                            'header-logo',
                            file,
                            (dataUrl) =>
                              updateDesign({ header: { ...design.header, logoUrl: dataUrl } }),
                            { maxWidth: 480, maxHeight: 160 }
                          );
                        }}
                      />
                    </label>
                    {design.header.logoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDesign({ header: { ...design.header, logoUrl: '' } })
                        }
                        title={lang === 'bn' ? 'লোগো ইমেজ সরান' : 'Clear logo'}
                        className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সার্চ বার প্লেসহোল্ডার (বাংলা)' : 'Search Bar Placeholder (Bengali)'}
                  </label>
                  <input
                    type="text"
                    value={design.header.searchPlaceholderBn}
                    onChange={(e) =>
                      updateDesign({
                        header: { ...design.header, searchPlaceholderBn: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সার্চ বার প্লেসহোল্ডার (ইংরেজি)' : 'Search Bar Placeholder (English)'}
                  </label>
                  <input
                    type="text"
                    value={design.header.searchPlaceholderEn}
                    onChange={(e) =>
                      updateDesign({
                        header: { ...design.header, searchPlaceholderEn: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'হেডার লেআউট স্টাইল' : 'Header Layout Style'}
                  </label>
                  <select
                    value={design.header.headerLayout}
                    onChange={(e) =>
                      updateDesign({
                        header: { ...design.header, headerLayout: e.target.value as any },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="standard">Standard (Logo Left + Center Search + Right Actions)</option>
                    <option value="centered_logo">Centered Brand Identity</option>
                    <option value="minimal">Minimal Compact Header</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সার্চ বারের আকার ও স্টাইল' : 'Search Bar Shape & Width'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={design.header.searchBarStyle}
                      onChange={(e) =>
                        updateDesign({
                          header: { ...design.header, searchBarStyle: e.target.value as any },
                        })
                      }
                      className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="rounded">Rounded (12px)</option>
                      <option value="pill">Pill Shape</option>
                      <option value="sharp">Sharp Square</option>
                    </select>
                    <select
                      value={design.header.searchBarWidth}
                      onChange={(e) =>
                        updateDesign({
                          header: { ...design.header, searchBarWidth: e.target.value as any },
                        })
                      }
                      className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="standard">Standard Width</option>
                      <option value="wide">Wide Search Bar</option>
                      <option value="full">Full Expanded</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'হেডার ব্যাকগ্রাউন্ড কালার' : 'Header Background Color'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={design.header.bgColor}
                      onChange={(e) =>
                        updateDesign({ header: { ...design.header, bgColor: e.target.value } })
                      }
                      className="w-10 h-10 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={design.header.bgColor}
                      onChange={(e) =>
                        updateDesign({ header: { ...design.header, bgColor: e.target.value } })
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মোবাইল হেডার ভ্যারিয়েশন' : 'Mobile Header Layout'}
                  </label>
                  <select
                    value={design.header.mobileHeaderLayout}
                    onChange={(e) =>
                      updateDesign({
                        header: { ...design.header, mobileHeaderLayout: e.target.value as any },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="compact_search_below">Logo + Actions Top, Search Bar Below</option>
                    <option value="inline_minimal">Ultra-Compact Single Row</option>
                  </select>
                </div>
              </div>

              {/* Header Element Visibility Toggles */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {lang === 'bn'
                    ? 'হেডার বাটন ও আইকন ভিজিবিলিটি (ON / OFF)'
                    : 'Header Elements & Icons Visibility'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  {(
                    [
                      { key: 'stickyHeader', labelBn: 'স্টিকি হেডার (Sticky Header)', labelEn: 'Sticky Header on Scroll' },
                      { key: 'showTopTrustBar', labelBn: 'টপ ট্রাস্ট বার', labelEn: 'Top Trust Announcement Bar' },
                      { key: 'showWishlistIcon', labelBn: 'উইশলিস্ট আইকন (Wishlist)', labelEn: 'Show Wishlist Icon' },
                      { key: 'showCartIcon', labelBn: 'শপিং কার্ট বাটন (Cart)', labelEn: 'Show Shopping Cart Button' },
                      { key: 'showCompareIcon', labelBn: 'প্রোডাক্ট তুলনা বাটন (Compare)', labelEn: 'Show Compare Button' },
                      { key: 'showAccountBtn', labelBn: 'লগইন / অ্যাকাউন্ট বাটন', labelEn: 'Show Account / Login Button' },
                      { key: 'showAllCategoriesBtn', labelBn: 'অল ক্যাটাগরিজ বাটন', labelEn: 'Show All Categories Button' },
                      { key: 'showNotificationBadge', labelBn: 'কাউন্টার ব্যাজ (Count Badges)', labelEn: 'Show Item Count Badges' },
                      { key: 'showShadowAndBorder', labelBn: 'হেডার বর্ডার ও শ্যাডো', labelEn: 'Header Border & Subtle Shadow' },
                    ] as Array<{ key: keyof MarketplaceDesignSystem['header']; labelBn: string; labelEn: string }>
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white cursor-pointer"
                    >
                      <span className="font-semibold text-slate-700">
                        {lang === 'bn' ? item.labelBn : item.labelEn}
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(design.header[item.key])}
                        onChange={(e) =>
                          updateDesign({
                            header: { ...design.header, [item.key]: e.target.checked },
                          })
                        }
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 2: HERO SECTION & SLIDER DESIGN
          ================================================================= */}
          {activeSubTab === 'HERO' && (
            <div
              data-testid="mp-design-panel-hero"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                    MODULE 02 • HERO SLIDER & PROMOTIONAL BANNERS
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    {lang === 'bn'
                      ? '২. হিরো সেকশন, স্লাইডার ও প্রোমো ব্যানার ডিজাইন'
                      : '2. Hero Section, Slider & Promotional Banners'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextOrder = design.hero.slides.length + 1;
                    const newSlide: MarketplaceHeroSlideItem = {
                      id: `hero_slide_${Date.now().toString().slice(-4)}`,
                      enabled: true,
                      badgeText: 'NEW SEASON CAMPAIGN',
                      titleEn: `Promotional Campaign Slide #${nextOrder}`,
                      titleBn: `স্পেশাল ক্যাম্পেইন স্লাইড #${nextOrder}`,
                      subtitleEn: 'Verified authentic products with nationwide Cash on Delivery.',
                      subtitleBn: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি এবং ৭ দিনের সহজ রিটার্ন সুবিধা।',
                      buttonTextEn: 'Shop Now',
                      buttonTextBn: 'এখনই কিনুন',
                      buttonLink: '#catalog',
                      desktopImageUrl: '',
                      mobileImageUrl: '',
                      bgColor: '#061A40',
                      textColor: '#FFFFFF',
                      textAlign: 'left',
                      imagePosition: 'background',
                      displayMode: 'TEXT_AND_IMAGE',
                      order: nextOrder,
                    };
                    const nextSlides = [...design.hero.slides, newSlide];
                    updateDesign({
                      hero: { ...design.hero, slides: nextSlides },
                    });
                    setPreviewHeroSlideIdx(nextSlides.length - 1);
                  }}
                  data-testid="add-hero-slide-btn"
                  className="px-4 py-2 rounded-xl bg-[#061A40] hover:bg-indigo-950 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'নতুন স্লাইড যোগ করুন' : 'Add Hero Slide'}</span>
                </button>
              </div>

              {/* Hero Global Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <span className="font-bold text-slate-800">
                    {lang === 'bn' ? 'হিরো সেকশন চালু (Enable)' : 'Enable Hero Section'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.hero.enabled}
                    onChange={(e) =>
                      updateDesign({ hero: { ...design.hero, enabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <span className="font-bold text-slate-800">
                    {lang === 'bn' ? 'অটো-স্লাইড (Auto-Slide)' : 'Auto-Slide ON/OFF'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.hero.autoSlide}
                    onChange={(e) =>
                      updateDesign({ hero: { ...design.hero, autoSlide: e.target.checked } })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label
                  data-testid="hero-right-promo-toggle-label"
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                    design.hero.showRightPromoBox
                      ? 'border-orange-300 bg-orange-50/70'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {lang === 'bn'
                        ? 'পাশের স্পেশাল কুপন ও ডিসকাউন্ট বক্স'
                        : 'Right Special Offers & Vouchers Box'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {lang === 'bn'
                        ? design.hero.showRightPromoBox
                          ? 'চালু আছে (হিরোর ডানপাশে দেখাবে)'
                          : 'বন্ধ আছে (হিরো ফুল-উইডথ দেখাবে)'
                        : design.hero.showRightPromoBox
                        ? 'Enabled beside hero slider'
                        : 'Disabled (full-width hero)'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="hero-show-right-promo-checkbox"
                    checked={design.hero.showRightPromoBox}
                    onChange={(e) =>
                      updateDesign({
                        hero: {
                          ...design.hero,
                          showRightPromoBox: e.target.checked,
                          layout:
                            e.target.checked && design.hero.layout === 'FULL_WIDTH_SLIDER'
                              ? 'SPLIT_PROMO'
                              : design.hero.layout,
                        },
                      })
                    }
                    className="w-4 h-4 accent-orange-600"
                  />
                </label>

                <label
                  data-testid="hero-full-image-mode-label"
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                    design.hero.fullImageMode
                      ? 'border-indigo-300 bg-indigo-50/70'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {lang === 'bn'
                        ? 'পুরো হিরো শুধু ইমেজ ব্যানার মোড'
                        : 'Full-Image Banner Mode (All Slides)'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {lang === 'bn'
                        ? 'চালু করলে সব স্লাইড শুধু ছবি আকারে দেখাবে'
                        : 'Show pure uploaded banner images without text'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="hero-global-full-image-checkbox"
                    checked={Boolean(design.hero.fullImageMode)}
                    onChange={(e) =>
                      updateDesign({
                        hero: { ...design.hero, fullImageMode: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <span className="font-bold text-slate-800">
                    {lang === 'bn' ? 'স্লাইডে স্পটলাইট প্রোডাক্ট' : 'Spotlight Product Mini-Cards'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.hero.showSpotlightProducts !== false}
                    onChange={(e) =>
                      updateDesign({
                        hero: { ...design.hero, showSpotlightProducts: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <div>
                  <select
                    value={design.hero.layout}
                    onChange={(e) => {
                      const nextLayout = e.target.value as any;
                      updateDesign({
                        hero: {
                          ...design.hero,
                          layout: nextLayout,
                          showRightPromoBox:
                            nextLayout === 'FULL_WIDTH_SLIDER' ? false : design.hero.showRightPromoBox,
                        },
                      });
                    }}
                    className="w-full h-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="SPLIT_PROMO">Split Slider (8 Col) + Special Box (4 Col)</option>
                    <option value="FULL_WIDTH_SLIDER">Full-Width Hero Slider (12 Col)</option>
                    <option value="SPLIT_IMAGE_TEXT">Split Image & Text Banner</option>
                    <option value="BANNER_OVERLAY">Banner with Overlay Text</option>
                    <option value="MULTI_PROMO_GRID">Multiple Promotional Banners</option>
                  </select>
                </div>
              </div>

              {/* Editable Right Special Box Settings (shown when enabled) */}
              {design.hero.showRightPromoBox && design.hero.layout !== 'FULL_WIDTH_SLIDER' && (
                <div
                  data-testid="hero-right-promo-settings-box"
                  className="p-4 rounded-2xl border border-orange-200 bg-orange-50/40 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {lang === 'bn'
                        ? 'পাশের স্পেশাল ডিসকাউন্ট ও কুপন বক্স কাস্টমাইজেশন'
                        : 'Right Special Offers & Vouchers Box Settings'}
                    </span>
                    <span className="text-[10px] font-mono text-orange-700 font-semibold">
                      ACTIVE BESIDE HERO
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'শিরোনাম (বাংলা)' : 'Box Title (Bengali)'}
                      </label>
                      <input
                        type="text"
                        value={design.hero.promoBoxTitleBn}
                        onChange={(e) =>
                          updateDesign({
                            hero: { ...design.hero, promoBoxTitleBn: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'শিরোনাম (ইংরেজি)' : 'Box Title (English)'}
                      </label>
                      <input
                        type="text"
                        value={design.hero.promoBoxTitleEn}
                        onChange={(e) =>
                          updateDesign({
                            hero: { ...design.hero, promoBoxTitleEn: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Slides List */}
              <div className="space-y-4">
                {design.hero.slides.map((slide, idx) => {
                  const slideResolved = resolveHeroSlideEffectiveConfig(design.hero, slide);
                  const isPreviewingThisSlide = previewHeroSlideIdx === idx;
                  return (
                    <div
                      key={slide.id}
                      data-testid={`hero-slide-card-${idx}`}
                      className={`p-4 rounded-2xl border space-y-4 transition-colors ${
                        isPreviewingThisSlide
                          ? 'border-indigo-400 bg-indigo-50/20'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#061A40] text-white text-xs font-mono font-bold">
                            Slide #{idx + 1}
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={slide.enabled}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, enabled: e.target.checked } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              className="w-4 h-4 accent-emerald-600"
                            />
                            <span>{slide.enabled ? 'Active' : 'Hidden'}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewHeroSlideIdx(idx);
                              setPreviewModuleMode('HERO');
                              setInlineSectionPreviewOpen(true);
                              inlinePreviewRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'nearest',
                              });
                            }}
                            data-testid={`preview-hero-slide-${idx}`}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                              isPreviewingThisSlide
                                ? 'bg-orange-600 text-white'
                                : 'bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>
                              {isPreviewingThisSlide
                                ? lang === 'bn'
                                  ? 'প্রিভিউ চলছে'
                                  : 'Previewing'
                                : lang === 'bn'
                                ? 'এই স্লাইডটি প্রিভিউ করুন'
                                : 'Preview Slide'}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const list = [...design.hero.slides];
                              const temp = list[idx - 1];
                              list[idx - 1] = { ...list[idx], order: idx };
                              list[idx] = { ...temp, order: idx + 1 };
                              updateDesign({ hero: { ...design.hero, slides: list } });
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === design.hero.slides.length - 1}
                            onClick={() => {
                              const list = [...design.hero.slides];
                              const temp = list[idx + 1];
                              list[idx + 1] = { ...list[idx], order: idx + 2 };
                              list[idx] = { ...temp, order: idx + 1 };
                              updateDesign({ hero: { ...design.hero, slides: list } });
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {design.hero.slides.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextSlides = design.hero.slides.filter(
                                  (s) => s.id !== slide.id
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                if (previewHeroSlideIdx >= nextSlides.length) {
                                  setPreviewHeroSlideIdx(Math.max(0, nextSlides.length - 1));
                                }
                              }}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Slide Display Mode: Text + Image vs Full-Image Banner Only */}
                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 text-xs">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {lang === 'bn'
                              ? 'স্লাইড ডিসপ্লে মোড (Text vs Full Image)'
                              : 'Slide Display Mode'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {lang === 'bn'
                              ? 'চাইলে শুধু ব্যানার ইমেজ দিয়ে পুরো স্লাইডটি দেখাতে পারেন।'
                              : 'Choose standard text overlay or pure full-bleed banner image.'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                          <button
                            type="button"
                            data-testid={`slide-mode-text-btn-${idx}`}
                            onClick={() => {
                              const nextSlides = design.hero.slides.map((s) =>
                                s.id === slide.id ? { ...s, displayMode: 'TEXT_AND_IMAGE' as const } : s
                              );
                              updateDesign({
                                hero: { ...design.hero, fullImageMode: false, slides: nextSlides },
                              });
                            }}
                            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                              !slideResolved.isFullImageMode
                                ? 'bg-[#061A40] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {lang === 'bn' ? 'টেক্সট + ব্যানার' : 'Text + Image'}
                          </button>
                          <button
                            type="button"
                            data-testid={`slide-mode-full-image-btn-${idx}`}
                            onClick={() => {
                              const nextSlides = design.hero.slides.map((s) =>
                                s.id === slide.id ? { ...s, displayMode: 'FULL_IMAGE_ONLY' as const } : s
                              );
                              updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                            }}
                            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                              slideResolved.isFullImageMode
                                ? 'bg-orange-600 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {lang === 'bn' ? 'পুরোটা শুধু ইমেজ' : 'Full Banner Image'}
                          </button>
                        </div>
                      </div>

                      {/* Image Upload System (Desktop & Mobile Banner Images) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {/* Desktop Banner Upload */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                              {lang === 'bn'
                                ? 'ডেস্কটপ ব্যানার ইমেজ আপলোড'
                                : 'Desktop Banner Image Upload'}
                            </span>
                            {slide.desktopImageUrl && (
                              <button
                                type="button"
                                data-testid={`clear-desktop-img-${idx}`}
                                onClick={() => {
                                  const nextSlides = design.hero.slides.map((s) =>
                                    s.id === slide.id ? { ...s, desktopImageUrl: '' } : s
                                  );
                                  updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                }}
                                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                {lang === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
                              </button>
                            )}
                          </div>

                          {slide.desktopImageUrl && (
                            <div className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                              <img
                                src={slide.desktopImageUrl}
                                alt={`Slide ${idx + 1} Desktop`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingImageKey === `slide-desktop-${slide.id}`
                                  ? lang === 'bn'
                                    ? 'লোড হচ্ছে...'
                                    : 'Uploading...'
                                  : lang === 'bn'
                                  ? 'ইমেজ আপলোড'
                                  : 'Upload Image'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                data-testid={`upload-hero-desktop-img-${idx}`}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  handleUploadImageField(
                                    `slide-desktop-${slide.id}`,
                                    file,
                                    (dataUrl) => {
                                      const nextSlides = design.hero.slides.map((s) =>
                                        s.id === slide.id ? { ...s, desktopImageUrl: dataUrl } : s
                                      );
                                      updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                      setPreviewHeroSlideIdx(idx);
                                    },
                                    { maxWidth: 1600, maxHeight: 720 }
                                  );
                                }}
                              />
                            </label>
                            <input
                              type="url"
                              value={slide.desktopImageUrl}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, desktopImageUrl: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              placeholder={
                                lang === 'bn'
                                  ? 'অথবা ইমেজ URL পেস্ট করুন (https://...)'
                                  : 'Or paste image URL (https://...)'
                              }
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-[11px]"
                            />
                          </div>
                        </div>

                        {/* Mobile Banner Upload */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                              <Smartphone className="w-3.5 h-3.5 text-orange-600" />
                              {lang === 'bn'
                                ? 'মোবাইল ব্যানার ইমেজ (ঐচ্ছিক)'
                                : 'Mobile Banner Image (Optional)'}
                            </span>
                            {slide.mobileImageUrl && (
                              <button
                                type="button"
                                data-testid={`clear-mobile-img-${idx}`}
                                onClick={() => {
                                  const nextSlides = design.hero.slides.map((s) =>
                                    s.id === slide.id ? { ...s, mobileImageUrl: '' } : s
                                  );
                                  updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                }}
                                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                {lang === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
                              </button>
                            )}
                          </div>

                          {slide.mobileImageUrl && (
                            <div className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                              <img
                                src={slide.mobileImageUrl}
                                alt={`Slide ${idx + 1} Mobile`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingImageKey === `slide-mobile-${slide.id}`
                                  ? lang === 'bn'
                                    ? 'লোড হচ্ছে...'
                                    : 'Uploading...'
                                  : lang === 'bn'
                                  ? 'মোবাইল ইমেজ'
                                  : 'Upload Mobile'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                data-testid={`upload-hero-mobile-img-${idx}`}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  handleUploadImageField(
                                    `slide-mobile-${slide.id}`,
                                    file,
                                    (dataUrl) => {
                                      const nextSlides = design.hero.slides.map((s) =>
                                        s.id === slide.id ? { ...s, mobileImageUrl: dataUrl } : s
                                      );
                                      updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                      setPreviewHeroSlideIdx(idx);
                                    },
                                    { maxWidth: 960, maxHeight: 720 }
                                  );
                                }}
                              />
                            </label>
                            <input
                              type="url"
                              value={slide.mobileImageUrl}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, mobileImageUrl: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              placeholder={
                                lang === 'bn'
                                  ? 'ফাঁকা রাখলে ডেস্কটপ ইমেজই ব্যবহার হবে'
                                  : 'Optional — falls back to desktop image'
                              }
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-[11px]"
                            />
                          </div>
                        </div>
                      </div>

                      {slideResolved.isFullImageMode ? (
                        <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-orange-950">
                            {lang === 'bn'
                              ? 'এই স্লাইডটি পুরোপুরি ইমেজ ব্যানার হিসেবে প্রদর্শিত হবে (ক্লিক করলে নিচের লিংকে যাবে)।'
                              : 'This slide renders as a pure full-bleed clickable banner image.'}
                          </span>
                          <div className="flex items-center gap-2 min-w-[220px]">
                            <span className="font-semibold text-slate-700 shrink-0">Link:</span>
                            <input
                              type="text"
                              value={slide.buttonLink}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, buttonLink: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              placeholder="#catalog"
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'স্লাইড শিরোনাম (বাংলা)' : 'Slide Title (Bengali)'}
                            </label>
                            <input
                              type="text"
                              value={slide.titleBn}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, titleBn: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'স্লাইড শিরোনাম (ইংরেজি)' : 'Slide Title (English)'}
                            </label>
                            <input
                              type="text"
                              value={slide.titleEn}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, titleEn: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              {lang === 'bn'
                                ? 'সাবটাইটেল ও বিবরণ (বাংলা)'
                                : 'Subtitle & Description (Bengali)'}
                            </label>
                            <textarea
                              rows={2}
                              value={slide.subtitleBn}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, subtitleBn: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              {lang === 'bn'
                                ? 'সাবটাইটেল ও বিবরণ (ইংরেজি)'
                                : 'Subtitle & Description (English)'}
                            </label>
                            <textarea
                              rows={2}
                              value={slide.subtitleEn}
                              onChange={(e) => {
                                const nextSlides = design.hero.slides.map((s) =>
                                  s.id === slide.id ? { ...s, subtitleEn: e.target.value } : s
                                );
                                updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                {lang === 'bn' ? 'বাটন টেক্সট (বাংলা)' : 'Button Text (BN)'}
                              </label>
                              <input
                                type="text"
                                value={slide.buttonTextBn}
                                onChange={(e) => {
                                  const nextSlides = design.hero.slides.map((s) =>
                                    s.id === slide.id ? { ...s, buttonTextBn: e.target.value } : s
                                  );
                                  updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                {lang === 'bn' ? 'বাটন টেক্সট (ইংরেজি)' : 'Button Text (EN)'}
                              </label>
                              <input
                                type="text"
                                value={slide.buttonTextEn}
                                onChange={(e) => {
                                  const nextSlides = design.hero.slides.map((s) =>
                                    s.id === slide.id ? { ...s, buttonTextEn: e.target.value } : s
                                  );
                                  updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                {lang === 'bn' ? 'ব্যাকগ্রাউন্ড কালার' : 'Slide Background Color'}
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="color"
                                  value={slide.bgColor}
                                  onChange={(e) => {
                                    const nextSlides = design.hero.slides.map((s) =>
                                      s.id === slide.id ? { ...s, bgColor: e.target.value } : s
                                    );
                                    updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                  }}
                                  className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
                                />
                                <input
                                  type="text"
                                  value={slide.bgColor}
                                  onChange={(e) => {
                                    const nextSlides = design.hero.slides.map((s) =>
                                      s.id === slide.id ? { ...s, bgColor: e.target.value } : s
                                    );
                                    updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                  }}
                                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                {lang === 'bn' ? 'ব্যানার ইমেজের অবস্থান' : 'Banner Image Position'}
                              </label>
                              <select
                                value={slide.imagePosition || 'background'}
                                onChange={(e) => {
                                  const nextSlides = design.hero.slides.map((s) =>
                                    s.id === slide.id
                                      ? { ...s, imagePosition: e.target.value as any }
                                      : s
                                  );
                                  updateDesign({ hero: { ...design.hero, slides: nextSlides } });
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                              >
                                <option value="background">
                                  {lang === 'bn'
                                    ? 'ব্যাকগ্রাউন্ড হিসেবে (Full Cover)'
                                    : 'Background Cover (With Overlay)'}
                                </option>
                                <option value="right">
                                  {lang === 'bn' ? 'ডানপাশে ছবি (Split Right)' : 'Split Right Image'}
                                </option>
                                <option value="left">
                                  {lang === 'bn' ? 'বামপাশে ছবি (Split Left)' : 'Split Left Image'}
                                </option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 3: HOMEPAGE BODY / SECTION ORDER MANAGEMENT
          ================================================================= */}
          {activeSubTab === 'BODY_SECTIONS' && (
            <div
              data-testid="mp-design-panel-body-sections"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 03 • HOMEPAGE BODY SECTION ORDERING & VISIBILITY
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৩. হোমপেজ বডি সেকশন অর্ডারিং (Featured, Trending, Best Selling, New Arrivals)'
                    : '3. Homepage Body Sections & Order Management'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'কোন সেকশনটি আগে বা পরে থাকবে তা ↑ ↓ বাটন দিয়ে সাজান এবং যেকোনো সেকশন চালু বা বন্ধ করুন।'
                    : 'Reorder homepage sections dynamically and configure titles, layouts, and product display limits.'}
                </p>
              </div>

              <div className="space-y-3">
                {design.bodySections
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((sec, idx, sortedArr) => (
                    <div
                      key={sec.id}
                      data-testid={`body-section-row-${sec.id}`}
                      className={`p-4 rounded-2xl border transition-all ${
                        sec.enabled
                          ? 'bg-white border-slate-200 shadow-2xs'
                          : 'bg-slate-50/70 border-slate-200/70 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-[#061A40] text-white text-xs font-mono font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sec.enabled}
                              onChange={(e) => {
                                const next = design.bodySections.map((item) =>
                                  item.id === sec.id ? { ...item, enabled: e.target.checked } : item
                                );
                                updateDesign({ bodySections: next });
                              }}
                              className="w-4 h-4 accent-indigo-600 rounded"
                            />
                            <span className="text-sm font-bold text-slate-900">
                              {lang === 'bn' ? sec.titleBn : sec.titleEn}
                            </span>
                          </label>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                            {sec.id}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={sec.layout}
                            onChange={(e) => {
                              const next = design.bodySections.map((item) =>
                                item.id === sec.id
                                  ? { ...item, layout: e.target.value as any }
                                  : item
                              );
                              updateDesign({ bodySections: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                          >
                            <option value="CAROUSEL">Horizontal Carousel</option>
                            <option value="GRID">Multi-Column Grid</option>
                            <option value="SPLIT_STRIP">Split Spotlight Strip</option>
                          </select>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const copy = sortedArr.map((s) => ({ ...s }));
                              const prevOrder = copy[idx - 1].order;
                              copy[idx - 1].order = copy[idx].order;
                              copy[idx].order = prevOrder;
                              updateDesign({ bodySections: copy });
                            }}
                            data-testid={`move-up-section-${sec.id}`}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sortedArr.length - 1}
                            onClick={() => {
                              const copy = sortedArr.map((s) => ({ ...s }));
                              const nextOrder = copy[idx + 1].order;
                              copy[idx + 1].order = copy[idx].order;
                              copy[idx].order = nextOrder;
                              updateDesign({ bodySections: copy });
                            }}
                            data-testid={`move-down-section-${sec.id}`}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {sec.enabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-100 text-xs">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {lang === 'bn' ? 'শিরোনাম (বাংলা)' : 'Section Title (BN)'}
                            </label>
                            <input
                              type="text"
                              value={sec.titleBn}
                              onChange={(e) => {
                                const next = design.bodySections.map((item) =>
                                  item.id === sec.id ? { ...item, titleBn: e.target.value } : item
                                );
                                updateDesign({ bodySections: next });
                              }}
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {lang === 'bn' ? 'শিরোনাম (ইংরেজি)' : 'Section Title (EN)'}
                            </label>
                            <input
                              type="text"
                              value={sec.titleEn}
                              onChange={(e) => {
                                const next = design.bodySections.map((item) =>
                                  item.id === sec.id ? { ...item, titleEn: e.target.value } : item
                                );
                                updateDesign({ bodySections: next });
                              }}
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                {lang === 'bn' ? 'প্রোডাক্ট সংখ্যা' : 'Product Limit'}
                              </label>
                              <input
                                type="number"
                                min={2}
                                max={24}
                                value={sec.displayLimit}
                                onChange={(e) => {
                                  const next = design.bodySections.map((item) =>
                                    item.id === sec.id
                                      ? { ...item, displayLimit: Number(e.target.value) || 12 }
                                      : item
                                  );
                                  updateDesign({ bodySections: next });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                {lang === 'bn' ? 'কলাম সংখ্যা' : 'Columns'}
                              </label>
                              <select
                                value={sec.desktopColumns}
                                onChange={(e) => {
                                  const next = design.bodySections.map((item) =>
                                    item.id === sec.id
                                      ? { ...item, desktopColumns: Number(e.target.value) as any }
                                      : item
                                  );
                                  updateDesign({ bodySections: next });
                                }}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                              >
                                <option value={2}>2 Cols</option>
                                <option value={3}>3 Cols</option>
                                <option value={4}>4 Cols</option>
                                <option value={6}>6 Cols</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 4: CATEGORY DESIGN
          ================================================================= */}
          {activeSubTab === 'CATEGORIES' && (
            <div
              data-testid="mp-design-panel-categories"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 04 • ALL CATEGORIES & SUBCATEGORY DISPLAY STYLE
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৪. অল ক্যাটাগরিজ ও সাব-ক্যাটাগরি ডিজাইন স্টাইল'
                    : '4. All Categories & Subcategory Layout Design'}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                {(
                  [
                    {
                      id: 'BOX',
                      titleBn: 'বক্স কার্ড গ্রিড (Box Card)',
                      titleEn: 'Box Card Grid (Recommended)',
                      desc: 'Icon + Category Name inside structured cards',
                    },
                    {
                      id: 'CIRCLE',
                      titleBn: 'সার্কেল আইকন স্টাইল (Circle Avatar)',
                      titleEn: 'Circular Icon Grid',
                      desc: 'Round icon badge with centered title below',
                    },
                    {
                      id: 'TEXT_ONLY',
                      titleBn: 'শুধু টেক্সট পিল (Text Only)',
                      titleEn: 'Clean Text Pills',
                      desc: 'Minimal typographic category selector buttons',
                    },
                    {
                      id: 'ICON_ONLY',
                      titleBn: 'শুধু আইকন স্ট্রিপ (Icon Only)',
                      titleEn: 'Compact Icon Strip',
                      desc: 'Ultra-compact icon bar with hover tooltips',
                    },
                    {
                      id: 'CAROUSEL',
                      titleBn: 'হরাইজন্টাল ক্যারোসেল (Carousel)',
                      titleEn: 'Horizontal Category Carousel',
                      desc: 'Swipeable single-row category slider',
                    },
                    {
                      id: 'IMAGE_CARD',
                      titleBn: 'ইমেজ ফোকাসড কার্ড (Image Card)',
                      titleEn: 'Visual Category Cards',
                      desc: 'Large visual category cards with bold labels',
                    },
                  ] as Array<{
                    id: MarketplaceCategoryStylePreset;
                    titleBn: string;
                    titleEn: string;
                    desc: string;
                  }>
                ).map((preset) => {
                  const active = design.categoryDesign.stylePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        updateDesign({
                          categoryDesign: { ...design.categoryDesign, stylePreset: preset.id },
                        });
                        if (['BOX', 'CIRCLE', 'TEXT_ONLY', 'ICON_ONLY'].includes(preset.id)) {
                          saveCategoryDisplayStyle(preset.id as any);
                        }
                      }}
                      data-testid={`select-category-preset-${preset.id.toLowerCase()}`}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-[#061A40] text-white border-[#061A40] shadow-sm'
                          : 'bg-slate-50/70 hover:bg-white text-slate-800 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">
                          {lang === 'bn' ? preset.titleBn : preset.titleEn}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#FF7A00]" />}
                      </div>
                      <p className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {preset.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? 'সাব-ক্যাটাগরি বার দেখান' : 'Show Subcategories'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.categoryDesign.showSubcategories}
                    onChange={(e) =>
                      updateDesign({
                        categoryDesign: {
                          ...design.categoryDesign,
                          showSubcategories: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? 'চাইল্ড ক্যাটাগরি দেখান' : 'Show Child Categories'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.categoryDesign.showChildCategories}
                    onChange={(e) =>
                      updateDesign({
                        categoryDesign: {
                          ...design.categoryDesign,
                          showChildCategories: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <div>
                  <select
                    value={design.categoryDesign.desktopColumns}
                    onChange={(e) =>
                      updateDesign({
                        categoryDesign: {
                          ...design.categoryDesign,
                          desktopColumns: Number(e.target.value) as any,
                        },
                      })
                    }
                    className="w-full h-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value={4}>Desktop: 4 Columns</option>
                    <option value={5}>Desktop: 5 Columns</option>
                    <option value={6}>Desktop: 6 Columns (Default)</option>
                    <option value={8}>Desktop: 8 Columns</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 5: PRODUCT SECTION DESIGN
          ================================================================= */}
          {activeSubTab === 'PRODUCT_SECTIONS' && (
            <div
              data-testid="mp-design-panel-product-sections"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 05 • CURATED PRODUCT DISPLAY SECTIONS
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৫. প্রোডাক্ট ডিসপ্লে সেকশন কনফিগারেশন'
                    : '5. Product Display Sections Configuration'}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {design.bodySections
                  .filter((s) => s.id !== 'popular_categories')
                  .map((sec) => (
                    <div
                      key={sec.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">
                          {lang === 'bn' ? sec.titleBn : sec.titleEn}
                        </span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sec.enabled}
                            onChange={(e) => {
                              const next = design.bodySections.map((item) =>
                                item.id === sec.id ? { ...item, enabled: e.target.checked } : item
                              );
                              updateDesign({ bodySections: next });
                            }}
                            className="w-4 h-4 accent-indigo-600"
                          />
                          <span className="font-semibold text-slate-600">
                            {sec.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Layout</label>
                          <select
                            value={sec.layout}
                            onChange={(e) => {
                              const next = design.bodySections.map((item) =>
                                item.id === sec.id
                                  ? { ...item, layout: e.target.value as any }
                                  : item
                              );
                              updateDesign({ bodySections: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="CAROUSEL">Carousel Strip</option>
                            <option value="GRID">Product Grid</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Max Items</label>
                          <input
                            type="number"
                            min={4}
                            max={24}
                            value={sec.displayLimit}
                            onChange={(e) => {
                              const next = design.bodySections.map((item) =>
                                item.id === sec.id
                                  ? { ...item, displayLimit: Number(e.target.value) || 12 }
                                  : item
                              );
                              updateDesign({ bodySections: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 6: PRODUCT CARD DESIGN & ACTION BUTTONS
          ================================================================= */}
          {activeSubTab === 'PRODUCT_CARD' && (
            <div
              data-testid="mp-design-panel-product-card"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 06 • PRODUCT CARD STYLE & BUTTON CUSTOMIZER
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৬. প্রোডাক্ট কার্ড স্টাইল ও বাটন কাস্টমাইজেশন (Details / + Bag / Order Now / Buy Now)'
                    : '6. Product Card Design & Action Button Management'}
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 Cols: 10 Card Presets + Button & Element Controls */}
                <div className="lg:col-span-7 space-y-5 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-800 mb-2.5">
                      {lang === 'bn'
                        ? 'রেডিমেড প্রোডাক্ট কার্ড স্টাইল নির্বাচন করুন (১০টি স্টাইল)'
                        : 'Select Ready-Made Product Card Style (10 Presets)'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PRODUCT_CARD_PRESET_LIST.map((preset) => {
                        const active = design.productCard.preset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyCardPreset(preset.id)}
                            data-testid={`product-card-preset-${preset.id.toLowerCase()}`}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-[#061A40] text-white border-[#061A40]'
                                : 'bg-slate-50/70 hover:bg-white text-slate-800 border-slate-200'
                            }`}
                          >
                            <div className="font-bold flex items-center justify-between">
                              <span>{lang === 'bn' ? preset.nameBn : preset.nameEn}</span>
                              {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00]" />}
                            </div>
                            <p
                              className={`text-[10px] mt-0.5 ${
                                active ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {lang === 'bn' ? preset.descBn : preset.descEn}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Primary & Secondary Action Button Configuration */}
                  <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 space-y-4">
                    <h4 className="font-bold text-slate-900 text-sm">
                      {lang === 'bn'
                        ? 'প্রোডাক্ট কার্ড বাটন কনফিগারেশন (Details / + Bag / Order Now / Buy Now)'
                        : 'Product Card Button Customization'}
                    </h4>

                    {/* Quick 1-Click Button Text Presets */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-600 block">
                        {lang === 'bn'
                          ? '১-ক্লিকে বাটন কম্বিনেশন সিলেক্ট করুন:'
                          : 'Quick Button Combinations:'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {[
                          {
                            id: 'details_bag',
                            label: 'Details + "+ Bag"',
                            primaryType: 'ADD_TO_CART' as MarketplaceProductCardActionType,
                            pEn: '+ Bag',
                            pBn: '+ ব্যাগ',
                            secType: 'VIEW_DETAILS' as MarketplaceProductCardActionType,
                            sEn: 'Details',
                            sBn: 'বিস্তারিত',
                          },
                          {
                            id: 'details_order_now',
                            label: 'Details + "Order Now"',
                            primaryType: 'ORDER_NOW' as MarketplaceProductCardActionType,
                            pEn: 'Order Now',
                            pBn: 'অর্ডার নাও',
                            secType: 'VIEW_DETAILS' as MarketplaceProductCardActionType,
                            sEn: 'Details',
                            sBn: 'বিস্তারিত',
                          },
                          {
                            id: 'details_buy_now',
                            label: 'Details + "Buy Now"',
                            primaryType: 'BUY_NOW' as MarketplaceProductCardActionType,
                            pEn: 'Buy Now',
                            pBn: 'বাই নাও',
                            secType: 'VIEW_DETAILS' as MarketplaceProductCardActionType,
                            sEn: 'Details',
                            sBn: 'বিস্তারিত',
                          },
                          {
                            id: 'only_order_now',
                            label: 'Only "Order Now" (Full Width)',
                            primaryType: 'ORDER_NOW' as MarketplaceProductCardActionType,
                            pEn: 'Order Now',
                            pBn: 'অর্ডার করুন',
                            secType: 'NONE' as MarketplaceProductCardActionType,
                            sEn: '',
                            sBn: '',
                          },
                          {
                            id: 'only_buy_now',
                            label: 'Only "Buy Now" (Full Width)',
                            primaryType: 'BUY_NOW' as MarketplaceProductCardActionType,
                            pEn: 'Buy Now',
                            pBn: 'এখনই কিনুন',
                            secType: 'NONE' as MarketplaceProductCardActionType,
                            sEn: '',
                            sBn: '',
                          },
                        ].map((combo) => (
                          <button
                            key={combo.id}
                            type="button"
                            data-testid={`card-btn-combo-${combo.id}`}
                            onClick={() =>
                              updateDesign({
                                productCard: {
                                  ...design.productCard,
                                  primaryButtonType: combo.primaryType,
                                  primaryButtonTextEn: combo.pEn,
                                  primaryButtonTextBn: combo.pBn,
                                  secondaryButtonType: combo.secType,
                                  secondaryButtonTextEn: combo.sEn,
                                  secondaryButtonTextBn: combo.sBn,
                                },
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#061A40] hover:text-white border border-slate-200 text-slate-800 font-semibold cursor-pointer transition-colors"
                          >
                            {combo.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'প্রাইমারি অ্যাকশন বাটন টাইপ' : 'Primary Action Button'}
                        </label>
                        <select
                          value={design.productCard.primaryButtonType}
                          onChange={(e) =>
                            updateDesign({
                              productCard: {
                                ...design.productCard,
                                primaryButtonType: e.target.value as any,
                              },
                            })
                          }
                          data-testid="card-primary-btn-type-select"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                        >
                          <option value="ADD_TO_CART">Add to Bag / Cart (+ Bag)</option>
                          <option value="ORDER_NOW">Order Now (Direct Checkout)</option>
                          <option value="BUY_NOW">Buy Now (Express Checkout)</option>
                          <option value="VIEW_DETAILS">View Product Details</option>
                          <option value="NONE">Hidden (No Primary Button)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'সেকেন্ডারি বাটন টাইপ' : 'Secondary Button'}
                        </label>
                        <select
                          value={design.productCard.secondaryButtonType}
                          onChange={(e) =>
                            updateDesign({
                              productCard: {
                                ...design.productCard,
                                secondaryButtonType: e.target.value as any,
                              },
                            })
                          }
                          data-testid="card-secondary-btn-type-select"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                        >
                          <option value="VIEW_DETAILS">Details (বিস্তারিত)</option>
                          <option value="QUICK_VIEW">Quick View</option>
                          <option value="BUY_NOW">Buy Now</option>
                          <option value="NONE">None (Single Full-Width Button)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'প্রাইমারি বাটন টেক্সট (বাংলা)' : 'Primary Button Text (BN)'}
                        </label>
                        <input
                          type="text"
                          value={design.productCard.primaryButtonTextBn}
                          onChange={(e) =>
                            updateDesign({
                              productCard: {
                                ...design.productCard,
                                primaryButtonTextBn: e.target.value,
                              },
                            })
                          }
                          data-testid="card-primary-btn-text-bn"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'প্রাইমারি বাটন টেক্সট (ইংরেজি)' : 'Primary Button Text (EN)'}
                        </label>
                        <input
                          type="text"
                          value={design.productCard.primaryButtonTextEn}
                          onChange={(e) =>
                            updateDesign({
                              productCard: {
                                ...design.productCard,
                                primaryButtonTextEn: e.target.value,
                              },
                            })
                          }
                          data-testid="card-primary-btn-text-en"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'বাটন কালার' : 'Primary Button Color'}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={design.productCard.primaryButtonBgColor}
                            onChange={(e) =>
                              updateDesign({
                                productCard: {
                                  ...design.productCard,
                                  primaryButtonBgColor: e.target.value,
                                },
                              })
                            }
                            className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={design.productCard.primaryButtonBgColor}
                            onChange={(e) =>
                              updateDesign({
                                productCard: {
                                  ...design.productCard,
                                  primaryButtonBgColor: e.target.value,
                                },
                              })
                            }
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'বাটনের আকার ও শেপ' : 'Button Shape & Size'}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={design.productCard.buttonShape}
                            onChange={(e) =>
                              updateDesign({
                                productCard: {
                                  ...design.productCard,
                                  buttonShape: e.target.value as any,
                                },
                              })
                            }
                            className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                          >
                            <option value="rounded">Rounded</option>
                            <option value="pill">Pill</option>
                            <option value="sharp">Sharp</option>
                          </select>
                          <select
                            value={design.productCard.buttonSize}
                            onChange={(e) =>
                              updateDesign({
                                productCard: {
                                  ...design.productCard,
                                  buttonSize: e.target.value as any,
                                },
                              })
                            }
                            className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                          >
                            <option value="sm">Small</option>
                            <option value="md">Medium</option>
                            <option value="lg">Large</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Element Visibility Checkboxes */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { key: 'showCategoryName', labelBn: 'ক্যাটাগরি নাম', labelEn: 'Category Name' },
                        { key: 'showProductCode', labelBn: 'প্রোডাক্ট কোড (SKU)', labelEn: 'Product Code' },
                        { key: 'showRating', labelBn: 'রেটিং স্টার', labelEn: 'Product Rating' },
                        { key: 'showStockStatus', labelBn: 'স্টক ব্যাজ', labelEn: 'Stock Status' },
                        { key: 'showRegularPrice', labelBn: 'পূর্বের মূল্য (কাটা)', labelEn: 'Regular Price' },
                        { key: 'showDiscountBadge', labelBn: 'ডিসকাউন্ট % ব্যাজ', labelEn: 'Discount % Badge' },
                        { key: 'showDescription', labelBn: 'সংক্ষিপ্ত বিবরণ', labelEn: 'Short Description' },
                        { key: 'showWishlistBtn', labelBn: 'উইশলিস্ট বাটন', labelEn: 'Wishlist Button' },
                        { key: 'showCompareBtn', labelBn: 'কম্পেয়ার বাটন', labelEn: 'Compare Button' },
                      ] as Array<{
                        key: keyof MarketplaceDesignSystem['productCard'];
                        labelBn: string;
                        labelEn: string;
                      }>
                    ).map((el) => (
                      <label
                        key={el.key}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer"
                      >
                        <span className="font-semibold text-slate-700">
                          {lang === 'bn' ? el.labelBn : el.labelEn}
                        </span>
                        <input
                          type="checkbox"
                          checked={Boolean(design.productCard[el.key])}
                          onChange={(e) =>
                            updateDesign({
                              productCard: {
                                ...design.productCard,
                                [el.key]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-indigo-600"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Right 5 Cols: Live Interactive Product Card Preview */}
                <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3 sticky top-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                      LIVE PRODUCT CARD PREVIEW
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono font-semibold">
                      {design.productCard.preset}
                    </span>
                  </div>

                  <div
                    data-testid="live-product-card-preview"
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs max-w-[290px] mx-auto"
                  >
                    <div className="relative h-44 bg-gradient-to-br from-slate-800 to-indigo-950 flex items-center justify-center text-white p-4">
                      <div className="text-center space-y-1">
                        <ShoppingBag className="w-8 h-8 text-orange-400 mx-auto" />
                        <span className="text-xs font-bold block">Royal Jamdani Saree</span>
                      </div>
                      {design.productCard.showDiscountBadge && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-bold font-mono">
                          -20% OFF
                        </span>
                      )}
                      <div className="absolute top-2 right-2 flex flex-col gap-1">
                        {design.productCard.showWishlistBtn && (
                          <span className="w-7 h-7 rounded-full bg-white/90 text-rose-600 flex items-center justify-center shadow-2xs">
                            <Heart className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {design.productCard.showCompareBtn && (
                          <span className="w-7 h-7 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs">
                            <Scale className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2">
                      {(design.productCard.showCategoryName ||
                        design.productCard.showProductCode) && (
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          {design.productCard.showCategoryName && (
                            <span className="font-semibold text-[#EA580C]">Fashion & Apparel</span>
                          )}
                          {design.productCard.showProductCode && (
                            <span className="font-mono">KXP-101</span>
                          )}
                        </div>
                      )}

                      {design.productCard.showTitle && (
                        <h4 className="text-xs font-bold text-[#061A40] line-clamp-2">
                          {lang === 'bn'
                            ? 'রয়েল জামদানি শাড়ি — ১০০% হ্যান্ডলুম কটন'
                            : 'Royal Heritage Jamdani Saree — Handloom Cotton'}
                        </h4>
                      )}

                      {design.productCard.showDescription && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {lang === 'bn'
                            ? 'ঐতিহ্যবাহী বুনন ও প্রিমিয়াম সুতার তৈরি আসল জামদানি শাড়ি।'
                            : 'Authentic handwoven Jamdani with verified quality inspection.'}
                        </p>
                      )}

                      {(design.productCard.showRating || design.productCard.showStockStatus) && (
                        <div className="flex items-center justify-between text-[11px]">
                          {design.productCard.showRating && (
                            <span className="flex items-center gap-1 text-amber-500 font-bold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              4.9 {design.productCard.showReviewCount && '(42)'}
                            </span>
                          )}
                          {design.productCard.showStockStatus && (
                            <span className="text-emerald-700 font-semibold">
                              {lang === 'bn' ? 'স্টকে আছে' : 'In Stock'}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-baseline gap-2">
                          {design.productCard.showDiscountPrice && (
                            <span className="text-base font-bold font-mono text-[#061A40]">
                              ৳3,200
                            </span>
                          )}
                          {design.productCard.showRegularPrice && (
                            <span className="text-xs font-mono text-slate-400 line-through">
                              ৳4,000
                            </span>
                          )}
                        </div>

                        <div
                          className={`grid gap-2 ${
                            cardBtnPreview.showPrimary && cardBtnPreview.showSecondary
                              ? 'grid-cols-2'
                              : 'grid-cols-1'
                          }`}
                        >
                          {cardBtnPreview.showSecondary && (
                            <button
                              type="button"
                              className={`${cardBtnPreview.sizeClass} ${cardBtnPreview.shapeClass} border border-slate-200 font-semibold text-slate-700 text-center`}
                            >
                              {cardBtnPreview.secondaryLabel}
                            </button>
                          )}
                          {cardBtnPreview.showPrimary && (
                            <button
                              type="button"
                              style={{
                                backgroundColor: cardBtnPreview.primaryBgColor,
                                color: cardBtnPreview.primaryTextColor,
                              }}
                              className={`${cardBtnPreview.sizeClass} ${cardBtnPreview.shapeClass} font-bold text-center`}
                            >
                              {cardBtnPreview.primaryLabel}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 7: PRODUCT FILTERING SYSTEM
          ================================================================= */}
          {activeSubTab === 'FILTERS' && (
            <div
              data-testid="mp-design-panel-filters"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 07 • INTERACTIVE PRICE SLIDER & PRODUCT FILTER SYSTEM
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৭. প্রোডাক্ট ফিল্টারিং ও প্রাইস রেঞ্জ স্লাইডার সিস্টেম'
                    : '7. Product Filtering & Interactive Price Range Slider'}
                </h3>
              </div>

              {/* Price Range Configuration */}
              <div className="p-4 rounded-2xl border border-orange-200/80 bg-orange-50/40 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'প্রাইসিং রেঞ্জ স্লাইডার কনফিগারেশন (Min / Max Price Range)'
                      : 'Interactive Price Range Slider Settings'}
                  </h4>
                  <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={design.filtering.enablePriceFilter}
                      onChange={(e) =>
                        updateDesign({
                          filtering: {
                            ...design.filtering,
                            enablePriceFilter: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-orange-600"
                    />
                    <span>{lang === 'bn' ? 'প্রাইস ফিল্টার চালু' : 'Enable Price Filter'}</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'সর্বনিম্ন মূল্য (Min ৳)' : 'Minimum Price (৳)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={design.filtering.minPriceLimit}
                      onChange={(e) =>
                        updateDesign({
                          filtering: {
                            ...design.filtering,
                            minPriceLimit: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                      data-testid="filter-min-price-limit-input"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'সর্বোচ্চ মূল্য (Max ৳)' : 'Maximum Price (৳)'}
                    </label>
                    <input
                      type="number"
                      min={500}
                      value={design.filtering.maxPriceLimit}
                      onChange={(e) =>
                        updateDesign({
                          filtering: {
                            ...design.filtering,
                            maxPriceLimit: Math.max(500, Number(e.target.value) || 15000),
                          },
                        })
                      }
                      data-testid="filter-max-price-limit-input"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'স্লাইডার স্টেপ (৳)' : 'Slider Step (৳)'}
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={design.filtering.priceStep}
                      onChange={(e) =>
                        updateDesign({
                          filtering: {
                            ...design.filtering,
                            priceStep: Math.max(10, Number(e.target.value) || 100),
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'প্রাইস ফিল্টার মোড' : 'Price Filter Mode'}
                    </label>
                    <select
                      value={design.filtering.priceFilterMode}
                      onChange={(e) =>
                        updateDesign({
                          filtering: {
                            ...design.filtering,
                            priceFilterMode: e.target.value as any,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="INTERACTIVE_SLIDER_AND_PRESETS">
                        Range Slider + Quick Brackets
                      </option>
                      <option value="SLIDER_ONLY">Interactive Range Slider Only</option>
                      <option value="PRESET_BRACKETS_ONLY">Preset Price Brackets Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Individual Filter Modules Enable/Disable & Order */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {lang === 'bn'
                    ? 'কোন কোন ফিল্টার মার্কেটপ্লেসে চালু থাকবে তা নির্বাচন করুন:'
                    : 'Enable / Disable & Reorder Marketplace Filters:'}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {design.filtering.filters.map((fItem) => (
                    <div
                      key={fItem.id}
                      data-testid={`filter-module-card-${fItem.id}`}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={fItem.enabled}
                          onChange={(e) => {
                            const nextFilters = design.filtering.filters.map((f) =>
                              f.id === fItem.id ? { ...f, enabled: e.target.checked } : f
                            );
                            updateDesign({
                              filtering: { ...design.filtering, filters: nextFilters },
                            });
                          }}
                          className="w-4 h-4 accent-indigo-600 rounded"
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {lang === 'bn' ? fItem.labelBn : fItem.labelEn}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Type: {fItem.displayType}
                          </div>
                        </div>
                      </label>

                      <select
                        value={fItem.displayType}
                        onChange={(e) => {
                          const nextFilters = design.filtering.filters.map((f) =>
                            f.id === fItem.id
                              ? { ...f, displayType: e.target.value as any }
                              : f
                          );
                          updateDesign({
                            filtering: { ...design.filtering, filters: nextFilters },
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                      >
                        <option value="range">Range Slider</option>
                        <option value="checkbox">Checkbox</option>
                        <option value="radio">Radio List</option>
                        <option value="pills">Interactive Pills</option>
                        <option value="dropdown">Dropdown</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 8: NAVIGATION DESIGN
          ================================================================= */}
          {activeSubTab === 'NAVIGATION' && (
            <div
              data-testid="mp-design-panel-navigation"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 08 • ANNOUNCEMENT BAR & NAVIGATION LINKS
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৮. টপ অ্যানাউন্সমেন্ট বার ও নেভিগেশন কন্ট্রোল'
                    : '8. Top Announcement Bar & Navigation Design'}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'টপ অ্যানাউন্সমেন্ট টেক্সট (বাংলা)' : 'Announcement Text (BN)'}
                  </label>
                  <input
                    type="text"
                    value={design.navigation.announcementTextBn}
                    onChange={(e) =>
                      updateDesign({
                        navigation: {
                          ...design.navigation,
                          announcementTextBn: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'টপ অ্যানাউন্সমেন্ট টেক্সট (ইংরেজি)' : 'Announcement Text (EN)'}
                  </label>
                  <input
                    type="text"
                    value={design.navigation.announcementTextEn}
                    onChange={(e) =>
                      updateDesign({
                        navigation: {
                          ...design.navigation,
                          announcementTextEn: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? 'টপ অ্যানাউন্সমেন্ট বার' : 'Show Announcement Bar'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.navigation.showAnnouncementBar}
                    onChange={(e) =>
                      updateDesign({
                        navigation: {
                          ...design.navigation,
                          showAnnouncementBar: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? 'ব্রেডক্রাম্ব নেভিগেশন' : 'Show Breadcrumbs'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.navigation.showBreadcrumbs}
                    onChange={(e) =>
                      updateDesign({
                        navigation: {
                          ...design.navigation,
                          showBreadcrumbs: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="font-semibold text-slate-700">
                    {lang === 'bn' ? 'মোবাইল বটম নেভিগেশন বার' : 'Sticky Mobile Bottom Bar'}
                  </span>
                  <input
                    type="checkbox"
                    checked={design.navigation.showMobileBottomNav}
                    onChange={(e) =>
                      updateDesign({
                        navigation: {
                          ...design.navigation,
                          showMobileBottomNav: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 9: FOOTER DESIGN (BRANDING, SOCIAL, 4 COLUMNS, CONTACT)
          ================================================================= */}
          {activeSubTab === 'FOOTER' && (
            <div
              data-testid="mp-design-panel-footer"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 09 • COMPLETE FOOTER DESIGN & COLUMNS MANAGEMENT
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '৯. ফুটার ডিজাইন (লোগো, সোশ্যাল আইকন, কুইক লিংকস, ক্যাটাগরি, মাই অ্যাকাউন্ট ও পলিসি)'
                    : '9. Complete Footer Design (Branding, Social Icons, Quick Links, Categories, My Account & Policies)'}
                </h3>
              </div>

              {/* Brand Info & Contact Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'ব্র্যান্ড ট্যাগলাইন (বাংলা)' : 'Brand Tagline (Bengali)'}
                  </label>
                  <input
                    type="text"
                    value={footerCmsDraft.brandTaglineBn}
                    onChange={(e) =>
                      setFooterCmsDraft({ ...footerCmsDraft, brandTaglineBn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'ব্র্যান্ড ট্যাগলাইন (ইংরেজি)' : 'Brand Tagline (English)'}
                  </label>
                  <input
                    type="text"
                    value={footerCmsDraft.brandTaglineEn}
                    onChange={(e) =>
                      setFooterCmsDraft({ ...footerCmsDraft, brandTaglineEn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'ফুটার সংক্ষিপ্ত বিবরণ (বাংলা)' : 'Footer Description (Bengali)'}
                  </label>
                  <textarea
                    rows={2}
                    value={footerCmsDraft.aboutDescriptionBn}
                    onChange={(e) =>
                      setFooterCmsDraft({
                        ...footerCmsDraft,
                        aboutDescriptionBn: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'ফুটার সংক্ষিপ্ত বিবরণ (ইংরেজি)' : 'Footer Description (English)'}
                  </label>
                  <textarea
                    rows={2}
                    value={footerCmsDraft.aboutDescriptionEn}
                    onChange={(e) =>
                      setFooterCmsDraft({
                        ...footerCmsDraft,
                        aboutDescriptionEn: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সাপোর্ট হটলাইন নম্বর' : 'Support Hotline Phone'}
                  </label>
                  <input
                    type="text"
                    value={footerCmsDraft.supportPhone}
                    onChange={(e) =>
                      setFooterCmsDraft({ ...footerCmsDraft, supportPhone: e.target.value })
                    }
                    data-testid="admin-footer-phone-input"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'অফিশিয়াল ইমেইল' : 'Support Email'}
                  </label>
                  <input
                    type="email"
                    value={footerCmsDraft.supportEmail}
                    onChange={(e) =>
                      setFooterCmsDraft({ ...footerCmsDraft, supportEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'হেড অফিস ঠিকানা (বাংলা)' : 'Headquarters Address (Bengali)'}
                  </label>
                  <input
                    type="text"
                    value={footerCmsDraft.headquartersAddressBn}
                    onChange={(e) =>
                      setFooterCmsDraft({
                        ...footerCmsDraft,
                        headquartersAddressBn: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কপিরাইট টেক্সট (বাংলা)' : 'Copyright Text (Bengali)'}
                  </label>
                  <input
                    type="text"
                    value={footerCmsDraft.copyrightTextBn}
                    onChange={(e) =>
                      setFooterCmsDraft({ ...footerCmsDraft, copyrightTextBn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* Social Media Icons & URLs */}
              <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
                <h4 className="font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'সোশ্যাল মিডিয়া আইকন ও লিংকস (চালু / বন্ধ ও URL)'
                    : 'Social Media Icons & Links'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'facebook', label: 'Facebook Page URL' },
                      { key: 'instagram', label: 'Instagram Profile URL' },
                      { key: 'youtube', label: 'YouTube Channel URL' },
                      { key: 'whatsapp', label: 'WhatsApp Support Link' },
                      { key: 'tiktok', label: 'TikTok Profile URL' },
                      { key: 'linkedin', label: 'LinkedIn Company URL' },
                    ] as Array<{ key: keyof MarketplaceFooterCmsConfig['socialLinks']; label: string }>
                  ).map((soc) => {
                    const isSocEnabled = design.footerDesign.enabledSocialKeys.includes(soc.key);
                    return (
                      <div
                        key={soc.key}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <label className="font-semibold text-slate-700">{soc.label}</label>
                          <input
                            type="checkbox"
                            checked={isSocEnabled}
                            onChange={(e) => {
                              const nextKeys = e.target.checked
                                ? [...design.footerDesign.enabledSocialKeys, soc.key]
                                : design.footerDesign.enabledSocialKeys.filter(
                                    (k) => k !== soc.key
                                  );
                              updateDesign({
                                footerDesign: {
                                  ...design.footerDesign,
                                  enabledSocialKeys: nextKeys,
                                },
                              });
                            }}
                            className="w-4 h-4 accent-indigo-600"
                          />
                        </div>
                        <input
                          type="url"
                          value={footerCmsDraft.socialLinks?.[soc.key] || ''}
                          onChange={(e) =>
                            setFooterCmsDraft({
                              ...footerCmsDraft,
                              socialLinks: {
                                ...footerCmsDraft.socialLinks,
                                [soc.key]: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Footer Columns Control: Quick Links, Categories, My Account, Legal & Policies */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Column 1: Quick Links */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="font-bold text-slate-900">
                    {lang === 'bn' ? 'কলাম ১: কুইক লিংকস' : 'Column 1: Quick Links'}
                  </div>
                  <input
                    type="text"
                    value={
                      lang === 'bn'
                        ? design.footerDesign.quickLinksTitleBn
                        : design.footerDesign.quickLinksTitleEn
                    }
                    onChange={(e) =>
                      updateDesign({
                        footerDesign: {
                          ...design.footerDesign,
                          ...(lang === 'bn'
                            ? { quickLinksTitleBn: e.target.value }
                            : { quickLinksTitleEn: e.target.value }),
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                  />
                  <div className="space-y-1.5">
                    {design.footerDesign.quickLinks.map((ql) => (
                      <label
                        key={ql.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer"
                      >
                        <span>{lang === 'bn' ? ql.labelBn : ql.labelEn}</span>
                        <input
                          type="checkbox"
                          checked={ql.enabled}
                          onChange={(e) => {
                            const next = design.footerDesign.quickLinks.map((item) =>
                              item.id === ql.id ? { ...item, enabled: e.target.checked } : item
                            );
                            updateDesign({
                              footerDesign: { ...design.footerDesign, quickLinks: next },
                            });
                          }}
                          className="w-3.5 h-3.5 accent-indigo-600"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Column 2: Categories */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="font-bold text-slate-900">
                    {lang === 'bn' ? 'কলাম ২: ক্যাটাগরিসমূহ' : 'Column 2: Categories'}
                  </div>
                  <input
                    type="text"
                    value={
                      lang === 'bn'
                        ? design.footerDesign.categoriesTitleBn
                        : design.footerDesign.categoriesTitleEn
                    }
                    onChange={(e) =>
                      updateDesign({
                        footerDesign: {
                          ...design.footerDesign,
                          ...(lang === 'bn'
                            ? { categoriesTitleBn: e.target.value }
                            : { categoriesTitleEn: e.target.value }),
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                  />
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      {lang === 'bn'
                        ? 'প্রদর্শিত ক্যাটাগরি সংখ্যা:'
                        : 'Max Displayed Categories:'}
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={design.footerDesign.maxCategoriesCount}
                      onChange={(e) =>
                        updateDesign({
                          footerDesign: {
                            ...design.footerDesign,
                            maxCategoriesCount: Number(e.target.value) || 6,
                          },
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span>{lang === 'bn' ? 'টপ ট্রাস্ট স্ট্রিপ দেখান' : 'Show Top Trust Strip'}</span>
                    <input
                      type="checkbox"
                      checked={design.footerDesign.showTrustStrip}
                      onChange={(e) =>
                        updateDesign({
                          footerDesign: {
                            ...design.footerDesign,
                            showTrustStrip: e.target.checked,
                          },
                        })
                      }
                      className="w-3.5 h-3.5 accent-indigo-600"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span>{lang === 'bn' ? 'নিউজলেটার বক্স দেখান' : 'Show Newsletter Signup'}</span>
                    <input
                      type="checkbox"
                      checked={design.footerDesign.showNewsletter}
                      onChange={(e) =>
                        updateDesign({
                          footerDesign: {
                            ...design.footerDesign,
                            showNewsletter: e.target.checked,
                          },
                        })
                      }
                      className="w-3.5 h-3.5 accent-indigo-600"
                    />
                  </label>
                </div>

                {/* Column 3: My Account */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="font-bold text-slate-900">
                    {lang === 'bn' ? 'কলাম ৩: মাই অ্যাকাউন্ট' : 'Column 3: My Account'}
                  </div>
                  <input
                    type="text"
                    value={
                      lang === 'bn'
                        ? design.footerDesign.myAccountTitleBn
                        : design.footerDesign.myAccountTitleEn
                    }
                    onChange={(e) =>
                      updateDesign({
                        footerDesign: {
                          ...design.footerDesign,
                          ...(lang === 'bn'
                            ? { myAccountTitleBn: e.target.value }
                            : { myAccountTitleEn: e.target.value }),
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                  />
                  <div className="space-y-1.5">
                    {design.footerDesign.myAccountLinks.map((ma) => (
                      <label
                        key={ma.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 cursor-pointer"
                      >
                        <span>{lang === 'bn' ? ma.labelBn : ma.labelEn}</span>
                        <input
                          type="checkbox"
                          checked={ma.enabled}
                          onChange={(e) => {
                            const next = design.footerDesign.myAccountLinks.map((item) =>
                              item.id === ma.id ? { ...item, enabled: e.target.checked } : item
                            );
                            updateDesign({
                              footerDesign: { ...design.footerDesign, myAccountLinks: next },
                            });
                          }}
                          className="w-3.5 h-3.5 accent-indigo-600"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 10: CONTENT PAGES MANAGEMENT (RICH TEXT & COPY-PASTE)
          ================================================================= */}
          {activeSubTab === 'CONTENT_PAGES' && (
            <div
              data-testid="mp-design-panel-content-pages"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 10 • CONTENT PAGES & RICH-TEXT POLICY EDITOR (COPY-PASTE PRESERVED)
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '১০. কন্টেন্ট পেজ ও পলিসি এডিটর (বোল্ড, ইটালিক, বুলেট লিস্ট, হাইলাইট ও ফন্ট স্টাইল)'
                    : '10. Content Pages & Legal Policy Rich-Text Editor'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'ChatGPT, Word বা Google Docs থেকে বোল্ড, ইটালিক, বুলেট লিস্ট বা হেডিংসহ যেকোনো লেখা কপি-পেস্ট করলে তার ফরম্যাটিং হুবহু অক্ষুণ্ণ থাকবে।'
                    : 'Paste formatted text directly from ChatGPT, MS Word, or Google Docs — bold headings, bullet lists, highlights, and font styles are preserved.'}
                </p>
              </div>

              {/* Content Page Selector Pills */}
              <div className="flex flex-wrap gap-2">
                {(footerCmsDraft.policies || []).map((pol) => {
                  const active = (activePolicy?.id || 'PRIVACY') === pol.id;
                  return (
                    <button
                      key={pol.id}
                      type="button"
                      onClick={() => setSelectedAdminPolicyId(pol.id)}
                      data-testid={`admin-select-policy-${pol.id.toLowerCase()}`}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {lang === 'bn' ? pol.titleBn || pol.titleEn : pol.titleEn || pol.titleBn}
                    </button>
                  );
                })}
              </div>

              {activePolicy && (
                <div className="space-y-4 p-5 rounded-2xl border border-slate-200 bg-slate-50/40 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'পেজের শিরোনাম (বাংলা)' : 'Page Title (Bengali)'}
                      </label>
                      <input
                        type="text"
                        value={activePolicy.titleBn}
                        onChange={(e) => updateActivePolicy({ titleBn: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'পেজের শিরোনাম (ইংরেজি)' : 'Page Title (English)'}
                      </label>
                      <input
                        type="text"
                        value={activePolicy.titleEn}
                        onChange={(e) => updateActivePolicy({ titleEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'পেজ স্লাগ ও ফুটার ভিজিবিলিটি' : 'Slug & Footer Link'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={
                            activePolicy.slug || activePolicy.id.toLowerCase().replace(/_/g, '-')
                          }
                          onChange={(e) => updateActivePolicy({ slug: e.target.value })}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                        />
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-white cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={activePolicy.showInFooter}
                            onChange={(e) =>
                              updateActivePolicy({ showInFooter: e.target.checked })
                            }
                            className="w-4 h-4 accent-indigo-600"
                          />
                          <span className="font-semibold">Footer</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Rich-Text Formatting Toolbar */}
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center gap-1.5 shadow-2xs">
                    {/* Language Switcher for Editor */}
                    <div className="flex items-center rounded-lg bg-slate-100 p-0.5 mr-2">
                      <button
                        type="button"
                        onClick={() => setPolicyEditLang('bn')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          policyEditLang === 'bn'
                            ? 'bg-[#061A40] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        বাংলা কন্টেন্ট
                      </button>
                      <button
                        type="button"
                        onClick={() => setPolicyEditLang('en')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          policyEditLang === 'en'
                            ? 'bg-[#061A40] text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        English Content
                      </button>
                    </div>

                    {/* Font Family Selector */}
                    <select
                      value={activePolicy.fontFamily || 'Inter, Hind Siliguri, sans-serif'}
                      onChange={(e) => {
                        updateActivePolicy({ fontFamily: e.target.value });
                        execRichCommand('fontName', e.target.value);
                      }}
                      data-testid="rich-editor-font-family"
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold bg-slate-50"
                    >
                      <option value="Inter, Hind Siliguri, sans-serif">Default Sans (Inter / Hind)</option>
                      <option value="Georgia, serif">Classic Serif (Georgia)</option>
                      <option value="Merriweather, serif">Editorial (Merriweather)</option>
                      <option value="JetBrains Mono, monospace">Monospace</option>
                    </select>

                    {/* Font Size Selector */}
                    <select
                      value={activePolicy.fontSize || '14px'}
                      onChange={(e) => updateActivePolicy({ fontSize: e.target.value })}
                      data-testid="rich-editor-font-size"
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-mono bg-slate-50"
                    >
                      <option value="12px">12px</option>
                      <option value="14px">14px</option>
                      <option value="16px">16px</option>
                      <option value="18px">18px</option>
                      <option value="20px">20px</option>
                      <option value="24px">24px</option>
                    </select>

                    {/* Heading Selector */}
                    <select
                      onChange={(e) => {
                        if (e.target.value) execRichCommand('formatBlock', e.target.value);
                      }}
                      defaultValue=""
                      className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold bg-slate-50"
                    >
                      <option value="" disabled>
                        Heading / Block
                      </option>
                      <option value="P">Paragraph</option>
                      <option value="H1">Heading 1 (H1)</option>
                      <option value="H2">Heading 2 (H2)</option>
                      <option value="H3">Heading 3 (H3)</option>
                      <option value="H4">Heading 4 (H4)</option>
                      <option value="BLOCKQUOTE">Quote Block</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => execRichCommand('bold')}
                      title="Bold"
                      data-testid="rich-btn-bold"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('italic')}
                      title="Italic"
                      data-testid="rich-btn-italic"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('underline')}
                      title="Underline"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Underline className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('strikeThrough')}
                      title="Strikethrough"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Strikethrough className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('insertUnorderedList')}
                      title="Bullet List"
                      data-testid="rich-btn-bullet-list"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('insertOrderedList')}
                      title="Numbered List"
                      data-testid="rich-btn-numbered-list"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <ListOrdered className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('justifyLeft')}
                      title="Align Left"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('justifyCenter')}
                      title="Align Center"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('justifyRight')}
                      title="Align Right"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <AlignRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('hiliteColor', '#FEF08A')}
                      title="Highlight Yellow"
                      data-testid="rich-btn-highlight"
                      className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                    >
                      <Highlighter className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('insertHorizontalRule')}
                      title="Divider Line"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => execRichCommand('removeFormat')}
                      title="Clear Formatting"
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Visual Rich-Text Editable Surface (Supports Formatted Copy-Paste from ChatGPT / Docs / Word) */}
                  <div className="space-y-2">
                    <label className="block font-semibold text-slate-700">
                      {lang === 'bn'
                        ? 'ভিজ্যুয়াল রিচ-টেক্সট বক্স (এখানে সরাসরি লিখুন অথবা ChatGPT/Word থেকে ফরম্যাটেড টেক্সট পেস্ট করুন):'
                        : 'Visual Rich-Text Editor (Type or Paste Formatted Content from ChatGPT/Word):'}
                    </label>
                    <div
                      ref={richEditorRef}
                      contentEditable
                      suppressContentEditableWarning
                      onPaste={handleRichPaste}
                      onInput={(e) => {
                        const html = sanitizeRichTextHtml(e.currentTarget.innerHTML);
                        if (policyEditLang === 'bn') {
                          updateActivePolicy({ contentBn: html });
                        } else {
                          updateActivePolicy({ contentEn: html });
                        }
                      }}
                      style={{
                        fontFamily: activePolicy.fontFamily || 'Inter, Hind Siliguri, sans-serif',
                        fontSize: activePolicy.fontSize || '14px',
                      }}
                      data-testid="rich-text-visual-surface"
                      className="min-h-[180px] max-h-[380px] overflow-y-auto p-4 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-indigo-600 prose prose-sm max-w-none leading-relaxed"
                    />
                  </div>

                  {/* Direct Textarea / HTML Source Sync Box (Preserves compatibility & allows direct Markdown/HTML paste) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn'
                          ? 'পলিসি বিস্তারিত বিবরণ (বাংলা — ম্যানুয়াল / মার্কডাউন বক্স)'
                          : 'Content Source (Bengali)'}
                      </label>
                      <textarea
                        rows={4}
                        value={activePolicy.contentBn}
                        onChange={(e) =>
                          updateActivePolicy({ contentBn: sanitizeRichTextHtml(e.target.value) })
                        }
                        data-testid="admin-policy-content-bn-input"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn'
                          ? 'পলিসি বিস্তারিত বিবরণ (ইংরেজি — ম্যানুয়াল / মার্কডাউন বক্স)'
                          : 'Content Source (English)'}
                      </label>
                      <textarea
                        rows={4}
                        value={activePolicy.contentEn}
                        onChange={(e) =>
                          updateActivePolicy({ contentEn: sanitizeRichTextHtml(e.target.value) })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Create New Custom Content / Policy Page */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4 text-xs">
                <h4 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? '+ নতুন কন্টেন্ট বা পলিসি পেজ তৈরি করুন'
                    : '+ Create New Custom Content / Policy Page'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newPolicyTitleBn}
                    onChange={(e) => setNewPolicyTitleBn(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'পেজের নাম (বাংলা) — যেমন: ওয়ারেন্টি নীতিমালা'
                        : 'Page Title (Bengali)'
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    value={newPolicyTitleEn}
                    onChange={(e) => setNewPolicyTitleEn(e.target.value)}
                    placeholder="Page Title (English) — e.g. Official Warranty Policy"
                    data-testid="admin-new-policy-title-en"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                  <textarea
                    rows={3}
                    value={newPolicyContentBn}
                    onChange={(e) => setNewPolicyContentBn(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'বাংলা কন্টেন্ট লিখুন অথবা ChatGPT থেকে পেস্ট করুন...'
                        : 'Content (Bengali)'
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                  <textarea
                    rows={3}
                    value={newPolicyContentEn}
                    onChange={(e) => setNewPolicyContentEn(e.target.value)}
                    placeholder="Content (English)"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateCustomPolicyPage}
                  data-testid="admin-add-policy-btn"
                  className="px-4 py-2.5 rounded-xl bg-[#061A40] hover:bg-indigo-950 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {lang === 'bn'
                      ? 'নতুন কন্টেন্ট পেজ যুক্ত ও পাবলিশ করুন'
                      : 'Add & Publish Content Page'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 11: TYPOGRAPHY & GLOBAL STYLING
          ================================================================= */}
          {activeSubTab === 'TYPOGRAPHY' && (
            <div
              data-testid="mp-design-panel-typography"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 11 • TYPOGRAPHY, BRAND COLORS & GLOBAL STYLING
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '১১. টাইপোগ্রাফি, কালার প্যালেট ও গ্লোবাল স্টাইলিং'
                    : '11. Typography, Brand Colors & Global Styling'}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                {(
                  [
                    { key: 'primaryColor', labelBn: 'প্রাইমারি ব্র্যান্ড কালার', labelEn: 'Primary Color' },
                    { key: 'secondaryColor', labelBn: 'সেকেন্ডারি কালার', labelEn: 'Secondary Color' },
                    { key: 'accentColor', labelBn: 'অ্যাকসেন্ট কালার (CTA)', labelEn: 'Accent Color' },
                    { key: 'backgroundColor', labelBn: 'পেজ ব্যাকগ্রাউন্ড কালার', labelEn: 'Page Background' },
                    { key: 'textColor', labelBn: 'মেইন টেক্সট কালার', labelEn: 'Body Text Color' },
                    { key: 'headingColor', labelBn: 'হেডিং কালার', labelEn: 'Heading Color' },
                  ] as Array<{
                    key: keyof MarketplaceDesignSystem['typography'];
                    labelBn: string;
                    labelEn: string;
                  }>
                ).map((c) => (
                  <div key={c.key} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn' ? c.labelBn : c.labelEn}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={String(design.typography[c.key])}
                        onChange={(e) =>
                          updateDesign({
                            typography: { ...design.typography, [c.key]: e.target.value },
                          })
                        }
                        className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={String(design.typography[c.key])}
                        onChange={(e) =>
                          updateDesign({
                            typography: { ...design.typography, [c.key]: e.target.value },
                          })
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'প্রাইমারি ফন্ট ফ্যামিলি' : 'Primary Font Family'}
                  </label>
                  <select
                    value={design.typography.primaryFontFamily}
                    onChange={(e) =>
                      updateDesign({
                        typography: {
                          ...design.typography,
                          primaryFontFamily: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="Inter, Hind Siliguri, sans-serif">Inter + Hind Siliguri (Default)</option>
                    <option value="Plus Jakarta Sans, Hind Siliguri, sans-serif">Plus Jakarta Sans</option>
                    <option value="system-ui, sans-serif">System UI Sans</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কার্ড বর্ডার রেডিয়াস' : 'Card Border Radius'}
                  </label>
                  <select
                    value={design.typography.cardRadius}
                    onChange={(e) =>
                      updateDesign({
                        typography: {
                          ...design.typography,
                          cardRadius: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="8px">8px (Compact)</option>
                    <option value="12px">12px (Standard)</option>
                    <option value="16px">16px (Modern Rounded)</option>
                    <option value="20px">20px (Soft XL)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কন্টেইনার ম্যাক্স উইডথ' : 'Global Container Width'}
                  </label>
                  <select
                    value={design.typography.containerMaxWidth}
                    onChange={(e) =>
                      updateDesign({
                        typography: {
                          ...design.typography,
                          containerMaxWidth: e.target.value as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="1280px">1280px (Standard)</option>
                    <option value="1440px">1440px (ZAVORA Wide)</option>
                    <option value="1600px">1600px (Ultra Wide)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECTION 12: RESPONSIVE DESIGN SETTINGS
          ================================================================= */}
          {activeSubTab === 'RESPONSIVE' && (
            <div
              data-testid="mp-design-panel-responsive"
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-bold">
                  MODULE 12 • DESKTOP, TABLET & MOBILE RESPONSIVE CONTROLS
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'bn'
                    ? '১২. রেসপনসিভ গ্রিড ও ডিভাইস সেটিংস (ডেস্কটপ, ট্যাবলেট ও মোবাইল)'
                    : '12. Responsive Layout & Multi-Device Settings'}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Monitor className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'ডেস্কটপ প্রোডাক্ট গ্রিড' : 'Desktop Product Grid'}</span>
                  </div>
                  <select
                    value={design.responsive.desktopGridCols}
                    onChange={(e) =>
                      updateDesign({
                        responsive: {
                          ...design.responsive,
                          desktopGridCols: Number(e.target.value) as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value={3}>3 Columns (Beside Filter Sidebar)</option>
                    <option value={4}>4 Columns</option>
                    <option value={5}>5 Columns</option>
                  </select>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Tablet className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'ট্যাবলেট প্রোডাক্ট গ্রিড' : 'Tablet Product Grid'}</span>
                  </div>
                  <select
                    value={design.responsive.tabletGridCols}
                    onChange={(e) =>
                      updateDesign({
                        responsive: {
                          ...design.responsive,
                          tabletGridCols: Number(e.target.value) as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                  </select>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Smartphone className="w-4 h-4 text-indigo-600" />
                    <span>{lang === 'bn' ? 'মোবাইল প্রোডাক্ট গ্রিড' : 'Mobile Product Grid'}</span>
                  </div>
                  <select
                    value={design.responsive.mobileGridCols}
                    onChange={(e) =>
                      updateDesign({
                        responsive: {
                          ...design.responsive,
                          mobileGridCols: Number(e.target.value) as any,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value={2}>2 Columns (Standard E-Commerce)</option>
                    <option value={1}>1 Column (Full-Width Cards)</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
