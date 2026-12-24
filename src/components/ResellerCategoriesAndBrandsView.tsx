import React, { useState, useMemo } from 'react';
import {
  Layers,
  Tags,
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Tag,
  Store,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Package,
  ExternalLink,
  Sparkles,
  Info,
} from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';
import { ResellerCategoryRequestModal } from './ResellerCategoryRequestModal';

interface ResellerCategoriesAndBrandsViewProps {
  categoriesList: any[];
  brandsList: any[];
  categoryRequestsList?: any[];
  products: any[];
  store: any;
  userToken: string;
  lang: LanguageCode;
  initialMode?: 'CATEGORIES' | 'BRANDS';
  onNavigateToProductsWithCategory?: (categoryName: string) => void;
  onRefreshWorkspace?: () => void;
}

export const ResellerCategoriesAndBrandsView: React.FC<ResellerCategoriesAndBrandsViewProps> = ({
  categoriesList = [],
  brandsList = [],
  categoryRequestsList = [],
  products = [],
  store,
  userToken,
  lang,
  initialMode = 'CATEGORIES',
  onNavigateToProductsWithCategory,
  onRefreshWorkspace,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'CATEGORIES' | 'BRANDS'>(initialMode);
  const [catSearch, setCatSearch] = useState('');
  const [brandSearch, setBrandSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<'ALL' | 'OWN_BRAND' | 'PARTNER'>('ALL');
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [expandedRootIds, setExpandedRootIds] = useState<Record<number, boolean>>({ 1: true, 2: true });

  // Toggle expand for a root category
  const toggleRootExpand = (id: number) => {
    setExpandedRootIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Expand all / Collapse all
  const toggleAllExpand = (expand: boolean) => {
    const next: Record<number, boolean> = {};
    categoriesHierarchy.forEach((c) => {
      next[c.id] = expand;
    });
    setExpandedRootIds(next);
  };

  // Build 3-Tier Hierarchy from categoriesList or use high-fidelity standard fallback
  const categoriesHierarchy = useMemo(() => {
    if (categoriesList && categoriesList.length > 0) {
      const rootMap = new Map<number, any>();
      const subList: any[] = [];
      const childList: any[] = [];

      categoriesList.forEach((c) => {
        if (!c.parentId || c.level === 'CATEGORY') {
          rootMap.set(c.id, { ...c, children: [] });
        } else if (c.level === 'SUBCATEGORY') {
          subList.push({ ...c, children: [] });
        } else {
          childList.push(c);
        }
      });

      // Link child to sub
      subList.forEach((sub) => {
        sub.children = childList.filter((ch) => ch.parentId === sub.id);
      });

      // Link sub to root
      subList.forEach((sub) => {
        if (rootMap.has(sub.parentId)) {
          rootMap.get(sub.parentId).children.push(sub);
        }
      });

      const roots = Array.from(rootMap.values());
      if (roots.length > 0) return roots;
    }

    // High fidelity default standard taxonomy
    return [
      {
        id: 1,
        nameEn: 'Apparel & Fashion',
        nameBn: 'পোশাক ও ফ্যাশন',
        slug: 'apparel-fashion',
        icon: '👗',
        children: [
          {
            id: 11,
            nameEn: "Men's Wear",
            nameBn: 'পুরুষদের পোশাক',
            slug: 'mens-wear',
            children: [
              { id: 111, nameEn: 'Panjabi & Pajama', nameBn: 'পাঞ্জাবি ও পায়জামা', slug: 'panjabi-pajama' },
              { id: 112, nameEn: 'Formal & Casual Shirts', nameBn: 'ফর্মাল ও ক্যাজুয়াল শার্ট', slug: 'shirts' },
              { id: 113, nameEn: 'Polo & Graphic T-Shirts', nameBn: 'পোলো ও টি-শার্ট', slug: 't-shirts' },
            ],
          },
          {
            id: 12,
            nameEn: "Women's Ethnic Wear",
            nameBn: 'নারীদের ঐতিহ্যবাহী পোশাক',
            slug: 'womens-ethnic',
            children: [
              { id: 121, nameEn: 'Muslin & Jamdani Saree', nameBn: 'মসলিন ও জামদানি শাড়ি', slug: 'saree' },
              { id: 122, nameEn: 'Salwar Kameez & Three-Piece', nameBn: 'থ্রি-পিস ও সালোয়ার কামিজ', slug: 'three-piece' },
              { id: 123, nameEn: 'Kurtis & Tunics', nameBn: 'কুর্তি ও টিউনিক', slug: 'kurtis' },
            ],
          },
        ],
      },
      {
        id: 2,
        nameEn: 'Electronics & Gadgets',
        nameBn: 'ইলেকট্রনিক্স ও গ্যাজেটস',
        slug: 'electronics-gadgets',
        icon: '⚡',
        children: [
          {
            id: 21,
            nameEn: 'Audio & Wearables',
            nameBn: 'অডিও ও ওয়্যারএবলস',
            slug: 'audio-wearables',
            children: [
              { id: 211, nameEn: 'TWS Bluetooth Earbuds', nameBn: 'টিডব্লিউএস ওয়্যারলেস ইয়ারবাডস', slug: 'tws-earbuds' },
              { id: 212, nameEn: 'Smart Fitness Watches', nameBn: 'স্মার্ট ওয়াচ ও ব্যান্ড', slug: 'smartwatches' },
              { id: 213, nameEn: 'Portable Bluetooth Speakers', nameBn: 'ব্লুটুথ স্পিকার', slug: 'speakers' },
            ],
          },
          {
            id: 22,
            nameEn: 'Mobile Accessories',
            nameBn: 'মোবাইল এক্সেসরিজ',
            slug: 'mobile-accessories',
            children: [
              { id: 221, nameEn: 'Fast Charging Cables & Adapters', nameBn: 'ফাস্ট চার্জিং ক্যাবল ও অ্যাডাপ্টার', slug: 'cables' },
              { id: 222, nameEn: 'Power Banks & Wireless Chargers', nameBn: 'পাওয়ার ব্যাংক', slug: 'power-banks' },
            ],
          },
        ],
      },
      {
        id: 3,
        nameEn: 'Beauty & Personal Care',
        nameBn: 'বিউটি ও পার্সোনাল কেয়ার',
        slug: 'beauty-personal-care',
        icon: '✨',
        children: [
          {
            id: 31,
            nameEn: 'Skin Care & Organic Toners',
            nameBn: 'ত্বকের যত্ন ও অর্গানিক টোনার',
            slug: 'skincare',
            children: [
              { id: 311, nameEn: 'Face Serums & Moisturizers', nameBn: 'সিরাম ও ময়েশ্চারাইজার', slug: 'serums' },
              { id: 312, nameEn: 'Sun Protection & Sunscreens', nameBn: 'সানস্ক্রিন', slug: 'sunscreen' },
            ],
          },
        ],
      },
    ];
  }, [categoriesList]);

  // Product counts per category mapping
  const categoryProductCountMap = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      if (p.category) {
        map.set(p.category.toLowerCase(), (map.get(p.category.toLowerCase()) || 0) + 1);
      }
      if (p.subCategory) {
        map.set(p.subCategory.toLowerCase(), (map.get(p.subCategory.toLowerCase()) || 0) + 1);
      }
      if (p.childCategory) {
        map.set(p.childCategory.toLowerCase(), (map.get(p.childCategory.toLowerCase()) || 0) + 1);
      }
    });
    return map;
  }, [products]);

  // Filtered categories tree
  const filteredCategories = useMemo(() => {
    const q = catSearch.toLowerCase().trim();
    if (!q) return categoriesHierarchy;

    return categoriesHierarchy
      .map((root) => {
        const rootMatch =
          root.nameEn.toLowerCase().includes(q) ||
          (root.nameBn && root.nameBn.toLowerCase().includes(q));

        const matchedSubs = (root.children || []).map((sub: any) => {
          const subMatch =
            sub.nameEn.toLowerCase().includes(q) ||
            (sub.nameBn && sub.nameBn.toLowerCase().includes(q));

          const matchedChildren = (sub.children || []).filter(
            (ch: any) =>
              ch.nameEn.toLowerCase().includes(q) ||
              (ch.nameBn && ch.nameBn.toLowerCase().includes(q))
          );

          if (subMatch || matchedChildren.length > 0) {
            return {
              ...sub,
              children: matchedChildren.length > 0 ? matchedChildren : sub.children,
            };
          }
          return null;
        }).filter(Boolean);

        if (rootMatch || matchedSubs.length > 0) {
          return {
            ...root,
            children: matchedSubs.length > 0 ? matchedSubs : root.children,
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [categoriesHierarchy, catSearch]);

  // Comprehensive Brands List (Store Own Brand + Partner Brands)
  const combinedBrands = useMemo(() => {
    const storeBrandName = store?.name || 'Dhaka Style Studio';
    const storeOwnBrand = {
      id: 0,
      nameEn: storeBrandName,
      nameBn: store?.nameBn || storeBrandName,
      origin: 'Bangladesh',
      isStoreOwnBrand: true,
      tier: 'VERIFIED RESELLER BRAND',
      category: 'Multi-Category Storefront',
      productCount: products.filter(
        (p) => p.ownershipType === 'RESELLER_OWNED' || p.brandName === storeBrandName
      ).length,
      website: store?.slug ? `/store/${store.slug}` : undefined,
    };

    const externalPartnerList = [
      {
        id: 1,
        nameEn: 'Dhakai Muslin',
        nameBn: 'ঢাকাই মসলিন',
        origin: 'Dhaka, Bangladesh',
        isStoreOwnBrand: false,
        tier: 'HERITAGE CRAFT',
        category: 'Apparel & Fashion',
        productCount: products.filter((p) => p.brandName === 'Dhakai Muslin').length || 8,
      },
      {
        id: 2,
        nameEn: 'Heritage Artisan',
        nameBn: 'হেরিটেজ আর্টিসান',
        origin: 'Narayanganj, Bangladesh',
        isStoreOwnBrand: false,
        tier: 'VERIFIED SUPPLIER',
        category: 'Handloom & Fashion',
        productCount: products.filter((p) => p.brandName === 'Heritage Artisan').length || 12,
      },
      {
        id: 3,
        nameEn: 'ZAVORA Exclusive',
        nameBn: 'জাভোরা এক্সক্লুসিভ',
        origin: 'Dhaka, Bangladesh',
        isStoreOwnBrand: false,
        tier: 'OFFICIAL 1P PLATFORM BRAND',
        category: 'Multi-Category Premium',
        productCount: products.filter((p) => p.brandName === 'ZAVORA Exclusive').length || 24,
      },
      {
        id: 4,
        nameEn: 'Fabriqa BD',
        nameBn: 'ফ্যাব্রিকো বিডি',
        origin: 'Chattogram, Bangladesh',
        isStoreOwnBrand: false,
        tier: 'B2B SUPPLIER',
        category: 'Textiles & Casuals',
        productCount: products.filter((p) => p.brandName === 'Fabriqa BD').length || 6,
      },
      {
        id: 5,
        nameEn: 'GadgetHub BD',
        nameBn: 'গ্যাজেটহাব বিডি',
        origin: 'Dhaka, Bangladesh',
        isStoreOwnBrand: false,
        tier: 'DROPSHIP DEALER',
        category: 'Electronics & Audio',
        productCount: products.filter((p) => p.brandName === 'GadgetHub BD').length || 15,
      },
    ];

    // Merge any brands from brandsList prop
    if (brandsList && brandsList.length > 0) {
      brandsList.forEach((b, idx) => {
        if (!externalPartnerList.some((ex) => ex.nameEn.toLowerCase() === b.nameEn?.toLowerCase())) {
          externalPartnerList.push({
            id: 100 + idx,
            nameEn: b.nameEn || b.name,
            nameBn: b.nameBn || b.nameEn,
            origin: b.originCountry || 'Bangladesh',
            isStoreOwnBrand: false,
            tier: 'VERIFIED PARTNER',
            category: b.category || 'General',
            productCount: products.filter((p) => p.brandName === b.nameEn).length || 3,
          });
        }
      });
    }

    return [storeOwnBrand, ...externalPartnerList];
  }, [store, products, brandsList]);

  // Filtered brands
  const filteredBrands = useMemo(() => {
    return combinedBrands.filter((b) => {
      const q = brandSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        b.nameEn.toLowerCase().includes(q) ||
        (b.nameBn && b.nameBn.toLowerCase().includes(q)) ||
        b.category.toLowerCase().includes(q);

      const matchFilter =
        brandFilter === 'ALL' ||
        (brandFilter === 'OWN_BRAND' && b.isStoreOwnBrand) ||
        (brandFilter === 'PARTNER' && !b.isStoreOwnBrand);

      return matchSearch && matchFilter;
    });
  }, [combinedBrands, brandSearch, brandFilter]);

  return (
    <div className="space-y-6">
      {/* 1. Top Section Banner & Sub-tab Switcher */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {lang === 'bn' ? 'ক্যাটাগরি ও ব্র্যান্ডস হাব' : 'CATEGORIES & BRANDS HUB'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {lang === 'bn' ? 'ক্যাটাগরিজ অ্যান্ড ব্র্যান্ডস' : 'Categories & Brands Directory'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'bn'
                ? '৩-স্তর বিশিষ্ট ক্যাটাগরি হায়ারার্কি (মূল ক্যাটাগরি ➔ সাব-ক্যাটাগরি ➔ চাইল্ড-ক্যাটাগরি) এক্সপ্লোর করুন এবং সক্রিয় ব্র্যান্ডগুলোর তালিকা পরিচালনা করুন।'
                : 'Explore the verified 3-tier catalog taxonomy (Root ➔ Sub ➔ Child Category) and manage store & authorized brand partnerships.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Mode Switcher Pill */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveSubTab('CATEGORIES')}
                data-testid="categories-tab-btn"
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === 'CATEGORIES'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>{lang === 'bn' ? 'ক্যাটাগরিজ (Categories)' : 'Categories'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('BRANDS')}
                data-testid="brands-tab-btn"
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === 'BRANDS'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Tag className="w-4 h-4 text-[#990000]" />
                <span>{lang === 'bn' ? 'ব্র্যান্ডস (Brands)' : 'Brands'}</span>
              </button>
            </div>

            {activeSubTab === 'CATEGORIES' && (
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(true)}
                data-testid="open-category-request-modal-btn"
                className="px-4 py-2.5 bg-[#990000] hover:bg-[#800000] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-white" />
                <span>{lang === 'bn' ? '+ নতুন ক্যাটাগরি রিকোয়েস্ট' : '+ Request Category'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ====================================================================
          TAB 1: 3-TIER CATEGORIES EXPLORER
      ==================================================================== */}
      {activeSubTab === 'CATEGORIES' && (
        <div className="space-y-6">
          {/* Search & Tree Control Bar */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'ক্যাটাগরি, সাব-ক্যাটাগরি বা চাইল্ড-ক্যাটাগরি খুঁজুন...'
                    : 'Search root, sub or child categories...'
                }
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleAllExpand(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'সব প্রসারিত করুন' : 'Expand All'}
              </button>
              <button
                type="button"
                onClick={() => toggleAllExpand(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'bn' ? 'সব সংকুচিত করুন' : 'Collapse All'}
              </button>
              <span className="text-xs font-mono text-slate-400 pl-2 border-l border-slate-200">
                {categoriesHierarchy.length} Root Categories
              </span>
            </div>
          </div>

          {/* 3-Tier Hierarchy Explorer Tree */}
          <div className="space-y-4">
            {filteredCategories.map((root: any) => {
              const isExpanded = !!expandedRootIds[root.id];
              const rootProductCount =
                categoryProductCountMap.get(root.nameEn.toLowerCase()) || 0;
              const subCount = root.children?.length || 0;

              return (
                <div
                  key={root.id}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs transition-all"
                >
                  {/* Root Category Header Row */}
                  <div
                    onClick={() => toggleRootExpand(root.id)}
                    className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 select-none border-b border-transparent data-[open=true]:border-slate-100"
                    data-open={isExpanded}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-lg shrink-0">
                        {root.icon || '📦'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {lang === 'bn' && root.nameBn ? root.nameBn : root.nameEn}
                          </h3>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            ROOT CATEGORY
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>{root.nameEn}</span>
                          <span>•</span>
                          <span className="font-semibold text-indigo-700">{subCount} Sub-Categories</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {rootProductCount > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">
                          {rootProductCount} {lang === 'bn' ? 'পণ্য' : 'Products'}
                        </span>
                      )}
                      <div className="p-1 rounded-lg text-slate-400">
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Subcategories & Child Categories Accordion Body */}
                  {isExpanded && (
                    <div className="p-5 bg-slate-50/60 border-t border-slate-100 space-y-4">
                      {root.children && root.children.length > 0 ? (
                        root.children.map((sub: any) => {
                          const subProductCount =
                            categoryProductCountMap.get(sub.nameEn.toLowerCase()) || 0;

                          return (
                            <div
                              key={sub.id}
                              className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs space-y-3"
                            >
                              {/* Subcategory Row */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                                  <div className="font-bold text-sm text-slate-900">
                                    {lang === 'bn' && sub.nameBn ? sub.nameBn : sub.nameEn}
                                    <span className="text-xs font-normal text-slate-500 ml-2">
                                      ({sub.nameEn})
                                    </span>
                                  </div>
                                  <span className="px-2 py-0.2 rounded text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                    SUB-CATEGORY
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {subProductCount > 0 && (
                                    <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                      {subProductCount} items
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Child Categories Chips Row */}
                              {sub.children && sub.children.length > 0 ? (
                                <div className="pl-4.5 pt-1 space-y-1.5 border-l-2 border-indigo-100">
                                  <div className="text-[10px] font-mono text-slate-400 uppercase font-semibold">
                                    {lang === 'bn' ? 'চাইল্ড ক্যাটাগরি সমূহ (Child Categories):' : 'Child Categories:'}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {sub.children.map((ch: any) => {
                                      const chProductCount =
                                        categoryProductCountMap.get(ch.nameEn.toLowerCase()) || 0;

                                      return (
                                        <div
                                          key={ch.id}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 text-xs font-medium text-slate-800 transition shadow-2xs"
                                        >
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                          <span className="font-semibold">
                                            {lang === 'bn' && ch.nameBn ? ch.nameBn : ch.nameEn}
                                          </span>
                                          {chProductCount > 0 && (
                                            <span className="ml-1 px-1.5 py-0.2 rounded bg-white text-indigo-700 font-mono text-[10px] font-bold border border-slate-200">
                                              {chProductCount}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-400 pl-4 italic">
                                  {lang === 'bn'
                                    ? 'কোনো চাইল্ড ক্যাটাগরি তৈরি নেই।'
                                    : 'No child categories under this subcategory yet.'}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-xs text-slate-400 text-center py-4">
                          {lang === 'bn'
                            ? 'এই মূল ক্যাটাগরিতে কোনো সাব-ক্যাটাগরি নেই।'
                            : 'No sub-categories defined under this root.'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredCategories.length === 0 && (
              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 space-y-2">
                <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="font-semibold text-slate-700">
                  {lang === 'bn' ? 'কোনো ক্যাটাগরি মেলেনি।' : 'No matching categories found.'}
                </div>
                <p className="text-slate-400">
                  {lang === 'bn'
                    ? 'আপনার সার্চ কুয়েরি পরিবর্তন করুন অথবা নতুন ক্যাটাগরির জন্য রিকোয়েস্ট পাঠান।'
                    : 'Try another search term or submit a custom category request.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: STORE & PARTNER BRANDS DIRECTORY
      ==================================================================== */}
      {activeSubTab === 'BRANDS' && (
        <div className="space-y-6">
          {/* Brand Filter Bar */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'ব্র্যান্ড খুঁজুন...' : 'Search brands...'}
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg text-xs">
              {[
                { key: 'ALL', labelBn: 'সকল ব্র্যান্ড', labelEn: 'All Brands' },
                { key: 'OWN_BRAND', labelBn: 'নিজস্ব স্টোর ব্র্যান্ড', labelEn: 'Own Brand' },
                { key: 'PARTNER', labelBn: 'অংশীদার ও সরবরাহকারী', labelEn: 'Partners' },
              ].map((bf) => (
                <button
                  key={bf.key}
                  type="button"
                  onClick={() => setBrandFilter(bf.key as any)}
                  className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                    brandFilter === bf.key
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? bf.labelBn : bf.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Brands Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBrands.map((b) => (
              <div
                key={b.id}
                className={`bg-white border rounded-2xl p-6 shadow-2xs flex flex-col justify-between space-y-4 transition ${
                  b.isStoreOwnBrand
                    ? 'border-[#990000]/40 ring-1 ring-[#990000]/10'
                    : 'border-slate-200/90'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                        b.isStoreOwnBrand
                          ? 'bg-[#990000] text-white'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      }`}
                    >
                      {b.tier}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">{b.origin}</span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-base font-bold shadow-2xs shrink-0 ${
                        b.isStoreOwnBrand
                          ? 'bg-[#990000] text-white'
                          : 'bg-slate-100 text-slate-800 border border-slate-200'
                      }`}
                    >
                      {b.nameEn.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {lang === 'bn' && b.nameBn ? b.nameBn : b.nameEn}
                      </h3>
                      <div className="text-xs text-slate-500">{b.category}</div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {lang === 'bn' ? 'যুক্ত পণ্য:' : 'Active Products:'}{' '}
                    <strong className="font-mono text-slate-900">{b.productCount}</strong>
                  </span>

                  {b.isStoreOwnBrand && (
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'আপনার স্টোর' : 'Storefront'}</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Request Modal */}
      <ResellerCategoryRequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        categories={categoriesList}
        userToken={userToken}
        lang={lang}
        onSuccess={() => {
          if (onRefreshWorkspace) onRefreshWorkspace();
        }}
      />
    </div>
  );
};
