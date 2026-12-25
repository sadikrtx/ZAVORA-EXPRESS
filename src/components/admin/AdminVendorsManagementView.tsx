import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Search,
  Store,
  Users,
} from 'lucide-react';
import { formatBnDate, getHumanPlanLabelBn } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  CopyIdButton,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  getAccountStatusClasses,
  getHumanAccountStatusBn,
  getHumanDomainDnsBn,
  isTestRecord,
  normalizeRoleKey,
} from './adminSharedUi';

interface AdminVendorsManagementViewProps {
  data: any;
  currentAdminUid: string;
  onUpdateVendorStatus: (uid: string, nextStatus: string, reason?: string) => Promise<void>;
  onUpdateVendorPlan?: (uid: string, planId: string) => Promise<void>;
  onOpenPerformance: (user: any, storeSlug?: string | null) => void;
}

const PAGE_SIZE = 15;

export const AdminVendorsManagementView: React.FC<AdminVendorsManagementViewProps> = ({
  data,
  currentAdminUid,
  onUpdateVendorStatus,
  onUpdateVendorPlan,
  onOpenPerformance,
}) => {
  const [roleView, setRoleView] = useState<'seller' | 'reseller'>(() => {
    if (typeof window === 'undefined') return 'seller';
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    return tabParam === 'resellers' ? 'reseller' : 'seller';
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');
  const [expiryFilter, setExpiryFilter] = useState<'ALL' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED'>('ALL');
  const [page, setPage] = useState(1);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const selectRoleView = useCallback((next: 'seller' | 'reseller') => {
    setRoleView(next);
    setPage(1);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', next === 'reseller' ? 'resellers' : 'sellers');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePop = () => {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      setRoleView(tabParam === 'resellers' ? 'reseller' : 'seller');
      setPage(1);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const allUsers: any[] = data?.users || [];
  const allPlans: any[] = data?.plans || [];
  const allStores: any[] = data?.stores || [];

  const storeByOwner = useMemo(() => {
    const map = new Map<string, any>();
    for (const s of allStores) {
      if (!map.has(s.ownerUid)) map.set(s.ownerUid, s);
    }
    return map;
  }, [allStores]);

  // Strictly separated Seller vs Reseller lists
  const sellers = useMemo(
    () => allUsers.filter((u) => normalizeRoleKey(u.role) === 'seller'),
    [allUsers]
  );
  const resellers = useMemo(
    () => allUsers.filter((u) => normalizeRoleKey(u.role) === 'reseller'),
    [allUsers]
  );

  const activeList = roleView === 'seller' ? sellers : resellers;
  const roleLabel = roleView === 'seller' ? 'সেলার' : 'রিসেলার';

  const getExpiryState = (u: any): 'NONE' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' => {
    if (!u.planExpiresAt) return 'NONE';
    const ts = new Date(u.planExpiresAt).getTime();
    if (Number.isNaN(ts)) return 'NONE';
    const diff = ts - Date.now();
    if (diff < 0) return 'EXPIRED';
    if (diff <= 7 * 86400000) return 'EXPIRING_SOON';
    return 'ACTIVE';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeList.filter((u) => {
      const st = String(u.accountStatus || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (planFilter !== 'ALL' && String(u.planId || '').toLowerCase() !== planFilter.toLowerCase()) {
        return false;
      }
      if (expiryFilter !== 'ALL') {
        const es = getExpiryState(u);
        if (expiryFilter !== es) return false;
      }
      if (q) {
        const store = storeByOwner.get(u.uid);
        const hay = [
          u.fullName,
          u.email,
          u.phone,
          store?.name,
          store?.slug,
          u.businessName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeList, search, statusFilter, planFilter, expiryFilter, storeByOwner]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-${roleView}s-${new Date().toISOString().slice(0, 10)}.csv`,
      ['নাম', 'ইমেইল', 'মোবাইল', 'স্টোর', 'স্লাগ', 'অবস্থা', 'প্যাকেজ', 'মেয়াদ', 'কাস্টম ডোমেইন'],
      filtered.map((u) => {
        const st = storeByOwner.get(u.uid);
        const doms: any[] = st?.customDomains || u.customDomains || [];
        return [
          u.fullName || '',
          u.email || '',
          u.phone || '',
          st?.nameBn || st?.name || '',
          st?.slug ? `/store/${st.slug}` : '',
          getHumanAccountStatusBn(u.accountStatus),
          getHumanPlanLabelBn(u.planId),
          u.planExpiresAt ? formatBnDate(u.planExpiresAt) : 'সীমাহীন / নির্ধারিত নয়',
          doms.length > 0 ? doms[0].domain : 'নেই',
        ];
      })
    );
  };

  const requestStatusChange = (u: any, nextStatus: 'APPROVED' | 'SUSPENDED') => {
    if (u.uid === currentAdminUid && nextStatus === 'SUSPENDED') return;
    const isSuspend = nextStatus === 'SUSPENDED';
    setConfirmState({
      open: true,
      title: isSuspend ? `${roleLabel} স্থগিত নিশ্চিত করুন` : `${roleLabel} চালু নিশ্চিত করুন`,
      targetName: `${u.fullName || u.email}`,
      description: isSuspend
        ? `${roleLabel} অ্যাকাউন্টটি স্থগিত করলে তাঁর স্টোরফ্রন্ট সাময়িকভাবে বন্ধ থাকবে।`
        : `${roleLabel} অ্যাকাউন্ট ও স্টোরফ্রন্ট পুনরায় চালু করা হবে।`,
      confirmLabel: isSuspend ? 'স্থগিত করুন' : 'চালু করুন',
      tone: isSuspend ? 'danger' : 'primary',
      showReason: true,
      reasonRequired: isSuspend,
      reasonLabel: isSuspend ? 'স্থগিতের কারণ' : 'মন্তব্য',
      onConfirm: async (reason) => {
        await onUpdateVendorStatus(u.uid, nextStatus, reason);
      },
    });
  };

  const activeApproved = activeList.filter(
    (u) => String(u.accountStatus || '').toUpperCase() === 'APPROVED'
  ).length;
  const activePending = activeList.filter((u) =>
    ['PENDING', 'INFO_REQUESTED'].includes(String(u.accountStatus || '').toUpperCase())
  ).length;
  const activeWithStore = activeList.filter((u) => Boolean(storeByOwner.get(u.uid)?.slug)).length;

  return (
    <div className="space-y-4" data-testid="admin-vendors-management-panel">
      {/* Segmented Role Switcher: Seller vs Reseller STRICTLY SEPARATED */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex sm:inline-flex p-1 rounded-xl bg-slate-100 w-full sm:w-auto max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => selectRoleView('seller')}
            data-testid="vendors-tab-sellers"
            className={`flex-1 sm:flex-initial h-9 px-3 sm:px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              roleView === 'seller'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            সেলার তালিকা ({sellers.length.toLocaleString('bn-BD')})
          </button>
          <button
            type="button"
            onClick={() => selectRoleView('reseller')}
            data-testid="vendors-tab-resellers"
            className={`flex-1 sm:flex-initial h-9 px-3 sm:px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              roleView === 'reseller'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            রিসেলার তালিকা ({resellers.length.toLocaleString('bn-BD')})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span>
            সক্রিয়: <strong className="text-emerald-700 tabular-nums">{activeApproved}</strong>
          </span>
          <span>
            অপেক্ষমাণ: <strong className="text-amber-700 tabular-nums">{activePending}</strong>
          </span>
          <span>
            স্টোর আছে: <strong className="text-slate-900 tabular-nums">{activeWithStore}</strong>
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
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
            placeholder={`${roleLabel}ের নাম, ইমেইল, ফোন বা স্টোর লিংক খুঁজুন...`}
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
            <option value="APPROVED">অনুমোদিত</option>
            <option value="PENDING">অপেক্ষমাণ</option>
            <option value="SUSPENDED">স্থগিত</option>
            <option value="REJECTED">বাতিল</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব প্যাকেজ</option>
            <option value="plan_free">ফ্রি প্ল্যান</option>
            <option value="plan_starter">স্টার্টার প্ল্যান</option>
            <option value="plan_pro">প্রো প্ল্যান</option>
            <option value="plan_vip">ভিআইপি প্ল্যান</option>
          </select>

          <select
            value={expiryFilter}
            onChange={(e) => {
              setExpiryFilter(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব মেয়াদ</option>
            <option value="ACTIVE">সক্রিয় মেয়াদ</option>
            <option value="EXPIRING_SOON">৭ দিনের মধ্যে শেষ</option>
            <option value="EXPIRED">মেয়াদোত্তীর্ণ</option>
          </select>
        </div>
      </div>

      {/* Table / Cards */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Users}
          title={`কোনো ${roleLabel} পাওয়া যায়নি`}
          description={
            activeList.length === 0
              ? `এখনো কোনো নিবন্ধিত ${roleLabel} নেই।`
              : 'নির্বাচিত ফিল্টার বা সার্চের সাথে কোনো ফলাফল মেলেনি।'
          }
          actionLabel={search || statusFilter !== 'ALL' || planFilter !== 'ALL' || expiryFilter !== 'ALL' ? 'ফিল্টার রিসেট করুন' : undefined}
          onAction={() => {
            setSearch('');
            setStatusFilter('ALL');
            setPlanFilter('ALL');
            setExpiryFilter('ALL');
            setPage(1);
          }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-3">মালিক ({roleLabel})</th>
                  <th className="py-3 px-3">স্টোর লিংক</th>
                  <th className="py-3 px-3">কাস্টম ডোমেইন / DNS</th>
                  <th className="py-3 px-3">প্যাকেজ</th>
                  <th className="py-3 px-3">মেয়াদ</th>
                  <th className="py-3 px-3">অবস্থা</th>
                  <th className="py-3 pl-3 pr-4 text-right">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((u) => {
                  const st = storeByOwner.get(u.uid);
                  const doms: any[] = st?.customDomains || u.customDomains || [];
                  const primaryDom = doms[0] || null;
                  const dns = primaryDom ? getHumanDomainDnsBn(primaryDom.dnsStatus || primaryDom.verificationStatus) : null;
                  const expState = getExpiryState(u);
                  const isTest = isTestRecord(u.fullName, u.email, st?.name);
                  const isSelf = u.uid === currentAdminUid;
                  const isSuspended = ['SUSPENDED', 'DISABLED', 'BLOCKED', 'REJECTED'].includes(
                    String(u.accountStatus || '').toUpperCase()
                  );
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-3 max-w-[230px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-900 truncate">
                            {u.fullName || 'নাম নেই'}
                          </span>
                          {isTest && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-700">
                              TEST
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">{u.email}</div>
                        <div className="mt-1">
                          <CopyIdButton value={u.uid} length={7} />
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {st?.slug ? (
                          <div className="space-y-0.5">
                            <div className="font-medium text-slate-900 truncate max-w-[180px]">
                              {st.nameBn || st.name}
                            </div>
                            <a
                              href={`/store/${st.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-700 hover:underline"
                            >
                              <span>/store/{st.slug}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">স্টোর তৈরি হয়নি</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {primaryDom ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-800">
                              <Globe className="w-3 h-3 text-slate-500" />
                              <span>{primaryDom.domain}</span>
                            </div>
                            <div>
                              <span
                                className={`inline-flex px-1.5 py-0.5 rounded border text-[10px] font-semibold ${dns?.classes}`}
                              >
                                DNS: {dns?.label}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">কাস্টম ডোমেইন নেই</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {onUpdateVendorPlan ? (
                          <select
                            value={u.planId || 'plan_free'}
                            onChange={(e) => onUpdateVendorPlan(u.uid, e.target.value)}
                            className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-800 cursor-pointer"
                          >
                            {(allPlans.length > 0
                              ? allPlans.filter((p) => !p.isArchived)
                              : [
                                  { id: 'plan_free' },
                                  { id: 'plan_starter' },
                                  { id: 'plan_pro' },
                                  { id: 'plan_vip' },
                                ]
                            ).map((p) => (
                              <option key={p.id} value={p.id}>
                                {getHumanPlanLabelBn(p.id)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-medium text-slate-800">
                            {getHumanPlanLabelBn(u.planId)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {u.planExpiresAt ? (
                          <div>
                            <div className="text-slate-800 font-medium">{formatBnDate(u.planExpiresAt)}</div>
                            {expState === 'EXPIRED' && (
                              <span className="text-[10px] font-semibold text-rose-600">মেয়াদোত্তীর্ণ</span>
                            )}
                            {expState === 'EXPIRING_SOON' && (
                              <span className="text-[10px] font-semibold text-amber-700">শীঘ্রই শেষ হবে</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">নির্ধারিত নয়</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-medium ${getAccountStatusClasses(
                            u.accountStatus
                          )}`}
                        >
                          {getHumanAccountStatusBn(u.accountStatus)}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenPerformance(u, st?.slug)}
                            title="পারফরম্যান্স দেখুন"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </button>
                          {isSuspended ? (
                            <button
                              type="button"
                              onClick={() => requestStatusChange(u, 'APPROVED')}
                              title="চালু করুন"
                              className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => requestStatusChange(u, 'SUSPENDED')}
                              title="স্থগিত করুন"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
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

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden divide-y divide-slate-100">
            {pageRows.map((u) => {
              const st = storeByOwner.get(u.uid);
              const doms: any[] = st?.customDomains || u.customDomains || [];
              const primaryDom = doms[0] || null;
              const dns = primaryDom ? getHumanDomainDnsBn(primaryDom.dnsStatus || primaryDom.verificationStatus) : null;
              const isTest = isTestRecord(u.fullName, u.email, st?.name);
              const isSelf = u.uid === currentAdminUid;
              const isSuspended = ['SUSPENDED', 'DISABLED', 'BLOCKED', 'REJECTED'].includes(
                String(u.accountStatus || '').toUpperCase()
              );
              return (
                <div key={u.uid} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {u.fullName || 'নাম নেই'}
                        </span>
                        {isTest && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-700">
                            TEST
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${getAccountStatusClasses(
                        u.accountStatus
                      )}`}
                    >
                      {getHumanAccountStatusBn(u.accountStatus)}
                    </span>
                  </div>

                  {st?.slug ? (
                    <a
                      href={`/store/${st.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>{st.nameBn || st.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">(/store/{st.slug})</span>
                    </a>
                  ) : (
                    <span className="block text-xs text-slate-400">স্টোর তৈরি হয়নি</span>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span>প্যাকেজ: <strong className="text-slate-900">{getHumanPlanLabelBn(u.planId)}</strong></span>
                    {u.planExpiresAt && <span>মেয়াদ: {formatBnDate(u.planExpiresAt)}</span>}
                    {primaryDom ? (
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${dns?.classes}`}>
                        {primaryDom.domain} · DNS: {dns?.label}
                      </span>
                    ) : (
                      <span className="text-slate-400">কাস্টম ডোমেইন নেই</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenPerformance(u, st?.slug)}
                      className="flex-1 h-8 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      পারফরম্যান্স
                    </button>
                    {isSuspended ? (
                      <button
                        type="button"
                        onClick={() => requestStatusChange(u, 'APPROVED')}
                        className="flex-1 h-8 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        চালু করুন
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => requestStatusChange(u, 'SUSPENDED')}
                        className="flex-1 h-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-35 text-xs font-semibold cursor-pointer"
                      >
                        স্থগিত করুন
                      </button>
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

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
