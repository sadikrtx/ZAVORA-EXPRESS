import React, { useState } from 'react';
import { X, PlusCircle, CheckCircle2, Clock, AlertCircle, Tag, ArrowRight } from 'lucide-react';

interface ResellerCategoryRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: any[];
  userToken: string;
  apiBasePrefix?: string;
  lang?: 'en' | 'bn';
  onSuccess?: () => void;
}

export const ResellerCategoryRequestModal: React.FC<ResellerCategoryRequestModalProps> = ({
  isOpen,
  onClose,
  categories = [],
  userToken,
  apiBasePrefix = '/api/reseller',
  lang = 'bn',
  onSuccess,
}) => {
  const [requestType, setRequestType] = useState<'CATEGORY' | 'SUBCATEGORY' | 'CHILD_CATEGORY'>('SUBCATEGORY');
  const [suggestedNameEn, setSuggestedNameEn] = useState('');
  const [suggestedNameBn, setSuggestedNameBn] = useState('');
  const [parentCategoryId, setParentCategoryId] = useState<number | ''>(categories[0]?.id || '');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isOpen) return null;

  const rootCategories = categories.filter((c) => c.level === 'CATEGORY' || !c.parentId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestedNameEn.trim() && !suggestedNameBn.trim()) {
      setFeedback({
        type: 'error',
        message: lang === 'bn' ? 'ক্যাটাগরির নাম প্রদান করুন।' : 'Please enter category name.',
      });
      return;
    }
    if ((requestType === 'SUBCATEGORY' || requestType === 'CHILD_CATEGORY') && !parentCategoryId) {
      setFeedback({
        type: 'error',
        message: lang === 'bn' ? 'মূল ক্যাটাগরি নির্বাচন করুন।' : 'Please select a parent category.',
      });
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setFeedback({
        type: 'error',
        message: lang === 'bn' ? 'অনুরোধের কারণ সংক্ষেপে লিখুন।' : 'Please provide a brief reason.',
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const selectedParent = categories.find((c) => c.id === Number(parentCategoryId));

    try {
      const res = await fetch(`${apiBasePrefix}/category-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          requestType,
          suggestedNameEn: suggestedNameEn.trim(),
          suggestedNameBn: suggestedNameBn.trim() || suggestedNameEn.trim(),
          parentCategoryId: parentCategoryId ? Number(parentCategoryId) : undefined,
          parentCategoryName: selectedParent ? (selectedParent.nameEn || selectedParent.nameBn) : undefined,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: data.error || (lang === 'bn' ? 'রিকোয়েস্ট সাবমিট করতে সমস্যা হয়েছে।' : 'Failed to submit request.'),
        });
      } else {
        setFeedback({
          type: 'success',
          message:
            lang === 'bn'
              ? 'আপনার ক্যাটাগরি রিকোয়েস্ট সফলভাবে জমা দেওয়া হয়েছে! অ্যাডমিন পর্যালোচনা করে অ্যাপ্রুভ করবে।'
              : 'Category request submitted successfully! Admin will review and approve.',
        });
        setSuggestedNameEn('');
        setSuggestedNameBn('');
        setReason('');
        if (onSuccess) onSuccess();
      }
    } catch {
      setFeedback({
        type: 'error',
        message: lang === 'bn' ? 'নেটওয়ার্ক এরর। আবার চেষ্টা করুন।' : 'Network error. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm">
              {lang === 'bn' ? 'নতুন ক্যাটাগরি / সাব-ক্যাটাগরি রিকোয়েস্ট' : 'Request New Category / Subcategory'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {feedback && (
            <div
              className={`p-3 rounded-xl flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span className="font-medium">{feedback.message}</span>
            </div>
          )}

          {/* Request Type Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'রিকোয়েস্টের ধরন:' : 'Request Level Type:'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setRequestType('CATEGORY')}
                className={`py-2 px-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all ${
                  requestType === 'CATEGORY'
                    ? 'bg-indigo-900 text-white border-indigo-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang === 'bn' ? 'প্রধান ক্যাটাগরি' : 'Root Category'}
              </button>
              <button
                type="button"
                onClick={() => setRequestType('SUBCATEGORY')}
                className={`py-2 px-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all ${
                  requestType === 'SUBCATEGORY'
                    ? 'bg-indigo-900 text-white border-indigo-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang === 'bn' ? 'সাব-ক্যাটাগরি' : 'Sub-category'}
              </button>
              <button
                type="button"
                onClick={() => setRequestType('CHILD_CATEGORY')}
                className={`py-2 px-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all ${
                  requestType === 'CHILD_CATEGORY'
                    ? 'bg-indigo-900 text-white border-indigo-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang === 'bn' ? 'চাইল্ড ক্যাটাগরি' : 'Child Category'}
              </button>
            </div>
          </div>

          {/* Parent Category (if Subcategory or Child) */}
          {(requestType === 'SUBCATEGORY' || requestType === 'CHILD_CATEGORY') && (
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {lang === 'bn' ? 'কোন ক্যাটাগরির অধীনে যাবে? *' : 'Select Parent Category *'}
              </label>
              <select
                value={parentCategoryId}
                onChange={(e) => setParentCategoryId(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-xs"
                required
              >
                <option value="">{lang === 'bn' ? '-- নির্বাচন করুন --' : '-- Select Parent --'}</option>
                {rootCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameEn} ({cat.nameBn || cat.nameEn})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* English Name */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {lang === 'bn' ? 'প্রস্তাবিত নাম (English) *' : 'Suggested Name (English) *'}
            </label>
            <input
              type="text"
              required
              value={suggestedNameEn}
              onChange={(e) => setSuggestedNameEn(e.target.value)}
              placeholder="e.g. Traditional Panjabi & Kurtas"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          {/* Bengali Name */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {lang === 'bn' ? 'প্রস্তাবিত নাম (বাংলা)' : 'Suggested Name (Bengali)'}
            </label>
            <input
              type="text"
              value={suggestedNameBn}
              onChange={(e) => setSuggestedNameBn(e.target.value)}
              placeholder="যেমন: ঐতিহ্যবাহী পাঞ্জাবি ও কুর্তা"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          {/* Reason */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {lang === 'bn' ? 'অনুরোধের কারণ ও পণ্যের বিস্তারিত বিবরণ *' : 'Reason for adding this category *'}
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'কেন এই ক্যাটাগরি দরকার? আপনি কোন কোন পণ্য এই ক্যাটাগরিতে যুক্ত করতে চান...'
                  : 'Explain why your store or customers need this category...'
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {isSubmitting ? (
                <span>{lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Submitting...'}</span>
              ) : (
                <>
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিকোয়েস্ট জমা দিন' : 'Submit Request'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
