import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Copy,
  Check,
  Download,
  Heart,
  Share2,
  Store,
  Star,
  ShoppingBag,
  PlusCircle,
  TrendingUp,
  Bell,
  BellRing,
  PlayCircle,
} from 'lucide-react';
import {
  ResellerCatalogProduct,
  triggerImageDownload,
} from './ResellerCatalogueCard';
import { ProductVisual } from './ProductVisual';
import {
  computeResellerProfit,
  sanitizeSafeHttpUrl,
} from '../utils/businessRules';

interface ResellerProductDetailViewProps {
  item: ResellerCatalogProduct;
  isFavorited: boolean;
  isRestockSubscribed: boolean;
  onBack: () => void;
  onToggleFavorite: (productId: number) => void;
  onToggleRestock: (item: ResellerCatalogProduct) => void;
  onAddToStore: (item: ResellerCatalogProduct) => void;
  onManualOrder: (item: ResellerCatalogProduct) => void;
  onOpenSellerShop: (storeIdOrSlug: number | string) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function getSafeVideoEmbed(url: string): { kind: 'DIRECT' | 'IFRAME' | 'NONE'; src: string } {
  const safe = sanitizeSafeHttpUrl(url);
  if (!safe) return { kind: 'NONE', src: '' };
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(safe)) {
    return { kind: 'DIRECT', src: safe };
  }
  const ytMatch = safe.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch) {
    return { kind: 'IFRAME', src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0` };
  }
  const driveMatch = safe.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (driveMatch) {
    return { kind: 'IFRAME', src: `https://drive.google.com/file/d/${driveMatch[1]}/preview` };
  }
  return { kind: 'DIRECT', src: safe };
}

