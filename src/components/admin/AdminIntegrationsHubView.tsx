import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Link2,
  Loader2,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Webhook,
  X,
  XCircle,
} from 'lucide-react';
import { formatBnDate } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminIntegrationsHubViewProps {
  token: string;
  brands?: Array<{ id: number; name: string }>;
  canManage?: boolean;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
}

const CONNECTOR_STATUS_META: Record<string, { label: string; classes: string }> = {
  CONNECTED: { label: 'সংযুক্ত', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DISABLED: { label: 'নিষ্ক্রিয়', classes: 'bg-slate-100 text-slate-700 border-slate-200' },
  ERROR: { label: 'ত্রুটি', classes: 'bg-rose-50 text-rose-700 border-rose-200' },
  UNCONFIGURED: { label: 'কনফিগার করা হয়নি', classes: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const SOURCE_TYPE_LABEL_BN: Record<string, string> = {
  AUTHENTICATED_API: 'অথেনটিকেটেড REST API',
  SCHEDULED_FEED: 'নির্ধারিত XML/JSON ফিড',
  WEBHOOK_PUSH: 'ওয়েবহুক পুশ',
  WEBHOOK: 'ওয়েবহুক পুশ',
  CSV_IMPORT: 'CSV ফাইল ইমপোর্ট',
  SECURE_CSV: 'নিরাপদ CSV ব্যাচ',
};

const AUTH_METHOD_LABEL_BN: Record<string, string> = {
  BEARER_TOKEN: 'বিয়ারার টোকেন',
  HMAC_SIGNATURE: 'HMAC সিগনেচার',
  API_KEY_HEADER: 'API কী হেডার',
  BASIC_AUTH: 'বেসিক অথ',
  NONE_CSV: 'প্রমাণীকরণ নেই (CSV)',
};

const SYNC_STATUS_LABEL_BN: Record<string, { label: string; classes: string }> = {
  SUCCESS: { label: 'সফল', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAILED_MISSING_CREDENTIALS: { label: 'কী কনফিগার করা হয়নি', classes: 'bg-amber-50 text-amber-800 border-amber-200' },
  FAILED: { label: 'ব্যর্থ', classes: 'bg-rose-50 text-rose-700 border-rose-200' },
  IDLE: { label: 'অপেক্ষমাণ', classes: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const AdminIntegrationsHubView: React.FC<AdminIntegrationsHubViewProps> = ({
  token,
  brands = [],
  canManage = true,
  onFeedback,
}) => {
  const [subTab, setSubTab] = useState<'CONNECTORS' | 'API_KEYS' | 'SOURCES' | 'LOGS'>('CONNECTORS');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const [connectors, setConnectors] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [failedPushes, setFailedPushes] = useState<any[]>([]);

  // Connector editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cfgUrl, setCfgUrl] = useState('');
  const [cfgKey, setCfgKey] = useState('');
  const [cfgWebhookSecret, setCfgWebhookSecret] = useState('');
  const [cfgSenderId, setCfgSenderId] = useState('');
  const [cfgEnabled, setCfgEnabled] = useState(true);
  const [cfgSandbox, setCfgSandbox] = useState(false);
  const [savingConnector, setSavingConnector] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // API key creation state
  const [keyLabel, setKeyLabel] = useState('');
  const [keyShopName, setKeyShopName] = useState('');
  const [keyRateLimit, setKeyRateLimit] = useState('60');
  const [creatingKey, setCreatingKey] = useState(false);
  const [oneTimePlainKey, setOneTimePlainKey] = useState<string | null>(null);
  const [keySearch, setKeySearch] = useState('');

  // External Source Sync form (merged from SOURCES)
  const [srcFormOpen, setSrcFormOpen] = useState(false);
  const [srcBrandId, setSrcBrandId] = useState<string>(brands[0]?.id ? String(brands[0].id) : '');
  const [srcName, setSrcName] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcType, setSrcType] = useState('AUTHENTICATED_API');
  const [srcAuth, setSrcAuth] = useState('BEARER_TOKEN');
  const [srcSecret, setSrcSecret] = useState('');
  const [savingSrc, setSavingSrc] = useState(false);
  const [syncingSrcId, setSyncingSrcId] = useState<number | null>(null);
  const [srcSecretTargetId, setSrcSecretTargetId] = useState<number | null>(null);
  const [srcSecretInput, setSrcSecretInput] = useState('');

  // Logs search/pagination
  const [logSearch, setLogSearch] = useState('');
  const [logPage, setLogPage] = useState(1);
  const PAGE_SIZE = 15;

  const notify = useCallback(
    (type: 'success' | 'error', text: string) => {
      setNotice({ type, text });
      onFeedback?.(type, text);
    },
    [onFeedback]
  );

  const authJsonHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const webhookItems = useMemo(
    () => [
      { id: 'payverify', label: 'PayVerify পেমেন্ট ওয়েবহুক', url: `${origin}/api/webhooks/payverify` },
      { id: 'ext_products', label: 'ইন্টিগ্রেশন প্রোডাক্ট API', url: `${origin}/api/v1/integration/products` },
      { id: 'ext_orders', label: 'ইন্টিগ্রেশন অর্ডার API', url: `${origin}/api/v1/integration/orders` },
      { id: 'sendx', label: 'SendX ওয়েবহুক URL', url: `${origin}/api/webhooks/sendx` },
      { id: 'xona', label: 'Xona ওয়েবহুক URL', url: `${origin}/api/webhooks/xona` },
    ],
    [origin]
  );

  const loadAll = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const [intRes, connRes] = await Promise.all([
        fetch('/api/admin/integrations', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        }),
        fetch('/api/admin/integrations/connectors', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        }),
      ]);
      const [intJson, connJson] = await Promise.all([
        intRes.json().catch(() => ({})),
        connRes.json().catch(() => ({})),
      ]);
      if (!intRes.ok) throw new Error(intJson?.error || 'ইন্টিগ্রেশন তথ্য লোড করা যায়নি।');
      if (!connRes.ok) throw new Error(connJson?.error || 'কানেক্টর তথ্য লোড করা যায়নি।');

      setConnections(Array.isArray(intJson.connections) ? intJson.connections : []);
      setApiKeys(Array.isArray(intJson.apiKeys) ? intJson.apiKeys : []);
      setSyncLogs(Array.isArray(intJson.syncLogs) ? intJson.syncLogs : []);
      setFailedPushes(Array.isArray(intJson.failedPushes) ? intJson.failedPushes : []);
      setConnectors(Array.isArray(connJson.connectors) ? connJson.connectors : []);
      setSources(Array.isArray(connJson.sources) ? connJson.sources : []);
    } catch (err: any) {
      setLoadError(
        err?.name === 'AbortError'
          ? 'সার্ভার সাড়া দিতে বেশি সময় নিচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : err?.message || 'তথ্য লোড করা যায়নি।'
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!srcBrandId && brands.length > 0) {
      setSrcBrandId(String(brands[0].id));
    }
  }, [brands, srcBrandId]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify('error', 'ক্লিপবোর্ডে কপি করা যায়নি — ম্যানুয়ালি কপি করুন।');
    }
  };

  const openEditor = (c: any) => {
    setEditingId(c.id);
    setCfgUrl(c.apiBaseUrl || '');
    setCfgKey('');
    setCfgWebhookSecret('');
    setCfgSenderId(c.senderId || '');
    setCfgEnabled(Boolean(c.isEnabled));
    setCfgSandbox(Boolean(c.sandboxMode));
  };

  const handleSaveConnector = async (e: React.FormEvent, connector: any) => {
    e.preventDefault();
    setSavingConnector(true);
    try {
      if (connector.id === 'payverify') {
        const res = await fetch('/api/admin/payverify/settings', {
          method: 'PUT',
          headers: authJsonHeaders,
          body: JSON.stringify({
            apiBaseUrl: cfgUrl.trim(),
            storeApiKey: cfgKey.trim() || undefined,
            webhookSecret: cfgWebhookSecret.trim() || undefined,
            isEnabled: cfgEnabled,
            sandboxMode: cfgSandbox,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'PayVerify সংরক্ষণ করা যায়নি।');
      } else {
        const res = await fetch(`/api/admin/integrations/connectors/${connector.id}`, {
          method: 'PUT',
          headers: authJsonHeaders,
          body: JSON.stringify({
            apiBaseUrl: cfgUrl.trim(),
            apiKey: cfgKey.trim() || undefined,
            senderId: cfgSenderId.trim(),
            isEnabled: cfgEnabled,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'কানেক্টর সংরক্ষণ করা যায়নি।');
      }
      setCfgKey('');
      setCfgWebhookSecret('');
      setEditingId(null);
      notify('success', `${connector.nameBn} সেটিংস নিরাপদে সংরক্ষিত হয়েছে।`);
      await loadAll();
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingConnector(false);
    }
  };

  const handleTestConnector = async (connector: any) => {
    setTestingId(connector.id);
    try {
      const endpoint =
        connector.id === 'payverify'
          ? '/api/admin/payverify/test'
          : `/api/admin/integrations/connectors/${connector.id}/test`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: authJsonHeaders,
      });
      const json = await res.json().catch(() => ({}));
      const ok = Boolean(json?.ok);
      const message = json?.message || json?.error || (ok ? 'সংযোগ সফল হয়েছে।' : 'সংযোগ ব্যর্থ হয়েছে।');
      setTestResults((p) => ({ ...p, [connector.id]: { ok, message } }));
      notify(ok ? 'success' : 'error', `${connector.nameBn}: ${message}`);
      await loadAll();
    } catch (err: any) {
      const message = err?.message || 'পরীক্ষা করা যায়নি।';
      setTestResults((p) => ({ ...p, [connector.id]: { ok: false, message } }));
      notify('error', message);
    } finally {
      setTestingId(null);
    }
  };

  // API Keys
  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyLabel.trim() || !keyShopName.trim()) {
      notify('error', 'লেবেল ও শপের নাম আবশ্যক।');
      return;
    }
    setCreatingKey(true);
    setOneTimePlainKey(null);
    try {
      const res = await fetch('/api/admin/integrations/api-keys', {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({
          label: keyLabel.trim(),
          shopName: keyShopName.trim(),
          rateLimitPerMinute: Number(keyRateLimit) || 60,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'API কী তৈরি করা যায়নি।');
      setOneTimePlainKey(json.oneTimePlainKey || null);
      setKeyLabel('');
      setKeyShopName('');
      setKeyRateLimit('60');
      notify('success', 'নতুন API কী তৈরি হয়েছে। এখনই কপি করে নিন — পরে আর সম্পূর্ণ দেখানো হবে না।');
      await loadAll();
    } catch (err: any) {
      notify('error', err?.message || 'API কী তৈরি ব্যর্থ।');
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeApiKey = (k: any) => {
    setConfirmState({
      open: true,
      title: 'API কী বাতিল করুন',
      targetName: `${k.label} (${k.keyMasked})`,
      description: 'বাতিল করলে এই কী দিয়ে সংযুক্ত বাইরের শপ আর Zavora API ব্যবহার করতে পারবে না।',
      confirmLabel: 'কী বাতিল করুন',
      tone: 'danger',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/integrations/api-keys/${k.id}/revoke`, {
          method: 'POST',
          headers: authJsonHeaders,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'বাতিল করা যায়নি।');
        notify('success', `"${k.label}" API কী বাতিল করা হয়েছে।`);
        await loadAll();
      },
    });
  };

  // External product source connectors
  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSrc(true);
    try {
      const res = await fetch('/api/admin/sources', {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({
          brandId: srcBrandId ? Number(srcBrandId) : brands[0]?.id || 1,
          displayName: srcName.trim(),
          baseUrl: srcUrl.trim(),
          integrationType: srcType,
          authMethod: srcAuth,
          secretToken: srcSecret.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সোর্স কানেক্টর সংরক্ষণ করা যায়নি।');
      setSrcName('');
      setSrcUrl('');
      setSrcSecret('');
      setSrcFormOpen(false);
      notify('success', 'নতুন বাহ্যিক সোর্স কানেক্টর যুক্ত হয়েছে।');
      await loadAll();
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingSrc(false);
    }
  };

  const handleSyncSource = async (src: any, secretToSave?: string) => {
    setSyncingSrcId(src.id);
    try {
      const res = await fetch(`/api/admin/sources/${src.id}/sync`, {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({
          configureSecretToken: secretToSave?.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      setSrcSecretTargetId(null);
      setSrcSecretInput('');
      if (!res.ok) {
        notify('error', json?.error || json?.message || 'সিঙ্ক ব্যর্থ হয়েছে।');
      } else {
        notify('success', `"${src.displayName}" সিঙ্ক পরীক্ষা সম্পন্ন হয়েছে।`);
      }
      await loadAll();
    } catch (err: any) {
      notify('error', err?.message || 'সিঙ্ক করা যায়নি।');
    } finally {
      setSyncingSrcId(null);
    }
  };

  const filteredKeys = useMemo(() => {
    if (!keySearch.trim()) return apiKeys;
    const q = keySearch.trim().toLowerCase();
    return apiKeys.filter((k) => `${k.label} ${k.shopName} ${k.keyMasked}`.toLowerCase().includes(q));
  }, [apiKeys, keySearch]);

  const combinedLogs = useMemo(() => {
    const logs = [
      ...syncLogs.map((l) => ({
        id: `sync-${l.id}`,
        kind: 'সিঙ্ক লগ',
        status: String(l.status || '').toUpperCase(),
        message: l.message || l.syncType || 'সিঙ্ক সম্পন্ন',
        detail: l.errorDetails || '',
        createdAt: l.createdAt,
      })),
      ...failedPushes.map((p) => ({
        id: `push-${p.id}`,
        kind: 'ব্যর্থ অর্ডার পুশ',
        status: 'FAILED',
        message: `অর্ডার #${p.orderNumber || p.orderId} পুশ ব্যর্থ`,
        detail: p.lastError || '',
        createdAt: p.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    if (!logSearch.trim()) return logs;
    const q = logSearch.trim().toLowerCase();
    return logs.filter((x) => `${x.kind} ${x.message} ${x.detail} ${x.status}`.toLowerCase().includes(q));
  }, [syncLogs, failedPushes, logSearch]);

  return (
    <div className="space-y-4">
      {/* Header & Unified Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plug className="w-5 h-5 text-[#990000]" />
              ইন্টিগ্রেশন, API ও সিঙ্ক হাব
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              সকল বাইরের কানেক্টর, সিক্রেট-মাস্কড API কী, ওয়েবহুক লিংক এবং প্রোডাক্ট সোর্স সিঙ্ক এক জায়গায়।
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'CONNECTORS', label: `কানেক্টরসমূহ (${connectors.length || 5})`, icon: Link2 },
            { id: 'API_KEYS', label: `API কী (${apiKeys.length})`, icon: KeyRound },
            { id: 'SOURCES', label: `সোর্স সিঙ্ক (${sources.length})`, icon: Activity },
            { id: 'LOGS', label: `লগ ও ব্যর্থ পুশ (${combinedLogs.length})`, icon: ShieldAlert },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                  active
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loadError && !loading && (
        <div className="bg-white rounded-xl border border-rose-200 p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">{loadError}</p>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 flex items-center justify-center gap-2 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#990000]" />
          <span>কানেক্টর তথ্য লোড হচ্ছে...</span>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 1: 5 REAL CONNECTOR CARDS + COPYABLE WEBHOOK URLS
      ================================================================ */}
      {!loading && !loadError && subTab === 'CONNECTORS' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {connectors.map((c) => {
              const stMeta = CONNECTOR_STATUS_META[c.status] || CONNECTOR_STATUS_META.UNCONFIGURED;
              const liveTest = testResults[c.id];
              const isEditing = editingId === c.id;
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">{c.categoryBn}</p>
                        <h3 className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          {c.id === 'xadik_ai' && <Sparkles className="w-4 h-4 text-[#990000]" />}
                          {c.nameBn}
                        </h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold shrink-0 ${stMeta.classes}`}>
                        {stMeta.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{c.descriptionBn}</p>

                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">মাস্কড API কী:</span>
                        <span className="font-mono text-slate-800 font-semibold truncate">
                          {c.hasKey ? c.maskedKey || '••••••••' : 'সেট করা নেই'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">সর্বশেষ সিঙ্ক/পরীক্ষা:</span>
                        <span className="text-slate-700">{formatBnDate(c.lastTestAt)}</span>
                      </div>
                    </div>

                    {(liveTest || c.lastTestMessage) && (
                      <div
                        className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${
                          (liveTest ? liveTest.ok : c.lastTestOk)
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        {liveTest ? liveTest.message : c.lastTestMessage}
                      </div>
                    )}

                    {/* Inline Config Editor */}
                    {isEditing && c.editableType !== 'readonly_hub' && (
                      <form
                        onSubmit={(e) => handleSaveConnector(e, c)}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5"
                      >
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">API বেস URL</label>
                          <input
                            type="url"
                            value={cfgUrl}
                            onChange={(e) => setCfgUrl(e.target.value)}
                            placeholder="https://api.example.com"
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                            নতুন API কী (খালি রাখলে আগেরটি থাকবে)
                          </label>
                          <input
                            type="password"
                            value={cfgKey}
                            onChange={(e) => setCfgKey(e.target.value)}
                            placeholder={c.hasKey ? `সংরক্ষিত: ${c.maskedKey}` : 'নতুন কী লিখুন'}
                            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                          />
                        </div>
                        {c.id === 'payverify' && (
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">ওয়েবহুক সিক্রেট</label>
                            <input
                              type="password"
                              value={cfgWebhookSecret}
                              onChange={(e) => setCfgWebhookSecret(e.target.value)}
                              placeholder={c.webhookMasked ? `সংরক্ষিত: ${c.webhookMasked}` : 'সিক্রেট লিখুন'}
                              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                            />
                          </div>
                        )}
                        {(c.id === 'sendx' || c.id === 'xona') && (
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">সেন্ডার আইডি / প্রোফাইল</label>
                            <input
                              type="text"
                              value={cfgSenderId}
                              onChange={(e) => setCfgSenderId(e.target.value)}
                              placeholder="যেমন: ZAVORA"
                              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                            />
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-xs">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={cfgEnabled} onChange={(e) => setCfgEnabled(e.target.checked)} />
                            সক্রিয় রাখুন
                          </label>
                          {c.id === 'payverify' && (
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                              <input type="checkbox" checked={cfgSandbox} onChange={(e) => setCfgSandbox(e.target.checked)} />
                              স্যান্ডবক্স মোড
                            </label>
                          )}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={savingConnector}
                            className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            সংরক্ষণ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs cursor-pointer"
                          >
                            বাতিল
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Expandable Connector Log */}
                    {expandedLogId === c.id && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                        <p className="text-[10px] font-bold text-slate-600">সাম্প্রতিক লগ</p>
                        {!c.logs || c.logs.length === 0 ? (
                          <p className="text-[11px] text-slate-500">এখনো কোনো লগ রেকর্ড নেই।</p>
                        ) : (
                          c.logs.map((l: any, idx: number) => (
                            <div key={idx} className="text-[11px] flex items-start justify-between gap-2 border-t border-slate-200/70 pt-1">
                              <span className={l.ok ? 'text-emerald-700' : 'text-rose-700'}>{l.message}</span>
                              <span className="text-[10px] text-slate-400 shrink-0">{formatBnDate(l.at)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleTestConnector(c)}
                        disabled={testingId === c.id}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                      >
                        {testingId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                        টেস্ট কানেকশন
                      </button>
                    )}
                    {c.editableType !== 'readonly_hub' ? (
                      canManage && (
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingId(null) : openEditor(c))}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                          সেটিংস
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSubTab('API_KEYS')}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        কী দেখুন
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedLogId(expandedLogId === c.id ? null : c.id)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      লগ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Copyable Webhook URLs */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Webhook className="w-4 h-4 text-[#990000]" />
              <h3 className="text-sm font-bold text-slate-900">কপিযোগ্য ওয়েবহুক ও API URL</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {webhookItems.map((wh) => (
                <div
                  key={wh.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-700">{wh.label}</p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">{wh.url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(wh.id, wh.url)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 shrink-0 cursor-pointer"
                  >
                    {copiedKey === wh.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === wh.id ? 'কপি হয়েছে' : 'কপি'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 2: API KEYS (Create + One-Time Copy + Revoke)
      ================================================================ */}
      {!loading && !loadError && subTab === 'API_KEYS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handleCreateApiKey} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#990000]" />
              নতুন API কী তৈরি করুন
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">কী-এর লেবেল *</label>
              <input
                type="text"
                required
                value={keyLabel}
                onChange={(e) => setKeyLabel(e.target.value)}
                placeholder="যেমন: পার্টনার শপ সিঙ্ক"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বাইরের শপের নাম *</label>
              <input
                type="text"
                required
                value={keyShopName}
                onChange={(e) => setKeyShopName(e.target.value)}
                placeholder="যেমন: KenaX Express"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">প্রতি মিনিটে রিকোয়েস্ট সীমা</label>
              <input
                type="number"
                min={10}
                max={600}
                value={keyRateLimit}
                onChange={(e) => setKeyRateLimit(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={creatingKey || !canManage}
              className="w-full h-10 rounded-lg bg-[#990000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {creatingKey ? 'তৈরি হচ্ছে...' : 'API কী তৈরি করুন'}
            </button>

            {oneTimePlainKey && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
                <p className="text-[11px] font-bold text-amber-900">
                  এখনই কপি করুন — পেজ রিলোড করলে এই কী আর সম্পূর্ণ দেখা যাবে না!
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white border border-amber-200 rounded px-2 py-1.5 text-[11px] font-mono break-all">
                    {oneTimePlainKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('onetime-key', oneTimePlainKey)}
                    className="px-2.5 py-1.5 rounded bg-amber-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    {copiedKey === 'onetime-key' ? 'কপি!' : 'কপি'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">API কী তালিকা ({filteredKeys.length})</h3>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keySearch}
                  onChange={(e) => setKeySearch(e.target.value)}
                  placeholder="লেবেল বা শপ..."
                  className="h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            {filteredKeys.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard
                  icon={KeyRound}
                  title="এখনো কোনো API কী তৈরি হয়নি"
                  description="বাম পাশের ফর্ম থেকে প্রথম Integration API কী তৈরি করুন।"
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">লেবেল ও শপ</th>
                      <th className="py-3 px-3 font-semibold">মাস্কড কী</th>
                      <th className="py-3 px-3 font-semibold">সীমা</th>
                      <th className="py-3 px-3 font-semibold">অবস্থা</th>
                      <th className="py-3 px-4 text-right font-semibold">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredKeys.map((k) => (
                      <tr key={k.id}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{k.label}</div>
                          <div className="text-[11px] text-slate-500">{k.shopName}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-700">{k.keyMasked}</td>
                        <td className="py-3 px-3 text-slate-600">{k.rateLimitPerMinute}/মিনিট</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                              k.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {k.status === 'ACTIVE' ? 'সক্রিয়' : 'বাতিল'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {k.status === 'ACTIVE' && canManage && (
                            <button
                              type="button"
                              onClick={() => handleRevokeApiKey(k)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              বাতিল করুন
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Connected External Shops */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50">
              <p className="text-xs font-bold text-slate-700 mb-2">সংযুক্ত বাহ্যিক শপ ({connections.length})</p>
              {connections.length === 0 ? (
                <p className="text-xs text-slate-500">এখনো কোনো সেলার বাহ্যিক শপ সংযুক্ত করেননি।</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {connections.map((cn) => (
                    <div key={cn.id} className="bg-white rounded-lg border border-slate-200 p-2.5 text-xs flex items-center justify-between">
                      <span className="font-semibold text-slate-800 truncate">{cn.shopName || cn.baseUrl}</span>
                      <span className="text-[10px] font-semibold text-slate-600">{cn.status === 'CONNECTED' ? 'সংযুক্ত' : 'ত্রুটি'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          SUB-TAB 3: EXTERNAL PRODUCT SOURCE SYNC (Merged from SOURCES)
      ================================================================ */}
      {!loading && !loadError && subTab === 'SOURCES' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">বাহ্যিক প্রোডাক্ট সোর্স ফিড ({sources.length})</h3>
              <p className="text-xs text-slate-500">পার্টনার REST API, XML/JSON ফিড এবং CSV ব্যাচ সিঙ্ক ব্যবস্থাপনা।</p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => setSrcFormOpen(!srcFormOpen)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন সোর্স যোগ করুন
              </button>
            )}
          </div>

          {srcFormOpen && (
            <form onSubmit={handleCreateSource} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ব্র্যান্ড নির্বাচন</label>
                  <select
                    value={srcBrandId}
                    onChange={(e) => setSrcBrandId(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {brands.length === 0 ? (
                      <option value="1">ডিফল্ট ব্র্যান্ড</option>
                    ) : (
                      brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">কানেক্টরের নাম *</label>
                  <input
                    required
                    type="text"
                    value={srcName}
                    onChange={(e) => setSrcName(e.target.value)}
                    placeholder="যেমন: পার্টনার ক্যাটালগ API"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">API / ফিড URL *</label>
                  <input
                    required
                    type="url"
                    value={srcUrl}
                    onChange={(e) => setSrcUrl(e.target.value)}
                    placeholder="https://api.partner.bd/feed"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ইন্টিগ্রেশনের ধরন</label>
                  <select
                    value={srcType}
                    onChange={(e) => setSrcType(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="AUTHENTICATED_API">অথেনটিকেটেড REST API</option>
                    <option value="SCHEDULED_FEED">নির্ধারিত XML/JSON ফিড</option>
                    <option value="WEBHOOK_PUSH">ওয়েবহুক পুশ</option>
                    <option value="CSV_IMPORT">CSV ফাইল ইমপোর্ট</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">প্রমাণীকরণ পদ্ধতি</label>
                  <select
                    value={srcAuth}
                    onChange={(e) => setSrcAuth(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="BEARER_TOKEN">বিয়ারার টোকেন</option>
                    <option value="HMAC_SIGNATURE">HMAC সিগনেচার</option>
                    <option value="API_KEY_HEADER">API কী হেডার</option>
                    <option value="NONE_CSV">প্রমাণীকরণ নেই (CSV)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">API সিক্রেট (মাস্কড থাকবে)</label>
                  <input
                    type="password"
                    value={srcSecret}
                    onChange={(e) => setSrcSecret(e.target.value)}
                    placeholder="খালি রাখলে পরে যোগ করা যাবে"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSrcFormOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs cursor-pointer">
                  বাতিল
                </button>
                <button type="submit" disabled={savingSrc} className="px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer">
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          )}

          {sources.length === 0 ? (
            <EmptyStateCard
              icon={Activity}
              title="কোনো বাহ্যিক প্রোডাক্ট সোর্স যুক্ত নেই"
              description="পার্টনার API বা ফিড যুক্ত করলে এখান থেকে সিঙ্ক পরিচালনা করা যাবে।"
            />
          ) : (
            <div className="space-y-3">
              {sources.map((src) => {
                const st = SYNC_STATUS_LABEL_BN[String(src.lastSyncStatus || 'IDLE').toUpperCase()] || SYNC_STATUS_LABEL_BN.IDLE;
                return (
                  <div key={src.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900">{src.displayName}</h4>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${st.classes}`}>{st.label}</span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">{src.baseUrl}</p>
                        <p className="text-xs text-slate-600 mt-1">
                          {SOURCE_TYPE_LABEL_BN[src.integrationType] || 'API সোর্স'} • {AUTH_METHOD_LABEL_BN[src.authMethod] || 'কী ভিত্তিক'} •{' '}
                          {src.hasConfiguredSecret ? `মাস্কড কী: ${src.secretKeyMasked}` : 'কোনো সিক্রেট কী সেট নেই'} • সর্বশেষ সিঙ্ক: {formatBnDate(src.lastSyncAt)}
                        </p>
                      </div>
                      {canManage && (
                        <div className="flex items-center gap-2 shrink-0">
                          {!src.hasConfiguredSecret && src.authMethod !== 'NONE_CSV' && (
                            <button
                              type="button"
                              onClick={() => setSrcSecretTargetId(srcSecretTargetId === src.id ? null : src.id)}
                              className="h-9 px-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer"
                            >
                              কী দিন
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSyncSource(src)}
                            disabled={syncingSrcId === src.id}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${syncingSrcId === src.id ? 'animate-spin' : ''}`} />
                            এখনই সিঙ্ক করুন
                          </button>
                        </div>
                      )}
                    </div>

                    {src.lastErrorLog && (
                      <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800">
                        {src.lastErrorLog}
                      </div>
                    )}

                    {srcSecretTargetId === src.id && (
                      <div className="flex flex-col sm:flex-row gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <input
                          type="password"
                          value={srcSecretInput}
                          onChange={(e) => setSrcSecretInput(e.target.value)}
                          placeholder="কমপক্ষে ৬ অক্ষরের সিক্রেট টোকেন লিখুন..."
                          className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleSyncSource(src, srcSecretInput)}
                          className="h-9 px-4 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                        >
                          সংরক্ষণ ও সিঙ্ক
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          SUB-TAB 4: SYNC LOGS & FAILED PUSHES
      ================================================================ */}
      {!loading && !loadError && subTab === 'LOGS' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">সিঙ্ক লগ ও ব্যর্থ অর্ডার পুশ ({combinedLogs.length})</h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder="লগ খুঁজুন..."
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              {combinedLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadBanglaCsv(
                      `integration-logs-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['ধরন', 'অবস্থা', 'বার্তা', 'বিস্তারিত', 'তারিখ'],
                      combinedLogs.map((l) => [l.kind, l.status, l.message, l.detail, formatBnDate(l.createdAt)])
                    )
                  }
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              )}
            </div>
          </div>

          {combinedLogs.length === 0 ? (
            <div className="p-4">
              <EmptyStateCard
                icon={CheckCircle2}
                title="কোনো ত্রুটি বা সিঙ্ক লগ নেই"
                description="বাহ্যিক শপ সিঙ্ক বা অর্ডার পুশ হলে তার বিস্তারিত লগ এখানে জমা হবে।"
              />
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {combinedLogs.slice((logPage - 1) * PAGE_SIZE, logPage * PAGE_SIZE).map((l) => (
                  <div key={l.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{l.kind}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                            l.status === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {l.status === 'SUCCESS' ? 'সফল' : 'ব্যর্থ'}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-0.5">{l.message}</p>
                      {l.detail && <p className="text-[11px] text-rose-600 mt-0.5">{l.detail}</p>}
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">{formatBnDate(l.createdAt)}</span>
                  </div>
                ))}
              </div>
              {combinedLogs.length > PAGE_SIZE && (
                <div className="p-3 border-t border-slate-100">
                  <PaginationBar
                    page={logPage}
                    totalPages={Math.ceil(combinedLogs.length / PAGE_SIZE)}
                    totalItems={combinedLogs.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setLogPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
