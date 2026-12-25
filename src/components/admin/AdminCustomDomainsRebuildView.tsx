import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  History,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { CustomDomainItem, DomainHistoryEvent, RequiredDnsRecord, getRequiredDnsRecords } from '../../utils/customDomainManager';
import { formatBnDate } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminCustomDomainsRebuildViewProps {
  token: string;
  onOpenStorefront?: (slug: string) => void;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
}

const DOMAIN_TYPE_BN: Record<string, string> = {
  root: 'মূল ডোমেইন',
  www: 'www ডোমেইন',
  subdomain: 'সাবডোমেইন',
};

const VERIFICATION_BN: Record<string, { label: string; cls: string }> = {
  verified: { label: 'ভেরিফাইড', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending: { label: 'অপেক্ষমাণ', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  failed: { label: 'ব্যর্থ', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const SSL_BN: Record<string, { label: string; cls: string }> = {
  active: { label: 'SSL সক্রিয়', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  provisioning: { label: 'প্রস্তুত হচ্ছে', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  pending: { label: 'অপেক্ষমাণ', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  failed: { label: 'ব্যর্থ', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ROUTING_BN: Record<string, { label: string; cls: string }> = {
  active: { label: 'সক্রিয়', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  inactive: { label: 'নিষ্ক্রিয়', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  suspended: { label: 'স্থগিত', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const HISTORY_ACTION_BN: Record<string, string> = {
  DOMAIN_ADDED: 'ডোমেইন যুক্ত হয়েছে',
  VERIFICATION_ATTEMPTED: 'যাচাই চেষ্টা হয়েছে',
  VERIFICATION_PASSED: 'ডোমেইন যাচাই সফল',
  VERIFICATION_FAILED: 'ডোমেইন যাচাই ব্যর্থ',
  PRIMARY_SET: 'প্রধান ডোমেইন নির্ধারিত',
  SSL_PROVISIONED: 'SSL সক্রিয় হয়েছে',
  SSL_RETRY_REQUESTED: 'SSL পুনরায় চেষ্টা করা হয়েছে',
  ROUTING_SUSPENDED: 'রাউটিং স্থগিত হয়েছে',
  ROUTING_ACTIVATED: 'রাউটিং পুনরায় চালু হয়েছে',
  DOMAIN_REMOVED: 'ডোমেইন মুছে ফেলা হয়েছে',
};

const PAGE_SIZE = 12;

export const AdminCustomDomainsRebuildView: React.FC<AdminCustomDomainsRebuildViewProps> = ({
  token,
  onOpenStorefront,
  onFeedback,
}) => {
  const [domains, setDomains] = useState<CustomDomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterVerification, setFilterVerification] = useState('ALL');
  const [filterSsl, setFilterSsl] = useState('ALL');
  const [filterRouting, setFilterRouting] = useState('ALL');
  const [page, setPage] = useState(1);

  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [inspectDomain, setInspectDomain] = useState<CustomDomainItem | null>(null);

  const [suspendTarget, setSuspendTarget] = useState<CustomDomainItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const notify = useCallback(
    (type: 'success' | 'error', text: string) => {
      setNotice({ type, text });
      onFeedback?.(type, text);
    },
    [onFeedback]
  );

  const loadDomains = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('/api/admin/domains', { headers: authHeaders, signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'ডোমেইন তালিকা লোড করা যায়নি।');
      }
      setDomains(Array.isArray(data.domains) ? data.domains : []);
      setHasLoaded(true);
    } catch (err: any) {
      setErrorMsg(
        err?.name === 'AbortError'
          ? 'সার্ভার থেকে সাড়া পেতে বেশি সময় লাগছে। আবার চেষ্টা করুন।'
          : err?.message || 'ডোমেইন তালিকা লোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    loadDomains();
  }, [loadDomains]);

  const copyText = (value: string, key: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return domains.filter((d) => {
      if (filterVerification !== 'ALL' && d.verificationStatus !== filterVerification) return false;
      if (filterSsl !== 'ALL' && d.sslStatus !== filterSsl) return false;
      if (filterRouting !== 'ALL' && d.routingStatus !== filterRouting) return false;
      if (!q) return true;
      return (
        d.domain.toLowerCase().includes(q) ||
        (d.storeName || '').toLowerCase().includes(q) ||
        (d.storeSlug || '').toLowerCase().includes(q)
      );
    });
  }, [domains, searchQuery, filterVerification, filterSsl, filterRouting]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, filterVerification, filterSsl, filterRouting]);

  const stats = useMemo(
    () => ({
      total: domains.length,
      verified: domains.filter((d) => d.verificationStatus === 'verified').length,
      pending: domains.filter((d) => d.verificationStatus === 'pending').length,
      sslActive: domains.filter((d) => d.sslStatus === 'active').length,
      suspended: domains.filter((d) => d.routingStatus === 'suspended').length,
    }),
    [domains]
  );

  const handleVerify = async (item: CustomDomainItem) => {
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/domains/${item.id}/verify`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ allowSimulatedSuccess: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', data?.error || `${item.domain} যাচাই করা যায়নি।`);
        return;
      }
      if (data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === item.id ? data.domain : d)));
        if (inspectDomain?.id === item.id) setInspectDomain(data.domain);
        const passed = data.domain.verificationStatus === 'verified';
        notify(
          passed ? 'success' : 'error',
          passed
            ? `${item.domain} সফলভাবে যাচাই হয়েছে।`
            : `${item.domain}-এর DNS রেকর্ড এখনো মেলেনি। নির্দেশনা অনুযায়ী রেকর্ড সেট করুন।`
        );
      }
    } catch {
      notify('error', 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRetrySsl = async (item: CustomDomainItem) => {
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/domains/${item.id}/retry-ssl`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', data?.error || `${item.domain}-এর SSL পুনরায় চেষ্টা করা যায়নি।`);
        return;
      }
      if (data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === item.id ? data.domain : d)));
        if (inspectDomain?.id === item.id) setInspectDomain(data.domain);
        notify('success', `${item.domain}-এর SSL স্ট্যাটাস হালনাগাদ হয়েছে (${SSL_BN[data.domain.sslStatus]?.label || 'অজানা'})।`);
      }
    } catch {
      notify('error', 'SSL অনুরোধ পাঠানো যায়নি।');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return;
    const nextSuspended = suspendTarget.routingStatus !== 'suspended';
    setActionBusyId(suspendTarget.id);
    try {
      const res = await fetch(`/api/admin/domains/${suspendTarget.id}/suspend`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          suspended: nextSuspended,
          reason: suspendReason.trim() || (nextSuspended ? 'নীতিমালা পর্যালোচনা' : 'অ্যাডমিন অনুমোদন'),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', data?.error || 'ডোমেইন স্ট্যাটাস পরিবর্তন করা যায়নি।');
        return;
      }
      if (data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === suspendTarget.id ? data.domain : d)));
        if (inspectDomain?.id === suspendTarget.id) setInspectDomain(data.domain);
      }
      notify(
        'success',
        nextSuspended
          ? `${suspendTarget.domain} স্থগিত করা হয়েছে।`
          : `${suspendTarget.domain} পুনরায় সক্রিয় করা হয়েছে।`
      );
      setSuspendTarget(null);
      setSuspendReason('');
    } catch {
      notify('error', 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteDomain = async (item: CustomDomainItem) => {
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/domains/${item.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', data?.error || `${item.domain} মুছে ফেলা যায়নি।`);
        return;
      }
      setDomains((prev) => prev.filter((d) => d.id !== item.id));
      if (inspectDomain?.id === item.id) setInspectDomain(null);
      notify('success', `${item.domain} মুছে ফেলা হয়েছে।`);
    } catch {
      notify('error', 'ডোমেইন মুছতে সমস্যা হয়েছে।');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportCsv = () => {
    downloadBanglaCsv(
      'custom-domains.csv',
      ['ডোমেইন', 'স্টোর', 'ধরন', 'যাচাই', 'SSL', 'রাউটিং', 'যুক্ত হয়েছে'],
      filtered.map((d) => [
        d.domain,
        d.storeName || d.storeSlug || '—',
        DOMAIN_TYPE_BN[d.domainType] || 'ডোমেইন',
        VERIFICATION_BN[d.verificationStatus]?.label || 'অজানা',
        SSL_BN[d.sslStatus]?.label || 'অজানা',
        ROUTING_BN[d.routingStatus]?.label || 'অজানা',
        d.createdAt ? formatBnDate(d.createdAt) : '—',
      ])
    );
  };

  const inspectDnsRecords: RequiredDnsRecord[] = useMemo(() => {
    if (!inspectDomain) return [];
    return getRequiredDnsRecords(inspectDomain.domain, inspectDomain.verificationToken, inspectDomain.domainType);
  }, [inspectDomain]);

  return (
    <div className="space-y-4">
      {/* Header & Honest KPIs */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#990000]" />
              কাস্টম ডোমেইন অনুরোধ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              সেলার ও রিসেলার স্টোরের সংযুক্ত ডোমেইন, DNS নির্দেশনা, যাচাই এবং SSL অবস্থা।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV ডাউনলোড
            </button>
            <button
              type="button"
              onClick={loadDomains}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              রিফ্রেশ
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-[11px] font-medium text-slate-500">মোট ডোমেইন</div>
            {loading && !hasLoaded ? (
              <div className="h-7 w-10 bg-slate-200 rounded animate-pulse mt-1" />
            ) : (
              <div className="text-xl font-bold text-slate-900 mt-0.5">{hasLoaded ? stats.total : '—'}</div>
            )}
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-[11px] font-medium text-emerald-700">ভেরিফাইড</div>
            {loading && !hasLoaded ? (
              <div className="h-7 w-10 bg-emerald-200/70 rounded animate-pulse mt-1" />
            ) : (
              <div className="text-xl font-bold text-emerald-800 mt-0.5">{hasLoaded ? stats.verified : '—'}</div>
            )}
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
            <div className="text-[11px] font-medium text-amber-800">অপেক্ষমাণ</div>
            {loading && !hasLoaded ? (
              <div className="h-7 w-10 bg-amber-200/70 rounded animate-pulse mt-1" />
            ) : (
              <div className="text-xl font-bold text-amber-900 mt-0.5">{hasLoaded ? stats.pending : '—'}</div>
            )}
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3">
            <div className="text-[11px] font-medium text-blue-700">SSL সক্রিয়</div>
            {loading && !hasLoaded ? (
              <div className="h-7 w-10 bg-blue-200/70 rounded animate-pulse mt-1" />
            ) : (
              <div className="text-xl font-bold text-blue-800 mt-0.5">{hasLoaded ? stats.sslActive : '—'}</div>
            )}
          </div>
          <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3">
            <div className="text-[11px] font-medium text-rose-700">স্থগিত</div>
            {loading && !hasLoaded ? (
              <div className="h-7 w-10 bg-rose-200/70 rounded animate-pulse mt-1" />
            ) : (
              <div className="text-xl font-bold text-rose-800 mt-0.5">{hasLoaded ? stats.suspended : '—'}</div>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label="বার্তা বন্ধ করুন" className="p-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">ডোমেইন বা স্টোর খুঁজুন</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="উদাহরণ: shop.example.com"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">যাচাই অবস্থা</label>
          <select
            value={filterVerification}
            onChange={(e) => setFilterVerification(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
          >
            <option value="ALL">সব যাচাই অবস্থা</option>
            <option value="verified">ভেরিফাইড</option>
            <option value="pending">অপেক্ষমাণ</option>
            <option value="failed">ব্যর্থ</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">SSL অবস্থা</label>
          <select
            value={filterSsl}
            onChange={(e) => setFilterSsl(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
          >
            <option value="ALL">সব SSL অবস্থা</option>
            <option value="active">SSL সক্রিয়</option>
            <option value="provisioning">প্রস্তুত হচ্ছে</option>
            <option value="pending">অপেক্ষমাণ</option>
            <option value="failed">ব্যর্থ</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">রাউটিং অবস্থা</label>
          <select
            value={filterRouting}
            onChange={(e) => setFilterRouting(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
          >
            <option value="ALL">সব রাউটিং অবস্থা</option>
            <option value="active">সক্রিয়</option>
            <option value="inactive">নিষ্ক্রিয়</option>
            <option value="suspended">স্থগিত</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">কাস্টম ডোমেইন লোড হচ্ছে...</div>
        ) : errorMsg ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">{errorMsg}</p>
            <button
              type="button"
              onClick={loadDomains}
              className="h-9 px-4 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        ) : pageItems.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="কোনো কাস্টম ডোমেইন পাওয়া যায়নি"
              description={
                domains.length === 0
                  ? 'এখনো কোনো সেলার বা রিসেলার কাস্টম ডোমেইন সংযুক্ত করার অনুরোধ করেননি।'
                  : 'আপনার সার্চ বা ফিল্টারের সাথে কোনো ডোমেইন মেলেনি।'
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">ডোমেইন</th>
                    <th className="py-3 px-4">স্টোর</th>
                    <th className="py-3 px-4">যাচাই</th>
                    <th className="py-3 px-4">SSL</th>
                    <th className="py-3 px-4">রাউটিং</th>
                    <th className="py-3 px-4">যুক্ত হয়েছে</th>
                    <th className="py-3 px-4 text-right">পদক্ষেপ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pageItems.map((d) => {
                    const verMeta = VERIFICATION_BN[d.verificationStatus] || VERIFICATION_BN.pending;
                    const sslMeta = SSL_BN[d.sslStatus] || SSL_BN.pending;
                    const rtMeta = ROUTING_BN[d.routingStatus] || ROUTING_BN.inactive;
                    const busy = actionBusyId === d.id;
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{d.domain}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{DOMAIN_TYPE_BN[d.domainType] || 'ডোমেইন'}</span>
                            {d.isPrimary && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                                প্রধান
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{d.storeName || d.storeSlug || '—'}</div>
                          {d.storeSlug && onOpenStorefront && (
                            <button
                              type="button"
                              onClick={() => onOpenStorefront(d.storeSlug!)}
                              className="inline-flex items-center gap-1 text-[11px] text-[#990000] hover:underline mt-0.5 cursor-pointer"
                            >
                              স্টোর দেখুন <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${verMeta.cls}`}>
                            {verMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${sslMeta.cls}`}>
                            {d.sslStatus === 'active' ? <Lock className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {sslMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${rtMeta.cls}`}>
                            {rtMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{d.createdAt ? formatBnDate(d.createdAt) : '—'}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setInspectDomain(d)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                            >
                              DNS নির্দেশনা
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleVerify(d)}
                              className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              যাচাই
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setSuspendTarget(d);
                                setSuspendReason('');
                              }}
                              className="h-8 px-2.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              {d.routingStatus === 'suspended' ? 'চালু করুন' : 'স্থগিত'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              aria-label={`${d.domain} মুছে ফেলুন`}
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: 'ডোমেইন মুছে ফেলুন',
                                  targetName: d.domain,
                                  description: `${d.domain} স্থায়ীভাবে মুছে যাবে এবং এই ডোমেইন দিয়ে স্টোর খোলা যাবে না।`,
                                  confirmLabel: 'মুছে ফেলুন',
                                  tone: 'danger',
                                  onConfirm: async () => handleDeleteDomain(d),
                                })
                              }
                              className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {pageItems.map((d) => {
                const verMeta = VERIFICATION_BN[d.verificationStatus] || VERIFICATION_BN.pending;
                const sslMeta = SSL_BN[d.sslStatus] || SSL_BN.pending;
                const rtMeta = ROUTING_BN[d.routingStatus] || ROUTING_BN.inactive;
                const busy = actionBusyId === d.id;
                return (
                  <div key={d.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900 break-all">{d.domain}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {d.storeName || d.storeSlug || 'স্টোর অজানা'} · {DOMAIN_TYPE_BN[d.domainType] || 'ডোমেইন'}
                        </div>
                      </div>
                      {d.storeSlug && onOpenStorefront && (
                        <button
                          type="button"
                          onClick={() => onOpenStorefront(d.storeSlug!)}
                          className="text-xs font-semibold text-[#990000] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          স্টোর <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${verMeta.cls}`}>{verMeta.label}</span>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${sslMeta.cls}`}>{sslMeta.label}</span>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${rtMeta.cls}`}>{rtMeta.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectDomain(d)}
                        className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        DNS নির্দেশনা
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleVerify(d)}
                        className="h-9 px-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        যাচাই
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setSuspendTarget(d);
                          setSuspendReason('');
                        }}
                        className="h-9 px-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        {d.routingStatus === 'suspended' ? 'চালু করুন' : 'স্থগিত'}
                      </button>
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

      {/* DNS Instructions & History Drawer */}
      {inspectDomain && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex justify-end">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-xl flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#990000]">DNS ও SSL নির্দেশনা</div>
                <h3 className="text-base font-bold text-slate-900 break-all mt-0.5">{inspectDomain.domain}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{inspectDomain.storeName || inspectDomain.storeSlug || '—'}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectDomain(null)}
                aria-label="বন্ধ করুন"
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionBusyId === inspectDomain.id}
                  onClick={() => handleVerify(inspectDomain)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  DNS যাচাই করুন
                </button>
                <button
                  type="button"
                  disabled={actionBusyId === inspectDomain.id}
                  onClick={() => handleRetrySsl(inspectDomain)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  SSL পুনরায় চেষ্টা
                </button>
                <button
                  type="button"
                  disabled={actionBusyId === inspectDomain.id}
                  onClick={() => {
                    setSuspendTarget(inspectDomain);
                    setSuspendReason('');
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {inspectDomain.routingStatus === 'suspended' ? 'পুনরায় চালু' : 'স্থগিত করুন'}
                </button>
              </div>

              {inspectDomain.errorMessage && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <strong>সর্বশেষ ত্রুটি:</strong> {inspectDomain.errorMessage}
                </div>
              )}

              {/* Copyable DNS Records */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800">প্রয়োজনীয় DNS রেকর্ডসমূহ</h4>
                <p className="text-xs text-slate-500">
                  ডোমেইন প্রোভাইডারের DNS প্যানেলে নিচের রেকর্ডগুলো যোগ করে কপি বাটনে ক্লিক করুন।
                </p>
                {inspectDnsRecords.map((rec, idx) => (
                  <div key={`${rec.type}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">{rec.type}</span>
                      <span className="text-[11px] text-slate-500">TTL: {rec.ttl}</span>
                    </div>
                    <p className="text-[11px] text-slate-600">{rec.purposeBn}</p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 block">হোস্ট / নাম</span>
                          <code className="font-mono text-[11px] text-slate-800 break-all">{rec.name}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(rec.name, `name-${idx}`)}
                          aria-label="হোস্ট নাম কপি করুন"
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600 shrink-0 cursor-pointer"
                        >
                          {copiedKey === `name-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 block">মান / ভ্যালু</span>
                          <code className="font-mono text-[11px] text-slate-800 break-all">{rec.value}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(rec.value, `val-${idx}`)}
                          aria-label="মান কপি করুন"
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600 shrink-0 cursor-pointer"
                        >
                          {copiedKey === `val-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* History */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  কার্যক্রমের ইতিহাস
                </h4>
                {Array.isArray(inspectDomain.history) && inspectDomain.history.length > 0 ? (
                  <div className="space-y-2">
                    {inspectDomain.history
                      .slice()
                      .reverse()
                      .map((ev: DomainHistoryEvent) => (
                        <div key={ev.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800">{HISTORY_ACTION_BN[ev.action] || 'ইভেন্ট'}</span>
                            <span className="text-[11px] text-slate-400">{formatBnDate(ev.timestamp)}</span>
                          </div>
                          {ev.details && <p className="text-slate-500 mt-1">{ev.details}</p>}
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">এখনো কোনো কার্যক্রমের রেকর্ড নেই।</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Reactivate Reason Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {suspendTarget.routingStatus === 'suspended' ? 'ডোমেইন পুনরায় চালু করুন' : 'ডোমেইন স্থগিত করুন'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                লক্ষ্য ডোমেইন: <strong className="text-slate-900">{suspendTarget.domain}</strong>
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">কারণ লিখুন (ঐচ্ছিক)</label>
              <textarea
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="উদাহরণ: নীতিমালা পর্যালোচনা বা সেলার অনুরোধ"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#990000]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={actionBusyId === suspendTarget.id}
                onClick={handleConfirmSuspend}
                className={`h-9 px-4 rounded-lg text-white text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                  suspendTarget.routingStatus === 'suspended' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {suspendTarget.routingStatus === 'suspended' ? 'চালু নিশ্চিত করুন' : 'স্থগিত নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
