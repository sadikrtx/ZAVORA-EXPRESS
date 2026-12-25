import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  ImageOff,
  Package,
  Search,
  XCircle,
} from 'lucide-react';
import { formatBnMoney } from './adminNavConfig';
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

interface AdminProductsViewProps {
  data: any;
  onApproveMarketplace: (productId: number) => Promise<void>;
  onRejectMarketplace: (productId: number, reason: string) => Promise<void>;
  onModerateProduct?: (productId: number, publicationStatus: string) => Promise<void>;
  onOpenProductPerformance: (product: any) => void;
}

const PAGE_SIZE = 15;

export const AdminProductsView: React.FC<AdminProductsViewProps> = ({
  data,
  onApproveMarketplace,
  onRejectMarketplace,
  onOpenProductPerformance,
}) => {
  const [search, setSearch] = useState('');
  const [sfFilter, setSfFilter] = useState('ALL');
  const [mpFilter, setMpFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [storeFilter, setStoreFilter] = useState('ALL');
  const [qualityOnly, setQualityOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [previewProduct, setPreviewProduct] = useState<any | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const allProducts: any[] = data?.resellerProducts || [];
  const allStores: any[] = data?.stores || [];

  const storeMap = useMemo(() => new Map(allStores.map((s) => [s.id, s])), [allStores]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of allProducts) {
      if (p.category) set.add(String(p.category));
    }
    return Array.from(set).sort();
  }, [allProducts]);

  const enriched = useMemo(
    () =>
      allProducts.map((p) => {
        const st = storeMap.get(p.storeId);
        const sName = st?.nameBn || st?.name || null;
        const flags = getProductQualityFlags(p, sName);
        const mp = getMarketplaceStatusBadge(p.marketplaceApprovalStatus, p.showOnMarketplace);
        return {
          ...p,
          _store: st,
          _storeName: sName,
          _flags: flags,
          _mpKey: mp.key,
        };
      }),
    [allProducts, storeMap]
  );

  const counts = useMemo(
    () => ({
      total: enriched.length,
      storefrontPublished: enriched.filter(
        (p) => String(p.publicationStatus || '').toUpperCase() === 'PUBLISHED'
      ).length,
      mpApproved: enriched.filter((p) => p._mpKey === 'APPROVED').length,
      mpPending: enriched.filter((p) => p._mpKey === 'PENDING').length,
      incomplete: enriched.filter((p) => p._flags.length > 0).length,
    }),
    [enriched]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((p) => {
      if (sfFilter !== 'ALL' && String(p.publicationStatus || '').toUpperCase() !== sfFilter) {
        return false;
      }
      if (mpFilter !== 'ALL' && p._mpKey !== mpFilter) return false;
      if (categoryFilter !== 'ALL' && String(p.category || '') !== categoryFilter) return false;
      if (storeFilter !== 'ALL' && String(p.storeId) !== storeFilter) return false;
      if (qualityOnly && p._flags.length === 0) return false;
      if (q) {
        const hay = [p.title, p.titleBn, p.sku, p.brandName, p.category, p._storeName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, search, sfFilter, mpFilter, categoryFilter, storeFilter, qualityOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allPageSelected =
    pageRows.length > 0 && pageRows.every((p) => selectedIds.includes(p.id));

  const toggleAll = () => {
    const ids = pageRows.map((p) => p.id);
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setSearch('');
    setSfFilter('ALL');
    setMpFilter('ALL');
    setCategoryFilter('ALL');
    setStoreFilter('ALL');
    setQualityOnly(false);
    setPage(1);
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-products-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'পণ্যের নাম',
        'SKU',
        'স্টোর',
        'ক্যাটাগরি',
        'বিক্রয় মূল্য',
        'ক্রয়মূল্য',
        'স্টক',
        'স্টোরফ্রন্ট স্ট্যাটাস',
        'মার্কেটপ্লেস স্ট্যাটাস',
        'তথ্য সতর্কতা',
      ],
      filtered.map((p) => [
        p.titleBn || p.title,
        p.sku || '',
        p._storeName || '',
        p.category || '',
        p.sellingPriceBdt || 0,
        p.privatePurchaseCostBdt || 0,
        p.unlimitedStock ? 'আনলিমিটেড' : p.stockQuantity ?? 0,
        getStorefrontStatusBadge(p.publicationStatus).labelBn,
        getMarketplaceStatusBadge(p.marketplaceApprovalStatus, p.showOnMarketplace).labelBn,
        p._flags.map((f: any) => f.labelBn).join('; ') || 'সঠিক',
      ])
    );
  };

  const askApprove = (product: any) => {
    const flags = getProductQualityFlags(product, product._storeName || storeMap.get(product.storeId)?.name);
    const warnLine =
      flags.length > 0
        ? ` সতর্কতা: এই পণ্যে ${flags.length}টি অসম্পূর্ণ তথ্য রয়েছে (${flags.map((f) => f.labelBn).join(', ')})।`
        : '';
    setConfirmState({
      open: true,
      title: 'মার্কেটপ্লেসে অনুমোদন নিশ্চিত করুন',
      targetName: product.titleBn || product.title,
      description: `এই পণ্যটি মূল মার্কেটপ্লেসে গ্রাহকদের জন্য দৃশ্যমান হবে।${warnLine}`,
      confirmLabel: flags.length > 0 ? 'তবুও অনুমোদন করুন' : 'অনুমোদন করুন',
      tone: flags.length > 0 ? 'amber' : 'primary',
      onConfirm: async () => {
        await onApproveMarketplace(product.id);
        setPreviewProduct(null);
      },
    });
  };

  const askReject = (product: any) => {
    setConfirmState({
      open: true,
      title: 'মার্কেটপ্লেস থেকে প্রত্যাখ্যান',
      targetName: product.titleBn || product.title,
      description: 'প্রত্যাখ্যান করলে পণ্যটি মার্কেটপ্লেসে দেখানো হবে না এবং বিক্রেতা কারণ দেখতে পাবেন।',
      confirmLabel: 'প্রত্যাখ্যান করুন',
      tone: 'danger',
      showReason: true,
      reasonRequired: true,
      reasonLabel: 'প্রত্যাখ্যানের কারণ',
      onConfirm: async (reason) => {
        await onRejectMarketplace(product.id, reason);
        setPreviewProduct(null);
      },
    });
  };

  const askBulk = (action: 'APPROVE' | 'REJECT') => {
    if (selectedIds.length === 0) return;
    const isApprove = action === 'APPROVE';
    setConfirmState({
      open: true,
      title: isApprove ? 'একাধিক পণ্য অনুমোদন' : 'একাধিক পণ্য প্রত্যাখ্যান',
      targetName: `${selectedIds.length}টি নির্বাচিত পণ্য`,
      description: isApprove
        ? 'নির্বাচিত সব পণ্য মার্কেটপ্লেসে অনুমোদিত হবে।'
        : 'নির্বাচিত সব পণ্য মার্কেটপ্লেস থেকে প্রত্যাখ্যান করা হবে।',
      confirmLabel: isApprove ? 'সব অনুমোদন করুন' : 'সব প্রত্যাখ্যান করুন',
      tone: isApprove ? 'primary' : 'danger',
      showReason: !isApprove,
      reasonRequired: !isApprove,
      reasonLabel: 'প্রত্যাখ্যানের কারণ',
      onConfirm: async (reason) => {
        for (const id of selectedIds) {
          if (isApprove) await onApproveMarketplace(id);
          else await onRejectMarketplace(id, reason);
        }
        setSelectedIds([]);
      },
    });
  };

  return (
    <div className="space-y-4" data-testid="admin-products-panel">
      {/* Unified Status Explanation & Quick Counts */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">দুইটি আলাদা পণ্য স্ট্যাটাস</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              <strong>স্টোরফ্রন্ট স্ট্যাটাস</strong> মানে বিক্রেতার নিজের স্টোরে প্রকাশিত কি না;{' '}
              <strong>মার্কেটপ্লেস স্ট্যাটাস</strong> মানে মূল মার্কেটপ্লেসে অ্যাডমিন অনুমোদিত কি না।
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV এক্সপোর্ট</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <button
            type="button"
            onClick={resetFilters}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              sfFilter === 'ALL' && mpFilter === 'ALL' && !qualityOnly
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            সব পণ্য ({counts.total.toLocaleString('bn-BD')})
          </button>
          <button
            type="button"
            onClick={() => {
              setSfFilter('PUBLISHED');
              setMpFilter('ALL');
              setQualityOnly(false);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              sfFilter === 'PUBLISHED' && mpFilter === 'ALL' && !qualityOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            স্টোরফ্রন্টে প্রকাশিত ({counts.storefrontPublished.toLocaleString('bn-BD')})
          </button>
          <button
            type="button"
            onClick={() => {
              setMpFilter('APPROVED');
              setSfFilter('ALL');
              setQualityOnly(false);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              mpFilter === 'APPROVED' && !qualityOnly
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            মার্কেটপ্লেসে অনুমোদিত ({counts.mpApproved.toLocaleString('bn-BD')})
          </button>
          <button
            type="button"
            onClick={() => {
              setMpFilter('PENDING');
              setSfFilter('ALL');
              setQualityOnly(false);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
              mpFilter === 'PENDING' && !qualityOnly
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            মার্কেটপ্লেস অপেক্ষমাণ ({counts.mpPending.toLocaleString('bn-BD')})
          </button>
          <button
            type="button"
            onClick={() => {
              setQualityOnly((v) => !v);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
              qualityOnly
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>তথ্য অসম্পূর্ণ ({counts.incomplete.toLocaleString('bn-BD')})</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="পণ্যের নাম, SKU, ব্র্যান্ড বা স্টোর খুঁজুন..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব ক্যাটাগরি</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={storeFilter}
            onChange={(e) => {
              setStoreFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব স্টোর</option>
            {allStores.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.nameBn || s.name}
              </option>
            ))}
          </select>

          <select
            value={mpFilter}
            onChange={(e) => {
              setMpFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব মার্কেটপ্লেস স্ট্যাটাস</option>
            <option value="PENDING">অপেক্ষমাণ</option>
            <option value="APPROVED">অনুমোদিত</option>
            <option value="REJECTED">প্রত্যাখ্যাত</option>
            <option value="NOT_SUBMITTED">জমা নয়</option>
          </select>
        </div>
      </div>

      {/* Bulk Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold">{selectedIds.length}টি পণ্য নির্বাচিত</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => askBulk('APPROVE')}
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              সব অনুমোদন করুন
            </button>
            <button
              type="button"
              onClick={() => askBulk('REJECT')}
              className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
            >
              সব প্রত্যাখ্যান করুন
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Package}
          title="কোনো পণ্য পাওয়া যায়নি"
          description={
            allProducts.length === 0
              ? 'এখনো কোনো বিক্রেতা পণ্য যোগ করেননি।'
              : 'নির্বাচিত ফিল্টারের সাথে কোনো পণ্য মেলেনি।'
          }
          actionLabel={allProducts.length > 0 ? 'ফিল্টার রিসেট করুন' : undefined}
          onAction={resetFilters}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleAll}
                      aria-label="সব পণ্য নির্বাচন"
                      className="rounded border-slate-300 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">পণ্য</th>
                  <th className="py-3 px-3">স্টোর ও ক্যাটাগরি</th>
                  <th className="py-3 px-3 text-right">মূল্য</th>
                  <th className="py-3 px-3 text-right">স্টক</th>
                  <th className="py-3 px-3">স্টোরফ্রন্ট</th>
                  <th className="py-3 px-3">মার্কেটপ্লেস</th>
                  <th className="py-3 px-3">তথ্য মান</th>
                  <th className="py-3 pl-3 pr-4 text-right">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((p) => {
                  const sf = getStorefrontStatusBadge(p.publicationStatus);
                  const mp = getMarketplaceStatusBadge(
                    p.marketplaceApprovalStatus,
                    p.showOnMarketplace
                  );
                  const isTest = isTestRecord(p.title, p.titleBn, p._storeName);
                  const validImg = isValidImageUrl(p.imageUrl);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setPreviewProduct(p)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleOne(p.id)}
                          aria-label={`${p.title} নির্বাচন`}
                          className="rounded border-slate-300 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {validImg ? (
                            <img
                              src={p.imageUrl}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <ImageOff className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-900 truncate">
                                {p.titleBn || p.title}
                              </span>
                              {isTest && (
                                <span className="px-1 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-mono font-bold text-slate-700">
                                  TEST
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 truncate">
                              SKU: {p.sku || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900 truncate max-w-[160px]">
                          {p._storeName || 'অজানা স্টোর'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                          {p.category || 'ক্যাটাগরি নেই'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="font-bold text-slate-900 tabular-nums">
                          {formatBnMoney(p.sellingPriceBdt)}
                        </div>
                        {Number(p.privatePurchaseCostBdt || 0) > 0 && (
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            ক্রয়: {formatBnMoney(p.privatePurchaseCostBdt)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap tabular-nums">
                        {p.unlimitedStock ? (
                          <span className="text-slate-700 font-medium">আনলিমিটেড</span>
                        ) : (
                          <span
                            className={`font-semibold ${
                              Number(p.stockQuantity ?? 0) <= 0
                                ? 'text-rose-600'
                                : Number(p.stockQuantity ?? 0) <= 5
                                  ? 'text-amber-700'
                                  : 'text-slate-800'
                            }`}
                          >
                            {Number(p.stockQuantity ?? 0).toLocaleString('bn-BD')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-medium ${sf.classes}`}>
                          {sf.labelBn}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-medium ${mp.classes}`}>
                          {mp.labelBn}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {p._flags.length > 0 ? (
                          <span
                            title={p._flags.map((f: any) => f.labelBn).join(' • ')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>তথ্য অসম্পূর্ণ ({p._flags.length})</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-emerald-700 font-medium">সম্পূর্ণ</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewProduct(p)}
                            title="প্রিভিউ ও বিস্তারিত"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {mp.key !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => askApprove(p)}
                              title="মার্কেটপ্লেসে অনুমোদন"
                              className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {mp.key !== 'REJECTED' && (
                            <button
                              type="button"
                              onClick={() => askReject(p)}
                              title="প্রত্যাখ্যান"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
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

          {/* Mobile Cards */}
          <div className="lg:hidden divide-y divide-slate-100">
            {pageRows.map((p) => {
              const sf = getStorefrontStatusBadge(p.publicationStatus);
              const mp = getMarketplaceStatusBadge(
                p.marketplaceApprovalStatus,
                p.showOnMarketplace
              );
              const validImg = isValidImageUrl(p.imageUrl);
              return (
                <div key={p.id} className="p-4 space-y-2.5" onClick={() => setPreviewProduct(p)}>
                  <div className="flex items-start gap-3">
                    {validImg ? (
                      <img
                        src={p.imageUrl}
                        alt=""
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        <ImageOff className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {p.titleBn || p.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {p._storeName || 'অজানা স্টোর'} · {p.category || '—'}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatBnMoney(p.sellingPriceBdt)}
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          স্টক: {p.unlimitedStock ? 'আনলিমিটেড' : p.stockQuantity ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${sf.classes}`}>
                      স্টোরফ্রন্ট: {sf.labelBn}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${mp.classes}`}>
                      মার্কেটপ্লেস: {mp.labelBn}
                    </span>
                    {p._flags.length > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                        তথ্য অসম্পূর্ণ ({p._flags.length})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <ProductDetailDrawer
        product={previewProduct}
        store={previewProduct ? storeMap.get(previewProduct.storeId) : null}
        onClose={() => setPreviewProduct(null)}
        onApproveMarketplace={askApprove}
        onRejectMarketplace={askReject}
        onOpenPerformance={(prod) => {
          setPreviewProduct(null);
          onOpenProductPerformance(prod);
        }}
      />

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
