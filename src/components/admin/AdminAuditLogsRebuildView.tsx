import React, { useEffect, useMemo, useState } from 'react';
import { Download, Lock, Search, ShieldCheck } from 'lucide-react';
import { formatBnDate } from './adminNavConfig';
import { EmptyStateCard, PaginationBar, downloadBanglaCsv, getHumanRoleLabelBn } from './adminSharedUi';

interface AuditLogRow {
  id: number;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
  createdAt?: string | null;
}

interface AdminAuditLogsRebuildViewProps {
  logs: AuditLogRow[];
}

const ENTITY_LABEL_BN: Record<string, string> = {
  users: 'ব্যবহারকারী',
  stores: 'স্টোর',
  orders: 'অর্ডার',
  reseller_products: 'পণ্য',
  marketplace_catalog: 'মার্কেটপ্লেস ক্যাটালগ',
  withdrawals: 'উত্তোলন',
  financial_ledger: 'আর্থিক লেজার',
  feature_registry: 'ফিচার ও RBAC',
  settings: 'সেটিংস',
  plans: 'প্যাকেজ',
  domains: 'কাস্টম ডোমেইন',
  support_tickets: 'সাপোর্ট টিকেট',
  brand_settings: 'ব্র্যান্ড সেটিংস',
  policy_pages: 'নীতিমালা',
  cleanup_review: 'পরিষ্কার পর্যালোচনা',
};

const ACTION_LABEL_BN: Record<string, string> = {
  CREATE_STAFF_ACCOUNT: 'নতুন স্টাফ অ্যাকাউন্ট তৈরি',
  INVITE_STAFF_BY_EMAIL: 'ইমেইলে স্টাফ ইনভাইট পাঠানো',
  ACCEPT_STAFF_INVITE: 'স্টাফ ইনভাইট গ্রহণ ও সক্রিয়করণ',
  REVOKE_STAFF_INVITE: 'স্টাফ ইনভাইট বাতিল',
  UPDATE_ROLE_RBAC_MATRIX: 'ভূমিকার পারমিশন আপডেট',
  UPDATE_USER_ACCOUNT: 'ব্যবহারকারীর অ্যাকাউন্ট আপডেট',
  ADMIN_PASSWORD_CHANGED: 'অ্যাডমিন পাসওয়ার্ড পরিবর্তন',
  ENABLE_ADMIN_2FA: '২-ধাপ যাচাইকরণ (2FA) চালু',
  DISABLE_ADMIN_2FA: '২-ধাপ যাচাইকরণ (2FA) বন্ধ',
  ENABLE_MAINTENANCE_MODE: 'মেইনটেন্যান্স মোড চালু',
  DISABLE_MAINTENANCE_MODE: 'মেইনটেন্যান্স মোড বন্ধ',
  APPROVE_ORDER: 'অর্ডার অনুমোদন',
  UPDATE_ORDER_STATUS: 'অর্ডার অবস্থা পরিবর্তন',
  APPROVE_WITHDRAWAL: 'উত্তোলন অনুমোদন',
  REJECT_WITHDRAWAL: 'উত্তোলন প্রত্যাখ্যান',
  UPDATE_FEATURE_FLAG: 'ফিচার ফ্ল্যাগ পরিবর্তন',
  UPDATE_STORE: 'স্টোর তথ্য হালনাগাদ',
  APPROVE_MARKETPLACE_LISTING: 'মার্কেটপ্লেস পণ্য অনুমোদন',
  REJECT_MARKETPLACE_LISTING: 'মার্কেটপ্লেস পণ্য প্রত্যাখ্যান',
  UPDATE_BRAND_SETTINGS: 'ব্র্যান্ড সেটিংস আপডেট',
  UPDATE_POLICY_PAGE: 'নীতিমালা পেজ আপডেট',
  LOGIN_SUCCESS: 'সফল লগইন',
  LOGIN_FAILED: 'ব্যর্থ লগইন চেষ্টা',
  LOGOUT: 'লগআউট',
};

function humanizeActionBn(action: string): string {
  const key = String(action || '').toUpperCase().trim();
  if (ACTION_LABEL_BN[key]) return ACTION_LABEL_BN[key];
  return key
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function humanizeEntityBn(entity: string): string {
  const key = String(entity || '').toLowerCase().trim();
  return ENTITY_LABEL_BN[key] || 'সিস্টেম রেকর্ড';
}

function extractIpOrDevice(details: string): string {
  const ipMatch = String(details || '').match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/);
  if (ipMatch) return ipMatch[0];
  if (/mobile|android|iphone/i.test(String(details || ''))) return 'মোবাইল ডিভাইস';
  return 'রেকর্ড করা হয়নি';
}

