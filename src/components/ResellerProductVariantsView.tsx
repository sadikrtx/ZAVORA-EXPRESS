import React, { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  Search,
  Plus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Package,
  Clock,
  Filter,
  DollarSign,
  ChevronRight,
  ShieldCheck,
  Send,
  Boxes,
  Sparkles,
  Info,
  Check,
  X,
  FileText,
  History,
  Tag,
  Palette,
  Scale,
  Cpu,
  Layers3,
  Shirt,
  Flame,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import {
  formatBdt,
  formatNumber,
  LanguageCode,
  GlobalProductVariant,
  ResellerVariantRequest,
  DEFAULT_GLOBAL_PRODUCT_VARIANTS,
  normalizeGlobalVariantsCatalog,
} from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';

export interface ResellerProductVariantsViewProps {
  products: any[];
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  onRefresh?: () => void;
  onShowNotice?: (type: 'success' | 'error', message: string) => void;
  user?: any;
  store?: any;
  initialGlobalVariants?: GlobalProductVariant[];
  initialVariantRequests?: ResellerVariantRequest[];
}

export const ResellerProductVariantsView: React.FC<ResellerProductVariantsViewProps> = ({
  products = [],
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  onRefresh,
  onShowNotice,
  user,
  store,
  initialGlobalVariants = [],
  initialVariantRequests = [],
}) => {
  // Navigation sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'GOVERNED_CATALOG' | 'ENABLED_PRODUCTS' | 'MY_REQUESTS'>('GOVERNED_CATALOG');

  // Governed Variants Catalog state
  const [catalogVariants, setCatalogVariants] = useState<GlobalProductVariant[]>(() =>
    initialGlobalVariants.length > 0
      ? normalizeGlobalVariantsCatalog(initialGlobalVariants)
      : normalizeGlobalVariantsCatalog(DEFAULT_GLOBAL_PRODUCT_VARIANTS)
  );

  // Reseller submitted variant requests
  const [variantRequests, setVariantRequests] = useState<ResellerVariantRequest[]>(initialVariantRequests);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [selectedVariantTypeFilter, setSelectedVariantTypeFilter] = useState('ALL');
  const [requestStatusFilter, setRequestStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Request Variant Modal State
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestMode, setRequestMode] = useState<'NEW_VARIANT' | 'EDIT_EXISTING'>('NEW_VARIANT');
  const [targetVariantKey, setTargetVariantKey] = useState<string>('size');
  const [reqVariantNameBn, setReqVariantNameBn] = useState('');
  const [reqVariantNameEn, setReqVariantNameEn] = useState('');
  const [reqOptionsInput, setReqOptionsInput] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Product Variant Details Drawer/Modal
  const [selectedProductDetails, setSelectedProductDetails] = useState<any | null>(null);

  // Sync initial props if updated externally
  useEffect(() => {
    if (initialGlobalVariants && initialGlobalVariants.length > 0) {
      setCatalogVariants(normalizeGlobalVariantsCatalog(initialGlobalVariants));
    }
  }, [initialGlobalVariants]);

  useEffect(() => {
    if (initialVariantRequests && initialVariantRequests.length > 0) {
      setVariantRequests(initialVariantRequests);
    }
  }, [initialVariantRequests]);

  // Fetch latest variant requests and catalog
  const loadVariantData = async () => {
    setLoadingRequests(true);
    const activeToken = token || localStorage.getItem('kenax_session_token') || '';
    try {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
      };

      const [variantsRes, reqRes] = await Promise.all([
        fetch(`${apiBasePrefix}/variants`, { headers }),
        fetch(`${apiBasePrefix}/variant-requests`, { headers }),
      ]);

      if (variantsRes.ok) {
        const vData = await variantsRes.json();
        if (vData.variants) {
          setCatalogVariants(normalizeGlobalVariantsCatalog(vData.variants));
        }
      }

      if (reqRes.ok) {
        const rData = await reqRes.json();
        if (rData.requests) {
          setVariantRequests(rData.requests);
        }
      }
    } catch {
      // Graceful fallback to local state
    } finally {
      setLoadingRequests(false);
    }
  };

  // Open modal preconfigured for extending an existing variant
  const handleOpenEditRequest = (variant: GlobalProductVariant) => {
    setRequestMode('EDIT_EXISTING');
    setTargetVariantKey(variant.key);
    setReqVariantNameBn(variant.nameBn);
    setReqVariantNameEn(variant.nameEn);
    setReqOptionsInput('');
    setReqReason(
      lang === 'bn'
        ? `${variant.nameBn}-এ অতিরিক্ত অপশন যুক্ত করার অনুরোধ।`
        : `Requesting additional options for ${variant.nameEn}.`
    );
    setIsRequestModalOpen(true);
  };

  // Submit Variant Request
  const handleSubmitVariantRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRequest) return;

    const optionsList = reqOptionsInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (optionsList.length === 0) {
      onShowNotice?.(
        'error',
        lang === 'bn'
          ? 'অনুগ্রহ করে অন্তত একটি প্রস্তাবিত অপশন বা ভ্যালু উল্লেখ করুন।'
          : 'Please enter at least one proposed option or value.'
      );
      return;
    }

    if (!reqReason.trim() || reqReason.trim().length < 5) {
      onShowNotice?.(
        'error',
        lang === 'bn'
          ? 'সুপার অ্যাডমিনের জন্য অন্তত ৫ অক্ষরের কারণ বা নোট উল্লেখ করুন।'
          : 'Please provide a clear justification note (min 5 characters).'
      );
      return;
    }

    setSubmittingRequest(true);
    const activeToken = token || localStorage.getItem('kenax_session_token') || '';

    try {
      const res = await fetch(`${apiBasePrefix}/variant-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          requestType: requestMode,
          targetVariantKey: requestMode === 'EDIT_EXISTING' ? targetVariantKey : undefined,
          suggestedNameBn: reqVariantNameBn.trim() || reqVariantNameEn.trim(),
          suggestedNameEn: reqVariantNameEn.trim() || reqVariantNameBn.trim(),
          suggestedOptions: optionsList,
          reason: reqReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        onShowNotice?.('error', data.error || 'Failed to submit variant request.');
      } else {
        onShowNotice?.(
          'success',
          lang === 'bn'
            ? 'আপনার ভেরিয়েন্ট রিকোয়েস্ট সফলভাবে সুপার অ্যাডমিনের কাছে পাঠানো হয়েছে!'
            : 'Variant request submitted successfully to Super Admin!'
        );
        setIsRequestModalOpen(false);
        setReqVariantNameBn('');
        setReqVariantNameEn('');
        setReqOptionsInput('');
        setReqReason('');
        await loadVariantData();
        onRefresh?.();
        setActiveSubTab('MY_REQUESTS');
      }
    } catch {
      onShowNotice?.('error', 'Network error. Please try again.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Helper for variant category icon
  const getVariantIcon = (key: string) => {
    switch (key) {
      case 'size':
        return <Shirt className="w-4 h-4 text-[#990000]" />;
      case 'color':
        return <Palette className="w-4 h-4 text-indigo-600" />;
      case 'product_type':
        return <Cpu className="w-4 h-4 text-emerald-600" />;
      case 'weight_dimensions':
        return <Scale className="w-4 h-4 text-amber-600" />;
      case 'storage_capacity':
        return <Layers3 className="w-4 h-4 text-cyan-600" />;
      case 'package_bundle':
        return <Boxes className="w-4 h-4 text-purple-600" />;
      case 'material_fabric':
        return <Tag className="w-4 h-4 text-rose-600" />;
      case 'flavor_fragrance':
        return <Flame className="w-4 h-4 text-orange-600" />;
      default:
        return <Layers className="w-4 h-4 text-slate-600" />;
    }
  };

  // Derive products that have active variants
  const productsWithVariants = useMemo(() => {
    return products.map((p) => {
      // Parse variant string if present e.g. "M, L, XL"
      const rawVariantStr = typeof p.variants === 'string' ? p.variants.trim() : '';
      const parsedOptions = rawVariantStr
        ? rawVariantStr.split(',').map((v: string) => v.trim()).filter(Boolean)
        : ['Standard Edition'];

      const hasVariant = Boolean(rawVariantStr && rawVariantStr !== 'Standard');
      const variantTypeLabel = p.category?.toLowerCase().includes('apparel') || p.category?.toLowerCase().includes('cloth')
        ? (lang === 'bn' ? 'সাইজ ও কালার' : 'Size & Color')
        : p.category?.toLowerCase().includes('gadget') || p.category?.toLowerCase().includes('electron')
        ? (lang === 'bn' ? 'মডেল ও স্টোরেজ' : 'Model & Storage')
        : (lang === 'bn' ? 'টাইপ ও পরিমাপ' : 'Type & Weight');

      return {
        ...p,
        hasVariant,
        variantTypeLabel,
        parsedOptions,
        activeVariantTypes: [
          { name: lang === 'bn' ? 'সাইজ' : 'Size', values: parsedOptions.slice(0, 3) },
          { name: lang === 'bn' ? 'কালার' : 'Color', values: ['Navy Blue', 'Black'] },
        ],
      };
    });
  }, [products, lang]);

  // Filtered products with active variants
  const filteredProductsWithVariants = useMemo(() => {
    return productsWithVariants.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.titleBn?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);

      const matchCategory =
        selectedCategoryFilter === 'ALL' || p.category === selectedCategoryFilter;

      return matchSearch && matchCategory;
    });
  }, [productsWithVariants, searchQuery, selectedCategoryFilter]);

  // Categories list
  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered variant requests
  const filteredVariantRequests = useMemo(() => {
    return variantRequests.filter((r) => {
      if (requestStatusFilter === 'ALL') return true;
      return r.status === requestStatusFilter;
    });
  }, [variantRequests, requestStatusFilter]);

  const pendingRequestsCount = variantRequests.filter((r) => r.status === 'PENDING').length;
  const approvedRequestsCount = variantRequests.filter((r) => r.status === 'APPROVED').length;

  return (
    <div data-testid="reseller-product-variants-view" className="space-y-6">
      {/* ================================================================
          1. TOP HEADER & MAIN ACTION
      ================================================================ */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              data-testid="variants-governance-badge"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-red-50 text-[#990000] border border-red-100"
            >
              <ShieldCheck className="w-3 h-3 text-[#990000]" />
              {lang === 'bn' ? 'সুপার অ্যাডমিন গভর্নেন্স · প্রোডাক্ট ভেরিয়েন্ট' : 'SUPER ADMIN GOVERNED · PRODUCT VARIANTS'}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {lang === 'bn' ? 'ক্যাটালগ স্ট্যান্ডার্ড প্রোটেকশন' : 'Catalog Standard Protection'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-[#990000]" />
            {lang === 'bn' ? 'প্রোডাক্ট ভেরিয়েন্ট ও এট্রিবিউট গ্যালারি' : 'Product Variants & Attribute Gallery'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            {lang === 'bn'
              ? 'প্ল্যাটফর্মের গুণমান ও সামঞ্জস্য রক্ষার্থে সকল গ্লোবাল ভেরিয়েন্ট (সাইজ, কালার, টাইপ, ওজন, মেমোরি ইত্যাদি) সুপার অ্যাডমিন দ্বারা পরিচালিত হয়। আপনার স্টোরের জন্য নতুন ভেরিয়েন্ট বা অপশন প্রয়োজন হলে "রিকোয়েস্ট আ ভেরিয়েন্ট" বাটনে ক্লিক করে রিকোয়েস্ট পাঠান।'
              : 'Global product variants (Size, Color, Product Type, Weight, Storage, etc.) are centrally governed by Super Admin. Submit a variant request if you need custom variants or additional options.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="refresh-variants-btn"
            onClick={loadVariantData}
            title={lang === 'bn' ? 'রিফ্রেশ করুন' : 'Refresh'}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loadingRequests ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            data-testid="open-variant-request-btn"
            onClick={() => {
              setRequestMode('NEW_VARIANT');
              setReqVariantNameBn('');
              setReqVariantNameEn('');
              setReqOptionsInput('');
              setReqReason('');
              setIsRequestModalOpen(true);
            }}
            className="px-4 py-2 bg-[#990000] hover:bg-[#800000] text-white text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিকোয়েস্ট আ ভেরিয়েন্ট' : 'Request a Variant'}</span>
          </button>
        </div>
      </div>

      {/* ================================================================
          2. KPI CARDS
      ================================================================ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">
              {lang === 'bn' ? 'সক্রিয় গ্লোবাল ভেরিয়েন্ট' : 'Governed Variant Types'}
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div data-testid="kpi-governed-variants" className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatNumber(catalogVariants.filter((v) => v.enabledByAdmin).length, lang)}
            <span className="text-xs font-medium text-slate-500 ml-1">
              {lang === 'bn' ? 'ক্যাটাগরি' : 'types'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">
              {lang === 'bn' ? 'ভেরিয়েন্টযুক্ত প্রোডাক্ট' : 'Products with Variants'}
            </span>
            <Boxes className="w-4 h-4 text-[#990000]" />
          </div>
          <div data-testid="kpi-enabled-products" className="text-2xl font-bold text-[#990000] mt-1 tabular-nums">
            {formatNumber(productsWithVariants.length, lang)}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">
              {lang === 'bn' ? 'অনুমোদিত অপশন মোট' : 'Total Active Options'}
            </span>
            <Tag className="w-4 h-4 text-indigo-600" />
          </div>
          <div data-testid="kpi-total-options" className="text-2xl font-bold text-indigo-600 mt-1 tabular-nums">
            {formatNumber(
              catalogVariants.reduce((sum, v) => sum + (v.options?.filter((o) => o.enabledByAdmin).length || 0), 0),
              lang
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">
              {lang === 'bn' ? 'আমার ভেরিয়েন্ট রিকোয়েস্ট' : 'My Variant Requests'}
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div data-testid="kpi-variant-requests" className="text-2xl font-bold text-amber-600 mt-1 tabular-nums flex items-center gap-2">
            <span>{formatNumber(variantRequests.length, lang)}</span>
            {pendingRequestsCount > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                {formatNumber(pendingRequestsCount, lang)} {lang === 'bn' ? 'পেন্ডিং' : 'Pending'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================
          3. SUB-TAB SELECTOR
      ================================================================ */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          data-testid="subtab-governed-catalog"
          onClick={() => setActiveSubTab('GOVERNED_CATALOG')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'GOVERNED_CATALOG'
              ? 'bg-[#990000] text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'সুপার অ্যাডমিন পরিচালিত ভেরিয়েন্টসমূহ' : 'Super Admin Governed Variants'}</span>
        </button>

        <button
          type="button"
          data-testid="subtab-enabled-products"
          onClick={() => setActiveSubTab('ENABLED_PRODUCTS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'ENABLED_PRODUCTS'
              ? 'bg-[#990000] text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'প্রোডাক্ট ভেরিয়েন্ট তালিকা ও হিস্ট্রি' : 'Products with Variants & History'}</span>
          <span
            className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
              activeSubTab === 'ENABLED_PRODUCTS' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {productsWithVariants.length}
          </span>
        </button>

        <button
          type="button"
          data-testid="subtab-my-requests"
          onClick={() => setActiveSubTab('MY_REQUESTS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'MY_REQUESTS'
              ? 'bg-[#990000] text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'ভেরিয়েন্ট রিকোয়েস্ট হিস্ট্রি' : 'Variant Requests History'}</span>
          {pendingRequestsCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* ================================================================
          4. SUB-VIEW A: SUPER ADMIN GOVERNED VARIANTS CATALOG
      ================================================================ */}
      {activeSubTab === 'GOVERNED_CATALOG' && (
        <div data-testid="governed-variants-catalog-section" className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#990000] shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'রিসেলাররা মূল ভেরিয়েন্ট ডিলিট বা সরাসরি পরিবর্তন করতে পারেন না। নিচের যেকোনো ভেরিয়েন্টে অতিরিক্ত অপশন প্রয়োজন হলে কার্ডের নিচে "রিকোয়েস্ট পাঠান" বাটনে ক্লিক করুন।'
                  : 'Resellers cannot arbitrarily modify global master variants. Click "Request Extension" below any variant to request extra options.'}
              </span>
            </div>
            <button
              type="button"
              data-testid="request-new-variant-pill-btn"
              onClick={() => {
                setRequestMode('NEW_VARIANT');
                setIsRequestModalOpen(true);
              }}
              className="text-[#990000] font-bold hover:underline shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <span>{lang === 'bn' ? '+ নতুন কোনো ভেরিয়েন্টের জন্য রিকোয়েস্ট' : '+ Request a New Variant Category'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {catalogVariants.map((variant) => {
              const activeOpts = variant.options?.filter((o) => o.enabledByAdmin) || [];
              return (
                <div
                  key={variant.key}
                  data-testid={`governed-variant-card-${variant.key}`}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          {getVariantIcon(variant.key)}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-slate-900">
                            {lang === 'bn' ? variant.nameBn : variant.nameEn}
                          </h3>
                          <div className="text-[11px] font-mono text-slate-400">
                            key: {variant.key}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            variant.enabledByAdmin
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              variant.enabledByAdmin ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {variant.enabledByAdmin
                            ? lang === 'bn'
                              ? 'সুপার অ্যাডমিন দ্বারা সক্রিয়'
                              : 'Active'
                            : lang === 'bn'
                            ? 'নিষ্ক্রিয়'
                            : 'Disabled'}
                        </span>
                        {variant.allowResellerCustomOptions && (
                          <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            {lang === 'bn' ? 'কাস্টমাইজেবল ভ্যালু' : 'Customizable'}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-2 mb-3 leading-relaxed">
                      {lang === 'bn' ? variant.descriptionBn : variant.descriptionEn}
                    </p>

                    {/* Pre-governed options pill cloud */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                        <span>{lang === 'bn' ? 'অনুমোদিত অপশনসমূহ:' : 'Approved Options:'}</span>
                        <span className="font-mono text-slate-400 text-[10px]">
                          {activeOpts.length} {lang === 'bn' ? 'টি অপশন' : 'options'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-50/70 border border-slate-200/80 rounded-xl">
                        {activeOpts.length === 0 ? (
                          <span className="text-xs text-slate-400 italic">
                            {lang === 'bn' ? 'কোনো অপশন সক্রিয় নেই।' : 'No active options configured.'}
                          </span>
                        ) : (
                          activeOpts.map((opt) => (
                            <span
                              key={opt.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs"
                            >
                              {opt.colorHex && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0"
                                  style={{ backgroundColor: opt.colorHex }}
                                />
                              )}
                              <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Reseller Edit/Extension Request Trigger */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      {lang === 'bn' ? 'নতুন অপশন প্রয়োজন?' : 'Need more options?'}
                    </span>
                    <button
                      type="button"
                      data-testid={`request-edit-btn-${variant.key}`}
                      onClick={() => handleOpenEditRequest(variant)}
                      className="px-3 py-1.5 text-xs font-bold text-[#990000] hover:bg-red-50 rounded-lg border border-red-200 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'অপশন বাড়ানোর রিকোয়েস্ট' : 'Request Extra Options'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================
          5. SUB-VIEW B: PRODUCTS WITH ACTIVE VARIANTS & HISTORY
      ================================================================ */}
      {activeSubTab === 'ENABLED_PRODUCTS' && (
        <div data-testid="products-with-variants-section" className="space-y-4">
          {/* Toolbar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'প্রোডাক্টের নাম, SKU বা ক্যাটাগরি দিয়ে খুঁজুন...'
                    : 'Search products by title, SKU, or category...'
                }
                data-testid="search-variant-products-input"
                className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#990000]"
              >
                <option value="ALL">{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Products Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                    <th className="py-3.5 px-4 font-semibold">Product</th>
                    <th className="py-3.5 px-4 font-semibold">Brand &amp; SKU</th>
                    <th className="py-3.5 px-4 font-semibold">Product Type</th>
                    <th className="py-3.5 px-4 font-semibold">Enabled Variants &amp; Options</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Available Stock</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Price</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProductsWithVariants.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        {lang === 'bn'
                          ? 'কোনো প্রোডাক্টের ভেরিয়েন্ট তথ্য পাওয়া যায়নি।'
                          : 'No matching products found with variants.'}
                      </td>
                    </tr>
                  ) : (
                    filteredProductsWithVariants.map((p) => {
                      const qty = Number(p.stockQuantity || 0);
                      return (
                        <tr
                          key={p.id}
                          data-testid={`variant-prod-row-${p.id}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          {/* Product Visual & Title */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                                <ProductVisual src={p.imageUrl} alt={p.title} category={p.category} />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                                  {lang === 'bn' && p.titleBn ? p.titleBn : p.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {p.category || 'General'}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Brand & SKU */}
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800">{p.brandName || store?.name || 'Brand'}</div>
                            <div className="font-mono text-[11px] text-slate-500 mt-0.5">{p.sku}</div>
                          </td>

                          {/* Product Type */}
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-medium text-[11px]">
                              {p.variantTypeLabel || (lang === 'bn' ? 'স্ট্যান্ডার্ড এডিশন' : 'Standard Edition')}
                            </span>
                          </td>

                          {/* Active Variant Options */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                              {p.parsedOptions.map((opt: string, i: number) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-red-50 text-[#990000] border border-red-100 text-[11px] font-bold"
                                >
                                  {opt}
                                </span>
                              ))}
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-medium">
                                Color: Navy / Black
                              </span>
                            </div>
                          </td>

                          {/* Stock Quantity */}
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-bold tabular-nums border ${
                                qty === 0
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : qty <= 5
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {formatNumber(qty, lang)}{' '}
                              <span className="font-sans font-normal text-[10px] text-slate-500">
                                {lang === 'bn' ? 'ইউনিট' : 'units'}
                              </span>
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatBdt(p.sellingPriceBdt, lang)}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              data-testid={`view-variant-details-${p.id}`}
                              onClick={() => setSelectedProductDetails(p)}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <History className="w-3.5 h-3.5 text-slate-500" />
                              <span>{lang === 'bn' ? 'হিস্ট্রি ও বিস্তারিত' : 'View History'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          6. SUB-VIEW C: MY SUBMITTED VARIANT REQUESTS TRACKER
      ================================================================ */}
      {activeSubTab === 'MY_REQUESTS' && (
        <div data-testid="my-variant-requests-section" className="space-y-4">
          {/* Header & Filter */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {lang === 'bn' ? 'প্রেরিত ভেরিয়েন্ট রিকোয়েস্ট তালিকা' : 'Submitted Variant Requests'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'সুপার অ্যাডমিন অনুমোদন দিলে এটি প্ল্যাটফর্মের সকল রিসেলারের জন্য স্বয়ংক্রিয়ভাবে সক্রিয় হয়ে যায়।'
                  : 'Approved requests automatically become live in the global catalog.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'ALL', labelEn: 'All Requests', labelBn: 'সকল রিকোয়েস্ট' },
                  { key: 'PENDING', labelEn: 'Pending', labelBn: 'পেন্ডিং' },
                  { key: 'APPROVED', labelEn: 'Approved', labelBn: 'অনুমোদিত' },
                  { key: 'REJECTED', labelEn: 'Rejected', labelBn: 'বাতিল' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRequestStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    requestStatusFilter === tab.key
                      ? 'bg-[#990000] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lang === 'bn' ? tab.labelBn : tab.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Requests List */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                    <th className="py-3.5 px-4 font-semibold">Request Type &amp; Date</th>
                    <th className="py-3.5 px-4 font-semibold">Proposed Variant</th>
                    <th className="py-3.5 px-4 font-semibold">Proposed Options</th>
                    <th className="py-3.5 px-4 font-semibold">Justification / Reason</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                    <th className="py-3.5 px-4 font-semibold">Admin Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVariantRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        {lang === 'bn'
                          ? 'কোনো ভেরিয়েন্ট রিকোয়েস্ট জমা নেই। উপরে "রিকোয়েস্ট আ ভেরিয়েন্ট" বাটনে ক্লিক করে নতুন রিকোয়েস্ট পাঠান।'
                          : 'No variant requests found. Click "Request a Variant" above to submit one.'}
                      </td>
                    </tr>
                  ) : (
                    filteredVariantRequests.map((req) => {
                      const isPending = req.status === 'PENDING';
                      const isApproved = req.status === 'APPROVED';
                      const isRejected = req.status === 'REJECTED';

                      return (
                        <tr
                          key={req.id}
                          data-testid={`variant-request-row-${req.id}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          {/* Type & Date */}
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-900 block">
                              {req.requestType === 'EDIT_EXISTING'
                                ? lang === 'bn'
                                  ? 'বিদ্যমান ভেরিয়েন্ট এডিট'
                                  : 'Edit Existing Variant'
                                : lang === 'bn'
                                ? 'নতুন ভেরিয়েন্ট রিকোয়েস্ট'
                                : 'New Variant Category'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                              {new Date(req.createdAt).toLocaleDateString()}
                            </span>
                          </td>

                          {/* Proposed Variant Name */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">
                              {lang === 'bn' ? req.suggestedNameBn : req.suggestedNameEn}
                            </div>
                            {req.targetVariantKey && (
                              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                target: {req.targetVariantKey}
                              </div>
                            )}
                          </td>

                          {/* Proposed Options */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1 max-w-xs">
                              {req.suggestedOptions.map((opt, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[10px] font-semibold"
                                >
                                  {opt}
                                </span>
                              ))}
                            </div>
                          </td>

                          {/* Reason */}
                          <td className="py-3.5 px-4 max-w-xs text-slate-600 text-[11px] leading-relaxed">
                            {req.reason}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                isPending
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : isApproved
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {isPending && <Clock className="w-3 h-3 text-amber-500 animate-spin" />}
                              {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                              {isRejected && <XCircle className="w-3 h-3 text-rose-600" />}
                              {isPending
                                ? lang === 'bn'
                                  ? 'পেন্ডিং পর্যালোচনা'
                                  : 'Pending'
                                : isApproved
                                ? lang === 'bn'
                                  ? 'অনুমোদিত'
                                  : 'Approved'
                                : lang === 'bn'
                                ? 'বাতিল'
                                : 'Rejected'}
                            </span>
                          </td>

                          {/* Feedback */}
                          <td className="py-3.5 px-4 text-xs">
                            {req.adminNotes ? (
                              <span className="text-slate-700 font-medium bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 block max-w-xs">
                                {req.adminNotes}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">
                                {isPending
                                  ? lang === 'bn'
                                    ? 'পর্যালোচনা চলছে...'
                                    : 'Awaiting admin review...'
                                  : '-'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          7. REQUEST A VARIANT MODAL (NEW OR EDIT)
      ================================================================ */}
      {isRequestModalOpen && (
        <div
          data-testid="request-variant-modal"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-[#990000] flex items-center justify-center border border-red-100">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {requestMode === 'EDIT_EXISTING'
                      ? lang === 'bn'
                        ? 'বিদ্যমান ভেরিয়েন্ট এডিট / অপশন বাড়ানোর রিকোয়েস্ট'
                        : 'Request Option Expansion for Variant'
                      : lang === 'bn'
                      ? 'নতুন প্রোডাক্ট ভেরিয়েন্ট রিকোয়েস্ট'
                      : 'Request New Product Variant Category'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'bn'
                      ? 'সুপার অ্যাডমিনের পর্যালোচনার পর এটি মূল ক্যাটালগে যুক্ত হবে।'
                      : 'Requires Super Admin approval before going live.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitVariantRequest} className="p-5 space-y-4">
              {/* Request Type Toggle */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                  {lang === 'bn' ? 'রিকোয়েস্টের ধরন' : 'Request Type'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestMode('NEW_VARIANT')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      requestMode === 'NEW_VARIANT'
                        ? 'border-[#990000] bg-red-50/40 text-[#990000]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold">{lang === 'bn' ? 'নতুন ভেরিয়েন্ট' : 'New Variant'}</div>
                    <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                      {lang === 'bn' ? 'সম্পূর্ণ নতুন কোনো টাইপ' : 'Brand new attribute type'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequestMode('EDIT_EXISTING')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      requestMode === 'EDIT_EXISTING'
                        ? 'border-[#990000] bg-red-50/40 text-[#990000]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold">{lang === 'bn' ? 'বিদ্যমান ভেরিয়েন্ট এডিট' : 'Edit Existing'}</div>
                    <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                      {lang === 'bn' ? 'সাইজ/কালার অপশন বাড়ানো' : 'Add options to Size, Color, etc.'}
                    </div>
                  </button>
                </div>
              </div>

              {/* Existing Variant Target Selector if EDIT_EXISTING */}
              {requestMode === 'EDIT_EXISTING' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1 block">
                    {lang === 'bn' ? 'কোন ভেরিয়েন্টে অপশন বাড়াতে চান?' : 'Target Existing Variant'}
                  </label>
                  <select
                    value={targetVariantKey}
                    onChange={(e) => {
                      setTargetVariantKey(e.target.value);
                      const matched = catalogVariants.find((v) => v.key === e.target.value);
                      if (matched) {
                        setReqVariantNameBn(matched.nameBn);
                        setReqVariantNameEn(matched.nameEn);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#990000]"
                  >
                    {catalogVariants.map((v) => (
                      <option key={v.key} value={v.key}>
                        {lang === 'bn' ? v.nameBn : v.nameEn} ({v.key})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Variant Name Input (for NEW_VARIANT or custom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1 block">
                    {lang === 'bn' ? 'ভেরিয়েন্টের নাম (বাংলা)' : 'Variant Name (Bengali)'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={reqVariantNameBn}
                    onChange={(e) => setReqVariantNameBn(e.target.value)}
                    placeholder={lang === 'bn' ? 'যেমন: ইউকে শু সাইজ' : 'e.g. UK Shoe Size'}
                    data-testid="req-variant-name-bn-input"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 mb-1 block">
                    {lang === 'bn' ? 'ভেরিয়েন্টের নাম (English)' : 'Variant Name (English)'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={reqVariantNameEn}
                    onChange={(e) => setReqVariantNameEn(e.target.value)}
                    placeholder="e.g. UK Shoe Size"
                    data-testid="req-variant-name-en-input"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
                  />
                </div>
              </div>

              {/* Proposed Options Input */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  {lang === 'bn'
                    ? 'প্রস্তাবিত অপশনসমূহ (কমা দিয়ে লিখুন)'
                    : 'Proposed Options (Comma separated)'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={reqOptionsInput}
                  onChange={(e) => setReqOptionsInput(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: UK 7, UK 8, UK 9, UK 10, UK 11'
                      : 'e.g. UK 7, UK 8, UK 9, UK 10, UK 11'
                  }
                  data-testid="req-variant-options-input"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {lang === 'bn'
                    ? 'একাধিক অপশন থাকলে কমা (,) দিয়ে আলাদা করুন।'
                    : 'Separate multiple values using commas.'}
                </span>
              </div>

              {/* Reason / Justification */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">
                  {lang === 'bn' ? 'কারণ / নোট (সুপার অ্যাডমিনের জন্য)' : 'Justification / Note for Super Admin'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: আমাদের জুতোর কালেকশনে গ্রাহকদের জন্য ইউকে স্ট্যান্ডার্ড সাইজ অপশন খুব জরুরি।'
                      : 'Provide context on why this variant or option is required for your store catalog.'
                  }
                  data-testid="req-variant-reason-input"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#990000]"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  data-testid="submit-variant-request-btn"
                  className="px-5 py-2 text-xs font-bold bg-[#990000] hover:bg-[#800000] text-white rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submittingRequest
                      ? lang === 'bn'
                        ? 'পাঠানো হচ্ছে...'
                        : 'Submitting...'
                      : lang === 'bn'
                      ? 'রিকোয়েস্ট পাঠান'
                      : 'Submit Request'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          8. PRODUCT VARIANT DETAILS & HISTORY DRAWER/MODAL
      ================================================================ */}
      {selectedProductDetails && (
        <div
          data-testid="product-variant-details-modal"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                  <ProductVisual
                    src={selectedProductDetails.imageUrl}
                    alt={selectedProductDetails.title}
                    category={selectedProductDetails.category}
                  />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 truncate max-w-[280px]">
                    {lang === 'bn' && selectedProductDetails.titleBn
                      ? selectedProductDetails.titleBn
                      : selectedProductDetails.title}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500">
                    SKU: {selectedProductDetails.sku}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductDetails(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 text-[11px]">
                    {lang === 'bn' ? 'স্টক ইউনিট' : 'Available Stock'}
                  </div>
                  <div className="text-base font-bold text-slate-900 font-mono mt-0.5">
                    {formatNumber(selectedProductDetails.stockQuantity || 0, lang)}{' '}
                    <span className="font-sans text-xs text-slate-500 font-normal">
                      {lang === 'bn' ? 'ইউনিট' : 'units'}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-slate-500 text-[11px]">
                    {lang === 'bn' ? 'বিক্রয় মূল্য' : 'Selling Price'}
                  </div>
                  <div className="text-base font-bold text-[#990000] font-mono mt-0.5">
                    {formatBdt(selectedProductDetails.sellingPriceBdt, lang)}
                  </div>
                </div>
              </div>

              {/* Active Variant Attributes */}
              <div>
                <h4 className="font-bold text-slate-800 mb-2">
                  {lang === 'bn' ? 'সক্রিয় ভেরিয়েন্ট অপশনসমূহ:' : 'Configured Variant Options:'}
                </h4>
                <div className="space-y-2">
                  {selectedProductDetails.parsedOptions.map((opt: string, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#990000]" />
                        <span className="font-semibold text-slate-900">{opt}</span>
                      </div>
                      <span className="font-mono text-slate-500 text-[11px]">
                        SKU: {selectedProductDetails.sku}-{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Governed Policy Note */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-2.5 text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  {lang === 'bn'
                    ? 'এই ভেরিয়েন্টগুলো সুপার অ্যাডমিনের সেন্ট্রাল ক্যাটালগের সাথে লিঙ্ক করা। কোনো নতুন সাইজ বা কালার যুক্ত করতে চাইলে ভেরিয়েন্ট রিকোয়েস্ট ট্যাব ব্যবহার করুন।'
                    : 'These variant configurations inherit governance from Super Admin. Submit an extension request if you need additional options.'}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedProductDetails(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
