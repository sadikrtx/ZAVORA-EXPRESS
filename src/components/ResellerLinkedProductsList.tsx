import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  TrendingUp,
  Package,
  Store,
  Clock,
  CheckCircle2,
  XCircle,
  PlusCircle,
} from 'lucide-react';
import { ProductVisual } from './ProductVisual';
import { formatShortDateBn } from './ResellerCatalogueCard';
import { AddToStoreTarget } from './ResellerAddToStoreSheet';

export interface LinkedStoreProductRow {
  linkId: number;
  sourceProductId: number;
  storefrontProductId: number;
  title: string;
  titleBn?: string | null;
  category?: string;
  subCategory?: string;
  imageUrl?: string;
  sku?: string;
  sellerStoreId?: number | null;
  sellerStoreSlug?: string | null;
  sellerStoreName?: string;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
  sellingPriceBdt: number;
  profitBdt: number;
  stockQuantity: number;
  inStock: boolean;
  isVisible: boolean;
  status: string;
  createdAt?: string | null;
}

export interface MyResellRequestRow {
  id: number;
  sourceProductId: number;
  productTitle: string;
  productImageUrl?: string;
  productCategory?: string;
  productStockQuantity?: number;
  sellerStoreName?: string;
  sellerStoreSlug?: string | null;
  message?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  approvalScope?: string | null;
  rejectionReason?: string | null;
  resellPermitted?: boolean;
  resellerPriceBdt?: number;
  maxSellingPriceBdt?: number;
  createdAt?: string | null;
}

interface ResellerLinkedProductsListProps {
  linkedProducts: LinkedStoreProductRow[];
  myRequests?: MyResellRequestRow[];
  token: string;
  onEditLink: (target: AddToStoreTarget) => void;
  onAddApproved: (target: AddToStoreTarget) => void;
  onRefresh: () => Promise<void> | void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const ResellerLinkedProductsList: React.FC<ResellerLinkedProductsListProps> = ({
  linkedProducts,
  myRequests = [],
  token,
  onEditLink,
  onAddApproved,
  onRefresh,
  onNotify,
}) => {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);

