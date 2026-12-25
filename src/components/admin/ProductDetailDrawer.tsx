import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Package,
  Store,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { formatBnMoney } from './adminNavConfig';
import { isTestRecord } from './adminSharedUi';

export interface ProductQualityFlag {
  code: 'MISSING_IMAGE' | 'BRAND_EQUALS_STORE' | 'ZERO_COST' | 'ZERO_STOCK' | 'DUPLICATE';
  labelBn: string;
}

export function isValidImageUrl(url: string | null | undefined): boolean {
  const s = String(url || '').trim();
  if (!s) return false;
  if (/placeholder|no-image|default-product/i.test(s)) return false;
  return /^(https?:\/\/|\/|data:image\/)/i.test(s);
}

export function parseGalleryImages(product: any): string[] {
  const list: string[] = [];
  if (isValidImageUrl(product?.imageUrl)) list.push(String(product.imageUrl).trim());
  try {
    const parsed = JSON.parse(product?.galleryJson || '[]');
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        const u = typeof item === 'string' ? item : item?.url;
        if (isValidImageUrl(u) && !list.includes(String(u).trim())) {
          list.push(String(u).trim());
        }
      }
    }
  } catch {
    // ignore invalid gallery JSON
  }
  return list;
}

export function getProductQualityFlags(
  product: any,
  storeName?: string | null
): ProductQualityFlag[] {
  const flags: ProductQualityFlag[] = [];
  if (!isValidImageUrl(product?.imageUrl)) {
    flags.push({ code: 'MISSING_IMAGE', labelBn: 'ছবি নেই বা সঠিক নয়' });
  }
  const brand = String(product?.brandName || product?.originalBrandName || '').trim().toLowerCase();
  const sName = String(storeName || product?.storeName || '').trim().toLowerCase();
  if (brand && sName && brand === sName) {
    flags.push({ code: 'BRAND_EQUALS_STORE', labelBn: 'ব্র্যান্ডের নাম স্টোরের নামের সমান' });
  }
  if (Number(product?.privatePurchaseCostBdt || 0) <= 0) {
    flags.push({ code: 'ZERO_COST', labelBn: 'ক্রয়মূল্য ০ টাকা' });
  }
  if (!product?.unlimitedStock && Number(product?.stockQuantity ?? 0) <= 0) {
    flags.push({ code: 'ZERO_STOCK', labelBn: 'স্টক শেষ (০)' });
  }
  if (product?.duplicateFlagged) {
    flags.push({
      code: 'DUPLICATE',
      labelBn: product?.duplicateReason ? `ডুপ্লিকেট: ${product.duplicateReason}` : 'ডুপ্লিকেট সন্দেহ',
    });
  }
  return flags;
}

