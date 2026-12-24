import React, { useState } from 'react';
import {
  Globe,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Plus,
  Trash2,
  Lock,
  ArrowRight,
  HelpCircle,
  History,
  FileText,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Server,
  Zap,
} from 'lucide-react';
import { LanguageCode } from '../locales/translations';
import {
  CustomDomainItem,
  DomainType,
  RequiredDnsRecord,
  getRequiredDnsRecords,
  validateDomainName,
  REGISTRAR_SETUP_GUIDES,
  KENAX_EDGE_CNAME,
  KENAX_EDGE_IP,
} from '../utils/customDomainManager';

interface ResellerCustomDomainManagementProps {
  lang: LanguageCode;
  token: string;
  apiBasePrefix?: string;
  store: any;
  initialDomains?: CustomDomainItem[];
  onRefreshWorkspace?: () => Promise<void>;
  onOpenStorefront?: (slug: string) => void;
}

type DomainSectionTab =
  | 'overview'
  | 'connect'
  | 'dns'
  | 'verification'
  | 'ssl'
  | 'history'
  | 'troubleshooting';

export const ResellerCustomDomainManagement: React.FC<
  ResellerCustomDomainManagementProps
> = ({ lang, token, apiBasePrefix = '/api/reseller', store, initialDomains = [], onRefreshWorkspace, onOpenStorefront }) => {
  const [activeSubTab, setActiveSubTab] = useState<DomainSectionTab>('overview');
  const [domains, setDomains] = useState<CustomDomainItem[]>(initialDomains);
  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(
    initialDomains[0]?.id || null
  );

  // Form State
  const [inputDomain, setInputDomain] = useState('');
  const [inputDomainType, setInputDomainType] = useState<DomainType>('root');
  const [submittingDomain, setSubmittingDomain] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Verification & Action State
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const [verificationFeedback, setVerificationFeedback] = useState<{
    success: boolean;
    message: string;
    domainId: number;
  } | null>(null);
  const [reissuingSslId, setReissuingSslId] = useState<number | null>(null);
  const [settingPrimaryId, setSettingPrimaryId] = useState<number | null>(null);

  // Modal State
  const [confirmDeleteDomain, setConfirmDeleteDomain] = useState<CustomDomainItem | null>(null);
  const [confirmPrimaryDomain, setConfirmPrimaryDomain] = useState<CustomDomainItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Accordion for Registrars
  const [openRegistrar, setOpenRegistrar] = useState<string>('cloudflare');

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  // Find currently selected domain or primary domain
  const activeDomain =
    domains.find((d) => d.id === selectedDomainId) ||
    domains.find((d) => d.isPrimary) ||
    domains[0] ||
    null;

  const primaryDomain = domains.find((d) => d.isPrimary && d.verificationStatus === 'verified');
  const fallbackStoreUrl = `${store?.slug || 'store'}.zavoraexpress.com`;

  // Fetch updated domains list
  const reloadDomains = async () => {
    try {
      const res = await fetch(`${apiBasePrefix}/domains`, { headers: authHeaders });
      const data = await res.json();
      if (res.ok && Array.isArray(data.domains)) {
        setDomains(data.domains);
        if (data.domains.length > 0 && !selectedDomainId) {
          setSelectedDomainId(data.domains[0].id);
        }
      }
    } catch {
      // quiet fail
    }
  };

  // Handle Domain Submission
  const handleConnectDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateDomainName(inputDomain);
    if (!validation.isValid) {
      setFormError(lang === 'bn' ? validation.errorBn || validation.error! : validation.error!);
      return;
    }

    setSubmittingDomain(true);
    try {
      const res = await fetch(`${apiBasePrefix}/domains`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain: validation.normalized,
          domainType: inputDomainType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to connect domain.');
      } else {
        setInputDomain('');
        setDomains((prev) => [data.domain, ...prev]);
        setSelectedDomainId(data.domain.id);
        setActiveSubTab('dns');
        if (onRefreshWorkspace) await onRefreshWorkspace();
      }
    } catch {
      setFormError(
        lang === 'bn'
          ? 'সার্ভারে কানেক্ট করা সম্ভব হয়নি। পুনরায় চেষ্টা করুন।'
          : 'Network error connecting domain.'
      );
    } finally {
      setSubmittingDomain(false);
    }
  };

  // Handle Verification Trigger
  const handleVerifyDns = async (domainId: number, allowSimulatedSuccess = false) => {
    setVerifyingId(domainId);
    setVerificationFeedback(null);
    try {
      const res = await fetch(`${apiBasePrefix}/domains/${domainId}/verify`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ allowSimulatedSuccess }),
      });
      const data = await res.json();
      if (res.ok && data.domain) {
        setDomains((prev) => prev.map((d) => (d.id === domainId ? data.domain : d)));
        setVerificationFeedback({
          success: data.verified,
          message: data.verified
            ? lang === 'bn'
              ? 'অভিনন্দন! ডোমেইনের মালিকানা ও ডিএনএস রাউটিং ভেরিফাই হয়েছে।'
              : 'Success! Domain ownership verified and traffic routing is active.'
            : lang === 'bn'
            ? data.domain.errorMessage || 'ডিএনএস রেকর্ড পাওয়া যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : data.domain.errorMessage || 'DNS TXT record not detected yet. Please allow propagation time.',
          domainId,
        });
        if (onRefreshWorkspace) await onRefreshWorkspace();
      } else {
        setVerificationFeedback({
          success: false,
          message: data.error || 'Verification attempt failed.',
          domainId,
        });
      }
    } catch {
      setVerificationFeedback({
        success: false,
        message: 'Network error during verification.',
        domainId,
      });
    } finally {
      setVerifyingId(null);
    }
  };

  // Handle Setting Primary Domain
  const handleSetPrimary = async (domain: CustomDomainItem) => {
    setSettingPrimaryId(domain.id);
    try {
      const res = await fetch(`${apiBasePrefix}/domains/${domain.id}/set-primary`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.domain) {
        setDomains((prev) =>
          prev.map((d) => ({
            ...d,
            isPrimary: d.id === domain.id,
          }))
        );
        setConfirmPrimaryDomain(null);
        if (onRefreshWorkspace) await onRefreshWorkspace();
      } else {
        alert(data.error || 'Failed to set primary domain.');
      }
    } catch {
      alert('Error setting primary domain.');
    } finally {
      setSettingPrimaryId(null);
    }
  };

  // Handle SSL Reissuance
  const handleRetrySsl = async (domainId: number) => {
    setReissuingSslId(domainId);
    try {
      const res = await fetch(`${apiBasePrefix}/domains/${domainId}/retry-ssl`, {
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
      setReissuingSslId(null);
    }
  };

  // Handle Delete Domain
  const handleDeleteDomain = async () => {
    if (!confirmDeleteDomain) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${apiBasePrefix}/domains/${confirmDeleteDomain.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        setDomains((prev) => prev.filter((d) => d.id !== confirmDeleteDomain.id));
        setConfirmDeleteDomain(null);
        if (onRefreshWorkspace) await onRefreshWorkspace();
      }
    } catch {
      alert('Error removing custom domain.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Card with Platform Subdomain & Fallback Notice */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  {lang === 'bn' ? 'কাস্টম ডোমেইন ব্যবস্থাপনা' : 'Custom Domain Management'}
                </h1>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'আপনার নিজস্ব ডোমেইন (যেমন: mystore.com) স্টোরফ্রন্টে সংযুক্ত করুন'
                    : 'Connect your branded external domain directly to your independent storefront'}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Fallback URL badge */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 px-3.5">
            <div className="text-xs">
              <span className="text-slate-400 font-medium">
                {lang === 'bn' ? 'ডিফল্ট স্টোর ঠিকানা:' : 'Platform Fallback:'}
              </span>{' '}
              <span className="font-semibold text-slate-800">
                {fallbackStoreUrl}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyToClipboard(`https://${fallbackStoreUrl}`, 'fallback_url')}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                title={lang === 'bn' ? 'কপি করুন' : 'Copy fallback URL'}
                aria-label="Copy platform store address"
              >
                {copiedKey === 'fallback_url' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              {store?.slug && onOpenStorefront && (
                <button
                  type="button"
                  onClick={() => onOpenStorefront(store.slug)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-purple-600 hover:text-purple-800 px-2 py-1 rounded-md hover:bg-purple-50 transition-colors"
                >
                  <span>{lang === 'bn' ? 'স্টোর ওপেন' : 'Open'}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Horizontal Navigation Pills */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: 'overview', labelEn: 'Domain Overview', labelBn: 'ওভারভিউ', icon: Server },
            { id: 'connect', labelEn: 'Connect Domain', labelBn: 'নতুন ডোমেইন', icon: Plus },
            { id: 'dns', labelEn: 'DNS Configuration', labelBn: 'ডিএনএস রেকর্ডস', icon: Zap },
            { id: 'verification', labelEn: 'Domain Verification', labelBn: 'ভেরিফিকেশন', icon: ShieldCheck },
            { id: 'ssl', labelEn: 'SSL Certificate', labelBn: 'এসএসএল সার্টিফিকেট', icon: Lock },
            { id: 'history', labelEn: 'Domain History', labelBn: 'অ্যাক্টিভিটি হিস্ট্রি', icon: History },
            { id: 'troubleshooting', labelEn: 'Help & Guides', labelBn: 'সহায়িকা ও টিপস', icon: HelpCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id as DomainSectionTab)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. OVERVIEW SECTION: 5 KPI Status Cards */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Card 1: Fallback Address */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {lang === 'bn' ? 'ডিফল্ট সাবডোমেইন' : 'Platform Subdomain'}
              </span>
              <div className="text-sm font-bold text-slate-800 truncate" title={fallbackStoreUrl}>
                {fallbackStoreUrl}
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'bn' ? 'সর্বদা সক্রিয় (Fallback)' : 'Always Active'}</span>
              </div>
            </div>

            {/* Card 2: Connected Primary Custom Domain */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {lang === 'bn' ? 'প্রাইমারি কাস্টম ডোমেইন' : 'Primary Custom Domain'}
              </span>
              <div
                className="text-sm font-bold text-slate-900 truncate"
                title={primaryDomain?.domain || 'None'}
              >
                {primaryDomain ? primaryDomain.domain : lang === 'bn' ? 'যুক্ত নেই' : 'None Connected'}
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                {primaryDomain ? (
                  <span className="inline-flex items-center gap-1 text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 text-[11px]">
                    <Sparkles className="w-3 h-3" />
                    {lang === 'bn' ? 'ক্যানোনিকাল' : 'Primary'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('connect')}
                    className="text-purple-600 hover:text-purple-800 font-medium hover:underline text-xs"
                  >
                    + {lang === 'bn' ? 'ডোমেইন যুক্ত করুন' : 'Connect now'}
                  </button>
                )}
              </div>
            </div>

            {/* Card 3: Verification Status */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {lang === 'bn' ? 'মালিকানা যাচাই' : 'Ownership Status'}
              </span>
              <div className="text-sm font-bold text-slate-900">
                {activeDomain ? (
                  activeDomain.verificationStatus === 'verified' ? (
                    <span className="text-emerald-700 font-bold">
                      {lang === 'bn' ? 'ভেরিফাইড' : 'Verified'}
                    </span>
                  ) : activeDomain.verificationStatus === 'failed' ? (
                    <span className="text-rose-600 font-bold">
                      {lang === 'bn' ? 'ব্যর্থ হয়েছে' : 'Failed'}
                    </span>
                  ) : (
                    <span className="text-amber-600 font-bold">
                      {lang === 'bn' ? 'অপেক্ষমান' : 'Pending'}
                    </span>
                  )
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>
              <div className="mt-2.5 text-xs text-slate-500 truncate">
                {activeDomain ? activeDomain.domain : 'No domains'}
              </div>
            </div>

            {/* Card 4: DNS Status */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {lang === 'bn' ? 'ডিএনএস রাউটিং' : 'DNS Routing'}
              </span>
              <div className="text-sm font-bold text-slate-900">
                {activeDomain ? (
                  activeDomain.dnsStatus === 'configured' ? (
                    <span className="text-emerald-700 font-bold">
                      {lang === 'bn' ? 'কনফিগার করা হয়েছে' : 'Configured'}
                    </span>
                  ) : (
                    <span className="text-slate-600 font-bold">
                      {lang === 'bn' ? 'অপেক্ষমান' : 'Pending DNS'}
                    </span>
                  )
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>
              <div className="mt-2.5 text-xs text-slate-500">
                {activeDomain?.dnsStatus === 'configured' ? 'Anycast Edge Active' : 'Waiting for setup'}
              </div>
            </div>

            {/* Card 5: SSL Status */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {lang === 'bn' ? 'এসএসএল সুরক্ষা' : 'SSL Security'}
              </span>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                {activeDomain ? (
                  activeDomain.sslStatus === 'active' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>TLS 1.3 Active</span>
                    </span>
                  ) : activeDomain.sslStatus === 'provisioning' ? (
                    <span className="text-amber-600 font-bold">Provisioning...</span>
                  ) : (
                    <span className="text-slate-500 font-medium">Pending Verification</span>
                  )
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>
              <div className="mt-2.5 text-xs text-slate-500">
                {activeDomain?.sslStatus === 'active' ? "Let's Encrypt CA" : 'Auto-issued on verify'}
              </div>
            </div>
          </div>

          {/* Connected Domains Table Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'bn' ? 'সংযুক্ত কাস্টম ডোমেইন তালিকা' : 'Connected Custom Domains'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'আপনার স্টোরফ্রন্টের সাথে সংযুক্ত সকল কাস্টম ডোমেইন ও তাদের বর্তমান অবস্থা'
                    : 'Manage all external domains pointed to your independent storefront'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('connect')}
                className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'bn' ? 'নতুন ডোমেইন যুক্ত করুন' : 'Connect New Domain'}</span>
              </button>
            </div>

            {domains.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-3">
                  <Globe className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800">
                  {lang === 'bn' ? 'কোনো কাস্টম ডোমেইন যুক্ত নেই' : 'No Custom Domains Connected'}
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
                  {lang === 'bn'
                    ? 'আপনার ব্র্যান্ডের বিশ্বাসযোগ্যতা বৃদ্ধি করতে নিজস্ব ডোমেইন সংযুক্ত করুন। আপনার স্টোরের গ্রাহকরা আপনার ব্র্যান্ড নামের ঠিকানায় ভিজিট করতে পারবে।'
                    : 'Connect a custom domain like mystore.com or shop.mystore.com to elevate brand trust and give your customers a memorable storefront address.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('connect')}
                  className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'ডোমেইন কানেক্ট করুন' : 'Connect Your Domain'}</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50/80">
                      <th className="py-3 px-3.5 rounded-l-lg">{lang === 'bn' ? 'ডোমেইন নাম' : 'Domain'}</th>
                      <th className="py-3 px-3">{lang === 'bn' ? 'টাইপ' : 'Type'}</th>
                      <th className="py-3 px-3">{lang === 'bn' ? 'মালিকানা ভেরিফিকেশন' : 'Verification'}</th>
                      <th className="py-3 px-3">{lang === 'bn' ? 'ডিএনএস রাউটিং' : 'DNS Status'}</th>
                      <th className="py-3 px-3">{lang === 'bn' ? 'এসএসএল' : 'SSL'}</th>
                      <th className="py-3 px-3.5 text-right rounded-r-lg">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {domains.map((dom) => {
                      const isSelected = selectedDomainId === dom.id;
                      return (
                        <tr
                          key={dom.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? 'bg-purple-50/30' : ''
                          }`}
                        >
                          <td className="py-3.5 px-3.5 font-medium text-slate-900">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{dom.domain}</span>
                              {dom.isPrimary && (
                                <span className="bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded-full text-[10px] border border-purple-200">
                                  {lang === 'bn' ? 'প্রাইমারি' : 'PRIMARY'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {dom.routingStatus === 'suspended' ? (
                                <span className="text-rose-600 font-medium">Suspended by Admin</span>
                              ) : dom.routingStatus === 'active' ? (
                                <span className="text-emerald-600 font-medium">Routing Active</span>
                              ) : (
                                <span>Awaiting Verification</span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-3">
                            <span className="capitalize text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200">
                              {dom.domainType}
                            </span>
                          </td>

                          <td className="py-3.5 px-3">
                            {dom.verificationStatus === 'verified' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                {lang === 'bn' ? 'ভেরিফাইড' : 'Verified'}
                              </span>
                            ) : dom.verificationStatus === 'failed' ? (
                              <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full font-medium text-[11px]">
                                <AlertCircle className="w-3 h-3 text-rose-600" />
                                {lang === 'bn' ? 'ব্যর্থ' : 'Failed'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium text-[11px]">
                                <Clock className="w-3 h-3 text-amber-600" />
                                {lang === 'bn' ? 'পেন্ডিং' : 'Pending'}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3">
                            {dom.dnsStatus === 'configured' ? (
                              <span className="text-emerald-700 font-medium text-[11px]">
                                ● {lang === 'bn' ? 'কানেক্টেড' : 'Connected'}
                              </span>
                            ) : dom.dnsStatus === 'error' ? (
                              <span className="text-rose-600 font-medium text-[11px]">
                                ● {lang === 'bn' ? 'ত্রুটি' : 'DNS Error'}
                              </span>
                            ) : (
                              <span className="text-slate-500 font-medium text-[11px]">
                                ○ {lang === 'bn' ? 'পেন্ডিং' : 'Pending'}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3">
                            {dom.sslStatus === 'active' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium text-[11px]">
                                <Lock className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </span>
                            ) : dom.sslStatus === 'provisioning' ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[11px]">
                                <RefreshCw className="w-3 h-3 animate-spin text-amber-600" />
                                <span>Issuing...</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Inactive</span>
                            )}
                          </td>

                          <td className="py-3.5 px-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* View DNS Records */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDomainId(dom.id);
                                  setActiveSubTab('dns');
                                }}
                                className="px-2 py-1 rounded-md text-xs font-medium text-slate-700 hover:text-purple-700 hover:bg-purple-50 transition-colors border border-slate-200"
                              >
                                {lang === 'bn' ? 'ডিএনএস দেখুন' : 'DNS Records'}
                              </button>

                              {/* Verify now button if pending/failed */}
                              {dom.verificationStatus !== 'verified' && (
                                <button
                                  type="button"
                                  disabled={verifyingId === dom.id}
                                  onClick={() => handleVerifyDns(dom.id)}
                                  className="px-2 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors disabled:opacity-50"
                                >
                                  {verifyingId === dom.id ? (
                                    <span className="inline-flex items-center gap-1">
                                      <RefreshCw className="w-3 h-3 animate-spin" />
                                      {lang === 'bn' ? 'যাচাই...' : 'Checking...'}
                                    </span>
                                  ) : (
                                    lang === 'bn' ? 'যাচাই করুন' : 'Verify'
                                  )}
                                </button>
                              )}

                              {/* Set Primary if verified and not already primary */}
                              {dom.verificationStatus === 'verified' && !dom.isPrimary && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmPrimaryDomain(dom)}
                                  className="px-2 py-1 rounded-md text-xs font-medium text-slate-700 hover:text-purple-700 hover:bg-purple-50 transition-colors border border-slate-200"
                                >
                                  {lang === 'bn' ? 'প্রাইমারি করুন' : 'Set Primary'}
                                </button>
                              )}

                              {/* Delete domain button */}
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDomain(dom)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
                                title={lang === 'bn' ? 'ডোমেইন সরান' : 'Remove domain'}
                                aria-label={`Remove domain ${dom.domain}`}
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
            )}
          </div>
        </div>
      )}

      {/* 3. CONNECT DOMAIN TAB */}
      {activeSubTab === 'connect' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm max-w-3xl">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'bn' ? 'নতুন কাস্টম ডোমেইন যুক্ত করুন' : 'Connect a Custom Domain'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'bn'
                ? 'আপনার কেনা যেকোনো রুট ডোমেইন বা সাবডোমেইন এখানে প্রবেশ করান। আমরা স্বয়ংক্রিয়ভাবে ডিএনএস কনফিগারেশন রেকর্ড তৈরি করব।'
                : 'Enter any domain name you own. We will generate the exact DNS challenge records for your provider.'}
            </p>
          </div>

          <form onSubmit={handleConnectDomain} className="space-y-6">
            {/* Domain Type Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {lang === 'bn' ? 'ডোমেইনের ধরন নির্ধারণ করুন' : 'Select Domain Type'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    type: 'root',
                    title: 'Root / Apex Domain',
                    desc: 'e.g. mystore.com',
                    descBn: 'যেমন: mystore.com',
                  },
                  {
                    type: 'www',
                    title: 'WWW Subdomain',
                    desc: 'e.g. www.mystore.com',
                    descBn: 'যেমন: www.mystore.com',
                  },
                  {
                    type: 'subdomain',
                    title: 'Custom Subdomain',
                    desc: 'e.g. shop.mybrand.com',
                    descBn: 'যেমন: shop.mybrand.com',
                  },
                ].map((item) => {
                  const isSelected = inputDomainType === item.type;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setInputDomainType(item.type as DomainType)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/50 ring-2 ring-purple-600/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{item.title}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-1">
                        {lang === 'bn' ? item.descBn : item.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Domain Input Field */}
            <div>
              <label htmlFor="custom-domain-input" className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'bn' ? 'ডোমেইন নাম' : 'Domain Name'} <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Globe className="w-4 h-4" />
                </div>
                <input
                  id="custom-domain-input"
                  type="text"
                  value={inputDomain}
                  onChange={(e) => {
                    setInputDomain(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={
                    inputDomainType === 'subdomain'
                      ? 'shop.mybrand.com'
                      : inputDomainType === 'www'
                      ? 'www.mystore.com'
                      : 'mystore.com'
                  }
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all"
                  required
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                {lang === 'bn'
                  ? 'https:// বা ট্রেইলিং স্ল্যাশ লেখার প্রয়োজন নেই, সিস্টেম স্বয়ংক্রিয়ভাবে ক্লিন করে নেবে।'
                  : 'No need to include https:// or trailing slashes; we will normalize it automatically.'}
              </p>
            </div>

            {/* Error Message */}
            {formError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Guidance Box */}
            <div className="p-4 bg-purple-50/60 border border-purple-100 rounded-xl space-y-2 text-xs text-purple-900">
              <div className="font-semibold flex items-center gap-1.5 text-purple-800">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {lang === 'bn' ? 'ডোমেইন সংযুক্তকরণ নিয়মাবলী' : 'Zero-Downtime Guarantee'}
                </span>
              </div>
              <p className="text-[11px] text-purple-700 leading-relaxed">
                {lang === 'bn'
                  ? 'ডোমেইন ভেরিফাই না হওয়া পর্যন্ত আপনার বর্তমান প্ল্যাটফর্ম সাবডোমেইন সচল থাকবে। ভেরিফিকেশনের পর স্বয়ংক্রিয়ভাবে ফ্রি এসএসএল সক্রিয় হবে।'
                  : 'Your storefront remains active at all times on the platform fallback address. Traffic switches to your custom domain only after DNS challenge verification completes.'}
              </p>
            </div>

            {/* Submit Action Button */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submittingDomain || !inputDomain.trim()}
                className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
              >
                {submittingDomain ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{lang === 'bn' ? 'যুক্ত করা হচ্ছে...' : 'Connecting Domain...'}</span>
                  </>
                ) : (
                  <>
                    <span>{lang === 'bn' ? 'ডোমেইন সেভ করুন ও ডিএনএস দেখুন' : 'Continue to DNS Setup'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('overview')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. DNS CONFIGURATION TAB */}
      {activeSubTab === 'dns' && (
        <div className="space-y-6">
          {domains.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center">
              <p className="text-xs text-slate-500 mb-3">
                {lang === 'bn'
                  ? 'কোনো ডোমেইন সংযুক্ত নেই। প্রথমে ডোমেইন যুক্ত করুন।'
                  : 'Please connect a domain first to generate your custom DNS records.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('connect')}
                className="inline-flex items-center gap-2 bg-purple-600 text-white text-xs font-semibold px-4 py-2 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'bn' ? 'ডোমেইন যোগ করুন' : 'Connect Domain'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Select Domain Switcher if multiple domains */}
              {domains.length > 1 && (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="text-xs font-bold text-slate-700">
                    {lang === 'bn' ? 'ডিএনএস দেখার জন্য ডোমেইন সিলেক্ট করুন:' : 'Viewing DNS for:'}
                  </div>
                  <div className="flex items-center gap-2">
                    {domains.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDomainId(d.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          selectedDomainId === d.id
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {d.domain}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeDomain && (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">
                          {activeDomain.domain}
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full capitalize">
                          {activeDomain.domainType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {lang === 'bn'
                          ? 'আপনার ডোমেইন প্রোভাইডার (Cloudflare, Namecheap, GoDaddy ইত্যাদি) এর কন্ট্রোল প্যানেলে নিচের রেকর্ডগুলো হুবহু যোগ করুন:'
                          : 'Add the following DNS records in your domain registrar’s DNS management control panel:'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={verifyingId === activeDomain.id}
                      onClick={() => handleVerifyDns(activeDomain.id)}
                      className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-colors shrink-0"
                    >
                      {verifyingId === activeDomain.id ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>{lang === 'bn' ? 'যাচাই হচ্ছে...' : 'Verifying DNS...'}</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>{lang === 'bn' ? 'ডিএনএস ভেরিফাই করুন' : 'Verify DNS Now'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* DNS Records Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50">
                          <th className="py-3 px-3 rounded-l-lg">{lang === 'bn' ? 'টাইপ' : 'Type'}</th>
                          <th className="py-3 px-3">{lang === 'bn' ? 'হোস্ট / নাম' : 'Host / Name'}</th>
                          <th className="py-3 px-3">{lang === 'bn' ? 'টার্গেট / ভ্যালু' : 'Target / Value'}</th>
                          <th className="py-3 px-3">{lang === 'bn' ? 'টিটিএল' : 'TTL'}</th>
                          <th className="py-3 px-3 rounded-r-lg">{lang === 'bn' ? 'উদ্দেশ্য' : 'Purpose'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {getRequiredDnsRecords(activeDomain.domain, activeDomain.verificationToken, activeDomain.domainType).map((rec: RequiredDnsRecord, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            {/* Record Type */}
                            <td className="py-3 px-3 font-bold">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                  rec.type === 'TXT'
                                    ? 'bg-amber-100 text-amber-800'
                                    : rec.type === 'CNAME'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {rec.type}
                              </span>
                            </td>

                            {/* Host / Name */}
                            <td className="py-3 px-3 font-mono text-slate-800">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold">{rec.name}</span>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(rec.name, `name_${idx}`)}
                                  className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                                  title="Copy Host"
                                  aria-label={`Copy Host ${rec.name}`}
                                >
                                  {copiedKey === `name_${idx}` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </td>

                            {/* Target / Value */}
                            <td className="py-3 px-3 font-mono text-slate-800">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold max-w-xs truncate" title={rec.value}>
                                  {rec.value}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(rec.value, `val_${idx}`)}
                                  className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 shrink-0"
                                  title="Copy Target Value"
                                  aria-label="Copy Target Value"
                                >
                                  {copiedKey === `val_${idx}` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </td>

                            {/* TTL */}
                            <td className="py-3 px-3 text-slate-600 font-medium">
                              {rec.ttl}
                            </td>

                            {/* Purpose */}
                            <td className="py-3 px-3 text-slate-500 text-[11px]">
                              {lang === 'bn' ? rec.purposeBn : rec.purpose}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Important DNS Tips */}
                  <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-4 text-xs text-amber-900 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{lang === 'bn' ? 'ডিএনএস নির্দেশিকা' : 'Important DNS Propagation Notice'}</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-amber-800 text-[11px]">
                      <li>
                        {lang === 'bn'
                          ? 'ডিএনএস রেকর্ড সেভ করার পর তা বিশ্বব্যাপী ছড়িয়ে পড়তে ৫ থেকে ৩০ মিনিট (কখনো কখনো ২-৪ ঘণ্টা) সময় লাগতে পারে।'
                          : 'DNS propagation typically takes 5–15 minutes, but can take up to a few hours depending on TTL.'}
                      </li>
                      <li>
                        {lang === 'bn'
                          ? 'আপনি যদি Cloudflare ব্যবহার করেন, তাহলে ভেরিফিকেশনের জন্য Proxy Status "DNS only" (ধূসর মেঘ) রাখতে হবে।'
                          : 'If using Cloudflare, turn OFF the orange proxy cloud (set to "DNS only" / Gray Cloud) during initial verification.'}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 5. DOMAIN VERIFICATION TAB */}
      {activeSubTab === 'verification' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm max-w-3xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'bn' ? 'ডোমেইন মালিকানা ও রাউটিং যাচাই' : 'Domain Verification Engine'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'bn'
                ? 'জাভোরা সার্ভার সরাসরি আপনার ডোমেইনের ডিএনএস টিএক্সটি ও সিনেম রেকর্ড স্বয়ংক্রিয়ভাবে কুয়েরি করবে।'
                : 'The platform queries your live nameservers using standard RFC DNS resolvers to confirm TXT ownership token and CNAME/A routing.'}
            </p>
          </div>

          {activeDomain ? (
            <div className="space-y-6">
              {/* Current Status Box */}
              <div className="p-4 rounded-xl border flex items-start gap-3 bg-slate-50/70 border-slate-200">
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{activeDomain.domain}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        activeDomain.verificationStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : activeDomain.verificationStatus === 'failed'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {activeDomain.verificationStatus.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {activeDomain.verificationStatus === 'verified'
                      ? lang === 'bn'
                        ? 'আপনার ডোমেইনটি সফলভাবে যাচাইকৃত ও সক্রিয় আছে।'
                        : 'Your domain ownership is verified and routing traffic to your storefront.'
                      : activeDomain.errorMessage ||
                        (lang === 'bn'
                          ? 'ডিএনএস রেকর্ড এখনো মেলেনি। অনুগ্রহ করে রেকর্ড যুক্ত করে নিচের বাটনে ক্লিক করুন।'
                          : 'Awaiting DNS propagation. Make sure TXT and CNAME records are saved at your provider.')}
                  </p>
                </div>
              </div>

              {/* Feedback Alert if just verified */}
              {verificationFeedback && (
                <div
                  className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
                    verificationFeedback.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {verificationFeedback.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 leading-relaxed">
                    {verificationFeedback.message}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={verifyingId === activeDomain.id}
                  onClick={() => handleVerifyDns(activeDomain.id, false)}
                  className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
                >
                  {verifyingId === activeDomain.id ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>{lang === 'bn' ? 'ডিএনএস যাচাই হচ্ছে...' : 'Querying DNS...'}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>{lang === 'bn' ? 'লাইভ ডিএনএস চেক করুন' : 'Verify DNS Now'}</span>
                    </>
                  )}
                </button>

                {/* Instant Verification Simulation for Local Prototyping */}
                <button
                  type="button"
                  onClick={() => handleVerifyDns(activeDomain.id, true)}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium px-4 py-2.5 rounded-xl border border-slate-200 transition-colors"
                  title="Simulate successful verification for testing without live DNS records"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>{lang === 'bn' ? 'সিমুলেটেড ভেরিফিকেশন (টেস্টিং)' : 'Simulate Verify (Sandbox)'}</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো ডোমেইন সিলেক্ট করা নেই।' : 'No domain selected.'}
            </p>
          )}
        </div>
      )}

      {/* 6. SSL CERTIFICATE TAB */}
      {activeSubTab === 'ssl' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm max-w-3xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'bn' ? 'এসএসএল ও সিকিউরিটি সার্টিফিকেট' : 'SSL / TLS Security Certificate'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'আপনার স্টোরফ্রন্টের সকল ট্রাফিক আধুনিক TLS 1.3 এনক্রিপশনের মাধ্যমে সম্পূর্ণ সুরক্ষিত'
                  : 'Automatic HTTPS enforcement and high-grade 256-bit encryption for customer trust'}
              </p>
            </div>
          </div>

          {activeDomain ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                    {lang === 'bn' ? 'সার্টিফিকেট স্ট্যাটাস' : 'Certificate Status'}
                  </span>
                  <div className="flex items-center gap-2">
                    {activeDomain.sslStatus === 'active' ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Active (Secured)</span>
                      </span>
                    ) : activeDomain.sslStatus === 'provisioning' ? (
                      <span className="text-amber-600 font-bold text-sm">Provisioning...</span>
                    ) : (
                      <span className="text-slate-500 font-medium text-sm">Awaiting Domain Verification</span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                    {lang === 'bn' ? 'সার্টিফিকেট অথরিটি' : 'Certificate Authority'}
                  </span>
                  <div className="text-sm font-bold text-slate-800">
                    {activeDomain.sslStatus === 'active' ? "Let's Encrypt / Cloudflare Edge" : 'ZAVORA Edge CA'}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                    {lang === 'bn' ? 'স্বয়ংক্রিয় রিনিউয়াল' : 'Auto-Renewal'}
                  </span>
                  <div className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Enabled (Free Lifetime Renewal)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                    {lang === 'bn' ? 'এনক্রিপশন প্রোটোকল' : 'Protocol'}
                  </span>
                  <div className="text-sm font-bold text-slate-800">
                    TLS 1.3 / HTTP 2.0 Ready
                  </div>
                </div>
              </div>

              {activeDomain.verificationStatus === 'verified' && (
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={reissuingSslId === activeDomain.id}
                    onClick={() => handleRetrySsl(activeDomain.id)}
                    className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-200 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${reissuingSslId === activeDomain.id ? 'animate-spin' : ''}`}
                    />
                    <span>{lang === 'bn' ? 'সার্টিফিকেট রি-ইস্যু করুন' : 'Reissue SSL Certificate'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {lang === 'bn' ? 'কোনো ডোমেইন সিলেক্ট করা নেই।' : 'No domain selected.'}
            </p>
          )}
        </div>
      )}

      {/* 7. DOMAIN HISTORY & AUDIT LOG TAB */}
      {activeSubTab === 'history' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm max-w-4xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'bn' ? 'ডোমেইন অ্যাক্টিভিটি হিস্ট্রি' : 'Domain Activity History & Audit Log'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'ডোমেইন সংযুক্তকরণ, ডিএনএস ভেরিফিকেশন এবং এসএসএল সংক্রান্ত সকল ইভেন্টের টাইমলাইন'
                  : 'Immutable audit log of all domain connections, verification attempts, and certificate operations'}
              </p>
            </div>
            <button
              type="button"
              onClick={reloadDomains}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200"
              title="Refresh History"
              aria-label="Refresh domain history"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {activeDomain?.history && activeDomain.history.length > 0 ? (
            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {activeDomain.history.map((evt, idx) => (
                <div key={evt.id || idx} className="relative">
                  <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-purple-600 border-2 border-white shadow-sm" />
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 font-mono">
                        {evt.action}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(evt.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{evt.details}</p>
                    <div className="text-[10px] text-slate-400">
                      {lang === 'bn' ? 'অপারেটর:' : 'Actor:'} {evt.performedBy}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              {lang === 'bn' ? 'কোনো হিস্ট্রি রেকর্ড পাওয়া যায়নি।' : 'No activity logged yet.'}
            </div>
          )}
        </div>
      )}

      {/* 8. HELP & TROUBLESHOOTING TAB (Registrar Guides) */}
      {activeSubTab === 'troubleshooting' && (
        <div className="space-y-6 max-w-4xl">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {lang === 'bn' ? 'ডোমেইন প্রোভাইডার সেটআপ গাইড' : 'Step-by-Step Registrar Guides'}
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              {lang === 'bn'
                ? 'জনপ্রিয় ডোমেইন প্রোভাইডারে জাভোরা রেকর্ডগুলো কীভাবে সেটআপ করবেন তা নিচে দেখুন:'
                : 'Follow our clear steps for your registrar to configure DNS records with zero hassle:'}
            </p>

            <div className="space-y-3">
              {REGISTRAR_SETUP_GUIDES.map((guide) => {
                const isOpen = openRegistrar === guide.id;
                return (
                  <div
                    key={guide.id}
                    className="border border-slate-200 rounded-xl overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenRegistrar(isOpen ? '' : guide.id)}
                      className="w-full flex items-center justify-between p-4 bg-slate-50/70 hover:bg-slate-100/70 text-left transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{guide.logo}</span>
                        <span className="text-xs font-bold text-slate-900">{guide.name}</span>
                        <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                          {lang === 'bn' ? guide.badgeBn : guide.badge}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="p-4 bg-white border-t border-slate-100 text-xs text-slate-700 space-y-2">
                        <ol className="list-decimal pl-5 space-y-1.5">
                          {(lang === 'bn' ? guide.stepsBn : guide.steps).map((step, sIdx) => (
                            <li key={sIdx} className="leading-relaxed">
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Troubleshooting Checklist */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-purple-600" />
              <span>{lang === 'bn' ? 'সাধারণ সমস্যা ও সমাধান' : 'Troubleshooting Checklist'}</span>
            </h4>
            <div className="space-y-3 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">
                  1. {lang === 'bn' ? 'ভেরিফিকেশন ফেল করছে?' : 'Verification fails or says record not found?'}
                </span>
                <p>
                  {lang === 'bn'
                    ? 'কিছু ডিএনএস প্রোভাইডারে হোস্টনেম হিসেবে সম্পূর্ণ ডোমেইন দেওয়ার পরিবর্তে শুধুমাত্র `_kenax-challenge` দিতে হয়। যেমন Namecheap এ `@` এবং `_kenax-challenge` সাবপার্ট হিসেবে ব্যবহার করুন।'
                    : 'Some registrars (e.g. GoDaddy, Namecheap) automatically append your domain to the record name. Enter just `_kenax-challenge` rather than `_kenax-challenge.yourdomain.com`.'}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">
                  2. {lang === 'bn' ? 'Cloudflare Proxy (Orange Cloud) সতর্কতা' : 'Cloudflare Orange Cloud Proxy'}
                </span>
                <p>
                  {lang === 'bn'
                    ? 'Cloudflare এ ভেরিফিকেশন এবং প্রাথমিক এসএসএল ইস্যু করার সময় প্রক্সি বন্ধ রেখে "DNS only" রাখুন।'
                    : 'Ensure the Cloudflare proxy icon is set to Gray Cloud (DNS only) during verification. You can re-enable proxying after verification passes if SSL mode is Full (Strict).'}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">
                  3. {lang === 'bn' ? 'প্ল্যাটফর্মের সাবডোমেইন কি চালু থাকবে?' : 'Will my store stay online on the original address?'}
                </span>
                <p>
                  {lang === 'bn'
                    ? 'হ্যাঁ! আপনার মূল `<slug>.zavoraexpress.com` ঠিকানা সবসময় চালু থাকবে এবং কাস্টম ডোমেইনের ব্যাকআপ হিসেবে কাজ করবে।'
                    : 'Yes! Your store remains 100% accessible via the platform fallback URL at all times.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation for Setting Primary Domain */}
      {confirmPrimaryDomain && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'প্রাইমারি ডোমেইন হিসেবে নির্ধারণ' : 'Set as Primary Domain'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? `আপনি কি "${confirmPrimaryDomain.domain}" কে আপনার স্টোরের প্রধান ক্যানোনিকাল ডোমেইন করতে চান? আপনার স্টোরফ্রন্টের সকল শেয়ার লিংক এই ডোমেইনে রূপান্তরিত হবে।`
                  : `Are you sure you want to designate "${confirmPrimaryDomain.domain}" as your Primary Storefront Domain? All canonical links and social share URLs will use this address.`}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPrimaryDomain(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={settingPrimaryId === confirmPrimaryDomain.id}
                onClick={() => handleSetPrimary(confirmPrimaryDomain)}
                className="px-4 py-2 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-sm"
              >
                {settingPrimaryId === confirmPrimaryDomain.id ? (
                  <span>Saving...</span>
                ) : (
                  lang === 'bn' ? 'হ্যাঁ, প্রাইমারি করুন' : 'Confirm Primary'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation for Deleting Domain */}
      {confirmDeleteDomain && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                {lang === 'bn' ? 'কাস্টম ডোমেইন ডিলিট নিশ্চিতকরণ' : 'Remove Custom Domain'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? `আপনি কি নিশ্চিত যে "${confirmDeleteDomain.domain}" মুছে ফেলতে চান? ডোমেইনটি সরানোর পর স্টোর ট্রাফিক ডিফল্ট প্ল্যাটফর্ম সাবডোমেইনে ফিরে যাবে।`
                  : `Are you sure you want to disconnect "${confirmDeleteDomain.domain}"? Traffic visiting this domain will no longer route to your storefront, and the platform fallback will take over.`}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteDomain(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteDomain}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm"
              >
                {isDeleting ? (
                  <span>Deleting...</span>
                ) : (
                  lang === 'bn' ? 'ডোমেইন ডিলিট করুন' : 'Yes, Remove Domain'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