  const handleToggleVisibility = async (row: LinkedStoreProductRow) => {
    setBusyId(row.linkId);
    try {
      const res = await fetch(`/api/reseller/store-links/${row.linkId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isVisible: !row.isVisible }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify('error', data.error || 'স্ট্যাটাস আপডেট করা যায়নি।');
        return;
      }
      onNotify(
        'success',
        !row.isVisible
          ? 'প্রোডাক্টটি এখন আপনার স্টোরে দৃশ্যমান।'
          : 'প্রোডাক্টটি আপনার স্টোর থেকে লুকানো হয়েছে।'
      );
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (linkId: number) => {
    setBusyId(linkId);
    try {
      const res = await fetch(`/api/reseller/store-links/${linkId}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify('error', data.error || 'স্টোর থেকে সরানো যায়নি।');
        return;
      }
      setConfirmRemoveId(null);
      onNotify('success', 'রিসেল প্রোডাক্টটি আপনার স্টোর থেকে সরানো হয়েছে।');
      await onRefresh();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div data-testid="reseller-linked-products-view" className="space-y-5">
      {/* Linked Products */}
      {linkedProducts.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">কোনো রিসেল প্রোডাক্ট যুক্ত নেই</p>
          <p className="text-xs text-slate-500">
            &ldquo;সকল প্রোডাক্ট&rdquo; থেকে রিসেল-অনুমোদিত পণ্য আপনার স্টোরে যোগ করুন।
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {linkedProducts.map((row) => {
              const displayTitle = row.titleBn || row.title;
              const isBusy = busyId === row.linkId;
              return (
                <div
                  key={row.linkId}
                  data-testid={`linked-product-card-${row.linkId}`}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3"
                >
                  <div className="flex gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-200 shrink-0">
                      <ProductVisual src={row.imageUrl || ''} alt={displayTitle} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-bold text-slate-900 line-clamp-2">
                        {displayTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            row.inStock
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {row.inStock ? `স্টক আছে (${row.stockQuantity})` : 'স্টক আউট'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            row.isVisible
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {row.isVisible ? 'দৃশ্যমান' : 'লুকানো'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-[11px]">
                    <div className="bg-slate-50 rounded-lg p-1.5">
                      <div className="text-slate-500 text-[10px]">রিসেলার প্রাইস</div>
                      <div className="font-mono font-bold text-slate-900">
                        ৳{row.resellerPriceBdt.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-1.5">
                      <div className="text-slate-500 text-[10px]">আমার বিক্রয়</div>
                      <div className="font-mono font-bold text-slate-900">
                        ৳{row.sellingPriceBdt.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-emerald-50 rounded-lg p-1.5">
                      <div className="text-emerald-700 text-[10px] font-bold">আমার লাভ</div>
                      <div className="font-mono font-extrabold text-emerald-700">
                        ৳{row.profitBdt.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleVisibility(row)}
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {row.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {row.isVisible ? 'লুকান' : 'দেখান'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onEditLink({
                          sourceProductId: row.sourceProductId,
                          title: row.title,
                          titleBn: row.titleBn,
                          imageUrl: row.imageUrl,
                          category: row.category,
                          resellerPriceBdt: row.resellerPriceBdt,
                          maxSellingPriceBdt: row.maxSellingPriceBdt,
                          stockQuantity: row.stockQuantity,
                          existingLinkId: row.linkId,
                          existingSellingPriceBdt: row.sellingPriceBdt,
                        })
                      }
                      className="flex-1 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      মূল্য এডিট
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmRemoveId(row.linkId)}
                      className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"
                      title="স্টোর থেকে সরান"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {confirmRemoveId === row.linkId && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-rose-800">স্টোর থেকে সরাবেন?</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="px-2 py-1 rounded-lg bg-white border border-slate-200 font-bold"
                        >
                          না
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemove(row.linkId)}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold"
                        >
                          হ্যাঁ
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3.5 px-4 font-semibold">রিসেল প্রোডাক্ট</th>
                    <th className="py-3.5 px-4 font-semibold text-right">রিসেলার প্রাইস</th>
                    <th className="py-3.5 px-4 font-semibold text-right">আমার বিক্রয় মূল্য</th>
                    <th className="py-3.5 px-4 font-semibold text-right">আমার লাভ</th>
                    <th className="py-3.5 px-4 font-semibold">লাইভ স্টক</th>
                    <th className="py-3.5 px-4 font-semibold">দৃশ্যমানতা</th>
                    <th className="py-3.5 px-4 font-semibold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {linkedProducts.map((row) => {
                    const displayTitle = row.titleBn || row.title;
                    const isBusy = busyId === row.linkId;
                    return (
                      <tr key={row.linkId} data-testid={`linked-product-row-${row.linkId}`}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-50 border border-slate-200 shrink-0">
                              <ProductVisual src={row.imageUrl || ''} alt={displayTitle} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate max-w-[230px]">
                                {displayTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                                <Store className="w-3 h-3" />
                                {row.sellerStoreName || 'Verified Seller'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700">
                          ৳{row.resellerPriceBdt.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                          ৳{row.sellingPriceBdt.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 font-mono font-extrabold text-emerald-700">
                            <TrendingUp className="w-3 h-3" />
                            ৳{row.profitBdt.toLocaleString()}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              row.inStock
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {row.inStock ? `স্টক আছে (${row.stockQuantity})` : 'স্টক আউট'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`linked-toggle-visible-${row.linkId}`}
                            onClick={() => handleToggleVisibility(row)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                              row.isVisible
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {row.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {row.isVisible ? 'দেখাচ্ছে' : 'লুকানো'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`linked-edit-price-${row.linkId}`}
                              onClick={() =>
                                onEditLink({
                                  sourceProductId: row.sourceProductId,
                                  title: row.title,
                                  titleBn: row.titleBn,
                                  imageUrl: row.imageUrl,
                                  category: row.category,
                                  resellerPriceBdt: row.resellerPriceBdt,
                                  maxSellingPriceBdt: row.maxSellingPriceBdt,
                                  stockQuantity: row.stockQuantity,
                                  existingLinkId: row.linkId,
                                  existingSellingPriceBdt: row.sellingPriceBdt,
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              এডিট
                            </button>
                            {confirmRemoveId === row.linkId ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  data-testid={`linked-remove-confirm-${row.linkId}`}
                                  onClick={() => handleRemove(row.linkId)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  নিশ্চিত
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveId(null)}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold text-[11px] cursor-pointer"
                                >
                                  না
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                data-testid={`linked-remove-btn-${row.linkId}`}
                                onClick={() => setConfirmRemoveId(row.linkId)}
                                className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                title="স্টোর থেকে সরান"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* My Sent Resell Requests */}
      {myRequests.length > 0 && (
        <div
          data-testid="reseller-my-requests-section"
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900">
            আমার পাঠানো রিসেল অনুরোধ ({myRequests.length} টি)
          </h3>
          <div className="space-y-2.5">
            {myRequests.map((rq) => {
              const isAdded = linkedProducts.some((lp) => lp.sourceProductId === rq.sourceProductId);
              return (
                <div
                  key={rq.id}
                  data-testid={`my-resell-req-${rq.id}`}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
                      <ProductVisual src={rq.productImageUrl || ''} alt={rq.productTitle} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {rq.productTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {rq.sellerStoreName} · {formatShortDateBn(rq.createdAt)}
                      </div>
                      {rq.status === 'REJECTED' && rq.rejectionReason && (
                        <div className="text-[11px] text-rose-700 mt-0.5">
                          কারণ: {rq.rejectionReason}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {rq.status === 'APPROVED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> অনুমোদিত
                      </span>
                    )}
                    {rq.status === 'REJECTED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                        <XCircle className="w-3.5 h-3.5" /> বাতিল
                      </span>
                    )}
                    {rq.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                        <Clock className="w-3.5 h-3.5" /> অপেক্ষমাণ
                      </span>
                    )}
                    {rq.status === 'APPROVED' && rq.resellPermitted && !isAdded && (
                      <button
                        type="button"
                        data-testid={`add-approved-req-${rq.id}`}
                        onClick={() =>
                          onAddApproved({
                            sourceProductId: rq.sourceProductId,
                            title: rq.productTitle,
                            imageUrl: rq.productImageUrl,
                            category: rq.productCategory,
                            resellerPriceBdt: Number(rq.resellerPriceBdt || 0),
                            maxSellingPriceBdt: Number(rq.maxSellingPriceBdt || 0),
                            stockQuantity: Number(rq.productStockQuantity || 0),
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#990000] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> স্টোরে যোগ করুন
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