export function getStorefrontStatusBadge(status: string | null | undefined): {
  labelBn: string;
  classes: string;
} {
  switch (String(status || '').toUpperCase()) {
    case 'PUBLISHED':
      return {
        labelBn: 'প্রকাশিত',
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'DRAFT':
      return {
        labelBn: 'খসড়া',
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case 'PENDING_APPROVAL':
    case 'PENDING':
      return {
        labelBn: 'যাচাই বাকি',
        classes: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'SUSPENDED':
    case 'ARCHIVED':
      return {
        labelBn: 'স্থগিত',
        classes: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    default:
      return {
        labelBn: 'অজানা',
        classes: 'bg-slate-100 text-slate-600 border-slate-200',
      };
  }
}

export function getMarketplaceStatusBadge(
  status: string | null | undefined,
  showOnMarketplace?: boolean
): {
  labelBn: string;
  classes: string;
  key: 'APPROVED' | 'PENDING' | 'REJECTED' | 'NOT_SUBMITTED';
} {
  const s = String(status || '').toUpperCase();
  if (s === 'APPROVED') {
    return {
      key: 'APPROVED',
      labelBn: 'অনুমোদিত',
      classes: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  if (s === 'PENDING') {
    return {
      key: 'PENDING',
      labelBn: 'অপেক্ষমাণ',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  if (s === 'REJECTED') {
    return {
      key: 'REJECTED',
      labelBn: 'প্রত্যাখ্যাত',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (showOnMarketplace) {
    return {
      key: 'PENDING',
      labelBn: 'অপেক্ষমাণ',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    key: 'NOT_SUBMITTED',
    labelBn: 'জমা নয়',
    classes: 'bg-slate-50 text-slate-500 border-slate-200',
  };
}

interface ProductDetailDrawerProps {
  product: any | null;
  store?: any | null;
  onClose: () => void;
  onApproveMarketplace?: (product: any) => void;
  onRejectMarketplace?: (product: any) => void;
  onOpenPerformance?: (product: any) => void;
}

export const ProductDetailDrawer: React.FC<ProductDetailDrawerProps> = ({
  product,
  store,
  onClose,
  onApproveMarketplace,
  onRejectMarketplace,
  onOpenPerformance,
}) => {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveImgIdx(0);
    setBrokenImages({});
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  const gallery = useMemo(() => (product ? parseGalleryImages(product) : []), [product]);
  const storeName = store?.nameBn || store?.name || product?.storeName || null;
  const storeSlug = store?.slug || product?.storeSlug || null;
  const qualityFlags = useMemo(
    () => (product ? getProductQualityFlags(product, storeName) : []),
    [product, storeName]
  );

  if (!product) return null;

  const sfBadge = getStorefrontStatusBadge(product.publicationStatus);
  const mpBadge = getMarketplaceStatusBadge(
    product.marketplaceApprovalStatus,
    product.showOnMarketplace
  );
  const activeImg = gallery[activeImgIdx];
  const imgBroken = !activeImg || Boolean(brokenImages[activeImg]);
  const isTest = isTestRecord(product.title, product.titleBn, storeName);
  const brandLabel = product.brandName || product.originalBrandName || 'উল্লেখ নেই';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-1">
              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${sfBadge.classes}`}>
                স্টোরফ্রন্ট: {sfBadge.labelBn}
              </span>
              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${mpBadge.classes}`}>
                মার্কেটপ্লেস: {mpBadge.labelBn}
              </span>
              {isTest && (
                <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-700">
                  TEST
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              {product.titleBn || product.title}
            </h2>
            {product.titleBn && product.title && product.titleBn !== product.title && (
              <p className="text-xs text-slate-500 mt-0.5">{product.title}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Data Quality Warning Banner */}
          {qualityFlags.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>তথ্য অসম্পূর্ণ ({qualityFlags.length}টি সতর্কতা)</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-amber-800">
                {qualityFlags.map((f) => (
                  <li key={f.code}>{f.labelBn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Rejection reason if previously rejected */}
          {product.marketplaceApprovalStatus === 'REJECTED' && product.marketplaceRejectionReason && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
              <div className="font-bold mb-0.5">পূর্ববর্তী প্রত্যাখ্যানের কারণ:</div>
              <div>{product.marketplaceRejectionReason}</div>
            </div>
          )}

          {/* Image Preview */}
          <div className="space-y-2">
            <div className="aspect-[16/10] w-full rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
              {!imgBroken ? (
                <img
                  src={activeImg}
                  alt={product.title}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [activeImg]: true }))
                  }
                  className="w-full h-full object-contain bg-white"
                />
              ) : (
                <div className="text-center text-slate-400 space-y-1">
                  <ImageOff className="w-8 h-8 mx-auto" />
                  <p className="text-xs font-medium">ছবি লোড হয়নি বা দেওয়া হয়নি</p>
                </div>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === activeImgIdx ? 'border-slate-900' : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pricing & Stock Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">বিক্রয় মূল্য</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {formatBnMoney(product.sellingPriceBdt)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">রিসেলার মূল্য</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {Number(product.resellerPriceBdt || 0) > 0
                  ? formatBnMoney(product.resellerPriceBdt)
                  : 'নির্ধারিত নয়'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">সর্বোচ্চ মূল্য</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {Number(product.maxSellingPriceBdt || 0) > 0
                  ? formatBnMoney(product.maxSellingPriceBdt)
                  : 'সীমা নেই'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">ক্রয়মূল্য (গোপনীয়)</div>
              <div
                className={`text-sm font-bold tabular-nums mt-0.5 ${
                  Number(product.privatePurchaseCostBdt || 0) <= 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {formatBnMoney(product.privatePurchaseCostBdt || 0)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">স্টক পরিমাণ</div>
              <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                {product.unlimitedStock
                  ? 'আনলিমিটেড'
                  : `${Number(product.stockQuantity ?? 0).toLocaleString('bn-BD')} টি`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200">
              <div className="text-[11px] text-slate-500">SKU</div>
              <div className="text-[11px] font-mono font-semibold text-slate-800 mt-1 truncate">
                {product.sku || '—'}
              </div>
            </div>
          </div>

          {/* Store, Category, Brand */}
          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5" /> বিক্রেতার স্টোর
              </span>
              {storeSlug ? (
                <a
                  href={`/store/${storeSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  <span>{storeName || storeSlug}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="font-semibold text-slate-900">{storeName || 'অজানা'}</span>
              )}
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> ক্যাটাগরি
              </span>
              <span className="font-semibold text-slate-900 text-right">
                {[product.category, product.subCategory, product.childCategory]
                  .filter(Boolean)
                  .join(' › ') || 'নির্ধারিত নয়'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" /> ব্র্যান্ড
              </span>
              <span className="font-semibold text-slate-900">{brandLabel}</span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900">পণ্যের বিবরণ</h3>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
              {product.description ? product.description : 'কোনো বিবরণ দেওয়া হয়নি।'}
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          {onOpenPerformance ? (
            <button
              type="button"
              onClick={() => onOpenPerformance(product)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>পারফরম্যান্স</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {onRejectMarketplace && mpBadge.key !== 'REJECTED' && (
              <button
                type="button"
                onClick={() => onRejectMarketplace(product)}
                className="h-9 px-3.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>প্রত্যাখ্যান</span>
              </button>
            )}
            {onApproveMarketplace && mpBadge.key !== 'APPROVED' && (
              <button
                type="button"
                onClick={() => onApproveMarketplace(product)}
                className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>অনুমোদন করুন</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
