import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Layers,
  Palette,
  Plus,
  Search,
  Settings2,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  StoreTemplateRecord,
  archiveMasterTemplate,
  calculateTemplateUsageStats,
  createMasterTemplate,
  duplicateMasterTemplate,
  getMasterTemplates,
  toggleMasterTemplatePublish,
} from '../../utils/themeTemplates';
import {
  DesignOptionItem,
  STUDIO_SECTIONS_META,
  StudioSectionKey,
  loadLocalGlobalDesignLibrary,
  saveLocalGlobalDesignLibrary,
} from '../../utils/themeDesignStudio';
import { TemplateArchitectureMiniature } from '../storefront-templates/TemplateArchitectureMiniature';
import { DesignOptionMiniPreview } from '../StorefrontDynamicRenderer';
import { AdminThemeDesignManager } from '../AdminThemeDesignManager';
import { LanguageCode } from '../../utils/businessRules';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminThemesCatalogViewProps {
  lang: LanguageCode;
  mode: 'LANDING_PAGE_TEMPLATES' | 'THEME_DESIGN';
  allStores?: Array<{ id: string; name: string; themeTemplateId?: string }>;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
}

const COMPETITOR_SCRUB_MAP: Array<[RegExp, string]> = [
  [/দারাজ/g, 'মার্কেটপ্লেস'],
  [/চালডাল/g, 'কুইক-সার্চ'],
  [/পিকাবু/g, 'ডার্ক কনট্রাস্ট'],
  [/রকমারি/g, 'ক্যাটালগ রিবন'],
  [/আজকেরডিল/g, 'প্রোমো বার'],
  [/\bdaraz\b/gi, 'Marketplace'],
  [/\bchaldal\b/gi, 'QuickSearch'],
  [/\bpickaboo\b/gi, 'DarkContrast'],
  [/\brokomari\b/gi, 'CatalogRibbon'],
  [/\bajkerdeal\b/gi, 'PromoBar'],
];

function cleanCompetitorText(raw?: string | null): string {
  let out = String(raw || '');
  for (const [re, rep] of COMPETITOR_SCRUB_MAP) out = out.replace(re, rep);
  return out;
}

const TEMPLATE_CATEGORY_BN: Record<string, string> = {
  MINIMAL: 'মিনিমাল',
  FASHION: 'ফ্যাশন',
  ELECTRONICS: 'ইলেকট্রনিক্স',
  BEAUTY: 'বিউটি ও কেয়ার',
  GROCERY: 'গ্রোসারি',
  LUXURY: 'লাক্সারি',
  GENERAL: 'সাধারণ',
  SPORTS: 'স্পোর্টস',
  HOME: 'হোম ও লিভিং',
  KIDS: 'কিডস ও খেলনা',
  BOOKS: 'বই ও স্টেশনারি',
};

function getTemplateCategoryLabelBn(cat?: string | null): string {
  const key = String(cat || 'GENERAL').toUpperCase();
  return TEMPLATE_CATEGORY_BN[key] || 'সাধারণ';
}

