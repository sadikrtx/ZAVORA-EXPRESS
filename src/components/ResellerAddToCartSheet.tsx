import React, { useMemo, useState } from 'react';
import { X, ShoppingBag, TrendingUp, AlertCircle, Minus, Plus } from 'lucide-react';
import { validateResellerLinkSellingPrice } from '../utils/businessRules';

export interface AddToManualCartTarget {
  sourceProductId: number;
  title: string;
  titleBn?: string | null;
  imageUrl?: string | null;
  resellerPriceBdt: number;
  maxSellingPriceBdt: number;
  stockQuantity: number;
  variantsJson?: string | null;
}

interface ResellerAddToCartSheetProps {
  target: AddToManualCartTarget | null;
  apiPrefix: string;
  authToken: string;
  onClose: () => void;
  onAdded: (cartData: any, openCart?: boolean) => void;
}

function parseVariantOptions(raw?: string | null): string[] {
  if (!raw) return ['Standard'];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return ['Standard'];
    const opts: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === 'string' && entry.trim()) {
        opts.push(entry.trim());
      } else if (entry && Array.isArray(entry.options)) {
        for (const o of entry.options) {
          if (typeof o === 'string' && o.trim()) opts.push(o.trim());
        }
      } else if (entry && (entry.name || entry.label || entry.value)) {
        opts.push(String(entry.name || entry.label || entry.value).trim());
      }
    }
    return opts.length > 0 ? Array.from(new Set(opts)) : ['Standard'];
  } catch {
    return ['Standard'];
  }
}

export const ResellerAddToCartSheet: React.FC<ResellerAddToCartSheetProps> = ({
  target,
  apiPrefix,
  authToken,
  onClose,
  onAdded,
}) => {
  const variantOptions = useMemo(
    () => parseVariantOptions(target?.variantsJson),
    [target?.variantsJson]
  );

  const [selectedVariant, setSelectedVariant] = useState<string>(variantOptions[0] || 'Standard');
  const [quantity, setQuantity] = useState<number>(1);
  const [sellingPrice, setSellingPrice] = useState<string>(
    target ? String(target.maxSellingPriceBdt) : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (target) {
      setSelectedVariant(parseVariantOptions(target.variantsJson)[0] || 'Standard');
      setQuantity(1);
      setSellingPrice(String(target.maxSellingPriceBdt));
      setError(null);
    }
  }, [target]);

  if (!target) return null;

  const priceCheck = validateResellerLinkSellingPrice({
    sellingPriceBdt: sellingPrice,
    resellerPriceBdt: target.resellerPriceBdt,
    maxSellingPriceBdt: target.maxSellingPriceBdt,
  });
  const totalProfit = priceCheck.valid ? priceCheck.profitBdt * quantity : 0;
  const maxStock = Math.max(0, Number(target.stockQuantity || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (maxStock <= 0) {
      setError('এই পণ্যটি বর্তমানে স্টক আউট।');
      return;
    }
    if (quantity > maxStock) {
      setError(`সর্বোচ্চ ${maxStock} টি স্টকে আছে।`);
      return;
    }
    if (!priceCheck.valid) {
      setError(priceCheck.error || 'সঠিক বিক্রয় মূল্য দিন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiPrefix}/manual-cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sourceProductId: target.sourceProductId,
          selectedVariant,
          quantity,
          sellingPriceBdt: priceCheck.sellingPriceBdt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'অর্ডার তালিকায় যোগ করা যায়নি।');
        return;
      }
      onAdded(data, true);
      onClose();
    } catch {
      setError('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      data-testid="add-to-cart-sheet"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#990000] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 truncate">
              অর্ডার তালিকায় যোগ করুন
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            {target.imageUrl ? (
              <img
                src={target.imageUrl}
                alt={target.titleBn || target.title}
                className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-slate-200 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 line-clamp-2">
                {target.titleBn || target.title}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                স্টক আছে: {maxStock} টি
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500 font-semibold">রিসেলার প্রাইস</div>
              <div className="font-mono font-bold text-slate-900 mt-0.5">
                ৳{target.resellerPriceBdt.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500 font-semibold">সর্বোচ্চ বিক্রয় মূল্য</div>
              <div className="font-mono font-bold text-slate-900 mt-0.5">
                ৳{target.maxSellingPriceBdt.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Size / Variant */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              সাইজ / ভেরিয়েশন
            </label>
            <div className="flex flex-wrap gap-2">
              {variantOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedVariant(opt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    selectedVariant === opt
                      ? 'bg-[#990000] text-white border-[#990000]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">পরিমাণ (Quantity)</label>
            <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white overflow-hidden">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-4 text-sm font-mono font-bold text-slate-900">{quantity}</span>
              <button
                type="button"
                disabled={quantity >= maxStock}
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                className="px-3 py-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Own selling price */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              আপনার বিক্রয় মূল্য ৳ *
            </label>
            <input
              type="number"
              required
              min={target.resellerPriceBdt + 1}
              max={target.maxSellingPriceBdt}
              value={sellingPrice}
              onChange={(e) => {
                setSellingPrice(e.target.value);
                setError(null);
              }}
              data-testid="manual-cart-price-input"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-[#990000]"
            />
          </div>

          {/* Live profit preview */}
          <div
            className={`p-3 rounded-xl border flex items-center justify-between ${
              priceCheck.valid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <TrendingUp className="w-4 h-4" />
              <span>{priceCheck.valid ? 'আমার লাভ (মোট)' : 'মূল্য সঠিক নয়'}</span>
            </div>
            <div className="font-mono font-extrabold text-sm">
              {priceCheck.valid ? `৳${totalProfit.toLocaleString()}` : '—'}
            </div>
          </div>

          {!priceCheck.valid && sellingPrice !== '' && (
            <div className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{priceCheck.error}</span>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            disabled={submitting || !priceCheck.valid || maxStock <= 0}
            data-testid="confirm-add-manual-cart-btn"
            className="flex-[1.6] py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {submitting ? 'যোগ হচ্ছে...' : 'অর্ডার তালিকায় যোগ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
};
