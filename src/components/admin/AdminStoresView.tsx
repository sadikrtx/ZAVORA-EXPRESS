import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Package,
  Search,
  Store,
} from 'lucide-react';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  getHumanDomainDnsBn,
  getHumanRoleLabelBn,
  getHumanStoreStatusBn,
  isTestRecord,
  normalizeRoleKey,
} from './adminSharedUi';

interface AdminStoresViewProps {
  data: any;
  onUpdateStore: (
    storeId: number,
    payload: { status?: string; publicDiscoveryEnabled?: boolean; domainVerified?: boolean }
  ) => Promise<void>;
  onNavigateCustomDomains: () => void;
}

const PAGE_SIZE = 12;

export const AdminStoresView: React.FC<AdminStoresViewProps> = ({
  data,
  onUpdateStore,
  onNavigateCustomDomains,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'seller' | 'reseller'>('ALL');
  const [domainFilter, setDomainFilter] = useState<'ALL' | 'HAS_DOMAIN' | 'NO_DOMAIN'>('ALL');
  const [page, setPage] = useState(1);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const allStores: any[] = data?.stores || [];

  const getStoreDomains = (s: any): any[] => {
    if (Array.isArray(s.customDomains) && s.customDomains.length > 0) return s.customDomains;
    return [];
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allStores.filter((s) => {
      const st = String(s.status || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      const ownerRole = normalizeRoleKey(s.ownerRole);
      if (roleFilter !== 'ALL' && ownerRole !== roleFilter) return false;
      const hasCustom = getStoreDomains(s).length > 0;
      if (domainFilter === 'HAS_DOMAIN' && !hasCustom) return false;
      if (domainFilter === 'NO_DOMAIN' && hasCustom) return false;
      if (q) {
        const domStr = getStoreDomains(s).map((d: any) => d.domain).join(' ');
        const hay = [s.name, s.nameBn, s.slug, s.ownerName, s.ownerEmail, domStr]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allStores, search, statusFilter, roleFilter, domainFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const publishedCount = allStores.filter(
    (s) => String(s.status || '').toUpperCase() === 'PUBLISHED'
  ).length;
  const customDomainStoreCount = allStores.filter((s) => getStoreDomains(s).length > 0).length;

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-stores-${new Date().toISOString().slice(0, 10)}.csv`,
      ['স্টোরের নাম', 'স্লাগ', 'মালিক', 'ভূমিকা', 'অবস্থা', 'পণ্য', 'ডেলিভার্ড অর্ডার', 'কাস্টম ডোমেইন', 'তৈরির তারিখ'],
      filtered.map((s) => {
        const doms = getStoreDomains(s);
        return [
          s.nameBn || s.name || '',
          s.slug ? `/store/${s.slug}` : '',
          s.ownerName || s.ownerEmail || '',
          s.ownerRole ? getHumanRoleLabelBn(s.ownerRole) : '—',
          getHumanStoreStatusBn(s.status),
          s.publishedProductCount ?? s.productCount ?? 0,
          s.deliveredOrderCount ?? 0,
          doms.length > 0 ? doms[0].domain : 'নেই',
          formatBnDate(s.createdAt),
        ];
      })
    );
  };

  const requestStoreStatus = (s: any, nextStatus: 'PUBLISHED' | 'SUSPENDED') => {
    const isSuspend = nextStatus === 'SUSPENDED';
    setConfirmState({
      open: true,
      title: isSuspend ? 'স্টোর স্থগিত নিশ্চিত করুন' : 'স্টোর প্রকাশ নিশ্চিত করুন',
      targetName: `${s.nameBn || s.name} (/store/${s.slug})`,
      description: isSuspend
        ? 'এই স্টোরটি স্থগিত করলে ক্রেতারা আর স্টোরফ্রন্টটি দেখতে পাবেন না।'
        : 'এই স্টোরটি পুনরায় প্রকাশিত ও সক্রিয় করা হবে।',
      confirmLabel: isSuspend ? 'স্থগিত করুন' : 'প্রকাশ করুন',
      tone: isSuspend ? 'danger' : 'primary',
      onConfirm: async () => {
        await onUpdateStore(s.id, { status: nextStatus });
      },
    });
  };

  return (
    <div className="space-y-4" data-testid="admin-stores-panel">
      {/* Compact Header Summary Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <span className="text-slate-500">মোট স্টোর</span>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {allStores.length.toLocaleString('bn-BD')}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 hidden sm:block" />
          <div>
            <span className="text-slate-500">প্রকাশিত</span>
            <div className="text-lg font-bold text-emerald-700 tabular-nums">
              {publishedCount.toLocaleString('bn-BD')}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200 hidden sm:block" />
          <div>
            <span className="text-slate-500">কাস্টম ডোমেইন যুক্ত</span>
            <div className="text-lg font-bold text-slate-900 tabular-nums">
              {customDomainStoreCount.toLocaleString('bn-BD')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateCustomDomains}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>কাস্টম ডোমেইন</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Filters */}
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
            placeholder="স্টোরের নাম, স্লাগ, মালিক বা ডোমেইন খুঁজুন..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব অবস্থা</option>
            <option value="PUBLISHED">প্রকাশিত</option>
            <option value="SUSPENDED">স্থগিত</option>
            <option value="DRAFT">খসড়া</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব মালিক</option>
            <option value="seller">সেলার</option>
            <option value="reseller">রিসেলার</option>
          </select>

          <select
            value={domainFilter}
            onChange={(e) => {
              setDomainFilter(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব ডোমেইন</option>
            <option value="HAS_DOMAIN">কাস্টম ডোমেইন আছে</option>
            <option value="NO_DOMAIN">কাস্টম ডোমেইন নেই</option>
          </select>
        </div>
      </div>

      {/* Store Directory Grid */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Store}
          title="কোনো স্টোর পাওয়া যায়নি"
          description="নির্বাচিত সার্চ বা ফিল্টারের সাথে কোনো স্টোর মেলেনি।"
          actionLabel="ফিল্টার রিসেট করুন"
          onAction={() => {
            setSearch('');
            setStatusFilter('ALL');
            setRoleFilter('ALL');
            setDomainFilter('ALL');
            setPage(1);
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pageRows.map((s) => {
              const status = String(s.status || '').toUpperCase();
              const isPublished = status === 'PUBLISHED';
              const domains = getStoreDomains(s);
              const primaryDom = domains[0] || null;
              const dns = primaryDom
                ? getHumanDomainDnsBn(primaryDom.dnsStatus || primaryDom.verificationStatus)
                : null;
              const isTest = isTestRecord(s.name, s.ownerEmail);
              const discoveryOn = s.publicDiscoveryEnabled !== false;

              return (
                <div
                  key={s.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col gap-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {s.logoUrl ? (
                        <img
                          src={s.logoUrl}
                          alt={s.nameBn || s.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                          <Store className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {s.nameBn || s.name}
                          </h3>
                          {isTest && (
                            <span className="px-1 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-mono font-bold text-slate-700">
                              TEST
                            </span>
                          )}
                        </div>
                        <a
                          href={`/store/${s.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-700 hover:underline mt-0.5 max-w-full truncate"
                        >
                          <span className="truncate">/store/{s.slug}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                        isPublished
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : status === 'SUSPENDED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {getHumanStoreStatusBn(status)}
                    </span>
                  </div>

                  {/* Owner */}
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-500">মালিক</div>
                      <div className="font-semibold text-slate-900 truncate">
                        {s.ownerName || s.ownerEmail || 'অজানা'}
                      </div>
                    </div>
                    {s.ownerRole && (
                      <span className="shrink-0 px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">
                        {getHumanRoleLabelBn(s.ownerRole)}
                      </span>
                    )}
                  </div>

                  {/* Real Product & Delivered Order Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                        <Package className="w-3 h-3" /> পণ্য
                      </div>
                      <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                        {Number(s.publishedProductCount ?? s.productCount ?? 0).toLocaleString('bn-BD')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-500">ডেলিভার্ড</div>
                      <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                        {Number(s.deliveredOrderCount ?? 0).toLocaleString('bn-BD')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-500">বিক্রি</div>
                      <div className="font-bold text-slate-900 tabular-nums mt-0.5 text-[11px]">
                        {formatBnMoney(s.deliveredRevenueBdt || 0)}
                      </div>
                    </div>
                  </div>

                  {/* DNS Status ONLY when a real custom domain record exists */}
                  <div className="text-[11px] flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    {primaryDom ? (
                      <>
                        <span className="inline-flex items-center gap-1 font-mono text-slate-800 truncate">
                          <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{primaryDom.domain}</span>
                        </span>
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded border text-[10px] font-semibold ${dns?.classes}`}
                        >
                          DNS: {dns?.label}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400">কাস্টম ডোমেইন নেই</span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1 mt-auto">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStore(s.id, { publicDiscoveryEnabled: !discoveryOn })
                      }
                      title={discoveryOn ? 'ডিসকভারি বন্ধ করুন' : 'ডিসকভারি চালু করুন'}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {discoveryOn ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{discoveryOn ? 'দৃশ্যমান' : 'লুকানো'}</span>
                    </button>

                    {isPublished ? (
                      <button
                        type="button"
                        onClick={() => requestStoreStatus(s, 'SUSPENDED')}
                        className="flex-1 h-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>স্থগিত করুন</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => requestStoreStatus(s, 'PUBLISHED')}
                        className="flex-1 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>প্রকাশ করুন</span>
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

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
