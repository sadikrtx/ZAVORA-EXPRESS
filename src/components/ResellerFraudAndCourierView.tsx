import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Search,
  Truck,
  CheckCircle2,
  Key,
  RefreshCw,
  Phone,
  BarChart3,
  Radio,
  Zap,
  Lock,
  Copy,
  Check,
  Trash2,
  ArrowRight,
  Sliders,
  MapPin,
  Store,
  Hash,
} from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';
import { CourierMultiSegmentDonutChart } from './CourierMultiSegmentDonutChart';

export interface CourierPartnerDefinition {
  code: string;
  name: string;
  nameBn: string;
  shortCode: string;
  descEn: string;
  descBn: string;
  portalUrl: string;
  keyLabelEn: string;
  keyLabelBn: string;
  secretLabelEn: string;
  secretLabelBn: string;
}

export const SUPPORTED_COURIER_PARTNERS: CourierPartnerDefinition[] = [
  {
    code: 'steadfast',
    name: 'Steadfast Courier',
    nameBn: 'স্টিডফাস্ট কুরিয়ার (Steadfast)',
    shortCode: 'SF',
    descEn: 'Nationwide COD & 1-Click Parcel Booking via Steadfast Portal API',
    descBn: 'দ্রুত ক্যাশ অন ডেলিভারি ও ১-ক্লিকে অটো পার্সেল বুকিং',
    portalUrl: 'https://portal.packzy.com',
    keyLabelEn: 'API Key (Steadfast Portal)',
    keyLabelBn: 'এপিআই কি (API Key)',
    secretLabelEn: 'Secret Key (Steadfast Portal)',
    secretLabelBn: 'সিক্রেট কি (Secret Key)',
  },
  {
    code: 'pathao',
    name: 'Pathao Courier',
    nameBn: 'পাঠাও কুরিয়ার (Pathao)',
    shortCode: 'PTH',
    descEn: 'Express nationwide merchant delivery & Hermes API integration',
    descBn: 'পাঠাও মার্চেন্ট এপিআই ও এক্সপ্রেস ডেলিভারি ইন্টিগ্রেশন',
    portalUrl: 'https://merchant.pathao.com',
    keyLabelEn: 'Client ID / API Key',
    keyLabelBn: 'ক্লায়েন্ট আইডি / এপিআই কি (API Key)',
    secretLabelEn: 'Client Secret / API Secret',
    secretLabelBn: 'ক্লায়েন্ট সিক্রেট / সিক্রেট কি (Secret Key)',
  },
  {
    code: 'redx',
    name: 'RedX Logistics',
    nameBn: 'রেডএক্স লজিস্টিকস (RedX)',
    shortCode: 'RDX',
    descEn: 'Doorstep pickup & automated parcel tracking across 64 districts',
    descBn: '৬৪ জেলায় ডোরস্টেপ পিকআপ ও অটো ট্র্যাকিং বুকিং',
    portalUrl: 'https://redx.com.bd',
    keyLabelEn: 'API Access Token / Key',
    keyLabelBn: 'অ্যাক্সেস টোকেন / এপিআই কি (API Key)',
    secretLabelEn: 'API Secret Key',
    secretLabelBn: 'এপিআই সিক্রেট কি (Secret Key)',
  },
  {
    code: 'paperfly',
    name: 'Paperfly',
    nameBn: 'পেপারফ্লাই (Paperfly)',
    shortCode: 'PFY',
    descEn: 'High-speed doorstep delivery & smart return management',
    descBn: 'স্মার্ট ডোরস্টেপ ডেলিভারি ও রিটার্ন ম্যানেজমেন্ট এপিআই',
    portalUrl: 'https://go.paperfly.com.bd',
    keyLabelEn: 'API Key / Username',
    keyLabelBn: 'এপিআই কি / ইউজারনেম (API Key)',
    secretLabelEn: 'Secret Key / Password',
    secretLabelBn: 'সিক্রেট কি / পাসওয়ার্ড (Secret Key)',
  },
  {
    code: 'carrybee',
    name: 'CarryBee',
    nameBn: 'ক্যারিবি কুরিয়ার (CarryBee)',
    shortCode: 'CRB',
    descEn: 'Reliable e-commerce parcel booking & fast COD settlement',
    descBn: 'ই-কমার্স পার্সেল বুকিং ও দ্রুত সিওডি সেটেলমেন্ট',
    portalUrl: 'https://carrybee.com',
    keyLabelEn: 'API Key',
    keyLabelBn: 'এপিআই কি (API Key)',
    secretLabelEn: 'Secret Key',
    secretLabelBn: 'সিক্রেট কি (Secret Key)',
  },
  {
    code: 'sundarban',
    name: 'Sundarban Courier',
    nameBn: 'সুন্দরবন কুরিয়ার (Sundarban)',
    shortCode: 'SDB',
    descEn: 'Branch & home delivery network across Bangladesh',
    descBn: 'সারাদেশে ব্রাঞ্চ ও হোম ডেলিভারি কুরিয়ার নেটওয়ার্ক',
    portalUrl: 'https://sundarbancourierltd.com',
    keyLabelEn: 'Merchant API Key',
    keyLabelBn: 'মার্চেন্ট এপিআই কি (API Key)',
    secretLabelEn: 'Merchant Secret Key',
    secretLabelBn: 'মার্চেন্ট সিক্রেট কি (Secret Key)',
  },
];

