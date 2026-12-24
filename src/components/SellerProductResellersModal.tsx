import React, { useState, useEffect, useCallback } from 'react';
import { X, Users, Store, Trash2 } from 'lucide-react';
import { formatShortDateBn } from './ResellerCatalogueCard';

interface ProductResellerRow {
  linkId: number;
  resellerUid: string;
  resellerStoreName: string;
  resellerStoreSlug: string;
  sellingPriceBdt: number;
  isVisible: boolean;
  joinedAt?: string | null;
}

interface SellerProductResellersModalProps {
  product: { id: number; title: string; titleBn?: string | null } | null;
  token: string;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const SellerProductResellersModal: React.FC<SellerProductResellersModalProps> = ({
  product,
  token,
  onClose,
  onChanged,
  onNotify,
}) => {
  const [rows, setRows] = useState<ProductResellerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [confirmUid, setConfirmUid] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    if (!product) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/seller/products/${product.id}/resellers`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify('error', data.error || 'রিসেলার তালিকা লোড করা যায়নি।');
        return;
      }
      setRows(Array.isArray(data.resellers) ? data.resellers : []);
    } catch {
      onNotify('error', 'রিসেলার তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [product, token, onNotify]);

  useEffect(() => {
    setConfirmUid(null);
    if (product) loadList();
  }, [product, loadList]);

  if (!product) return null;

  const handleRemove = async (resellerUid: string) => {
    setRemovingUid(resellerUid);
    try {
      const res = await fetch(
        `/api/seller/products/${product.id}/resellers/${encodeURIComponent(resellerUid)}`,
        {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify('error', data.error || 'রিসেলার সরানো যায়নি।');
        return;
      }
      onNotify('success', 'রিসেলারকে এই পণ্য থেকে সরানো হয়েছে।');
      setConfirmUid(null);
      await loadList();
      await onChanged();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setRemovingUid(null);
    }
  };

  return (
    <div
      data-testid="seller-product-resellers-modal"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#990000]" />
              রিসেলার তালিকা ({rows.length} জন)
            </h3>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {product.titleBn || product.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5 flex-1">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500">তালিকা লোড হচ্ছে...</div>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              এখনো কোনো রিসেলার এই পণ্যটি তাদের স্টোরে যোগ করেননি।
            </div>
          ) : (
            rows.map((r) => (
              <div
                key={r.linkId}
                data-testid={`product-reseller-row-${r.resellerUid}`}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#990000]/10 text-[#990000] flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {r.resellerStoreName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        যুক্ত হয়েছেন: {formatShortDateBn(r.joinedAt)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-500">বিক্রয় মূল্য</div>
                    <div className="text-xs sm:text-sm font-mono font-bold text-slate-900">
                      ৳{Number(r.sellingPriceBdt || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                {confirmUid === r.resellerUid ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
                    <span className="text-rose-700 font-semibold">এই রিসেলারকে সরাবেন?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmUid(null)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
                      >
                        না
                      </button>
                      <button
                        type="button"
                        disabled={removingUid === r.resellerUid}
                        data-testid={`confirm-remove-reseller-${r.resellerUid}`}
                        onClick={() => handleRemove(r.resellerUid)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        {removingUid === r.resellerUid ? 'সরানো হচ্ছে...' : 'হ্যাঁ, সরান'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      data-testid={`remove-reseller-btn-${r.resellerUid}`}
                      onClick={() => setConfirmUid(r.resellerUid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      রিসেলার সরান
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
