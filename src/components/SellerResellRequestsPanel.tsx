import React, { useState } from 'react';
import { Check, X, Share2, Users, User } from 'lucide-react';
import { ProductVisual } from './ProductVisual';
import { formatShortDateBn } from './ResellerCatalogueCard';

export interface SellerResellRequestItem {
  id: number;
  sourceProductId: number;
  productTitle: string;
  productSku?: string;
  productImageUrl?: string;
  productResellEnabled?: boolean;
  productResellerPriceBdt?: number | null;
  productMaxSellingPriceBdt?: number | null;
  resellerUid: string;
  resellerStoreName: string;
  message?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  approvalScope?: 'SINGLE' | 'ALL' | null;
  rejectionReason?: string | null;
  createdAt?: string | null;
}

interface SellerResellRequestsPanelProps {
  requests: SellerResellRequestItem[];
  token: string;
  onUpdated: () => Promise<void> | void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const SellerResellRequestsPanel: React.FC<SellerResellRequestsPanelProps> = ({
  requests,
  token,
  onUpdated,
  onNotify,
}) => {
  const [approveTarget, setApproveTarget] = useState<SellerResellRequestItem | null>(null);
  const [approveScope, setApproveScope] = useState<'SINGLE' | 'ALL'>('SINGLE');
  const [approveResellerPrice, setApproveResellerPrice] = useState('');
  const [approveMaxPrice, setApproveMaxPrice] = useState('');
  const [approveError, setApproveError] = useState('');
  const [rejectTarget, setRejectTarget] = useState<SellerResellRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const openApprove = (item: SellerResellRequestItem) => {
    setApproveTarget(item);
    setApproveScope('SINGLE');
    setApproveResellerPrice(item.productResellerPriceBdt ? String(item.productResellerPriceBdt) : '');
    setApproveMaxPrice(item.productMaxSellingPriceBdt ? String(item.productMaxSellingPriceBdt) : '');
    setApproveError('');
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    const rPrice = Number(approveResellerPrice);
    const mPrice = Number(approveMaxPrice);
    if (!Number.isFinite(rPrice) || rPrice <= 0) {
      setApproveError('রিসেলার প্রাইস অবশ্যই ০-এর বেশি হতে হবে।');
      return;
    }
    if (!Number.isFinite(mPrice) || mPrice <= rPrice) {
      setApproveError('সর্বোচ্চ বিক্রয় মূল্য অবশ্যই রিসেলার প্রাইসের চেয়ে বেশি হতে হবে।');
      return;
    }

    setBusy(true);
    setApproveError('');
    try {
      const res = await fetch(`/api/seller/resell-requests/${approveTarget.id}/decide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: 'APPROVE',
          scope: approveScope,
          resellerPriceBdt: Math.round(rPrice),
          maxSellingPriceBdt: Math.round(mPrice),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setApproveError(data.error || 'অনুমোদন করা যায়নি।');
        return;
      }
      setApproveTarget(null);
      onNotify(
        'success',
        approveScope === 'ALL'
          ? 'সকল রিসেলারের জন্য রিসেল চালু করা হয়েছে!'
          : 'এই রিসেলারের জন্য অনুরোধ অনুমোদিত হয়েছে!'
      );
      await onUpdated();
    } catch {
      setApproveError('নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/seller/resell-requests/${rejectTarget.id}/decide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason: rejectReason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify('error', data.error || 'বাতিল করা যায়নি।');
        return;
      }
      setRejectTarget(null);
      setRejectReason('');
      onNotify('success', 'অনুরোধ বাতিল করা হয়েছে।');
      await onUpdated();
    } catch {
      onNotify('error', 'নেটওয়ার্ক সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'APPROVED') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          অনুমোদিত
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
          বাতিল
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
        অপেক্ষমাণ
      </span>
    );
  };

  return (
    <div data-testid="seller-resell-requests-view" className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900">রিসেল অনুরোধ</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          রিসেলারদের কাছ থেকে আসা প্রোডাক্ট রিসেল অনুমতির অনুরোধসমূহ ({requests.length} টি)
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Share2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">কোনো রিসেল অনুরোধ পাওয়া যায়নি</p>
          <p className="text-xs text-slate-500">
            রিসেলাররা আপনার প্রোডাক্ট রিসেল করার অনুরোধ পাঠালে এখানে দেখা যাবে।
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {requests.map((rq) => (
              <div
                key={rq.id}
                data-testid={`seller-req-card-${rq.id}`}
                className="border border-slate-200 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-50 border border-slate-200 shrink-0">
                    <ProductVisual src={rq.productImageUrl || ''} alt={rq.productTitle} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 line-clamp-2">
                      {rq.productTitle}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                      শপ: {rq.resellerStoreName}
                    </div>
                    <div className="text-[10px] text-slate-500">{formatShortDateBn(rq.createdAt)}</div>
                  </div>
                  {statusBadge(rq.status)}
                </div>
                {rq.message && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 border border-slate-100">
                    {rq.message}
                  </p>
                )}
                {rq.status === 'REJECTED' && rq.rejectionReason && (
                  <p className="text-[11px] text-rose-700 bg-rose-50 rounded-lg p-2 border border-rose-100">
                    কারণ: {rq.rejectionReason}
                  </p>
                )}
                {rq.status === 'PENDING' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openApprove(rq)}
                      className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> অনুমোদন
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(rq);
                        setRejectReason('');
                      }}
                      className="flex-1 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> বাতিল
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">প্রোডাক্ট</th>
                  <th className="py-3 px-4 font-semibold">রিসেলার শপ</th>
                  <th className="py-3 px-4 font-semibold">বার্তা</th>
                  <th className="py-3 px-4 font-semibold">তারিখ</th>
                  <th className="py-3 px-4 font-semibold">স্ট্যাটাস</th>
                  <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((rq) => (
                  <tr key={rq.id} data-testid={`seller-req-row-${rq.id}`}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-50 border border-slate-200 shrink-0">
                          <ProductVisual src={rq.productImageUrl || ''} alt={rq.productTitle} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate max-w-[200px]">
                            {rq.productTitle}
                          </div>
                          {rq.productSku && (
                            <div className="text-[10px] font-mono text-slate-500">{rq.productSku}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{rq.resellerStoreName}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-[220px]">
                      {rq.message || '—'}
                      {rq.status === 'REJECTED' && rq.rejectionReason && (
                        <div className="text-[10px] text-rose-600 mt-0.5">কারণ: {rq.rejectionReason}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatShortDateBn(rq.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5 items-start">
                        {statusBadge(rq.status)}
                        {rq.status === 'APPROVED' && rq.approvalScope && (
                          <span className="text-[10px] text-slate-500">
                            {rq.approvalScope === 'ALL' ? 'সকলের জন্য' : 'শুধু এই রিসেলার'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {rq.status === 'PENDING' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`approve-req-btn-${rq.id}`}
                            onClick={() => openApprove(rq)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            অনুমোদন
                          </button>
                          <button
                            type="button"
                            data-testid={`reject-req-btn-${rq.id}`}
                            onClick={() => {
                              setRejectTarget(rq);
                              setRejectReason('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer"
                          >
                            বাতিল
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">সম্পন্ন</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Approve Modal */}
      {approveTarget && (
        <div
          data-testid="seller-approve-request-modal"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setApproveTarget(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">রিসেল অনুরোধ অনুমোদন</h3>
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmApprove} className="p-5 space-y-4">
              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="font-bold text-slate-900">{approveTarget.productTitle}</div>
                <div className="text-slate-500 mt-0.5">রিসেলার শপ: {approveTarget.resellerStoreName}</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="approve-scope-single"
                  onClick={() => setApproveScope('SINGLE')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer ${
                    approveScope === 'SINGLE'
                      ? 'bg-[#990000]/5 border-[#990000] text-[#990000]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <User className="w-4 h-4" />
                  শুধু এই রিসেলারকে
                </button>
                <button
                  type="button"
                  data-testid="approve-scope-all"
                  onClick={() => setApproveScope('ALL')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer ${
                    approveScope === 'ALL'
                      ? 'bg-[#990000]/5 border-[#990000] text-[#990000]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  সকল রিসেলারকে
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    রিসেলার প্রাইস ৳ *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    data-testid="approve-reseller-price-input"
                    value={approveResellerPrice}
                    onChange={(e) => setApproveResellerPrice(e.target.value)}
                    placeholder="যেমন: 500"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    সর্বোচ্চ বিক্রয় মূল্য ৳ *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    data-testid="approve-max-price-input"
                    value={approveMaxPrice}
                    onChange={(e) => setApproveMaxPrice(e.target.value)}
                    placeholder="যেমন: 900"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                  />
                </div>
              </div>

              {approveError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {approveError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  data-testid="approve-confirm-submit-btn"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  {busy ? 'সংরক্ষণ হচ্ছে...' : 'অনুমোদন নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div
          data-testid="seller-reject-request-modal"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">অনুরোধ বাতিল করুন</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReject} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                <strong>{rejectTarget.resellerStoreName}</strong> এর &ldquo;{rejectTarget.productTitle}&rdquo; অনুরোধ বাতিল করবেন?
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  কারণ (ঐচ্ছিক)
                </label>
                <textarea
                  rows={3}
                  data-testid="reject-reason-input"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="যেমন: স্টক সীমিত থাকায় আপাতত রিসেল বন্ধ আছে।"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                >
                  ফিরে যান
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  data-testid="reject-confirm-submit-btn"
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  {busy ? 'বাতিল হচ্ছে...' : 'বাতিল নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
