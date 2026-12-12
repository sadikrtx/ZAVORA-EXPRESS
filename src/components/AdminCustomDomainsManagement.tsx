import React, { useState, useEffect, useMemo } from 'react';
import {
  Globe,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  Lock,
  Ban,
  Trash2,
  Check,
  Copy,
  History,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { LanguageCode } from '../locales/translations';
import { CustomDomainItem, RequiredDnsRecord, getRequiredDnsRecords } from '../utils/customDomainManager';

interface AdminCustomDomainsManagementProps {
  lang: LanguageCode;
  token: string;
  onOpenStorefront?: (slug: string) => void;
}

export const AdminCustomDomainsManagement: React.FC<
  AdminCustomDomainsManagementProps
> = ({ lang, token, onOpenStorefront }) => {
  const [domains, setDomains] = useState<CustomDomainItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVerification, setFilterVerification] = useState('ALL');
  const [filterRouting, setFilterRouting] = useState('ALL');
  const [filterSsl, setFilterSsl] = useState('ALL');

  // Modal State
  const [inspectDomain, setInspectDomain] = useState<CustomDomainItem | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<CustomDomainItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('Platform compliance policy review');
  const [deleteTarget, setDeleteTarget] = useState<CustomDomainItem | null>(null);

  // Busy states
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const loadDomains = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/domains', { headers: authHeaders });
      const data = await res.json();
      if (res.ok && Array.isArray(data.domains)) {
        setDomains(data.domains);
      }
    } catch {
      // quiet
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDomains();
  }, []);

  // Filtered domains
  const filteredDomains = useMemo(() => {
    return domains.filter((d) => {
      if (filterVerification !== 'ALL' && d.verificationStatus !== filterVerification) {
        return false;
      }
      if (filterRouting !== 'ALL' && d.routingStatus !== filterRouting) {
        return false;
      }
      if (filterSsl !== 'ALL' && d.sslStatus !== filterSsl) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const domMatch = d.domain.toLowerCase().includes(q);
        const storeMatch = (d.storeName || '').toLowerCase().includes(q) || (d.storeSlug || '').toLowerCase().includes(q);
        const ownerMatch = (d.ownerUid || '').toLowerCase().includes(q);
        if (!domMatch && !storeMatch && !ownerMatch) return false;
      }
      return true;
    });
  }, [domains, filterVerification, filterRouting, filterSsl, searchQuery]);

  // Statistics
  const totalCount = domains.length;
  const verifiedCount = domains.filter((d) => d.verificationStatus === 'verified').length;
  const pendingCount = domains.filter((d) => d.verificationStatus === 'pending').length;
  const sslActiveCount = domains.filter((d) => d.sslStatus === 'active').length;
  const suspendedCount = domains.filter((d) => d.routingStatus === 'suspended').length;

  // Actions
  const handleVerifyOnBehalf = async (domainId: number, allowSimulated = false) => {
    setActionBusyId(domainId);
    try {
      const res = await fetch(`/api/admin/domains/${domainId}/verify`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ allowSimulatedSuccess: allowSimulated }),
      });
      const data = await res.json();
      if (res.ok && data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === domainId ? data.domain : d)));
        if (inspectDomain?.id === domainId) setInspectDomain(data.domain);
      }
    } catch {
      // quiet
    } finally {
      setActionBusyId(null);
    }
  };

  const handleToggleSuspend = async () => {
    if (!suspendTarget) return;
    const nextSuspended = suspendTarget.routingStatus !== 'suspended';
    setActionBusyId(suspendTarget.id);
    try {
      const res = await fetch(`/api/admin/domains/${suspendTarget.id}/suspend`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          suspended: nextSuspended,
          reason: suspendReason,
        }),
      });
      const data = await res.json();
      if (res.ok && data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === suspendTarget.id ? data.domain : d)));
        setSuspendTarget(null);
      }
    } catch {
      // quiet
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRetrySsl = async (domainId: number) => {
    setActionBusyId(domainId);
    try {
      const res = await fetch(`/api/admin/domains/${domainId}/retry-ssl`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === domainId ? data.domain : d)));
      }
    } catch {
      // quiet
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteDomainOverride = async () => {
    if (!deleteTarget) return;
    setActionBusyId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/domains/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        setDomains((prev) => prev.filter((d) => d.id !== deleteTarget.id));
        setDeleteTarget(null);
      }
    } catch {
      // quiet
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {lang === 'bn' ? 'কাস্টম ডোমেইন সেন্ট্রাল গভর্নেন্স' : 'Custom Domains Central Governance'}
              </h1>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'সকল রিসেলার ও টেন্যান্টের সংযুক্ত ডোমেইন, ডিএনএস স্ট্যাটাস ও এসএসএল ট্র্যাকিং'
                  : 'Multi-tenant custom domain routing, verification status, and TLS provisioning across all stores'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadDomains}
            className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-xl border border-slate-200 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {/* 2. KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 mt-6 pt-5 border-t border-slate-100">
          <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
              {lang === 'bn' ? 'মোট ডোমেইন' : 'Total Domains'}
            </span>
            <div className="text-xl font-bold text-slate-900">{totalCount}</div>
          </div>

          <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200/60">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase block mb-1">
              {lang === 'bn' ? 'ভেরিফাইড ও সক্রিয়' : 'Verified & Active'}
            </span>
            <div className="text-xl font-bold text-emerald-800">{verifiedCount}</div>
          </div>

          <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/60">
            <span className="text-[11px] font-semibold text-amber-700 uppercase block mb-1">
              {lang === 'bn' ? 'ভেরিফিকেশন অপেক্ষমান' : 'Pending Verification'}
            </span>
            <div className="text-xl font-bold text-amber-800">{pendingCount}</div>
          </div>

          <div className="bg-purple-50/60 p-3.5 rounded-xl border border-purple-200/60">
            <span className="text-[11px] font-semibold text-purple-700 uppercase block mb-1">
              {lang === 'bn' ? 'এসএসএল এনক্রিপ্টেড' : 'TLS 1.3 Active'}
            </span>
            <div className="text-xl font-bold text-purple-800">{sslActiveCount}</div>
          </div>

          <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-200/60">
            <span className="text-[11px] font-semibold text-rose-700 uppercase block mb-1">
              {lang === 'bn' ? 'স্থগিত (Suspended)' : 'Suspended'}
            </span>
            <div className="text-xl font-bold text-rose-800">{suspendedCount}</div>
          </div>
        </div>
      </div>

      {/* 3. Search & Filters Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'ডোমেইন, স্টোর নাম, বা স্লাগ দিয়ে খুঁজুন...'
                : 'Search by domain name, store name, or slug...'
            }
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-purple-600/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Verification filter */}
          <select
            value={filterVerification}
            onChange={(e) => setFilterVerification(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="ALL">Verification: All</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>

          {/* Routing filter */}
          <select
            value={filterRouting}
            onChange={(e) => setFilterRouting(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="ALL">Routing: All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>

          {/* SSL filter */}
          <select
            value={filterSsl}
            onChange={(e) => setFilterSsl(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="ALL">SSL: All</option>
            <option value="active">Active SSL</option>
            <option value="pending">Pending SSL</option>
          </select>
        </div>
      </div>

      {/* 4. Domains Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
        {loading ? (
          <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-xs">
            <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
            <span>Loading domains...</span>
          </div>
        ) : filteredDomains.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No matching custom domains found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50/80">
                  <th className="py-3 px-3 rounded-l-lg">Domain</th>
                  <th className="py-3 px-3">Store / Tenant</th>
                  <th className="py-3 px-3">Reseller Owner</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-3">Routing</th>
                  <th className="py-3 px-3">SSL</th>
                  <th className="py-3 px-3.5 text-right rounded-r-lg">Admin Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDomains.map((dom) => (
                  <tr key={dom.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Domain & Primary badge */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">{dom.domain}</span>
                        {dom.isPrimary && (
                          <span className="bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded text-[10px]">
                            PRIMARY
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono capitalize">
                        {dom.domainType}
                      </span>
                    </td>

                    {/* Store Info */}
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-800">{dom.storeName}</div>
                      <div className="text-[11px] text-purple-600 flex items-center gap-1">
                        <span>/store/{dom.storeSlug}</span>
                        {onOpenStorefront && dom.storeSlug && (
                          <button
                            type="button"
                            onClick={() => onOpenStorefront(dom.storeSlug!)}
                            className="hover:text-purple-800"
                            aria-label={`Open store /store/${dom.storeSlug}`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Owner */}
                    <td className="py-3.5 px-3">
                      <div className="text-slate-800 font-medium">
                        {(dom as any).ownerName || dom.ownerUid}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {(dom as any).ownerEmail || '—'}
                      </div>
                    </td>

                    {/* Verification Status */}
                    <td className="py-3.5 px-3">
                      {dom.verificationStatus === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Verified
                        </span>
                      ) : dom.verificationStatus === 'failed' ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full font-semibold text-[11px]">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-semibold text-[11px]">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Pending
                        </span>
                      )}
                    </td>

                    {/* Routing Status */}
                    <td className="py-3.5 px-3">
                      {dom.routingStatus === 'suspended' ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full font-bold text-[11px]">
                          <Ban className="w-3 h-3 text-rose-600" />
                          Suspended
                        </span>
                      ) : dom.routingStatus === 'active' ? (
                        <span className="text-emerald-700 font-medium text-[11px]">
                          ● Active
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Inactive</span>
                      )}
                    </td>

                    {/* SSL */}
                    <td className="py-3.5 px-3">
                      {dom.sslStatus === 'active' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium text-[11px]">
                          <Lock className="w-3 h-3 text-emerald-600" />
                          TLS 1.3
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Pending</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Inspect details & DNS */}
                        <button
                          type="button"
                          onClick={() => setInspectDomain(dom)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-purple-700 hover:bg-purple-50 rounded-lg border border-slate-200 transition-colors"
                        >
                          Inspect
                        </button>

                        {/* Admin verify */}
                        <button
                          type="button"
                          disabled={actionBusyId === dom.id}
                          onClick={() => handleVerifyOnBehalf(dom.id, false)}
                          className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
                          title="Trigger live DNS verification"
                        >
                          Verify
                        </button>

                        {/* Suspend / Restore toggle */}
                        <button
                          type="button"
                          onClick={() => setSuspendTarget(dom)}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            dom.routingStatus === 'suspended'
                              ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                              : 'text-amber-700 border-amber-200 hover:bg-amber-50'
                          }`}
                          title={dom.routingStatus === 'suspended' ? 'Restore routing' : 'Suspend domain'}
                          aria-label={dom.routingStatus === 'suspended' ? 'Restore domain routing' : 'Suspend domain routing'}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>

                        {/* Remove override */}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(dom)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 border border-slate-200 transition-colors"
                          title="Remove domain"
                          aria-label="Remove domain"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: Inspect Domain DNS & Timeline */}
      {inspectDomain && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-bold text-slate-900">{inspectDomain.domain}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectDomain(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Required DNS Records */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Required DNS Records</h4>
              <div className="space-y-2">
                {getRequiredDnsRecords(inspectDomain.domain, inspectDomain.verificationToken, inspectDomain.domainType).map((rec: RequiredDnsRecord, rIdx: number) => (
                  <div key={rIdx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded text-[10px]">
                          {rec.type}
                        </span>
                        <span className="font-mono text-slate-800">{rec.name}</span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 truncate" title={rec.value}>
                        Points to: {rec.value}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(rec.value, `insp_${rIdx}`)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 shrink-0"
                      aria-label="Copy DNS record target"
                    >
                      {copiedKey === `insp_${rIdx}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Audit History */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Audit History</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {inspectDomain.history && inspectDomain.history.length > 0 ? (
                  inspectDomain.history.map((h, hIdx) => (
                    <div key={hIdx} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-800 text-[11px]">
                        <span>{h.action}</span>
                        <span className="text-slate-400 font-normal">{new Date(h.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-0.5">{h.details}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">No events recorded.</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleVerifyOnBehalf(inspectDomain.id, true)}
                className="px-3 py-2 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-xl hover:bg-amber-100"
              >
                Simulate Pass (Testing)
              </button>
              <button
                type="button"
                onClick={() => setInspectDomain(null)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Suspend Domain Routing Confirmation */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {suspendTarget.routingStatus === 'suspended' ? 'Restore Domain Routing' : 'Suspend Domain Routing'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {suspendTarget.routingStatus === 'suspended'
                  ? `Restore incoming web traffic for "${suspendTarget.domain}" to store #${suspendTarget.storeId}.`
                  : `Suspend incoming web traffic for "${suspendTarget.domain}". Visitors will see a compliance notice.`}
              </p>
            </div>

            {suspendTarget.routingStatus !== 'suspended' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Suspension Reason</label>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleToggleSuspend}
                className="px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-xl"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Force Remove Domain Override */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Forcibly Remove Domain</h4>
              <p className="text-xs text-slate-500 mt-1">
                Disconnect "{deleteTarget.domain}" from store #{deleteTarget.storeId}. This action is irreversible.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteDomainOverride}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl"
              >
                Remove Domain
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