export const ResellerProductDetailView: React.FC<ResellerProductDetailViewProps> = ({
  item,
  isFavorited,
  isRestockSubscribed,
  onBack,
  onToggleFavorite,
  onToggleRestock,
  onAddToStore,
  onManualOrder,
  onOpenSellerShop,
  onNotify,
}) => {
  const images = useMemo(() => {
    const arr = Array.isArray(item.galleryUrls) && item.galleryUrls.length > 0
      ? item.galleryUrls
      : item.imageUrl
      ? [item.imageUrl]
      : [];
    return Array.from(new Set(arr.filter(Boolean)));
  }, [item.galleryUrls, item.imageUrl]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copiedDesc, setCopiedDesc] = useState(false);

  const variants = useMemo(() => {
    try {
      const parsed = JSON.parse(item.variantsJson || '[]');
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch {
      return [];
    }
  }, [item.variantsJson]);

  const resellerPrice = Number(
    item.resellerPriceBdt ?? item.minResellerPriceBdt ?? item.wholesaleCostBdt ?? 0
  );
  const maxSellPrice = Number(
    item.maxSellingPriceBdt ?? item.suggestedRetailPriceBdt ?? resellerPrice
  );
  const profit = computeResellerProfit(resellerPrice, maxSellPrice);
  const inStock = Number(item.stockQuantity ?? 0) > 0;
  const activeImg = images[activeImageIdx] || item.imageUrl || '';
  const displayTitle = item.titleBn || item.title;
  const videoEmbed = getSafeVideoEmbed(item.videoUrl || '');
  const ratingCount = Number(item.ratingCount || 0);
  const ratingAvg = Number(item.ratingAverage || 0);

  const handleCopyDescription = () => {
    const text = `${displayTitle}\n\n${item.description || ''}\nমূল্য: ৳${maxSellPrice.toLocaleString()}`.trim();
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedDesc(true);
    onNotify('success', 'পণ্যের বিবরণ কপি হয়েছে!');
    window.setTimeout(() => setCopiedDesc(false), 2000);
  };

  const handleShareCopy = () => {
    const url = `${window.location.origin}/reseller?catalog=${encodeURIComponent(
      item.catalogKey || String(item.id)
    )}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    onNotify('success', 'প্রোডাক্ট লিংক কপি হয়েছে!');
  };

  return (
    <div data-testid="reseller-product-detail-view" className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        ক্যাটালগে ফিরুন
      </button>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
            <ProductVisual
              src={activeImg}
              alt={displayTitle}
              category={item.category || ''}
            />
            <span
              className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold text-white ${
                inStock ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              {inStock ? `স্টক আছে (${item.stockQuantity})` : 'স্টক আউট'}
            </span>
            {activeImg && (
              <button
                type="button"
                data-testid="detail-download-active-image"
                onClick={() => {
                  triggerImageDownload(activeImg, `${displayTitle}-${activeImageIdx + 1}`);
                  onNotify('success', 'ছবি ডাউনলোড শুরু হয়েছে।');
                }}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                ছবি ডাউনলোড
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <div key={img} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer ${
                      idx === activeImageIdx ? 'border-[#990000]' : 'border-slate-200'
                    }`}
                  >
                    <ProductVisual src={img} alt={`${displayTitle} ${idx + 1}`} />
                  </button>
                  <button
                    type="button"
                    title="ছবি ডাউনলোড"
                    onClick={() => {
                      triggerImageDownload(img, `${displayTitle}-${idx + 1}`);
                      onNotify('success', 'ছবি ডাউনলোড শুরু হয়েছে।');
                    }}
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:bg-slate-900 hover:text-white cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <BadgeCheck className="w-4 h-4" />
              Zavora Verified Product
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              {ratingCount > 0 ? (
                <>
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="font-bold text-slate-900">{ratingAvg.toFixed(1)}</span>
                  <span>({ratingCount} রিভিউ)</span>
                </>
              ) : (
                <span className="text-slate-500">নতুন পণ্য</span>
              )}
            </div>
          </div>

          <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-snug">
            {displayTitle}
          </h1>

          {item.sku && (
            <div className="text-xs font-mono text-slate-500">
              SKU: {item.sku} · ক্যাটাগরি: {item.category || 'General'}
            </div>
          )}

          {/* Seller Shop Link (NO phone / WhatsApp) */}
          {item.authorType === 'SELLER' && (item.sellerStoreId || item.sellerStoreSlug) && (
            <button
              type="button"
              data-testid="detail-open-seller-shop-btn"
              onClick={() =>
                onOpenSellerShop(item.sellerStoreSlug || item.sellerStoreId || '')
              }
              className="w-full sm:w-auto inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left cursor-pointer transition"
            >
              <div className="w-8 h-8 rounded-lg bg-[#990000]/10 text-[#990000] flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-slate-500">সেলার শপ</div>
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                  {item.sellerStoreName || 'Verified Seller'}
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </div>
            </button>
          )}

          {/* Reseller Pricing & Profit Box */}
          {item.sourceType === 'PARTNER_RESELL' && item.resellPermitted === false ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <div className="text-xs font-bold text-amber-900">
                {item.myRequestStatus === 'PENDING'
                  ? 'আপনার রিসেল অনুরোধ অপেক্ষমাণ আছে'
                  : item.myRequestStatus === 'REJECTED'
                  ? 'পূর্ববর্তী রিসেল অনুরোধ বাতিল হয়েছে'
                  : 'এই পণ্যে এখনো রিসেল অনুমতি চালু নেই'}
              </div>
              <div className="text-xs text-amber-800">
                {item.myRequestStatus === 'REJECTED' && item.myRequestReason
                  ? `কারণ: ${item.myRequestReason}`
                  : 'নিচের বাটন থেকে সেলারের কাছে রিসেল অনুরোধ পাঠান। অনুমোদনের পর আপনি রিসেলার প্রাইস ও লাভ দেখতে পারবেন।'}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] sm:text-xs text-slate-500">রিসেলার প্রাইস</div>
                <div className="text-sm sm:text-lg font-mono font-extrabold text-slate-900 mt-0.5">
                  ৳{resellerPrice.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] sm:text-xs text-slate-500">সর্বোচ্চ বিক্রয় মূল্য</div>
                <div className="text-sm sm:text-lg font-mono font-extrabold text-slate-900 mt-0.5">
                  ৳{maxSellPrice.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] sm:text-xs font-bold text-emerald-800 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  আপনার লাভ
                </div>
                <div className="text-sm sm:text-lg font-mono font-extrabold text-emerald-700 mt-0.5">
                  ৳{profit.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Variations */}
          {variants.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">সাইজ / ভেরিয়েশন</div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v: any, i: number) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    {typeof v === 'string' ? v : v?.name || v?.label || v?.value || 'Option'}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            {item.sourceType === 'PARTNER_RESELL' && item.resellPermitted === false ? (
              <button
                type="button"
                disabled={item.myRequestStatus === 'PENDING'}
                data-testid="detail-request-resell-btn"
                onClick={() => onAddToStore(item)}
                className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer border ${
                  item.myRequestStatus === 'PENDING'
                    ? 'bg-amber-50 text-amber-800 border-amber-200 cursor-not-allowed'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                {item.myRequestStatus === 'PENDING'
                  ? 'অনুরোধ অপেক্ষমাণ'
                  : item.myRequestStatus === 'REJECTED'
                  ? 'আবার রিসেল অনুরোধ পাঠান'
                  : 'রিসেল অনুরোধ পাঠান'}
              </button>
            ) : (
              <button
                type="button"
                data-testid="detail-add-to-store-btn"
                onClick={() => onAddToStore(item)}
                className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer border ${
                  item.alreadyInStore
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                {item.alreadyInStore ? 'স্টোরে আছে (মূল্য এডিট)' : 'আমার স্টোরে যোগ করুন'}
              </button>
            )}
            {inStock && !(item.sourceType === 'PARTNER_RESELL' && item.resellPermitted === false) ? (
              <button
                type="button"
                data-testid="detail-manual-order-btn"
                onClick={() => onManualOrder(item)}
                className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                অর্ডার তালিকায় যোগ করুন
              </button>
            ) : !inStock ? (
              <button
                type="button"
                onClick={() => onToggleRestock(item)}
                className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 border cursor-pointer ${
                  isRestockSubscribed
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-rose-600 text-white border-rose-600'
                }`}
              >
                {isRestockSubscribed ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                {isRestockSubscribed ? 'নোটিফিকেশন চালু আছে' : 'রিস্টক হলে জানান'}
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="detail-fav-toggle-btn"
              onClick={() => onToggleFavorite(Number(item.id))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                isFavorited
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
              {isFavorited ? 'ফেভারিট করা আছে' : 'ফেভারিট করুন'}
            </button>
            <button
              type="button"
              onClick={handleShareCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              শেয়ার লিংক কপি
            </button>
          </div>

          {/* Description + Copy */}
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">পণ্যের বিবরণ</h3>
              <button
                type="button"
                data-testid="detail-copy-description-btn"
                onClick={handleCopyDescription}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {copiedDesc ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedDesc ? 'কপি হয়েছে' : 'কপি করুন'}
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {item.description || 'কোনো বিবরণ যুক্ত করা হয়নি।'}
            </p>
          </div>

          {/* In-Site Video Player */}
          {videoEmbed.kind !== 'NONE' && (
            <div
              data-testid="detail-insite-video-player"
              className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-900"
            >
              <div className="px-4 py-2 bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4 text-amber-400" />
                প্রোডাক্ট ভিডিও
              </div>
              {videoEmbed.kind === 'DIRECT' ? (
                <video
                  src={videoEmbed.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[380px] bg-black"
                />
              ) : (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={videoEmbed.src}
                    title={`${displayTitle} Video`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
