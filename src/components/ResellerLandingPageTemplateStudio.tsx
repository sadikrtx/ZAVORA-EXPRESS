import React, { useState, useMemo } from 'react';
import {
  Palette,
  Eye,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Tablet,
  Monitor,
  Lock,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  History,
  Layers,
  AlertTriangle,
  ExternalLink,
  Sliders,
} from 'lucide-react';
import {
  StoreTemplateRecord,
  ResellerStoreThemeConfig,
  TemplateCustomizationPermissions,
  DEFAULT_TEMPLATE_PERMISSIONS,
  CONTROLLED_FONT_PRESETS,
  getAuthorizedTemplatesForReseller,
  getTemplateById,
  getResellerStoreTheme,
  saveResellerDraftTheme,
  publishResellerStoreTheme,
  applyTemplateToResellerStore,
  resetResellerThemeToDefaults,
  restoreResellerThemeVersion,
  upgradeResellerTemplateVersion,
  ResellerPlanTier,
} from '../utils/themeTemplates';
import { StorefrontTemplateEngine } from './storefront-templates/StorefrontTemplateEngine';
import { TemplateArchitectureMiniature } from './storefront-templates/TemplateArchitectureMiniature';
import { STUDIO_VISUALS } from '../utils/productVisuals';
import { LanguageCode } from '../utils/businessRules';

interface ResellerLandingPageTemplateStudioProps {
  storeId: string;
  storeName: string;
  storeSlug?: string;
  resellerId?: string;
  resellerPlan?: ResellerPlanTier;
  products?: any[];
  lang: LanguageCode;
  onPublished?: (config: ResellerStoreThemeConfig) => void;
  onPreviewStorefront?: () => void;
}

const SECTION_LABELS: Record<string, { labelEn: string; labelBn: string }> = {
  ANNOUNCEMENT_BAR: { labelEn: 'Top Announcement Ribbon', labelBn: 'টপ অ্যানাউন্সমেন্ট বার' },
  HEADER: { labelEn: 'Store Header & Navigation', labelBn: 'স্টোর হেডার ও নেভিগেশন' },
  HERO: { labelEn: 'Hero Banner & Call-to-Action', labelBn: 'হিরো ব্যানার ও বাটন' },
  CATEGORIES: { labelEn: 'Category Navigation Strip', labelBn: 'ক্যাটাগরি নেভিগেশন' },
  CAMPAIGN_BANNERS: { labelEn: 'Promotional Campaign Banners', labelBn: 'প্রমোশনাল ক্যাম্পেইন ব্যানার' },
  FEATURED_PRODUCTS: { labelEn: 'Featured Products Grid', labelBn: 'ফিচার্ড প্রোডাক্ট গ্রিড' },
  BRAND_STORY: { labelEn: 'Brand Story & Highlights', labelBn: 'ব্র্যান্ড স্টোরি সেকশন' },
  TRUST_BADGES: { labelEn: 'Trust & Delivery Badges', labelBn: 'ট্রাস্ট ও ডেলিভারি ব্যাজ' },
  TESTIMONIALS: { labelEn: 'Customer Reviews & Commitments', labelBn: 'ক্রেতা রিভিউ সেকশন' },
  NEWSLETTER: { labelEn: 'Newsletter Signup', labelBn: 'নিউজলেটার সেকশন' },
  FOOTER: { labelEn: 'Storefront Footer', labelBn: 'স্টোরফ্রন্ট ফুটার' },
};

const LockedBadge: React.FC<{ lang: LanguageCode }> = ({ lang }) => (
  <span
    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
    data-testid="locked-by-super-admin-badge"
  >
    <Lock className="w-3 h-3 text-amber-600" />
    <span>{lang === 'bn' ? 'সুপার অ্যাডমিন দ্বারা লকড' : 'Locked by Super Admin'}</span>
  </span>
);

