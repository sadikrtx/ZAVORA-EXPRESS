import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Eye,
  Mail,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Users,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatBnDate, formatBnMoney, getHumanPlanLabelBn } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  CopyIdButton,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
  getAccountStatusClasses,
  getHumanAccountStatusBn,
  getHumanRoleLabelBn,
  isTestRecord,
  normalizeRoleKey,
} from './adminSharedUi';

interface AdminUsersViewProps {
  data: any;
  currentAdminUid: string;
  onUpdateUserStatus: (uid: string, accountStatus: string, reason?: string) => Promise<void>;
}

const ROLE_COLORS: Record<string, string> = {
  customer: '#38BDF8',
  reseller: '#A78BFA',
  seller: '#FBBF24',
  admin: '#34D399',
};

const PAGE_SIZE = 15;

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({
  data,
  currentAdminUid,
  onUpdateUserStatus,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'customer' | 'seller' | 'reseller' | 'admin'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | '7D' | '30D'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [detailUser, setDetailUser] = useState<any | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const allUsers: any[] = data?.users || [];

  const roleSummary = useMemo(() => {
    const counts = { customer: 0, seller: 0, reseller: 0, admin: 0 };
    for (const u of allUsers) {
      const k = normalizeRoleKey(u.role) as keyof typeof counts;
      if (k in counts) counts[k] += 1;
      else counts.customer += 1;
    }
    return counts;
  }, [allUsers]);

  const pieData = useMemo(
    () =>
      [
        { key: 'customer', name: 'কাস্টমার', value: roleSummary.customer },
        { key: 'reseller', name: 'রিসেলার', value: roleSummary.reseller },
        { key: 'seller', name: 'সেলার', value: roleSummary.seller },
        { key: 'admin', name: 'স্টাফ ও অ্যাডমিন', value: roleSummary.admin },
      ].filter((item) => item.value > 0),
    [roleSummary]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const cutoff =
      dateRange === 'TODAY'
        ? startToday
        : dateRange === '7D'
          ? now.getTime() - 7 * 86400000
          : dateRange === '30D'
            ? now.getTime() - 30 * 86400000
            : 0;

    return allUsers.filter((u) => {
      const rk = normalizeRoleKey(u.role);
      if (roleFilter !== 'ALL' && rk !== roleFilter) return false;
      const st = String(u.accountStatus || '').toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (cutoff > 0) {
        const ts = u.createdAt ? new Date(u.createdAt).getTime() : 0;
        if (ts < cutoff) return false;
      }
      if (q) {
        const hay = [u.fullName, u.email, u.phone, u.uid, u.storeName, u.storeSlug]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allUsers, search, roleFilter, statusFilter, dateRange]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectablePageUids = pageRows
    .filter((u) => u.uid !== currentAdminUid)
    .map((u) => u.uid as string);
  const allPageSelected =
    selectablePageUids.length > 0 && selectablePageUids.every((id) => selectedUids.includes(id));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedUids((prev) => prev.filter((id) => !selectablePageUids.includes(id)));
    } else {
      setSelectedUids((prev) => Array.from(new Set([...prev, ...selectablePageUids])));
    }
  };

  const toggleRow = (uid: string) => {
    if (uid === currentAdminUid) return;
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setDateRange('ALL');
    setPage(1);
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['নাম', 'ইমেইল', 'মোবাইল', 'ভূমিকা', 'অবস্থা', 'ইমেইল যাচাইকৃত', 'ফোন যাচাইকৃত', 'অর্ডার', 'মোট লেনদেন', 'যোগদান'],
      filtered.map((u) => [
        u.fullName || '',
        u.email || '',
        u.phone || '',
        getHumanRoleLabelBn(u.role),
        getHumanAccountStatusBn(u.accountStatus),
        u.emailVerified ? 'হ্যাঁ' : 'না',
        u.phoneVerified ? 'হ্যাঁ' : 'না',
        u.ordersCount || 0,
        u.totalSpentBdt || 0,
        formatBnDate(u.createdAt),
      ])
    );
  };

  const requestStatusChange = (u: any, nextStatus: 'SUSPENDED' | 'APPROVED') => {
    if (u.uid === currentAdminUid && nextStatus === 'SUSPENDED') return;
    const isSuspend = nextStatus === 'SUSPENDED';
    setConfirmState({
      open: true,
      title: isSuspend ? 'অ্যাকাউন্ট স্থগিত নিশ্চিত করুন' : 'অ্যাকাউন্ট চালু নিশ্চিত করুন',
      targetName: `${u.fullName || u.email} (${getHumanRoleLabelBn(u.role)})`,
      description: isSuspend
        ? 'এই ব্যবহারকারীর অ্যাকাউন্ট স্থগিত করলে তিনি লগইন বা কার্যক্রম চালাতে পারবেন না এবং তাঁর স্টোর থাকলে তা হাইড হবে।'
        : 'এই ব্যবহারকারীর অ্যাকাউন্ট পুনরায় সক্রিয় করা হবে।',
      confirmLabel: isSuspend ? 'স্থগিত করুন' : 'চালু করুন',
      tone: isSuspend ? 'danger' : 'primary',
      showReason: true,
      reasonRequired: isSuspend,
      reasonLabel: isSuspend ? 'স্থগিত করার কারণ' : 'মন্তব্য',
      onConfirm: async (reason) => {
        await onUpdateUserStatus(u.uid, nextStatus, reason);
        if (detailUser?.uid === u.uid) {
          setDetailUser({ ...detailUser, accountStatus: nextStatus });
        }
      },
    });
  };

  const requestBulkAction = (nextStatus: 'SUSPENDED' | 'APPROVED') => {
    const safeTargets = selectedUids.filter((id) => id !== currentAdminUid);
    if (safeTargets.length === 0) return;
    const isSuspend = nextStatus === 'SUSPENDED';
    setConfirmState({
      open: true,
      title: isSuspend ? 'একাধিক অ্যাকাউন্ট স্থগিত' : 'একাধিক অ্যাকাউন্ট চালু',
      targetName: `${safeTargets.length}টি নির্বাচিত অ্যাকাউন্ট`,
      description: isSuspend
        ? 'নির্বাচিত অ্যাকাউন্টগুলো স্থগিত করা হবে (আপনার নিজের অ্যাকাউন্ট কখনো অন্তর্ভুক্ত হবে না)।'
        : 'নির্বাচিত অ্যাকাউন্টগুলো অনুমোদিত/সক্রিয় করা হবে।',
      confirmLabel: isSuspend ? 'সব স্থগিত করুন' : 'সব চালু করুন',
      tone: isSuspend ? 'danger' : 'primary',
      showReason: true,
      reasonRequired: isSuspend,
      onConfirm: async (reason) => {
        for (const uid of safeTargets) {
          await onUpdateUserStatus(uid, nextStatus, reason);
        }
        setSelectedUids([]);
      },
    });
  };

  return (
    <div className="space-y-5" data-testid="admin-user-management-panel">
      {/* Compact Role Distribution Header + Accurate Real Pie Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <span>ভূমিকা অনুযায়ী নিবন্ধিত ব্যবহারকারী</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                সেলার, রিসেলার, কাস্টমার এবং স্টাফ আলাদাভাবে গণনা করা হয়েছে
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV এক্সপোর্ট</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {[
              { key: 'customer' as const, label: 'কাস্টমার', count: roleSummary.customer, color: 'bg-blue-600' },
              { key: 'reseller' as const, label: 'রিসেলার', count: roleSummary.reseller, color: 'bg-violet-600' },
              { key: 'seller' as const, label: 'সেলার', count: roleSummary.seller, color: 'bg-amber-600' },
              { key: 'admin' as const, label: 'স্টাফ ও অ্যাডমিন', count: roleSummary.admin, color: 'bg-slate-900' },
            ].map((item) => {
              const active = roleFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setRoleFilter(active ? 'ALL' : item.key);
                    setPage(1);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <span className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span>{item.label}</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                    {item.count.toLocaleString('bn-BD')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-5">
          {pieData.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-slate-400">
              এখনো কোনো নিবন্ধিত ব্যবহারকারী নেই
            </div>
          ) : (
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={34}
                    outerRadius={56}
                    paddingAngle={3}
                    stroke="rgba(255,255,255,0.12)"
                    animationDuration={800}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={ROLE_COLORS[entry.key] || '#64748B'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [`${Number(value).toLocaleString('bn-BD')} জন`, name]}
                    contentStyle={{
                      borderRadius: '14px',
                      backgroundColor: 'rgba(8, 15, 34, 0.9)',
                      border: '1px solid rgba(255,255,255,0.18)',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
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
            placeholder="নাম, ইমেইল, মোবাইল বা স্টোরের নাম দিয়ে খুঁজুন..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব ভূমিকা</option>
            <option value="customer">কাস্টমার</option>
            <option value="seller">সেলার</option>
            <option value="reseller">রিসেলার</option>
            <option value="admin">স্টাফ ও অ্যাডমিন</option>
          </select>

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
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as any);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">সব সময়</option>
            <option value="TODAY">আজ</option>
            <option value="7D">গত ৭ দিন</option>
            <option value="30D">গত ৩০ দিন</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedUids.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium">{selectedUids.length} জন ব্যবহারকারী নির্বাচিত</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => requestBulkAction('APPROVED')}
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              অনুমোদন করুন
            </button>
            <button
              type="button"
              onClick={() => requestBulkAction('SUSPENDED')}
              className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
            >
              স্থগিত করুন
            </button>
            <button
              type="button"
              onClick={() => setSelectedUids([])}
              className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {/* Results: Desktop Table + Mobile Cards */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Users}
          title="কোনো ব্যবহারকারী পাওয়া যায়নি"
          description="আপনার সার্চ বা ফিল্টারের সাথে কোনো অ্যাকাউন্ট মেলেনি।"
          actionLabel="ফিল্টার রিসেট করুন"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAll}
                      aria-label="সব নির্বাচন করুন"
                      className="rounded border-slate-300 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">ব্যবহারকারী</th>
                  <th className="py-3 px-3">আইডি</th>
                  <th className="py-3 px-3">ভূমিকা</th>
                  <th className="py-3 px-3">যাচাই</th>
                  <th className="py-3 px-3">অবস্থা</th>
                  <th className="py-3 px-3 text-right">অর্ডার</th>
                  <th className="py-3 px-3">যোগদান</th>
                  <th className="py-3 pl-3 pr-4 text-right">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((u) => {
                  const isSelf = u.uid === currentAdminUid;
                  const isTest = isTestRecord(u.fullName, u.email);
                  const trulyVerified = Boolean(u.emailVerified || u.phoneVerified);
                  const isSuspended = ['SUSPENDED', 'DISABLED', 'BLOCKED', 'REJECTED'].includes(
                    String(u.accountStatus || '').toUpperCase()
                  );
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          disabled={isSelf}
                          checked={selectedUids.includes(u.uid)}
                          onChange={() => toggleRow(u.uid)}
                          aria-label={`${u.fullName} নির্বাচন`}
                          className="rounded border-slate-300 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-900 truncate">
                            {u.fullName || 'নাম নেই'}
                          </span>
                          {isTest && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-700">
                              TEST
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                              আপনি
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <CopyIdButton value={u.uid} length={7} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-medium text-slate-800">{getHumanRoleLabelBn(u.role)}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {trulyVerified ? (
                          <span
                            title={[
                              u.emailVerified ? 'ইমেইল যাচাইকৃত' : null,
                              u.phoneVerified ? 'মোবাইল যাচাইকৃত' : null,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>যাচাইকৃত</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">যাচাই বাকি</span>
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
                      <td className="py-3 px-3 text-right tabular-nums font-medium text-slate-700">
                        {Number(u.ordersCount || 0).toLocaleString('bn-BD')}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                        {formatBnDate(u.createdAt)}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailUser(u)}
                            title="বিস্তারিত দেখুন"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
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
                              title={isSelf ? 'নিজের অ্যাকাউন্ট স্থগিত করা যাবে না' : 'স্থগিত করুন'}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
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

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-100">
            {pageRows.map((u) => {
              const isSelf = u.uid === currentAdminUid;
              const isTest = isTestRecord(u.fullName, u.email);
              const trulyVerified = Boolean(u.emailVerified || u.phoneVerified);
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
                        {isSelf && (
                          <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                            আপনি
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${getAccountStatusClasses(
                        u.accountStatus
                      )}`}
                    >
                      {getHumanAccountStatusBn(u.accountStatus)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="font-medium text-slate-800">{getHumanRoleLabelBn(u.role)}</span>
                    <span>•</span>
                    <CopyIdButton value={u.uid} length={7} />
                    {trulyVerified && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                          <ShieldCheck className="w-3 h-3" />
                          <span>যাচাইকৃত</span>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailUser(u)}
                      className="flex-1 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      বিস্তারিত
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
                        className="flex-1 h-8 rounded-lg border border-rose-200 text-rose-700 bg-rose-50 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold cursor-pointer"
                      >
                        {isSelf ? 'নিজের অ্যাকাউন্ট' : 'স্থগিত করুন'}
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

      {/* User Detail Modal */}
      {detailUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailUser(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900">{detailUser.fullName || 'নাম নেই'}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${getAccountStatusClasses(
                      detailUser.accountStatus
                    )}`}
                  >
                    {getHumanAccountStatusBn(detailUser.accountStatus)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span>{getHumanRoleLabelBn(detailUser.role)}</span>
                  <CopyIdButton value={detailUser.uid} length={10} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailUser(null)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="text-slate-500 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" /> ইমেইল
                  </div>
                  <div className="font-semibold text-slate-900 break-all">{detailUser.email}</div>
                  <div className="text-[11px] text-slate-500">
                    {detailUser.emailVerified ? 'যাচাইকৃত' : 'যাচাই করা হয়নি'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="text-slate-500 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> মোবাইল
                  </div>
                  <div className="font-semibold text-slate-900">{detailUser.phone || 'দেওয়া হয়নি'}</div>
                  <div className="text-[11px] text-slate-500">
                    {detailUser.phone ? (detailUser.phoneVerified ? 'যাচাইকৃত' : 'যাচাই করা হয়নি') : '—'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[11px] text-slate-500">অর্ডার</div>
                  <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                    {Number(detailUser.ordersCount || 0).toLocaleString('bn-BD')}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[11px] text-slate-500">লেনদেন</div>
                  <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatBnMoney(detailUser.totalSpentBdt)}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[11px] text-slate-500">প্যাকেজ</div>
                  <div className="text-xs font-bold text-slate-900 mt-1">
                    {getHumanPlanLabelBn(detailUser.planId)}
                  </div>
                </div>
              </div>

              {detailUser.storeSlug && (
                <div className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Store className="w-4 h-4 text-slate-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{detailUser.storeName}</div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">
                        /store/{detailUser.storeSlug}
                      </div>
                    </div>
                  </div>
                  <a
                    href={`/store/${detailUser.storeSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center shrink-0"
                  >
                    ভিজিট করুন
                  </a>
                </div>
              )}

              {detailUser.uid === currentAdminUid && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>নিরাপত্তার জন্য আপনি নিজের সুপার অ্যাডমিন অ্যাকাউন্ট স্থগিত বা ব্লক করতে পারবেন না।</span>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">যোগদান: {formatBnDate(detailUser.createdAt)}</span>
              <div className="flex items-center gap-2">
                {detailUser.uid !== currentAdminUid && (
                  ['SUSPENDED', 'DISABLED', 'BLOCKED', 'REJECTED'].includes(
                    String(detailUser.accountStatus || '').toUpperCase()
                  ) ? (
                    <button
                      type="button"
                      onClick={() => requestStatusChange(detailUser, 'APPROVED')}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      চালু করুন
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requestStatusChange(detailUser, 'SUSPENDED')}
                      className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      স্থগিত করুন
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setDetailUser(null)}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  বন্ধ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