const PAGE_SIZE = 20;

export const AdminAuditLogsRebuildView: React.FC<AdminAuditLogsRebuildViewProps> = ({ logs }) => {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const entityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const l of logs) {
      if (l.targetEntity) set.add(l.targetEntity);
    }
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;
    return logs.filter((l) => {
      if (entityFilter !== 'ALL' && l.targetEntity !== entityFilter) return false;
      if (fromMs || toMs) {
        const ts = l.createdAt ? new Date(l.createdAt).getTime() : 0;
        if (fromMs && ts < fromMs) return false;
        if (toMs && ts > toMs) return false;
      }
      if (!q) return true;
      return (
        humanizeActionBn(l.action).toLowerCase().includes(q) ||
        String(l.actorEmail || '').toLowerCase().includes(q) ||
        String(l.details || '').toLowerCase().includes(q) ||
        String(l.targetId || '').toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [search, entityFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExport = () => {
    downloadBanglaCsv(
      `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      ['লগ আইডি', 'কাজ', 'অংশ', 'সম্পাদনকারী', 'ভূমিকা', 'IP/ডিভাইস', 'বিস্তারিত', 'সময়'],
      filtered.map((l) => [
        l.id,
        humanizeActionBn(l.action),
        humanizeEntityBn(l.targetEntity),
        l.actorEmail,
        getHumanRoleLabelBn(l.actorRole),
        extractIpOrDevice(l.details),
        l.details,
        l.createdAt ? formatBnDate(l.createdAt) : '—',
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#990000]" />
            নিরাপত্তা ও অডিট লগ
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>এই লগগুলো অপরিবর্তনীয় (Immutable) — নিরাপত্তা ও কমপ্লায়েন্সের জন্য কোনো লগ মুছে ফেলা বা স্বয়ংক্রিয়ভাবে পরিষ্কার করা হয় না।</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 inline-flex items-center text-xs font-semibold text-slate-700">
            মোট রেকর্ড: <strong className="ml-1 text-slate-900">{logs.length}</strong>
          </span>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV ডাউনলোড
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">খুঁজুন</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ইমেইল, কাজ বা বিবরণ লিখুন"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">বিভাগ</label>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
          >
            <option value="ALL">সব বিভাগ</option>
            {entityOptions.map((ent) => (
              <option key={ent} value={ent}>
                {humanizeEntityBn(ent)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">শুরুর তারিখ</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">শেষের তারিখ</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs bg-white"
          />
        </div>
      </div>

      {/* Immutable Logs List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="কোনো অডিট লগ পাওয়া যায়নি"
              description={
                logs.length === 0
                  ? 'এখনো কোনো প্রশাসনিক কার্যক্রম রেকর্ড হয়নি।'
                  : 'আপনার সার্চ বা তারিখ ফিল্টারের সাথে কোনো লগ মেলেনি।'
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">কাজ</th>
                    <th className="py-3 px-4">বিভাগ</th>
                    <th className="py-3 px-4">সম্পাদনকারী</th>
                    <th className="py-3 px-4">IP / ডিভাইস</th>
                    <th className="py-3 px-4">বিস্তারিত</th>
                    <th className="py-3 px-4 text-right">সময়</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pageItems.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {humanizeActionBn(log.action)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                          {humanizeEntityBn(log.targetEntity)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium">{log.actorEmail}</div>
                        <div className="text-[11px] text-slate-500">{getHumanRoleLabelBn(log.actorRole)}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{extractIpOrDevice(log.details)}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-sm break-words">{log.details}</td>
                      <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                        {log.createdAt ? formatBnDate(log.createdAt) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:hidden divide-y divide-slate-100">
              {pageItems.map((log) => (
                <div key={log.id} className="p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-slate-900">{humanizeActionBn(log.action)}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {log.createdAt ? formatBnDate(log.createdAt) : '—'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                      {humanizeEntityBn(log.targetEntity)}
                    </span>
                    <span>{log.actorEmail}</span>
                    <span>· {getHumanRoleLabelBn(log.actorRole)}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed break-words">{log.details}</p>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-slate-100">
              <PaginationBar
                page={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
