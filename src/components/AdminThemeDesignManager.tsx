import React, { useState, useMemo, useRef } from 'react';
import {
  Layers,
  Palette,
  Eye,
  Plus,
  CheckCircle2,
  Clock,
  Shield,
  Filter,
  Search,
  Edit3,
  Archive,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Smartphone,
  Tablet,
  Monitor,
  Check,
  X,
  FileText,
  Sliders,
  ChevronRight,
  Copy,
  Upload,
  Download,
  Undo2,
  Redo2,
  ArrowUp,
  ArrowDown,
  Trash2,
  Lock,
  Unlock,
  Layout,
  Type,
  Code,
  History,
  HardDrive,
  Link as LinkIcon,
  Globe,
  FolderOpen,
  FileCheck,
} from 'lucide-react';
import {
  StoreTemplateRecord,
  ResellerStoreThemeConfig,
  TemplateCustomizationPermissions,
  TemplateAvailability,
  DEFAULT_TEMPLATE_PERMISSIONS,
  getMasterTemplates,
  createMasterTemplate,
  updateMasterTemplate,
  toggleMasterTemplatePublish,
  archiveMasterTemplate,
  duplicateMasterTemplate,
  importMasterTemplateJson,
  restoreMasterTemplateVersion,
  calculateTemplateUsageStats,
  CONTROLLED_FONT_PRESETS,
  ResellerPlanTier,
} from '../utils/themeTemplates';
import {
  STUDIO_SECTIONS_META,
  loadLocalGlobalDesignLibrary,
  saveLocalGlobalDesignLibrary,
  updateGlobalDesignOption,
  computeDesignOptionUsageStats,
  ALL_PLANS_LIST,
  DesignOptionItem,
  StudioSectionKey,
  HeaderStyleId,
  HeaderStyleLayoutConfig,
  sanitizeHeaderStyleLayoutConfig,
  NavigationStyleId,
  NavigationStyleLayoutConfig,
  sanitizeNavigationStyleLayoutConfig,
  getDefaultNavigationStyleLayoutConfig,
  NavItemKey,
  NavItemPlacement,
  NavThemeVariant,
  NavActiveStyle,
  MobileNavMode,
  ActionItemPlacement,
  AnnouncementContactType,
  FooterStyleId,
  FooterStyleLayoutConfig,
  sanitizeFooterStyleLayoutConfig,
  getDefaultFooterStyleLayoutConfig,
  CheckoutPageStyleId,
  CheckoutPageStyleLayoutConfig,
  sanitizeCheckoutPageStyleLayoutConfig,
  getDefaultCheckoutPageStyleLayoutConfig,
  ThankYouPageStyleId,
  ThankYouPageStyleLayoutConfig,
  sanitizeThankYouPageStyleLayoutConfig,
  getDefaultThankYouPageStyleLayoutConfig,
  TrackOrderPageStyleId,
  TrackOrderPageStyleLayoutConfig,
  sanitizeTrackOrderPageStyleLayoutConfig,
  getDefaultTrackOrderPageStyleLayoutConfig,
  HeroCustomizationConfig,
} from '../utils/themeDesignStudio';
import {
  DesignOptionMiniPreview,
  InteractiveHeaderStylePreview,
  InteractiveNavigationStylePreview,
  InteractiveFooterStylePreview,
  InteractiveCheckoutStylePreview,
  InteractiveThankYouStylePreview,
  InteractiveTrackOrderStylePreview,
} from './StorefrontDynamicRenderer';
import { LanguageCode } from '../utils/businessRules';
import { StorefrontTemplateEngine } from './storefront-templates/StorefrontTemplateEngine';
import { TemplateArchitectureMiniature } from './storefront-templates/TemplateArchitectureMiniature';
import { STUDIO_VISUALS } from '../utils/productVisuals';
import { ProductCardStyleSection } from './ProductCardStyleSection';

interface AdminThemeDesignManagerProps {
  lang: LanguageCode;
  allStores?: Array<{ id: string; name: string; themeTemplateId?: string }>;
  mode?: 'LANDING_PAGE_TEMPLATES' | 'THEME_DESIGN';
}

const SECTION_LABELS: Record<string, { labelEn: string; labelBn: string }> = {
  ANNOUNCEMENT_BAR: { labelEn: 'Announcement Ribbon', labelBn: 'অ্যানাউন্সমেন্ট বার' },
  HEADER: { labelEn: 'Navigation Header', labelBn: 'নেভিগেশন হেডার' },
  HERO: { labelEn: 'Hero Showcase Banner', labelBn: 'হিরো ব্যানার' },
  CATEGORIES: { labelEn: 'Category Navigation', labelBn: 'ক্যাটাগরি নেভিগেশন' },
  CAMPAIGN_BANNERS: { labelEn: 'Promotional Campaign Banners', labelBn: 'ক্যাম্পেইন ব্যানার' },
  FEATURED_PRODUCTS: { labelEn: 'Featured Product Catalog', labelBn: 'ফিচার্ড প্রোডাক্ট গ্রিড' },
  BRAND_STORY: { labelEn: 'Brand Story & Highlights', labelBn: 'ব্র্যান্ড স্টোরি ও হাইলাইটস' },
  TRUST_BADGES: { labelEn: 'Trust & Delivery Badges', labelBn: 'ট্রাস্ট ও ডেলিভারি ব্যাজ' },
  TESTIMONIALS: { labelEn: 'Verified Buyer Commitments', labelBn: 'ক্রেতা রিভিউ সেকশন' },
  NEWSLETTER: { labelEn: 'Newsletter Subscription', labelBn: 'নিউজলেটার সেকশন' },
  FOOTER: { labelEn: 'Storefront Footer', labelBn: 'স্টোরফ্রন্ট ফুটার' },
};

const PERMISSION_KEYS: Array<{
  key: keyof TemplateCustomizationPermissions;
  labelEn: string;
  descEn: string;
}> = [
  { key: 'allowLogoEdit', labelEn: 'Store Logo Upload', descEn: 'Allow reseller to change store logo in header/footer' },
  { key: 'allowStoreNameEdit', labelEn: 'Store Name & Tagline', descEn: 'Allow reseller to edit storefront title and tagline' },
  { key: 'allowBrandColorsEdit', labelEn: 'Brand Color Palette', descEn: 'Allow reseller to customize primary, secondary, and accent colors' },
  { key: 'allowTypographyEdit', labelEn: 'Typography & Font Pairing', descEn: 'Allow reseller to switch heading/body fonts and scale' },
  { key: 'allowHeaderLayoutEdit', labelEn: 'Header & Announcement Bar', descEn: 'Allow reseller to toggle sticky header, search, and ribbon text' },
  { key: 'allowHeroContentEdit', labelEn: 'Hero Banner Content & CTA', descEn: 'Allow reseller to edit hero headline, subheadline, image, and buttons' },
  { key: 'allowHomepageSectionsEdit', labelEn: 'Show / Hide Homepage Sections', descEn: 'Allow reseller to toggle visibility of landing page sections' },
  { key: 'allowSectionReorder', labelEn: 'Reorder Homepage Sections', descEn: 'Allow reseller to change vertical sequence of sections' },
  { key: 'allowProductCardStyleEdit', labelEn: 'Product Card & Grid Columns', descEn: 'Allow reseller to change grid columns, badges, and quick view' },
  { key: 'allowFooterLayoutEdit', labelEn: 'Footer Content & Social Links', descEn: 'Allow reseller to edit footer contact info, copyright, and social links' },
];

