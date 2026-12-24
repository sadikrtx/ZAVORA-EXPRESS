import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  Power,
  RefreshCw,
  Store,
  User,
  Clock,
  AlertTriangle,
  Package,
} from 'lucide-react';
import { ProductVisual } from './ProductVisual';

interface ListingItem {
  id: number;
  title: string;
  titleBn?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  sku?: string | null;
  sellingPriceBdt: number;
  stockQuantity: number;
  publicationStatus?: string | null;
  showOnMarketplace: boolean;
  marketplaceApprovalStatus: string;
  marketplaceRejectionReason?: string | null;
  marketplaceSubmittedAt?: string | null;
  marketplaceReviewedAt?: string | null;
  ownerUid: string;
  ownerName: string;
  ownerRole: string;
  ownerEmail: string;
  storeId: number;
  storeName: string;
  storeSlug: string;
}

interface AdminMarketplaceControlPanelProps {
  token: string;
}

type ListingFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const AdminMarketplaceControlPanel: React.FC<AdminMarketplaceControlPanelProps> = ({
  token,
}) => {
  const [marketplaceEnabled, setMarketplaceEnabled] = useState<boolean>(true);
  const [loadingSwitch, setLoadingSwitch] = useState<boolean>(true);
  const [togglingSwitch, setTogglingSwitch] = useState<boolean>(false);

  const [filter, setFilter] = useState<ListingFilter>('PENDING');
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [loadingListings, setLoadingListings] = useState<boolean>(true);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  const [approveTarget, setApproveTarget] = useState<ListingItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ListingItem | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [rejectError, setRejectError] = useState<string>('');

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const showBanner = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const fetchStatus = useCallback(async () => {
    setLoadingSwitch(true);
    try {
      const res = await fetch('/api/admin/marketplace/status', { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'মার্কেটপ্লেস স্ট্যাটাস লোড করা যায়নি।');
      setMarketplaceEnabled(Boolean(data.marketplaceEnabled));
    } catch (err: any) {
      showBanner('error', err.message || 'মার্কেটপ্লেস স্ট্যাটাস লোড করা যায়নি।');
    } finally {
      setLoadingSwitch(false);
    }
  }, [authHeaders]);

  const fetchListings = useCallback(
    async (statusValue: ListingFilter) => {
      setLoadingListings(true);
      try {
        const res = await fetch(`/api/admin/marketplace/listings?status=${statusValue}`, {
          headers: authHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'লিস্টিং তালিকা লোড করা যায়নি।');
        setListings(Array.isArray(data.listings) ? data.listings : []);
        if (data.counts) {
          setCounts({
            all: Number(data.counts.all || 0),
            pending: Number(data.counts.pending || 0),
            approved: Number(data.counts.approved || 0),
            rejected: Number(data.counts.rejected || 0),
          });
        }
      } catch (err: any) {
        showBanner('error', err.message || 'লিস্টিং তালিকা লোড করা যায়নি।');
      } finally {
        setLoadingListings(false);
      }
    },
    [authHeaders]
  );

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    fetchListings(filter);
  }, [fetchListings, filter]);

  const handleToggleMarketplace = async () => {
    const nextEnabled = !marketplaceEnabled;
    setTogglingSwitch(true);
    try {
      const res = await fetch('/api/admin/marketplace/status', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
      setMarketplaceEnabled(Boolean(data.marketplaceEnabled));
      showBanner(
        'success',
        data.marketplaceEnabled
          ? 'মার্কেটপ্লেস চালু করা হয়েছে।'
          : 'মার্কেটপ্লেস বন্ধ করা হয়েছে — মূল ডোমেইনে এখন /partner পেজ দেখা যাবে।'
      );
    } catch (err: any) {
      showBanner('error', err.message || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
    } finally {
      setTogglingSwitch(false);
    }
  };

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    setActionBusyId(approveTarget.id);
    try {
      const res = await fetch(`/api/admin/marketplace/listings/${approveTarget.id}/approve`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'অনুমোদন করা যায়নি।');
      setApproveTarget(null);
      showBanner('success', `"${approveTarget.title}" মার্কেটপ্লেসে অনুমোদিত হয়েছে।`);
      await fetchListings(filter);
    } catch (err: any) {
      showBanner('error', err.message || 'অনুমোদন করা যায়নি।');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    const cleanReason = rejectReason.trim();
    if (!cleanReason) {
      setRejectError('প্রত্যাখ্যানের কারণ উল্লেখ করা বাধ্যতামূলক।');
      return;
    }
    setActionBusyId(rejectTarget.id);
    setRejectError('');
    try {
      const res = await fetch(`/api/admin/marketplace/listings/${rejectTarget.id}/reject`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ reason: cleanReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRejectError(data.error || 'প্রত্যাখ্যান করা যায়নি।');
        return;
      }
      const rejectedTitle = rejectTarget.title;
      setRejectTarget(null);
      setRejectReason('');
      showBanner('success', `"${rejectedTitle}" প্রত্যাখ্যাত হয়েছে।`);
      await fetchListings(filter);
    } catch (err: any) {
      setRejectError(err.message || 'প্রত্যাখ্যান করা যায়নি।');
    } finally {
      setActionBusyId(null);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
            <CheckCircle2 className="w-3 h-3" />
            অনুমোদিত
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
            <XCircle className="w-3 h-3" />
            প্রত্যাখ্যাত
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
            <Clock className="w-3 h-3" />
            অনুমোদনের অপেক্ষায়
          </span>
        );
    }
  };

  return (
    <div data-testid="admin-marketplace-control-panel" className="space-y-6">
      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Master Switch Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Power
              className={`w-5 h-5 ${marketplaceEnabled ? 'text-emerald-600' : 'text-rose-600'}`}
            />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              মার্কেটপ্লেস চালু/বন্ধ
            </h2>
            <span
              data-testid="admin-marketplace-status-badge"
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                marketplaceEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {loadingSwitch ? 'লোড হচ্ছে...' : marketplaceEnabled ? 'চালু' : 'বন্ধ'}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {marketplaceEnabled
              ? 'চালু — মূল ডোমেইনে কাস্টমার মার্কেটপ্লেস দেখা যাচ্ছে।'
              : 'বন্ধ — মূল ডোমেইনে /partner পেজ দেখা যাচ্ছে। নিজস্ব /store/<slug> এবং রিসেলার ক্যাটালগ চালু থাকবে।'}
          </p>
        </div>
        <button
          type="button"
          disabled={loadingSwitch || togglingSwitch}
          data-testid="admin-marketplace-master-toggle"
          onClick={handleToggleMarketplace}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shrink-0 cursor-pointer transition disabled:opacity-50 ${
            marketplaceEnabled
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <Power className="w-4 h-4" />
          {togglingSwitch
            ? 'আপডেট হচ্ছে...'
            : marketplaceEnabled
            ? 'মার্কেটপ্লেস বন্ধ করুন'
            : 'মার্কেটপ্লেস চালু করুন'}
        </button>
      </div>

      {/* Listing Approval Queue */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">মার্কেটপ্লেস লিস্টিং</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              অ্যাডমিন অনুমোদন ছাড়া কোনো পণ্য কাস্টমার মার্কেটপ্লেসে দেখা যাবে না।
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchListings(filter)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 w-fit cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            রিফ্রেশ
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: 'সব', count: counts.all },
              { key: 'PENDING', label: 'অনুমোদনের অপেক্ষায়', count: counts.pending },
              { key: 'APPROVED', label: 'অনুমোদিত', count: counts.approved },
              { key: 'REJECTED', label: 'প্রত্যাখ্যাত', count: counts.rejected },
            ] as Array<{ key: ListingFilter; label: string; count: number }>
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                data-testid={`admin-listings-filter-${tab.key.toLowerCase()}`}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        {loadingListings ? (
          <div className="p-8 text-center text-xs text-slate-500">লিস্টিং লোড হচ্ছে...</div>
        ) : listings.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Package className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-700">কোনো লিস্টিং পাওয়া যায়নি</div>
            <div className="text-xs text-slate-500">
              সেলার বা রিসেলার মার্কেটপ্লেস টগল চালু করলে এখানে দেখা যাবে।
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {listings.map((item) => (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                      <ProductVisual
                        src={item.imageUrl || ''}
                        alt={item.title}
                        category={item.category || ''}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-sm font-bold text-slate-900">{item.title}</div>
                      <div className="text-xs font-mono font-bold text-[#990000]">
                        ৳{Number(item.sellingPriceBdt || 0).toLocaleString()}
                        <span className="text-slate-400 font-sans font-normal ml-2">
                          স্টক: {item.stockQuantity}
                        </span>
                      </div>
                      {renderStatusBadge(item.marketplaceApprovalStatus)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Store className="w-3.5 h-3.5 text-slate-500" />
                      {item.storeName}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {item.ownerName} ({item.ownerRole})
                    </div>
                    <div className="text-[11px] text-slate-500">
                      জমা: {formatDate(item.marketplaceSubmittedAt)}
                    </div>
                  </div>
                  {item.marketplaceApprovalStatus === 'REJECTED' && item.marketplaceRejectionReason && (
                    <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                      <span className="font-bold">কারণ:</span> {item.marketplaceRejectionReason}
                    </div>
                  )}
                  <div className="flex gap-2">
                    {item.marketplaceApprovalStatus !== 'APPROVED' && (
                      <button
                        type="button"
                        disabled={actionBusyId === item.id}
                        onClick={() => setApproveTarget(item)}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        অনুমোদন
                      </button>
                    )}
                    {item.marketplaceApprovalStatus !== 'REJECTED' && (
                      <button
                        type="button"
                        disabled={actionBusyId === item.id}
                        onClick={() => {
                          setRejectTarget(item);
                          setRejectReason(item.marketplaceRejectionReason || '');
                          setRejectError('');
                        }}
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        প্রত্যাখ্যান
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-bold">পণ্য</th>
                    <th className="py-3 px-4 font-bold">স্টোর ও মালিক</th>
                    <th className="py-3 px-4 font-bold">মূল্য ও স্টক</th>
                    <th className="py-3 px-4 font-bold">জমার তারিখ</th>
                    <th className="py-3 px-4 font-bold">অবস্থা</th>
                    <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {listings.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                            <ProductVisual
                              src={item.imageUrl || ''}
                              alt={item.title}
                              category={item.category || ''}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 max-w-[240px] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              ID: {item.id} · {item.category || 'General'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-slate-400" />
                          {item.storeName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {item.ownerName} ({item.ownerRole})
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <div className="font-bold text-slate-900">
                          ৳{Number(item.sellingPriceBdt || 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          স্টক: {item.stockQuantity}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {formatDate(item.marketplaceSubmittedAt)}
                      </td>
                      <td className="py-3.5 px-4 space-y-1">
                        {renderStatusBadge(item.marketplaceApprovalStatus)}
                        {item.marketplaceApprovalStatus === 'REJECTED' &&
                          item.marketplaceRejectionReason && (
                            <div className="text-[11px] text-rose-700 max-w-[200px]">
                              {item.marketplaceRejectionReason}
                            </div>
                          )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {item.marketplaceApprovalStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              data-testid={`admin-approve-listing-${item.id}`}
                              onClick={() => setApproveTarget(item)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              অনুমোদন
                            </button>
                          )}
                          {item.marketplaceApprovalStatus !== 'REJECTED' && (
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              data-testid={`admin-reject-listing-${item.id}`}
                              onClick={() => {
                                setRejectTarget(item);
                                setRejectReason(item.marketplaceRejectionReason || '');
                                setRejectError('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              প্রত্যাখ্যান
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Approve Confirmation Modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">লিস্টিং অনুমোদন করবেন?</h4>
                <p className="text-xs text-slate-600 mt-1">
                  "{approveTarget.title}" পণ্যটি মূল কাস্টমার মার্কেটপ্লেসে প্রকাশিত হবে (সেলারের পরিচয় গোপন রেখে)।
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={actionBusyId === approveTarget.id}
                onClick={handleConfirmApprove}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {actionBusyId === approveTarget.id ? 'অনুমোদন হচ্ছে...' : 'হ্যাঁ, অনুমোদন করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal with Required Bangla Reason */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">লিস্টিং প্রত্যাখ্যান করুন</h4>
                <p className="text-xs text-slate-600 mt-1">
                  "{rejectTarget.title}" প্রত্যাখ্যানের কারণ বাংলায় লিখুন। সেলার/রিসেলার এই কারণ দেখতে পাবে।
                </p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                প্রত্যাখ্যানের কারণ *
              </label>
              <textarea
                rows={3}
                data-testid="admin-reject-reason-input"
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError('');
                }}
                placeholder="যেমন: পণ্যের ছবি অস্পষ্ট বা মূল্য সঠিক নয়।"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-500"
              />
              {rejectError && (
                <div className="text-xs text-rose-600 font-medium mt-1">{rejectError}</div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                  setRejectError('');
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={actionBusyId === rejectTarget.id}
                data-testid="admin-confirm-reject-btn"
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {actionBusyId === rejectTarget.id ? 'প্রসেস হচ্ছে...' : 'প্রত্যাখ্যান নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
