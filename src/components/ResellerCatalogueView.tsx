import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Camera,
  SlidersHorizontal,
  Layers,
  X,
  Package,
  ChevronRight,
} from 'lucide-react';
import {
  ResellerCatalogProduct,
  ResellerCatalogueCard,
} from './ResellerCatalogueCard';
import { ProductVisual } from './ProductVisual';
import {
  computeResellerProfit,
  deduplicateCatalogItems,
} from '../utils/businessRules';

type SortKey = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC' | 'PROFIT_DESC';

interface ResellerCatalogueViewProps {
  catalog: ResellerCatalogProduct[];
  requestableProducts?: ResellerCatalogProduct[];
  favoriteProductIds: number[];
  restockKeys: string[];
  onOpenDetail: (item: ResellerCatalogProduct) => void;
  onToggleFavorite: (productId: number) => void;
  onToggleRestock: (item: ResellerCatalogProduct) => void;
  onAddToStore?: (item: ResellerCatalogProduct) => void;
  onRequestResell?: (item: ResellerCatalogProduct) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PAGE_SIZE = 12;

export const ResellerCatalogueView: React.FC<ResellerCatalogueViewProps> = ({
  catalog,
  requestableProducts = [],
  favoriteProductIds,
  restockKeys,
  onOpenDetail,
  onToggleFavorite,
  onToggleRestock,
  onAddToStore,
  onRequestResell,
  onNotify,
}) => {
  const [catalogueScope, setCatalogueScope] = useState<'PERMITTED' | 'REQUESTABLE'>('PERMITTED');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('NEWEST');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const imageSearchInputRef = useRef<HTMLInputElement | null>(null);

  const uniqueCatalog = useMemo(
    () =>
      deduplicateCatalogItems(
        catalogueScope === 'REQUESTABLE' ? requestableProducts : catalog
      ),
    [catalogueScope, catalog, requestableProducts]
  );

  // Real parent category counts
  const categoryStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; thumb: string }>();
    for (const item of uniqueCatalog) {
      const cat = String(item.category || 'General').trim();
      const prev = map.get(cat);
      if (prev) {
        prev.count += 1;
        if (!prev.thumb && item.imageUrl) prev.thumb = item.imageUrl;
      } else {
        map.set(cat, { name: cat, count: 1, thumb: item.imageUrl || '' });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [uniqueCatalog]);

  // Real subcategory thumbnail cards within selected parent category
  const subCategoryStats = useMemo(() => {
    if (selectedCategory === 'ALL') return [];
    const map = new Map<string, { name: string; count: number; thumb: string }>();
    for (const item of uniqueCatalog) {
      if (String(item.category || 'General').trim() !== selectedCategory) continue;
      const sub = String(item.subCategory || '').trim();
      if (!sub) continue;
      const prev = map.get(sub);
      if (prev) {
        prev.count += 1;
        if (!prev.thumb && item.imageUrl) prev.thumb = item.imageUrl;
      } else {
        map.set(sub, { name: sub, count: 1, thumb: item.imageUrl || '' });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [uniqueCatalog, selectedCategory]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice.trim() !== '' ? Number(minPrice) : null;
    const maxP = maxPrice.trim() !== '' ? Number(maxPrice) : null;

    const list = uniqueCatalog.filter((item) => {
      if (selectedCategory !== 'ALL') {
        const cat = String(item.category || 'General').trim();
        if (cat !== selectedCategory) return false;
      }
      if (selectedSubCategory !== 'ALL') {
        const sub = String(item.subCategory || '').trim();
        if (sub !== selectedSubCategory) return false;
      }
      if (inStockOnly && Number(item.stockQuantity ?? 0) <= 0) return false;

      const rPrice = Number(
        item.resellerPriceBdt ?? item.minResellerPriceBdt ?? item.wholesaleCostBdt ?? 0
      );
      if (minP !== null && Number.isFinite(minP) && rPrice < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && rPrice > maxP) return false;

      if (q) {
        const titleMatch = String(item.title || '').toLowerCase().includes(q);
        const titleBnMatch = String(item.titleBn || '').toLowerCase().includes(q);
        const skuMatch = String(item.sku || '').toLowerCase().includes(q);
        const catMatch = String(item.category || '').toLowerCase().includes(q);
        if (!titleMatch && !titleBnMatch && !skuMatch && !catMatch) return false;
      }
      return true;
    });

    const getResellerPrice = (item: ResellerCatalogProduct) =>
      Number(item.resellerPriceBdt ?? item.minResellerPriceBdt ?? item.wholesaleCostBdt ?? 0);
    const getProfit = (item: ResellerCatalogProduct) => {
      const rPrice = getResellerPrice(item);
      const maxSell = Number(
        item.maxSellingPriceBdt ?? item.suggestedRetailPriceBdt ?? rPrice
      );
      return computeResellerProfit(rPrice, maxSell);
    };
    const getTs = (item: ResellerCatalogProduct) => {
      const d = item.createdAt ? Date.parse(String(item.createdAt)) : 0;
      return Number.isFinite(d) && d > 0 ? d : Number(item.id || 0);
    };

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'PRICE_ASC':
          return getResellerPrice(a) - getResellerPrice(b);
        case 'PRICE_DESC':
          return getResellerPrice(b) - getResellerPrice(a);
        case 'PROFIT_DESC':
          return getProfit(b) - getProfit(a);
        case 'NEWEST':
        default:
          return getTs(b) - getTs(a);
      }
    });
    return sorted;
  }, [
    uniqueCatalog,
    searchQuery,
    selectedCategory,
    selectedSubCategory,
    inStockOnly,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  const visibleItems = useMemo(
    () => filteredAndSorted.slice(0, visibleCount),
    [filteredAndSorted, visibleCount]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedSubCategory('ALL');
    setSortBy('NEWEST');
    setInStockOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setVisibleCount(PAGE_SIZE);
  };

  const handleImageSearchClick = () => {
    onNotify('success', 'ছবি দিয়ে সার্চ শীঘ্রই আসছে। আপাতত নাম বা SKU দিয়ে সার্চ করুন।');
  };

  return (
    <div data-testid="reseller-catalogue-view" className="space-y-4 sm:space-y-5">
      {/* Header & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">সকল প্রোডাক্ট</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              রিসেল-অনুমোদিত পণ্য ({uniqueCatalog.length} টি) — লাভ ও স্টক তাৎক্ষণিক দেখুন
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            ফিল্টার
          </button>
        </div>

        {/* Permitted vs Requestable Tabs */}
        {requestableProducts.length > 0 && (
          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50">
            <button
              type="button"
              data-testid="catalogue-scope-permitted"
              onClick={() => {
                setCatalogueScope('PERMITTED');
                setSelectedCategory('ALL');
                setSelectedSubCategory('ALL');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                catalogueScope === 'PERMITTED'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              রিসেল অনুমোদিত ({catalog.length})
            </button>
            <button
              type="button"
              data-testid="catalogue-scope-requestable"
              onClick={() => {
                setCatalogueScope('REQUESTABLE');
                setSelectedCategory('ALL');
                setSelectedSubCategory('ALL');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                catalogueScope === 'REQUESTABLE'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              রিসেল অনুরোধযোগ্য ({requestableProducts.length})
            </button>
          </div>
        )}

        {/* Search + Image Search + Sort */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-7 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              data-testid="catalogue-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="পণ্যের নাম বা SKU দিয়ে খুঁজুন..."
              className="w-full pl-9 pr-20 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="সার্চ মুছুন"
                onClick={() => setSearchQuery('')}
                className="absolute right-11 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <input
              ref={imageSearchInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSearchClick}
            />
            <button
              type="button"
              data-testid="catalogue-image-search-btn"
              title="ছবি দিয়ে সার্চ (শীঘ্রই আসছে)"
              onClick={handleImageSearchClick}
              className="absolute right-2 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-5 flex items-center gap-2">
            <select
              data-testid="catalogue-sort-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortKey);
                setVisibleCount(PAGE_SIZE);
              }}
              className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-[#990000]"
            >
              <option value="NEWEST">সর্ট: নতুন আগে</option>
              <option value="PRICE_ASC">দাম কম-বেশি</option>
              <option value="PRICE_DESC">দাম বেশি-কম</option>
              <option value="PROFIT_DESC">লাভ বেশি আগে</option>
            </select>
            <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                data-testid="catalogue-instock-toggle"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="accent-[#990000]"
              />
              স্টক আছে শুধু
            </label>
          </div>
        </div>

        {/* Expandable Price Range Filters */}
        {filtersOpen && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                সর্বনিম্ন রিসেলার প্রাইস (৳)
              </label>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="যেমন: 300"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                সর্বোচ্চ রিসেলার প্রাইস (৳)
              </label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="যেমন: 2500"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="py-2 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              সব ফিল্টার রিসেট করুন
            </button>
          </div>
        )}
      </div>

      {/* Category Browser (Parent Categories with Real Counts) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#990000]" />
            ক্যাটাগরি ব্রাউজার
          </div>
          {selectedCategory !== 'ALL' && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSubCategory('ALL');
              }}
              className="text-[11px] font-bold text-[#990000] hover:underline cursor-pointer"
            >
              সব ক্যাটাগরি দেখুন
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
          <button
            type="button"
            data-testid="catalogue-category-all"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedSubCategory('ALL');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 cursor-pointer transition ${
              selectedCategory === 'ALL'
                ? 'bg-[#990000] text-white border-[#990000]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            সব ({uniqueCatalog.length})
          </button>
          {categoryStats.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                data-testid={`catalogue-category-${cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setSelectedSubCategory('ALL');
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 cursor-pointer transition ${
                  active
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-6 h-6 rounded-md overflow-hidden bg-slate-100 shrink-0">
                  <ProductVisual src={cat.thumb} alt={cat.name} />
                </div>
                <span>{cat.name}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subcategory Thumbnail Cards */}
        {subCategoryStats.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <ChevronRight className="w-3.5 h-3.5" />
              সাবক্যাটাগরি ({selectedCategory})
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedSubCategory('ALL');
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                  selectedSubCategory === 'ALL'
                    ? 'border-[#990000] bg-red-50/60 text-[#990000]'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <div className="text-xs font-bold truncate">সব</div>
              </button>
              {subCategoryStats.map((sub) => {
                const active = selectedSubCategory === sub.name;
                return (
                  <button
                    key={sub.name}
                    type="button"
                    onClick={() => {
                      setSelectedSubCategory(sub.name);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition ${
                      active
                        ? 'border-[#990000] bg-red-50/60 text-[#990000]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100">
                      <ProductVisual src={sub.thumb} alt={sub.name} />
                    </div>
                    <div className="text-[11px] font-bold truncate max-w-full">{sub.name}</div>
                    <div className="text-[10px] font-mono text-slate-500">({sub.count})</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Product Grid */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-2">
          <Package className="w-9 h-9 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">কোনো প্রোডাক্ট পাওয়া যায়নি</div>
          <div className="text-xs text-slate-500">
            ফিল্টার বা সার্চ পরিবর্তন করে আবার চেষ্টা করুন।
          </div>
          {(searchQuery || selectedCategory !== 'ALL' || inStockOnly || minPrice || maxPrice) && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
            >
              সব ফিল্টার রিসেট করুন
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {visibleItems.map((item) => {
              const catKey = item.catalogKey || `${item.sourceType === 'MARKETPLACE' ? 'mp' : 'rp'}-${item.id}`;
              return (
                <ResellerCatalogueCard
                  key={catKey}
                  item={item}
                  isFavorited={favoriteProductIds.includes(Number(item.id))}
                  isRestockSubscribed={restockKeys.includes(catKey)}
                  onOpenDetail={onOpenDetail}
                  onToggleFavorite={onToggleFavorite}
                  onToggleRestock={onToggleRestock}
                  onAddToStore={onAddToStore}
                  onRequestResell={onRequestResell}
                  onDownloadNotice={(msg) => onNotify('success', msg)}
                />
              );
            })}
          </div>

          {visibleCount < filteredAndSorted.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                data-testid="catalogue-load-more-btn"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
              >
                আরো দেখুন ({filteredAndSorted.length - visibleCount} টি বাকি)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
