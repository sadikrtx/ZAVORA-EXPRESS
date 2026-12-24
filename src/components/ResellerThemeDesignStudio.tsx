import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Save,
  Globe,
  Smartphone,
  Tablet,
  Monitor,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lock,
  RefreshCw,
  X,
  Palette,
  Type,
  Store,
  Image as ImageIcon,
  Sliders,
  ExternalLink,
  History,
  ArrowRight,
  Rocket,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  StudioSectionKey,
  STUDIO_SECTIONS_META,
  STUDIO_FONT_FAMILIES,
  DesignOptionItem,
  StoreDesignConfig,
  StoreThemeStudioRecord,
  GlobalDesignOptionLibrary,
  loadLocalGlobalDesignLibrary,
  saveLocalGlobalDesignLibrary,
  getStoreThemeStudioRecord,
  saveStoreThemeDraft,
  publishStoreThemeChanges,
  resetStoreThemeToDefaults,
  restorePreviousPublishedTheme,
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
  HeaderStyleLayoutConfig,
  AnnouncementMotionMode,
  AnnouncementContactType,
  HeaderLogoPosition,
  MobileHeaderLogoPosition,
  HeaderSearchPosition,
  TrackOrderIconPlacement,
  ActionItemPlacement,
  NavigationStyleId,
  NavigationStyleLayoutConfig,
  sanitizeNavigationStyleLayoutConfig,
  getDefaultNavigationStyleLayoutConfig,
  NavItemKey,
  NavItemPlacement,
  NavThemeVariant,
  NavActiveStyle,
  MobileNavMode,
  sanitizeHeaderStyleLayoutConfig,
} from '../utils/themeDesignStudio';
import { LanguageCode } from '../utils/businessRules';
import {
  DesignOptionMiniPreview,
  StorefrontDynamicRenderer,
  InteractiveHeaderStylePreview,
  InteractiveNavigationStylePreview,
} from './StorefrontDynamicRenderer';
import { ProductCardStyleSection } from './ProductCardStyleSection';

