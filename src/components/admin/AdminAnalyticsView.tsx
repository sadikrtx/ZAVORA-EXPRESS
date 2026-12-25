import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Users } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { formatBnMoney, getHumanOrderStatusBn } from './adminNavConfig';
import { AnimatedCounter } from './adminSharedUi';

type DateRangeKey = '7D' | '30D' | '90D' | 'ALL';

interface AdminAnalyticsViewProps {
  data: any;
}

function downloadBanglaCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvBody = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function isDeliveredStatus(status: string | null | undefined): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'DELIVERED' || s === 'COMPLETED';
}

function isCancelledStatus(status: string | null | undefined): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'CANCELLED' || s === 'CANCELED';
}

function isRefundedStatus(status: string | null | undefined): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'RETURNED' || s === 'REFUNDED';
}

export const AdminAnalyticsView: React.FC<AdminAnalyticsViewProps> = ({ data }) => {
  const [range, setRange] = useState<DateRangeKey>('30D');

  const allOrders: any[] = Array.isArray(data?.orders) ? data.orders : [];
  const allUsers: any[] = Array.isArray(data?.users) ? data.users : [];

  const cutoffMs = useMemo(() => {
    if (range === 'ALL') return 0;
    const days = range === '7D' ? 7 : range === '30D' ? 30 : 90;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [range]);

  const filteredOrders = useMemo(() => {
    if (cutoffMs === 0) return allOrders;
    return allOrders.filter((o) => {
      const ts = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      return ts >= cutoffMs;
    });
  }, [allOrders, cutoffMs]);

  const filteredUsers = useMemo(() => {
    if (cutoffMs === 0) return allUsers;
    return allUsers.filter((u) => {
      const ts = u.createdAt ? new Date(u.createdAt).getTime() : 0;
      return ts >= cutoffMs;
    });
  }, [allUsers, cutoffMs]);

  const kpi = useMemo(() => {
    const grossOrders = filteredOrders.length;
    const deliveredOrders = filteredOrders.filter((o) => isDeliveredStatus(o.orderStatus));
    const cancelledOrders = filteredOrders.filter((o) => isCancelledStatus(o.orderStatus));
    const refundedOrders = filteredOrders.filter((o) => isRefundedStatus(o.orderStatus));

    const grossOrderValueBdt = filteredOrders
      .filter((o) => !isCancelledStatus(o.orderStatus))
      .reduce((sum, o) => sum + Number(o.totalAmountBdt || 0), 0);
    const deliveredRevenueBdt = deliveredOrders.reduce(
      (sum, o) => sum + Number(o.totalAmountBdt || 0),
      0
    );
    const refundedBdt = refundedOrders.reduce((sum, o) => sum + Number(o.totalAmountBdt || 0), 0);

    const newSellers = filteredUsers.filter((u) => String(u.role || '').toUpperCase() === 'SELLER').length;
    const newResellers = filteredUsers.filter((u) => String(u.role || '').toUpperCase() === 'RESELLER').length;
    const newCustomers = filteredUsers.filter((u) => String(u.role || '').toUpperCase() === 'CUSTOMER').length;

    return {
      grossOrders,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      grossOrderValueBdt,
      deliveredRevenueBdt,
      refundedBdt,
      netDeliveredBdt: Math.max(0, deliveredRevenueBdt - refundedBdt),
      newSellers,
      newResellers,
      newCustomers,
    };
  }, [filteredOrders, filteredUsers]);

  const bucketDays = range === '7D' ? 7 : range === '30D' ? 30 : range === '90D' ? 90 : 30;

  const ordersChartData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const buckets: Array<{ key: string; label: string; orders: number; revenue: number }> = [];
    for (let i = bucketDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      buckets.push({
        key,
        label: d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' }),
        orders: 0,
        revenue: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const o of filteredOrders) {
      if (!o.createdAt || isCancelledStatus(o.orderStatus)) continue;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const b = map.get(key);
      if (b) {
        b.orders += 1;
        b.revenue += Number(o.totalAmountBdt || 0);
      }
    }
    return buckets;
  }, [bucketDays, filteredOrders]);

  const usersChartData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const buckets: Array<{
      key: string;
      label: string;
      সেলার: number;
      রিসেলার: number;
      কাস্টমার: number;
    }> = [];
    for (let i = bucketDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      buckets.push({
        key,
        label: d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' }),
        সেলার: 0,
        রিসেলার: 0,
        কাস্টমার: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const u of filteredUsers) {
      if (!u.createdAt) continue;
      const d = new Date(u.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const b = map.get(key);
      if (!b) continue;
      const r = String(u.role || '').toUpperCase();
      if (r === 'SELLER') b.সেলার += 1;
      else if (r === 'RESELLER') b.রিসেলার += 1;
      else if (r === 'CUSTOMER') b.কাস্টমার += 1;
    }
    return buckets;
  }, [bucketDays, filteredUsers]);

  const hasOrdersChart = ordersChartData.some((d) => d.orders > 0 || d.revenue > 0);
  const hasUsersChart = usersChartData.some((d) => d.সেলার > 0 || d.রিসেলার > 0 || d.কাস্টমার > 0);

  const rangeOptions: Array<{ key: DateRangeKey; labelBn: string }> = [
    { key: '7D', labelBn: '৭ দিন' },
    { key: '30D', labelBn: '৩০ দিন' },
    { key: '90D', labelBn: '৯০ দিন' },
    { key: 'ALL', labelBn: 'সব সময়' },
  ];

  const handleExportOrdersCsv = () => {
    downloadBanglaCsv(
      `zavora-orders-${range.toLowerCase()}.csv`,
      ['অর্ডার নম্বর', 'গ্রাহকের নাম', 'মোবাইল', 'অবস্থা', 'মোট টাকা', 'তারিখ'],
      filteredOrders.map((o) => [
        o.orderNumber || o.id,
        o.customerName || '',
        o.customerPhone || '',
        getHumanOrderStatusBn(o.orderStatus),
        Number(o.totalAmountBdt || 0),
        o.createdAt ? new Date(o.createdAt).toLocaleDateString('bn-BD') : '',
      ])
    );
  };

  const handleExportUsersCsv = () => {
    downloadBanglaCsv(
      `zavora-users-${range.toLowerCase()}.csv`,
      ['নাম', 'ইমেইল', 'মোবাইল', 'ভূমিকা', 'অবস্থা', 'যোগদানের তারিখ'],
      filteredUsers.map((u) => {
        const r = String(u.role || '').toUpperCase();
        const roleBn =
          r === 'SELLER' ? 'সেলার' : r === 'RESELLER' ? 'রিসেলার' : r === 'CUSTOMER' ? 'কাস্টমার' : 'স্টাফ';
        return [
          u.fullName || '',
          u.email || '',
          u.phone || '',
          roleBn,
          u.accountStatus === 'APPROVED' ? 'সক্রিয়' : u.accountStatus === 'PENDING' ? 'অপেক্ষমাণ' : 'বন্ধ',
          u.createdAt ? new Date(u.createdAt).toLocaleDateString('bn-BD') : '',
        ];
      })
    );
  };

  const handleExportSummaryCsv = () => {
    downloadBanglaCsv(
      `zavora-analytics-summary-${range.toLowerCase()}.csv`,
      ['সূচক', 'মান'],
      [
        ['মোট অর্ডার', kpi.grossOrders],
        ['ডেলিভার্ড অর্ডার', kpi.deliveredCount],
        ['বাতিল অর্ডার', kpi.cancelledCount],
        ['মোট অর্ডার মূল্য (টাকা)', kpi.grossOrderValueBdt],
        ['ডেলিভার্ড বিক্রি (টাকা)', kpi.deliveredRevenueBdt],
        ['রিফান্ড (টাকা)', kpi.refundedBdt],
        ['নিট বিক্রি (টাকা)', kpi.netDeliveredBdt],
        ['নতুন সেলার', kpi.newSellers],
        ['নতুন রিসেলার', kpi.newResellers],
        ['নতুন কাস্টমার', kpi.newCustomers],
      ]
    );
  };

  return (
    <div className="space-y-6" data-testid="admin-analytics-panel">
      {/* Toolbar: Date Range & Bangla CSV Export */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {rangeOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                range === opt.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.labelBn}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSummaryCsv}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>সারসংক্ষেপ CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportOrdersCsv}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>অর্ডার CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportUsersCsv}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ব্যবহারকারী CSV</span>
          </button>
        </div>
      </div>

      {/* Gradient Fintech KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 zavora-glass-stagger">
        <div className="zavora-glass-card zavora-glass-card-hover p-4 sm:p-5">
          <div className="text-[11px] font-medium text-slate-300">মোট অর্ডার মূল্য</div>
          <div className="text-2xl font-extrabold mt-1 zavora-kpi-num">
            <AnimatedCounter value={kpi.grossOrderValueBdt} formatter={(n) => formatBnMoney(n)} />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">বাতিল অর্ডার বাদে</div>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4 sm:p-5">
          <div className="text-[11px] font-medium text-slate-300">নিট ডেলিভার্ড বিক্রি</div>
          <div className="text-2xl font-extrabold mt-1 zavora-kpi-num-emerald">
            <AnimatedCounter value={kpi.netDeliveredBdt} formatter={(n) => formatBnMoney(n)} />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">রিফান্ড বাদে বাস্তব আয়</div>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4 sm:p-5">
          <div className="text-[11px] font-medium text-slate-300">ডেলিভার্ড অর্ডার</div>
          <div className="text-2xl font-extrabold mt-1 zavora-kpi-num-violet">
            <AnimatedCounter value={kpi.deliveredCount} />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">মোট {kpi.grossOrders}টির মধ্যে</div>
        </div>
        <div className="zavora-glass-card zavora-glass-card-hover p-4 sm:p-5">
          <div className="text-[11px] font-medium text-slate-300">নতুন নিবন্ধন</div>
          <div className="text-2xl font-extrabold mt-1 zavora-kpi-num-amber">
            <AnimatedCounter value={kpi.newSellers + kpi.newResellers + kpi.newCustomers} />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            সেলার {kpi.newSellers} · রিসেলার {kpi.newResellers} · ক্রেতা {kpi.newCustomers}
          </div>
        </div>
      </div>

      {/* KPI Table (clean hairline rows, honest numbers, zero fake growth %) */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">মূল সূচক সারণি</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            নির্বাচিত সময়ের বাস্তব ডাটাবেস হিসাব — কোনো অনুমান বা কৃত্রিম শতাংশ নেই
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="text-left px-5 py-2.5 font-semibold">সূচক</th>
                <th className="text-left px-4 py-2.5 font-semibold">ব্যাখ্যা</th>
                <th className="text-right px-5 py-2.5 font-semibold">মান</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">মোট অর্ডার</td>
                <td className="px-4 py-3 text-slate-500">সকল অবস্থার অর্ডার</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.grossOrders.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">ডেলিভার্ড অর্ডার</td>
                <td className="px-4 py-3 text-slate-500">সফলভাবে সম্পন্ন অর্ডার</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.deliveredCount.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">বাতিল অর্ডার</td>
                <td className="px-4 py-3 text-slate-500">বাতিল হওয়া অর্ডারের সংখ্যা</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.cancelledCount.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">মোট অর্ডার মূল্য</td>
                <td className="px-4 py-3 text-slate-500">বাতিল অর্ডার বাদে মোট মূল্য</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {formatBnMoney(kpi.grossOrderValueBdt)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">ডেলিভার্ড বিক্রি</td>
                <td className="px-4 py-3 text-slate-500">ডেলিভারি সম্পন্ন হওয়া বিক্রি</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {formatBnMoney(kpi.deliveredRevenueBdt)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">রিফান্ড ও ফেরত</td>
                <td className="px-4 py-3 text-slate-500">ফেরত বা রিফান্ডকৃত অর্থ</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {formatBnMoney(kpi.refundedBdt)}
                </td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-5 py-3 font-bold text-slate-900">নিট বিক্রি</td>
                <td className="px-4 py-3 text-slate-600">ডেলিভার্ড বিক্রি থেকে রিফান্ড বাদে</td>
                <td className="px-5 py-3 text-right tabular-nums font-bold text-slate-900">
                  {formatBnMoney(kpi.netDeliveredBdt)}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">নতুন সেলার</td>
                <td className="px-4 py-3 text-slate-500">রিসেলার থেকে আলাদাভাবে গণনাকৃত</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.newSellers.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">নতুন রিসেলার</td>
                <td className="px-4 py-3 text-slate-500">সেলার থেকে আলাদাভাবে গণনাকৃত</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.newResellers.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">নতুন কাস্টমার</td>
                <td className="px-4 py-3 text-slate-500">নিবন্ধিত সাধারণ ক্রেতা</td>
                <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">
                  {kpi.newCustomers.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Real Data Charts (Only rendered when data > 0, else clean Bangla empty state) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">দৈনিক অর্ডার ও বিক্রি</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              নির্বাচিত সময়ের বাস্তব অর্ডারের আয়
            </p>
          </div>
          {hasOrdersChart ? (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersChartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsRevBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.55} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#cbd5e1' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{
                      backgroundColor: 'rgba(8, 15, 34, 0.9)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      borderRadius: '14px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                    formatter={(value: any, name: any) =>
                      name === 'revenue'
                        ? [formatBnMoney(value), 'বিক্রি']
                        : [String(value), 'অর্ডার']
                    }
                  />
                  <Bar dataKey="revenue" fill="url(#analyticsRevBarGrad)" radius={[8, 8, 2, 2]} animationDuration={850} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-center px-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 space-y-2">
              <BarChart3 className="w-6 h-6 text-slate-400" />
              <div className="text-sm font-semibold text-slate-800">কোনো অর্ডার ডেটা নেই</div>
              <p className="text-xs text-slate-500">
                এই সময়কালে কোনো অর্ডার নথিভুক্ত না থাকায় লেখচিত্র দেখানো হয়নি।
              </p>
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">নতুন ব্যবহারকারী যোগদান</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              সেলার, রিসেলার ও কাস্টমার আলাদাভাবে দেখানো হয়েছে
            </p>
          </div>
          {hasUsersChart ? (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usersChartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{
                      backgroundColor: 'rgba(8, 15, 34, 0.9)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      borderRadius: '14px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                  <Bar dataKey="সেলার" stackId="u" fill="#34d399" animationDuration={750} />
                  <Bar dataKey="রিসেলার" stackId="u" fill="#38bdf8" animationDuration={850} />
                  <Bar dataKey="কাস্টমার" stackId="u" fill="#a78bfa" radius={[8, 8, 0, 0]} animationDuration={950} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-center px-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 space-y-2">
              <Users className="w-6 h-6 text-slate-400" />
              <div className="text-sm font-semibold text-slate-800">কোনো নতুন ব্যবহারকারী নেই</div>
              <p className="text-xs text-slate-500">
                এই সময়কালে নতুন নিবন্ধন হলে লেখচিত্র স্বয়ংক্রিয়ভাবে আপডেট হবে।
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
