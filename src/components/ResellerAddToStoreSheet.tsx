import React, { useState, useEffect } from 'react';
import { X, TrendingUp, Trash2, CheckCircle2, Lock } from 'lucide-react';
import { validateResellerLinkSellingPrice } from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';

export interface AddToStoreTarget {
  sourceProductId: number;
  title: string;
  titleBn?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
  stockQuantity?: number;
  existingLinkId?: number | null;
  existingSellingPriceBdt?: number | null;
}

interface ResellerAddToStoreSheetProps {
  target: AddToStoreTarget | null;
  token: string;
  onClose: () => void;
  onSaved: (message: string) => void;
  onRemoved?: (message: string) => void;
}

export const ResellerAddToStoreSheet: React.FC<ResellerAddToStoreSheetProps> = ({
  target,
  token,
  onClose,
  onSaved,
  onRemoved,
}) => {
  const [priceInput, setPriceInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    if (!target) return;
    setErrorMsg('');
    setConfirmRemove(false);
    if (target.existingSellingPriceBdt && target.existingSellingPriceBdt > 0) {
      setPriceInput(String(target.existingSellingPriceBdt));
    } else {
      setPriceInput(String(target.maxSellingPriceBdt || ''));
    }
  }, [target]);

  if (!target) return null;

  const isEdit = Boolean(target.existingLinkId);
  const resellerPrice = Number(target.resellerPriceBdt || 0);
  const maxSellPrice = Number(target.maxSellingPriceBdt || 0);
  const displayTitle = target.titleBn || target.title;

  const liveCheck = priceInput.trim()
    ? validateResellerLinkSellingPrice({
        sellingPriceBdt: Number(priceInput),
        resellerPriceBdt: resellerPrice,
        maxSellingPriceBdt: maxSellPrice,
      })
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateResellerLinkSellingPrice({
      sellingPriceBdt: Number(priceInput),
      resellerPriceBdt: resellerPrice,
      maxSellingPriceBdt: maxSellPrice,
    });
    if (!check.valid) {
      setErrorMsg(check.error || 'সঠিক বিক্রয় মূল্য দিন।');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const url = isEdit
        ? `/api/reseller/store-links/${target.existingLinkId}`
        : '/api/reseller/store-links';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(
          isEdit
            ? { sellingPriceBdt: check.sellingPriceBdt }
            : {
                sourceProductId: target.sourceProductId,
                sellingPriceBdt: check.sellingPriceBdt,
              }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'সংরক্ষণ করা যায়নি।');
        return;
      }
      onSaved(
        isEdit
          ? 'আপনার বিক্রয় মূল্য আপডেট হয়েছে।'
          : 'পণ্যটি আপনার স্টোরে যুক্ত হয়েছে!'
      );
      onClose();
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async () => {
    if (!target.existingLinkId) return;
    setRemoving(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/reseller/store-links/${target.existingLinkId}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'স্টোর থেকে সরানো যায়নি।');
        return;
      }
      onRemoved?.('পণ্যটি আপনার স্টোর থেকে সরানো হয়েছে।');
      onClose();
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      data-testid="add-to-store-sheet"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {isEdit ? 'বিক্রয় মূল্য পরিবর্তন করুন' : 'আমার স্টোরে যোগ করুন'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              মূল প্রোডাক্ট থেকে লাইভ স্টক ও তথ্য সিঙ্ক থাকবে
            </p>
          </div>
          <button
            type="button"
            aria-label="বন্ধ করুন"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Product Preview */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-14 h-14 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
              <ProductVisual
                src={target.imageUrl || ''}
                alt={displayTitle}
                category={target.category || ''}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                {displayTitle}
              </div>
              {target.stockQuantity !== undefined && (
                <div
                  className={`text-[11px] font-semibold mt-0.5 ${
                    target.stockQuantity > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {target.stockQuantity > 0
                    ? `স্টক আছে (${target.stockQuantity} টি)`
                    : 'স্টক আউট'}
                </div>
              )}
            </div>
          </div>

          {/* Locked Seller Pricing */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                রিসেলার প্রাইস
              </div>
              <div className="text-base font-mono font-extrabold text-slate-900 mt-0.5">
                ৳{resellerPrice.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                সর্বোচ্চ বিক্রয় মূল্য
              </div>
              <div className="text-base font-mono font-extrabold text-slate-900 mt-0.5">
                ৳{maxSellPrice.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Selling Price Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              আপনার বিক্রয় মূল্য ৳ <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              inputMode="numeric"
              data-testid="add-to-store-price-input"
              value={priceInput}
              onChange={(e) => {
                setPriceInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder={`৳${resellerPrice + 1} – ৳${maxSellPrice}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
            />
          </div>

          {/* Live Profit Preview */}
          {liveCheck && liveCheck.valid && (
            <div
              data-testid="add-to-store-profit-preview"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between"
            >
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                আপনার লাভ
              </span>
              <span className="text-base font-mono font-extrabold text-emerald-700">
                ৳{liveCheck.profitBdt.toLocaleString()}
              </span>
            </div>
          )}

          {/* Bangla Validation Error */}
          {(errorMsg || (liveCheck && !liveCheck.valid && priceInput.trim() !== '')) && (
            <div
              data-testid="add-to-store-error"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
            >
              {errorMsg || liveCheck?.error}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="add-to-store-confirm-btn"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? 'সংরক্ষণ হচ্ছে...'
                  : isEdit
                  ? 'মূল্য আপডেট করুন'
                  : 'স্টোরে যোগ করুন'}
              </button>
            </div>

            {isEdit && !confirmRemove && (
              <button
                type="button"
                data-testid="add-to-store-remove-trigger"
                onClick={() => setConfirmRemove(true)}
                className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                স্টোর থেকে সরান
              </button>
            )}

            {isEdit && confirmRemove && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                <p className="text-xs font-semibold text-rose-800">
                  নিশ্চিতভাবে আপনার স্টোর থেকে এই পণ্যটি সরাতে চান?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(false)}
                    className="flex-1 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    না
                  </button>
                  <button
                    type="button"
                    disabled={removing}
                    data-testid="add-to-store-remove-confirm"
                    onClick={handleRemove}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {removing ? 'সরানো হচ্ছে...' : 'হ্যাঁ, সরান'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
