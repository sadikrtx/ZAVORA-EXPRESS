import React, { useState, useMemo } from 'react';
import {
  BadgeCheck,
  Copy,
  Check,
  Download,
  TrendingUp,
  Store,
  Sparkles,
  Package,
} from 'lucide-react';
import {
  ResellerCatalogProduct,
  triggerImageDownload,
} from './ResellerCatalogueCard';
import { ProductVisual } from './ProductVisual';
import {
  computeResellerProfit,
  deduplicateCatalogItems,
  formatTimeAgoBn,
} from '../utils/businessRules';

type FeedTab = 'ZAVORA' | 'SELLER';

interface ResellerNewPostFeedViewProps {
  catalog: ResellerCatalogProduct[];
  onOpenDetail: (item: ResellerCatalogProduct) => void;
  onOpenSellerShop: (storeIdOrSlug: number | string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const FEED_PAGE_SIZE = 10;

export const ResellerNewPostFeedView: React.FC<ResellerNewPostFeedViewProps> = ({
  catalog,
  onOpenDetail,
  onOpenSellerShop,
  onNotify,
}) => {
  const [feedTab, setFeedTab] = useState<FeedTab>('ZAVORA');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(FEED_PAGE_SIZE);

  const uniqueCatalog = useMemo(() => deduplicateCatalogItems(catalog), [catalog]);

  const tabItems = useMemo(() => {
    const filtered = uniqueCatalog.filter((item) =>
      feedTab === 'ZAVORA' ? item.authorType !== 'SELLER' : item.authorType === 'SELLER'
    );
    return filtered.sort((a, b) => {
      const tsA = a.createdAt ? Date.parse(String(a.createdAt)) : 0;
      const tsB = b.createdAt ? Date.parse(String(b.createdAt)) : 0;
      if (tsA && tsB && tsA !== tsB) return tsB - tsA;
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [uniqueCatalog, feedTab]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of tabItems) {
      const cat = String(item.category || 'General').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [tabItems]);

  const subCategories = useMemo(() => {
    if (selectedCategory === 'ALL') return [];
    const set = new Set<string>();
    for (const item of tabItems) {
      if (String(item.category || 'General').trim() === selectedCategory && item.subCategory) {
        set.add(String(item.subCategory).trim());
      }
    }
    return Array.from(set);
  }, [tabItems, selectedCategory]);

  const visiblePosts = useMemo(() => {
    return tabItems
      .filter((item) => {
        if (selectedCategory !== 'ALL' && String(item.category || 'General').trim() !== selectedCategory) {
          return false;
        }
        if (selectedSubCategory !== 'ALL' && String(item.subCategory || '').trim() !== selectedSubCategory) {
          return false;
        }
        return true;
      })
      .slice(0, visibleCount);
  }, [tabItems, selectedCategory, selectedSubCategory, visibleCount]);

  const zavoraCount = useMemo(
    () => uniqueCatalog.filter((x) => x.authorType !== 'SELLER').length,
    [uniqueCatalog]
  );
  const sellerCount = useMemo(
    () => uniqueCatalog.filter((x) => x.authorType === 'SELLER').length,
    [uniqueCatalog]
  );

  const handleCopyCaption = (item: ResellerCatalogProduct, key: string) => {
    const maxSell = Number(
      item.maxSellingPriceBdt ?? item.suggestedRetailPriceBdt ?? item.resellerPriceBdt ?? 0
    );
    const caption = `${item.titleBn || item.title}\n\n${item.description || ''}\nমূল্য: ৳${maxSell.toLocaleString()}`.trim();
    navigator.clipboard?.writeText(caption).catch(() => {});
    setCopiedId(key);
    onNotify('success', 'ক্যাপশন কপি হয়েছে!');
    window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
  };

  return (
    <div data-testid="reseller-new-post-feed-view" className="max-w-2xl mx-auto space-y-4">
      {/* Header + Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">নতুন পোস্ট</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            নতুন রিসেল-অনুমোদিত পণ্য স্বয়ংক্রিয়ভাবে এখানে সবার উপরে যুক্ত হয়।
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            data-testid="feed-tab-zavora"
            onClick={() => {
              setFeedTab('ZAVORA');
              setSelectedCategory('ALL');
              setSelectedSubCategory('ALL');
              setVisibleCount(FEED_PAGE_SIZE);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              feedTab === 'ZAVORA'
                ? 'bg-white text-[#990000] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            জাবোরা পোস্ট ({zavoraCount})
          </button>
          <button
            type="button"
            data-testid="feed-tab-seller"
            onClick={() => {
              setFeedTab('SELLER');
              setSelectedCategory('ALL');
              setSelectedSubCategory('ALL');
              setVisibleCount(FEED_PAGE_SIZE);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              feedTab === 'SELLER'
                ? 'bg-white text-[#990000] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            সেলার পোস্ট ({sellerCount})
          </button>
        </div>

        {/* Category Chips */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSubCategory('ALL');
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              সব ({tabItems.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.name);
                  setSelectedSubCategory('ALL');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 cursor-pointer ${
                  selectedCategory === c.name
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {c.name} ({c.count})
              </button>
            ))}
          </div>
        )}

        {/* Subcategory Strip */}
        {subCategories.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSelectedSubCategory('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 cursor-pointer ${
                selectedSubCategory === 'ALL'
                  ? 'bg-[#990000] text-white border-[#990000]'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              সব সাবক্যাটাগরি
            </button>
            {subCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubCategory(sub)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 cursor-pointer ${
                  selectedSubCategory === sub
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Feed Cards */}
      {visiblePosts.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">কোনো নতুন পোস্ট নেই</div>
          <div className="text-xs text-slate-500">
            {feedTab === 'ZAVORA'
              ? 'জাবোরা থেকে নতুন পণ্য যুক্ত হলে এখানে সবার আগে দেখা যাবে।'
              : 'কোনো সেলার রিসেল অনুমতি দিয়ে নতুন পণ্য পোস্ট করলে এখানে দেখা যাবে।'}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((item) => {
            const key = item.catalogKey || `${item.authorType}-${item.id}`;
            const resellerPrice = Number(
              item.resellerPriceBdt ?? item.minResellerPriceBdt ?? item.wholesaleCostBdt ?? 0
            );
            const maxSellPrice = Number(
              item.maxSellingPriceBdt ?? item.suggestedRetailPriceBdt ?? resellerPrice
            );
            const profit = computeResellerProfit(resellerPrice, maxSellPrice);
            const inStock = Number(item.stockQuantity ?? 0) > 0;
            const displayTitle = item.titleBn || item.title;
            const isExpanded = Boolean(expandedIds[key]);
            const images =
              Array.isArray(item.galleryUrls) && item.galleryUrls.length > 0
                ? item.galleryUrls
                : item.imageUrl
                ? [item.imageUrl]
                : [];
            const desc = String(item.description || '').trim();
            const authorName =
              item.authorType === 'SELLER'
                ? item.sellerStoreName || 'Verified Seller'
                : 'Zavora Express';

            return (
              <article
                key={key}
                data-testid={`feed-post-${key}`}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                {/* Post Header */}
                <div className="p-4 pb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#990000] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {authorName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.authorType === 'SELLER' && (item.sellerStoreSlug || item.sellerStoreId)) {
                            onOpenSellerShop(item.sellerStoreSlug || item.sellerStoreId || '');
                          }
                        }}
                        className={`text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1 truncate ${
                          item.authorType === 'SELLER' ? 'hover:text-[#990000] cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <span className="truncate">{authorName}</span>
                        <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      </button>
                      <div className="text-[11px] text-slate-500">
                        {formatTimeAgoBn(item.createdAt)} · {inStock ? 'স্টক আছে' : 'স্টক আউট'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerImageDownload(images[0] || item.imageUrl || '', displayTitle);
                      onNotify('success', 'ছবি ডাউনলোড শুরু হয়েছে।');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    IMAGE
                  </button>
                </div>

                {/* Pricing Strip */}
                <div className="px-4 pb-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-mono font-bold text-slate-900">
                    রিসেলার ৳{resellerPrice.toLocaleString()}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-mono font-semibold text-slate-700">
                    সর্বোচ্চ ৳{maxSellPrice.toLocaleString()}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-mono font-bold text-emerald-700 inline-flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    লাভ ৳{profit.toLocaleString()}
                  </span>
                  <span
                    className={`px-2 py-1 rounded-lg font-bold ${
                      inStock
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {inStock ? `স্টক: ${item.stockQuantity}` : 'স্টক আউট'}
                  </span>
                </div>

                {/* Title & Description + READ MORE */}
                <div className="px-4 pb-3 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="text-left text-sm sm:text-base font-bold text-slate-900 hover:text-[#990000] transition cursor-pointer"
                  >
                    {displayTitle}
                  </button>
                  {desc && (
                    <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {isExpanded || desc.length <= 130 ? desc : `${desc.slice(0, 130)}...`}
                      {desc.length > 130 && !isExpanded && (
                        <button
                          type="button"
                          data-testid={`feed-read-more-${key}`}
                          onClick={() => setExpandedIds((prev) => ({ ...prev, [key]: true }))}
                          className="ml-1.5 text-xs font-bold text-[#990000] hover:underline cursor-pointer"
                        >
                          READ MORE
                        </button>
                      )}
                      {isExpanded && (
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            data-testid={`feed-copy-btn-${key}`}
                            onClick={() => handleCopyCaption(item, key)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                          >
                            {copiedId === key ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedId === key ? 'কপি হয়েছে' : 'কপি করুন'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedIds((prev) => ({ ...prev, [key]: false }))}
                            className="text-xs text-slate-500 hover:underline cursor-pointer"
                          >
                            কম দেখুন
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Image Grid with +N Overlay */}
                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="w-full block bg-slate-100 cursor-pointer"
                  >
                    {images.length === 1 ? (
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <ProductVisual src={images[0]} alt={displayTitle} />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-0.5">
                        {images.slice(0, 4).map((img, idx) => {
                          const remaining = images.length - 4;
                          const showOverlay = idx === 3 && remaining > 0;
                          return (
                            <div key={`${img}-${idx}`} className="relative aspect-square overflow-hidden">
                              <ProductVisual src={img} alt={`${displayTitle} ${idx + 1}`} />
                              {showOverlay && (
                                <div className="absolute inset-0 bg-slate-900/60 text-white text-2xl font-extrabold flex items-center justify-center">
                                  +{remaining}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </button>
                )}

                {/* Bottom Action */}
                <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCaption(item, key)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    ক্যাপশন কপি
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="text-xs font-bold text-[#990000] hover:underline cursor-pointer"
                  >
                    বিস্তারিত দেখুন →
                  </button>
                </div>
              </article>
            );
          })}

          {visibleCount < tabItems.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + FEED_PAGE_SIZE)}
                className="px-6 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 cursor-pointer"
              >
                আরো পোস্ট দেখুন
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
