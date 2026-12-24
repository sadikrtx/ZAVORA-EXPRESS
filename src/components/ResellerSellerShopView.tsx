import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Star,
  Users,
  UserPlus,
  UserCheck,
  Package,
} from 'lucide-react';
import {
  ResellerCatalogProduct,
  ResellerCatalogueCard,
} from './ResellerCatalogueCard';
import { ProductVisual } from './ProductVisual';

interface SellerShopData {
  id: number;
  slug: string;
  name: string;
  logoUrl?: string;
  coverUrl?: string;
  district?: string;
  description?: string;
  verified: boolean;
  followerCount: number;
  isFollowing: boolean;
  ratingAverage: number;
  productCount: number;
}

interface ResellerSellerShopViewProps {
  storeIdOrSlug: number | string;
  token: string;
  favoriteProductIds: number[];
  restockKeys: string[];
  onBack: () => void;
  onOpenProductDetail: (item: ResellerCatalogProduct) => void;
  onToggleFavorite: (productId: number) => void;
  onToggleRestock: (item: ResellerCatalogProduct) => void;
  onAddToStore?: (item: ResellerCatalogProduct) => void;
  onRequestResell?: (item: ResellerCatalogProduct) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ResellerSellerShopView: React.FC<ResellerSellerShopViewProps> = ({
  storeIdOrSlug,
  token,
  favoriteProductIds,
  restockKeys,
  onBack,
  onOpenProductDetail,
  onToggleFavorite,
  onToggleRestock,
  onAddToStore,
  onRequestResell,
  onNotify,
}) => {
  const [shop, setShop] = useState<SellerShopData | null>(null);
  const [products, setProducts] = useState<ResellerCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [followBusy, setFollowBusy] = useState(false);

  const loadShop = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/reseller/seller-shops/${encodeURIComponent(String(storeIdOrSlug))}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'সেলার শপ লোড করা যায়নি।');
      setShop(data.shop || null);
      setProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err: any) {
      setError(err.message || 'সেলার শপ লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [storeIdOrSlug, token]);

  useEffect(() => {
    loadShop();
  }, [loadShop]);

  const handleToggleFollow = async () => {
    if (!shop) return;
    setFollowBusy(true);
    try {
      const res = await fetch(`/api/reseller/seller-shops/${shop.id}/follow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ফলো আপডেট করা যায়নি।');
      setShop((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: Boolean(data.following),
              followerCount: Number(data.followerCount || 0),
            }
          : prev
      );
      onNotify('success', data.following ? 'শপ ফলো করা হয়েছে!' : 'আনফলো করা হয়েছে।');
    } catch (err: any) {
      onNotify('error', err.message || 'ফলো আপডেট করা যায়নি।');
    } finally {
      setFollowBusy(false);
    }
  };

  return (
    <div data-testid="reseller-seller-shop-view" className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        ফিরে যান
      </button>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
          সেলার শপ লোড হচ্ছে...
        </div>
      ) : error || !shop ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-xs text-rose-700 font-semibold">
          {error || 'সেলার শপ পাওয়া যায়নি।'}
        </div>
      ) : (
        <>
          {/* Shop Banner Card */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="h-32 sm:h-44 bg-gradient-to-r from-[#111827] via-[#1E293B] to-[#7f0000] relative">
              {shop.coverUrl && (
                <img
                  src={shop.coverUrl}
                  alt={shop.name}
                  className="w-full h-full object-cover opacity-80"
                />
              )}
            </div>
            <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 relative">
              <div className="flex items-end gap-3.5">
                <div className="w-20 h-20 rounded-2xl border-4 border-white bg-white shadow-md overflow-hidden shrink-0 flex items-center justify-center">
                  {shop.logoUrl ? (
                    <ProductVisual src={shop.logoUrl} alt={shop.name} />
                  ) : (
                    <div className="w-full h-full bg-[#990000] text-white text-2xl font-extrabold flex items-center justify-center">
                      {shop.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {shop.name}
                    </h2>
                    {shop.verified && (
                      <BadgeCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1">
                    {shop.district && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {shop.district}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {shop.followerCount} ফলোয়ার
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-slate-400" />
                      {shop.productCount} পণ্য
                    </span>
                    {shop.ratingAverage > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {shop.ratingAverage.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={followBusy}
                data-testid="seller-shop-follow-btn"
                onClick={handleToggleFollow}
                className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition shrink-0 ${
                  shop.isFollowing
                    ? 'bg-slate-100 text-slate-800 border-slate-300'
                    : 'bg-[#990000] hover:bg-[#7d0000] text-white border-[#990000]'
                }`}
              >
                {shop.isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    ফলো করা আছে
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    ফলো করুন
                  </>
                )}
              </button>
            </div>
            {shop.description && (
              <div className="px-4 sm:px-6 pb-4 text-xs text-slate-600 border-t border-slate-100 pt-3">
                {shop.description}
              </div>
            )}
          </div>

          {/* Product Grid */}
          {products.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
              এই শপে বর্তমানে কোনো রিসেল-অনুমোদিত পণ্য নেই।
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {products.map((p) => (
                <ResellerCatalogueCard
                  key={p.catalogKey || p.id}
                  item={p}
                  isFavorited={favoriteProductIds.includes(Number(p.id))}
                  isRestockSubscribed={restockKeys.includes(p.catalogKey || `rp-${p.id}`)}
                  onOpenDetail={onOpenProductDetail}
                  onToggleFavorite={onToggleFavorite}
                  onToggleRestock={onToggleRestock}
                  onAddToStore={onAddToStore}
                  onRequestResell={onRequestResell}
                  onDownloadNotice={(msg) => onNotify('success', msg)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
