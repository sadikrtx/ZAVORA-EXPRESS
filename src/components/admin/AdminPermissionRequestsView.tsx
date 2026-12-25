import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, KeyRound, Search, XCircle } from 'lucide-react';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
} from './adminSharedUi';

interface PermissionRequestItem {
  id: number;
  resellerEmail: string;
  scope: string;
  marketplaceProductId?: number | null;
  requestNote?: string;
  status: string;
  createdAt?: string | null;
}

interface AdminPermissionRequestsViewProps {
  permissions: PermissionRequestItem[];
  canApprove: boolean;
  canReject: boolean;
  onDecision: (id: number, decision: 'APPROVED' | 'DENIED' | 'REVOKED') => Promise<void> | void;
}

const STATUS_BN: Record<string, { label: string; cls: string }> = {
  REQUEST_PENDING: { label: 'অপেক্ষমাণ', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  APPROVED: { label: 'অনুমোদিত', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DENIED: { label: 'প্রত্যাখ্যাত', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  REVOKED: { label: 'বাতিল', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const SCOPE_BN: Record<string, string> = {
  BRAND_WIDE: 'পুরো ব্র্যান্ড',
  PRODUCT: 'নির্দিষ্ট পণ্য',
  CATEGORY: 'নির্দিষ্ট ক্যাটাগরি',
  SINGLE_PRODUCT: 'নির্দিষ্ট পণ্য',
};

const PAGE_SIZE = 12;

export const AdminPermissionRequestsView: React.FC<AdminPermissionRequestsViewProps> = ({
  permissions,
  canApprove,
  canReject,
  onDecision,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permissions.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(p.id).includes(q) ||
        String(p.resellerEmail || '').toLowerCase().includes(q) ||
        String(p.requestNote || '').toLowerCase().includes(q)
      );
    });
  }, [permissions, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const pendingCount = permissions.filter((p) => p.status === 'REQUEST_PENDING').length;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#990000]" />
            পারমিশন অনুরোধ
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            রিসেলারদের ব্র্যান্ড বা পণ্য রিসেলিংয়ের অনুমতির আবেদনগুলো পর্যালোচনা করুন।
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
            অপেক্ষমাণ: {pendingCount}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold">
            মোট: {permissions.length}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">অনুরোধ খুঁজুন</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="রিসেলার ইমেইল, আইডি বা মন্তব্য লিখুন"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">অবস্থা</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
          >
            <option value="ALL">সব অবস্থা</option>
            <option value="REQUEST_PENDING">অপেক্ষমাণ</option>
            <option value="APPROVED">অনুমোদিত</option>
            <option value="DENIED">প্রত্যাখ্যাত</option>
            <option value="REVOKED">বাতিল</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="কোনো পারমিশন অনুরোধ নেই"
              description={
                permissions.length === 0
                  ? 'রিসেলাররা কোনো ব্র্যান্ড বা নির্দিষ্ট পণ্যের রিসেলিং অনুমতির আবেদন করলে এখানে দেখা যাবে।'
                  : 'আপনার সার্চ বা ফিল্টারের সাথে কোনো অনুরোধ মেলেনি।'
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">আবেদন ও রিসেলার</th>
                    <th className="py-3 px-4">অনুরোধের ধরন</th>
                    <th className="py-3 px-4">রিসেলারের নোট</th>
                    <th className="py-3 px-4">অবস্থা</th>
                    <th className="py-3 px-4 text-right">সিদ্ধান্ত</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pageItems.map((perm) => {
                    const meta = STATUS_BN[perm.status] || {
                      label: 'অজানা',
                      cls: 'bg-slate-100 text-slate-600 border-slate-200',
                    };
                    const scopeLabel = SCOPE_BN[String(perm.scope || '').toUpperCase()] || 'ব্র্যান্ড ও পণ্য';
                    const targetLabel = `${perm.resellerEmail} (#${perm.id})`;
                    return (
                      <tr key={perm.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">#{perm.id}</div>
                          <div className="text-[11px] text-slate-500">{perm.resellerEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{scopeLabel}</div>
                          <div className="text-[11px] text-slate-500">
                            {perm.marketplaceProductId ? `পণ্য আইডি: #${perm.marketplaceProductId}` : 'সকল ব্র্যান্ড পণ্য'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs break-words">
                          {perm.requestNote || 'কোনো নোট দেওয়া হয়নি'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.cls}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {perm.status !== 'APPROVED' && canApprove && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    title: 'পারমিশন অনুমোদন করুন',
                                    targetName: targetLabel,
                                    description: 'অনুমোদন করলে এই রিসেলার নির্বাচিত পণ্য বা ব্র্যান্ড রিসেল করতে পারবেন।',
                                    confirmLabel: 'অনুমোদন করুন',
                                    tone: 'primary',
                                    onConfirm: async () => onDecision(perm.id, 'APPROVED'),
                                  })
                                }
                                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                অনুমোদন
                              </button>
                            )}
                            {perm.status !== 'DENIED' && perm.status !== 'APPROVED' && canReject && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    title: 'পারমিশন প্রত্যাখ্যান করুন',
                                    targetName: targetLabel,
                                    description: 'এই আবেদনটি প্রত্যাখ্যাত হিসেবে চিহ্নিত হবে।',
                                    confirmLabel: 'প্রত্যাখ্যান করুন',
                                    tone: 'danger',
                                    onConfirm: async () => onDecision(perm.id, 'DENIED'),
                                  })
                                }
                                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                প্রত্যাখ্যান
                              </button>
                            )}
                            {perm.status === 'APPROVED' && canReject && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    title: 'অনুমতি বাতিল করুন',
                                    targetName: targetLabel,
                                    description: 'অনুমতি বাতিল করলে এই রিসেলার আর এই পণ্য/ব্র্যান্ড রিসেল করতে পারবেন না।',
                                    confirmLabel: 'বাতিল করুন',
                                    tone: 'danger',
                                    onConfirm: async () => onDecision(perm.id, 'REVOKED'),
                                  })
                                }
                                className="h-8 px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                              >
                                বাতিল করুন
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

            <div className="lg:hidden divide-y divide-slate-100">
              {pageItems.map((perm) => {
                const meta = STATUS_BN[perm.status] || {
                  label: 'অজানা',
                  cls: 'bg-slate-100 text-slate-600 border-slate-200',
                };
                const targetLabel = `${perm.resellerEmail} (#${perm.id})`;
                return (
                  <div key={perm.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">#{perm.id} · {perm.resellerEmail}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {SCOPE_BN[String(perm.scope || '').toUpperCase()] || 'ব্র্যান্ড ও পণ্য'}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${meta.cls}`}>
                        {meta.label}
                      </span>
                    </div>
                    {perm.requestNote && <p className="text-slate-600">{perm.requestNote}</p>}
                    <div className="flex flex-wrap gap-2">
                      {perm.status !== 'APPROVED' && canApprove && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: 'পারমিশন অনুমোদন করুন',
                              targetName: targetLabel,
                              description: 'অনুমোদন করলে এই রিসেলার নির্বাচিত পণ্য বা ব্র্যান্ড রিসেল করতে পারবেন।',
                              confirmLabel: 'অনুমোদন করুন',
                              tone: 'primary',
                              onConfirm: async () => onDecision(perm.id, 'APPROVED'),
                            })
                          }
                          className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          অনুমোদন
                        </button>
                      )}
                      {perm.status === 'APPROVED' && canReject && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              title: 'অনুমতি বাতিল করুন',
                              targetName: targetLabel,
                              description: 'অনুমতি বাতিল করলে এই রিসেলার আর এই পণ্য/ব্র্যান্ড রিসেল করতে পারবেন না।',
                              confirmLabel: 'বাতিল করুন',
                              tone: 'danger',
                              onConfirm: async () => onDecision(perm.id, 'REVOKED'),
                            })
                          }
                          className="h-8 px-3 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer"
                        >
                          বাতিল করুন
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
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

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
