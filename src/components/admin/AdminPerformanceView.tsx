import React, { useMemo, useState } from 'react';
import { BarChart3, Download, ExternalLink, Search, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBnMoney, getHumanPlanLabelBn } from './adminNavConfig';
import {
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  isTestRecord,
  normalizeRoleKey,
} from './adminSharedUi';

interface AdminPerformanceViewProps {
  data: any;
  onOpenVendorDetail: (vendor: any, storeSlug?: string | null) => void;
}

const PAGE_SIZE = 15;

export const AdminPerformanceView: React.FC<AdminPerformanceViewProps> = ({
  data,
  onOpenVendorDetail,
}) => {
  const [roleView, setRoleView] = useState<'reseller' | 'seller'>('reseller');
  const [range, setRange] = useState<'7D' | '30D' | '90D' | 'ALL'>('ALL');
  const [excludeTestOrders, setExcludeTestOrders] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const allUsers: any[] = data?.users || [];
  const allStores: any[] = data?.stores || [];
  const allOrders: any[] = data?.orders || [];

  const storeByOwner = useMemo(() => {
    const map = new Map<string, any>();
    for (const s of allStores) {
      if (!map.has(s.ownerUid)) map.set(s.ownerUid, s);
    }
    return map;
  }, [allStores]);

  const cutoffMs = useMemo(() => {
    if (range === 'ALL') return 0;
    const days = range === '7D' ? 7 : range === '30D' ? 30 : 90;
    return Date.now() - days * 86400000;
  }, [range]);

  const rows = useMemo(() => {
    const vendors = allUsers.filter((u) => normalizeRoleKey(u.role) === roleView);
    return vendors
      .map((u) => {
        const st = storeByOwner.get(u.uid);
        const vendorOrders = allOrders.filter((o) => {
          if (excludeTestOrders && o.isTestOrder) return false;
          if (cutoffMs > 0) {
            const ts = o.createdAt ? new Date(o.createdAt).getTime() : 0;
            if (ts < cutoffMs) return false;
          }
          if (roleView === 'seller') {
            return (
              o.sellerUid === u.uid ||
              o.fulfillmentOwnerUid === u.uid ||
              (st?.id && o.storeId === st.id)
            );
          }
          return o.resellerUid === u.uid || (st?.id && o.storeId === st.id);
        });

        const totalOrders = vendorOrders.length;
        const delivered = vendorOrders.filter(
          (o) => String(o.orderStatus || '').toUpperCase() === 'DELIVERED'
        );
        const cancelled = vendorOrders.filter((o) =>
          ['CANCELLED', 'CANCELED', 'RETURNED', 'RETURN_REQUESTED'].includes(
            String(o.orderStatus || '').toUpperCase()
          )
        );
        const deliveredRevenue = delivered.reduce(
          (sum, o) => sum + Number(o.totalAmountBdt || 0),
          0
        );
        const aov = delivered.length > 0 ? Math.round(deliveredRevenue / delivered.length) : 0;
        const completionRate =
          totalOrders > 0 ? Math.round((delivered.length / totalOrders) * 100) : 0;

        return {
          uid: u.uid,
          fullName: u.fullName || u.email,
          email: u.email,
          planId: u.planId,
          accountStatus: u.accountStatus,
          storeName: st?.nameBn || st?.name || null,
          storeSlug: st?.slug || null,
          totalOrders,
          deliveredOrders: delivered.length,
          cancelledOrders: cancelled.length,
          deliveredRevenue,
          aov,
          completionRate,
          isTest: isTestRecord(u.fullName, u.email, st?.name),
          rawUser: u,
        };
      })
      .sort((a, b) => {
        if (b.deliveredRevenue !== a.deliveredRevenue) return b.deliveredRevenue - a.deliveredRevenue;
        if (b.deliveredOrders !== a.deliveredOrders) return b.deliveredOrders - a.deliveredOrders;
        return b.totalOrders - a.totalOrders;
      });
  }, [allUsers, allOrders, storeByOwner, roleView, excludeTestOrders, cutoffMs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.fullName, r.email, r.storeName, r.storeSlug].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const chartData = useMemo(
    () =>
      filtered
        .filter((r) => r.deliveredRevenue > 0)
        .slice(0, 7)
        .map((r) => ({
          name: (r.storeName || r.fullName).slice(0, 16),
          revenue: r.deliveredRevenue,
        })),
    [filtered]
  );

  const totalDeliveredOrders = filtered.reduce((sum, r) => sum + r.deliveredOrders, 0);
  const totalDeliveredRevenue = filtered.reduce((sum, r) => sum + r.deliveredRevenue, 0);

  const roleLabel = roleView === 'seller' ? 'সেলার' : 'রিসেলার';

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-${roleView}-performance-${new Date().toISOString().slice(0, 10)}.csv`,
      ['নাম', 'স্টোর', 'মোট অর্ডার', 'ডেলিভার্ড অর্ডার', 'বাতিল/ফেরত', 'ডেলিভার্ড বিক্রি', 'গড় অর্ডার', 'পূরণ হার (%)'],
      filtered.map((r) => [
        r.fullName,
        r.storeName || '—',
        r.totalOrders,
        r.deliveredOrders,
        r.cancelledOrders,
        r.deliveredRevenue,
        r.aov,
        r.totalOrders > 0 ? r.completionRate : 0,
      ])
    );
  };

  return (
    <div className="space-y-5" data-testid="admin-performance-panel">
      {/* Top Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setRoleView('reseller');
              setPage(1);
            }}
            className={`flex-1 sm:flex-initial h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              roleView === 'reseller' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            রিসেলার পারফরম্যান্স
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleView('seller');
              setPage(1);
            }}
            className={`flex-1 sm:flex-initial h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              roleView === 'seller' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            সেলার পারফরম্যান্স
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => {
              setRange(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব সময়</option>
            <option value="7D">গত ৭ দিন</option>
            <option value="30D">গত ৩০ দিন</option>
            <option value="90D">গত ৯০ দিন</option>
          </select>

          <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={excludeTestOrders}
              onChange={(e) => setExcludeTestOrders(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>টেস্ট অর্ডার বাদ দিন</span>
          </label>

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

      {/* Honest Delivered Summary + Real Chart (only when data > 0) */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-700" />
              <span>বাস্তব ডেলিভার্ড অর্ডারভিত্তিক পারফরম্যান্স</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              অর্ডার না থাকলে নিরপেক্ষ “এখনো অর্ডার নেই” দেখানো হয় — কখনো নেতিবাচক লাল সতর্কতা নয়
            </p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <div className="text-[11px] text-slate-500">ডেলিভার্ড অর্ডার</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {totalDeliveredOrders.toLocaleString('bn-BD')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">মোট ডেলিভার্ড বিক্রি</div>
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {formatBnMoney(totalDeliveredRevenue)}
              </div>
            </div>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            নির্বাচিত সময়ে কোনো {roleLabel}-এর ডেলিভার্ড বিক্রি এখনো নেই।
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="perfBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.65} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  formatter={(val: any) => [formatBnMoney(val), 'ডেলিভার্ড বিক্রি']}
                  contentStyle={{
                    borderRadius: '14px',
                    backgroundColor: 'rgba(8, 15, 34, 0.9)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="url(#perfBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={44} animationDuration={850} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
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
          placeholder={`${roleLabel} বা স্টোরের নাম দিয়ে খুঁজুন...`}
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
        />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={BarChart3}
          title={`কোনো ${roleLabel} পাওয়া যায়নি`}
          description="নির্বাচিত সার্চের সাথে কোনো রেকর্ড মেলেনি।"
          actionLabel={search ? 'সার্চ মুছুন' : undefined}
          onAction={() => setSearch('')}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-3">{roleLabel} ও স্টোর</th>
                  <th className="py-3 px-3 text-right">মোট অর্ডার</th>
                  <th className="py-3 px-3 text-right">ডেলিভার্ড</th>
                  <th className="py-3 px-3 text-right">বাতিল/ফেরত</th>
                  <th className="py-3 px-3 text-right">ডেলিভার্ড বিক্রি</th>
                  <th className="py-3 px-3 text-right">গড় অর্ডার</th>
                  <th className="py-3 px-3 text-center">মূল্যায়ন</th>
                  <th className="py-3 pl-3 pr-4 text-right">রিপোর্ট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((r) => {
                  const statusBadge =
                    r.totalOrders === 0
                      ? { label: 'এখনো অর্ডার নেই', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
                      : r.deliveredOrders === 0
                        ? { label: 'প্রক্রিয়াধীন', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                        : r.completionRate >= 70
                          ? { label: `ভালো (${r.completionRate}%)`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                          : { label: `স্বাভাবিক (${r.completionRate}%)`, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
                  return (
                    <tr key={r.uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-900">{r.fullName}</span>
                          {r.isTest && (
                            <span className="px-1 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-mono font-bold text-slate-700">
                              TEST
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span>{r.storeName || getHumanPlanLabelBn(r.planId)}</span>
                          {r.storeSlug && (
                            <a
                              href={`/store/${r.storeSlug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 hover:underline inline-flex items-center gap-0.5 font-mono"
                            >
                              /store/{r.storeSlug}
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                        {r.totalOrders.toLocaleString('bn-BD')}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-slate-900">
                        {r.deliveredOrders.toLocaleString('bn-BD')}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-600">
                        {r.cancelledOrders.toLocaleString('bn-BD')}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-slate-900">
                        {formatBnMoney(r.deliveredRevenue)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                        {r.deliveredOrders > 0 ? formatBnMoney(r.aov) : '—'}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-medium ${statusBadge.cls}`}>
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenVendorDetail(r.rawUser, r.storeSlug)}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                        >
                          বিস্তারিত
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {pageRows.map((r) => {
              const statusBadge =
                r.totalOrders === 0
                  ? { label: 'এখনো অর্ডার নেই', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
                  : r.deliveredOrders === 0
                    ? { label: 'প্রক্রিয়াধীন', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                    : r.completionRate >= 70
                      ? { label: `ভালো (${r.completionRate}%)`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                      : { label: `স্বাভাবিক (${r.completionRate}%)`, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
              return (
                <div key={r.uid} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{r.fullName}</div>
                      <div className="text-xs text-slate-500 truncate">{r.storeName || r.email}</div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                    <div className="p-2 rounded-lg bg-slate-50">
                      <div className="text-[10px] text-slate-500">অর্ডার</div>
                      <div className="font-bold text-slate-900 tabular-nums">{r.totalOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50">
                      <div className="text-[10px] text-slate-500">ডেলিভার্ড</div>
                      <div className="font-bold text-slate-900 tabular-nums">{r.deliveredOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50">
                      <div className="text-[10px] text-slate-500">বিক্রি</div>
                      <div className="font-bold text-slate-900 tabular-nums">{formatBnMoney(r.deliveredRevenue)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenVendorDetail(r.rawUser, r.storeSlug)}
                    className="w-full h-8 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    বিস্তারিত রিপোর্ট
                  </button>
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
    </div>
  );
};