interface ResellerThemeDesignStudioProps {
  lang: LanguageCode;
  token?: string;
  apiBasePrefix?: string;
  store: {
    id: string | number;
    slug: string;
    name: string;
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
  products: any[];
  onOpenStorefront?: (slug: string) => void;
}

// ============================================================================
// HORIZONTAL SCROLL ROW WITH REAL SCROLL PROGRESS INDICATOR
// ============================================================================
const HorizontalOptionScroller: React.FC<{
  sectionKey: string;
  children: React.ReactNode;
}> = ({ sectionKey, children }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [canScroll, setCanScroll] = useState(false);

  const updateScrollMetrics = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) {
      setCanScroll(false);
      setScrollProgress(0);
    } else {
      setCanScroll(true);
      const ratio = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
      setScrollProgress(ratio);
    }
  };

  useEffect(() => {
    updateScrollMetrics();
    window.addEventListener('resize', updateScrollMetrics);
    return () => window.removeEventListener('resize', updateScrollMetrics);
  }, [children]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <div className="space-y-3">
      <div className="relative group/scroller">
        {canScroll && (
          <>
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={`Scroll ${sectionKey} left`}
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-white/95 border border-slate-200 shadow-sm text-slate-700 hover:bg-purple-50 hover:border-purple-300 absolute -left-3 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={`Scroll ${sectionKey} right`}
              className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-white/95 border border-slate-200 shadow-sm text-slate-700 hover:bg-purple-50 hover:border-purple-300 absolute -right-3 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollMetrics}
          data-testid={`studio-scroll-row-${sectionKey}`}
          className="flex items-stretch gap-4 overflow-x-auto pb-2 pt-1 px-0.5 scroll-smooth snap-x snap-mandatory"
        >
          {children}
        </div>
      </div>

      {/* Real Horizontal Scroll Progress Bar */}
      <div className="flex items-center justify-center">
        <div
          className="w-36 h-1.5 rounded-full bg-slate-100 overflow-hidden relative"
          title="Horizontal Scroll Position"
        >
          <div
            className="h-full rounded-full bg-purple-600 transition-all duration-150"
            style={{
              width: canScroll ? '38%' : '100%',
              transform: canScroll ? `translateX(${scrollProgress * 160}%)` : 'translateX(0%)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN 7-STEP RESELLER THEME & DESIGN STUDIO COMPONENT
// ============================================================================
export const ResellerThemeDesignStudio: React.FC<ResellerThemeDesignStudioProps> = ({
  lang,
  token,
  apiBasePrefix = '/api/reseller',
  store,
  products = [],
  onOpenStorefront,
}) => {
  const storeId = store?.id || 'default_store';
  const resellerPlan = store?.planTier || 'PRO';
  const resolvedAuthToken =
    token || (typeof window !== 'undefined' ? localStorage.getItem('kenax_session_token') || '' : '');

  const [library, setLibrary] = useState<GlobalDesignOptionLibrary>(() =>
    loadLocalGlobalDesignLibrary()
  );

  const initialStudioRecord = useMemo(
    () =>
      getStoreThemeStudioRecord(
        storeId,
        {
          slug: store?.slug,
          name: store?.name,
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
    [storeId, store?.slug, store?.name]
  );

  const [studioRecord, setStudioRecord] = useState<StoreThemeStudioRecord>(initialStudioRecord);
  const [draft, setDraft] = useState<StoreDesignConfig>(initialStudioRecord.draft);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);
  const [activeStepKey, setActiveStepKey] = useState<StudioSectionKey>('nav');

  // View mode: 'studio' (7-step customizer) or 'live_preview' (full interactive preview)
  const [viewMode, setViewMode] = useState<'studio' | 'live_preview'>('studio');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewSource, setPreviewSource] = useState<'draft' | 'published'>('draft');
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [step2NavViewport, setStep2NavViewport] = useState<'desktop' | 'mobile'>('desktop');

  // Modals & Feedback
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [launchModalOpen, setLaunchModalOpen] = useState(false);
  const [launchedCelebration, setLaunchedCelebration] = useState<{
    subdomainUrl: string;
    storeName: string;
  } | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [savingLoading, setSavingLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [feedbackNotice, setFeedbackNotice] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Sync with backend API on mount
  useEffect(() => {
    let mounted = true;
    fetch('/api/theme-studio/library')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (mounted && data?.library) {
          const synced = saveLocalGlobalDesignLibrary(data.library);
          setLibrary(synced);
        }
      })
      .catch(() => {});

    if (resolvedAuthToken) {
      fetch(`${apiBasePrefix}/theme-studio?storeId=${encodeURIComponent(String(storeId))}`, {
        headers: { Authorization: `Bearer ${resolvedAuthToken}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (mounted && data?.record) {
            setStudioRecord(data.record);
            setDraft(data.record.draft);
          }
        })
        .catch(() => {});
    }

    return () => {
      mounted = false;
    };
  }, [storeId]);

  const scrollToStep = (key: StudioSectionKey) => {
    setActiveStepKey(key);
    if (viewMode !== 'studio') {
      setViewMode('studio');
      setTimeout(() => {
        sectionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    sectionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Select an option in Steps 1–6 (updates draft immediately without altering published store)
  const handleSelectOption = (option: DesignOptionItem) => {
    const allowedByPlan = isPlanAllowedForOption(option, resellerPlan);
    if (!option.enabled || !option.published) {
      setFeedbackNotice({
        type: 'warning',
        message:
          lang === 'bn'
            ? `"${option.nameBn}" অপশনটি বর্তমানে সুপার অ্যাডমিন দ্বারা নিষ্ক্রিয় করা আছে।`
            : `"${option.name}" is currently disabled by Super Admin and cannot be newly selected.`,
      });
      return;
    }
    if (!allowedByPlan) {
      setFeedbackNotice({
        type: 'warning',
        message:
          lang === 'bn'
            ? `"${option.nameBn}" ব্যবহারের জন্য আপনার প্ল্যান আপগ্রেড করা প্রয়োজন।`
            : `Your current plan (${resellerPlan}) does not include "${option.name}".`,
      });
      return;
    }

    setDraft((prev) => {
      let next = { ...prev };
      if (option.section === 'header') {
        next.headerStyleId = option.id as any;
        next.headerConfig = sanitizeHeaderStyleLayoutConfig(option.headerConfig, option.id as any);
      } else if (option.section === 'nav') {
        next.navStyleId = option.id as any;
        next.navConfig = sanitizeNavigationStyleLayoutConfig(option.navConfig, option.id as any);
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
      } else if (option.section === 'colors') {
        const pal = option.paletteColors;
        next.colors = {
          ...prev.colors,
          paletteId: option.id as any,
          ...(pal
            ? {
                primaryColor: pal.primaryColor,
                secondaryColor: pal.secondaryColor,
                accentColor: pal.accentColor,
                pageBgColor: pal.pageBgColor,
                cardBgColor: pal.cardBgColor,
                mainTextColor: pal.mainTextColor,
                mutedTextColor: pal.mutedTextColor,
                borderColor: pal.borderColor,
              }
            : {}),
        };
      }
      setHasUnsavedEdits(true);
      return next;
    });
  };

  // Save Draft handler
  const handleSaveDraft = async () => {
    setSavingLoading(true);
    const res = saveStoreThemeDraft({
      storeId,
      storeSlug: store?.slug,
      draftConfig: draft,
      resellerPlan,
      library,
    });

    if (!res.ok || !res.record) {
      setSavingLoading(false);
      setFeedbackNotice({
        type: 'error',
        message: res.error || 'Failed to save draft.',
      });
      return;
    }

    setStudioRecord(res.record);
    setDraft(res.record.draft);
    setHasUnsavedEdits(false);

    // Sync to backend non-blockingly
    try {
      await fetch(`${apiBasePrefix}/theme-studio/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
        },
        body: JSON.stringify({
          storeId,
          draftConfig: res.record.draft,
        }),
      });
    } catch {}

    setSavingLoading(false);
    setFeedbackNotice({
      type: 'success',
      message:
        lang === 'bn'
          ? 'ড্রাফট পরিবর্তন সফলভাবে সংরক্ষিত হয়েছে। পাবলিক স্টোরে এখনো পূর্বের পাবলিশড ডিজাইন চালু আছে।'
          : 'Draft saved! Your live storefront remains unchanged until you click Publish Changes.',
    });
  };

  // Publish Changes handler
  const handleConfirmPublish = async () => {
    setSavingLoading(true);
    const res = publishStoreThemeChanges({
      storeId,
      storeSlug: store?.slug,
      draftConfig: draft,
      resellerPlan,
      library,
    });

    if (!res.ok || !res.record) {
      setSavingLoading(false);
      setPublishModalOpen(false);
      setFeedbackNotice({
        type: 'error',
        message: res.error || 'Could not publish theme changes.',
      });
      return;
    }

    setStudioRecord(res.record);
    setDraft(res.record.draft);
    setHasUnsavedEdits(false);
    setPublishModalOpen(false);

    try {
      await fetch(`${apiBasePrefix}/theme-studio/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
        },
        body: JSON.stringify({
          storeId,
          draftConfig: res.record.published,
        }),
      });
    } catch {}

    setSavingLoading(false);
    setFeedbackNotice({
      type: 'success',
      message:
        lang === 'bn'
          ? 'অভিনন্দন! আপনার স্টোরফ্রন্ট ডিজাইন সফলভাবে লাইভ স্টোরে পাবলিশ করা হয়েছে।'
          : 'Published! Your storefront design is now live for all customers.',
    });
  };

  // Launch validation & workflow
  const validateLaunchReadiness = (): { isValid: boolean; errors: Record<string, string> } => {
    const errs: Record<string, string> = {};
    const storeName = (draft.storeInfo.storeName || '').trim();
    if (!storeName) {
      errs.storeName = lang === 'bn' ? 'স্টোরের নাম আবশ্যক।' : 'Store Name is required.';
    } else if (storeName.length < 2) {
      errs.storeName =
        lang === 'bn'
          ? 'স্টোরের নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
          : 'Store Name must be at least 2 characters.';
    }

    if (!isValidHexColor(draft.colors.primaryColor)) {
      errs.primaryColor =
        lang === 'bn' ? 'সঠিক HEX প্রাইমারি কালার দিন (#4F46E5)' : 'Provide a valid HEX primary color.';
    }
    if (!isValidHexColor(draft.colors.secondaryColor)) {
      errs.secondaryColor =
        lang === 'bn' ? 'সঠিক HEX সেকেন্ডারি কালার দিন' : 'Provide a valid HEX secondary color.';
    }
    if (!isValidHexColor(draft.colors.accentColor)) {
      errs.accentColor =
        lang === 'bn' ? 'সঠিক HEX অ্যাকসেন্ট কালার দিন' : 'Provide a valid HEX accent color.';
    }

    return { isValid: Object.keys(errs).length === 0, errors: errs };
  };

  const handleInitiateLaunchWorkflow = () => {
    const val = validateLaunchReadiness();
    setValidationErrors(val.errors);
    if (!val.isValid) {
      if (val.errors.storeName) {
        scrollToStep('info');
      } else if (val.errors.primaryColor || val.errors.secondaryColor || val.errors.accentColor) {
        scrollToStep('colors');
      }
      setFeedbackNotice({
        type: 'warning',
        message:
          lang === 'bn'
            ? 'ওয়েবসাইট লাইভ করার পূর্বে চিহ্নিত ফিল্ডগুলো সঠিক করুন।'
            : 'Please fix the highlighted required fields before launching.',
      });
      return;
    }

    // Auto-save draft before launch confirmation modal
    saveStoreThemeDraft({
      storeId,
      storeSlug: store?.slug,
      draftConfig: draft,
      resellerPlan,
      library,
    });
    setHasUnsavedEdits(false);
    setLaunchModalOpen(true);
  };

  const handleConfirmLaunchWebsite = async () => {
    setSavingLoading(true);
    const res = publishStoreThemeChanges({
      storeId,
      storeSlug: store?.slug,
      draftConfig: draft,
      resellerPlan,
      library,
    });

    if (!res.ok || !res.record) {
      setSavingLoading(false);
      setLaunchModalOpen(false);
      setFeedbackNotice({
        type: 'error',
        message: res.error || 'Could not launch website.',
      });
      return;
    }

    setStudioRecord(res.record);
    setDraft(res.record.draft);
    setHasUnsavedEdits(false);
    setLaunchModalOpen(false);

    try {
      await fetch(`${apiBasePrefix}/theme-studio/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
        },
        body: JSON.stringify({
          storeId,
          draftConfig: res.record.published,
        }),
      });
    } catch {}

    const subdomainSlug =
      draft.storeInfo.subdomain ||
      sanitizeSubdomainSlug(draft.storeInfo.storeName || store?.slug || 'my-shop');
    const fullSubdomainUrl = `https://${subdomainSlug}.zavoraexpress.com`;

    setSavingLoading(false);
    setLaunchedCelebration({
      subdomainUrl: fullSubdomainUrl,
      storeName: draft.storeInfo.storeName || store?.name,
    });

    setFeedbackNotice({
      type: 'success',
      message:
        lang === 'bn'
          ? `অভিনন্দন! আপনার ওয়েবসাইট সফলভাবে লাইভ হয়েছে: ${fullSubdomainUrl}`
          : `Congratulations! Your website is now live at ${fullSubdomainUrl}`,
    });
  };

  const handleApplyColorPreset = (preset: QuickBrandColorPreset) => {
    setHasUnsavedEdits(true);
    setDraft((p) => ({
      ...p,
      colors: {
        ...p.colors,
        paletteId: 'palette_custom',
        primaryColor: preset.primary,
        secondaryColor: preset.secondary,
        accentColor: preset.accent,
      },
    }));
  };

  // Reset to Defaults handler
  const handleConfirmReset = async () => {
    const nextRec = resetStoreThemeToDefaults({
      storeId,
      storeMeta: {
        slug: store?.slug,
        name: store?.name,
        tagline: store?.tagline || undefined,
        logoUrl: store?.logoUrl || undefined,
        contactPhone: store?.contactPhone || undefined,
        whatsappNumber: store?.whatsappNumber || undefined,
        contactEmail: store?.contactEmail || undefined,
        address: store?.address || undefined,
      },
      library,
    });

    setStudioRecord(nextRec);
    setDraft(nextRec.draft);
    setHasUnsavedEdits(false);
    setResetModalOpen(false);

    try {
      await fetch(`${apiBasePrefix}/theme-studio/reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
        },
        body: JSON.stringify({ storeId }),
      });
    } catch {}

    setFeedbackNotice({
      type: 'success',
      message:
        lang === 'bn'
          ? 'ড্রাফট ডিজাইন ডিফল্ট স্টাইলে রিসেট করা হয়েছে।'
          : 'Draft design reset to platform defaults.',
    });
  };

  // Restore Previous Published handler
  const handleConfirmRestorePrevious = async () => {
    const res = restorePreviousPublishedTheme({ storeId, library });
    setRestoreModalOpen(false);
    if (!res.ok || !res.record) {
      setFeedbackNotice({
        type: 'error',
        message: res.error || 'No previous published configuration available.',
      });
      return;
    }

    setStudioRecord(res.record);
    setDraft(res.record.draft);
    setHasUnsavedEdits(false);

    try {
      await fetch(`${apiBasePrefix}/theme-studio/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(resolvedAuthToken ? { Authorization: `Bearer ${resolvedAuthToken}` } : {}),
        },
        body: JSON.stringify({ storeId }),
      });
    } catch {}

    setFeedbackNotice({
      type: 'success',
      message:
        lang === 'bn'
          ? 'পূর্ববর্তী পাবলিশড ডিজাইন সফলভাবে পুনরুদ্ধার (Restore) করা হয়েছে।'
          : 'Previous published storefront design restored!',
    });
  };

  const getSelectedOptionIdForSection = (section: Exclude<StudioSectionKey, 'info'>): string => {
    if (section === 'header') return draft.headerStyleId || 'header_announcement_classic';
    if (section === 'nav') return draft.navStyleId;
    if (section === 'hero') return draft.heroStyleId;
    if (section === 'category') return draft.categoryStyleId;
    if (section === 'card') return draft.cardStyleId;
    if (section === 'footer') return draft.footerStyleId;
    if (section === 'checkout_page') return draft.checkoutPageStyleId || 'checkout_one_page_cod';
    if (section === 'thank_you_page') return draft.thankYouPageStyleId || 'thank_you_order_receipt_card';
    if (section === 'track_order_page') return draft.trackOrderPageStyleId || 'track_order_live_stepper';
    return draft.colors.paletteId;
  };

  const isDirtyAgainstPublished = useMemo(() => {
    return (
      hasUnsavedEdits ||
      studioRecord.hasUnpublishedChanges ||
      JSON.stringify(draft) !== JSON.stringify(studioRecord.published)
    );
  }, [draft, studioRecord.published, hasUnsavedEdits, studioRecord.hasUnpublishedChanges]);

  return (
    <div className="space-y-6 pb-12" data-testid="reseller-theme-studio">
      {/* ==================================================================== */}
      {/* TOP ACTION BAR & 7-STEP HORIZONTAL PILL NAVIGATION                   */}
      {/* ==================================================================== */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                <Sparkles className="w-3 h-3" />
                <span>Theme &amp; Design Studio</span>
              </span>
              {isDirtyAgainstPublished ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  {hasUnsavedEdits
                    ? lang === 'bn'
                      ? 'আনসেভড ড্রাফট পরিবর্তন'
                      : 'Unsaved Draft Edits'
                    : lang === 'bn'
                    ? 'ড্রাফট সংরক্ষিত (আনপাবলিশড)'
                    : 'Draft Saved (Unpublished)'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{lang === 'bn' ? 'লাইভ পাবলিশড' : 'Live & Published'}</span>
                </span>
              )}
              <span className="text-xs text-slate-400 font-mono">
                v{studioRecord.version} • {store?.name}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
              {lang === 'bn'
                ? '৭-ধাপের মডুলার স্টোরফ্রন্ট ডিজাইন কাস্টমাইজার'
                : '7-Step Modular Storefront Design Customizer'}
            </h1>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="studio-toggle-preview-btn"
              onClick={() => setViewMode((v) => (v === 'studio' ? 'live_preview' : 'studio'))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === 'live_preview'
                  ? 'border-purple-600 bg-purple-50 text-purple-700'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {viewMode === 'live_preview'
                  ? lang === 'bn'
                    ? 'কাস্টমাইজারে ফিরুন'
                    : 'Back to 7-Step Editor'
                  : lang === 'bn'
                  ? 'লাইভ স্টোর প্রিভিউ'
                  : 'Live Store Preview'}
              </span>
            </button>

            {studioRecord.previousPublished && (
              <button
                type="button"
                data-testid="studio-restore-prev-btn"
                onClick={() => setRestoreModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                title="Restore previous published configuration"
              >
                <History className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">
                  {lang === 'bn' ? 'পূর্বের ভার্সন' : 'Restore Previous'}
                </span>
              </button>
            )}

            <button
              type="button"
              data-testid="studio-reset-btn"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
            </button>

            <button
              type="button"
              data-testid="studio-save-draft-btn"
              disabled={savingLoading}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ড্রাফট সেভ' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              data-testid="publish-theme-btn"
              disabled={savingLoading}
              onClick={() => setPublishModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'পাবলিশ করুন' : 'Publish Changes'}</span>
            </button>

            {onOpenStorefront && store?.slug && (
              <button
                type="button"
                onClick={() => onOpenStorefront(store.slug)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                title="Open public storefront"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 7-Step Horizontal Numbered Step Navigation Bar */}
        <div
          data-testid="studio-step-navigation"
          className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-slate-100"
        >
          {STUDIO_SECTIONS_META.map((step) => {
            const isActive = activeStepKey === step.key;
            return (
              <button
                key={step.key}
                type="button"
                data-testid={`studio-step-pill-${step.key}`}
                onClick={() => scrollToStep(step.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-purple-50/70 text-slate-700 border border-slate-200/80'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    isActive
                      ? 'bg-white text-purple-700'
                      : 'bg-purple-100 text-purple-700'
                  }`}
                >
                  {step.stepNumber}
                </span>
                <span>
                  {step.stepNumber}. {lang === 'bn' ? step.shortLabelBn : step.shortLabelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackNotice && (
        <div
          data-testid="studio-feedback-banner"
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
            feedbackNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedbackNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            {feedbackNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* LIVE STORE PREVIEW MODE (DESKTOP / TABLET / MOBILE + DRAFT/LIVE)     */}
      {/* ==================================================================== */}
      {viewMode === 'live_preview' ? (
        <div
          data-testid="studio-live-preview-container"
          className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
        >
          {/* Preview Controls Header */}
          <div className="bg-gradient-to-r from-[#F5F3FF] via-[#FAF5FF] to-[#FDF4FF] border-b border-purple-100 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-600 text-white">
                {previewSource === 'draft'
                  ? lang === 'bn'
                    ? 'ড্রাফট প্রিভিউ (Draft Preview)'
                    : 'Draft Preview'
                  : lang === 'bn'
                  ? 'লাইভ পাবলিশড ভিউ'
                  : 'Live Published View'}
              </span>
              <span className="text-xs text-slate-600">
                {lang === 'bn'
                  ? 'পাবলিশ করার পূর্বে আপনার স্টোরের সম্পূর্ণ রিয়েল-টাইম প্রিভিউ দেখুন'
                  : 'Interact with your real store categories, products, and layout before publishing'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Draft vs Published Switch */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewSource('draft')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    previewSource === 'draft'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'ড্রাফট' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSource('published')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    previewSource === 'published'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'পাবলিশড' : 'Published'}
                </button>
              </div>

              {/* Viewport Device Switcher */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    previewDevice === 'desktop'
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Desktop Preview"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    previewDevice === 'tablet'
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Tablet Preview"
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    previewDevice === 'mobile'
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Mobile Preview"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewRefreshKey((k) => k + 1)}
                className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                title="Refresh Preview"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Viewport Container */}
          <div className="bg-slate-100 p-4 sm:p-6 flex justify-center overflow-x-auto">
            <div
              key={previewRefreshKey}
              className={`bg-white border border-slate-300 shadow-lg rounded-2xl overflow-hidden transition-all duration-300 ${
                previewDevice === 'mobile'
                  ? 'w-[375px]'
                  : previewDevice === 'tablet'
                  ? 'w-[768px]'
                  : 'w-full max-w-6xl'
              }`}
            >
              <StorefrontDynamicRenderer
                design={previewSource === 'draft' ? draft : studioRecord.published}
                store={store}
                products={products}
                lang={lang}
                isPreviewMode={true}
                previewBadgeText={
                  previewSource === 'draft'
                    ? lang === 'bn'
                      ? 'ড্রাফট প্রিভিউ — কাস্টমারদের জন্য লাইভ করতে Publish বাটনে ক্লিক করুন'
                      : 'DRAFT PREVIEW — Click "Publish Changes" to make this design live'
                    : lang === 'bn'
                    ? 'লাইভ পাবলিশড স্টোরফ্রন্ট প্রিভিউ'
                    : 'LIVE PUBLISHED STOREFRONT PREVIEW'
                }
              />
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================== */
        /* 7-STEP MODULAR SECTIONS (STEPS 1 TO 7)                             */
        /* ================================================================== */
        <div className="space-y-6">
          {STUDIO_SECTIONS_META.map((secMeta) => {
            const isInfoSection = secMeta.key === 'info';
            const sectionOptions = !isInfoSection
              ? library.options.filter((o) => o.section === secMeta.key)
              : [];
            const selectedOptionId = !isInfoSection
              ? getSelectedOptionIdForSection(secMeta.key as Exclude<StudioSectionKey, 'info'>)
              : '';
            const selectedOptionObj = sectionOptions.find((o) => o.id === selectedOptionId);

            if (secMeta.key === 'card') {
              return (
                <div
                  key={secMeta.key}
                  ref={(el) => {
                    sectionRefs.current[secMeta.key] = el;
                  }}
                  data-testid="studio-section-card"
                  className="scroll-mt-36"
                >
                  <ProductCardStyleSection
                    lang={lang}
                    selectedStyleId={draft.cardStyleId}
                    cardConfig={draft.cardConfig}
                    primaryColor={draft.colors.primaryColor}
                    storeId={String(store.id)}
                    storeSlug={store.slug}
                    onStyleChange={(styleId, cfg) => {
                      setHasUnsavedEdits(true);
                      setDraft((prev) => ({
                        ...prev,
                        cardStyleId: styleId,
                        cardConfig: cfg,
                      }));
                    }}
                    onApplyToStore={(styleId, cfg) => {
                      const updatedDraft = {
                        ...draft,
                        cardStyleId: styleId,
                        cardConfig: cfg,
                      };
                      setDraft(updatedDraft);
                      setHasUnsavedEdits(false);
                      const res = publishStoreThemeChanges({
                        storeId: String(store.id),
                        storeSlug: store?.slug,
                        draftConfig: updatedDraft,
                        resellerPlan,
                        library,
                      });
                      if (res.ok && res.record) {
                        setStudioRecord(res.record);
                        setDraft(res.record.draft);
                      }
                    }}
                  />
                </div>
              );
            }

            return (
              <section
                key={secMeta.key}
                ref={(el) => {
                  sectionRefs.current[secMeta.key] = el;
                }}
                data-testid={`studio-section-${secMeta.key}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden scroll-mt-36"
              >
                {/* Soft Lavender/Purple Tinted Section Header matching Reference Screenshots */}
                <div className="bg-gradient-to-r from-[#F5F3FF] via-[#FAF5FF] to-[#FDF4FF] border-b border-purple-100/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
                      {secMeta.stepNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                          {lang === 'bn' ? secMeta.titleBn : secMeta.titleEn}
                        </h2>
                        {!isInfoSection && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                            {sectionOptions.length} {lang === 'bn' ? 'টি স্টাইল' : 'Options'}
                          </span>
                        )}
                      </div>
                      {secMeta.key !== 'header' && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {lang === 'bn' ? secMeta.descBn : secMeta.descEn}
                        </p>
                      )}
                    </div>
                  </div>

                  {!isInfoSection && selectedOptionObj && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-purple-800 shrink-0 self-start sm:self-center shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                      <span>
                        {lang === 'bn' ? selectedOptionObj.nameBn : selectedOptionObj.name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Section Body */}
                <div className="p-5 space-y-5">
                  {/* Horizontal Scrollable Cards for Steps 1–6 */}
                  {!isInfoSection && (
                    <HorizontalOptionScroller sectionKey={secMeta.key}>
                      {sectionOptions.map((option) => {
                        const isSelected = selectedOptionId === option.id;
                        const isPlanAllowed = isPlanAllowedForOption(option, resellerPlan);
                        const isAvailable = option.enabled && option.published && isPlanAllowed;

                        return (
                          <button
                            key={option.id}
                            type="button"
                            data-testid={`studio-option-card-${option.id}`}
                            onClick={() => handleSelectOption(option)}
                            className={`${
                              secMeta.key === 'header' ? 'w-72 sm:w-80' : 'w-60 sm:w-64'
                            } shrink-0 snap-start rounded-xl border p-3.5 text-left transition-all flex flex-col justify-between relative cursor-pointer ${
                              isSelected
                                ? 'border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/20 shadow-xs'
                                : isAvailable
                                ? 'border-slate-200 hover:border-purple-300 bg-white hover:shadow-2xs'
                                : 'border-slate-200 bg-slate-50 opacity-75'
                            }`}
                          >
                            {/* Top Visual Miniature Preview */}
                            <div>
                              <div className="relative mb-3">
                                <DesignOptionMiniPreview
                                  option={option}
                                  primaryColor={draft.colors.primaryColor}
                                />

                                {/* Selected Circular Checkmark Indicator */}
                                {isSelected && (
                                  <span
                                    data-testid={`studio-option-selected-${option.id}`}
                                    className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm absolute top-2 right-2"
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                  </span>
                                )}

                                {/* Disabled / Plan Lock Badge */}
                                {!isAvailable && !isSelected && (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-semibold inline-flex items-center gap-1 absolute top-2 right-2">
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>
                                      {!option.enabled || !option.published
                                        ? lang === 'bn'
                                          ? 'নিষ্ক্রিয়'
                                          : 'Disabled'
                                        : 'Upgrade Plan'}
                                    </span>
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-bold text-sm text-slate-900 truncate">
                                  {lang === 'bn' ? option.nameBn : option.name}
                                </h3>
                                {option.isDefault && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                    Default
                                  </span>
                                )}
                              </div>
                              {secMeta.key !== 'header' && (
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                  {lang === 'bn' ? option.descriptionBn : option.description}
                                </p>
                              )}
                            </div>

                            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                              <span
                                className={
                                  isSelected
                                    ? 'font-bold text-purple-700'
                                    : 'font-medium text-slate-400'
                                }
                              >
                                {isSelected
                                  ? lang === 'bn'
                                    ? '✓ নির্বাচিত স্টাইল'
                                    : '✓ Selected Style'
                                  : lang === 'bn'
                                  ? 'নির্বাচন করতে ক্লিক করুন'
                                  : 'Click to select'}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                v{option.version}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </HorizontalOptionScroller>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 1 EXTRA CONTROLS: HEADER CUSTOMIZER & LIVE PREVIEW  */}
                  {/* ======================================================== */}
                  {secMeta.key === 'header' && (() => {
                    const hdrCfg = sanitizeHeaderStyleLayoutConfig(
                      draft.headerConfig,
                      draft.headerStyleId
                    );
                    const updateHdrCfg = (patch: Partial<HeaderStyleLayoutConfig>) => {
                      setHasUnsavedEdits(true);
                      setDraft((prev) => ({
                        ...prev,
                        headerConfig: {
                          ...sanitizeHeaderStyleLayoutConfig(prev.headerConfig, prev.headerStyleId),
                          ...patch,
                        },
                      }));
                    };
                    return (
                      <div
                        className="pt-4 border-t border-slate-100 space-y-4"
                        data-testid="reseller-header-customizer-panel"
                      >
                        {/* Live Header Preview (Desktop & Mobile Side-by-Side) */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">
                              {lang === 'bn' ? 'লাইভ হেডার প্রিভিউ (Desktop & Mobile)' : 'Live Header Preview (Desktop & Mobile)'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                            <div className="lg:col-span-8 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Desktop View
                              </span>
                              <InteractiveHeaderStylePreview
                                headerStyleId={draft.headerStyleId || 'header_announcement_classic'}
                                headerConfig={hdrCfg}
                                primaryColor={draft.colors.primaryColor}
                                viewport="desktop"
                                storeName={draft.storeInfo.storeName || store?.name || 'My Brand Store'}
                                logoUrl={draft.storeInfo.storeLogoUrl || store?.logoUrl || undefined}
                              />
                            </div>
                            <div className="lg:col-span-4 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Mobile View
                              </span>
                              <InteractiveHeaderStylePreview
                                headerStyleId={draft.headerStyleId || 'header_announcement_classic'}
                                headerConfig={hdrCfg}
                                primaryColor={draft.colors.primaryColor}
                                viewport="mobile"
                                storeName={draft.storeInfo.storeName || store?.name || 'My Brand Store'}
                                logoUrl={draft.storeInfo.storeLogoUrl || store?.logoUrl || undefined}
                              />
                            </div>
                          </div>
                        </div>

                        {/* 4 Clean Configuration Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {/* 1. Top Announcement Bar */}
                          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">
                                {lang === 'bn' ? '১. টপ অ্যানাউন্সমেন্ট বার' : '1. Top Announcement Bar'}
                              </span>
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={hdrCfg.showAnnouncementBar}
                                  onChange={(e) => updateHdrCfg({ showAnnouncementBar: e.target.checked })}
                                  className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-xs font-semibold text-slate-700">
                                  {hdrCfg.showAnnouncementBar ? (lang === 'bn' ? 'চালু' : 'Enabled') : (lang === 'bn' ? 'বন্ধ' : 'Off')}
                                </span>
                              </label>
                            </div>

                            {hdrCfg.showAnnouncementBar && (
                              <div className="space-y-2.5 pt-1 border-t border-slate-100">
                                <div className="grid grid-cols-2 gap-2">
                                  {([
                                    { id: 'STATIC', label: lang === 'bn' ? 'স্থির (Static)' : 'Static (Fixed)' },
                                    { id: 'MOVING', label: lang === 'bn' ? 'চলমান (Moving)' : 'Moving (Marquee)' },
                                  ] as { id: AnnouncementMotionMode; label: string }[]).map((m) => (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => updateHdrCfg({ announcementMode: m.id })}
                                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                                        hdrCfg.announcementMode === m.id
                                          ? 'border-purple-600 bg-purple-50 text-purple-700'
                                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                      }`}
                                    >
                                      {m.label}
                                    </button>
                                  ))}
                                </div>

                                {hdrCfg.announcementMode === 'MOVING' && (
                                  <label className="flex items-center gap-2 p-2 rounded-lg border border-purple-200 bg-purple-50/70 text-purple-900 font-semibold cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={hdrCfg.announcementContinuousMarquee}
                                      onChange={(e) => updateHdrCfg({ announcementContinuousMarquee: e.target.checked })}
                                      className="w-4 h-4 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                                    />
                                    <span className="text-[11px]">
                                      {lang === 'bn'
                                        ? 'রিসাইকেল মুভিং লুপ (Continuous Recycle Marquee)'
                                        : 'Continuous Recycle Marquee Loop'}
                                    </span>
                                  </label>
                                )}

                                <input
                                  type="text"
                                  value={hdrCfg.announcementText}
                                  onChange={(e) =>
                                    updateHdrCfg({
                                      announcementText: e.target.value,
                                      announcementTextBn: e.target.value,
                                    })
                                  }
                                  placeholder={lang === 'bn' ? 'অ্যানাউন্সমেন্ট টেক্সট...' : 'Announcement text...'}
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-purple-500"
                                />

                                {/* Contact Action Selector: WhatsApp vs Phone Call vs None */}
                                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                                  <label className="block text-[11px] font-bold text-slate-800">
                                    {lang === 'bn'
                                      ? 'কন্টাক্ট অ্যাকশন (WhatsApp বা ফোন কল)'
                                      : 'Contact Action (WhatsApp / Direct Call)'}
                                  </label>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {(
                                      [
                                        { id: 'WHATSAPP' as AnnouncementContactType, labelBn: 'হোয়াটসঅ্যাপ', labelEn: 'WhatsApp' },
                                        { id: 'PHONE' as AnnouncementContactType, labelBn: 'সরাসরি কল', labelEn: 'Direct Call' },
                                        { id: 'NONE' as AnnouncementContactType, labelBn: 'কোনোটিই নয়', labelEn: 'None' },
                                      ] as const
                                    ).map((ct) => (
                                      <button
                                        key={ct.id}
                                        type="button"
                                        onClick={() =>
                                          updateHdrCfg({
                                            announcementContactType: ct.id,
                                            showAnnouncementWhatsapp: ct.id === 'WHATSAPP',
                                          })
                                        }
                                        className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer transition ${
                                          hdrCfg.announcementContactType === ct.id
                                            ? ct.id === 'WHATSAPP'
                                              ? 'bg-emerald-600 text-white'
                                              : ct.id === 'PHONE'
                                              ? 'bg-blue-600 text-white'
                                              : 'bg-slate-900 text-white'
                                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                        }`}
                                      >
                                        {lang === 'bn' ? ct.labelBn : ct.labelEn}
                                      </button>
                                    ))}
                                  </div>

                                  {hdrCfg.announcementContactType !== 'NONE' && (
                                    <input
                                      type="text"
                                      value={hdrCfg.announcementContactNumber || ''}
                                      onChange={(e) => updateHdrCfg({ announcementContactNumber: e.target.value })}
                                      placeholder="017XXXXXXXX"
                                      className="w-full px-2.5 py-1 rounded border border-slate-200 text-xs font-mono"
                                    />
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* 2. Store Logo Placement (Desktop & Mobile) */}
                          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
                            <span className="block text-xs font-bold text-slate-900">
                              {lang === 'bn' ? '২. লোগো পজিশন (Desktop & Mobile)' : '2. Store Logo Position (Desktop & Mobile)'}
                            </span>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                {lang === 'bn' ? 'ডেস্কটপ ভিউতে লোগো কোথায় বসবে?' : 'Desktop Logo Position'}
                              </label>
                              <div className="grid grid-cols-3 gap-1.5">
                                {([
                                  { id: 'LEFT', label: lang === 'bn' ? 'বাম কোণায়' : 'Left Corner' },
                                  { id: 'CENTER', label: lang === 'bn' ? 'মাঝখানে' : 'Center' },
                                  { id: 'RIGHT', label: lang === 'bn' ? 'ডান কোণায়' : 'Right Corner' },
                                ] as { id: HeaderLogoPosition; label: string }[]).map((pos) => (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    onClick={() => updateHdrCfg({ desktopLogoPosition: pos.id })}
                                    className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                                      hdrCfg.desktopLogoPosition === pos.id
                                        ? 'border-purple-600 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    {pos.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                {lang === 'bn' ? 'মোবাইল ভিউতে লোগো কোথায় বসবে?' : 'Mobile Logo Position'}
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {([
                                  { id: 'LEFT', label: lang === 'bn' ? 'বাম পাশে (Left)' : 'Left Side' },
                                  { id: 'CENTER', label: lang === 'bn' ? 'মাঝখানে (Center)' : 'Center Middle' },
                                ] as { id: MobileHeaderLogoPosition; label: string }[]).map((pos) => (
                                  <button
                                    key={pos.id}
                                    type="button"
                                    onClick={() => updateHdrCfg({ mobileLogoPosition: pos.id })}
                                    className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                                      hdrCfg.mobileLogoPosition === pos.id
                                        ? 'border-purple-600 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    {pos.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* 3. Search Bar (Checkbox + Desktop & Mobile Placement + Expandable) */}
                          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">
                                {lang === 'bn' ? '৩. সার্চ বার (Search Bar)' : '3. Search Bar'}
                              </span>
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={hdrCfg.showSearchBar}
                                  onChange={(e) => updateHdrCfg({ showSearchBar: e.target.checked })}
                                  className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-xs font-semibold text-slate-700">
                                  {hdrCfg.showSearchBar ? (lang === 'bn' ? 'সার্চ বার চালু' : 'Show Search') : (lang === 'bn' ? 'বন্ধ' : 'Hidden')}
                                </span>
                              </label>
                            </div>

                            {hdrCfg.showSearchBar && (
                              <div className="space-y-2.5 pt-1 border-t border-slate-100">
                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    {lang === 'bn' ? 'ডেস্কটপে সার্চ বার কোথায় থাকবে?' : 'Desktop Search Position'}
                                  </label>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {([
                                      { id: 'BESIDE_LOGO', label: lang === 'bn' ? 'লোগোর পাশে' : 'Beside Logo' },
                                      { id: 'BELOW_LOGO', label: lang === 'bn' ? 'লোগোর নিচে' : 'Below Logo' },
                                    ] as { id: HeaderSearchPosition; label: string }[]).map((pos) => (
                                      <button
                                        key={pos.id}
                                        type="button"
                                        onClick={() => updateHdrCfg({ desktopSearchPosition: pos.id })}
                                        className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                                          hdrCfg.desktopSearchPosition === pos.id
                                            ? 'border-purple-600 bg-purple-50 text-purple-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                      >
                                        {pos.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    {lang === 'bn' ? 'মোবাইল ভিউতে সার্চ বার কোথায় থাকবে?' : 'Mobile Search Position'}
                                  </label>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {([
                                      { id: 'BELOW_LOGO', label: lang === 'bn' ? 'লোগোর নিচে' : 'Below Logo' },
                                      { id: 'BESIDE_LOGO', label: lang === 'bn' ? 'লোগোর পাশে' : 'Beside Logo' },
                                    ] as { id: HeaderSearchPosition; label: string }[]).map((pos) => (
                                      <button
                                        key={pos.id}
                                        type="button"
                                        onClick={() => updateHdrCfg({ mobileSearchPosition: pos.id })}
                                        className={`px-2 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                                          hdrCfg.mobileSearchPosition === pos.id
                                            ? 'border-purple-600 bg-purple-50 text-purple-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                      >
                                        {pos.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={hdrCfg.mobileSearchExpandable}
                                      onChange={(e) => updateHdrCfg({ mobileSearchExpandable: e.target.checked })}
                                      className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600"
                                    />
                                    <span>{lang === 'bn' ? 'মোবাইলে এক্সপ্যান্ডেবল' : 'Expandable on Mobile'}</span>
                                  </label>
                                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={hdrCfg.desktopSearchExpandable}
                                      onChange={(e) => updateHdrCfg({ desktopSearchExpandable: e.target.checked })}
                                      className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600"
                                    />
                                    <span>{lang === 'bn' ? 'ডেস্কটপে এক্সপ্যান্ডেবল' : 'Expandable on Desktop'}</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* 4. Permanent Sign In & Action Icons (Max 3 Optional Limit) */}
                          {(() => {
                            const activeOptionalCount = [
                              hdrCfg.showTrackOrder,
                              hdrCfg.showCartIcon,
                              hdrCfg.showWishlistIcon,
                              hdrCfg.showCallIcon,
                              hdrCfg.showHelpIcon,
                              hdrCfg.showLanguageToggle,
                            ].filter(Boolean).length;

                            const canAddMoreOptional = activeOptionalCount < 3;

                            const placementLabels: Record<ActionItemPlacement, { bn: string; en: string }> = {
                              HEADER_RIGHT: { bn: 'হেডার ডানে', en: 'Header Right' },
                              HEADER_LEFT: { bn: 'হেডার বামে', en: 'Header Left' },
                              TOP_BAR_RIGHT: { bn: 'টপ বার ডানে', en: 'Top Bar Right' },
                              NAV_BAR: { bn: 'ন্যাভ বারে', en: 'Nav Bar' },
                              SUB_BAR: { bn: 'সাব বারে', en: 'Sub-Bar' },
                            };

                            return (
                              <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
                                <div className="flex items-center justify-between">
                                  <span className="block text-xs font-bold text-slate-900">
                                    {lang === 'bn' ? '৪. অ্যাকশন বাটন ও স্বতন্ত্র প্লেসমেন্ট' : '4. Action Buttons & Placements'}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      activeOptionalCount >= 3
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                    }`}
                                  >
                                    {lang === 'bn'
                                      ? `অপশনাল: ${activeOptionalCount} / ৩`
                                      : `Optional: ${activeOptionalCount} / 3`}
                                  </span>
                                </div>

                                {/* Permanent Sign In */}
                                <div className="p-2.5 rounded-lg border border-purple-200 bg-purple-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="checkbox"
                                      checked={true}
                                      disabled={true}
                                      className="w-3.5 h-3.5 rounded border-purple-400 text-purple-600 cursor-not-allowed opacity-80"
                                    />
                                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                                      <span>{lang === 'bn' ? 'সাইন ইন / অ্যাকাউন্ট' : 'Sign In'}</span>
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-600 text-white uppercase">
                                        {lang === 'bn' ? 'স্থায়ী' : 'Permanent'}
                                      </span>
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {(['HEADER_RIGHT', 'TOP_BAR_RIGHT', 'NAV_BAR'] as ActionItemPlacement[]).map((pl) => (
                                      <button
                                        key={pl}
                                        type="button"
                                        onClick={() => updateHdrCfg({ signInPlacement: pl })}
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                                          (hdrCfg.signInPlacement || 'HEADER_RIGHT') === pl
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                        }`}
                                      >
                                        {lang === 'bn' ? placementLabels[pl].bn : placementLabels[pl].en}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* Optional Action Items */}
                                <div className="space-y-1.5">
                                  {(
                                    [
                                      {
                                        key: 'cart',
                                        labelBn: 'কার্ট',
                                        labelEn: 'Cart',
                                        checked: hdrCfg.showCartIcon,
                                        placement: hdrCfg.cartPlacement || 'HEADER_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showCartIcon: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ cartPlacement: pl }),
                                      },
                                      {
                                        key: 'wishlist',
                                        labelBn: 'উইশলিস্ট',
                                        labelEn: 'Wishlist',
                                        checked: hdrCfg.showWishlistIcon,
                                        placement: hdrCfg.wishlistPlacement || 'HEADER_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showWishlistIcon: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ wishlistPlacement: pl }),
                                      },
                                      {
                                        key: 'track',
                                        labelBn: 'ট্র্যাক অর্ডার',
                                        labelEn: 'Track Order',
                                        checked: hdrCfg.showTrackOrder,
                                        placement: hdrCfg.trackOrderPlacement || 'HEADER_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showTrackOrder: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ trackOrderPlacement: pl }),
                                      },
                                      {
                                        key: 'call',
                                        labelBn: 'কল বাটন',
                                        labelEn: 'Call',
                                        checked: hdrCfg.showCallIcon,
                                        placement: hdrCfg.callPlacement || 'TOP_BAR_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showCallIcon: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ callPlacement: pl }),
                                      },
                                      {
                                        key: 'help',
                                        labelBn: 'সাপোর্ট',
                                        labelEn: 'Help',
                                        checked: hdrCfg.showHelpIcon,
                                        placement: hdrCfg.helpPlacement || 'TOP_BAR_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showHelpIcon: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ helpPlacement: pl }),
                                      },
                                      {
                                        key: 'lang',
                                        labelBn: 'ভাষা (EN/বাং)',
                                        labelEn: 'Language',
                                        checked: hdrCfg.showLanguageToggle,
                                        placement: hdrCfg.languagePlacement || 'TOP_BAR_RIGHT',
                                        toggle: (v: boolean) => updateHdrCfg({ showLanguageToggle: v }),
                                        setPlacement: (pl: ActionItemPlacement) => updateHdrCfg({ languagePlacement: pl }),
                                      },
                                    ] as const
                                  ).map((item) => {
                                    const disabled = !item.checked && !canAddMoreOptional;
                                    return (
                                      <div
                                        key={item.key}
                                        className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-[11px] ${
                                          item.checked
                                            ? 'border-purple-200 bg-white'
                                            : 'border-slate-200 bg-slate-50/50 opacity-75'
                                        }`}
                                      >
                                        <label className={`inline-flex items-center gap-1.5 cursor-pointer ${disabled ? 'opacity-50' : ''}`}>
                                          <input
                                            type="checkbox"
                                            checked={item.checked}
                                            disabled={disabled}
                                            onChange={(e) => item.toggle(e.target.checked)}
                                            className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600"
                                          />
                                          <span className="font-semibold text-slate-800">
                                            {lang === 'bn' ? item.labelBn : item.labelEn}
                                          </span>
                                        </label>

                                        {item.checked && (
                                          <div className="flex items-center gap-1">
                                            {(['HEADER_RIGHT', 'TOP_BAR_RIGHT', 'NAV_BAR'] as ActionItemPlacement[]).map((pl) => (
                                              <button
                                                key={pl}
                                                type="button"
                                                onClick={() => item.setPlacement(pl)}
                                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                                                  item.placement === pl
                                                    ? 'bg-purple-600 text-white'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                              >
                                                {lang === 'bn' ? placementLabels[pl].bn : placementLabels[pl].en}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })()}

                  {/* ======================================================== */}
                  {/* STEP 2 EXTRA CONTROLS: NAVIGATION CUSTOMIZER & PREVIEW   */}
                  {/* ======================================================== */}
                  {secMeta.key === 'nav' && (() => {
                    const navCfg = sanitizeNavigationStyleLayoutConfig(
                      draft.navConfig,
                      draft.navStyleId as any
                    );
                    const updateNavCfg = (patch: Partial<NavigationStyleLayoutConfig>) => {
                      setHasUnsavedEdits(true);
                      setDraft((prev) => ({
                        ...prev,
                        navConfig: {
                          ...sanitizeNavigationStyleLayoutConfig(prev.navConfig, prev.navStyleId as any),
                          ...patch,
                        },
                      }));
                    };

                    return (
                      <div
                        className="pt-4 border-t border-slate-100 space-y-4"
                        data-testid="reseller-nav-customizer-panel"
                      >
                        {/* Live Navigation Preview with Desktop / Mobile Switcher */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <Eye className="w-3.5 h-3.5 text-purple-600" />
                              <span>{lang === 'bn' ? 'লাইভ নেভিগেশন প্রিভিউ' : 'Live Navigation Preview'}</span>
                            </span>
                            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => setStep2NavViewport('desktop')}
                                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition ${
                                  step2NavViewport === 'desktop'
                                    ? 'bg-purple-600 text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setStep2NavViewport('mobile')}
                                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition ${
                                  step2NavViewport === 'mobile'
                                    ? 'bg-purple-600 text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}
                              </button>
                            </div>
                          </div>

                          <div className="flex justify-center">
                            <div
                              className={`w-full transition-all ${
                                step2NavViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'
                              }`}
                            >
                              <InteractiveNavigationStylePreview
                                navStyleId={draft.navStyleId || 'nav_daraz'}
                                navConfig={navCfg}
                                viewport={step2NavViewport}
                                storeName={draft.storeInfo.storeName || store?.name || 'My Brand Store'}
                                lang={lang}
                                compact={false}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Navigation Settings Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {/* 1. General & Behavior Settings */}
                          <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white text-xs">
                            <span className="font-bold text-slate-900 block">
                              {lang === 'bn' ? '১. স্টিকি ও ভিজ্যুয়াল ব্যাজ' : '1. Behavior & Badges'}
                            </span>

                            <div className="space-y-2">
                              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={navCfg.stickyOnScroll}
                                  onChange={(e) => updateNavCfg({ stickyOnScroll: e.target.checked })}
                                  className="w-4 h-4 rounded border-slate-300 text-purple-600"
                                />
                                <span>{lang === 'bn' ? 'স্ক্রোলে স্টিকি থাকবে' : 'Sticky on Scroll'}</span>
                              </label>

                              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={navCfg.showBadges}
                                  onChange={(e) => updateNavCfg({ showBadges: e.target.checked })}
                                  className="w-4 h-4 rounded border-slate-300 text-purple-600"
                                />
                                <span>{lang === 'bn' ? 'HOT / NEW ব্যাজ প্রদর্শন' : 'Show HOT / NEW Badges'}</span>
                              </label>

                              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={navCfg.showIcons}
                                  onChange={(e) => updateNavCfg({ showIcons: e.target.checked })}
                                  className="w-4 h-4 rounded border-slate-300 text-purple-600"
                                />
                                <span>{lang === 'bn' ? 'আইটেম আইকন প্রদর্শন' : 'Show Item Icons'}</span>
                              </label>
                            </div>

                            <div className="pt-2 border-t border-slate-100">
                              <span className="font-bold text-slate-900 block mb-1.5">
                                {lang === 'bn' ? 'মোবাইল ন্যাভিগেশন মোড' : 'Mobile Navigation Mode'}
                              </span>
                              <div className="grid grid-cols-3 gap-1.5">
                                {(
                                  [
                                    { id: 'BOTTOM_BAR' as MobileNavMode, labelBn: 'বটম বার', labelEn: 'Bottom Bar' },
                                    { id: 'SCROLLABLE_PILLS' as MobileNavMode, labelBn: 'পিলস', labelEn: 'Pills' },
                                    { id: 'HAMBURGER_DRAWER' as MobileNavMode, labelBn: 'ড্রয়ার', labelEn: 'Drawer' },
                                  ] as const
                                ).map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => updateNavCfg({ mobileNavMode: m.id })}
                                    className={`px-2 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                                      navCfg.mobileNavMode === m.id
                                        ? 'bg-purple-600 text-white border-purple-600'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {lang === 'bn' ? m.labelBn : m.labelEn}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* 2. Nav Items & Alignment */}
                          <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 bg-white text-xs">
                            <span className="font-bold text-slate-900 block">
                              {lang === 'bn' ? '২. ন্যাভিগেশন বাটন ও প্লেসমেন্ট' : '2. Navigation Buttons & Align'}
                            </span>

                            <div className="space-y-1.5">
                              {(
                                [
                                  {
                                    key: 'categories_dropdown' as NavItemKey,
                                    labelBn: 'ক্যাটাগরি মেনু',
                                    labelEn: 'Categories',
                                    checked: navCfg.showCategoriesDropdown,
                                    placement: navCfg.categoriesPlacement || 'LEFT',
                                    toggle: (v: boolean) => updateNavCfg({ showCategoriesDropdown: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ categoriesPlacement: pl }),
                                  },
                                  {
                                    key: 'home' as NavItemKey,
                                    labelBn: 'হোম লিংক',
                                    labelEn: 'Home',
                                    checked: navCfg.showHomeLink,
                                    placement: navCfg.homePlacement || 'LEFT',
                                    toggle: (v: boolean) => updateNavCfg({ showHomeLink: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ homePlacement: pl }),
                                  },
                                  {
                                    key: 'all_products' as NavItemKey,
                                    labelBn: 'সকল প্রোডাক্ট',
                                    labelEn: 'All Products',
                                    checked: navCfg.showAllProducts,
                                    placement: navCfg.allProductsPlacement || 'LEFT',
                                    toggle: (v: boolean) => updateNavCfg({ showAllProducts: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ allProductsPlacement: pl }),
                                  },
                                  {
                                    key: 'flash_deals' as NavItemKey,
                                    labelBn: 'ফ্ল্যাশ ডিলস (Hot)',
                                    labelEn: 'Flash Deals (Hot)',
                                    checked: navCfg.showFlashDeals,
                                    placement: navCfg.flashDealsPlacement || 'CENTER',
                                    toggle: (v: boolean) => updateNavCfg({ showFlashDeals: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ flashDealsPlacement: pl }),
                                  },
                                  {
                                    key: 'track_order' as NavItemKey,
                                    labelBn: 'ট্র্যাক অর্ডার',
                                    labelEn: 'Track Order',
                                    checked: navCfg.showTrackOrder,
                                    placement: navCfg.trackOrderPlacement || 'RIGHT',
                                    toggle: (v: boolean) => updateNavCfg({ showTrackOrder: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ trackOrderPlacement: pl }),
                                  },
                                  {
                                    key: 'customer_support' as NavItemKey,
                                    labelBn: 'সাপোর্ট',
                                    labelEn: 'Support',
                                    checked: navCfg.showCustomerSupport,
                                    placement: navCfg.customerSupportPlacement || 'RIGHT',
                                    toggle: (v: boolean) => updateNavCfg({ showCustomerSupport: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ customerSupportPlacement: pl }),
                                  },
                                  {
                                    key: 'app_offer' as NavItemKey,
                                    labelBn: 'অ্যাপ অফার (New)',
                                    labelEn: 'App Offer (New)',
                                    checked: navCfg.showAppOffer,
                                    placement: navCfg.appOfferPlacement || 'RIGHT',
                                    toggle: (v: boolean) => updateNavCfg({ showAppOffer: v }),
                                    setPlacement: (pl: NavItemPlacement) => updateNavCfg({ appOfferPlacement: pl }),
                                  },
                                ] as const
                              ).map((item) => (
                                <div
                                  key={item.key}
                                  className={`p-2 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] ${
                                    item.checked ? 'border-purple-200 bg-white' : 'border-slate-200 bg-slate-50/50 opacity-70'
                                  }`}
                                >
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={item.checked}
                                      onChange={(e) => item.toggle(e.target.checked)}
                                      className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600"
                                    />
                                    <span className="font-semibold text-slate-800">
                                      {lang === 'bn' ? item.labelBn : item.labelEn}
                                    </span>
                                  </label>

                                  {item.checked && (
                                    <div className="flex items-center gap-1">
                                      {(['LEFT', 'CENTER', 'RIGHT'] as NavItemPlacement[]).map((pl) => (
                                        <button
                                          key={pl}
                                          type="button"
                                          onClick={() => item.setPlacement(pl)}
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer transition ${
                                            item.placement === pl
                                              ? 'bg-purple-600 text-white'
                                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                          }`}
                                        >
                                          {pl === 'LEFT' ? (lang === 'bn' ? 'বাম' : 'L') : pl === 'CENTER' ? (lang === 'bn' ? 'মাঝ' : 'C') : (lang === 'bn' ? 'ডান' : 'R')}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* ======================================================== */}
                  {/* STEP 2 EXTRA CONTROLS: HERO BANNER CONTENT CONFIG        */}
                  {/* ======================================================== */}
                  {secMeta.key === 'hero' && (
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'হিরো শিরোনাম (Heading)' : 'Hero Heading'}
                        </label>
                        <input
                          type="text"
                          value={draft.heroConfig.heading}
                          onChange={(e) => {
                            setHasUnsavedEdits(true);
                            setDraft((p) => ({
                              ...p,
                              heroConfig: { ...p.heroConfig, heading: e.target.value },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'সাবটাইটেল (Subtitle)' : 'Hero Subtitle'}
                        </label>
                        <input
                          type="text"
                          value={draft.heroConfig.subtitle}
                          onChange={(e) => {
                            setHasUnsavedEdits(true);
                            setDraft((p) => ({
                              ...p,
                              heroConfig: { ...p.heroConfig, subtitle: e.target.value },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'বাটন টেক্সট (CTA Label)' : 'CTA Button Label'}
                        </label>
                        <input
                          type="text"
                          value={draft.heroConfig.ctaLabel}
                          onChange={(e) => {
                            setHasUnsavedEdits(true);
                            setDraft((p) => ({
                              ...p,
                              heroConfig: { ...p.heroConfig, ctaLabel: e.target.value },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'ব্যানার ইমেজ URL' : 'Hero Banner Image URL'}
                        </label>
                        <input
                          type="text"
                          value={draft.heroConfig.imageUrl}
                          onChange={(e) => {
                            setHasUnsavedEdits(true);
                            setDraft((p) => ({
                              ...p,
                              heroConfig: { ...p.heroConfig, imageUrl: e.target.value },
                            }));
                          }}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'টেক্সট অ্যালাইনমেন্ট' : 'Text Alignment'}
                        </label>
                        <select
                          value={draft.heroConfig.textAlignment}
                          onChange={(e) => {
                            setHasUnsavedEdits(true);
                            setDraft((p) => ({
                              ...p,
                              heroConfig: {
                                ...p.heroConfig,
                                textAlignment: e.target.value as 'left' | 'center' | 'right',
                              },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:border-purple-500"
                        >
                          <option value="left">Left Aligned</option>
                          <option value="center">Centered</option>
                          <option value="right">Right Aligned</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 6: BRAND COLORS & TYPOGRAPHY                        */}
                  {/* ======================================================== */}
                  {secMeta.key === 'colors' && (
                    <div className="space-y-6 pt-2">
                      {/* Quick Presets Row (8 Coordinated Palettes) */}
                      <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                              <span>{lang === 'bn' ? 'কুইক কালার প্রিসেটস (Quick Presets)' : 'Quick Color Presets'}</span>
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              {lang === 'bn'
                                ? 'যেকোনো প্রিসেটে ক্লিক করলেই প্রাইমারি, সেকেন্ডারি ও অ্যাকসেন্ট কালার একসঙ্গে আপডেট হয়ে যাবে।'
                                : 'One-click coordinated brand palettes matching verified ecommerce themes.'}
                            </p>
                          </div>
                        </div>

                        {/* 8 Preset Buttons Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                          {QUICK_BRAND_COLOR_PRESETS.map((preset) => {
                            const isCurrent =
                              draft.colors.primaryColor.toUpperCase() === preset.primary.toUpperCase() &&
                              draft.colors.secondaryColor.toUpperCase() === preset.secondary.toUpperCase() &&
                              draft.colors.accentColor.toUpperCase() === preset.accent.toUpperCase();

                            return (
                              <button
                                key={preset.id}
                                type="button"
                                data-testid={`color-preset-${preset.id}`}
                                onClick={() => handleApplyColorPreset(preset)}
                                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                                  isCurrent
                                    ? 'border-purple-600 ring-2 ring-purple-500/20 bg-white shadow-xs'
                                    : 'border-slate-200 bg-white hover:border-purple-300 hover:shadow-2xs'
                                }`}
                              >
                                <div className="flex items-center gap-1">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                                    style={{ backgroundColor: preset.primary }}
                                    title={`Primary: ${preset.primary}`}
                                  />
                                  <span
                                    className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                                    style={{ backgroundColor: preset.secondary }}
                                    title={`Secondary: ${preset.secondary}`}
                                  />
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                                    style={{ backgroundColor: preset.accent }}
                                    title={`Accent: ${preset.accent}`}
                                  />
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-800">
                                    {preset.name}
                                  </span>
                                  {isCurrent && (
                                    <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px]">
                                      ✓
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3 Prominent Color Controls: Primary, Secondary, Accent */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(
                          [
                            {
                              key: 'primaryColor',
                              nameEn: 'Primary Color',
                              nameBn: 'প্রাইমারি কালার',
                              usage:
                                lang === 'bn'
                                  ? 'বাটন, লিংক, অ্যাক্টিভ স্টেট ও মূল অ্যাকশনে ব্যবহৃত হবে।'
                                  : 'Used for buttons, links, active states, and key storefront actions.',
                              colorVal: draft.colors.primaryColor,
                            },
                            {
                              key: 'secondaryColor',
                              nameEn: 'Secondary Color',
                              nameBn: 'সেকেন্ডারি কালার',
                              usage:
                                lang === 'bn'
                                  ? 'ব্যাকগ্রাউন্ড, সারফেস ও সাপোর্টিং এলিমেন্টে ব্যবহৃত হবে।'
                                  : 'Used for backgrounds, surfaces, and supporting UI elements.',
                              colorVal: draft.colors.secondaryColor,
                            },
                            {
                              key: 'accentColor',
                              nameEn: 'Accent Color',
                              nameBn: 'অ্যাকসেন্ট কালার',
                              usage:
                                lang === 'bn'
                                  ? 'হাইলাইট, ব্যাজ ও নির্বাচিত প্রমোশনাল এলিমেন্টে ব্যবহৃত হবে।'
                                  : 'Used for highlights, badges, and selected promotional elements.',
                              colorVal: draft.colors.accentColor,
                            },
                          ] as const
                        ).map((control) => {
                          const contrast = getContrastRating(control.colorVal);
                          const isValid = isValidHexColor(control.colorVal);
                          const err = validationErrors[control.key];

                          return (
                            <div
                              key={control.key}
                              data-testid={`prominent-color-card-${control.key}`}
                              className={`p-4 rounded-2xl border transition-all space-y-3 ${
                                err
                                  ? 'border-red-300 bg-red-50/20'
                                  : 'border-slate-200 bg-white hover:border-purple-300 shadow-2xs'
                              }`}
                            >
                              {/* Large Color Swatch with Contrast Text */}
                              <div
                                className="h-20 rounded-xl border border-black/10 p-3 flex flex-col justify-between shadow-inner relative overflow-hidden"
                                style={{ backgroundColor: isValid ? control.colorVal : '#CCCCCC' }}
                              >
                                <span
                                  className="text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-md self-start"
                                  style={{
                                    backgroundColor: contrast.textChoice === '#FFFFFF' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.7)',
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
                                <h3 className="font-bold text-sm text-slate-900">
                                  {lang === 'bn' ? control.nameBn : control.nameEn}
                                </h3>
                                <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                                  {control.usage}
                                </p>
                              </div>

                              {/* Working Color Picker + HEX Text Input */}
                              <div className="flex items-center gap-2 pt-1">
                                <label className="relative cursor-pointer shrink-0" title="Click to pick color">
                                  <input
                                    type="color"
                                    data-testid={`picker-${control.key}`}
                                    value={isValid ? control.colorVal : '#7C3AED'}
                                    onChange={(e) => {
                                      setHasUnsavedEdits(true);
                                      setDraft((p) => ({
                                        ...p,
                                        colors: {
                                          ...p.colors,
                                          paletteId: 'palette_custom',
                                          [control.key]: e.target.value.toUpperCase(),
                                        },
                                      }));
                                    }}
                                    className="w-10 h-10 rounded-xl border border-slate-300 cursor-pointer p-0.5 bg-white"
                                  />
                                </label>
                                <div className="flex-1">
                                  <input
                                    type="text"
                                    data-testid={`input-${control.key}`}
                                    value={control.colorVal}
                                    onChange={(e) => {
                                      setHasUnsavedEdits(true);
                                      const nextVal = e.target.value.trim();
                                      setDraft((p) => ({
                                        ...p,
                                        colors: {
                                          ...p.colors,
                                          paletteId: 'palette_custom',
                                          [control.key]: nextVal,
                                        },
                                      }));
                                    }}
                                    placeholder="#000000"
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold uppercase focus:outline-none focus:border-purple-500"
                                  />
                                </div>
                              </div>

                              {/* Validation & Contrast Badge */}
                              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                                <span className={isValid ? 'text-emerald-600 font-semibold flex items-center gap-1' : 'text-red-500 font-semibold'}>
                                  {isValid ? '✓ Valid HEX' : '✗ Invalid HEX'}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    contrast.level === 'AAA'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : contrast.level === 'AA'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                  title={`Contrast Ratio: ${contrast.ratio}:1`}
                                >
                                  WCAG {contrast.level} ({contrast.ratio}:1)
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Supporting Surfaces & Text Colors */}
                      <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                        <h4 className="text-xs font-bold text-slate-800">
                          {lang === 'bn' ? 'সারফেস ও ব্যাকগ্রাউন্ড কালার' : 'Surfaces & Neutral Colors'}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          {(
                            [
                              { key: 'pageBgColor', label: 'Page Background' },
                              { key: 'cardBgColor', label: 'Card Surface' },
                              { key: 'mainTextColor', label: 'Main Text' },
                              { key: 'mutedTextColor', label: 'Muted Text' },
                              { key: 'borderColor', label: 'Card Borders' },
                            ] as const
                          ).map((colorField) => (
                            <div
                              key={colorField.key}
                              className="p-2 rounded-lg border border-slate-200 bg-white flex items-center gap-2"
                            >
                              <input
                                type="color"
                                value={draft.colors[colorField.key]}
                                onChange={(e) => {
                                  setHasUnsavedEdits(true);
                                  setDraft((p) => ({
                                    ...p,
                                    colors: {
                                      ...p.colors,
                                      paletteId: 'palette_custom',
                                      [colorField.key]: e.target.value.toUpperCase(),
                                    },
                                  }));
                                }}
                                className="w-6 h-6 rounded border border-slate-300 cursor-pointer shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <span className="text-[10px] font-semibold text-slate-700 block truncate">
                                  {colorField.label}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400 block truncate">
                                  {draft.colors[colorField.key]}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Typography & Button Styling Controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'ফন্ট ফ্যামিলি' : 'Font Family Preset'}
                          </label>
                          <select
                            value={draft.colors.fontPreset}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  fontPreset: e.target.value as StudioFontPreset,
                                },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            {(Object.keys(STUDIO_FONT_FAMILIES) as StudioFontPreset[]).map((fk) => (
                              <option key={fk} value={fk}>
                                {STUDIO_FONT_FAMILIES[fk].label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'হেডিং ওয়েট' : 'Heading Weight'}
                          </label>
                          <select
                            value={draft.colors.headingWeight}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  headingWeight: e.target.value as StudioHeadingWeight,
                                },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value="semibold">Semi-Bold (600)</option>
                            <option value="bold">Bold (700)</option>
                            <option value="extrabold">Extra-Bold (800)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'বাটন শেপ' : 'Button Shape'}
                          </label>
                          <select
                            value={draft.colors.buttonShape}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  buttonShape: e.target.value as StudioButtonShape,
                                },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value="rounded">Rounded Corners</option>
                            <option value="pill">Full Pill</option>
                            <option value="sharp">Sharp Minimal</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'কার্ড বর্ডার রেডিয়াস' : 'Card Border Radius'}
                          </label>
                          <select
                            value={draft.colors.borderRadiusPx}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  borderRadiusPx: Number(e.target.value),
                                },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value={4}>4px (Crisp)</option>
                            <option value={8}>8px (Standard)</option>
                            <option value={12}>12px (Modern)</option>
                            <option value={16}>16px (Soft Rounded)</option>
                            <option value={20}>20px (Generous)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'বাটন স্টাইল' : 'Button Style'}
                          </label>
                          <select
                            value={draft.colors.buttonStyle}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                colors: {
                                  ...p.colors,
                                  buttonStyle: e.target.value as StudioButtonStyle,
                                },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value="solid">Solid Fill</option>
                            <option value="soft_shadow">Elevated Glow</option>
                            <option value="outline">Clean Outline</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 7: STORE INFORMATION & BRANDING                     */}
                  {/* ======================================================== */}
                  {isInfoSection && (
                    <div className="space-y-6">
                      {/* Store Identity & Subdomain */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="md:col-span-2 lg:col-span-1">
                          <label className="block text-xs font-semibold text-slate-800 mb-0.5">
                            {lang === 'bn' ? 'স্টোরের নাম (Store Name)' : 'Store Name'}{' '}
                            <span className="text-red-500 font-bold">*</span>
                          </label>
                          <p className="text-[11px] text-purple-700 font-medium mb-1.5 flex items-center gap-1">
                            <span>এই নাম দিয়ে আপনার subdomain তৈরি হবে</span>
                          </p>
                          <input
                            type="text"
                            data-testid="studio-input-store-name"
                            value={draft.storeInfo.storeName}
                            onChange={(e) => {
                              const val = e.target.value;
                              setHasUnsavedEdits(true);
                              const slug = sanitizeSubdomainSlug(val);
                              setDraft((p) => ({
                                ...p,
                                storeInfo: {
                                  ...p.storeInfo,
                                  storeName: val,
                                  subdomain: slug,
                                },
                              }));
                            }}
                            placeholder="e.g. Dhaka Style Studio"
                            className={`w-full px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium focus:outline-none ${
                              validationErrors.storeName
                                ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                                : 'border-slate-200 bg-white focus:border-purple-500'
                            }`}
                          />
                          {validationErrors.storeName ? (
                            <p className="text-[11px] text-red-600 font-semibold mt-1">
                              {validationErrors.storeName}
                            </p>
                          ) : (
                            <div className="mt-1.5 p-2 rounded-lg bg-purple-50/70 border border-purple-200/60 flex items-center justify-between text-[11px]">
                              <span className="text-slate-600 font-medium">Subdomain:</span>
                              <span className="font-mono font-bold text-purple-700 truncate ml-1">
                                https://{draft.storeInfo.subdomain || sanitizeSubdomainSlug(draft.storeInfo.storeName || store?.slug || 'shop')}.zavoraexpress.com
                              </span>
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-800 mb-1">
                            {lang === 'bn' ? 'স্টোর ট্যাগলাইন / স্লোগান' : 'Store Tagline'}
                          </label>
                          <input
                            type="text"
                            data-testid="studio-input-store-tagline"
                            value={draft.storeInfo.storeTagline}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                storeInfo: { ...p.storeInfo, storeTagline: e.target.value },
                              }));
                            }}
                            placeholder="Best products in town"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">
                            {lang === 'bn' ? 'যেমন: Best products in town' : 'Appears under your store name.'}
                          </p>
                        </div>

                        <div className="md:col-span-2 lg:col-span-1">
                          <label className="block text-xs font-semibold text-slate-800 mb-1">
                            {lang === 'bn' ? 'স্টোর পরিচিতি / বিবরণ (Description)' : 'Store Description'}
                          </label>
                          <textarea
                            rows={2}
                            data-testid="studio-input-store-description"
                            value={draft.storeInfo.storeDescription || ''}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                storeInfo: { ...p.storeInfo, storeDescription: e.target.value },
                              }));
                            }}
                            placeholder="Short description about your store"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white resize-none"
                          />
                        </div>
                      </div>

                      {/* Store Visual Assets: Logo & Favicon with Previews */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-800">
                              {lang === 'bn' ? 'স্টোর লোগো (Store Logo URL)' : 'Store Logo'}
                            </label>
                            {draft.storeInfo.storeLogoUrl && (
                              <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                ✓ Logo Loaded
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                              {draft.storeInfo.storeLogoUrl ? (
                                <img
                                  src={draft.storeInfo.storeLogoUrl}
                                  alt="Logo Preview"
                                  className="w-full h-full object-contain p-1"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <ImageIcon className="w-6 h-6 text-slate-300" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                data-testid="studio-input-store-logo"
                                value={draft.storeInfo.storeLogoUrl}
                                onChange={(e) => {
                                  setHasUnsavedEdits(true);
                                  setDraft((p) => ({
                                    ...p,
                                    storeInfo: { ...p.storeInfo, storeLogoUrl: e.target.value },
                                  }));
                                }}
                                placeholder="https://... (Store logo image URL)"
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:border-purple-500"
                              />
                              <p className="text-[10px] text-slate-400 mt-1 truncate">
                                Recommended: PNG / SVG with transparent background
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-800">
                              {lang === 'bn' ? 'স্টোর ফেভিকন (Favicon URL)' : 'Store Favicon'}
                            </label>
                            {draft.storeInfo.storeFaviconUrl && (
                              <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                ✓ Favicon Set
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                              {draft.storeInfo.storeFaviconUrl ? (
                                <img
                                  src={draft.storeInfo.storeFaviconUrl}
                                  alt="Favicon Preview"
                                  className="w-7 h-7 object-contain"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Globe className="w-6 h-6 text-slate-300" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                data-testid="studio-input-store-favicon"
                                value={draft.storeInfo.storeFaviconUrl || ''}
                                onChange={(e) => {
                                  setHasUnsavedEdits(true);
                                  setDraft((p) => ({
                                    ...p,
                                    storeInfo: { ...p.storeInfo, storeFaviconUrl: e.target.value },
                                  }));
                                }}
                                placeholder="https://... (Favicon icon URL)"
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:border-purple-500"
                              />
                              <p className="text-[10px] text-slate-400 mt-1 truncate">
                                Recommended: Square 32x32px or 64x64px ICO/PNG
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Store Contact Details */}
                      <div className="space-y-3 pt-1">
                        <h4 className="text-xs font-bold text-slate-800">
                          {lang === 'bn' ? 'যোগাযোগের তথ্য (Store Contact Details)' : 'Store Contact Details'}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'কন্টাক্ট ফোন নম্বর' : 'Contact Phone'}
                            </label>
                            <input
                              type="text"
                              value={draft.storeInfo.contactPhone}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, contactPhone: e.target.value },
                                }));
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp Number'}
                            </label>
                            <input
                              type="text"
                              value={draft.storeInfo.whatsappNumber}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, whatsappNumber: e.target.value },
                                }));
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'ইমেইল অ্যাড্রেস' : 'Contact Email'}
                            </label>
                            <input
                              type="email"
                              value={draft.storeInfo.contactEmail}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, contactEmail: e.target.value },
                                }));
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {lang === 'bn' ? 'ফুটার ব্র্যান্ডিং টেক্সট' : 'Footer Branding Text'}
                            </label>
                            <input
                              type="text"
                              value={draft.storeInfo.footerBrandingText}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, footerBrandingText: e.target.value },
                                }));
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'স্টোরের ঠিকানা (Store Address)' : 'Store Address'}
                          </label>
                          <input
                            type="text"
                            value={draft.storeInfo.contactAddress}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                storeInfo: { ...p.storeInfo, contactAddress: e.target.value },
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-purple-500 bg-white"
                          />
                        </div>
                      </div>

                      {/* Announcement Bar & Trust Badges Toggles */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.storeInfo.announcementEnabled}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: {
                                    ...p.storeInfo,
                                    announcementEnabled: e.target.checked,
                                  },
                                }));
                              }}
                              className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-xs font-bold text-slate-800">
                              {lang === 'bn'
                                ? 'টপ অ্যানাউন্সমেন্ট বার চালু রাখুন'
                                : 'Show Top Store Announcement Bar'}
                            </span>
                          </label>
                          <input
                            type="text"
                            value={draft.storeInfo.announcementText}
                            onChange={(e) => {
                              setHasUnsavedEdits(true);
                              setDraft((p) => ({
                                ...p,
                                storeInfo: { ...p.storeInfo, announcementText: e.target.value },
                              }));
                            }}
                            placeholder="Announcement message..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.storeInfo.showTrustBadges}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: {
                                    ...p.storeInfo,
                                    showTrustBadges: e.target.checked,
                                  },
                                }));
                              }}
                              className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-xs font-bold text-slate-800">
                              {lang === 'bn'
                                ? 'স্টোর ট্রাস্ট ব্যাজ প্রদর্শন করুন'
                                : 'Show Verified Store Trust Badges'}
                            </span>
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={draft.storeInfo.trustDeliveryText}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, trustDeliveryText: e.target.value },
                                }));
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            />
                            <input
                              type="text"
                              value={draft.storeInfo.trustAuthenticText}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, trustAuthenticText: e.target.value },
                                }));
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            />
                            <input
                              type="text"
                              value={draft.storeInfo.trustSupportText}
                              onChange={(e) => {
                                setHasUnsavedEdits(true);
                                setDraft((p) => ({
                                  ...p,
                                  storeInfo: { ...p.storeInfo, trustSupportText: e.target.value },
                                }));
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Social Links (Only non-empty links render in live footer) */}
                      <div>
                        <h4 className="text-xs font-bold text-slate-700 mb-2">
                          {lang === 'bn'
                            ? 'সোশ্যাল মিডিয়া লিংক (শুধুমাত্র পূরণকৃত লিংক স্টোরে দেখাবে)'
                            : 'Social Media Links (Only configured non-empty links appear on storefront)'}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {(
                            [
                              { key: 'facebook', label: 'Facebook URL' },
                              { key: 'instagram', label: 'Instagram URL' },
                              { key: 'youtube', label: 'YouTube URL' },
                              { key: 'tiktok', label: 'TikTok URL' },
                            ] as const
                          ).map((soc) => (
                            <div key={soc.key}>
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                {soc.label}
                              </label>
                              <input
                                type="text"
                                value={draft.storeInfo.socialLinks[soc.key]}
                                onChange={(e) => {
                                  setHasUnsavedEdits(true);
                                  setDraft((p) => ({
                                    ...p,
                                    storeInfo: {
                                      ...p.storeInfo,
                                      socialLinks: {
                                        ...p.storeInfo.socialLinks,
                                        [soc.key]: e.target.value,
                                      },
                                    },
                                  }));
                                }}
                                placeholder={`https://${soc.key}.com/...`}
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          {/* ================================================================ */}
          {/* READY TO LAUNCH PANEL (AFTER SECTION 7)                          */}
          {/* ================================================================ */}
          <div
            data-testid="studio-ready-to-launch-panel"
            className="rounded-3xl p-6 sm:p-10 text-white bg-gradient-to-r from-purple-700 via-fuchsia-600 to-pink-600 shadow-xl space-y-6 relative overflow-hidden"
          >
            {/* Background decorative glow */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-purple-900/20 rounded-full blur-2xl pointer-events-none" />

            {/* Launched Celebration Alert inside panel if just launched */}
            {launchedCelebration && (
              <div
                data-testid="studio-celebration-banner"
                className="p-4 sm:p-5 rounded-2xl bg-white text-slate-900 shadow-lg border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in zoom-in-95 duration-300"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎉</span>
                    <h4 className="font-extrabold text-base text-purple-900">
                      {lang === 'bn' ? 'আপনার ওয়েবসাইট সফলভাবে লাইভ হয়েছে!' : 'Website Successfully Launched Live!'}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-600 font-medium">
                    {lang === 'bn'
                      ? 'কাস্টমাররা এখনই আপনার স্টোরে ব্রাউজ ও অর্ডার করতে পারবেন।'
                      : 'Visitors can now order directly from your verified reseller storefront.'}
                  </p>
                  <a
                    href={launchedCelebration.subdomainUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs font-bold text-purple-700 hover:underline inline-flex items-center gap-1 mt-1"
                  >
                    <span>{launchedCelebration.subdomainUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  {onOpenStorefront && (
                    <button
                      type="button"
                      data-testid="celebration-visit-store-btn"
                      onClick={() => onOpenStorefront(store.slug)}
                      className="px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-md cursor-pointer inline-flex items-center gap-2"
                    >
                      <Globe className="w-4 h-4" />
                      <span>{lang === 'bn' ? 'লাইভ স্টোর ভিজিট করুন' : 'Visit Live Store'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="text-center max-w-2xl mx-auto space-y-3">
              {/* Centered Rocket Icon */}
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs text-3xl shadow-inner mx-auto">
                🚀
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Ready to Launch? 🚀
              </h2>

              <p className="text-sm sm:text-base text-purple-100 font-medium leading-relaxed">
                সব কিছু ঠিক করে নিয়েছেন? নিচের বাটনে ক্লিক করুন — আপনার website live হয়ে যাবে!
              </p>

              {/* Large Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  data-testid="studio-save-and-launch-btn"
                  onClick={handleInitiateLaunchWorkflow}
                  className="px-8 py-3.5 rounded-2xl bg-white hover:bg-purple-50 text-purple-900 font-extrabold text-sm sm:text-base shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer inline-flex items-center gap-3"
                >
                  <span>Save &amp; Launch Website</span>
                  <ArrowRight className="w-5 h-5 text-purple-700 stroke-[2.5]" />
                </button>
              </div>

              {/* Compact List of Verified Benefits */}
              <div className="pt-4 border-t border-white/20 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-purple-100">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Free Subdomain ({draft.storeInfo.subdomain || sanitizeSubdomainSlug(draft.storeInfo.storeName || store?.slug || 'shop')}.zavoraexpress.com)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>SSL Included</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Real-Time Inventory Sync</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Instant COD Gateway</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Mobile/Desktop Responsive</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* LAUNCH CONFIRMATION MODAL                                            */}
      {/* ==================================================================== */}
      {launchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            data-testid="studio-launch-modal"
            className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-2xl shrink-0 shadow-xs">
                🚀
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">
                  {lang === 'bn' ? 'স্টোর ওয়েবসাইট লাইভ করতে চান?' : 'Launch Storefront Live?'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'আপনার নতুন ডিজাইন ও সেটিংস সাথে সাথে গ্রাহকদের জন্য লাইভ হয়ে যাবে।'
                    : 'Your theme design and settings will be published instantly to your public store domain.'}
                </p>
              </div>
            </div>

            {/* Store & Subdomain summary */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Store Name:</span>
                <span className="font-bold text-slate-900">{draft.storeInfo.storeName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Subdomain URL:</span>
                <span className="font-mono font-bold text-purple-700">
                  https://{draft.storeInfo.subdomain || sanitizeSubdomainSlug(draft.storeInfo.storeName || store?.slug)}.zavoraexpress.com
                </span>
              </div>
            </div>

            {/* Design summary */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
              <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1">
                {lang === 'bn' ? 'নির্বাচিত ডিজাইন সারাংশ' : 'Design Selections Summary'}
              </h4>
              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[10px]">1. Navigation:</span>
                  <span className="font-semibold text-slate-800 truncate block">{draft.navStyleId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">2. Hero Banner:</span>
                  <span className="font-semibold text-slate-800 truncate block">{draft.heroStyleId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">3. Category Style:</span>
                  <span className="font-semibold text-slate-800 truncate block">{draft.categoryStyleId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">4. Product Card:</span>
                  <span className="font-semibold text-slate-800 truncate block">{draft.cardStyleId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">5. Footer Style:</span>
                  <span className="font-semibold text-slate-800 truncate block">{draft.footerStyleId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">6. Brand Primary:</span>
                  <span className="font-mono font-semibold text-purple-700 flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-black/10 inline-block"
                      style={{ backgroundColor: draft.colors.primaryColor }}
                    />
                    {draft.colors.primaryColor}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLaunchModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'ফিরে যান' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-launch-website-btn"
                disabled={savingLoading}
                onClick={handleConfirmLaunchWebsite}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-800 hover:to-indigo-800 text-white text-xs font-bold shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                {savingLoading ? (
                  <span>{lang === 'bn' ? 'লাইভ করা হচ্ছে...' : 'Launching...'}</span>
                ) : (
                  <>
                    <span>{lang === 'bn' ? 'হ্যাঁ, লাইভ লঞ্চ করুন 🚀' : 'Confirm & Launch Live Now 🚀'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PUBLISH CONFIRMATION MODAL                                           */}
      {/* ==================================================================== */}
      {publishModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            data-testid="studio-publish-modal"
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {lang === 'bn'
                    ? 'স্টোরফ্রন্ট ডিজাইন পাবলিশ করবেন?'
                    : 'Publish Storefront Design Changes?'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'পাবলিশ করার সাথে সাথে আপনার পাবলিক স্টোরে নতুন ডিজাইনটি লাইভ হয়ে যাবে।'
                    : 'Your selected 7-step design options will immediately go live on your public storefront.'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">1. Navigation:</span>
                <span className="font-semibold text-slate-800">{draft.navStyleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">2. Hero Style:</span>
                <span className="font-semibold text-slate-800">{draft.heroStyleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">3. Category Style:</span>
                <span className="font-semibold text-slate-800">{draft.categoryStyleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">4. Product Card:</span>
                <span className="font-semibold text-slate-800">{draft.cardStyleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">5. Footer Style:</span>
                <span className="font-semibold text-slate-800">{draft.footerStyleId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">6. Primary Color:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {draft.colors.primaryColor}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-publish-theme-btn"
                onClick={handleConfirmPublish}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'হ্যাঁ, লাইভ পাবলিশ করুন' : 'Confirm & Publish Live'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* RESET CONFIRMATION MODAL                                             */}
      {/* ==================================================================== */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              {lang === 'bn'
                ? 'ডিফল্ট ডিজাইনে রিসেট করবেন?'
                : 'Reset Draft to Platform Defaults?'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'bn'
                ? 'এটি আপনার বর্তমান ড্রাফট পরিবর্তনগুলো মুছে প্রতিটি সেকশনের ডিফল্ট স্টাইল ফিরিয়ে আনবে।'
                : 'This will reset your draft selections across all 7 sections back to their default options.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-reset-theme-btn"
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'ডিফল্টে রিসেট করুন' : 'Reset Draft'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* RESTORE PREVIOUS PUBLISHED CONFIRMATION MODAL                        */}
      {/* ==================================================================== */}
      {restoreModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              {lang === 'bn'
                ? 'পূর্ববর্তী পাবলিশড ডিজাইন ফিরিয়ে আনবেন?'
                : 'Restore Previous Published Design?'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'bn'
                ? 'আপনার সর্বশেষ পাবলিশ করার আগের স্টোরফ্রন্ট কনফিগারেশনটি পুনরায় লাইভ হয়ে যাবে।'
                : 'This will roll back your storefront to the previously published design configuration.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestoreModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="confirm-restore-prev-btn"
                onClick={handleConfirmRestorePrevious}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'হ্যাঁ, পুনরুদ্ধার করুন' : 'Restore Previous'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
