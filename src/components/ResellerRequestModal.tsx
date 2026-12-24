import React, { useState } from 'react';
import { X, Send } from 'lucide-react';
import { ProductVisual } from './ProductVisual';

export interface ResellRequestTarget {
  sourceProductId: number;
  title: string;
  titleBn?: string | null;
  imageUrl?: string | null;
  sellerStoreName?: string | null;
}

interface ResellerRequestModalProps {
  target: ResellRequestTarget | null;
  token: string;
  onClose: () => void;
  onSent: (message: string) => void;
}

export const ResellerRequestModal: React.FC<ResellerRequestModalProps> = ({
  target,
  token,
  onClose,
  onSent,
}) => {
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;
  const displayTitle = target.titleBn || target.title;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/reseller/resell-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sourceProductId: target.sourceProductId,
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'অনুরোধ পাঠানো যায়নি।');
        return;
      }
      setMessage('');
      onSent('রিসেল অনুরোধ সফলভাবে পাঠানো হয়েছে!');
      onClose();
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="resell-request-modal"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              রিসেল অনুরোধ পাঠান
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              সেলার অনুমোদন দিলে পণ্যটি আপনার স্টোরে যোগ করতে পারবেন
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
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
              <ProductVisual src={target.imageUrl || ''} alt={displayTitle} />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                {displayTitle}
              </div>
              {target.sellerStoreName && (
                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                  {target.sellerStoreName}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              সংক্ষিপ্ত বার্তা (ঐচ্ছিক)
            </label>
            <textarea
              rows={3}
              maxLength={500}
              data-testid="resell-request-message-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="যেমন: আমি আমার পেজ/স্টোরে এই পণ্যটি বিক্রি করতে চাই।"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
            />
          </div>

          {errorMsg && (
            <div
              data-testid="resell-request-error"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="resell-request-submit-btn"
              className="flex-1 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'পাঠানো হচ্ছে...' : 'অনুরোধ পাঠান'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