export const ResellerLandingPageTemplateStudio: React.FC<ResellerLandingPageTemplateStudioProps> = ({
  storeId,
  storeName,
  storeSlug,
  resellerId,
  resellerPlan = 'PRO',
  products = [],
  lang,
  onPublished,
  onPreviewStorefront,
}) => {
  const isBn = lang === 'bn';

  // Authorized published templates from Super Admin
  const authorizedTemplates = useMemo(
    () => getAuthorizedTemplatesForReseller(resellerPlan, resellerId),
    [resellerPlan, resellerId]
  );

  // Current tenant theme bundle
  const [themeBundle, setThemeBundle] = useState(() =>
    getResellerStoreTheme(storeId, resellerPlan, storeName)
  );
  const themeState = themeBundle.activeConfig;

  // Active editing draft inside Customizer
  const [draftConfig, setDraftConfig] = useState<ResellerStoreThemeConfig>(() =>
    JSON.parse(JSON.stringify(themeBundle.draftConfig || themeBundle.activeConfig))
  );

  // View Mode: 'gallery' (8 Templates Browser) | 'customizer' (Storefront Customization Editor)
  const [viewMode, setViewMode] = useState<'gallery' | 'customizer'>('gallery');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Templates');
  const [customizerSection, setCustomizerSection] = useState<
    'identity_colors' | 'header_hero' | 'sections_order' | 'products_campaigns' | 'footer_social'
  >('identity_colors');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Modals & Notifications
  const [previewModalTemplate, setPreviewModalTemplate] = useState<StoreTemplateRecord | null>(null);
  const [confirmSelectTemplate, setConfirmSelectTemplate] = useState<StoreTemplateRecord | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Active Master Template Metadata & Permissions
  const activeMasterTemplate = useMemo(
    () => getTemplateById(themeState.templateId) || authorizedTemplates[0],
    [themeState.templateId, authorizedTemplates]
  );

  const permissions: TemplateCustomizationPermissions = useMemo(
    () => ({
      ...DEFAULT_TEMPLATE_PERMISSIONS,
      ...(activeMasterTemplate?.customizationPermissions || {}),
    }),
    [activeMasterTemplate]
  );

  // Check if master template has a newer version than the tenant's currently applied version
  const hasNewerMasterVersion =
    activeMasterTemplate &&
    themeState.templateVersion &&
    activeMasterTemplate.version !== themeState.templateVersion;

  // Filtered Templates by Category Tab
  const filteredGalleryTemplates = useMemo(() => {
    if (categoryFilter === 'All Templates') return authorizedTemplates;
    return authorizedTemplates.filter(
      (t) =>
        t.primaryCategory === categoryFilter ||
        t.categories.some((c) => c.toLowerCase() === categoryFilter.toLowerCase())
    );
  }, [authorizedTemplates, categoryFilter]);

  // Fallback products if reseller store has 0 products yet
  const effectiveProducts = useMemo(() => {
    if (products && products.length > 0) return products;
    return [
      {
        id: 201,
        title: 'Handwoven Dhakai Jamdani Festive Saree',
        titleBn: 'হ্যান্ডওভেন ঢাকাই জামদানি ফেস্টিভ শাড়ি',
        category: 'Fashion',
        sellingPriceBdt: 3450,
        originalPriceBdt: 4200,
        imageUrl: STUDIO_VISUALS.jamdaniSaree,
      },
      {
        id: 202,
        title: 'Minimalist Titanium Chronograph Watch',
        titleBn: 'টাইটানিয়াম অটোমেটিক ওয়াটারপ্রুফ ওয়াচ',
        category: 'Watches',
        sellingPriceBdt: 8900,
        originalPriceBdt: 11500,
        imageUrl: STUDIO_VISUALS.smartChronographWatch,
      },
      {
        id: 203,
        title: 'Wireless Active Noise-Cancelling Earbuds Pro',
        titleBn: 'ওয়্যারলেস নয়েজ ক্যানসেলিং ইয়ারবাডস প্রো',
        category: 'Electronics',
        sellingPriceBdt: 2490,
        originalPriceBdt: 3200,
        imageUrl: STUDIO_VISUALS.wirelessHeadphones,
      },
      {
        id: 204,
        title: 'Natural Bio-Hydrating Botanical Glow Serum',
        titleBn: 'ন্যাচারাল বায়ো-হাইড্রেটিং গ্লো সেরাম ৫০ মিলি',
        category: 'Beauty',
        sellingPriceBdt: 890,
        originalPriceBdt: 1250,
        imageUrl: STUDIO_VISUALS.amberSkincareSerum,
      },
    ];
  }, [products]);

  // Confirm & Apply Template Selection (Non-destructive to previous templates' customizations)
  const handleConfirmTemplateSelection = (tmpl: StoreTemplateRecord) => {
    setConfirmSelectTemplate(null);
    setPreviewModalTemplate(null);
    const res = applyTemplateToResellerStore(storeId, tmpl.id, resellerPlan, draftConfig);
    if (!res.ok || !res.newConfig) {
      setFeedbackBanner(res.error || 'Could not select template.');
      return;
    }
    const nextBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
    setThemeBundle(nextBundle);
    setDraftConfig(JSON.parse(JSON.stringify(res.newConfig)));
    setViewMode('customizer');
    setFeedbackBanner(
      isBn
        ? `"${tmpl.nameBn}" টেমপ্লেটটি নির্বাচন করা হয়েছে। এখন আপনার স্টোর অনুযায়ী কাস্টমাইজ করুন এবং পাবলিশ করুন।`
        : `Selected "${tmpl.name}". Your store products and previous template settings are safely preserved. Customize and publish when ready.`
    );
  };

  // Save Draft
  const handleSaveDraft = () => {
    saveResellerDraftTheme(storeId, draftConfig);
    const updatedBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
    setThemeBundle(updatedBundle);
    setDraftConfig(JSON.parse(JSON.stringify(updatedBundle.draftConfig)));
    setFeedbackBanner(
      isBn
        ? 'ড্রাফট সফলভাবে সংরক্ষিত হয়েছে। লাইভ স্টোরফ্রন্টে দেখাতে "Publish Changes" ক্লিক করুন।'
        : 'Draft saved! Click "Publish Changes" when you are ready to update your live storefront.'
    );
  };

  // Publish Changes to Live Storefront
  const handlePublishChanges = () => {
    saveResellerDraftTheme(storeId, draftConfig);
    const pubRes = publishResellerStoreTheme(storeId, draftConfig, `Published ${activeMasterTemplate?.name || 'Template'} customization`);
    const updatedBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
    setThemeBundle(updatedBundle);
    setDraftConfig(JSON.parse(JSON.stringify(updatedBundle.activeConfig)));
    setFeedbackBanner(
      isBn
        ? 'অভিনন্দন! আপনার ল্যান্ডিং পেজ টেমপ্লেট এবং কাস্টমাইজেশন লাইভ স্টোরফ্রন্টে পাবলিশ হয়েছে।'
        : 'Published! Your customized landing page template is now live on your storefront.'
    );
    if (onPublished && pubRes.config) onPublished(pubRes.config);
  };

  // Reset to Template Defaults
  const handleConfirmReset = () => {
    const resetConfig = resetResellerThemeToDefaults(storeId, draftConfig.templateId || themeState.templateId, storeName);
    const updatedBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
    setThemeBundle(updatedBundle);
    setDraftConfig(JSON.parse(JSON.stringify(resetConfig)));
    setConfirmResetOpen(false);
    setFeedbackBanner(
      isBn
        ? 'টেমপ্লেটটি ডিফল্ট ডিজাইনে রিসেট করা হয়েছে।'
        : 'Storefront customization reset to the master template defaults.'
    );
  };

  // Upgrade to latest master template version
  const handleUpgradeTemplateVersion = () => {
    const res = upgradeResellerTemplateVersion(storeId, themeState.templateId);
    if (res.ok && res.upgradedConfig) {
      const updatedBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
      setThemeBundle(updatedBundle);
      setDraftConfig(JSON.parse(JSON.stringify(res.upgradedConfig)));
      setFeedbackBanner(
        isBn
          ? `টেমপ্লেট ভার্সন v${res.upgradedConfig.templateVersion}-এ আপগ্রেড করা হয়েছে।`
          : `Upgraded to template v${res.upgradedConfig.templateVersion} while preserving your store customizations.`
      );
    }
  };

  // Restore from tenant version history
  const handleRestoreVersion = (versionLabel: string) => {
    const restored = restoreResellerThemeVersion(storeId, versionLabel);
    if (restored.ok && restored.config) {
      const updatedBundle = getResellerStoreTheme(storeId, resellerPlan, storeName);
      setThemeBundle(updatedBundle);
      setDraftConfig(JSON.parse(JSON.stringify(restored.config)));
      setHistoryModalOpen(false);
      setFeedbackBanner(
        isBn ? 'পূর্ববর্তী ভার্সন সফলভাবে পুনরুদ্ধার করা হয়েছে।' : 'Restored previous customization snapshot into live storefront.'
      );
    }
  };

  // Move section up/down
  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    if (!permissions.allowSectionReorder) return;
    setDraftConfig((prev: ResellerStoreThemeConfig) => {
      const next = JSON.parse(JSON.stringify(prev)) as ResellerStoreThemeConfig;
      const order = [...(next.sections.order || [])];
      const target = idx + dir;
      if (target < 0 || target >= order.length) return prev;
      const tmp = order[idx];
      order[idx] = order[target];
      order[target] = tmp;
      next.sections.order = order;
      return next;
    });
  };

  return (
    <div className="space-y-6" data-testid="reseller-landing-page-template-studio">
      {/* Top Studio Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                {isBn ? 'স্টোর ডিজাইন → ল্যান্ডিং পেজ টেমপ্লেট' : 'Store Design → Landing Page Templates'}
              </span>
              <span className="text-xs font-mono text-slate-500">
                Active: <strong>{activeMasterTemplate?.name}</strong> (v{themeState.templateVersion})
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {isBn
                ? 'ল্যান্ডিং পেজ টেমপ্লেট গ্যালারি ও স্টোর কাস্টমাইজার'
                : 'Landing Page Templates & Storefront Customizer'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isBn
                ? 'আপনার স্টোরের জন্য প্রফেশনাল ল্যান্ডিং পেজ টেমপ্লেট নির্বাচন করুন, কালার, ফন্ট ও ব্যানার কাস্টমাইজ করুন এবং লাইভ প্রিভিউ দেখে পাবলিশ করুন।'
                : 'Choose from 8 professionally architected landing page templates, customize your brand colors, hero banners, and sections, and publish to your live storefront.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                data-testid="reseller-template-gallery-tab"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'gallery' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isBn ? 'টেমপ্লেট গ্যালারি' : 'Templates Gallery'} ({authorizedTemplates.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('customizer')}
                data-testid="reseller-template-customizer-tab"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'customizer' ? 'bg-purple-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{isBn ? 'টেমপ্লেট কাস্টমাইজ করুন' : 'Customize Active Template'}</span>
              </button>
            </div>

            {onPreviewStorefront && (
              <button
                type="button"
                onClick={onPreviewStorefront}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isBn ? 'লাইভ স্টোর দেখুন' : 'Visit Storefront'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Optional Master Version Upgrade Notice */}
        {hasNewerMasterVersion && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3 text-xs text-indigo-950">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                A newer version (<strong>v{activeMasterTemplate.version}</strong>) of{' '}
                <strong>{activeMasterTemplate.name}</strong> is available from Super Admin. Your current store is on v
                {themeState.templateVersion}.
              </span>
            </div>
            <button
              type="button"
              onClick={handleUpgradeTemplateVersion}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              Upgrade While Keeping Customizations
            </button>
          </div>
        )}

        {/* Feedback Banner */}
        {feedbackBanner && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* =========================================================================
          VIEW 1: RESELLER LANDING PAGE TEMPLATES GALLERY
      ========================================================================= */}
      {viewMode === 'gallery' && (
        <div className="space-y-5" data-testid="reseller-templates-gallery-grid">
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              'All Templates',
              'Fashion',
              'Electronics',
              'General Store',
              'Premium',
              'Promotional',
            ].map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  data-testid={`reseller-template-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* 8+ Authorized Template Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredGalleryTemplates.map((tmpl) => {
              const isCurrentActive = draftConfig.templateId === tmpl.id || themeState.templateId === tmpl.id;
              const hasSavedCustomConfig = Boolean(themeBundle.savedByTemplateId?.[tmpl.id]);

              return (
                <div
                  key={tmpl.id}
                  data-testid={`reseller-template-card-${tmpl.id}`}
                  className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                    isCurrentActive
                      ? 'border-purple-600 ring-2 ring-purple-100 shadow-md'
                      : 'border-slate-200 hover:border-purple-300 shadow-2xs'
                  }`}
                >
                  <div>
                    {/* Miniature Layout Wireframe */}
                    <div className="relative">
                      <TemplateArchitectureMiniature template={tmpl} className="h-40" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/85 text-white">
                          {tmpl.primaryCategory || tmpl.categories[0]}
                        </span>
                      </div>
                      {isCurrentActive && (
                        <div className="absolute top-2.5 right-2.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white shadow-xs">
                            <Check className="w-3 h-3" />
                            <span>{isBn ? 'সক্রিয় টেমপ্লেট' : 'Active Template'}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Template Info */}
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

                      <div className="pt-1 flex flex-wrap gap-1">
                        {tmpl.categories.slice(0, 3).map((cat, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>

                      {hasSavedCustomConfig && !isCurrentActive && (
                        <div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                          ✓ Saved customization ready to restore
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Buttons */}
                  <div className="p-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => setPreviewModalTemplate(tmpl)}
                      data-testid={`reseller-preview-template-${tmpl.id}`}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
                    </button>

                    {isCurrentActive ? (
                      <button
                        type="button"
                        onClick={() => setViewMode('customizer')}
                        data-testid={`reseller-customize-active-${tmpl.id}`}
                        className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>Open Template</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConfirmTemplateSelection(tmpl)}
                        data-testid={`reseller-select-template-${tmpl.id}`}
                        className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Template</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: RESELLER STOREFRONT TEMPLATE CUSTOMIZATION EDITOR
      ========================================================================= */}
      {viewMode === 'customizer' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm" data-testid="reseller-template-customizer-editor">
          {/* Top Customizer Action Bar */}
          <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                ← {isBn ? 'টেমপ্লেট পরিবর্তন' : 'Change Template'}
              </button>
              <div>
                <div className="text-xs font-bold flex items-center gap-2">
                  <span>{isBn ? activeMasterTemplate.nameBn : activeMasterTemplate.name}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    v{themeState.templateVersion}
                  </span>
                </div>
              </div>
            </div>

            {/* Viewport Switcher */}
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
              {(['desktop', 'tablet', 'mobile'] as const).map((dev) => (
                <button
                  key={dev}
                  type="button"
                  onClick={() => setPreviewDevice(dev)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize flex items-center gap-1 cursor-pointer ${
                    previewDevice === dev ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {dev === 'desktop' && <Monitor className="w-3 h-3" />}
                  {dev === 'tablet' && <Tablet className="w-3 h-3" />}
                  {dev === 'mobile' && <Smartphone className="w-3 h-3" />}
                  <span>{dev}</span>
                </button>
              ))}
            </div>

            {/* Right Save / Publish / Rollback / Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHistoryModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>{isBn ? 'হিস্ট্রি' : 'History'} ({themeBundle.versionHistory?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-200 text-xs font-semibold border border-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isBn ? 'রিসেট' : 'Reset'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                data-testid="reseller-save-template-draft-btn"
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600 cursor-pointer"
              >
                {isBn ? 'ড্রাফট সেভ' : 'Save Draft'}
              </button>

              <button
                type="button"
                onClick={handlePublishChanges}
                data-testid="reseller-publish-template-btn"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {isBn ? 'পাবলিশ করুন' : 'Publish Changes'}
              </button>
            </div>
          </div>

          {/* Split Customizer Workspace: Left Controls + Right Live Storefront Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[740px]">
            {/* Left Customization Controls (Permission-Aware) */}
            <div className="lg:col-span-4 border-r border-slate-200 bg-white flex flex-col">
              {/* Section Tabs */}
              <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50 text-[10px] font-bold">
                {[
                  { id: 'identity_colors', label: isBn ? 'ব্র্যান্ড ও রঙ' : 'Brand' },
                  { id: 'header_hero', label: isBn ? 'হিরো ব্যানার' : 'Hero' },
                  { id: 'sections_order', label: isBn ? 'সেকশনস' : 'Sections' },
                  { id: 'products_campaigns', label: isBn ? 'প্রোডাক্ট ও ডিল' : 'Catalog' },
                  { id: 'footer_social', label: isBn ? 'ফুটার' : 'Footer' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCustomizerSection(tab.id as any)}
                    data-testid={`reseller-customizer-tab-${tab.id}`}
                    className={`py-2.5 text-center border-b-2 transition cursor-pointer ${
                      customizerSection === tab.id
                        ? 'border-purple-600 text-purple-700 bg-white'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-5 text-xs">
                {/* 1. BRAND IDENTITY, COLORS & TYPOGRAPHY */}
                {customizerSection === 'identity_colors' && (
                  <div className="space-y-5">
                    {/* Store Name */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'স্টোরের নাম' : 'Storefront Name'}
                        </label>
                        {!permissions.allowStoreNameEdit && <LockedBadge lang={lang} />}
                      </div>
                      <input
                        type="text"
                        disabled={!permissions.allowStoreNameEdit}
                        value={draftConfig.branding.storeName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            branding: { ...prev.branding, storeName: val },
                          }));
                        }}
                        data-testid="reseller-input-store-name"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>

                    {/* Store Logo URL */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'স্টোর লোগো URL' : 'Store Logo URL'}
                        </label>
                        {!permissions.allowLogoEdit && <LockedBadge lang={lang} />}
                      </div>
                      <input
                        type="text"
                        disabled={!permissions.allowLogoEdit}
                        value={draftConfig.branding.logoUrl || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            branding: { ...prev.branding, logoUrl: val },
                          }));
                        }}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>

                    {/* Brand Colors */}
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'ব্র্যান্ড কালার প্যালেট' : 'Brand Color Palette'}
                        </label>
                        {!permissions.allowBrandColorsEdit && <LockedBadge lang={lang} />}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(
                          [
                            ['primary', 'Primary Brand'],
                            ['secondary', 'Secondary'],
                            ['accent', 'Accent / CTA'],
                            ['background', 'Background'],
                          ] as const
                        ).map(([colorKey, label]) => (
                          <div key={colorKey} className="p-2 rounded-xl border border-slate-200 bg-slate-50/50">
                            <span className="text-[10px] font-semibold text-slate-500 block mb-1">{label}</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                disabled={!permissions.allowBrandColorsEdit}
                                value={draftConfig.colors[colorKey]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                                    ...prev,
                                    colors: { ...prev.colors, [colorKey]: val },
                                  }));
                                }}
                                data-testid={`reseller-color-${colorKey}`}
                                className="w-6 h-6 rounded border border-slate-300 cursor-pointer disabled:opacity-40"
                              />
                              <input
                                type="text"
                                disabled={!permissions.allowBrandColorsEdit}
                                value={draftConfig.colors[colorKey]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                                    ...prev,
                                    colors: { ...prev.colors, [colorKey]: val },
                                  }));
                                }}
                                className="w-full font-mono text-[11px] bg-white border border-slate-200 rounded px-1.5 py-0.5 disabled:bg-slate-100"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Typography */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'টাইপোগ্রাফি এবং ফন্ট' : 'Typography Pairing'}
                        </label>
                        {!permissions.allowTypographyEdit && <LockedBadge lang={lang} />}
                      </div>
                      <select
                        disabled={!permissions.allowTypographyEdit}
                        value={draftConfig.typography.fontPresetId}
                        onChange={(e) => {
                          const preset = CONTROLLED_FONT_PRESETS.find((f) => f.id === e.target.value);
                          if (preset) {
                            setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                              ...prev,
                              typography: {
                                ...prev.typography,
                                fontPresetId: preset.id,
                                fontFamily: preset.family,
                                headingFont: preset.family,
                              },
                            }));
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-100"
                      >
                        {CONTROLLED_FONT_PRESETS.map((fp) => (
                          <option key={fp.id} value={fp.id}>
                            {fp.name} ({fp.category})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* 2. HEADER & HERO BANNER */}
                {customizerSection === 'header_hero' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'অ্যানাউন্সমেন্ট বার টেক্সট' : 'Announcement Ribbon Text'}
                        </label>
                        {!permissions.allowHeaderLayoutEdit && <LockedBadge lang={lang} />}
                      </div>
                      <input
                        type="text"
                        disabled={!permissions.allowHeaderLayoutEdit}
                        value={draftConfig.header.announcementText || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            header: { ...prev.header, announcementText: val },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900">
                          {isBn ? 'হিরো ব্যানার কনটেন্ট' : 'Hero Banner Content'}
                        </label>
                        {!permissions.allowHeroContentEdit && <LockedBadge lang={lang} />}
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Hero Headline</label>
                        <input
                          type="text"
                          disabled={!permissions.allowHeroContentEdit}
                          value={draftConfig.hero.headline}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                              ...prev,
                              hero: { ...prev.hero, headline: val },
                            }));
                          }}
                          data-testid="reseller-input-hero-headline"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Subheadline</label>
                        <textarea
                          rows={2}
                          disabled={!permissions.allowHeroContentEdit}
                          value={draftConfig.hero.subheadline}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                              ...prev,
                              hero: { ...prev.hero, subheadline: val },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">CTA Button Text</label>
                        <input
                          type="text"
                          disabled={!permissions.allowHeroContentEdit}
                          value={draftConfig.hero.ctaText}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                              ...prev,
                              hero: { ...prev.hero, ctaText: val },
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. HOMEPAGE SECTIONS VISIBILITY & REORDERING */}
                {customizerSection === 'sections_order' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900">
                        {isBn ? 'হোমপেজ সেকশন এবং ক্রম' : 'Homepage Sections & Order'}
                      </label>
                      {(!permissions.allowHomepageSectionsEdit || !permissions.allowSectionReorder) && (
                        <LockedBadge lang={lang} />
                      )}
                    </div>

                    <div className="space-y-2">
                      {(draftConfig.sections.order || []).map((secKey: string, idx: number) => {
                        const visible = draftConfig.sections.visibility?.[secKey] ?? true;
                        const labelInfo = SECTION_LABELS[secKey] || { labelEn: secKey, labelBn: secKey };

                        return (
                          <div
                            key={`${secKey}-${idx}`}
                            className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50"
                          >
                            <span className="font-semibold text-slate-800 truncate">
                              {idx + 1}. {isBn ? labelInfo.labelBn : labelInfo.labelEn}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={!permissions.allowSectionReorder || idx === 0}
                                onClick={() => handleMoveSection(idx, -1)}
                                className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  !permissions.allowSectionReorder ||
                                  idx === (draftConfig.sections.order || []).length - 1
                                }
                                onClick={() => handleMoveSection(idx, 1)}
                                className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!permissions.allowHomepageSectionsEdit}
                                onClick={() => {
                                  setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                                    ...prev,
                                    sections: {
                                      ...prev.sections,
                                      visibility: {
                                        ...prev.sections.visibility,
                                        [secKey]: !visible,
                                      },
                                    },
                                  }));
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer disabled:opacity-45 ${
                                  visible
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {visible ? 'Visible' : 'Hidden'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. PRODUCT CARDS & CAMPAIGNS */}
                {customizerSection === 'products_campaigns' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900">
                        {isBn ? 'প্রোডাক্ট কার্ড ও গ্রিড' : 'Product Card Display'}
                      </label>
                      {!permissions.allowProductCardStyleEdit && <LockedBadge lang={lang} />}
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Desktop Columns</label>
                      <select
                        disabled={!permissions.allowProductCardStyleEdit}
                        value={draftConfig.productGrid.columnsDesktop}
                        onChange={(e) => {
                          const cols = Number(e.target.value);
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            productGrid: { ...prev.productGrid, columnsDesktop: cols },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white disabled:bg-slate-100"
                      >
                        <option value={3}>3 Columns per Row</option>
                        <option value={4}>4 Columns per Row</option>
                        <option value={5}>5 Columns per Row</option>
                      </select>
                    </div>

                    <label className="flex items-center justify-between py-1 cursor-pointer">
                      <span>Show Real Discount Savings Badge</span>
                      <input
                        type="checkbox"
                        disabled={!permissions.allowProductCardStyleEdit}
                        checked={draftConfig.productGrid.showDiscountBadge}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            productGrid: { ...prev.productGrid, showDiscountBadge: checked },
                          }));
                        }}
                      />
                    </label>

                    <label className="flex items-center justify-between py-1 cursor-pointer">
                      <span>Enable Quick-View Popup</span>
                      <input
                        type="checkbox"
                        disabled={!permissions.allowProductCardStyleEdit}
                        checked={draftConfig.productGrid.showQuickAdd}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            productGrid: { ...prev.productGrid, showQuickAdd: checked },
                          }));
                        }}
                      />
                    </label>
                  </div>
                )}

                {/* 5. FOOTER & SOCIAL LINKS */}
                {customizerSection === 'footer_social' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900">
                        {isBn ? 'ফুটার ও কন্টাক্ট তথ্য' : 'Footer & Contact Details'}
                      </label>
                      {!permissions.allowFooterLayoutEdit && <LockedBadge lang={lang} />}
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Store Tagline</label>
                      <input
                        type="text"
                        disabled={!permissions.allowFooterLayoutEdit}
                        value={draftConfig.branding.tagline || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            branding: { ...prev.branding, tagline: val },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Support Phone</label>
                      <input
                        type="text"
                        disabled={!permissions.allowFooterLayoutEdit}
                        value={draftConfig.socialLinks.phone || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            socialLinks: { ...prev.socialLinks, phone: val },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Support Email</label>
                      <input
                        type="text"
                        disabled={!permissions.allowFooterLayoutEdit}
                        value={draftConfig.socialLinks.email || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftConfig((prev: ResellerStoreThemeConfig) => ({
                            ...prev,
                            socialLinks: { ...prev.socialLinks, email: val },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Live Interactive Storefront Preview */}
            <div className="lg:col-span-8 bg-slate-900/95 p-4 flex flex-col items-center justify-start overflow-x-auto">
              <div
                className={`bg-white rounded-xl overflow-hidden shadow-2xl border border-slate-700 transition-all duration-300 flex flex-col ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] max-h-[700px]'
                    : previewDevice === 'tablet'
                    ? 'w-[680px] max-h-[700px]'
                    : 'w-full max-h-[700px]'
                }`}
              >
                <div className="bg-slate-100 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <span className="font-mono text-[10px]">
                    https://zavoraexpress.com/store/{storeSlug || storeId} ({previewDevice})
                  </span>
                  <span className="font-mono text-[10px] font-bold text-purple-700">
                    LIVE DRAFT PREVIEW
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <StorefrontTemplateEngine
                    config={draftConfig}
                    products={effectiveProducts}
                    lang={lang}
                    isPreview={true}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Template Preview Modal (From Gallery) */}
      {previewModalTemplate && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm">
                  {isBn ? previewModalTemplate.nameBn : previewModalTemplate.name} — Live Storefront Preview
                </h3>
                <p className="text-[11px] text-slate-400">
                  Previewing with your store products ({effectiveProducts.length} items)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-800 p-0.5 rounded-lg">
                  {(['desktop', 'mobile'] as const).map((dev) => (
                    <button
                      key={dev}
                      type="button"
                      onClick={() => setPreviewDevice(dev)}
                      className={`px-2.5 py-1 rounded text-xs font-bold capitalize cursor-pointer ${
                        previewDevice === dev ? 'bg-purple-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      {dev}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleConfirmTemplateSelection(previewModalTemplate)}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'এই টেমপ্লেটটি ব্যবহার করুন' : 'Select & Customize Template'}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-900 p-4 block">
              <div
                className={`bg-white mx-auto h-fit rounded-xl shadow-xl ${
                  previewDevice === 'mobile' ? 'w-[390px]' : 'w-full'
                }`}
              >
                <StorefrontTemplateEngine
                  config={{
                    ...previewModalTemplate.defaultSettings,
                    branding: {
                      ...previewModalTemplate.defaultSettings.branding,
                      storeName: storeName || previewModalTemplate.defaultSettings.branding.storeName,
                    },
                  }}
                  products={effectiveProducts}
                  lang={lang}
                  isPreview={true}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Template Selection Modal */}
      {confirmSelectTemplate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              {isBn
                ? `"${confirmSelectTemplate.nameBn}" টেমপ্লেটটি সক্রিয় করবেন?`
                : `Switch Storefront to "${confirmSelectTemplate.name}"?`}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your existing products, categories, orders, and store information will remain 100% intact. Your previous template's customization settings are also safely saved in case you switch back later.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSelectTemplate(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmTemplateSelection(confirmSelectTemplate)}
                data-testid="confirm-select-template-btn"
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm & Open Customizer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset to Template Defaults Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Reset to Template Defaults?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will reset your draft colors, fonts, and layout settings back to the default design of{' '}
              <strong>{activeMasterTemplate.name}</strong>. Your store products and orders will not be affected.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                data-testid="confirm-reset-template-btn"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tenant Version History / Rollback Modal */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Storefront Customization History
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(!themeBundle.versionHistory || themeBundle.versionHistory.length === 0) ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No published snapshots yet. Click "Publish Changes" to record a version snapshot.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {themeBundle.versionHistory.map((item, idx) => (
                  <div
                    key={`${item.version}-${idx}`}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 bg-slate-50"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800">{item.notes || item.version}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {item.version} • {new Date(item.publishedAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(item.version)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