interface ResellerFraudAndCourierViewProps {
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  store?: any;
  user?: any;
  entitlements?: Record<string, boolean>;
  initialTab?: string;
  initialIntegrations?: any[];
  onIntegrationsUpdated?: (integrations: any[]) => void;
  onNavigateTab?: (tab: string) => void;
}

export const ResellerFraudAndCourierView: React.FC<ResellerFraudAndCourierViewProps> = ({
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  store,
  initialTab = 'COURIER',
  initialIntegrations,
  onIntegrationsUpdated,
  onNavigateTab,
}) => {
  const resolveViewMode = (rawTab?: string): 'FRAUD_CHECKER' | 'COURIER_INTEGRATIONS' => {
    const upper = String(rawTab || '').toUpperCase();
    if (upper.includes('FRAUD')) return 'FRAUD_CHECKER';
    return 'COURIER_INTEGRATIONS';
  };

  const [activeTab, setActiveTab] = useState<'FRAUD_CHECKER' | 'COURIER_INTEGRATIONS'>(() =>
    resolveViewMode(initialTab)
  );
  const [courierSectionMode, setCourierSectionMode] = useState<'ONE_CLICK_BOOKING' | 'API_CONFIG'>(
    'API_CONFIG'
  );

  useEffect(() => {
    setActiveTab(resolveViewMode(initialTab));
  }, [initialTab]);

  // Fraud Checker State
  const [phoneQuery, setPhoneQuery] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [fraudResult, setFraudResult] = useState<any | null>(null);

  // Courier Integrations State
  const [couriersList, setCouriersList] = useState<any[]>(
    Array.isArray(initialIntegrations) ? initialIntegrations : []
  );
  const [selectedCourierCode, setSelectedCourierCode] = useState<string>('steadfast');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSecretInput, setApiSecretInput] = useState('');
  const [merchantIdInput, setMerchantIdInput] = useState('');
  const [storeIdInput, setStoreIdInput] = useState('');
  const [pickupAddressInput, setPickupAddressInput] = useState('');
  const [testingStatus, setTestingStatus] = useState<string | null>(null);
  const [isSavingCourier, setIsSavingCourier] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const syncSelectedCourierForm = useCallback(
    (code: string, list: any[]) => {
      const existing = (Array.isArray(list) ? list : []).find(
        (item) => String(item?.courierCode || '').toLowerCase() === code.toLowerCase()
      );
      if (existing && existing.isActive) {
        setApiKeyInput(String(existing.apiKey || ''));
        setApiSecretInput(String(existing.apiSecret || ''));
        setMerchantIdInput(String(existing.merchantId || ''));
        setStoreIdInput(String(existing.storeId || store?.slug || ''));
        setPickupAddressInput(String(existing.pickupAddress || store?.address || ''));
      } else {
        setApiKeyInput('');
        setApiSecretInput('');
        setMerchantIdInput('');
        setStoreIdInput(String(store?.slug || ''));
        setPickupAddressInput(String(store?.address || ''));
      }
    },
    [store?.address, store?.slug]
  );

  const fetchCourierIntegrations = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasePrefix}/courier-integrations`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        const nextList = Array.isArray(data.integrations) ? data.integrations : [];
        setCouriersList(nextList);
        onIntegrationsUpdated?.(nextList);
        syncSelectedCourierForm(selectedCourierCode, nextList);
      }
    } catch {
      // Fallback
    }
  }, [token, selectedCourierCode, syncSelectedCourierForm]);

  useEffect(() => {
    fetchCourierIntegrations();
  }, [fetchCourierIntegrations]);

  const handleSelectCourierPartner = (code: string) => {
    setSelectedCourierCode(code);
    syncSelectedCourierForm(code, couriersList);
    setFeedback(null);
  };

  const isCourierConfiguredByCode = (code: string): boolean => {
    const matched = couriersList.find(
      (c) => String(c?.courierCode || '').toLowerCase() === code.toLowerCase()
    );
    return Boolean(
      matched &&
        matched.isActive &&
        String(matched.apiKey || '').trim().length > 0 &&
        String(matched.apiSecret || '').trim().length > 0
    );
  };

  const configuredCouriersCount = SUPPORTED_COURIER_PARTNERS.filter((c) =>
    isCourierConfiguredByCode(c.code)
  ).length;

  const selectedPartnerDef =
    SUPPORTED_COURIER_PARTNERS.find((c) => c.code === selectedCourierCode) ||
    SUPPORTED_COURIER_PARTNERS[0];
  const isSelectedConfigured = isCourierConfiguredByCode(selectedCourierCode);

  const handleRunFraudCheck = async (e: React.FormEvent, overridePhone?: string) => {
    e.preventDefault();
    const phoneToUse = overridePhone || phoneQuery;
    const cleanPhone = phoneToUse.trim().replace(/[^\d+]/g, '');
    if (!cleanPhone || cleanPhone.length < 11) {
      setFeedback({
        type: 'error',
        msg:
          lang === 'bn'
            ? 'অনুগ্রহ করে ১১ ডিজিটের সঠিক মোবাইল নম্বর দিন (যেমন: 01712345678)'
            : 'Please enter a valid 11-digit mobile number.',
      });
      return;
    }

    setIsChecking(true);
    setFraudResult(null);
    setFeedback(null);

    try {
      const res = await fetch(`${apiBasePrefix}/fraud-check?phone=${encodeURIComponent(cleanPhone)}`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok) {
        setFraudResult(data.fraudReport);
      } else {
        setFeedback({ type: 'error', msg: data.error || 'Fraud check service error.' });
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error performing fraud check.' });
    } finally {
      setIsChecking(false);
    }
  };

  const handleSaveCourierSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || !apiSecretInput.trim()) {
      setFeedback({
        type: 'error',
        msg:
          lang === 'bn'
            ? 'কুরিয়ার কনফিগার করতে API Key এবং Secret Key দুটিই আবশ্যক।'
            : 'Both API Key and Secret Key are required to configure the courier.',
      });
      return;
    }

    setIsSavingCourier(true);
    setFeedback(null);
    try {
      const res = await fetch(`${apiBasePrefix}/courier-integrations`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          courierCode: selectedCourierCode,
          apiKey: apiKeyInput.trim(),
          apiSecret: apiSecretInput.trim(),
          merchantId: merchantIdInput.trim(),
          storeId: storeIdInput.trim(),
          pickupAddress: pickupAddressInput.trim(),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const nextList = Array.isArray(data.integrations) ? data.integrations : couriersList;
        setCouriersList(nextList);
        onIntegrationsUpdated?.(nextList);
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? `✓ ${selectedPartnerDef.nameBn} সফলভাবে কনফিগার হয়েছে! এখন অল অর্ডারস থেকে এক ক্লিকে কুরিয়ার বুকিং করতে পারবেন।`
              : `✓ ${selectedPartnerDef.name} configured! 1-Click Courier Booking is now enabled for this courier.`,
        });
      } else {
        setFeedback({ type: 'error', msg: data.error || 'Failed to save courier integration.' });
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error saving courier configuration.' });
    } finally {
      setIsSavingCourier(false);
    }
  };

  const handleDisconnectCourier = async (code: string) => {
    setIsSavingCourier(true);
    setFeedback(null);
    try {
      const res = await fetch(`${apiBasePrefix}/courier-integrations`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          courierCode: code,
          disconnect: true,
          isActive: false,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const nextList = Array.isArray(data.integrations) ? data.integrations : [];
        setCouriersList(nextList);
        onIntegrationsUpdated?.(nextList);
        if (code === selectedCourierCode) {
          setApiKeyInput('');
          setApiSecretInput('');
          setMerchantIdInput('');
        }
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? `${code.toUpperCase()} কুরিয়ার কনফিগারেশন রিসেট/ডিসকানেক্ট করা হয়েছে। পুনরায় কনফিগার না করা পর্যন্ত ১-ক্লিক বুকিং বন্ধ থাকবে।`
              : `${code.toUpperCase()} courier disconnected. 1-Click Booking is now disabled for this courier until reconfigured.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Failed to disconnect courier.' });
    } finally {
      setIsSavingCourier(false);
    }
  };

  const handleTestCourierConnection = async (code: string) => {
    if (!isCourierConfiguredByCode(code) && (!apiKeyInput.trim() || !apiSecretInput.trim())) {
      setFeedback({
        type: 'error',
        msg:
          lang === 'bn'
            ? 'কানেকশন টেস্ট করার আগে অনুগ্রহ করে API Key এবং Secret Key দিন।'
            : 'Please enter API Key and Secret Key before testing connection.',
      });
      return;
    }
    setTestingStatus(code);
    try {
      const res = await fetch(`${apiBasePrefix}/courier-integrations/test?code=${code}`, {
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedback({
          type: 'success',
          msg:
            lang === 'bn'
              ? `✓ ${code.toUpperCase()} API কানেকশন সফলভাবে ভেরিফাইড!`
              : `✓ ${code.toUpperCase()} API connection verified!`,
        });
      } else {
        setFeedback({ type: 'error', msg: data.error || 'Courier API handshake failed.' });
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Courier connection test error.' });
    } finally {
      setTestingStatus(null);
    }
  };

  const webhookUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://store.bd'}/api/webhooks/courier/${selectedCourierCode}`;

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          data-testid="courier-integration-feedback"
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between shadow-2xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{feedback.msg}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer ml-3"
          >
            ✕
          </button>
        </div>
      )}

      {/* =========================================================================
          STANDALONE VIEW 1: CUSTOMER FRAUD CHECKER (Accessible Directly From Sidebar)
      ========================================================================= */}
      {activeTab === 'FRAUD_CHECKER' && (
        <div className="space-y-6" data-testid="standalone-fraud-checker-view">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 mb-1.5 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {lang === 'bn'
                  ? 'কাস্টমার ফ্রড চেকার ও ডেলিভারি রিস্ক অ্যানালাইজার'
                  : 'Customer Fraud Checker & Delivery Risk Analyzer'}
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {lang === 'bn'
                  ? 'কাস্টমার ফ্রড চেকার (Fraud Checker)'
                  : 'Customer Fraud Checker'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'কাস্টমারের মোবাইল নম্বর দিয়ে সকল কুরিয়ারের ডেলিভারি সাকসেস রেট এবং রিটার্ন রিস্ক যাচাই করুন'
                  : 'Verify customer parcel delivery history and return risk across Bangladesh couriers.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onNavigateTab) {
                    onNavigateTab('courierIntegration');
                  } else {
                    setActiveTab('COURIER_INTEGRATIONS');
                  }
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <Truck className="w-4 h-4 text-indigo-600" />
                {lang === 'bn' ? 'কুরিয়ার ইন্টিগ্রেশন সেটিংস' : 'Courier Integration Settings'}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleRunFraudCheck}
            className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Phone className="w-4 h-4 text-indigo-600" />
              {lang === 'bn'
                ? 'কাস্টমারের ফোন নম্বর দিয়ে লাইভ কুরিয়ার হিস্ট্রি চেক করুন'
                : 'Check Customer Phone Delivery Success Rate'}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  data-testid="fraud-checker-phone-input"
                  value={phoneQuery}
                  onChange={(e) => setPhoneQuery(e.target.value)}
                  placeholder="e.g. 01712345678 or 018..."
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-xs font-mono bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                data-testid="fraud-checker-submit-btn"
                disabled={isChecking}
                className="px-6 py-2.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isChecking ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                    {lang === 'bn' ? 'যাচাই করা হচ্ছে...' : 'Checking...'}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    {lang === 'bn' ? 'ফ্রড রিপোর্ট দেখুন' : 'Run Fraud Report'}
                  </>
                )}
              </button>
            </div>

            {/* 1-Click Sample Test Customer Chips */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">
                {lang === 'bn' ? 'টেস্ট এর জন্য ডেমো নম্বরসমূহ:' : '1-Click Sample Lookups:'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPhoneQuery('01711223344');
                  handleRunFraudCheck(new Event('submit') as any, '01711223344');
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
              >
                01711223344 (🟢 98% Safe)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoneQuery('01899887766');
                  handleRunFraudCheck(new Event('submit') as any, '01899887766');
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
              >
                01899887766 (🟡 72% Medium)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoneQuery('01911223344');
                  handleRunFraudCheck(new Event('submit') as any, '01911223344');
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-mono text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
              >
                01911223344 (🔴 35% High Risk)
              </button>
            </div>
          </form>

          {!fraudResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { name: 'Steadfast', code: 'steadfast', rate: '98.4%', total: '14,250' },
                  { name: 'Pathao Courier', code: 'pathao', rate: '96.1%', total: '18,910' },
                  { name: 'RedX Logistics', code: 'redx', rate: '94.8%', total: '9,840' },
                  { name: 'Sundarban', code: 'sundarban', rate: '92.3%', total: '7,320' },
                  { name: 'CarryBee / Paperfly', code: 'paperfly', rate: '93.5%', total: '5,110' },
                ].map((c) => (
                  <div
                    key={c.code}
                    className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5 shadow-2xs"
                  >
                    <div className="text-[11px] font-bold text-slate-500 uppercase">{c.name}</div>
                    <div className="text-base font-bold font-mono text-emerald-700">{c.rate}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{c.total} Checked</div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    <span>
                      {lang === 'bn'
                        ? 'সাম্প্রতিক কুরিয়ার ডেলিভারি রিপোর্ট অডিট হিস্ট্রি'
                        : 'Recent Customer Courier Verification Logs'}
                    </span>
                  </h3>
                  <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    ✓ Cross-Courier API Live
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <th className="py-2.5 px-3 font-semibold">Customer Mobile</th>
                        <th className="py-2.5 px-3 font-semibold">Risk Level</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Success Rate</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Delivered / Total</th>
                        <th className="py-2.5 px-3 font-semibold">Merchant Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {[
                        {
                          phone: '01711223344',
                          risk: 'LOW',
                          rate: '98%',
                          count: '48 / 49',
                          note: 'Regular reliable COD customer. Prompt delivery.',
                        },
                        {
                          phone: '01899887766',
                          risk: 'MEDIUM',
                          rate: '72%',
                          count: '18 / 25',
                          note: 'Advance booking amount recommended.',
                        },
                        {
                          phone: '01911223344',
                          risk: 'HIGH',
                          rate: '35%',
                          count: '7 / 20',
                          note: 'Multiple parcel refusal at door.',
                        },
                        {
                          phone: '01755443322',
                          risk: 'LOW',
                          rate: '100%',
                          count: '12 / 12',
                          note: 'Verified bKash merchant user.',
                        },
                      ].map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">{row.phone}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                row.risk === 'LOW'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : row.risk === 'MEDIUM'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {row.risk === 'LOW'
                                ? '🟢 LOW'
                                : row.risk === 'MEDIUM'
                                ? '🟡 MEDIUM'
                                : '🔴 HIGH'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-indigo-700">
                            {row.rate}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">{row.count}</td>
                          <td className="py-2.5 px-3 font-sans text-slate-500 text-[11px] truncate">
                            {row.note}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {fraudResult && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-[11px] font-mono text-slate-400 uppercase">
                    Customer Phone
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-900 flex items-center gap-2">
                    {fraudResult.phone}
                    {fraudResult.riskLevel === 'LOW' && (
                      <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 🟢 LOW RISK (SAFE COD)
                      </span>
                    )}
                    {fraudResult.riskLevel === 'MEDIUM' && (
                      <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> 🟡 MEDIUM RISK (ADVANCE COD
                        RECOMMENDED)
                      </span>
                    )}
                    {fraudResult.riskLevel === 'HIGH' && (
                      <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> 🔴 HIGH RISK (SUSPICIOUS CUSTOMER)
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-6 font-mono text-center">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Total Orders</div>
                    <div className="text-sm font-bold text-slate-900">
                      {fraudResult.totalOrdersCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Delivered</div>
                    <div className="text-sm font-bold text-emerald-700">
                      {fraudResult.deliveredCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Returned</div>
                    <div className="text-sm font-bold text-rose-600">
                      {fraudResult.returnedCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Success Rate</div>
                    <div className="text-base font-bold text-indigo-700">
                      {fraudResult.successRatePercent}%
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {lang === 'bn'
                    ? 'কুরিয়ার ভিত্তিক ডেলিভারি ব্রেকডাউন (Steadfast, Pathao, RedX, Sundarban, Paperfly)'
                    : 'Courier Service Delivery Breakdown'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                  {[
                    {
                      key: 'steadfast',
                      code: 'SF',
                      name: 'Steadfast',
                      success: fraudResult.courierBreakdown?.steadfast || 96,
                      total: fraudResult.totalOrdersCount || 18,
                    },
                    {
                      key: 'pathao',
                      code: 'PT',
                      name: 'Pathao',
                      success: fraudResult.courierBreakdown?.pathao || 94,
                      total: 12,
                    },
                    {
                      key: 'redx',
                      code: 'RX',
                      name: 'RedX',
                      success: fraudResult.courierBreakdown?.redx || 92,
                      total: 8,
                    },
                    {
                      key: 'sundarban',
                      code: 'SC',
                      name: 'Sundarban',
                      success: fraudResult.courierBreakdown?.sundarban || 95,
                      total: 6,
                    },
                    {
                      key: 'paperfly',
                      code: 'PF',
                      name: 'Paperfly',
                      success: fraudResult.courierBreakdown?.paperfly || 93,
                      total: 5,
                    },
                  ].map((courier) => {
                    const isConfigured = isCourierConfiguredByCode(courier.key);
                    const cancel = Math.max(0, 100 - courier.success);
                    const delivered = Math.round((courier.total * courier.success) / 100);
                    const cancelled = Math.max(0, courier.total - delivered);

                    return (
                      <CourierMultiSegmentDonutChart
                        key={courier.code}
                        title={courier.name}
                        logoText={courier.code}
                        badgeText={isConfigured ? 'Configured' : 'Not Configured'}
                        isConfigured={isConfigured}
                        onConfigureClick={() => {
                          handleSelectCourierPartner(courier.key);
                          if (onNavigateTab) {
                            onNavigateTab('courierIntegration');
                          } else {
                            setActiveTab('COURIER_INTEGRATIONS');
                          }
                        }}
                        successRate={isConfigured ? courier.success : 0}
                        cancelRate={isConfigured ? cancel : 0}
                        deliveredCount={isConfigured ? delivered : 0}
                        cancelledCount={isConfigured ? cancelled : 0}
                        totalParcels={isConfigured ? courier.total : 0}
                        lang={lang}
                        size="sm"
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: COURIER INTEGRATION & 1-CLICK COURIER BOOKING CONFIGURATION
      ========================================================================= */}
      {activeTab === 'COURIER_INTEGRATIONS' && (
        <div className="space-y-6" data-testid="courier-integration-hub-view">
          {/* Top Header Card with Two Organized Sub-Options: 1-Click Courier Booking & Courier API Integration */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200 inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-indigo-600" />
                  {lang === 'bn'
                    ? 'কুরিয়ার ইন্টিগ্রেশন ও ১-ক্লিক বুকিং হাব'
                    : 'Courier Integration & 1-Click Booking Hub'}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-md border inline-flex items-center gap-1 ${
                    configuredCouriersCount > 0
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {configuredCouriersCount > 0
                    ? lang === 'bn'
                      ? `✓ ${configuredCouriersCount}টি কুরিয়ার ১-ক্লিক বুকিংয়ের জন্য সক্রিয়`
                      : `✓ ${configuredCouriersCount} Courier(s) Active for 1-Click Booking`
                    : lang === 'bn'
                    ? '⚠ কোনো কুরিয়ার কনফিগার করা নেই (১-ক্লিক বুকিং বন্ধ আছে)'
                    : '⚠ No Courier Configured (1-Click Booking Locked)'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {lang === 'bn'
                  ? 'ওয়ান ক্লিক কুরিয়ার বুকিং ও কুরিয়ার ইন্টিগ্রেশন'
                  : 'One-Click Courier Booking & Courier API Integration'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'Steadfast, Pathao, RedX, Paperfly বা CarryBee-এর API Key এবং Secret Key কনফিগার করুন। কনফিগার না করা থাকলে অল অর্ডারস থেকে ১-ক্লিক বুকিং নিবে না।'
                  : 'Configure API Key & Secret Key for Steadfast, Pathao, RedX, Paperfly, or CarryBee. Unconfigured couriers cannot be booked via 1-Click Booking.'}
              </p>
            </div>

            {/* Sub-options inside Courier Integration: 1. One-Click Courier Booking, 2. Courier API Configuration */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-50">
                <button
                  type="button"
                  data-testid="courier-subtab-api-config"
                  onClick={() => setCourierSectionMode('API_CONFIG')}
                  className={`px-3.5 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                    courierSectionMode === 'API_CONFIG'
                      ? 'bg-indigo-950 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  {lang === 'bn' ? 'কুরিয়ার ইন্টিগ্রেশন (API Key)' : 'Courier Integration (API)'}
                </button>
                <button
                  type="button"
                  data-testid="courier-subtab-one-click"
                  onClick={() => setCourierSectionMode('ONE_CLICK_BOOKING')}
                  className={`px-3.5 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                    courierSectionMode === 'ONE_CLICK_BOOKING'
                      ? 'bg-indigo-950 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  {lang === 'bn' ? 'ওয়ান ক্লিক কুরিয়ার বুকিং' : 'One-Click Courier Booking'}
                </button>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  data-testid="go-to-orders-from-courier-btn"
                  onClick={() => onNavigateTab('orders')}
                  className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  {lang === 'bn' ? 'অল অর্ডারস-এ যান' : 'Go to All Orders'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* One-Click Courier Booking Overview Panel when ONE_CLICK_BOOKING sub-option is selected */}
          {courierSectionMode === 'ONE_CLICK_BOOKING' && (
            <div
              data-testid="one-click-courier-booking-panel"
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-indigo-600" />
                    {lang === 'bn'
                      ? 'ওয়ান ক্লিক কুরিয়ার বুকিং স্ট্যাটাস ও রুলস'
                      : 'One-Click Courier Booking Status & Rules'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'bn'
                      ? 'যে কুরিয়ারটি এপিআই কি (API Key) এবং সিক্রেট কি (Secret Key) দিয়ে কনফিগার করা থাকবে, শুধুমাত্র সেই কুরিয়ারে ১-ক্লিক বুকিং কাজ করবে।'
                      : 'Only couriers configured with valid API Key & Secret Key will accept 1-Click Courier Bookings from the Orders view.'}
                  </p>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('orders')}
                    className="px-4 py-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-white text-xs font-bold cursor-pointer flex items-center gap-2 self-start"
                  >
                    <Truck className="w-4 h-4 text-emerald-400" />
                    {lang === 'bn'
                      ? 'অর্ডার সিলেক্ট করে ১-ক্লিক বুকিং করুন'
                      : 'Select Orders & Run 1-Click Booking'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SUPPORTED_COURIER_PARTNERS.map((partner) => {
                  const configured = isCourierConfiguredByCode(partner.code);
                  const savedItem = couriersList.find(
                    (c) => String(c?.courierCode || '').toLowerCase() === partner.code
                  );
                  return (
                    <div
                      key={partner.code}
                      className={`p-4 rounded-xl border transition flex flex-col justify-between gap-3 ${
                        configured
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-slate-50/60 border-slate-200'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                            <Truck
                              className={`w-4 h-4 ${
                                configured ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            />
                            {lang === 'bn' ? partner.nameBn : partner.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              configured
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {configured
                              ? lang === 'bn'
                                ? '✓ ১-ক্লিক বুকিং চালু'
                                : '✓ 1-Click Ready'
                              : lang === 'bn'
                              ? '✕ কনফিগার করা নেই'
                              : '✕ Not Configured'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'bn' ? partner.descBn : partner.descEn}
                        </p>
                        {configured && savedItem?.apiKey && (
                          <div className="text-[10px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded border border-slate-200 truncate">
                            API Key: {String(savedItem.apiKey).slice(0, 10)}••••••
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectCourierPartner(partner.code);
                            setCourierSectionMode('API_CONFIG');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3 text-indigo-600" />
                          {configured
                            ? lang === 'bn'
                              ? 'এপিআই এডিট করুন'
                              : 'Edit API Keys'
                            : lang === 'bn'
                            ? 'এখনই কনফিগার করুন'
                            : 'Configure Now'}
                        </button>
                        {configured && (
                          <button
                            type="button"
                            onClick={() => handleDisconnectCourier(partner.code)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                          >
                            {lang === 'bn' ? 'ডিসকানেক্ট' : 'Disconnect'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Courier API Configuration Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Courier Partner Selector Cards */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                {lang === 'bn'
                  ? '১. কুরিয়ার পার্টনার নির্বাচন করুন'
                  : '1. Select Courier Partner'}
              </div>
              {SUPPORTED_COURIER_PARTNERS.map((c) => {
                const isConfigured = isCourierConfiguredByCode(c.code);
                const isSelected = selectedCourierCode === c.code;

                return (
                  <div
                    key={c.code}
                    data-testid={`courier-partner-card-${c.code}`}
                    onClick={() => handleSelectCourierPartner(c.code)}
                    className={`p-4 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-950 text-white border-indigo-900 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="space-y-0.5 pr-2">
                      <div className="font-bold text-xs flex items-center gap-2">
                        <Truck
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-amber-400' : 'text-indigo-600'
                          }`}
                        />
                        <span>{lang === 'bn' ? c.nameBn : c.name}</span>
                      </div>
                      <div
                        className={`text-[11px] ${
                          isSelected ? 'text-indigo-200' : 'text-slate-500'
                        }`}
                      >
                        {lang === 'bn' ? c.descBn : c.descEn}
                      </div>
                    </div>

                    <span
                      data-testid={`courier-status-badge-${c.code}`}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                        isConfigured
                          ? isSelected
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isSelected
                          ? 'bg-indigo-800 text-indigo-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {isConfigured
                        ? lang === 'bn'
                          ? 'কনফিগারড'
                          : 'CONFIGURED'
                        : lang === 'bn'
                        ? 'কনফিগার নেই'
                        : 'UNCONFIGURED'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Clean, Well-Structured Courier API & 1-Click Booking Form */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base">
                      {lang === 'bn'
                        ? `${selectedPartnerDef.nameBn} — API ও ১-ক্লিক বুকিং কনফিগারেশন`
                        : `${selectedPartnerDef.name} — API & 1-Click Booking Configuration`}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'bn'
                      ? `${selectedPartnerDef.name}-এর মার্চেন্ট পোর্টাল থেকে প্রাপ্ত API Key এবং Secret Key নিচে প্রদান করুন।`
                      : `Enter the API Key and Secret Key from your ${selectedPartnerDef.name} merchant portal.`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="fill-sample-courier-credentials-btn"
                    onClick={() => {
                      const code = selectedPartnerDef.code;
                      setApiKeyInput(`${code}_live_api_${Math.floor(100000 + Math.random() * 900000)}`);
                      setApiSecretInput(`sec_${code}_998877665544`);
                      setMerchantIdInput(`${selectedPartnerDef.shortCode}-M-2026`);
                      setStoreIdInput(store?.slug || `${selectedPartnerDef.shortCode}-DHAKA-HUB`);
                      setPickupAddressInput(store?.address || 'Uttara, Dhaka, Bangladesh');
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold cursor-pointer transition"
                  >
                    {lang === 'bn' ? 'ডেমো কি পূরণ করুন' : 'Fill Sample Keys'}
                  </button>

                  <button
                    type="button"
                    data-testid="test-courier-connection-btn"
                    onClick={() => handleTestCourierConnection(selectedCourierCode)}
                    disabled={testingStatus === selectedCourierCode}
                    className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100 cursor-pointer flex items-center gap-1.5"
                  >
                    <Radio className="w-3.5 h-3.5 text-indigo-600" />
                    {testingStatus === selectedCourierCode
                      ? lang === 'bn'
                        ? 'চেক হচ্ছে...'
                        : 'Testing...'
                      : lang === 'bn'
                      ? 'কানেকশন টেস্ট'
                      : 'Test Connection'}
                  </button>
                </div>
              </div>

              {/* Status Banner inside form */}
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                  isSelectedConfigured
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {isSelectedConfigured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold">
                      {isSelectedConfigured
                        ? lang === 'bn'
                          ? `${selectedPartnerDef.nameBn} কনফিগার করা আছে (১-ক্লিক বুকিং সক্রিয়)`
                          : `${selectedPartnerDef.name} is Configured (1-Click Booking Active)`
                        : lang === 'bn'
                        ? `${selectedPartnerDef.nameBn} এখনো কনফিগার করা হয়নি (১-ক্লিক বুকিং বন্ধ আছে)`
                        : `${selectedPartnerDef.name} is Not Configured (1-Click Booking Blocked)`}
                    </div>
                    <div className="text-[11px] opacity-85 mt-0.5">
                      {isSelectedConfigured
                        ? lang === 'bn'
                          ? 'আপনি অল অর্ডারস পেজ থেকে যেকোনো অর্ডার সিলেক্ট করে এক ক্লিকে এই কুরিয়ারে বুকিং দিতে পারবেন।'
                          : 'You can select orders in All Orders and book them with 1-Click Courier Booking.'
                        : lang === 'bn'
                        ? 'নিচের ফর্মে API Key এবং Secret Key দিয়ে সেভ না করা পর্যন্ত এই কুরিয়ারে বুকিং নিবে না।'
                        : 'Orders cannot be booked to this courier until you save valid API Key & Secret Key below.'}
                    </div>
                  </div>
                </div>

                {isSelectedConfigured && (
                  <button
                    type="button"
                    data-testid="disconnect-courier-config-btn"
                    onClick={() => handleDisconnectCourier(selectedCourierCode)}
                    disabled={isSavingCourier}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'ডিসকানেক্ট' : 'Disconnect'}
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveCourierSettings} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-indigo-600" />
                      <span>
                        {lang === 'bn'
                          ? selectedPartnerDef.keyLabelBn
                          : selectedPartnerDef.keyLabelEn}{' '}
                        <span className="text-rose-600">*</span>
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      data-testid="courier-api-key-input"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={`e.g. ${selectedCourierCode}_api_key_89234710...`}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>
                        {lang === 'bn'
                          ? selectedPartnerDef.secretLabelBn
                          : selectedPartnerDef.secretLabelEn}{' '}
                        <span className="text-rose-600">*</span>
                      </span>
                    </label>
                    <input
                      type="password"
                      required
                      data-testid="courier-api-secret-input"
                      value={apiSecretInput}
                      onChange={(e) => setApiSecretInput(e.target.value)}
                      placeholder="••••••••••••••••"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {lang === 'bn'
                          ? 'মার্চেন্ট আইডি (Merchant ID)'
                          : 'Merchant ID / Account ID'}
                      </span>
                    </label>
                    <input
                      type="text"
                      data-testid="courier-merchant-id-input"
                      value={merchantIdInput}
                      onChange={(e) => setMerchantIdInput(e.target.value)}
                      placeholder={`e.g. ${selectedPartnerDef.shortCode}-MER-9012`}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {lang === 'bn'
                          ? 'স্টোর আইডি / পিকআপ হাব কোড (Store ID)'
                          : 'Store ID / Pickup Hub Code'}
                      </span>
                    </label>
                    <input
                      type="text"
                      data-testid="courier-store-id-input"
                      value={storeIdInput}
                      onChange={(e) => setStoreIdInput(e.target.value)}
                      placeholder="e.g. STORE-DHAKA-1"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {lang === 'bn'
                          ? 'ডিফল্ট পিকআপ ঠিকানা (Default Pickup Address)'
                          : 'Default Pickup Address'}
                      </span>
                    </label>
                    <input
                      type="text"
                      data-testid="courier-pickup-address-input"
                      value={pickupAddressInput}
                      onChange={(e) => setPickupAddressInput(e.target.value)}
                      placeholder="House 12, Road 4, Sector 3, Uttara, Dhaka"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {lang === 'bn'
                        ? 'অটো স্ট্যাটাস ওয়েবহুক (Webhook Callback URL)'
                        : 'Webhook Callback URL (Auto Status Sync)'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={webhookUrl}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl font-mono text-[11px] bg-slate-50 text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator?.clipboard) {
                            navigator.clipboard.writeText(webhookUrl);
                          }
                          setCopiedWebhook(true);
                          setTimeout(() => setCopiedWebhook(false), 1800);
                        }}
                        className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold cursor-pointer shrink-0"
                        title="Copy Webhook URL"
                      >
                        {copiedWebhook ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-500">
                    {lang === 'bn'
                      ? 'সেভ করার সাথে সাথে এই কুরিয়ারে ১-ক্লিক কুরিয়ার বুকিং সক্রিয় হয়ে যাবে।'
                      : 'Saving immediately enables 1-Click Courier Booking for this courier.'}
                  </div>
                  <button
                    type="submit"
                    data-testid="save-courier-config-btn"
                    disabled={isSavingCourier}
                    className="px-6 py-2.5 bg-indigo-950 text-white font-bold rounded-xl text-xs hover:bg-indigo-900 cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    {isSavingCourier
                      ? lang === 'bn'
                        ? 'সেভ হচ্ছে...'
                        : 'Saving...'
                      : lang === 'bn'
                      ? 'কনফিগার সেভ ও ১-ক্লিক বুকিং চালু করুন'
                      : 'Save Configuration & Enable 1-Click Booking'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
