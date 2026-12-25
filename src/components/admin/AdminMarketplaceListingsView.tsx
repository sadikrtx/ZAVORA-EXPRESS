import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  ImageOff,
  Power,
  RefreshCw,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  isTestRecord,
} from './adminSharedUi';
import {
  ProductDetailDrawer,
  getMarketplaceStatusBadge,
  getProductQualityFlags,
  getStorefrontStatusBadge,
  isValidImageUrl,
} from './ProductDetailDrawer';

interface AdminMarketplaceListingsViewProps {
  token: string;
  onChanged?: () => void;
}

const PAGE_SIZE = 12;

export const AdminMarketplaceListingsView: React.FC<AdminMarketplaceListingsViewProps> = ({
  token,
  onChanged,
}) => {
  const [marketplaceEnabled, setMarketplaceEnabled] = useState<boolean | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);
  const [listings, setListings] = useState<any[]>([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [previewProduct, setPreviewProduct] = useState<any | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const hdr = { Authorization: `Bearer ${token}` };
      const [statusRes, listRes] = await Promise.all([
        fetch('/api/admin/marketplace/status', { headers: hdr }),
        fetch('/api/admin/marketplace/listings?status=ALL', { headers: hdr }),
      ]);
      if (statusRes.ok) {
        const sj = await statusRes.json();
        setMarketplaceEnabled(Boolean(sj.marketplaceEnabled));
      }
      if (listRes.ok) {
        const lj = await listRes.json();
        setListings(Array.isArray(lj.listings) ? lj.listings : []);
        if (lj.counts) setCounts(lj.counts);
        setHasLoaded(true);
      }
    } catch {
      setFeedback({ type: 'error', text: 'মার্কেটপ্লেস তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  const isInitialLoading = loading && !hasLoaded;

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const callApprove = async (id: number) => {
    const res = await fetch(`/api/admin/marketplace/listings/${id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || 'অনুমোদন করা যায়নি।');
  };

  const callReject = async (id: number, reason: string) => {
    const res = await fetch(`/api/admin/marketplace/listings/${id}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || 'প্রত্যাখ্যান করা যায়নি।');
  };

  const requestMarketplaceToggle = () => {
    if (marketplaceEnabled === null) return;
    const next = !marketplaceEnabled;
    setConfirmState({
      open: true,
      title: next ? 'মূল মার্কেটপ্লেস চালু নিশ্চিত করুন' : 'মূল মার্কেটপ্লেস বন্ধ নিশ্চিত করুন',
      targetName: next ? 'মার্কেটপ্লেস: চালু (ON)' : 'মার্কেটপ্লেস: বন্ধ (OFF)',
      description: next
        ? 'চালু করলে সাধারণ ক্রেতারা মূল মার্কেটপ্লেসে অনুমোদিত সব পণ্য দেখতে ও অর্ডার করতে পারবেন।'
        : 'বন্ধ করলে মূল হোমপেজে (/)-এ পার্টনার ল্যান্ডিং দেখানো হবে এবং ক্রেতাদের মার্কেটপ্লেস তালিকা সাময়িকভাবে লুকানো থাকবে। বিক্রেতাদের আলাদা স্টোরফ্রন্ট (/store/…) সচল থাকবে।',
      confirmLabel: next ? 'মার্কেটপ্লেস চালু করুন' : 'মার্কেটপ্লেস বন্ধ করুন',
      tone: next ? 'primary' : 'danger',
      onConfirm: async () => {
        setToggleBusy(true);
        try {
          const res = await fetch('/api/admin/marketplace/status', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ enabled: next }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.error || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
          setMarketplaceEnabled(Boolean(json.marketplaceEnabled));
          setFeedback({
            type: 'success',
            text: json.marketplaceEnabled
              ? 'মূল মার্কেটপ্লেস সফলভাবে চালু করা হয়েছে।'
              : 'মূল মার্কেটপ্লেস সফলভাবে বন্ধ করা হয়েছে।',
          });
          onChanged?.();
        } finally {
          setToggleBusy(false);
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((item) => {
      const mpKey = getMarketplaceStatusBadge(item.marketplaceApprovalStatus, item.showOnMarketplace).key;
      if (statusFilter !== 'ALL' && mpKey !== statusFilter) return false;
      if (q) {
        const hay = [item.title, item.titleBn, item.sku, item.storeName, item.ownerName, item.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const askApprove = (item: any) => {
    const flags = getProductQualityFlags(item, item.storeName);
    setConfirmState({
      open: true,
      title: 'মার্কেটপ্লেস লিস্টিং অনুমোদন',
      targetName: item.titleBn || item.title,
      description:
        flags.length > 0
          ? `সতর্কতা: এই পণ্যে ${flags.length}টি তথ্য অসম্পূর্ণ (${flags.map((f) => f.labelBn).join(', ')})। তবুও অনুমোদন করলে এটি মূল মার্কেটপ্লেসে প্রকাশিত হবে।`
          : 'অনুমোদন করলে পণ্যটি মূল মার্কেটপ্লেসে গ্রাহকদের জন্য প্রকাশিত হবে।',
      confirmLabel: flags.length > 0 ? 'তবুও অনুমোদন করুন' : 'অনুমোদন করুন',
      tone: flags.length > 0 ? 'amber' : 'primary',
      onConfirm: async () => {
        await callApprove(item.id);
        setFeedback({ type: 'success', text: `“${item.titleBn || item.title}” অনুমোদিত হয়েছে।` });
        setPreviewProduct(null);
        await loadAll();
        onChanged?.();
      },
    });
  };

  const askReject = (item: any) => {
    setConfirmState({
      open: true,
      title: 'মার্কেটপ্লেস লিস্টিং প্রত্যাখ্যান',
      targetName: item.titleBn || item.title,
      description: 'বিক্রেতা প্রত্যাখ্যানের কারণ দেখতে পাবেন এবং তথ্য ঠিক করে পুনরায় জমা দিতে পারবেন।',
      confirmLabel: 'প্রত্যাখ্যান করুন',
      tone: 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'প্রত্যাখ্যানের কারণ',
      onConfirm: async (reason) => {
        await callReject(item.id, reason);
        setFeedback({ type: 'success', text: `“${item.titleBn || item.title}” প্রত্যাখ্যাত হয়েছে।` });
        setPreviewProduct(null);
        await loadAll();
        onChanged?.();
      },
    });
  };

  const askBulk = (action: 'APPROVE' | 'REJECT') => {
    if (selectedIds.length === 0) return;
    const isApprove = action === 'APPROVE';
    setConfirmState({
      open: true,
      title: isApprove ? 'একাধিক লিস্টিং অনুমোদন' : 'একাধিক লিস্টিং প্রত্যাখ্যান',
      targetName: `${selectedIds.length}টি নির্বাচিত লিস্টিং`,
      description: isApprove
        ? 'নির্বাচিত সব লিস্টিং মূল মার্কেটপ্লেসে প্রকাশিত হবে।'
        : 'নির্বাচিত সব লিস্টিং প্রত্যাখ্যান করা হবে।',
      confirmLabel: isApprove ? 'সব অনুমোদন করুন' : 'সব প্রত্যাখ্যান করুন',
      tone: isApprove ? 'primary' : 'danger',
      showReason: !isApprove,
      reasonRequired: !isApprove,
      reasonLabel: 'প্রত্যাখ্যানের কারণ',
      onConfirm: async (reason) => {
        for (const id of selectedIds) {
          if (isApprove) await callApprove(id);
          else await callReject(id, reason);
        }
        setSelectedIds([]);
        setFeedback({
          type: 'success',
          text: `${selectedIds.length}টি লিস্টিং ${isApprove ? 'অনুমোদিত' : 'প্রত্যাখ্যাত'} হয়েছে।`,
        });
        await loadAll();
        onChanged?.();
      },
    });
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-marketplace-listings-${new Date().toISOString().slice(0, 10)}.csv`,
      ['পণ্য', 'স্টোর', 'মালিক', 'মূল্য', 'স্টক', 'স্টোরফ্রন্ট', 'মার্কেটপ্লেস', 'জমার তারিখ'],
      filtered.map((item) => [
        item.titleBn || item.title,
        item.storeName || '',
        item.ownerName || '',
        item.sellingPriceBdt || 0,
        item.unlimitedStock ? 'আনলিমিটেড' : item.stockQuantity ?? 0,
        getStorefrontStatusBadge(item.publicationStatus).labelBn,
        getMarketplaceStatusBadge(item.marketplaceApprovalStatus, item.showOnMarketplace).labelBn,
        formatBnDate(item.marketplaceSubmittedAt),
      ])
    );
  };

  return (
    <div className="space-y-4" data-testid="admin-marketplace-listings-panel">
      {/* Master Marketplace ON/OFF Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              marketplaceEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <Power className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900">মূল মার্কেটপ্লেস মাস্টার সুইচ</h2>
              {marketplaceEnabled !== null && (
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                    marketplaceEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {marketplaceEnabled ? 'চালু আছে' : 'বন্ধ আছে'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              বন্ধ থাকলে হোমপেজে পার্টনার ল্যান্ডিং দেখাবে; বিক্রেতাদের নিজস্ব স্টোরফ্রন্ট সচল থাকবে।
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={marketplaceEnabled === null || toggleBusy}
          onClick={requestMarketplaceToggle}
          data-testid="marketplace-master-toggle"
          className={`h-9 px-4 rounded-lg text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50 transition-colors ${
            marketplaceEnabled
              ? 'border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {marketplaceEnabled ? 'মার্কেটপ্লেস বন্ধ করুন' : 'মার্কেটপ্লেস চালু করুন'}
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="underline cursor-pointer shrink-0"
          >
            বন্ধ
          </button>
        </div>
      )}

      {/* Queue Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL' as const, label: 'সব', count: counts.all },
            { key: 'PENDING' as const, label: 'অপেক্ষমাণ', count: counts.pending },
            { key: 'APPROVED' as const, label: 'অনুমোদিত', count: counts.approved },
            { key: 'REJECTED' as const, label: 'প্রত্যাখ্যাত', count: counts.rejected },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                statusFilter === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <span>{tab.label}</span>
              {isInitialLoading ? (
                <span
                  aria-label="লোড হচ্ছে"
                  className={`inline-block w-5 h-3.5 rounded animate-pulse ${
                    statusFilter === tab.key ? 'bg-white/25' : 'bg-slate-300/80'
                  }`}
                />
              ) : (
                <span className="tabular-nums">({hasLoaded ? tab.count : '—'})</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="পণ্যের নাম, বিক্রেতা বা স্টোর খুঁজুন..."
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
        />
      </div>

      {/* Bulk Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold">{selectedIds.length}টি লিস্টিং নির্বাচিত</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => askBulk('APPROVE')}
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              অনুমোদন করুন
            </button>
            <button
              type="button"
              onClick={() => askBulk('REJECT')}
              className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
            >
              প্রত্যাখ্যান করুন
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="h-8 px-2.5 rounded-lg bg-slate-800 text-slate-200 cursor-pointer"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {/* Listing Cards Grid (distinct review queue look) */}
      {isInitialLoading ? (
        <div
          aria-label="মার্কেটপ্লেস লিস্টিং লোড হচ্ছে"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse"
            >
              <div className="h-44 bg-slate-200/80" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="flex gap-2">
                  <div className="h-5 w-16 bg-slate-100 rounded" />
                  <div className="h-5 w-20 bg-slate-100 rounded" />
                </div>
                <div className="h-9 bg-slate-100 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyStateCard
          icon={ShoppingBag}
          title="কোনো মার্কেটপ্লেস লিস্টিং নেই"
          description="নির্বাচিত ফিল্টারে কোনো লিস্টিং পাওয়া যায়নি।"
          actionLabel={search || statusFilter !== 'ALL' ? 'ফিল্টার রিসেট করুন' : 'রিফ্রেশ করুন'}
          onAction={() => {
            if (search || statusFilter !== 'ALL') {
              setSearch('');
              setStatusFilter('ALL');
              setPage(1);
            } else {
              loadAll();
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pageRows.map((item) => {
              const sf = getStorefrontStatusBadge(item.publicationStatus);
              const mp = getMarketplaceStatusBadge(
                item.marketplaceApprovalStatus,
                item.showOnMarketplace
              );
              const flags = getProductQualityFlags(item, item.storeName);
              const validImg = isValidImageUrl(item.imageUrl);
              const isTest = isTestRecord(item.title, item.titleBn, item.storeName);
              const checked = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`bg-white rounded-xl border overflow-hidden flex flex-col transition-colors ${
                    checked ? 'border-slate-900 ring-1 ring-slate-900/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex gap-3 p-4">
                    <div className="relative shrink-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((id) => id !== item.id)
                              : [...prev, item.id]
                          )
                        }
                        aria-label={`${item.title} নির্বাচন`}
                        className="absolute top-1 left-1 z-10 rounded border-slate-300 bg-white cursor-pointer"
                      />
                      {validImg ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          onClick={() => setPreviewProduct(item)}
                          className="w-20 h-20 rounded-lg object-cover border border-slate-200 cursor-pointer"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(item)}
                          className="w-20 h-20 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 cursor-pointer"
                        >
                          <ImageOff className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(item)}
                          className="text-left text-sm font-bold text-slate-900 hover:underline line-clamp-2 cursor-pointer"
                        >
                          {item.titleBn || item.title}
                        </button>
                        {isTest && (
                          <span className="px-1 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-mono font-bold text-slate-700 shrink-0">
                            TEST
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.storeName} · {item.ownerName}
                      </div>
                      <div className="flex items-center gap-3 text-xs pt-0.5">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatBnMoney(item.sellingPriceBdt)}
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          স্টক: {item.unlimitedStock ? 'আনলিমিটেড' : item.stockQuantity ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-3 flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${sf.classes}`}>
                      স্টোরফ্রন্ট: {sf.labelBn}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${mp.classes}`}>
                      মার্কেটপ্লেস: {mp.labelBn}
                    </span>
                    {flags.length > 0 && (
                      <span
                        title={flags.map((f) => f.labelBn).join(' • ')}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        <span>তথ্য অসম্পূর্ণ ({flags.length})</span>
                      </span>
                    )}
                  </div>

                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => setPreviewProduct(item)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>প্রিভিউ</span>
                    </button>
                    {mp.key !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => askApprove(item)}
                        className="flex-1 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>অনুমোদন</span>
                      </button>
                    )}
                    {mp.key !== 'REJECTED' && (
                      <button
                        type="button"
                        onClick={() => askReject(item)}
                        className="flex-1 h-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>প্রত্যাখ্যান</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      <ProductDetailDrawer
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
        onApproveMarketplace={askApprove}
        onRejectMarketplace={askReject}
      />

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