export const AdminThemeDesignManager: React.FC<AdminThemeDesignManagerProps> = ({
  lang,
  allStores = [],
  mode = 'LANDING_PAGE_TEMPLATES',
}) => {
  const [templates, setTemplates] = useState<StoreTemplateRecord[]>(() => getMasterTemplates());
  const [studioOptions, setStudioOptions] = useState<DesignOptionItem[]>(
    () => loadLocalGlobalDesignLibrary().options
  );
  const [studioSectionFilter, setStudioSectionFilter] = useState<'ALL' | Exclude<StudioSectionKey, 'info'>>('ALL');
  const [editingStudioOption, setEditingStudioOption] = useState<DesignOptionItem | null>(null);
  const [editOptName, setEditOptName] = useState('');
  const [editOptNameBn, setEditOptNameBn] = useState('');
  const [editOptDesc, setEditOptDesc] = useState('');
  const [editOptVersion, setEditOptVersion] = useState('');
  const [editOptNote, setEditOptNote] = useState('');
  const [editOptHeaderConfig, setEditOptHeaderConfig] = useState<HeaderStyleLayoutConfig>(() =>
    sanitizeHeaderStyleLayoutConfig(null, 'header_announcement_classic')
  );
  const [editOptNavConfig, setEditOptNavConfig] = useState<NavigationStyleLayoutConfig>(() =>
    getDefaultNavigationStyleLayoutConfig('nav_daraz')
  );
  const [editOptFooterConfig, setEditOptFooterConfig] = useState<FooterStyleLayoutConfig>(() =>
    getDefaultFooterStyleLayoutConfig('footer_multi_column')
  );
  const [editOptCheckoutConfig, setEditOptCheckoutConfig] = useState<CheckoutPageStyleLayoutConfig>(() =>
    getDefaultCheckoutPageStyleLayoutConfig('checkout_one_page_cod')
  );
  const [editOptThankYouConfig, setEditOptThankYouConfig] = useState<ThankYouPageStyleLayoutConfig>(() =>
    getDefaultThankYouPageStyleLayoutConfig('thank_you_order_receipt_card')
  );
  const [editOptTrackOrderConfig, setEditOptTrackOrderConfig] = useState<TrackOrderPageStyleLayoutConfig>(() =>
    getDefaultTrackOrderPageStyleLayoutConfig('track_order_live_stepper')
  );
  const [editOptHeroConfig, setEditOptHeroConfig] = useState<HeroCustomizationConfig>(() => ({
    heading: 'প্রিমিয়াম ফ্যাশন ও লাইফস্টাইল কালেকশন',
    subtitle: 'সারা বাংলাদেশে দ্রুত ক্যাশ অন ডেলিভারি এবং সহজ রিটার্ন সুবিধা।',
    ctaLabel: 'এখনই শপিং করুন',
    ctaDestination: '/products',
    imageUrl: '',
    backgroundStyle: 'gradient',
    textAlignment: 'center',
    slides: [],
  }));

  const [headerPreviewViewport, setHeaderPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [navPreviewViewport, setNavPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [footerPreviewViewport, setFooterPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [checkoutPreviewViewport, setCheckoutPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [thankYouPreviewViewport, setThankYouPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [trackOrderPreviewViewport, setTrackOrderPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [heroPreviewViewport, setHeroPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  // Add new section design option state for Theme & Design Studio
  const [addOptionModalOpen, setAddOptionModalOpen] = useState(false);
  const [newOptSection, setNewOptSection] = useState<Exclude<StudioSectionKey, 'info'>>('header');
  const [newOptName, setNewOptName] = useState('');
  const [newOptNameBn, setNewOptNameBn] = useState('');
  const [newOptDesc, setNewOptDesc] = useState('');
  const [newOptDescBn, setNewOptDescBn] = useState('');
  const [newOptAllowedPlans, setNewOptAllowedPlans] = useState<ResellerPlanTier[]>([
    'FREE',
    'STARTER',
    'PRO',
    'ENTERPRISE',
  ]);

  // Distinct tab state: 'library' for Landing Page Templates and 'studio_options' for Theme & Design Templates
  const [activeTab, setActiveTab] = useState<
    | 'library'
    | 'visual_editor'
    | 'create_template'
    | 'all_templates'
    | 'published'
    | 'drafts'
    | 'usage'
    | 'preview'
    | 'template_settings'
    | 'studio_options'
    | 'studio_defaults'
    | 'studio_colors'
    | 'studio_order_pages'
  >(() => (mode === 'THEME_DESIGN' ? 'studio_options' : 'library'));

  React.useEffect(() => {
    if (mode === 'THEME_DESIGN') {
      setActiveTab('studio_options');
    } else {
      setActiveTab('library');
    }
  }, [mode]);

  // Search, Filter & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'usage' | 'version'>('updated');

  // Selected Template for Visual Editor / Preview / Settings
  const [selectedTemplate, setSelectedTemplate] = useState<StoreTemplateRecord>(() => templates[0]);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Visual Editor State (with Undo/Redo Stack)
  const [editorLeftTab, setEditorLeftTab] = useState<'sections' | 'pages' | 'layers' | 'components'>('sections');
  const [editorRightTab, setEditorRightTab] = useState<'global' | 'header_hero' | 'cards_campaigns' | 'footer' | 'permissions'>('global');
  const [editorPageContext, setEditorPageContext] = useState<'landing' | 'catalog' | 'product' | 'cart'>('landing');
  const [editorCustomization, setEditorCustomization] = useState<ResellerStoreThemeConfig>(
    () => JSON.parse(JSON.stringify(templates[0].defaultSettings))
  );
  const [editorPermissions, setEditorPermissions] = useState<TemplateCustomizationPermissions>(
    () => ({ ...DEFAULT_TEMPLATE_PERMISSIONS, ...(templates[0].customizationPermissions || {}) })
  );
  const [editorAllowedPlans, setEditorAllowedPlans] = useState<ResellerPlanTier[]>(
    () => [...templates[0].allowedPlans]
  );
  const [editorAvailability, setEditorAvailability] = useState<TemplateAvailability>(
    () => templates[0].availability || 'ALL_RESELLERS'
  );
  const [historyStack, setHistoryStack] = useState<ResellerStoreThemeConfig[]>([]);
  const [redoStack, setRedoStack] = useState<ResellerStoreThemeConfig[]>([]);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);
  const [newSectionKeyToAdd, setNewSectionKeyToAdd] = useState<string>('CAMPAIGN_BANNERS');

  // Creation Form State (4 Modes: Starter Layout, Blank, Duplicate, Import JSON)
  const [createMode, setCreateMode] = useState<'starter' | 'blank' | 'duplicate' | 'import_json'>('starter');
  const [createBaseTemplateId, setCreateBaseTemplateId] = useState<string>('tmpl_minimal');
  const [createLayoutArch, setCreateLayoutArch] = useState<NonNullable<StoreTemplateRecord['layoutArchitecture']>>('minimal');
  const [createPrimaryCategory, setCreatePrimaryCategory] = useState<NonNullable<StoreTemplateRecord['primaryCategory']>>('General Store');
  const [createName, setCreateName] = useState('');
  const [createNameBn, setCreateNameBn] = useState('');
  const [createSlug, setCreateSlug] = useState('');
  const [createTagline, setCreateTagline] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createCategories, setCreateCategories] = useState('General Store, Lifestyle');
  const [createAllowedPlans, setCreateAllowedPlans] = useState<ResellerPlanTier[]>(['FREE', 'STARTER', 'PRO', 'ENTERPRISE']);
  const [createJsonPayload, setCreateJsonPayload] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // JSON File & Google Drive Import State
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const [jsonImportSourceTab, setJsonImportSourceTab] = useState<'device' | 'gdrive' | 'paste'>('device');
  const [gdriveUrlInput, setGdriveUrlInput] = useState('');
  const [jsonUploadStatus, setJsonUploadStatus] = useState<{
    success: boolean;
    fileName?: string;
    sizeKb?: number;
    message: string;
  } | null>(null);
  const [fetchingDriveJson, setFetchingDriveJson] = useState(false);

  // Settings Edit State
  const [editName, setEditName] = useState(selectedTemplate.name);
  const [editNameBn, setEditNameBn] = useState(selectedTemplate.nameBn);
  const [editDescription, setEditDescription] = useState(selectedTemplate.description);
  const [editVersion, setEditVersion] = useState(selectedTemplate.version);
  const [editAllowedPlans, setEditAllowedPlans] = useState<ResellerPlanTier[]>(selectedTemplate.allowedPlans);

  // Modals
  const [confirmModal, setConfirmModal] = useState<{
    type: 'PUBLISH' | 'UNPUBLISH' | 'ARCHIVE';
    template: StoreTemplateRecord;
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Refresh templates list
  const refreshTemplates = (focusId?: string) => {
    const list = getMasterTemplates();
    setTemplates(list);
    const targetId = focusId || selectedTemplate.id;
    const updatedSelected = list.find((t) => t.id === targetId) || list[0];
    setSelectedTemplate(updatedSelected);
  };

  // Open Visual Editor for a specific template
  const openVisualEditorForTemplate = (tmpl: StoreTemplateRecord) => {
    setSelectedTemplate(tmpl);
    setEditorCustomization(JSON.parse(JSON.stringify(tmpl.defaultSettings)));
    setEditorPermissions({ ...DEFAULT_TEMPLATE_PERMISSIONS, ...(tmpl.customizationPermissions || {}) });
    setEditorAllowedPlans([...tmpl.allowedPlans]);
    setEditorAvailability(tmpl.availability || 'ALL_RESELLERS');
    setHistoryStack([]);
    setRedoStack([]);
    setActiveTab('visual_editor');
  };

  // Update customization with Undo/Redo tracking
  const updateEditorConfig = (updater: (prev: ResellerStoreThemeConfig) => ResellerStoreThemeConfig) => {
    setEditorCustomization((prev) => {
      const snapshot = JSON.parse(JSON.stringify(prev));
      setHistoryStack((h) => [...h.slice(-19), snapshot]);
      setRedoStack([]);
      return updater(JSON.parse(JSON.stringify(prev)));
    });
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setRedoStack((r) => [JSON.parse(JSON.stringify(editorCustomization)), ...r]);
    setHistoryStack((h) => h.slice(0, -1));
    setEditorCustomization(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setHistoryStack((h) => [...h, JSON.parse(JSON.stringify(editorCustomization))]);
    setRedoStack((r) => r.slice(1));
    setEditorCustomization(next);
  };

  // Save Visual Editor Changes (Draft or Publish)
  const handleSaveVisualEditor = (publishNow: boolean) => {
    const parts = selectedTemplate.version.split('.').map((n) => parseInt(n, 10) || 0);
    const nextVer = publishNow ? `${parts[0] || 1}.${(parts[1] || 0) + 1}.0` : selectedTemplate.version;

    const res = updateMasterTemplate(selectedTemplate.id, {
      defaultSettings: editorCustomization,
      customizationPermissions: editorPermissions,
      allowedPlans: editorAllowedPlans,
      availability: editorAvailability,
      status: publishNow ? 'PUBLISHED' : selectedTemplate.status,
      version: nextVer,
      changelogNote: publishNow
        ? `Published visual studio layout & permission updates (v${nextVer})`
        : 'Saved draft customization in Visual Template Studio',
    });

    if (res.ok) {
      refreshTemplates(selectedTemplate.id);
      setActionFeedback(
        publishNow
          ? `Template "${selectedTemplate.name}" published as v${nextVer}. Authorized resellers can now use this version.`
          : `Draft saved for "${selectedTemplate.name}".`
      );
    }
  };

  // Duplicate Template
  const handleDuplicateTemplate = (tmpl: StoreTemplateRecord) => {
    const res = duplicateMasterTemplate(tmpl.id);
    if (res.ok && res.template) {
      refreshTemplates(res.template.id);
      setActionFeedback(`Duplicated "${tmpl.name}" as "${res.template.name}" (DRAFT).`);
    } else {
      setActionFeedback(`Error duplicating template: ${res.error}`);
    }
  };

  // Export Template JSON & Download File
  const handleExportTemplateJson = (tmpl: StoreTemplateRecord) => {
    const jsonStr = JSON.stringify(tmpl, null, 2);
    if (typeof window !== 'undefined' && navigator?.clipboard) {
      navigator.clipboard.writeText(jsonStr).catch(() => {});
    }

    try {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tmpl.slug || 'template'}-config.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      // fallback to clipboard
    }

    setActionFeedback(
      lang === 'bn'
        ? `"${tmpl.name}" টেমপ্লেট জেসন ক্লিপবোর্ডে কপি করা হয়েছে এবং "${tmpl.slug}-config.json" ফাইল ডাউনলোড হয়েছে।`
        : `Template "${tmpl.name}" JSON copied to clipboard and downloaded as "${tmpl.slug}-config.json".`
    );
  };

  // Handle local device file selection (.json)
  const handleFileUploadDevice = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setJsonUploadStatus({
        success: false,
        fileName: file.name,
        message: lang === 'bn' ? 'শুধুমাত্র .json ফাইল নির্বাচন করুন।' : 'Please select a valid .json file.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const formatted = JSON.stringify(parsed, null, 2);
        setCreateJsonPayload(formatted);
        const kb = Math.round((file.size / 1024) * 10) / 10;
        setJsonUploadStatus({
          success: true,
          fileName: file.name,
          sizeKb: kb,
          message:
            lang === 'bn'
              ? `"${file.name}" (${kb} KB) ফাইল থেকে টেমপ্লেট জেসন সফলভাবে লোড হয়েছে!`
              : `Successfully loaded "${file.name}" (${kb} KB) template JSON!`,
        });
        setCreateError(null);
      } catch (err: any) {
        setJsonUploadStatus({
          success: false,
          fileName: file.name,
          message: lang === 'bn' ? 'ফাইলটির জেসন ফরম্যাট সঠিক নয়।' : 'Invalid JSON file format.',
        });
      }
    };
    reader.readAsText(file);
  };

  // Helper to extract direct downloadable URL from Google Drive share links
  const convertGoogleDriveUrl = (url: string): string => {
    const trimmed = url.trim();
    const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
    }
    return trimmed;
  };

  // Fetch JSON from Google Drive link or HTTP URL
  const handleFetchDriveOrUrlJson = async () => {
    if (!gdriveUrlInput.trim()) return;
    setFetchingDriveJson(true);
    setJsonUploadStatus(null);
    setCreateError(null);

    const directUrl = convertGoogleDriveUrl(gdriveUrlInput);

    try {
      const res = await fetch(directUrl);
      if (!res.ok) {
        throw new Error(`HTTP Error ${res.status}`);
      }
      const data = await res.json();
      const formatted = JSON.stringify(data, null, 2);
      setCreateJsonPayload(formatted);
      setJsonUploadStatus({
        success: true,
        fileName: 'Google Drive / URL JSON',
        message:
          lang === 'bn'
            ? 'ইউআরএল থেকে টেমপ্লেট জেসন ডেটা সফলভাবে ডাউনলোড ও প্রস্তুত করা হয়েছে!'
            : 'Successfully fetched JSON template configuration from link!',
      });
    } catch (err: any) {
      setJsonUploadStatus({
        success: false,
        message:
          lang === 'bn'
            ? 'ড্রাইভ বা ইউআরএল থেকে ফাইল ডাউনলোড করা যায়নি। নিশ্চিত করুন লিংকটি Public/Anyone with the link আছে অথবা লোকাল ডিভাইস সিলেক্ট করে আপলোড করুন।'
            : 'Could not fetch JSON from URL. Ensure Google Drive link sharing is set to "Anyone with the link can view", or browse local device files directly.',
      });
    } finally {
      setFetchingDriveJson(false);
    }
  };

  // Restore Master Template Version
  const handleRestoreVersion = (versionStr: string) => {
    const res = restoreMasterTemplateVersion(selectedTemplate.id, versionStr);
    if (res.ok && res.template) {
      refreshTemplates(selectedTemplate.id);
      setEditorCustomization(JSON.parse(JSON.stringify(res.template.defaultSettings)));
      setEditorPermissions({ ...DEFAULT_TEMPLATE_PERMISSIONS, ...(res.template.customizationPermissions || {}) });
      setVersionModalOpen(false);
      setActionFeedback(`Restored "${selectedTemplate.name}" to snapshot v${versionStr}.`);
    }
  };

  // Usage stats calculation
  const usageStats = useMemo(() => {
    return calculateTemplateUsageStats(templates, allStores);
  }, [templates, allStores]);

  // Studio Option usage stats
  const studioOptionUsage = useMemo(() => {
    return computeDesignOptionUsageStats(studioOptions, allStores);
  }, [allStores, studioOptions]);

  const filteredStudioOptions = useMemo(() => {
    return studioOptions.filter((opt) => {
      if (activeTab === 'studio_defaults' && !opt.isDefault) return false;
      if (activeTab === 'studio_colors' && opt.section !== 'colors') return false;
      if (
        activeTab === 'studio_order_pages' &&
        !['checkout_page', 'thank_you_page', 'track_order_page'].includes(opt.section)
      ) {
        return false;
      }
      if (studioSectionFilter !== 'ALL' && opt.section !== studioSectionFilter) return false;
      if (selectedPlanFilter !== 'ALL' && !opt.allowedPlans.includes(selectedPlanFilter as any)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        opt.name.toLowerCase().includes(q) ||
        opt.nameBn.toLowerCase().includes(q) ||
        opt.id.toLowerCase().includes(q) ||
        opt.description.toLowerCase().includes(q)
      );
    });
  }, [studioOptions, studioSectionFilter, selectedPlanFilter, searchQuery, activeTab]);

  const handleToggleStudioOptionEnabled = (opt: DesignOptionItem) => {
    const updated = updateGlobalDesignOption(opt.id, { enabled: !opt.enabled }, 'Super Admin');
    setStudioOptions(updated.options);
    setActionFeedback(
      `${opt.name} is now ${!opt.enabled ? 'ENABLED for resellers' : 'DISABLED (existing published stores remain unaffected)'}.`
    );
  };

  const handleToggleStudioOptionPublish = (opt: DesignOptionItem) => {
    const nextPublished = !opt.published;
    const updated = updateGlobalDesignOption(opt.id, { published: nextPublished }, 'Super Admin');
    setStudioOptions(updated.options);
    setActionFeedback(`${opt.name} status updated to ${nextPublished ? 'PUBLISHED' : 'DRAFT'}.`);
  };

  const handleSetStudioSectionDefault = (opt: DesignOptionItem) => {
    const updated = updateGlobalDesignOption(opt.id, { isDefault: true, enabled: true, published: true }, 'Super Admin');
    setStudioOptions(updated.options);
    setActionFeedback(`"${opt.name}" set as the default design for section "${opt.section.toUpperCase()}".`);
  };

  const handleToggleStudioOptionPlan = (opt: DesignOptionItem, plan: ResellerPlanTier) => {
    const exists = opt.allowedPlans.includes(plan);
    const nextPlans = exists
      ? opt.allowedPlans.filter((p) => p !== plan)
      : [...opt.allowedPlans, plan];
    if (nextPlans.length === 0) return;
    const updated = updateGlobalDesignOption(opt.id, { allowedPlans: nextPlans }, 'Super Admin');
    setStudioOptions(updated.options);
  };

  const handleOpenEditStudioOption = (opt: DesignOptionItem) => {
    setEditingStudioOption(opt);
    setEditOptName(opt.name);
    setEditOptNameBn(opt.nameBn);
    setEditOptDesc(opt.description);
    setEditOptVersion(opt.version);
    setEditOptNote('');
    if (opt.section === 'header') {
      setEditOptHeaderConfig(
        sanitizeHeaderStyleLayoutConfig(opt.headerConfig, opt.id as HeaderStyleId)
      );
    }
    if (opt.section === 'nav') {
      setEditOptNavConfig(
        sanitizeNavigationStyleLayoutConfig(opt.navConfig, opt.id as NavigationStyleId)
      );
    }
    if (opt.section === 'footer') {
      setEditOptFooterConfig(
        sanitizeFooterStyleLayoutConfig(opt.footerConfig, opt.id as FooterStyleId)
      );
    }
    if (opt.section === 'checkout_page') {
      setEditOptCheckoutConfig(
        sanitizeCheckoutPageStyleLayoutConfig(opt.checkoutPageConfig, opt.id as CheckoutPageStyleId)
      );
    }
    if (opt.section === 'thank_you_page') {
      setEditOptThankYouConfig(
        sanitizeThankYouPageStyleLayoutConfig(opt.thankYouPageConfig, opt.id as ThankYouPageStyleId)
      );
    }
    if (opt.section === 'track_order_page') {
      setEditOptTrackOrderConfig(
        sanitizeTrackOrderPageStyleLayoutConfig(opt.trackOrderPageConfig, opt.id as TrackOrderPageStyleId)
      );
    }
  };

  const handleSaveStudioOptionEdit = () => {
    if (!editingStudioOption) return;
    const updated = updateGlobalDesignOption(
      editingStudioOption.id,
      {
        name: editOptName,
        nameBn: editOptNameBn,
        description: editOptDesc,
        ...(editingStudioOption.section === 'header' ? { headerConfig: editOptHeaderConfig } : {}),
        ...(editingStudioOption.section === 'nav' ? { navConfig: editOptNavConfig } : {}),
        ...(editingStudioOption.section === 'footer' ? { footerConfig: editOptFooterConfig } : {}),
        ...(editingStudioOption.section === 'checkout_page' ? { checkoutPageConfig: editOptCheckoutConfig } : {}),
        ...(editingStudioOption.section === 'thank_you_page' ? { thankYouPageConfig: editOptThankYouConfig } : {}),
        ...(editingStudioOption.section === 'track_order_page' ? { trackOrderPageConfig: editOptTrackOrderConfig } : {}),
        bumpVersionNote: editOptNote || `Updated ${editOptName}`,
      },
      'Super Admin'
    );
    setStudioOptions(updated.options);
    setEditingStudioOption(null);
    setActionFeedback(`"${editOptName}" saved.`);
  };

  const handleCreateStudioOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOptName.trim()) return;
    const newId = `${newOptSection}_${Date.now().toString(36)}`;
    const newOpt: DesignOptionItem = {
      id: newId,
      section: newOptSection,
      name: newOptName.trim(),
      nameBn: newOptNameBn.trim() || newOptName.trim(),
      description: newOptDesc.trim() || `Custom ${newOptSection} design layout.`,
      descriptionBn: newOptDescBn.trim() || `কাস্টম ${newOptSection} ডিজাইন লেআউট।`,
      previewRef: newId,
      enabled: true,
      published: true,
      isDefault: false,
      allowedPlans: newOptAllowedPlans,
      version: '1.0.0',
      changelog: [
        {
          version: '1.0.0',
          note: 'Initial custom design option created by Super Admin',
          updatedAt: new Date().toISOString(),
        },
      ],
      updatedAt: new Date().toISOString(),
    };
    const currentLib = loadLocalGlobalDesignLibrary();
    const nextLib = {
      ...currentLib,
      options: [newOpt, ...currentLib.options],
      updatedAt: new Date().toISOString(),
      updatedBy: 'Super Admin',
    };
    saveLocalGlobalDesignLibrary(nextLib);
    setStudioOptions(nextLib.options);
    setAddOptionModalOpen(false);
    setNewOptName('');
    setNewOptNameBn('');
    setNewOptDesc('');
    setNewOptDescBn('');
    setActionFeedback(`New design option "${newOpt.name}" added to ${newOpt.section.toUpperCase()}!`);
  };

  // Filtered & Sorted Templates
  const filteredTemplates = useMemo(() => {
    const list = templates.filter((t) => {
      if (activeTab === 'published' && t.status !== 'PUBLISHED') return false;
      if (activeTab === 'drafts' && t.status !== 'DRAFT') return false;
      if (selectedStatusFilter !== 'ALL' && t.status !== selectedStatusFilter) return false;
      if (selectedCategoryFilter !== 'ALL') {
        const matchesPrimary = t.primaryCategory === selectedCategoryFilter;
        const matchesCatList = t.categories.some((c) => c.toLowerCase() === selectedCategoryFilter.toLowerCase());
        if (!matchesPrimary && !matchesCatList) return false;
      }
      if (selectedPlanFilter !== 'ALL' && !t.allowedPlans.includes(selectedPlanFilter as any)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.nameBn.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.categories.some((c) => c.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'version') return b.version.localeCompare(a.version);
      if (sortBy === 'usage') {
        const countA = usageStats[a.id]?.storeCount || 0;
        const countB = usageStats[b.id]?.storeCount || 0;
        return countB - countA;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [templates, activeTab, selectedStatusFilter, selectedCategoryFilter, selectedPlanFilter, searchQuery, sortBy, usageStats]);

  // Verified local SVG/Data-URI visual assets for previewing all 8 templates
  const previewProducts = useMemo(
    () => [
      {
        id: 101,
        title: 'Handwoven Dhakai Jamdani Festive Saree',
        titleBn: 'হ্যান্ডওভেন ঢাকাই জামদানি ফেস্টিভ শাড়ি',
        category: 'Fashion',
        sellingPriceBdt: 3450,
        originalPriceBdt: 4200,
        imageUrl: STUDIO_VISUALS.jamdaniSaree,
      },
      {
        id: 102,
        title: 'Minimalist Titanium Automatic Chronograph Watch',
        titleBn: 'টাইটানিয়াম অটোমেটিক ওয়াটারপ্রুফ ওয়াচ',
        category: 'Watches',
        sellingPriceBdt: 8900,
        originalPriceBdt: 11500,
        imageUrl: STUDIO_VISUALS.smartChronographWatch,
      },
      {
        id: 103,
        title: 'Wireless Active Noise-Cancelling Earbuds Pro',
        titleBn: 'ওয়্যারলেস নয়েজ ক্যানসেলিং ইয়ারবাডস প্রো',
        category: 'Electronics',
        sellingPriceBdt: 2490,
        originalPriceBdt: 3200,
        imageUrl: STUDIO_VISUALS.wirelessHeadphones,
      },
      {
        id: 104,
        title: 'Natural Bio-Hydrating Botanical Glow Serum',
        titleBn: 'ন্যাচারাল বায়ো-হাইড্রেটিং গ্লো সেরাম ৫০ মিলি',
        category: 'Beauty',
        sellingPriceBdt: 890,
        originalPriceBdt: 1250,
        imageUrl: STUDIO_VISUALS.amberSkincareSerum,
      },
      {
        id: 105,
        title: 'Full-Grain Vegetable Tanned Messenger Bag',
        titleBn: 'হ্যান্ডক্রাফটেড ফুল-গ্রেইন লেদার মেসেঞ্জার ব্যাগ',
        category: 'Accessories',
        sellingPriceBdt: 4200,
        originalPriceBdt: 5000,
        imageUrl: STUDIO_VISUALS.leatherMessengerBag,
      },
      {
        id: 106,
        title: 'Artisan Glazed Ceramic Morning Tea Set',
        titleBn: 'আর্টিজান সিরামিক মর্নিং টি সেট',
        category: 'Home & Living',
        sellingPriceBdt: 1950,
        originalPriceBdt: 2400,
        imageUrl: STUDIO_VISUALS.ceramicTeaSet,
      },
    ],
    []
  );

  // Handle Create Template (Supports Starter, Blank, Duplicate, or Import JSON)
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (createMode === 'import_json') {
      const res = importMasterTemplateJson(createJsonPayload);
      if (!res.ok || !res.template) {
        setCreateError(res.error || 'Invalid JSON template configuration.');
        return;
      }
      refreshTemplates(res.template.id);
      setActionFeedback(`Imported template "${res.template.name}" as DRAFT.`);
      setCreateJsonPayload('');
      setActiveTab('library');
      return;
    }

    if (createMode === 'duplicate') {
      const res = duplicateMasterTemplate(
        createBaseTemplateId,
        createName.trim() || undefined,
        createSlug.trim() || undefined
      );
      if (!res.ok || !res.template) {
        setCreateError(res.error || 'Failed to duplicate template.');
        return;
      }
      refreshTemplates(res.template.id);
      setActionFeedback(`Created template "${res.template.name}" from existing template.`);
      setActiveTab('library');
      return;
    }

    if (!createName.trim() || !createSlug.trim()) {
      setCreateError('Template name and URL slug are required.');
      return;
    }

    const baseStarter = templates.find((t) => t.id === createBaseTemplateId) || templates[0];
    const catArray = createCategories.split(',').map((c) => c.trim()).filter(Boolean);

    const result = createMasterTemplate({
      name: createName,
      nameBn: createNameBn || createName,
      slug: createSlug.toLowerCase().replace(/\s+/g, '-'),
      tagline: createTagline || `Designed for ${createPrimaryCategory} storefronts`,
      description: createDescription || `Custom landing page template for ${createPrimaryCategory}.`,
      primaryCategory: createPrimaryCategory,
      categories: catArray.length > 0 ? catArray : [createPrimaryCategory],
      layoutArchitecture: createMode === 'starter' ? baseStarter.layoutArchitecture : createLayoutArch,
      allowedPlans: createAllowedPlans,
      status: 'DRAFT',
      defaultSettings:
        createMode === 'starter'
          ? JSON.parse(JSON.stringify(baseStarter.defaultSettings))
          : undefined,
    });

    if (!result.ok) {
      setCreateError(result.error || 'Failed to create template.');
      return;
    }
    refreshTemplates(result.template?.id);
    if (result.template) {
      setActionFeedback(`Template "${result.template.name}" created as DRAFT.`);
      openVisualEditorForTemplate(result.template);
    }
    setCreateName('');
    setCreateNameBn('');
    setCreateSlug('');
    setCreateTagline('');
    setCreateDescription('');
  };

  // Handle Save Template Settings
  const handleSaveSettings = () => {
    const res = updateMasterTemplate(selectedTemplate.id, {
      name: editName,
      nameBn: editNameBn,
      description: editDescription,
      version: editVersion,
      allowedPlans: editAllowedPlans,
    });
    if (res.ok) {
      refreshTemplates();
      setActionFeedback(`Settings for "${editName}" updated successfully.`);
    }
  };

  // Handle Publish / Unpublish / Archive Action
  const handleConfirmAction = () => {
    if (!confirmModal) return;
    const { type, template } = confirmModal;

    if (type === 'PUBLISH') {
      toggleMasterTemplatePublish(template.id, true);
      setActionFeedback(`Template "${template.name}" is now PUBLISHED and available to authorized resellers.`);
    } else if (type === 'UNPUBLISH') {
      toggleMasterTemplatePublish(template.id, false);
      setActionFeedback(`Template "${template.name}" is now UNPUBLISHED (active reseller stores remain unaffected).`);
    } else if (type === 'ARCHIVE') {
      const activeStores = usageStats[template.id]?.storeCount || 0;
      const res = archiveMasterTemplate(template.id, activeStores);
      if (!res.ok) {
        setActionFeedback(`Error: ${res.error}`);
      } else {
        setActionFeedback(`Template "${template.name}" safely ARCHIVED.`);
      }
    }
    refreshTemplates();
    setConfirmModal(null);
  };

  // Section management helpers inside Visual Editor
  const handleMoveSection = (index: number, direction: -1 | 1) => {
    updateEditorConfig((prev) => {
      const order = [...(prev.sections.order || [])];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= order.length) return prev;
      const temp = order[index];
      order[index] = order[targetIndex];
      order[targetIndex] = temp;
      prev.sections.order = order;
      return prev;
    });
  };

  const handleToggleSectionVisibility = (secKey: string) => {
    updateEditorConfig((prev) => {
      const current = prev.sections.visibility?.[secKey as keyof typeof prev.sections.visibility] ?? true;
      prev.sections.visibility = {
        ...prev.sections.visibility,
        [secKey]: !current,
      };
      return prev;
    });
  };

  const handleConfirmDeleteSection = () => {
    if (!sectionToDelete) return;
    const target = sectionToDelete;
    updateEditorConfig((prev) => {
      prev.sections.order = (prev.sections.order || []).filter((k) => k !== target);
      if (prev.sections.visibility) {
        (prev.sections.visibility as any)[target] = false;
      }
      return prev;
    });
    setSectionToDelete(null);
    setActionFeedback(`Removed section "${SECTION_LABELS[target]?.labelEn || target}" from template layout.`);
  };

  const handleAddSectionToOrder = () => {
    updateEditorConfig((prev) => {
      const order = [...(prev.sections.order || [])];
      if (!order.includes(newSectionKeyToAdd as any)) {
        const footerIdx = order.indexOf('FOOTER');
        if (footerIdx > -1) {
          order.splice(footerIdx, 0, newSectionKeyToAdd as any);
        } else {
          order.push(newSectionKeyToAdd as any);
        }
      }
      prev.sections.order = order;
      prev.sections.visibility = {
        ...prev.sections.visibility,
        [newSectionKeyToAdd]: true,
      };
      return prev;
    });
    setActionFeedback(`Added section "${SECTION_LABELS[newSectionKeyToAdd]?.labelEn || newSectionKeyToAdd}" to layout.`);
  };

  return (
    <div className="space-y-6" data-testid="admin-theme-design-manager">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        {mode !== 'THEME_DESIGN' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {lang === 'bn'
                  ? 'ল্যান্ডিং পেজ টেমপ্লেট (Landing Page Template)'
                  : 'Landing Page Template Studio'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openVisualEditorForTemplate(selectedTemplate)}
                data-testid="admin-open-visual-editor-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'ভিজ্যুয়াল এডিটর' : 'Customize in Visual Studio'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('create_template')}
                data-testid="admin-create-template-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'নতুন টেমপ্লেট তৈরি' : 'Create / Import Template'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Feedback Alert */}
        {actionFeedback && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-emerald-600 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Mode-Specific Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-3">
          {mode === 'THEME_DESIGN' ? (
            [
              { id: 'studio_options', label: lang === 'bn' ? 'অল সেকশন অপশনস (All Sections)' : 'All Sections Library', count: studioOptions.length, icon: Sparkles },
              { id: 'studio_defaults', label: lang === 'bn' ? 'সক্রিয় ডিফল্টসমূহ' : 'Active Defaults', count: studioOptions.filter((o) => o.isDefault).length, icon: CheckCircle2 },
              { id: 'studio_colors', label: lang === 'bn' ? 'ব্র্যান্ড কালার্স ও প্যালেট' : 'Brand Colors & Presets', count: studioOptions.filter((o) => o.section === 'colors').length, icon: Palette },
              { id: 'studio_order_pages', label: lang === 'bn' ? 'চেকআউট ও অর্ডার পেজেস' : 'Checkout & Order Pages', count: studioOptions.filter((o) => ['checkout_page', 'thank_you_page', 'track_order_page'].includes(o.section)).length, icon: Layout },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  data-testid={`admin-theme-tab-${tab.id}`}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.icon && <tab.icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-md font-mono text-[10px] ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })
          ) : (
            [
              { id: 'library', label: lang === 'bn' ? 'ল্যান্ডিং পেজ টেমপ্লেট (৮+)' : 'Landing Page Templates', count: templates.length, icon: Layers },
              { id: 'visual_editor', label: lang === 'bn' ? 'ভিজ্যুয়াল কাস্টমাইজার' : 'Visual Template Editor', icon: Palette },
              { id: 'create_template', label: lang === 'bn' ? 'নতুন টেমপ্লেট তৈরি' : 'Create / Import', icon: Plus },
              { id: 'published', label: lang === 'bn' ? 'পাবলিশড' : 'Published', count: templates.filter((t) => t.status === 'PUBLISHED').length },
              { id: 'drafts', label: lang === 'bn' ? 'ড্রাফটস' : 'Drafts', count: templates.filter((t) => t.status === 'DRAFT').length },
              { id: 'preview', label: lang === 'bn' ? 'ডিভাইস প্রিভিউ' : 'Device Preview', icon: Eye },
              { id: 'template_settings', label: lang === 'bn' ? 'মেটাডেটা ও ভার্সন' : 'Settings & Versions', icon: Sliders },
              { id: 'usage', label: lang === 'bn' ? 'ইউজেস অ্যানালিটিক্স' : 'Active Stores', icon: CheckCircle2 },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  data-testid={`admin-theme-tab-${tab.id}`}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.icon && <tab.icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-md font-mono text-[10px] ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* ALL SECTIONS 10-SECTION BAR — ONLY DISPLAYED IN THEME & DESIGN TEMPLATE STUDIO */}
        {mode === 'THEME_DESIGN' && (
          <div
            data-testid="admin-landing-all-sections-bar"
            className="pt-3 border-t border-slate-100 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {lang === 'bn' ? 'অল সেকশন (All Sections)' : 'All Sections'}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                10 {lang === 'bn' ? 'টি মূল সেকশন' : 'Core Sections'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setStudioSectionFilter('ALL');
                  setActiveTab('studio_options');
                }}
                data-testid="admin-all-sections-pill-all"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'studio_options' && studioSectionFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {lang === 'bn' ? 'অল সেকশন (All Sections)' : 'All Sections'} ({studioOptions.length})
              </button>
              {STUDIO_SECTIONS_META.filter((s) => s.key !== 'info').map((sec) => {
                const count = studioOptions.filter((o) => o.section === sec.key).length;
                const active = activeTab === 'studio_options' && studioSectionFilter === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => {
                      setStudioSectionFilter(sec.key as Exclude<StudioSectionKey, 'info'>);
                      setActiveTab('studio_options');
                    }}
                    data-testid={`admin-all-sections-pill-${sec.key}`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{lang === 'bn' ? sec.shortLabelBn : sec.shortLabelEn}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200/70'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          TAB 1: LANDING PAGE TEMPLATES GALLERY (8+ Distinct Storefront Templates)
      ========================================================================= */}
      {activeTab === 'library' && (
        <div className="space-y-6" data-testid="admin-template-gallery">
          {/* Category Pills + Search + Status + Sort Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['ALL', 'General Store', 'Premium', 'Fashion', 'Electronics', 'Promotional'].map((cat) => {
                  const active = selectedCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'bn' ? 'টেমপ্লেট খুঁজুন...' : 'Search 8+ templates...'}
                    className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 w-48 sm:w-56 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 bg-white cursor-pointer"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>

                <select
                  value={selectedPlanFilter}
                  onChange={(e) => setSelectedPlanFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 bg-white cursor-pointer"
                >
                  <option value="ALL">All Plans</option>
                  <option value="FREE">Free Tier</option>
                  <option value="STARTER">Starter Tier</option>
                  <option value="PRO">Pro Tier</option>
                  <option value="ENTERPRISE">Enterprise Tier</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-700 bg-white cursor-pointer"
                >
                  <option value="updated">Sort: Recently Updated</option>
                  <option value="name">Sort: Name (A-Z)</option>
                  <option value="usage">Sort: Most Active Stores</option>
                  <option value="version">Sort: Version</option>
                </select>
              </div>
            </div>
          </div>

          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredTemplates.map((tmpl) => {
              const usage = usageStats[tmpl.id] || { storeCount: 0, percentage: 0 };
              const isSelected = selectedTemplate.id === tmpl.id;

              return (
                <div
                  key={tmpl.id}
                  data-testid={`admin-template-card-${tmpl.id}`}
                  className={`bg-white rounded-2xl border overflow-hidden shadow-2xs flex flex-col justify-between transition-all ${
                    isSelected ? 'border-purple-600 ring-2 ring-purple-100' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    {/* Visual Architecture Miniature Wireframe */}
                    <div className="relative group">
                      <TemplateArchitectureMiniature template={tmpl} className="h-44" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/85 text-white backdrop-blur-xs">
                          {tmpl.primaryCategory || tmpl.categories[0] || 'General Store'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/90 text-slate-800 border border-slate-200">
                          v{tmpl.version}
                        </span>
                      </div>
                      <div className="absolute top-2.5 right-2.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-2xs ${
                            tmpl.status === 'PUBLISHED'
                              ? 'bg-emerald-600 text-white'
                              : tmpl.status === 'DRAFT'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-600 text-white'
                          }`}
                        >
                          {tmpl.status}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 space-y-3">
                      <div>
                        <h3 className="font-bold text-base text-slate-900">
                          {lang === 'bn' ? tmpl.nameBn : tmpl.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {lang === 'bn' ? tmpl.descriptionBn : tmpl.description}
                        </p>
                      </div>

                      {/* Metadata Grid */}
                      <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 uppercase block">ACTIVE STORES</span>
                          <span className="font-bold text-slate-800">{usage.storeCount} Reseller Stores</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-mono text-slate-400 uppercase block">UPDATED</span>
                          <span className="font-mono text-slate-700">
                            {new Date(tmpl.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {/* Allowed Plans & Permissions Summary */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1">
                          {tmpl.allowedPlans.map((pl) => (
                            <span
                              key={pl}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {pl}
                            </span>
                          ))}
                        </div>
                        <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                          {Object.values(tmpl.customizationPermissions || DEFAULT_TEMPLATE_PERMISSIONS).filter(Boolean).length}/10 Editable
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 space-y-2.5">
                    {/* Primary Actions: Visual Customize + Preview */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openVisualEditorForTemplate(tmpl)}
                        data-testid={`admin-customize-template-${tmpl.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer transition shadow-2xs"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>Customize</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTemplate(tmpl);
                          setActiveTab('preview');
                        }}
                        data-testid={`admin-preview-template-${tmpl.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Preview</span>
                      </button>
                    </div>

                    {/* Secondary Actions Row */}
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/60">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicateTemplate(tmpl)}
                          data-testid={`admin-duplicate-template-${tmpl.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Duplicate Template"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplicate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportTemplateJson(tmpl)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Export JSON Configuration"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>JSON</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {tmpl.status === 'PUBLISHED' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmModal({ type: 'UNPUBLISH', template: tmpl })}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer transition"
                          >
                            Unpublish
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmModal({ type: 'PUBLISH', template: tmpl })}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer transition"
                          >
                            Publish
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setConfirmModal({ type: 'ARCHIVE', template: tmpl })}
                          disabled={usage.storeCount > 0}
                          title={
                            usage.storeCount > 0
                              ? 'Cannot archive template actively used by stores'
                              : 'Archive template'
                          }
                          className={`p-1.5 rounded-lg text-slate-400 transition ${
                            usage.storeCount > 0
                              ? 'opacity-40 cursor-not-allowed'
                              : 'hover:text-rose-600 hover:bg-rose-50 cursor-pointer'
                          }`}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: 3-PANE SUPER ADMIN VISUAL TEMPLATE CUSTOMIZATION EDITOR
      ========================================================================= */}
      {activeTab === 'visual_editor' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" data-testid="admin-visual-template-editor">
          {/* Top Visual Studio Toolbar */}
          <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                ← Gallery
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedTemplate.id}
                    onChange={(e) => {
                      const found = templates.find((t) => t.id === e.target.value);
                      if (found) openVisualEditorForTemplate(found);
                    }}
                    className="bg-slate-800 text-white text-xs font-bold px-2.5 py-1 rounded-lg border border-slate-700 cursor-pointer"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (v{t.version})
                      </option>
                    ))}
                  </select>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      selectedTemplate.status === 'PUBLISHED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {selectedTemplate.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Center Viewport Switcher & Undo/Redo */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyStack.length === 0}
                  className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                  title="Undo"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                  title="Redo"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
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
            </div>

            {/* Right Save / Version History / Publish */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVersionModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>History ({selectedTemplate.changelog?.length || 1})</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveVisualEditor(false)}
                data-testid="admin-editor-save-draft-btn"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600 cursor-pointer"
              >
                Save Draft
              </button>

              <button
                type="button"
                onClick={() => handleSaveVisualEditor(true)}
                data-testid="admin-editor-publish-btn"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Publish Version
              </button>
            </div>
          </div>

          {/* 3-Pane Studio Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[760px]">
            {/* LEFT PANEL: Sections, Pages, Layers, Components */}
            <div className="lg:col-span-3 border-r border-slate-200 bg-slate-50/60 flex flex-col">
              <div className="grid grid-cols-4 border-b border-slate-200 bg-white text-[11px] font-bold">
                {[
                  { id: 'sections', label: 'Sections' },
                  { id: 'pages', label: 'Pages' },
                  { id: 'layers', label: 'Layers' },
                  { id: 'components', label: 'Blocks' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorLeftTab(t.id as any)}
                    className={`py-2.5 text-center border-b-2 transition cursor-pointer ${
                      editorLeftTab === t.id
                        ? 'border-purple-600 text-purple-700 bg-purple-50/40'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-3.5 flex-1 overflow-y-auto space-y-3">
                {editorLeftTab === 'sections' && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Homepage Section Stack
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {(editorCustomization.sections.order || []).length} active
                      </span>
                    </div>

                    {/* Section List with Reorder, Visibility Toggle & Delete */}
                    <div className="space-y-2">
                      {(editorCustomization.sections.order || []).map((secKey, idx) => {
                        const visible =
                          editorCustomization.sections.visibility?.[
                            secKey as keyof typeof editorCustomization.sections.visibility
                          ] ?? true;
                        const labelInfo = SECTION_LABELS[secKey] || { labelEn: secKey, labelBn: secKey };

                        return (
                          <div
                            key={`${secKey}-${idx}`}
                            className={`p-2.5 rounded-xl border bg-white flex items-center justify-between gap-2 transition ${
                              visible ? 'border-slate-200' : 'border-slate-200 opacity-55 bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 truncate">
                                {idx + 1}. {lang === 'bn' ? labelInfo.labelBn : labelInfo.labelEn}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">{secKey}</div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveSection(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveSection(idx, 1)}
                                disabled={idx === (editorCustomization.sections.order || []).length - 1}
                                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleSectionVisibility(secKey)}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                  visible
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {visible ? 'On' : 'Hidden'}
                              </button>
                              {secKey !== 'HEADER' && secKey !== 'FOOTER' && (
                                <button
                                  type="button"
                                  onClick={() => setSectionToDelete(secKey)}
                                  className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Remove Section"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Section Control */}
                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <label className="text-[11px] font-bold text-slate-700 block">Add Section Block</label>
                      <div className="flex gap-1.5">
                        <select
                          value={newSectionKeyToAdd}
                          onChange={(e) => setNewSectionKeyToAdd(e.target.value)}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        >
                          {Object.keys(SECTION_LABELS).map((k) => (
                            <option key={k} value={k}>
                              {SECTION_LABELS[k].labelEn}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAddSectionToOrder}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {editorLeftTab === 'pages' && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Template Storefront Views
                    </span>
                    {[
                      { id: 'landing', title: 'Landing Page (Home)', desc: 'Hero, categories, campaigns & featured grid' },
                      { id: 'catalog', title: 'Category & Search Listing', desc: 'Filtered product directory & sorting' },
                      { id: 'product', title: 'Product Quick-View Modal', desc: 'Interactive product specs & quantity selector' },
                      { id: 'cart', title: 'Slide-Over Shopping Bag', desc: 'Cart drawer & Cash-on-Delivery checkout' },
                    ].map((pg) => (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => setEditorPageContext(pg.id as any)}
                        className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                          editorPageContext === pg.id
                            ? 'bg-purple-50 border-purple-300 text-purple-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{pg.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{pg.desc}</div>
                      </button>
                    ))}
                  </div>
                )}

                {editorLeftTab === 'layers' && (
                  <div className="space-y-2 text-xs">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      DOM Architecture Tree
                    </span>
                    <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-[11px] space-y-1.5 text-slate-700">
                      <div>└─ StorefrontTemplateEngine ({selectedTemplate.layoutArchitecture})</div>
                      {(editorCustomization.sections.order || []).map((sec) => (
                        <div key={sec} className="pl-4 flex items-center justify-between">
                          <span>├─ {sec}</span>
                          <span className="text-[10px] px-1.5 rounded bg-slate-100">
                            {editorCustomization.sections.visibility?.[sec as keyof typeof editorCustomization.sections.visibility] !== false
                              ? 'visible'
                              : 'hidden'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {editorLeftTab === 'components' && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Reusable Commerce Blocks
                    </span>
                    {[
                      { name: 'Lookbook Split Hero', targetTab: 'header_hero' },
                      { name: 'Multi-Banner Campaign Strip', targetTab: 'cards_campaigns' },
                      { name: 'Brand Story & Highlights', targetTab: 'cards_campaigns' },
                      { name: 'Verified Price-Math Deal Card', targetTab: 'cards_campaigns' },
                      { name: 'Multi-Column Store Footer', targetTab: 'footer' },
                    ].map((blk, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setEditorRightTab(blk.targetTab as any)}
                        className="w-full p-2.5 rounded-xl bg-white border border-slate-200 text-left hover:border-purple-300 flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <span>{blk.name}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* CENTER PANEL: Live Interactive Storefront Preview */}
            <div className="lg:col-span-6 bg-slate-900/95 p-4 flex flex-col items-center justify-start overflow-x-auto">
              <div
                className={`bg-white rounded-xl overflow-hidden shadow-2xl border border-slate-700 transition-all duration-300 flex flex-col ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] max-h-[720px]'
                    : previewDevice === 'tablet'
                    ? 'w-[680px] max-h-[720px]'
                    : 'w-full max-h-[720px]'
                }`}
              >
                <div className="bg-slate-100 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <span className="font-mono text-[10px]">
                    live-preview://{selectedTemplate.slug} ({previewDevice})
                  </span>
                  <span className="font-mono text-[10px] font-bold text-purple-700">
                    {(selectedTemplate.layoutArchitecture || 'minimal').toUpperCase()}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <StorefrontTemplateEngine
                    config={{
                      ...editorCustomization,
                      templateId: selectedTemplate.id,
                      templateVersion: selectedTemplate.version,
                      isPublished: true,
                    }}
                    products={previewProducts}
                    lang={lang}
                    isPreview={true}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Style, Content & Reseller Permissions Inspector */}
            <div className="lg:col-span-3 border-l border-slate-200 bg-white flex flex-col">
              <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50 text-[10px] font-bold">
                {[
                  { id: 'global', label: 'Global' },
                  { id: 'header_hero', label: 'Hero' },
                  { id: 'cards_campaigns', label: 'Sections' },
                  { id: 'footer', label: 'Footer' },
                  { id: 'permissions', label: 'Access' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEditorRightTab(tab.id as any)}
                    data-testid={`admin-inspector-tab-${tab.id}`}
                    className={`py-2.5 text-center border-b-2 transition cursor-pointer ${
                      editorRightTab === tab.id
                        ? 'border-purple-600 text-purple-700 bg-white'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
                {/* 1. GLOBAL DESIGN (Colors, Fonts, Tokens, Custom CSS) */}
                {editorRightTab === 'global' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2">Brand Color Palette</h4>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(
                          [
                            ['primary', 'Primary Brand'],
                            ['secondary', 'Secondary'],
                            ['accent', 'Accent / Highlight'],
                            ['background', 'Page Background'],
                            ['surface', 'Card Surface'],
                            ['text', 'Primary Text'],
                          ] as const
                        ).map(([colorKey, label]) => (
                          <div key={colorKey} className="p-2 rounded-lg border border-slate-200 bg-slate-50/50">
                            <label className="text-[10px] font-semibold text-slate-500 block mb-1">{label}</label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={editorCustomization.colors[colorKey]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateEditorConfig((prev) => {
                                    prev.colors[colorKey] = val;
                                    return prev;
                                  });
                                }}
                                className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={editorCustomization.colors[colorKey]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateEditorConfig((prev) => {
                                    prev.colors[colorKey] = val;
                                    return prev;
                                  });
                                }}
                                className="w-full font-mono text-[11px] bg-white border border-slate-200 rounded px-1.5 py-0.5"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <h4 className="font-bold text-slate-900">Typography & Font Scale</h4>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Font Pairing Preset</label>
                        <select
                          value={editorCustomization.typography.fontPresetId}
                          onChange={(e) => {
                            const preset = CONTROLLED_FONT_PRESETS.find((f) => f.id === e.target.value);
                            if (preset) {
                              updateEditorConfig((prev) => {
                                prev.typography.fontPresetId = preset.id;
                                prev.typography.fontFamily = preset.family;
                                prev.typography.headingFont = preset.family;
                                return prev;
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          {CONTROLLED_FONT_PRESETS.map((fp) => (
                            <option key={fp.id} value={fp.id}>
                              {fp.name} ({fp.category})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Section Density</label>
                        <select
                          value={editorCustomization.designTokens?.sectionSpacing || 'normal'}
                          onChange={(e) => {
                            const val = e.target.value as 'compact' | 'normal' | 'spacious';
                            updateEditorConfig((prev) => {
                              prev.designTokens = {
                                contentWidth: prev.designTokens?.contentWidth || 'standard',
                                borderRadius: prev.designTokens?.borderRadius || 'xl',
                                buttonStyle: prev.designTokens?.buttonStyle || 'solid',
                                cardShadow: prev.designTokens?.cardShadow || 'sm',
                                sectionSpacing: val,
                                customCss: prev.designTokens?.customCss || '',
                              };
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          <option value="compact">Compact Density</option>
                          <option value="normal">Standard Balanced</option>
                          <option value="spacious">Spacious Editorial</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <h4 className="font-bold text-slate-900">Scoped Custom CSS (Sanitized)</h4>
                      <textarea
                        rows={3}
                        value={editorCustomization.designTokens?.customCss || ''}
                        onChange={(e) => {
                          const css = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.designTokens = {
                              contentWidth: prev.designTokens?.contentWidth || 'standard',
                              borderRadius: prev.designTokens?.borderRadius || 'xl',
                              buttonStyle: prev.designTokens?.buttonStyle || 'solid',
                              cardShadow: prev.designTokens?.cardShadow || 'sm',
                              sectionSpacing: prev.designTokens?.sectionSpacing || 'normal',
                              customCss: css,
                            };
                            return prev;
                          });
                        }}
                        placeholder="/* Optional safe CSS overrides */"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-[11px]"
                      />
                    </div>
                  </div>
                )}

                {/* 2. HEADER & HERO */}
                {editorRightTab === 'header_hero' && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">Header & Announcement</h4>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Default Store Title</label>
                      <input
                        type="text"
                        value={editorCustomization.branding.storeName}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.branding.storeName = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Announcement Text (EN)</label>
                      <input
                        type="text"
                        value={editorCustomization.header.announcementText || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.header.announcementText = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <h4 className="font-bold text-slate-900">Hero Banner Content</h4>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Badge Eyebrow (EN)</label>
                        <input
                          type="text"
                          value={editorCustomization.hero.badgeText || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateEditorConfig((prev) => {
                              prev.hero.badgeText = val;
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Hero Headline (EN)</label>
                        <input
                          type="text"
                          value={editorCustomization.hero.headline}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateEditorConfig((prev) => {
                              prev.hero.headline = val;
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Subheadline (EN)</label>
                        <textarea
                          rows={2}
                          value={editorCustomization.hero.subheadline}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateEditorConfig((prev) => {
                              prev.hero.subheadline = val;
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">Primary CTA Label</label>
                        <input
                          type="text"
                          value={editorCustomization.hero.ctaText}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateEditorConfig((prev) => {
                              prev.hero.ctaText = val;
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. PRODUCT CARDS, CAMPAIGN BANNERS & BRAND STORY */}
                {editorRightTab === 'cards_campaigns' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2">Product Card & Grid</h4>
                      <div className="space-y-2">
                        <label className="text-[11px] font-semibold text-slate-600 block">Desktop Grid Columns</label>
                        <select
                          value={editorCustomization.productGrid.columnsDesktop}
                          onChange={(e) => {
                            const cols = Number(e.target.value);
                            updateEditorConfig((prev) => {
                              prev.productGrid.columnsDesktop = cols;
                              return prev;
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                        >
                          <option value={3}>3 Columns (Editorial / Large)</option>
                          <option value={4}>4 Columns (Standard Retail)</option>
                          <option value={5}>5 Columns (Catalog Dense)</option>
                        </select>

                        <label className="flex items-center justify-between py-1 cursor-pointer">
                          <span>Show Verified Discount Badge</span>
                          <input
                            type="checkbox"
                            checked={editorCustomization.productGrid.showDiscountBadge}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              updateEditorConfig((prev) => {
                                prev.productGrid.showDiscountBadge = checked;
                                return prev;
                              });
                            }}
                          />
                        </label>
                        <label className="flex items-center justify-between py-1 cursor-pointer">
                          <span>Enable Quick Add / View</span>
                          <input
                            type="checkbox"
                            checked={editorCustomization.productGrid.showQuickAdd}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              updateEditorConfig((prev) => {
                                prev.productGrid.showQuickAdd = checked;
                                return prev;
                              });
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <h4 className="font-bold text-slate-900">Brand Story Section</h4>
                      <input
                        type="text"
                        value={editorCustomization.brandStory?.headingEn || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            if (prev.brandStory) prev.brandStory.headingEn = val;
                            return prev;
                          });
                        }}
                        placeholder="Story Headline"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                      <textarea
                        rows={2}
                        value={editorCustomization.brandStory?.bodyEn || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            if (prev.brandStory) prev.brandStory.bodyEn = val;
                            return prev;
                          });
                        }}
                        placeholder="Brand story description..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                  </div>
                )}

                {/* 4. FOOTER */}
                {editorRightTab === 'footer' && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">Footer Content</h4>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Store Tagline (EN)</label>
                      <input
                        type="text"
                        value={editorCustomization.branding.tagline || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.branding.tagline = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Support Phone</label>
                      <input
                        type="text"
                        value={editorCustomization.socialLinks.phone || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.socialLinks.phone = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Support Email</label>
                      <input
                        type="text"
                        value={editorCustomization.socialLinks.email || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.socialLinks.email = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">Copyright / Custom Note</label>
                      <input
                        type="text"
                        value={editorCustomization.footer.customNote || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateEditorConfig((prev) => {
                            prev.footer.customNote = val;
                            return prev;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200"
                      />
                    </div>
                  </div>
                )}

                {/* 5. ACCESS & RESELLER CUSTOMIZATION PERMISSIONS */}
                {editorRightTab === 'permissions' && (
                  <div className="space-y-4" data-testid="admin-template-permissions-panel">
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Template Availability</h4>
                      <select
                        value={editorAvailability}
                        onChange={(e) => setEditorAvailability(e.target.value as TemplateAvailability)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      >
                        <option value="ALL_RESELLERS">Available to All Authorized Plans</option>
                        <option value="TIER_RESTRICTED">Tier / Selected Resellers Only</option>
                        <option value="DISABLED">Disabled for New Resellers</option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <h4 className="font-bold text-slate-900 mb-1.5">Allowed Reseller Plans</h4>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['FREE', 'STARTER', 'PRO', 'ENTERPRISE'] as ResellerPlanTier[]).map((pl) => {
                          const checked = editorAllowedPlans.includes(pl);
                          return (
                            <label
                              key={pl}
                              className="flex items-center gap-1.5 p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  setEditorAllowedPlans((prev) =>
                                    checked ? prev.filter((p) => p !== pl) : [...prev, pl]
                                  );
                                }}
                              />
                              <span className="font-mono text-[11px] font-bold">{pl}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900">Reseller Editing Locks</h4>
                        <span className="text-[10px] font-mono text-purple-700">
                          {Object.values(editorPermissions).filter(Boolean).length}/10 Allowed
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Control which fields resellers can customize when using this template. Unchecked settings are locked.
                      </p>

                      <div className="space-y-1.5">
                        {PERMISSION_KEYS.map((perm) => {
                          const allowed = editorPermissions[perm.key];
                          return (
                            <label
                              key={perm.key}
                              className={`flex items-start justify-between gap-2 p-2 rounded-lg border cursor-pointer transition ${
                                allowed ? 'bg-white border-slate-200' : 'bg-amber-50/50 border-amber-200'
                              }`}
                            >
                              <div>
                                <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                                  {allowed ? (
                                    <Unlock className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-amber-600" />
                                  )}
                                  <span>{perm.labelEn}</span>
                                </div>
                                <div className="text-[10px] text-slate-500">{perm.descEn}</div>
                              </div>
                              <input
                                type="checkbox"
                                checked={allowed}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setEditorPermissions((prev) => ({
                                    ...prev,
                                    [perm.key]: checked,
                                  }));
                                }}
                                data-testid={`admin-perm-toggle-${perm.key}`}
                                className="mt-1"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: CREATE / DUPLICATE / IMPORT TEMPLATE WORKFLOW
      ========================================================================= */}
      {activeTab === 'create_template' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6 max-w-4xl" data-testid="admin-create-template-panel">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'নতুন ল্যান্ডিং পেজ টেমপ্লেট তৈরি করুন' : 'Create or Import Landing Page Template'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Start from one of the 8 starter architectures, build from a blank canvas, duplicate an existing template, or import a validated JSON configuration.
            </p>
          </div>

          {/* 4 Creation Mode Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {[
              { id: 'starter', label: 'Starter Layout (8)', desc: 'Start from 1 of 8 architectures' },
              { id: 'blank', label: 'Blank Template', desc: 'Clean baseline layout' },
              { id: 'duplicate', label: 'Duplicate Existing', desc: 'Clone an existing template' },
              { id: 'import_json', label: 'Import JSON', desc: 'Paste validated template JSON' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCreateMode(m.id as any)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  createMode === m.id
                    ? 'border-purple-600 bg-purple-50/50 text-purple-950 ring-2 ring-purple-100'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold">{m.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
              </button>
            ))}
          </div>

          {createError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {createError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {createMode === 'import_json' ? (
              <div className="space-y-4 bg-slate-50/70 p-5 rounded-2xl border border-slate-200">
                {/* 3 Source Tabs: Device File | Google Drive Link | Direct Paste */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                  <button
                    type="button"
                    onClick={() => setJsonImportSourceTab('device')}
                    data-testid="import-tab-device"
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      jsonImportSourceTab === 'device'
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'ডিভাইস ফাইল আপলোড' : 'Upload from Device'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJsonImportSourceTab('gdrive')}
                    data-testid="import-tab-gdrive"
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      jsonImportSourceTab === 'gdrive'
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'গুগল ড্রাইভ বা ইউআরএল' : 'Google Drive / URL'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJsonImportSourceTab('paste')}
                    data-testid="import-tab-paste"
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      jsonImportSourceTab === 'paste'
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Code className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'সরাসরি জেসন পেস্ট' : 'Paste Raw JSON'}</span>
                  </button>
                </div>

                {/* Upload Status Alert */}
                {jsonUploadStatus && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                      jsonUploadStatus.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                        : 'bg-rose-50 border-rose-200 text-rose-800 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {jsonUploadStatus.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>{jsonUploadStatus.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setJsonUploadStatus(null)}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* TAB 1: Local Device File Picker (.json) */}
                {jsonImportSourceTab === 'device' && (
                  <div className="space-y-3 bg-white p-6 rounded-2xl border border-slate-200 text-center">
                    <input
                      type="file"
                      ref={jsonFileInputRef}
                      accept=".json,application/json"
                      onChange={handleFileUploadDevice}
                      data-testid="device-json-file-input"
                      className="hidden"
                    />

                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto border border-purple-100">
                      <Upload className="w-6 h-6" />
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'আপনার ড্রাইভ, কম্পিউটার বা মোবাইল থেকে .json ফাইল সিলেক্ট করুন'
                          : 'Select a .json template file from your Device or Google Drive'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                        {lang === 'bn'
                          ? 'কম্পিউটার, অ্যান্ড্রয়েড, আইফোন বা ড্রাইভ ফোল্ডারে সেভ করা যেকোনো টেমপ্লেট জেসন ফাইল আপলোড করতে নিচের বাটনে ক্লিক করুন।'
                          : 'Click below to browse template JSON files saved on your PC, mobile, or cloud storage.'}
                      </p>
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => jsonFileInputRef.current?.click()}
                        data-testid="browse-device-json-btn"
                        className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-2xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>{lang === 'bn' ? 'ডিভাইস ফাইল ব্রাউজ করুন (.json)' : 'Browse Device Files (.json)'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: Google Drive or Remote URL Fetcher */}
                {jsonImportSourceTab === 'gdrive' && (
                  <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {lang === 'bn'
                          ? 'গুগল ড্রাইভ লিংক বা অনলাইন ইউআরএল থেকে জেসন ইমপোর্ট'
                          : 'Import via Google Drive Share Link or Remote JSON URL'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lang === 'bn'
                          ? 'গুগল ড্রাইভে থাকা জেসন ফাইলের লিংক (Anyone with link can view) অথবা যেকোনো অন লাইন জেসন ইউআরএল পেস্ট করুন।'
                          : 'Paste a Google Drive share link (set to "Anyone with the link can view") or direct raw JSON endpoint.'}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="url"
                          value={gdriveUrlInput}
                          onChange={(e) => setGdriveUrlInput(e.target.value)}
                          placeholder="https://drive.google.com/file/d/1a2b3c4d5e/view?usp=sharing"
                          data-testid="gdrive-url-input"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={fetchingDriveJson || !gdriveUrlInput.trim()}
                        onClick={handleFetchDriveOrUrlJson}
                        data-testid="fetch-gdrive-json-btn"
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {fetchingDriveJson ? (
                          <span>Loading...</span>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>{lang === 'bn' ? 'ড্রাইভ থেকে লোড করুন' : 'Fetch JSON'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Always-visible or Tab 3: JSON Text Payload Viewer */}
                <div className="space-y-2 bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Loaded / Pasted Template JSON Payload *
                    </label>
                    {createJsonPayload && (
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            const parsed = JSON.parse(createJsonPayload);
                            setCreateJsonPayload(JSON.stringify(parsed, null, 2));
                          } catch {}
                        }}
                        className="text-[11px] text-purple-700 font-bold hover:underline"
                      >
                        Format &amp; Validate JSON
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={8}
                    required
                    value={createJsonPayload}
                    onChange={(e) => setCreateJsonPayload(e.target.value)}
                    placeholder='{"name": "Custom Store", "slug": "custom-store", "layoutArchitecture": "minimal", ...}'
                    data-testid="create-template-json-textarea"
                    className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs bg-slate-50/50"
                  />
                </div>
              </div>
            ) : (
              <>
                {(createMode === 'starter' || createMode === 'duplicate') && (
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      Select Base Template ({templates.length} available)
                    </label>
                    <select
                      value={createBaseTemplateId}
                      onChange={(e) => setCreateBaseTemplateId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} — {t.primaryCategory || t.categories[0]} ({t.layoutArchitecture})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Template Name (English) *</label>
                    <input
                      type="text"
                      required={createMode !== 'duplicate'}
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="e.g. Dhaka Luxury Heritage"
                      data-testid="create-template-name-input"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Template Name (বাংলা)</label>
                    <input
                      type="text"
                      value={createNameBn}
                      onChange={(e) => setCreateNameBn(e.target.value)}
                      placeholder="যেমন: ঢাকা লাক্সারি হেরিটেজ"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">URL Slug *</label>
                    <input
                      type="text"
                      required={createMode !== 'duplicate'}
                      value={createSlug}
                      onChange={(e) => setCreateSlug(e.target.value)}
                      placeholder="dhaka-luxury-heritage"
                      data-testid="create-template-slug-input"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Primary Category</label>
                    <select
                      value={createPrimaryCategory}
                      onChange={(e) => setCreatePrimaryCategory(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      <option value="General Store">General Store</option>
                      <option value="Fashion">Fashion</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Premium">Premium</option>
                      <option value="Promotional">Promotional</option>
                    </select>
                  </div>

                  {createMode === 'blank' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Layout Architecture</label>
                      <select
                        value={createLayoutArch}
                        onChange={(e) => setCreateLayoutArch(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="minimal">Minimal Clean</option>
                        <option value="premium">Premium Brand</option>
                        <option value="fashion">Fashion Lookbook</option>
                        <option value="electronics">Electronics Spec Grid</option>
                        <option value="beauty">Beauty & Lifestyle</option>
                        <option value="deals">Deal & Discount</option>
                        <option value="catalog">Catalog-First</option>
                        <option value="campaign">Campaign Showcase</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={createDescription}
                    onChange={(e) => setCreateDescription(e.target.value)}
                    placeholder="Describe the layout structure and ideal merchant use-case..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </>
            )}

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="submit-create-template-btn"
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {createMode === 'import_json'
                  ? 'Import JSON Template'
                  : createMode === 'duplicate'
                  ? 'Duplicate Template'
                  : 'Create & Open in Visual Studio'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          PUBLISHED / DRAFTS TABLE VIEW
      ========================================================================= */}
      {(activeTab === 'all_templates' || activeTab === 'published' || activeTab === 'drafts') && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-bold text-sm text-slate-900">
              {activeTab === 'published'
                ? 'Published Storefront Templates'
                : activeTab === 'drafts'
                ? 'Draft Storefront Templates'
                : 'All Master Templates Inventory'}
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              Total {filteredTemplates.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Template Name & Slug</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-center">Version</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Allowed Plans</th>
                  <th className="py-3 px-4 text-center">Stores Using</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTemplates.map((t) => {
                  const usage = usageStats[t.id] || { storeCount: 0 };
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{t.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">{t.slug} • {t.id}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {t.primaryCategory || t.categories.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        v{t.version}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            t.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex flex-wrap justify-center gap-1">
                          {t.allowedPlans.map((pl) => (
                            <span
                              key={pl}
                              className="px-1.5 py-0.2 rounded bg-slate-100 text-[10px] font-mono"
                            >
                              {pl}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                        {usage.storeCount}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openVisualEditorForTemplate(t)}
                            className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Customize
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTemplate(t);
                              setActiveTab('preview');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            Preview
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: TEMPLATE SETTINGS & METADATA EDIT
      ========================================================================= */}
      {activeTab === 'template_settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-6 max-w-3xl">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase">EDITING TEMPLATE</span>
              <h3 className="text-base font-bold text-slate-900">
                {selectedTemplate.name} ({selectedTemplate.id})
              </h3>
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold">
              v{selectedTemplate.version}
            </span>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Name (English)</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Name (বাংলা)</label>
                <input
                  type="text"
                  value={editNameBn}
                  onChange={(e) => setEditNameBn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Version Bump</label>
                <input
                  type="text"
                  value={editVersion}
                  onChange={(e) => setEditVersion(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900"
              />
            </div>

            {/* Version Changelog History */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700">Version Update History</label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedTemplate.changelog.map((cl, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-800">v{cl.version}</span>
                      <span className="text-slate-600">{cl.notes}</span>
                    </div>
                    <span className="text-slate-400 font-mono">{cl.date}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Back to Gallery
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: TEMPLATE USAGE ANALYTICS
      ========================================================================= */}
      {activeTab === 'usage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">TOTAL TEMPLATES</span>
              <div className="text-2xl font-black text-slate-900 font-mono">{templates.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-mono font-bold text-emerald-600 uppercase">PUBLISHED ACTIVE</span>
              <div className="text-2xl font-black text-emerald-600 font-mono">
                {templates.filter((t) => t.status === 'PUBLISHED').length}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-mono font-bold text-amber-600 uppercase">DRAFTS IN REVIEW</span>
              <div className="text-2xl font-black text-amber-600 font-mono">
                {templates.filter((t) => t.status === 'DRAFT').length}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
              <span className="text-[10px] font-mono font-bold text-indigo-600 uppercase">RESELLER STORES</span>
              <div className="text-2xl font-black text-indigo-600 font-mono">
                {allStores.length || 8}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Stores Breakdown per Template</h3>
            <div className="space-y-4">
              {templates.map((t) => {
                const u = usageStats[t.id] || { storeCount: 0, percentage: 0 };
                return (
                  <div key={t.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {t.name} (v{t.version})
                      </span>
                      <span className="font-mono text-slate-600">
                        {u.storeCount} stores ({u.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-slate-900 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(u.percentage, 5)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 7: LIVE TEMPLATE PREVIEW (Interactive Multi-Device Frame)
      ========================================================================= */}
      {activeTab === 'preview' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Previewing Template:</label>
              <select
                value={selectedTemplate.id}
                onChange={(e) => {
                  const found = templates.find((t) => t.id === e.target.value);
                  if (found) setSelectedTemplate(found);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 cursor-pointer"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (v{t.version}) - {t.status}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openVisualEditorForTemplate(selectedTemplate)}
                className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer"
              >
                Edit in Visual Studio
              </button>
            </div>

            {/* Device Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  previewDevice === 'tablet' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
                <span>Tablet (768px)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile (390px)</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-8 flex justify-center border border-slate-800 shadow-2xl overflow-x-auto min-h-[750px]">
            <div
              className={`bg-white rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 border border-slate-300 flex flex-col ${
                previewDevice === 'mobile'
                  ? 'w-[390px] min-h-[780px]'
                  : previewDevice === 'tablet'
                  ? 'w-[768px] min-h-[850px]'
                  : 'w-full max-w-6xl min-h-[850px]'
              }`}
            >
              <div className="bg-slate-100 border-b border-slate-200 px-3 py-2 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                </div>
                <div className="font-mono text-[11px] px-3 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                  https://zavoraexpress.com/preview/{selectedTemplate.slug}
                </div>
                <span className="text-[10px] font-mono font-bold text-indigo-600">
                  {selectedTemplate.id.toUpperCase()}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto">
                <StorefrontTemplateEngine
                  config={selectedTemplate.defaultSettings}
                  products={previewProducts}
                  lang={lang}
                  isPreview={true}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 8: 10-SECTION STUDIO OPTIONS GOVERNANCE (All 60 Modular Options)
      ========================================================================= */}
      {['studio_options', 'studio_defaults', 'studio_colors', 'studio_order_pages'].includes(activeTab) && (
        <div className="space-y-6" data-testid="admin-studio-options-panel">
          {/* Studio Options Search & Plan Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['ALL', 'FREE', 'STARTER', 'PRO', 'ENTERPRISE'].map((plan) => {
                  const active = selectedPlanFilter === plan;
                  return (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => setSelectedPlanFilter(plan)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {plan === 'ALL' ? 'All Plans' : `${plan} Plan`}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(studioSectionFilter === 'header' || studioSectionFilter === 'ALL') && (
                  <div
                    data-testid="admin-header-preview-viewport-toggle"
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setHeaderPreviewViewport('desktop')}
                      data-testid="admin-header-preview-desktop-btn"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                        headerPreviewViewport === 'desktop'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeaderPreviewViewport('mobile')}
                      data-testid="admin-header-preview-mobile-btn"
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                        headerPreviewViewport === 'mobile'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search section styles..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:outline-none w-48"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setAddOptionModalOpen(true)}
                  data-testid="admin-add-section-option-btn"
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? '+ নতুন অপশন' : '+ Add Option'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Dedicated Interactive Product Card Style Selector matching Reference Screenshots */}
          {studioSectionFilter === 'card' && (
            <div data-testid="admin-product-card-style-showcase" className="mb-4">
              <ProductCardStyleSection lang={lang} />
            </div>
          )}

          {filteredStudioOptions.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
              {lang === 'bn' ? 'কোনো ডিজাইন অপশন পাওয়া যায়নি।' : 'No design options match current filters.'}
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 ${
                studioSectionFilter === 'header'
                  ? 'md:grid-cols-2 gap-5'
                  : 'md:grid-cols-2 lg:grid-cols-3 gap-5'
              }`}
            >
              {filteredStudioOptions.map((opt) => {
                const storeUsageCount = studioOptionUsage[opt.id] || 0;
                const hdrCfg =
                  opt.section === 'header'
                    ? sanitizeHeaderStyleLayoutConfig(opt.headerConfig, opt.id as HeaderStyleId)
                    : null;
                const navCfg =
                  opt.section === 'nav'
                    ? sanitizeNavigationStyleLayoutConfig(opt.navConfig, opt.id as NavigationStyleId)
                    : null;

                return (
                  <div
                    key={opt.id}
                    data-testid={`admin-studio-option-card-${opt.id}`}
                    className={`bg-white rounded-2xl border p-4 shadow-2xs flex flex-col justify-between gap-3.5 transition-all ${
                      !opt.enabled ? 'border-slate-200 bg-slate-50/60 opacity-80' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-purple-50 text-purple-700 border border-purple-200">
                            {opt.section}
                          </span>
                          {opt.isDefault && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                              DEFAULT
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                              opt.published
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {opt.published ? 'PUBLISHED' : 'DRAFT'}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">v{opt.version}</span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {lang === 'bn' ? opt.nameBn : opt.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => handleOpenEditStudioOption(opt)}
                          data-testid={`admin-customize-${opt.section}-btn-${opt.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold cursor-pointer shadow-2xs transition shrink-0"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{lang === 'bn' ? 'কাস্টমাইজ ও প্রিভিউ' : 'Customize & Preview'}</span>
                        </button>
                      </div>

                      <div
                        className={`rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50/50 p-2 flex justify-center ${
                          (opt.section === 'header' && headerPreviewViewport === 'mobile') ||
                          (opt.section === 'nav' && navPreviewViewport === 'mobile')
                            ? 'max-w-[320px] mx-auto w-full'
                            : 'w-full'
                        }`}
                      >
                        <DesignOptionMiniPreview
                          option={opt}
                          previewViewport={
                            opt.section === 'nav' ? navPreviewViewport : headerPreviewViewport
                          }
                        />
                      </div>

                      {/* Compact Summary Tags for Header Configuration */}
                      {opt.section === 'header' && hdrCfg && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {hdrCfg.showAnnouncementBar
                              ? hdrCfg.announcementMode === 'MOVING'
                                ? lang === 'bn'
                                  ? 'অ্যানাউন্সমেন্ট: মুভিং'
                                  : 'Announcement: Moving'
                                : lang === 'bn'
                                ? 'অ্যানাউন্সমেন্ট: স্থির'
                                : 'Announcement: Static'
                              : lang === 'bn'
                              ? 'অ্যানাউন্সমেন্ট: বন্ধ'
                              : 'Announcement: Off'}
                          </span>
                          {hdrCfg.showAnnouncementBar && hdrCfg.showAnnouncementWhatsapp && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                              WhatsApp Highlight
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Logo: {hdrCfg.desktopLogoPosition} (D) / {hdrCfg.mobileLogoPosition} (M)
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {hdrCfg.showSearchBar
                              ? `Search: ${
                                  hdrCfg.desktopSearchPosition === 'BESIDE_LOGO' ? 'Beside' : 'Below'
                                } (D) / ${
                                  hdrCfg.mobileSearchPosition === 'BESIDE_LOGO' ? 'Beside' : 'Below'
                                } (M)`
                              : 'Search: Hidden'}
                          </span>
                        </div>
                      )}

                      {/* Compact Summary Tags for Navigation Configuration */}
                      {opt.section === 'nav' && navCfg && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {navCfg.stickyOnScroll
                              ? lang === 'bn'
                                ? 'স্টিকি: চালু'
                                : 'Sticky: On'
                              : lang === 'bn'
                              ? 'স্টিকি: বন্ধ'
                              : 'Sticky: Off'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                            {navCfg.mobileNavMode === 'BOTTOM_BAR'
                              ? lang === 'bn' ? 'মোবাইল: বটম বার' : 'Mobile: Bottom Bar'
                              : navCfg.mobileNavMode === 'SCROLLABLE_PILLS'
                              ? lang === 'bn' ? 'মোবাইল: স্ক্রোল পিল' : 'Mobile: Scroll Pills'
                              : lang === 'bn' ? 'মোবাইল: ড্রয়ার' : 'Mobile: Drawer'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Theme: {navCfg.themeVariant}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            Active: {navCfg.activeItemStyle}
                          </span>
                        </div>
                      )}

                      {/* Plan Access Badges */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {(['FREE', 'STARTER', 'PRO', 'ENTERPRISE'] as ResellerPlanTier[]).map((plan) => {
                            const allowed = opt.allowedPlans.includes(plan);
                            return (
                              <button
                                key={plan}
                                type="button"
                                onClick={() => handleToggleStudioOptionPlan(opt, plan)}
                                title={`Toggle ${plan} access for this style`}
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${
                                  allowed
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100'
                                    : 'bg-slate-100 text-slate-400 border border-slate-200 line-through opacity-60 hover:opacity-100'
                                }`}
                              >
                                {plan}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {!opt.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetStudioSectionDefault(opt)}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleStudioOptionPublish(opt)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              opt.published
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                          >
                            {opt.published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditStudioOption(opt)}
                            data-testid={`admin-edit-studio-option-${opt.id}`}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStudioOptionEnabled(opt)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              opt.enabled
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {opt.enabled ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {storeUsageCount} stores
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit / Customize Studio Option Modal (With Full Header Builder & Live Desktop/Mobile Preview) */}
      {editingStudioOption && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div
            data-testid="admin-edit-studio-option-modal"
            className={`bg-white rounded-2xl w-full ${
              ['header', 'nav', 'hero', 'footer', 'checkout_page', 'thank_you_page', 'track_order_page', 'category', 'card'].includes(editingStudioOption.section)
                ? 'max-w-3xl'
                : 'max-w-md'
            } p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase text-purple-700 font-bold bg-purple-50 px-2.5 py-0.5 rounded border border-purple-200">
                  {editingStudioOption.section.toUpperCase()}
                </span>
                <h3 className="font-bold text-base text-slate-900">
                  {lang === 'bn' ? editOptNameBn || editOptName : editOptName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudioOption(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean Name Fields (No Extra Description / Subtitle Clutter) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'স্টাইলের নাম (English)' : 'Style Name (English)'}
                </label>
                <input
                  type="text"
                  value={editOptName}
                  onChange={(e) => setEditOptName(e.target.value)}
                  data-testid="edit-studio-opt-name-en"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'স্টাইলের নাম (বাংলা)' : 'Style Name (বাংলা)'}
                </label>
                <input
                  type="text"
                  value={editOptNameBn}
                  onChange={(e) => setEditOptNameBn(e.target.value)}
                  data-testid="edit-studio-opt-name-bn"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>
            </div>

            {/* HEADER CUSTOMIZATION & LIVE PREVIEW (ONLY FOR HEADER OPTIONS) */}
            {editingStudioOption.section === 'header' && (
              <div className="space-y-4">
                {/* LIVE INTERACTIVE HEADER PREVIEW (DESKTOP & MOBILE SWITCHER) */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ হেডার প্রিভিউ' : 'Live Header Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setHeaderPreviewViewport('desktop')}
                        data-testid="modal-header-preview-desktop-btn"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          headerPreviewViewport === 'desktop'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeaderPreviewViewport('mobile')}
                        data-testid="modal-header-preview-mobile-btn"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          headerPreviewViewport === 'mobile'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div
                      className={`w-full transition-all ${
                        headerPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'
                      }`}
                    >
                      <InteractiveHeaderStylePreview
                        headerStyleId={editingStudioOption.id}
                        headerConfig={editOptHeaderConfig}
                        viewport={headerPreviewViewport}
                        storeName="ZAVORA Store"
                        lang={lang}
                        compact={false}
                      />
                    </div>
                  </div>
                </div>

                {/* 1. TOP ANNOUNCEMENT BAR SETTINGS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptHeaderConfig.showAnnouncementBar}
                        onChange={(e) =>
                          setEditOptHeaderConfig((prev) => ({
                            ...prev,
                            showAnnouncementBar: e.target.checked,
                          }))
                        }
                        data-testid="header-cfg-show-announcement-checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span>
                        {lang === 'bn'
                          ? 'উপরে অ্যানাউন্সমেন্ট টেক্সট বার থাকবে'
                          : 'Top Announcement Text Bar'}
                      </span>
                    </label>

                    {editOptHeaderConfig.showAnnouncementBar && (
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditOptHeaderConfig((prev) => ({
                              ...prev,
                              announcementMode: 'STATIC',
                            }))
                          }
                          data-testid="header-cfg-announcement-static-btn"
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                            editOptHeaderConfig.announcementMode === 'STATIC'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lang === 'bn' ? 'স্থির (Static)' : 'Static / Fixed'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditOptHeaderConfig((prev) => ({
                              ...prev,
                              announcementMode: 'MOVING',
                            }))
                          }
                          data-testid="header-cfg-announcement-moving-btn"
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                            editOptHeaderConfig.announcementMode === 'MOVING'
                              ? 'bg-purple-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lang === 'bn' ? 'মুভিং (Moving)' : 'Moving / Marquee'}
                        </button>
                      </div>
                    )}
                  </div>

                  {editOptHeaderConfig.showAnnouncementBar && (
                    <div className="space-y-3 pt-1 border-t border-slate-100">
                      {/* Text and Continuous Marquee Loop option */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-8">
                          <label className="block font-semibold text-slate-700 mb-1">
                            {lang === 'bn' ? 'অ্যানাউন্সমেন্ট টেক্সট' : 'Announcement Text'}
                          </label>
                          <input
                            type="text"
                            value={
                              lang === 'bn'
                                ? editOptHeaderConfig.announcementTextBn
                                : editOptHeaderConfig.announcementText
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditOptHeaderConfig((prev) => ({
                                ...prev,
                                announcementText: val,
                                announcementTextBn: val,
                              }));
                            }}
                            data-testid="header-cfg-announcement-text-input"
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:border-purple-600"
                          />
                        </div>

                        {editOptHeaderConfig.announcementMode === 'MOVING' && (
                          <div className="sm:col-span-4 flex items-end">
                            <label className="flex items-center gap-2 p-2 rounded-lg border border-purple-200 bg-purple-50/70 text-purple-900 font-semibold cursor-pointer w-full">
                              <input
                                type="checkbox"
                                checked={editOptHeaderConfig.announcementContinuousMarquee}
                                onChange={(e) =>
                                  setEditOptHeaderConfig((prev) => ({
                                    ...prev,
                                    announcementContinuousMarquee: e.target.checked,
                                  }))
                                }
                                data-testid="header-cfg-continuous-marquee-checkbox"
                                className="w-4 h-4 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                              />
                              <span className="text-[11px] leading-tight">
                                {lang === 'bn'
                                  ? 'রিসাইকেল মুভিং লুপ (Continuous Recycle)'
                                  : 'Continuous Recycle Loop'}
                              </span>
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Contact Selector (WhatsApp vs Phone Call vs None) */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <label className="block font-bold text-slate-800">
                          {lang === 'bn'
                            ? 'অ্যানাউন্সমেন্ট বারে কন্টাক্ট অ্যাকশন (WhatsApp বা ফোন কল)'
                            : 'Announcement Contact Action (WhatsApp / Direct Call)'}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              {
                                id: 'WHATSAPP' as AnnouncementContactType,
                                labelBn: 'হোয়াটসঅ্যাপ চ্যাট',
                                labelEn: 'WhatsApp Chat',
                                icon: 'wa',
                              },
                              {
                                id: 'PHONE' as AnnouncementContactType,
                                labelBn: 'সরাসরি ফোন কল',
                                labelEn: 'Direct Phone Call',
                                icon: 'tel',
                              },
                              {
                                id: 'NONE' as AnnouncementContactType,
                                labelBn: 'কোনোটিই নয়',
                                labelEn: 'None / Hidden',
                                icon: 'none',
                              },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  announcementContactType: item.id,
                                  showAnnouncementWhatsapp: item.id === 'WHATSAPP',
                                }))
                              }
                              data-testid={`header-cfg-contact-type-${item.id.toLowerCase()}`}
                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                                editOptHeaderConfig.announcementContactType === item.id
                                  ? item.id === 'WHATSAPP'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                    : item.id === 'PHONE'
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                    : 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
                            </button>
                          ))}
                        </div>

                        {editOptHeaderConfig.announcementContactType !== 'NONE' && (
                          <div className="pt-1.5">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {editOptHeaderConfig.announcementContactType === 'WHATSAPP'
                                ? lang === 'bn'
                                  ? 'হোয়াটসঅ্যাপ নম্বর (যেমন: 017XXXXXXXX)'
                                  : 'WhatsApp Phone Number (wa.me)'
                                : lang === 'bn'
                                ? 'কল করার নম্বর (Direct tel: URL)'
                                : 'Direct Hotline Phone Number'}
                            </label>
                            <input
                              type="text"
                              value={editOptHeaderConfig.announcementContactNumber || ''}
                              onChange={(e) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  announcementContactNumber: e.target.value,
                                }))
                              }
                              placeholder="017XXXXXXXX"
                              data-testid="header-cfg-contact-number-input"
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-slate-900 text-xs font-mono"
                            />
                            <p className="text-[10px] text-slate-500 mt-1">
                              {editOptHeaderConfig.announcementContactType === 'WHATSAPP'
                                ? lang === 'bn'
                                  ? 'ভিজিটর ক্লিক করলে স্বয়ংক্রিয়ভাবে WhatsApp চ্যাট খুলবে।'
                                  : 'Clicking opens WhatsApp chat via wa.me link directly.'
                                : lang === 'bn'
                                ? 'মোবাইলে ক্লিক করলে সরাসরি ডায়ালারে ফোন নম্বর চলে আসবে।'
                                : 'Clicking triggers direct phone call via tel: link.'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. LOGO POSITION (DESKTOP & MOBILE) */}
                <div className="rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">
                      {lang === 'bn'
                        ? 'লোগো পজিশন (ডেস্কটপ ভিউ)'
                        : 'Logo Position (Desktop View)'}
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'LEFT', labelBn: 'বাম কর্নারে', labelEn: 'Left Corner' },
                          { id: 'CENTER', labelBn: 'মাঝখানে', labelEn: 'Center' },
                          { id: 'RIGHT', labelBn: 'ডান কর্নারে', labelEn: 'Right Corner' },
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            setEditOptHeaderConfig((prev) => ({
                              ...prev,
                              desktopLogoPosition: pos.id,
                            }))
                          }
                          data-testid={`header-cfg-desktop-logo-${pos.id.toLowerCase()}`}
                          className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                            editOptHeaderConfig.desktopLogoPosition === pos.id
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'bn' ? pos.labelBn : pos.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">
                      {lang === 'bn'
                        ? 'লোগো পজিশন (মোবাইল ভিউ)'
                        : 'Logo Position (Mobile View)'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'LEFT', labelBn: 'বাম কর্নারে', labelEn: 'Left Corner' },
                          { id: 'CENTER', labelBn: 'মাঝখানে', labelEn: 'Center' },
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            setEditOptHeaderConfig((prev) => ({
                              ...prev,
                              mobileLogoPosition: pos.id,
                            }))
                          }
                          data-testid={`header-cfg-mobile-logo-${pos.id.toLowerCase()}`}
                          className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                            editOptHeaderConfig.mobileLogoPosition === pos.id
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'bn' ? pos.labelBn : pos.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. SEARCH BAR (CHECKBOX + DESKTOP & MOBILE POSITION + EXPANDABLE) */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editOptHeaderConfig.showSearchBar}
                      onChange={(e) =>
                        setEditOptHeaderConfig((prev) => ({
                          ...prev,
                          showSearchBar: e.target.checked,
                        }))
                      }
                      data-testid="header-cfg-show-search-checkbox"
                      className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      {lang === 'bn' ? 'সার্চ বার থাকবে (Show Search Bar)' : 'Show Search Bar'}
                    </span>
                  </label>

                  {editOptHeaderConfig.showSearchBar && (
                    <div className="space-y-3 pt-1 border-t border-slate-100">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1.5">
                            {lang === 'bn'
                              ? 'সার্চ বার পজিশন (ডেস্কটপ ভিউ)'
                              : 'Desktop Search Position'}
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                {
                                  id: 'BESIDE_LOGO',
                                  labelBn: 'লোগোর পাশে (সাইডে)',
                                  labelEn: 'Beside Logo',
                                },
                                {
                                  id: 'BELOW_LOGO',
                                  labelBn: 'লোগোর নিচে',
                                  labelEn: 'Below Logo',
                                },
                              ] as const
                            ).map((pos) => (
                              <button
                                key={pos.id}
                                type="button"
                                onClick={() =>
                                  setEditOptHeaderConfig((prev) => ({
                                    ...prev,
                                    desktopSearchPosition: pos.id,
                                  }))
                                }
                                data-testid={`header-cfg-desktop-search-${pos.id.toLowerCase()}`}
                                className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                                  editOptHeaderConfig.desktopSearchPosition === pos.id
                                    ? 'bg-purple-600 text-white border-purple-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {lang === 'bn' ? pos.labelBn : pos.labelEn}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1.5">
                            {lang === 'bn'
                              ? 'সার্চ বার পজিশন (মোবাইল ভিউ)'
                              : 'Mobile Search Position'}
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                {
                                  id: 'BESIDE_LOGO',
                                  labelBn: 'লোগোর পাশে (সাইডে)',
                                  labelEn: 'Beside Logo',
                                },
                                {
                                  id: 'BELOW_LOGO',
                                  labelBn: 'লোগোর নিচে',
                                  labelEn: 'Below Logo',
                                },
                              ] as const
                            ).map((pos) => (
                              <button
                                key={pos.id}
                                type="button"
                                onClick={() =>
                                  setEditOptHeaderConfig((prev) => ({
                                    ...prev,
                                    mobileSearchPosition: pos.id,
                                  }))
                                }
                                data-testid={`header-cfg-mobile-search-${pos.id.toLowerCase()}`}
                                className={`px-2.5 py-2 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                                  editOptHeaderConfig.mobileSearchPosition === pos.id
                                    ? 'bg-purple-600 text-white border-purple-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {lang === 'bn' ? pos.labelBn : pos.labelEn}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Expandable Search Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editOptHeaderConfig.mobileSearchExpandable}
                            onChange={(e) =>
                              setEditOptHeaderConfig((prev) => ({
                                ...prev,
                                mobileSearchExpandable: e.target.checked,
                              }))
                            }
                            data-testid="header-cfg-mobile-expandable-checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="text-[11px]">
                            {lang === 'bn'
                              ? 'মোবাইলে আইকন চাপলে সার্চ বার এক্সপ্যান্ড হবে'
                              : 'Expandable Search on Mobile (Icon Click)'}
                          </span>
                        </label>

                        <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editOptHeaderConfig.desktopSearchExpandable}
                            onChange={(e) =>
                              setEditOptHeaderConfig((prev) => ({
                                ...prev,
                                desktopSearchExpandable: e.target.checked,
                              }))
                            }
                            data-testid="header-cfg-desktop-expandable-checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="text-[11px]">
                            {lang === 'bn'
                              ? 'ডেস্কটপে মিনিমাইজড সার্চ আইকন (Expandable)'
                              : 'Expandable Search on Desktop'}
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. PERMANENT SIGN IN & ACTION ICONS PLACEMENTS (MAX 3 OPTIONAL ICONS) */}
                {(() => {
                  const activeOptionalCount = [
                    editOptHeaderConfig.showTrackOrder,
                    editOptHeaderConfig.showCartIcon,
                    editOptHeaderConfig.showWishlistIcon,
                    editOptHeaderConfig.showCallIcon,
                    editOptHeaderConfig.showHelpIcon,
                    editOptHeaderConfig.showLanguageToggle,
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
                    <div className="rounded-xl border border-slate-200 p-4 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {lang === 'bn'
                              ? 'অ্যাকশন আইকন ও স্বতন্ত্র প্লেসমেন্ট (Action Icons & Placements)'
                              : 'Action Icons & Independent Placements'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {lang === 'bn'
                              ? 'সাইন ইন বাটন সবসময় স্থায়ী থাকবে। অতিরিক্ত সর্বোচ্চ ৩টি অপশনাল আইকন নির্বাচন করা যাবে।'
                              : 'Sign In is permanently enabled. Choose up to 3 optional action icons.'}
                          </span>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            activeOptionalCount >= 3
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          {lang === 'bn'
                            ? `অপশনাল আইকন: ${activeOptionalCount} / ৩ (সক্রিয়)`
                            : `Optional Icons: ${activeOptionalCount} / 3 Active`}
                        </span>
                      </div>

                      {/* 4A. Permanent Locked Sign In Button */}
                      <div className="p-3 rounded-xl border border-purple-200 bg-purple-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={true}
                            disabled={true}
                            className="w-4 h-4 rounded border-purple-400 text-purple-600 cursor-not-allowed opacity-80"
                          />
                          <div>
                            <span className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{lang === 'bn' ? 'সাইন ইন / অ্যাকাউন্ট' : 'Sign In / Account'}</span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-600 text-white uppercase">
                                {lang === 'bn' ? 'স্থায়ী (Permanent)' : 'Permanent'}
                              </span>
                            </span>
                            <span className="text-[10px] text-purple-900/70 block">
                              {lang === 'bn'
                                ? 'ইউজারের অর্ডার হিস্ট্রি ও প্রোফাইল অ্যাক্সেসের জন্য স্থায়ী'
                                : 'Always available for customer order history and profiles'}
                            </span>
                          </div>
                        </div>

                        {/* Sign In Placement Selector */}
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] font-semibold text-slate-600 mr-1">
                            {lang === 'bn' ? 'পজিশন:' : 'Placement:'}
                          </span>
                          {(['HEADER_RIGHT', 'TOP_BAR_RIGHT', 'NAV_BAR'] as ActionItemPlacement[]).map(
                            (pl) => (
                              <button
                                key={pl}
                                type="button"
                                onClick={() =>
                                  setEditOptHeaderConfig((prev) => ({
                                    ...prev,
                                    signInPlacement: pl,
                                  }))
                                }
                                data-testid={`header-cfg-signin-pos-${pl.toLowerCase()}`}
                                className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                                  (editOptHeaderConfig.signInPlacement || 'HEADER_RIGHT') === pl
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {lang === 'bn' ? placementLabels[pl].bn : placementLabels[pl].en}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      {/* 4B. Optional Action Items List with individual placement selectors */}
                      <div className="space-y-2">
                        {(
                          [
                            {
                              key: 'cart',
                              labelBn: 'শপিং কার্ট / ব্যাগ',
                              labelEn: 'Shopping Cart',
                              checked: editOptHeaderConfig.showCartIcon,
                              placement: editOptHeaderConfig.cartPlacement || 'HEADER_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showCartIcon: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  cartPlacement: pl,
                                })),
                            },
                            {
                              key: 'wishlist',
                              labelBn: 'উইশলিস্ট (পছন্দের তালিকা)',
                              labelEn: 'Wishlist',
                              checked: editOptHeaderConfig.showWishlistIcon,
                              placement: editOptHeaderConfig.wishlistPlacement || 'HEADER_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showWishlistIcon: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  wishlistPlacement: pl,
                                })),
                            },
                            {
                              key: 'track',
                              labelBn: 'অর্ডার ট্র্যাকিং (Track Order)',
                              labelEn: 'Track Order',
                              checked: editOptHeaderConfig.showTrackOrder,
                              placement: editOptHeaderConfig.trackOrderPlacement || 'HEADER_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showTrackOrder: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  trackOrderPlacement: pl,
                                })),
                            },
                            {
                              key: 'call',
                              labelBn: 'হটলাইন / কল বাটন',
                              labelEn: 'Hotline / Call Button',
                              checked: editOptHeaderConfig.showCallIcon,
                              placement: editOptHeaderConfig.callPlacement || 'TOP_BAR_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showCallIcon: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  callPlacement: pl,
                                })),
                            },
                            {
                              key: 'help',
                              labelBn: 'কাস্টমার সাপোর্ট / হেল্প',
                              labelEn: 'Support / Help',
                              checked: editOptHeaderConfig.showHelpIcon,
                              placement: editOptHeaderConfig.helpPlacement || 'TOP_BAR_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showHelpIcon: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  helpPlacement: pl,
                                })),
                            },
                            {
                              key: 'lang',
                              labelBn: 'ভাষা পরিবর্তন (বাংলা / EN)',
                              labelEn: 'Language Switcher (বাংলা / EN)',
                              checked: editOptHeaderConfig.showLanguageToggle,
                              placement: editOptHeaderConfig.languagePlacement || 'TOP_BAR_RIGHT',
                              toggle: (val: boolean) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  showLanguageToggle: val,
                                })),
                              setPlacement: (pl: ActionItemPlacement) =>
                                setEditOptHeaderConfig((prev) => ({
                                  ...prev,
                                  languagePlacement: pl,
                                })),
                            },
                          ] as const
                        ).map((item) => {
                          const isCheckboxDisabled = !item.checked && !canAddMoreOptional;
                          return (
                            <div
                              key={item.key}
                              className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition ${
                                item.checked
                                  ? 'border-purple-200 bg-white shadow-2xs'
                                  : 'border-slate-200 bg-slate-50/50 opacity-80'
                              }`}
                            >
                              <label
                                className={`inline-flex items-center gap-2 cursor-pointer ${
                                  isCheckboxDisabled ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={item.checked}
                                  disabled={isCheckboxDisabled}
                                  onChange={(e) => item.toggle(e.target.checked)}
                                  data-testid={`header-cfg-item-toggle-${item.key}`}
                                  className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="font-semibold text-slate-800">
                                  {lang === 'bn' ? item.labelBn : item.labelEn}
                                </span>
                              </label>

                              {item.checked && (
                                <div className="flex items-center gap-1 self-end sm:self-auto">
                                  <span className="text-[10px] font-semibold text-slate-500 mr-1">
                                    {lang === 'bn' ? 'কোথায় বসবে:' : 'Placement:'}
                                  </span>
                                  {(['HEADER_RIGHT', 'TOP_BAR_RIGHT', 'NAV_BAR'] as ActionItemPlacement[]).map(
                                    (pl) => (
                                      <button
                                        key={pl}
                                        type="button"
                                        onClick={() => item.setPlacement(pl)}
                                        data-testid={`header-cfg-${item.key}-pos-${pl.toLowerCase()}`}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                                          item.placement === pl
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                      >
                                        {lang === 'bn' ? placementLabels[pl].bn : placementLabels[pl].en}
                                      </button>
                                    )
                                  )}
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
            )}

            {/* ========================================================================= */}
            {/* NAVIGATION CUSTOMIZATION & LIVE PREVIEW (ONLY FOR NAV OPTIONS)            */}
            {/* ========================================================================= */}
            {editingStudioOption.section === 'nav' && (
              <div className="space-y-4" data-testid="admin-nav-customizer-panel">
                {/* LIVE INTERACTIVE NAVIGATION PREVIEW (DESKTOP & MOBILE SWITCHER) */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ নেভিগেশন প্রিভিউ' : 'Live Navigation Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setNavPreviewViewport('desktop')}
                        data-testid="modal-nav-preview-desktop-btn"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          navPreviewViewport === 'desktop'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNavPreviewViewport('mobile')}
                        data-testid="modal-nav-preview-mobile-btn"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          navPreviewViewport === 'mobile'
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div
                      className={`w-full transition-all ${
                        navPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'
                      }`}
                    >
                      <InteractiveNavigationStylePreview
                        navStyleId={editingStudioOption.id as NavigationStyleId}
                        navConfig={editOptNavConfig}
                        viewport={navPreviewViewport}
                        storeName="ZAVORA Store"
                        lang={lang}
                        compact={false}
                      />
                    </div>
                  </div>
                </div>

                {/* 1. GENERAL & BEHAVIOR SETTINGS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <span className="font-bold text-slate-900 block">
                    {lang === 'bn' ? '১. স্টিকি ও ভিজ্যুয়াল ব্যাজ সেটিংস' : '1. Behavior & Badges'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptNavConfig.stickyOnScroll}
                        onChange={(e) =>
                          setEditOptNavConfig((prev) => ({
                            ...prev,
                            stickyOnScroll: e.target.checked,
                          }))
                        }
                        data-testid="nav-cfg-sticky-checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span>
                        {lang === 'bn' ? 'স্ক্রোলে স্টিকি (Sticky on Scroll)' : 'Sticky on Scroll'}
                      </span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptNavConfig.showBadges}
                        onChange={(e) =>
                          setEditOptNavConfig((prev) => ({
                            ...prev,
                            showBadges: e.target.checked,
                          }))
                        }
                        data-testid="nav-cfg-badges-checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span>{lang === 'bn' ? 'HOT / NEW ব্যাজ প্রদর্শন' : 'Show HOT / NEW Badges'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptNavConfig.showIcons}
                        onChange={(e) =>
                          setEditOptNavConfig((prev) => ({
                            ...prev,
                            showIcons: e.target.checked,
                          }))
                        }
                        data-testid="nav-cfg-icons-checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span>{lang === 'bn' ? 'লিংকে আইকন প্রদর্শন' : 'Show Item Icons'}</span>
                    </label>
                  </div>
                </div>

                {/* 2. NAVIGATION BUTTONS & INDEPENDENT PLACEMENTS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {lang === 'bn' ? '২. ন্যাভিগেশন লিংক ও বাটন প্লেসমেন্ট' : '2. Navigation Links & Placements'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {lang === 'bn'
                        ? 'প্রতিটি বাটনের জন্য বামে, মাঝে বা ডানে পজিশন নির্ধারণ করুন।'
                        : 'Choose which buttons are active and assign their alignment (Left, Center, Right).'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(
                      [
                        {
                          key: 'categories_dropdown' as NavItemKey,
                          labelBn: 'ক্যাটাগরি ড্রপডাউন মেনু',
                          labelEn: 'Categories Dropdown',
                          checked: editOptNavConfig.showCategoriesDropdown,
                          placement: editOptNavConfig.categoriesPlacement || 'LEFT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showCategoriesDropdown: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, categoriesPlacement: pl })),
                        },
                        {
                          key: 'home' as NavItemKey,
                          labelBn: 'হোম পেজ লিংক',
                          labelEn: 'Home Link',
                          checked: editOptNavConfig.showHomeLink,
                          placement: editOptNavConfig.homePlacement || 'LEFT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showHomeLink: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, homePlacement: pl })),
                        },
                        {
                          key: 'all_products' as NavItemKey,
                          labelBn: 'সকল প্রোডাক্ট (All Products)',
                          labelEn: 'All Products',
                          checked: editOptNavConfig.showAllProducts,
                          placement: editOptNavConfig.allProductsPlacement || 'LEFT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showAllProducts: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, allProductsPlacement: pl })),
                        },
                        {
                          key: 'flash_deals' as NavItemKey,
                          labelBn: 'ফ্ল্যাশ ডিলস (Flash Deals)',
                          labelEn: 'Flash Deals (Hot)',
                          checked: editOptNavConfig.showFlashDeals,
                          placement: editOptNavConfig.flashDealsPlacement || 'CENTER',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showFlashDeals: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, flashDealsPlacement: pl })),
                        },
                        {
                          key: 'track_order' as NavItemKey,
                          labelBn: 'অর্ডার ট্র্যাক লিংক',
                          labelEn: 'Track Order',
                          checked: editOptNavConfig.showTrackOrder,
                          placement: editOptNavConfig.trackOrderPlacement || 'RIGHT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showTrackOrder: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, trackOrderPlacement: pl })),
                        },
                        {
                          key: 'customer_support' as NavItemKey,
                          labelBn: 'কাস্টমার সাপোর্ট',
                          labelEn: 'Customer Support',
                          checked: editOptNavConfig.showCustomerSupport,
                          placement: editOptNavConfig.customerSupportPlacement || 'RIGHT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showCustomerSupport: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, customerSupportPlacement: pl })),
                        },
                        {
                          key: 'app_offer' as NavItemKey,
                          labelBn: 'অ্যাপ অফার (App Offer)',
                          labelEn: 'App Offer (New)',
                          checked: editOptNavConfig.showAppOffer,
                          placement: editOptNavConfig.appOfferPlacement || 'RIGHT',
                          toggle: (v: boolean) =>
                            setEditOptNavConfig((p) => ({ ...p, showAppOffer: v })),
                          setPlacement: (pl: NavItemPlacement) =>
                            setEditOptNavConfig((p) => ({ ...p, appOfferPlacement: pl })),
                        },
                      ] as const
                    ).map((item) => (
                      <div
                        key={item.key}
                        className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition ${
                          item.checked
                            ? 'border-purple-200 bg-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50/50 opacity-75'
                        }`}
                      >
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={(e) => item.toggle(e.target.checked)}
                            data-testid={`nav-cfg-item-toggle-${item.key}`}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="font-semibold text-slate-800">
                            {lang === 'bn' ? item.labelBn : item.labelEn}
                          </span>
                        </label>

                        {item.checked && (
                          <div className="flex items-center gap-1 self-end sm:self-auto">
                            <span className="text-[10px] font-semibold text-slate-500 mr-1">
                              {lang === 'bn' ? 'প্লেসমেন্ট:' : 'Align:'}
                            </span>
                            {(['LEFT', 'CENTER', 'RIGHT'] as NavItemPlacement[]).map((pl) => (
                              <button
                                key={pl}
                                type="button"
                                onClick={() => item.setPlacement(pl)}
                                data-testid={`nav-cfg-${item.key}-align-${pl.toLowerCase()}`}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                                  item.placement === pl
                                    ? 'bg-purple-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {pl === 'LEFT'
                                  ? lang === 'bn' ? 'বাম' : 'Left'
                                  : pl === 'CENTER'
                                  ? lang === 'bn' ? 'মাঝ' : 'Center'
                                  : lang === 'bn' ? 'ডান' : 'Right'}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. THEME VARIANT & ACTIVE ITEM STYLE */}
                <div className="rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">
                      {lang === 'bn' ? 'ন্যাভিগেশন থিম স্টাইল' : 'Navigation Theme Variant'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'LIGHT' as NavThemeVariant, labelBn: 'লাইট সারফেস', labelEn: 'Clean Light' },
                          { id: 'DARK' as NavThemeVariant, labelBn: 'ডার্ক ড্রামেটিক', labelEn: 'Dark Accent' },
                          { id: 'BRAND_PRIMARY' as NavThemeVariant, labelBn: 'ব্র্যান্ড প্রাইমারি', labelEn: 'Brand Primary' },
                          { id: 'GLASS' as NavThemeVariant, labelBn: 'গ্লাস ইফেক্ট', labelEn: 'Glass Backdrop' },
                          { id: 'CLEAN_BORDER' as NavThemeVariant, labelBn: 'মিনিমাল বর্ডার', labelEn: 'Border Minimal' },
                        ] as const
                      ).map((tv) => (
                        <button
                          key={tv.id}
                          type="button"
                          onClick={() => setEditOptNavConfig((p) => ({ ...p, themeVariant: tv.id }))}
                          data-testid={`nav-cfg-theme-${tv.id.toLowerCase()}`}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition text-left ${
                            editOptNavConfig.themeVariant === tv.id
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'bn' ? tv.labelBn : tv.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1.5">
                      {lang === 'bn' ? 'অ্যাক্টিভ আইটেম হাইলাইট স্টাইল' : 'Active Item Highlight Style'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'PILL' as NavActiveStyle, labelBn: 'সলিড পিল', labelEn: 'Solid Pill' },
                          { id: 'UNDERLINE' as NavActiveStyle, labelBn: 'রঙিন আন্ডারলাইন', labelEn: 'Underline' },
                          { id: 'BOLD_TAG' as NavActiveStyle, labelBn: 'বোল্ড ট্যাগ', labelEn: 'Bold Tag' },
                          { id: 'CONTAINER' as NavActiveStyle, labelBn: 'বক্সড কন্টেইনার', labelEn: 'Boxed Container' },
                        ] as const
                      ).map((as) => (
                        <button
                          key={as.id}
                          type="button"
                          onClick={() => setEditOptNavConfig((p) => ({ ...p, activeItemStyle: as.id }))}
                          data-testid={`nav-cfg-activestyle-${as.id.toLowerCase()}`}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition text-left ${
                            editOptNavConfig.activeItemStyle === as.id
                              ? 'bg-purple-600 text-white border-purple-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'bn' ? as.labelBn : as.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. MOBILE NAVIGATION MODE */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs bg-white">
                  <label className="block font-bold text-slate-800">
                    {lang === 'bn' ? '৪. মোবাইল স্ক্রিন ন্যাভিগেশন মোড' : '4. Mobile Screen Navigation Mode'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'BOTTOM_BAR' as MobileNavMode,
                          labelBn: 'অ্যাপের মতো বটম বার',
                          labelEn: 'App-Style Bottom Bar',
                          descBn: 'মোবাইলের নিচে ফিক্সড বার থাকে',
                          descEn: 'Fixed floating bar at bottom',
                        },
                        {
                          id: 'SCROLLABLE_PILLS' as MobileNavMode,
                          labelBn: 'স্ক্রোলেবল পিলস',
                          labelEn: 'Scrollable Pills',
                          descBn: 'আড়াআড়ি সুইপ করার সুবিধা',
                          descEn: 'Horizontal swipe pills',
                        },
                        {
                          id: 'HAMBURGER_DRAWER' as MobileNavMode,
                          labelBn: 'হ্যামবার্গার ড্রয়ার',
                          labelEn: 'Hamburger Drawer',
                          descBn: 'মেনু চাপলে পাশ থেকে স্লাইড হবে',
                          descEn: 'Slide-in side drawer menu',
                        },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setEditOptNavConfig((p) => ({ ...p, mobileNavMode: m.id }))}
                        data-testid={`nav-cfg-mobilemode-${m.id.toLowerCase()}`}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          editOptNavConfig.mobileNavMode === m.id
                            ? 'bg-purple-50 border-purple-600 text-purple-950 ring-2 ring-purple-600/20'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="font-bold text-xs block">
                          {lang === 'bn' ? m.labelBn : m.labelEn}
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {lang === 'bn' ? m.descBn : m.descEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* HERO BANNER CUSTOMIZATION & LIVE PREVIEW */}
            {editingStudioOption.section === 'hero' && (
              <div className="space-y-4" data-testid="admin-hero-customizer-panel">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ হিরো ব্যানার প্রিভিউ' : 'Live Hero Banner Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setHeroPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          heroPreviewViewport === 'desktop' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          heroPreviewViewport === 'mobile' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className={`w-full transition-all ${heroPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'}`}>
                      <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-900 p-6 text-white text-center space-y-3 shadow-md">
                        <h2 className="text-lg font-extrabold tracking-tight">{editOptHeroConfig.heading}</h2>
                        <p className="text-xs opacity-90 max-w-md mx-auto">{editOptHeroConfig.subtitle}</p>
                        <button type="button" className="px-5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md inline-block">
                          {editOptHeroConfig.ctaLabel} →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {lang === 'bn' ? 'হিরো টেক্সট ও কল-টু-অ্যাকশন বোতাম' : 'Hero Headline, Subtitle & Call-to-Action'}
                  </h4>

                  <div className="space-y-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'হেডলাইন (Headline)' : 'Headline'}
                      </label>
                      <input
                        type="text"
                        value={editOptHeroConfig.heading}
                        onChange={(e) => setEditOptHeroConfig((p) => ({ ...p, heading: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'সাবটাইটেল (Subtitle)' : 'Subtitle'}
                      </label>
                      <input
                        type="text"
                        value={editOptHeroConfig.subtitle}
                        onChange={(e) => setEditOptHeroConfig((p) => ({ ...p, subtitle: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'বাটন লেবেল (CTA Label)' : 'Button Label'}
                        </label>
                        <input
                          type="text"
                          value={editOptHeroConfig.ctaLabel}
                          onChange={(e) => setEditOptHeroConfig((p) => ({ ...p, ctaLabel: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {lang === 'bn' ? 'বাটন লিংক (CTA Destination)' : 'Button Link'}
                        </label>
                        <input
                          type="text"
                          value={editOptHeroConfig.ctaDestination}
                          onChange={(e) => setEditOptHeroConfig((p) => ({ ...p, ctaDestination: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FOOTER CUSTOMIZATION & LIVE PREVIEW */}
            {editingStudioOption.section === 'footer' && (
              <div className="space-y-4" data-testid="admin-footer-customizer-panel">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ ফুটার স্টাইল প্রিভিউ' : 'Live Footer Style Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setFooterPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          footerPreviewViewport === 'desktop' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFooterPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          footerPreviewViewport === 'mobile' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className={`w-full transition-all ${footerPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'}`}>
                      <InteractiveFooterStylePreview
                        footerStyleId={editingStudioOption.id}
                        footerConfig={editOptFooterConfig}
                        viewport={footerPreviewViewport}
                        storeName="ZAVORA Store"
                        lang={lang}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {lang === 'bn' ? 'ফুটার এলিমেন্ট ভিজিবিলিটি' : 'Footer Element Controls'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showNewsletter}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showNewsletter: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'নিউজলেটার সাবস্ক্রিপশন বার' : 'Show Newsletter Bar'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showQuickLinks}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showQuickLinks: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'কুইক লিংকস' : 'Show Quick Links'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showCategoriesLinks}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showCategoriesLinks: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'ক্যাটাগরি লিংকস' : 'Show Categories Links'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showContactInfo}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showContactInfo: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'যোগাযোগ তথ্য (Phone, Address)' : 'Show Contact Details'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showSocialLinks}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showSocialLinks: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'সোশ্যাল মিডিয়া আইকন' : 'Show Social Icons'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptFooterConfig.showPaymentBadges}
                        onChange={(e) => setEditOptFooterConfig((p) => ({ ...p, showPaymentBadges: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'পেমেন্ট গেটওয়ে ব্যাজ (bKash/COD)' : 'Show Payment Badges'}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* CHECKOUT PAGE CUSTOMIZATION & LIVE PREVIEW */}
            {editingStudioOption.section === 'checkout_page' && (
              <div className="space-y-4" data-testid="admin-checkout-customizer-panel">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ চেকআউট পেইজ প্রিভিউ' : 'Live Checkout Page Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setCheckoutPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          checkoutPreviewViewport === 'desktop' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckoutPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          checkoutPreviewViewport === 'mobile' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className={`w-full transition-all ${checkoutPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'}`}>
                      <InteractiveCheckoutStylePreview
                        checkoutStyleId={editingStudioOption.id}
                        checkoutConfig={editOptCheckoutConfig}
                        viewport={checkoutPreviewViewport}
                        lang={lang}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {lang === 'bn' ? 'চেকআউট পেজ এলিমেন্টস' : 'Checkout Page Elements'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptCheckoutConfig.showExpressCodBanner}
                        onChange={(e) => setEditOptCheckoutConfig((p) => ({ ...p, showExpressCodBanner: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? '১-ক্লিক ক্যাশ অন ডেলিভারি ব্যানার' : 'Show 1-Click COD Banner'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptCheckoutConfig.showOrderSummaryBox}
                        onChange={(e) => setEditOptCheckoutConfig((p) => ({ ...p, showOrderSummaryBox: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'অর্ডার সামারি বক্স (পণ্য ও দাম)' : 'Show Order Summary Box'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptCheckoutConfig.showDistrictSelector}
                        onChange={(e) => setEditOptCheckoutConfig((p) => ({ ...p, showDistrictSelector: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'ডেলিভারি এরিয়া / জেলা সিলেক্টর' : 'Show District Area Selector'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptCheckoutConfig.showPromoCoupon}
                        onChange={(e) => setEditOptCheckoutConfig((p) => ({ ...p, showPromoCoupon: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'প্রোমো কুপন কোড ফিল্ড' : 'Show Promo Coupon Field'}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* THANK YOU PAGE CUSTOMIZATION & LIVE PREVIEW */}
            {editingStudioOption.section === 'thank_you_page' && (
              <div className="space-y-4" data-testid="admin-thankyou-customizer-panel">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ থ্যাংক ইউ পেজ প্রিভিউ' : 'Live Thank You Page Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setThankYouPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          thankYouPreviewViewport === 'desktop' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setThankYouPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          thankYouPreviewViewport === 'mobile' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className={`w-full transition-all ${thankYouPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'}`}>
                      <InteractiveThankYouStylePreview
                        thankYouStyleId={editingStudioOption.id}
                        thankYouConfig={editOptThankYouConfig}
                        viewport={thankYouPreviewViewport}
                        lang={lang}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {lang === 'bn' ? 'থ্যাংক ইউ পেজ এলিমেন্টস' : 'Thank You Page Elements'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptThankYouConfig.showOrderDetailsSummary}
                        onChange={(e) => setEditOptThankYouConfig((p) => ({ ...p, showOrderDetailsSummary: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্ট বিবরণ (#KX-9042, ছবি, দাম)' : 'Show Order Details Summary'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptThankYouConfig.showDeliveryAddressDetails}
                        onChange={(e) => setEditOptThankYouConfig((p) => ({ ...p, showDeliveryAddressDetails: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'ডেলিভারি ঠিকানা ও কুরিয়ার তথ্য' : 'Show Delivery Address Details'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptThankYouConfig.showPdfInvoiceButton}
                        onChange={(e) => setEditOptThankYouConfig((p) => ({ ...p, showPdfInvoiceButton: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'ইনভয়েস ডাউনলোড বাটন (PDF)' : 'Show PDF Invoice Download Button'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptThankYouConfig.showWhatsappConfirmationButton}
                        onChange={(e) => setEditOptThankYouConfig((p) => ({ ...p, showWhatsappConfirmationButton: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপ কনফার্মেশন বাটন' : 'Show WhatsApp Confirmation Button'}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TRACK ORDER PAGE CUSTOMIZATION & LIVE PREVIEW */}
            {editingStudioOption.section === 'track_order_page' && (
              <div className="space-y-4" data-testid="admin-trackorder-customizer-panel">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'bn' ? 'লাইভ ট্রাক অর্ডার পেজ প্রিভিউ' : 'Live Track Order Page Preview'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setTrackOrderPreviewViewport('desktop')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          trackOrderPreviewViewport === 'desktop' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'ডেস্কটপ ভিউ' : 'Desktop View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrackOrderPreviewViewport('mobile')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                          trackOrderPreviewViewport === 'mobile' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'মোবাইল ভিউ' : 'Mobile View'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className={`w-full transition-all ${trackOrderPreviewViewport === 'mobile' ? 'max-w-[375px]' : 'w-full'}`}>
                      <InteractiveTrackOrderStylePreview
                        trackOrderStyleId={editingStudioOption.id}
                        trackOrderConfig={editOptTrackOrderConfig}
                        viewport={trackOrderPreviewViewport}
                        lang={lang}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs bg-white">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {lang === 'bn' ? 'ট্রাক অর্ডার পেজ এলিমেন্টস' : 'Track Order Page Elements'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptTrackOrderConfig.showLookupForm}
                        onChange={(e) => setEditOptTrackOrderConfig((p) => ({ ...p, showLookupForm: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'অর্ডার আইডি / মোবাইল লুকআপ ইনপুট' : 'Show Order Lookup Form'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptTrackOrderConfig.showCourierTimeline}
                        onChange={(e) => setEditOptTrackOrderConfig((p) => ({ ...p, showCourierTimeline: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'স্টেপ-বাই-স্টেপ কুরিয়ার টাইমলাইন' : 'Show Courier Stepper Timeline'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptTrackOrderConfig.showOrderDetailsSummary}
                        onChange={(e) => setEditOptTrackOrderConfig((p) => ({ ...p, showOrderDetailsSummary: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'অর্ডারকৃত প্রোডাক্ট বিবরণ (#KX-9042)' : 'Show Product Details Summary'}</span>
                    </label>

                    <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editOptTrackOrderConfig.showDeliveryAddressDetails}
                        onChange={(e) => setEditOptTrackOrderConfig((p) => ({ ...p, showDeliveryAddressDetails: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-purple-600"
                      />
                      <span>{lang === 'bn' ? 'ডেলিভারি ঠিকানা ও কুরিয়ার প্রোভাইডার' : 'Show Delivery Address & Courier'}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingStudioOption(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSaveStudioOptionEdit}
                data-testid="save-studio-option-edit-btn"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                {lang === 'bn' ? 'সেভ করুন' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Section Option Modal */}
      {addOptionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreateStudioOption}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                  NEW MODULAR SECTION OPTION
                </span>
                <h3 className="font-bold text-base text-slate-900 mt-1">
                  {lang === 'bn' ? 'নতুন ডিজাইন অপশন তৈরি করুন' : 'Add New Section Design Option'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddOptionModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Section (১০টি সেকশনের একটি নির্বাচন করুন) *
                </label>
                <select
                  value={newOptSection}
                  onChange={(e) => setNewOptSection(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900"
                >
                  {STUDIO_SECTIONS_META.filter((s) => s.key !== 'info').map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.shortLabelEn} ({s.shortLabelBn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Style Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={newOptName}
                    onChange={(e) => setNewOptName(e.target.value)}
                    placeholder="e.g. Elegant Glass Floating Header"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Style Name (বাংলা)</label>
                  <input
                    type="text"
                    value={newOptNameBn}
                    onChange={(e) => setNewOptNameBn(e.target.value)}
                    placeholder="যেমন: এলিগ্যান্ট গ্লাস হেডার"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description (English)</label>
                <textarea
                  rows={2}
                  value={newOptDesc}
                  onChange={(e) => setNewOptDesc(e.target.value)}
                  placeholder="Describe the layout, animations, conversion benefits..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">বিবরণ (বাংলা)</label>
                <textarea
                  rows={2}
                  value={newOptDescBn}
                  onChange={(e) => setNewOptDescBn(e.target.value)}
                  placeholder="এই লেআউটের সুবিধা ও বৈশিষ্ট্য বাংলায় লিখুন..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Allowed Reseller Plans</label>
                <div className="flex flex-wrap gap-2">
                  {(['FREE', 'STARTER', 'PRO', 'ENTERPRISE'] as ResellerPlanTier[]).map((plan) => {
                    const isChecked = newOptAllowedPlans.includes(plan);
                    return (
                      <label
                        key={plan}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-mono font-bold cursor-pointer transition ${
                          isChecked
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewOptAllowedPlans([...newOptAllowedPlans, plan]);
                            } else {
                              setNewOptAllowedPlans(newOptAllowedPlans.filter((p) => p !== plan));
                            }
                          }}
                          className="rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span>{plan}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAddOptionModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                Create Section Option
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Version History & Rollback Modal */}
      {versionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Template Version History — {selectedTemplate.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Restore any previous template snapshot without overwriting active reseller store customizations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVersionModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {(selectedTemplate.changelog || []).map((snap, idx) => (
                <div
                  key={`${snap.version}-${idx}`}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 bg-slate-50/60"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-purple-700">v{snap.version}</span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(snap.date).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-0.5">{snap.notes}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreVersion(snap.version)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section Deletion Confirmation Modal */}
      {sectionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Remove Section from Template?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove{' '}
              <strong>{SECTION_LABELS[sectionToDelete]?.labelEn || sectionToDelete}</strong> from this template's section order? You can re-add it later from the Sections panel.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSectionToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSection}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Remove Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish / Unpublish / Archive Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Confirm {confirmModal.type} Action
                </h3>
                <p className="text-xs text-slate-500">
                  Template: <span className="font-semibold text-slate-800">{confirmModal.template.name}</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {confirmModal.type === 'PUBLISH' &&
                'Publishing this template makes it immediately accessible to all eligible resellers in their Landing Page Templates gallery.'}
              {confirmModal.type === 'UNPUBLISH' &&
                'Unpublishing will hide this template from new reseller selections. Existing stores using this template will continue uninterrupted.'}
              {confirmModal.type === 'ARCHIVE' &&
                'Archiving will disable this template. This action is only permitted when 0 stores are actively using it.'}
            </p>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Confirm {confirmModal.type}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
