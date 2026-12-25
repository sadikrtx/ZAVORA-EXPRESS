import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  Store,
  UserCheck,
  XCircle,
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
  getHumanAuditActionBn,
  isTestRecord,
} from './adminSharedUi';

interface AdminApplicationsViewProps {
  kind: 'seller' | 'reseller';
  applications: any[];
  loading: boolean;
  onRefresh: () => void;
  onAction: (
    uid: string,
    action: 'approve' | 'reject' | 'suspend' | 'reactivate',
    reason?: string
  ) => Promise<void>;
}

const PAGE_SIZE = 12;

export const AdminApplicationsView: React.FC<AdminApplicationsViewProps> = ({
  kind,
  applications,
  loading,
  onRefresh,
  onAction,
}) => {
  const isSeller = kind === 'seller';
  const roleLabel = isSeller ? 'সেলার' : 'রিসেলার';
  const accentRing = isSeller ? 'border-amber-500 bg-amber-50/40' : 'border-violet-600 bg-violet-50/40';
  const accentBadge = isSeller
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : 'bg-violet-50 text-violet-800 border-violet-200';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const getAppStatus = (app: any) =>
    String(
      (isSeller ? app.sellerApplicationStatus : app.resellerApplicationStatus) ||
        app.accountStatus ||
        'PENDING'
    ).toUpperCase();

  const counts = useMemo(() => {
    const c = { ALL: applications.length, PENDING: 0, APPROVED: 0, REJECTED: 0, SUSPENDED: 0 };
    for (const a of applications) {
      const s = getAppStatus(a);
      if (s === 'PENDING' || s === 'INFO_REQUESTED') c.PENDING += 1;
      else if (s === 'APPROVED') c.APPROVED += 1;
      else if (s === 'REJECTED') c.REJECTED += 1;
      else if (s === 'SUSPENDED') c.SUSPENDED += 1;
    }
    return c;
  }, [applications, isSeller]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const s = getAppStatus(a);
      if (statusFilter === 'PENDING' && !['PENDING', 'INFO_REQUESTED'].includes(s)) return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'PENDING' && s !== statusFilter) return false;
      if (q) {
        const hay = [
          a.fullName,
          a.email,
          a.phone,
          a.storeName,
          a.storeSlug,
          isSeller ? a.sellerDistrict : a.resellerDistrict,
          a.district,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, statusFilter, search, isSeller]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeApp = useMemo(() => {
    if (!filtered.length) return null;
    if (selectedUid) {
      const hit = filtered.find((a) => a.uid === selectedUid);
      if (hit) return hit;
    }
    return filtered[0];
  }, [filtered, selectedUid]);

  useEffect(() => {
    if (activeApp && activeApp.uid !== selectedUid) {
      setSelectedUid(activeApp.uid);
    }
  }, [activeApp?.uid]);

  const handleExportCsv = () => {
    downloadBanglaCsv(
      `zavora-${kind}-applications-${new Date().toISOString().slice(0, 10)}.csv`,
      ['আবেদনকারী', 'ইমেইল', 'মোবাইল', 'জেলা', 'স্টোরের নাম', 'অবস্থা', 'প্যাকেজ', 'আবেদনের তারিখ'],
      filtered.map((a) => [
        a.fullName || '',
        a.email || '',
        (isSeller ? a.sellerMobile : a.resellerMobile) || a.phone || '',
        (isSeller ? a.sellerDistrict : a.resellerDistrict) || a.district || '',
        a.storeName || '',
        getHumanAccountStatusBn(getAppStatus(a)),
        getHumanPlanLabelBn(a.planId),
        formatBnDate((isSeller ? a.sellerApplicationDate : a.resellerApplicationDate) || a.createdAt),
      ])
    );
  };

  const triggerAction = (
    app: any,
    action: 'approve' | 'reject' | 'suspend' | 'reactivate'
  ) => {
    const map = {
      approve: {
        title: `${roleLabel} আবেদন অনুমোদন`,
        description: `${app.fullName || app.email}-এর ${roleLabel} আবেদন অনুমোদন করা হবে এবং তাঁর স্টোর স্বয়ংক্রিয়ভাবে চালু হবে।`,
        confirmLabel: 'অনুমোদন করুন',
        tone: 'primary' as const,
        reasonRequired: false,
        reasonLabel: 'মন্তব্য',
      },
      reject: {
        title: `${roleLabel} আবেদন বাতিল`,
        description: `${app.fullName || app.email}-এর ${roleLabel} আবেদনটি বাতিল করা হবে। তাঁর কাস্টমার অ্যাকাউন্ট সচল থাকবে।`,
        confirmLabel: 'বাতিল করুন',
        tone: 'danger' as const,
        reasonRequired: true,
        reasonLabel: 'বাতিলের কারণ',
      },
      suspend: {
        title: `${roleLabel} অ্যাকাউন্ট স্থগিত`,
        description: `${app.fullName || app.email}-এর ${roleLabel} অ্যাকাউন্ট ও স্টোর সাময়িকভাবে স্থগিত করা হবে।`,
        confirmLabel: 'স্থগিত করুন',
        tone: 'amber' as const,
        reasonRequired: true,
        reasonLabel: 'স্থগিতের কারণ',
      },
      reactivate: {
        title: `${roleLabel} পুনরায় চালু`,
        description: `${app.fullName || app.email}-এর ${roleLabel} অ্যাকাউন্ট ও স্টোর পুনরায় সক্রিয় করা হবে।`,
        confirmLabel: 'চালু করুন',
        tone: 'primary' as const,
        reasonRequired: false,
        reasonLabel: 'মন্তব্য',
      },
    }[action];

    setConfirmState({
      open: true,
      title: map.title,
      targetName: `${app.fullName || app.email}${app.storeName ? ` — ${app.storeName}` : ''}`,
      description: map.description,
      confirmLabel: map.confirmLabel,
      tone: map.tone,
      showReason: true,
      reasonRequired: map.reasonRequired,
      reasonLabel: map.reasonLabel,
      onConfirm: async (reason) => {
        await onAction(app.uid, action, reason);
      },
    });
  };

  const renderDetailPanel = (app: any) => {
    const status = getAppStatus(app);
    const district = (isSeller ? app.sellerDistrict : app.resellerDistrict) || app.district || 'দেওয়া হয়নি';
    const address = (isSeller ? app.sellerAddress : app.resellerAddress) || app.address || 'দেওয়া হয়নি';
    const mobile = (isSeller ? app.sellerMobile : app.resellerMobile) || app.phone || 'দেওয়া হয়নি';
    const appliedDate =
      (isSeller ? app.sellerApplicationDate : app.resellerApplicationDate) || app.createdAt;
    const isTest = isTestRecord(app.fullName, app.email, app.storeName);
    const timeline: any[] = Array.isArray(app.statusTimeline) ? app.statusTimeline : [];

    return (
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Applicant Header */}
        <div className="p-5 border-b border-slate-100 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${accentBadge}`}>
                  {roleLabel} আবেদন
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getAccountStatusClasses(
                    status
                  )}`}
                >
                  {getHumanAccountStatusBn(status)}
                </span>
                {isTest && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-700">
                    TEST
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{app.fullName || 'নাম নেই'}</h3>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                <CopyIdButton value={app.uid} length={10} />
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  আবেদন: {formatBnDate(appliedDate)}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Decision Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(status === 'PENDING' || status === 'INFO_REQUESTED') && (
              <>
                <button
                  type="button"
                  onClick={() => triggerAction(app, 'approve')}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>অনুমোদন করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerAction(app, 'reject')}
                  className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>বাতিল করুন</span>
                </button>
              </>
            )}
            {status === 'APPROVED' && (
              <button
                type="button"
                onClick={() => triggerAction(app, 'suspend')}
                className="h-9 px-4 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Ban className="w-4 h-4" />
                <span>স্থগিত করুন</span>
              </button>
            )}
            {(status === 'SUSPENDED' || status === 'REJECTED') && (
              <button
                type="button"
                onClick={() => triggerAction(app, 'reactivate')}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>পুনরায় চালু করুন</span>
              </button>
            )}
          </div>
        </div>

        {/* Full KYC & Business Details */}
        <div className="p-5 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Mail className="w-3.5 h-3.5" /> ইমেইল
              </div>
              <div className="text-slate-900 font-semibold break-all">{app.email}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Phone className="w-3.5 h-3.5" /> মোবাইল নম্বর
              </div>
              <div className="text-slate-900 font-semibold">{mobile}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="text-slate-500 flex items-center gap-1.5 font-medium">
                <MapPin className="w-3.5 h-3.5" /> জেলা ও ঠিকানা
              </div>
              <div className="text-slate-900 font-semibold">{district}</div>
              <div className="text-slate-600">{address}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Package className="w-3.5 h-3.5" /> প্যাকেজ ও NID
              </div>
              <div className="text-slate-900 font-semibold">{getHumanPlanLabelBn(app.planId)}</div>
              <div className="text-slate-600">
                NID: {app.nidNumber ? app.nidNumber : 'জমা দেওয়া হয়নি'}
              </div>
            </div>
          </div>

          {/* Store Card */}
          <div className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 truncate">
                  {app.storeName || 'স্টোরের নাম দেওয়া হয়নি'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 truncate">
                  {app.storeSlug ? `/store/${app.storeSlug}` : 'অনুমোদনের পর স্টোর লিংক তৈরি হবে'}
                </div>
              </div>
            </div>
            {app.storeSlug && (
              <a
                href={`/store/${app.storeSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 shrink-0"
              >
                <span>স্টোর দেখুন</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Documents / KYC */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-600" />
              <span>নথিপত্র ও অভ্যন্তরীণ নোট</span>
            </h4>
            {app.nidNumber || app.internalNotes ? (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                {app.nidNumber && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">জাতীয় পরিচয়পত্র নম্বর</span>
                    <span className="font-mono font-semibold text-slate-900">{app.nidNumber}</span>
                  </div>
                )}
                {app.internalNotes && (
                  <div className="text-slate-700 whitespace-pre-line border-t border-slate-200 pt-2">
                    {app.internalNotes}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-dashed border-slate-200 text-slate-500 text-center">
                কোনো অতিরিক্ত নথি আপলোড করা হয়নি
              </div>
            )}
          </div>

          {/* Status Timeline */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-600" />
              <span>স্ট্যাটাস টাইমলাইন</span>
            </h4>
            <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
              {timeline.map((log: any) => (
                <div key={log.id} className="relative">
                  <span className="absolute -left-5 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-700" />
                  <div className="font-semibold text-slate-900">{getHumanAuditActionBn(log.action)}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {formatBnDate(log.createdAt)} · {log.actorEmail || 'সিস্টেম'}
                  </div>
                  {log.details && (
                    <div className="text-[11px] text-slate-600 mt-0.5 break-words">{log.details}</div>
                  )}
                </div>
              ))}
              <div className="relative">
                <span className="absolute -left-5 top-1 w-3.5 h-3.5 rounded-full bg-slate-200 border-2 border-slate-400" />
                <div className="font-semibold text-slate-800">আবেদন জমা দেওয়া হয়েছে</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{formatBnDate(appliedDate)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4" data-testid={`admin-${kind}-applications-panel`}>
      {/* Status Tabs + Refresh + Export */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: `সব (${counts.ALL})` },
            { key: 'PENDING', label: `অপেক্ষমাণ (${counts.PENDING})` },
            { key: 'APPROVED', label: `অনুমোদিত (${counts.APPROVED})` },
            { key: 'REJECTED', label: `বাতিল (${counts.REJECTED})` },
            { key: 'SUSPENDED', label: `স্থগিত (${counts.SUSPENDED})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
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
          placeholder={`${roleLabel} আবেদনকারীর নাম, মোবাইল, ইমেইল, জেলা বা স্টোর খুঁজুন...`}
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
        />
      </div>

      {/* Content */}
      {loading && applications.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {roleLabel} আবেদন লোড হচ্ছে...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyStateCard
          icon={UserCheck}
          title={`কোনো ${roleLabel} আবেদন নেই`}
          description={
            search || statusFilter !== 'ALL'
              ? 'নির্বাচিত ফিল্টার বা সার্চের সাথে কোনো আবেদন মেলেনি।'
              : `বর্তমানে পর্যালোচনার জন্য কোনো নতুন ${roleLabel} আবেদন জমা পড়েনি।`
          }
          actionLabel={search || statusFilter !== 'ALL' ? 'ফিল্টার রিসেট করুন' : 'রিফ্রেশ করুন'}
          onAction={() => {
            if (search || statusFilter !== 'ALL') {
              setSearch('');
              setStatusFilter('ALL');
              setPage(1);
            } else {
              onRefresh();
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Master List */}
          <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {pageRows.map((app) => {
                const status = getAppStatus(app);
                const selected = activeApp?.uid === app.uid;
                const district = (isSeller ? app.sellerDistrict : app.resellerDistrict) || app.district;
                const isTest = isTestRecord(app.fullName, app.email, app.storeName);
                return (
                  <button
                    key={app.uid}
                    type="button"
                    onClick={() => setSelectedUid(app.uid)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer border-l-2 ${
                      selected
                        ? accentRing
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {app.fullName || 'নাম নেই'}
                          </span>
                          {isTest && (
                            <span className="px-1 py-0.5 rounded bg-slate-100 border border-slate-300 text-[9px] font-mono font-bold text-slate-700">
                              TEST
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {app.storeName || app.email}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${getAccountStatusClasses(
                          status
                        )}`}
                      >
                        {getHumanAccountStatusBn(status)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {district || 'জেলা নেই'} · {getHumanPlanLabelBn(app.planId)}
                      </span>
                      <span className="shrink-0">
                        {formatBnDate(
                          (isSeller ? app.sellerApplicationDate : app.resellerApplicationDate) ||
                            app.createdAt
                        )}
                      </span>
                    </div>
                  </button>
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

          {/* Right Detailed Review Panel */}
          <div className="xl:col-span-7 xl:sticky xl:top-20">
            {activeApp && renderDetailPanel(activeApp)}
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