export const AdminThemesCatalogView: React.FC<AdminThemesCatalogViewProps> = ({
  lang,
  mode,
  allStores = [],
  onFeedback,
}) => {
  const [showFullStudio, setShowFullStudio] = useState(false);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const [previewTemplate, setPreviewTemplate] = useState<StoreTemplateRecord | null>(null);
  const [previewOption, setPreviewOption] = useState<DesignOptionItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newNameBn, setNewNameBn] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newCategory, setNewCategory] = useState('MINIMAL');
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const notify = (type: 'success' | 'error', text: string) => onFeedback?.(type, text);

  // Load templates (LANDING_PAGE_TEMPLATES mode)
  const templates = useMemo(() => {
    void revision;
    if (mode !== 'LANDING_PAGE_TEMPLATES') return [];
    return getMasterTemplates().filter((t) => t.status !== 'ARCHIVED');
  }, [mode, revision]);

  const templateUsage = useMemo(() => {
    if (mode !== 'LANDING_PAGE_TEMPLATES') return {} as Record<string, { storeCount: number; percentage: number }>;
    return calculateTemplateUsageStats(templates, allStores as any);
  }, [mode, templates, allStores]);

  // Load design options (THEME_DESIGN mode)
  const library = useMemo(() => {
    void revision;
    return loadLocalGlobalDesignLibrary();
  }, [revision]);

  const themeOptions = useMemo(() => {
    if (mode !== 'THEME_DESIGN') return [];
    return (library.options || []).map((opt) => ({
      ...opt,
      name: cleanCompetitorText(opt.name),
      nameBn: cleanCompetitorText(opt.nameBn),
      description: cleanCompetitorText(opt.description),
      descriptionBn: cleanCompetitorText(opt.descriptionBn),
    }));
  }, [mode, library]);

  const sectionLabelMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of STUDIO_SECTIONS_META) m.set(s.key, s.shortLabelBn);
    return m;
  }, []);

  const categories = useMemo(() => {
    if (mode === 'LANDING_PAGE_TEMPLATES') {
      const set = new Set<string>();
      for (const t of templates) set.add(String(t.primaryCategory || t.categories?.[0] || 'GENERAL').toUpperCase());
      return Array.from(set).map((k) => ({ key: k, label: getTemplateCategoryLabelBn(k) }));
    }
    return STUDIO_SECTIONS_META.map((s) => ({ key: s.key, label: s.shortLabelBn }));
  }, [mode, templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const cat = String(t.primaryCategory || t.categories?.[0] || 'GENERAL').toUpperCase();
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && cat !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${t.name} ${t.nameBn || ''} ${t.slug} ${getTemplateCategoryLabelBn(cat)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [templates, statusFilter, categoryFilter, search]);

  const filteredOptions = useMemo(() => {
    return themeOptions.filter((o) => {
      const isPub = Boolean(o.published && o.enabled);
      if (statusFilter === 'PUBLISHED' && !isPub) return false;
      if (statusFilter === 'DRAFT' && isPub) return false;
      if (categoryFilter !== 'ALL' && o.section !== (categoryFilter as StudioSectionKey)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${o.name} ${o.nameBn} ${o.descriptionBn || ''} ${sectionLabelMap.get(o.section) || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [themeOptions, statusFilter, categoryFilter, search, sectionLabelMap]);

  const totalItems = mode === 'LANDING_PAGE_TEMPLATES' ? filteredTemplates.length : filteredOptions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const handleToggleTemplatePublish = (tpl: StoreTemplateRecord) => {
    const nextPublish = tpl.status !== 'PUBLISHED';
    setConfirmState({
      open: true,
      title: nextPublish ? 'টেমপ্লেট প্রকাশ করুন' : 'টেমপ্লেট অপ্রকাশিত করুন',
      targetName: cleanCompetitorText(tpl.nameBn || tpl.name),
      description: nextPublish
        ? 'প্রকাশ করলে অনুমোদিত সেলার ও রিসেলাররা এই টেমপ্লেটটি তাদের স্টোরে ব্যবহার করতে পারবেন।'
        : 'অপ্রকাশিত করলে নতুন স্টোরে এই টেমপ্লেট নির্বাচন করা যাবে না (আগের স্টোরগুলো অক্ষত থাকবে)।',
      confirmLabel: nextPublish ? 'প্রকাশ করুন' : 'অপ্রকাশিত করুন',
      tone: nextPublish ? 'primary' : 'amber',
      onConfirm: async () => {
        toggleMasterTemplatePublish(tpl.id, nextPublish);
        setRevision((r) => r + 1);
        setPreviewTemplate(null);
        notify('success', `"${cleanCompetitorText(tpl.nameBn || tpl.name)}" ${nextPublish ? 'প্রকাশিত' : 'খসড়া'} করা হয়েছে।`);
      },
    });
  };

  const handleDuplicateTemplate = (tpl: StoreTemplateRecord) => {
    duplicateMasterTemplate(tpl.id);
    setRevision((r) => r + 1);
    notify('success', `"${cleanCompetitorText(tpl.nameBn || tpl.name)}" এর কপি তৈরি হয়েছে।`);
  };

  const handleArchiveTemplate = (tpl: StoreTemplateRecord) => {
    setConfirmState({
      open: true,
      title: 'টেমপ্লেট আর্কাইভ করুন',
      targetName: cleanCompetitorText(tpl.nameBn || tpl.name),
      description: 'টেমপ্লেটটি তালিকা থেকে সরিয়ে আর্কাইভে রাখা হবে।',
      confirmLabel: 'আর্কাইভ করুন',
      tone: 'danger',
      onConfirm: async () => {
        archiveMasterTemplate(tpl.id);
        setRevision((r) => r + 1);
        notify('success', 'টেমপ্লেটটি আর্কাইভ করা হয়েছে।');
      },
    });
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const titleEn = newNameEn.trim() || newNameBn.trim();
    if (!titleEn) return;
    const slug = titleEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `tpl-${Date.now()}`;
    createMasterTemplate({
      name: titleEn,
      nameBn: newNameBn.trim() || titleEn,
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      categories: [newCategory],
      status: 'DRAFT',
    });
    setNewNameBn('');
    setNewNameEn('');
    setCreateOpen(false);
    setRevision((r) => r + 1);
    notify('success', 'নতুন টেমপ্লেট খসড়া হিসেবে তৈরি হয়েছে — প্রিভিউ দেখে প্রকাশ করুন।');
  };

  const handleToggleOptionPublish = (opt: DesignOptionItem) => {
    const isCurrentlyPublished = Boolean(opt.published && opt.enabled);
    const nextState = !isCurrentlyPublished;
    setConfirmState({
      open: true,
      title: nextState ? 'থিম অপশন চালু করুন' : 'থিম অপশন বন্ধ করুন',
      targetName: cleanCompetitorText(opt.nameBn || opt.name),
      description: nextState
        ? 'চালু করলে রিসেলার ও সেলাররা থিম স্টুডিও থেকে এই অপশনটি বেছে নিতে পারবেন।'
        : 'বন্ধ করলে এটি নতুন স্টোরে নির্বাচনের তালিকা থেকে লুকানো থাকবে।',
      confirmLabel: nextState ? 'চালু করুন' : 'বন্ধ করুন',
      tone: nextState ? 'primary' : 'amber',
      onConfirm: async () => {
        const nextLib = {
          ...library,
          options: library.options.map((item) =>
            item.id === opt.id
              ? { ...item, enabled: nextState, published: nextState, updatedAt: new Date().toISOString() }
              : item
          ),
        };
        saveLocalGlobalDesignLibrary(nextLib);
        setRevision((r) => r + 1);
        setPreviewOption(null);
        notify('success', `"${cleanCompetitorText(opt.nameBn || opt.name)}" ${nextState ? 'চালু' : 'বন্ধ'} করা হয়েছে।`);
      },
    });
  };

  if (showFullStudio) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs font-semibold text-slate-700">
            বিস্তারিত ভিজ্যুয়াল স্টুডিও মোড চালু আছে
          </p>
          <button
            type="button"
            onClick={() => {
              setShowFullStudio(false);
              setRevision((r) => r + 1);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            ক্যাটালগ তালিকায় ফিরুন
          </button>
        </div>
        <AdminThemeDesignManager lang={lang} allStores={allStores} mode={mode} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              {mode === 'LANDING_PAGE_TEMPLATES' ? (
                <Layers className="w-5 h-5 text-[#990000]" />
              ) : (
                <Palette className="w-5 h-5 text-[#990000]" />
              )}
              {mode === 'LANDING_PAGE_TEMPLATES' ? 'ল্যান্ডিং পেজ টেমপ্লেট' : 'স্টোর থিম ও ভিলা ক্যাটালগ'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'LANDING_PAGE_TEMPLATES'
                ? `মোট ${templates.length}টি টেমপ্লেট • প্রকাশিত ${templates.filter((t) => t.status === 'PUBLISHED').length}টি • প্রতি পৃষ্ঠায় ${PAGE_SIZE}টি করে দেখানো হচ্ছে`
                : `মোট ${themeOptions.length}টি ডিজাইন অপশন • সক্রিয় ${themeOptions.filter((o) => o.published && o.enabled).length}টি • প্রতি পৃষ্ঠায় ${PAGE_SIZE}টি`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFullStudio(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              গভীর এডিটর
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode === 'LANDING_PAGE_TEMPLATES') {
                  downloadBanglaCsv(
                    `landing-templates-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['নাম', 'ক্যাটাগরি', 'স্ট্যাটাস', 'ব্যবহৃত স্টোর'],
                    filteredTemplates.map((t) => [
                      cleanCompetitorText(t.nameBn || t.name),
                      getTemplateCategoryLabelBn(t.primaryCategory || t.categories?.[0]),
                      t.status === 'PUBLISHED' ? 'প্রকাশিত' : 'খসড়া',
                      templateUsage[t.id]?.storeCount || 0,
                    ])
                  );
                } else {
                  downloadBanglaCsv(
                    `store-theme-options-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['নাম', 'বিভাগ', 'স্ট্যাটাস'],
                    filteredOptions.map((o) => [
                      cleanCompetitorText(o.nameBn || o.name),
                      sectionLabelMap.get(o.section) || 'অন্যান্য',
                      o.published && o.enabled ? 'প্রকাশিত' : 'বন্ধ',
                    ])
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            {mode === 'LANDING_PAGE_TEMPLATES' && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন টেমপ্লেট তৈরি করুন
              </button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={mode === 'LANDING_PAGE_TEMPLATES' ? 'টেমপ্লেটের নাম বা ধরন খুঁজুন...' : 'থিম বা হেডার স্টাইল খুঁজুন...'}
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#990000]/20"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="বিভাগ ফিল্টার"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">সব বিভাগ</option>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="অবস্থা ফিল্টার"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">সব অবস্থা</option>
              <option value="PUBLISHED">প্রকাশিত / চালু</option>
              <option value="DRAFT">খসড়া / বন্ধ</option>
            </select>
          </div>
        </div>
      </div>

      {/* Paginated Visual Grid */}
      {totalItems === 0 ? (
        <EmptyStateCard
          icon={Palette}
          title="কোনো আইটেম পাওয়া যায়নি"
          description="সার্চ বা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।"
          actionLabel="ফিল্টার রিসেট করুন"
          onAction={() => {
            setSearch('');
            setCategoryFilter('ALL');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
      ) : mode === 'LANDING_PAGE_TEMPLATES' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTemplates.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map((tpl) => {
            const isPub = tpl.status === 'PUBLISHED';
            const usedCount = templateUsage[tpl.id]?.storeCount || 0;
            return (
              <div
                key={tpl.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="relative bg-slate-50">
                  <TemplateArchitectureMiniature template={tpl} className="h-40" />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                      isPub
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {isPub ? 'প্রকাশিত' : 'খসড়া'}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {getTemplateCategoryLabelBn(tpl.primaryCategory || tpl.categories?.[0])}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-1">
                      {cleanCompetitorText(tpl.nameBn || tpl.name)}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1">
                      ব্যবহারকারী স্টোর: <strong className="text-slate-800">{usedCount}টি</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      প্রিভিউ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleTemplatePublish(tpl)}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        isPub
                          ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-[#990000] text-white hover:bg-[#7d0000]'
                      }`}
                    >
                      {isPub ? 'বন্ধ করুন' : 'প্রকাশ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateTemplate(tpl)}
                      aria-label="কপি করুন"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchiveTemplate(tpl)}
                      aria-label="আর্কাইভ করুন"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredOptions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map((opt) => {
            const isPub = Boolean(opt.published && opt.enabled);
            return (
              <div
                key={opt.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="p-2.5 bg-slate-50 border-b border-slate-100 relative">
                  <DesignOptionMiniPreview option={opt} />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                      isPub
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isPub ? 'চালু' : 'বন্ধ'}
                  </span>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-500">
                      {sectionLabelMap.get(opt.section) || 'ডিজাইন অপশন'}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-1">{opt.nameBn || opt.name}</h3>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{opt.descriptionBn || opt.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewOption(opt)}
                      className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      প্রিভিউ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleOptionPublish(opt)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                        isPub
                          ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'bg-[#990000] text-white hover:bg-[#7d0000]'
                      }`}
                    >
                      {isPub ? 'বন্ধ করুন' : 'চালু করুন'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalItems > PAGE_SIZE && (
        <div className="bg-white rounded-xl border border-slate-200 p-3">
          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {cleanCompetitorText(previewTemplate.nameBn || previewTemplate.name)}
                </h3>
                <p className="text-xs text-slate-500">
                  {getTemplateCategoryLabelBn(previewTemplate.primaryCategory || previewTemplate.categories?.[0])}
                </p>
              </div>
              <button type="button" onClick={() => setPreviewTemplate(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 bg-slate-50">
              <TemplateArchitectureMiniature template={previewTemplate} className="h-72 rounded-xl border border-slate-200" />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-600">
                অবস্থা: <strong>{previewTemplate.status === 'PUBLISHED' ? 'প্রকাশিত' : 'খসড়া'}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  বন্ধ করুন
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleTemplatePublish(previewTemplate)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                >
                  {previewTemplate.status === 'PUBLISHED' ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {previewTemplate.status === 'PUBLISHED' ? 'অপ্রকাশিত করুন' : 'প্রকাশ করুন'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Design Option Preview Modal */}
      {previewOption && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{previewOption.nameBn || previewOption.name}</h3>
                <p className="text-xs text-slate-500">{sectionLabelMap.get(previewOption.section) || 'ডিজাইন অপশন'}</p>
              </div>
              <button type="button" onClick={() => setPreviewOption(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-slate-50 space-y-3">
              <DesignOptionMiniPreview option={previewOption} />
              <p className="text-xs text-slate-600 leading-relaxed">{previewOption.descriptionBn || previewOption.description}</p>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewOption(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={() => handleToggleOptionPublish(previewOption)}
                className="px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
              >
                {previewOption.published && previewOption.enabled ? 'বন্ধ করুন' : 'চালু করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Template Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTemplate}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">নতুন টেমপ্লেট তৈরি করুন</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">টেমপ্লেটের বাংলা নাম *</label>
              <input
                required
                type="text"
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                placeholder="যেমন: আধুনিক ফ্যাশন বুটিক"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ইংরেজি নাম (ঐচ্ছিক)</label>
              <input
                type="text"
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="Modern Fashion Boutique"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {Object.entries(TEMPLATE_CATEGORY_BN).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
              >
                খসড়া হিসেবে তৈরি করুন
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
