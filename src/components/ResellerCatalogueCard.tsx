import React from 'react';
import {
  Heart,
  Download,
  BadgeCheck,
  Bell,
  BellRing,
  Package,
  TrendingUp,
} from 'lucide-react';
import { ProductVisual } from './ProductVisual';
import { computeResellerProfit } from '../utils/businessRules';

export interface ResellerCatalogProduct {
  id: number;
  catalogKey?: string;
  sourceType?: 'MARKETPLACE' | 'PARTNER_RESELL' | string;
  resellerProductId?: number;
  title: string;
  titleBn?: string | null;
  category?: string | null;
  subCategory?: string | null;
  childCategory?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  galleryUrls?: string[];
  videoUrl?: string | null;
  videoSource?: string | null;
  sku?: string | null;
  variantsJson?: string | null;
  wholesaleCostBdt?: number;
  resellerPriceBdt?: number;
  maxSellingPriceBdt?: number;
  suggestedRetailPriceBdt?: number;
  minResellerPriceBdt?: number;
  estimatedProfitBdt?: number;
  stockQuantity?: number;
  inStock?: boolean;
  stockoutAt?: string | null;
  ratingAverage?: number;
  ratingCount?: number;
  sellerStoreId?: number | null;
  sellerStoreSlug?: string | null;
  sellerStoreName?: string | null;
  sellerVerified?: boolean;
  authorType?: 'ZAVORA' | 'SELLER' | string;
  isSubscribedRestock?: boolean;
  alreadyInStore?: boolean;
  resellPermitted?: boolean;
  resellRevoked?: boolean;
  myLinkId?: number | null;
  mySellingPriceBdt?: number | null;
  myLinkVisible?: boolean | null;
  myRequestStatus?: string | null;
  myRequestReason?: string | null;
  permissionStatus?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export function triggerImageDownload(url: string, filenameBase = 'zavora-product') {
  if (!url) return;
  try {
    const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40) || 'zavora-product';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.jpg`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    // Fallback silent ignore
  }
}

export function formatShortDateBn(iso?: string | null): string {
  if (!iso) return 'তারিখ পাওয়া যায়নি';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'তারিখ পাওয়া যায়নি';
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'তারিখ পাওয়া যায়নি';
  }
}

interface ResellerCatalogueCardProps {
  item: ResellerCatalogProduct;
  isFavorited: boolean;
  isRestockSubscribed?: boolean;
  showStockoutInfo?: boolean;
  onOpenDetail: (item: ResellerCatalogProduct) => void;
  onToggleFavorite: (productId: number) => void;
  onToggleRestock?: (item: ResellerCatalogProduct) => void;
  onAddToStore?: (item: ResellerCatalogProduct) => void;
  onRequestResell?: (item: ResellerCatalogProduct) => void;
  onDownloadNotice?: (msg: string) => void;
}

export const ResellerCatalogueCard: React.FC<ResellerCatalogueCardProps> = ({
  item,
  isFavorited,
  isRestockSubscribed = false,
  showStockoutInfo = false,
  onOpenDetail,
  onToggleFavorite,
  onToggleRestock,
  onAddToStore,
  onRequestResell,
  onDownloadNotice,
}) => {
  const resellerPrice = Number(
    item.resellerPriceBdt ?? item.minResellerPriceBdt ?? item.wholesaleCostBdt ?? 0
  );
  const maxSellPrice = Number(
    item.maxSellingPriceBdt ?? item.suggestedRetailPriceBdt ?? resellerPrice
  );
  const profit = computeResellerProfit(resellerPrice, maxSellPrice);
  const stockQty = Number(item.stockQuantity ?? 0);
  const inStock = stockQty > 0;
  const displayTitle = item.titleBn || item.title;

  return (
    <div
      data-testid={`reseller-catalog-card-${item.catalogKey || item.id}`}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-sm transition-all group"
    >
      {/* Image Area */}
      <div
        onClick={() => onOpenDetail(item)}
        className="relative aspect-square bg-slate-50 overflow-hidden cursor-pointer"
      >
        <ProductVisual
          src={item.imageUrl || ''}
          alt={displayTitle}
          category={item.category || ''}
        />

        {/* Stock Badge */}
        <span
          className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold border shadow-2xs ${
            inStock
              ? 'bg-emerald-600 text-white border-emerald-700'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {inStock ? 'স্টক আছে' : 'স্টক আউট'}
        </span>

        {/* Quick Actions Top-Right */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="ফেভারিট"
            data-testid={`catalog-fav-btn-${item.catalogKey || item.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(Number(item.id));
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center border shadow-xs cursor-pointer transition ${
              isFavorited
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-white/95 text-slate-600 border-slate-200 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            aria-label="ছবি ডাউনলোড"
            title="ছবি ডাউনলোড"
            onClick={(e) => {
              e.stopPropagation();
              triggerImageDownload(item.imageUrl || '', displayTitle);
              onDownloadNotice?.('ছবি ডাউনলোড শুরু হয়েছে।');
            }}
            className="w-8 h-8 rounded-full bg-white/95 text-slate-700 border border-slate-200 hover:bg-slate-900 hover:text-white flex items-center justify-center shadow-xs cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Highlighted Profit Ribbon Bottom-Left */}
        {profit > 0 && (
          <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shadow-xs flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            আপনার লাভ ৳{profit.toLocaleString()}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1 gap-2">
        <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
          <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {item.authorType === 'SELLER' ? item.sellerStoreName || 'Verified Seller' : 'Zavora Verified'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="text-left text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug hover:text-[#990000] transition cursor-pointer"
        >
          {displayTitle}
        </button>

        {/* Price Grid */}
        {item.sourceType === 'PARTNER_RESELL' && item.resellPermitted === false ? (
          <div className="mt-auto pt-2 border-t border-slate-100 space-y-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">সেলার খুচরা মূল্য</span>
              <span className="font-mono font-bold text-slate-900">
                ৳{Number(item.suggestedRetailPriceBdt || 0).toLocaleString()}
              </span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-[10px] font-bold text-amber-800 text-center">
              {item.myRequestStatus === 'PENDING'
                ? 'অনুরোধ অপেক্ষমাণ'
                : item.myRequestStatus === 'REJECTED'
                ? 'অনুরোধ বাতিল হয়েছে'
                : 'রিসেল অনুমতি প্রয়োজন'}
            </div>
          </div>
        ) : (
          <div className="mt-auto pt-2 border-t border-slate-100 space-y-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">রিসেলার প্রাইস</span>
              <span className="font-mono font-bold text-slate-900">
                ৳{resellerPrice.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">সর্বোচ্চ বিক্রয়</span>
              <span className="font-mono font-semibold text-slate-700">
                ৳{maxSellPrice.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200/80">
              <span className="font-bold text-emerald-800">আপনার লাভ</span>
              <span className="font-mono font-extrabold text-emerald-700">
                ৳{profit.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Primary Action: Add to Store / Already in Store / Request Resell */}
        {item.sourceType === 'PARTNER_RESELL' && item.resellPermitted === false
          ? onRequestResell && (
              <button
                type="button"
                disabled={item.myRequestStatus === 'PENDING'}
                data-testid={`card-request-resell-btn-${item.catalogKey || item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestResell(item);
                }}
                className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                  item.myRequestStatus === 'PENDING'
                    ? 'bg-amber-50 text-amber-800 border-amber-200 cursor-not-allowed'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                {item.myRequestStatus === 'PENDING'
                  ? 'অনুরোধ অপেক্ষমাণ'
                  : 'রিসেল অনুরোধ পাঠান'}
              </button>
            )
          : onAddToStore && (
              <button
                type="button"
                data-testid={`card-add-to-store-btn-${item.catalogKey || item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToStore(item);
                }}
                className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                  item.alreadyInStore
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                {item.alreadyInStore ? 'স্টোরে আছে' : 'আমার স্টোরে যোগ করুন'}
              </button>
            )}

        {/* Stockout Info & Notify CTA */}
        {showStockoutInfo && !inStock && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Package className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              স্টকআউট: {formatShortDateBn(item.stockoutAt)}
            </div>
            {onToggleRestock && (
              <button
                type="button"
                data-testid={`restock-notify-btn-${item.catalogKey || item.id}`}
                onClick={() => onToggleRestock(item)}
                className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border cursor-pointer transition ${
                  isRestockSubscribed
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                {isRestockSubscribed ? (
                  <>
                    <BellRing className="w-3.5 h-3.5" />
                    নোটিফিকেশন চালু আছে
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    রিস্টক হলে জানান
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
