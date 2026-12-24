import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyRound,
  Plug,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Copy,
  ShieldAlert,
  Loader2,
  Code2,
  X,
} from 'lucide-react';

interface AdminIntegrationsViewProps {
  token: string;
}

const formatTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const AdminIntegrationsView: React.FC<AdminIntegrationsViewProps> = ({ token }) => {
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [failedPushes, setFailedPushes] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalConnections: 0,
    connectedCount: 0,
    errorCount: 0,
    activeApiKeys: 0,
    failedPushCount: 0,
  });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create API key state
  const [label, setLabel] = useState('');
  const [shopName, setShopName] = useState('');
  const [ownerUid, setOwnerUid] = useState('');
  const [rateLimitPerMinute, setRateLimitPerMinute] = useState('60');
  const [creatingKey, setCreatingKey] = useState(false);
  const [oneTimePlainKey, setOneTimePlainKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Revoke confirmation
  const [confirmRevokeId, setConfirmRevokeId] = useState<number | null>(null);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/integrations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'ইন্টিগ্রেশন তথ্য লোড করা যায়নি।');
      setConnections(Array.isArray(data.connections) ? data.connections : []);
      setApiKeys(Array.isArray(data.apiKeys) ? data.apiKeys : []);
      setSyncLogs(Array.isArray(data.syncLogs) ? data.syncLogs : []);
      setFailedPushes(Array.isArray(data.failedPushes) ? data.failedPushes : []);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setOneTimePlainKey(null);
    if (!label.trim() || !shopName.trim()) {
      setFeedback({ type: 'error', text: 'লেবেল ও শপের নাম আবশ্যক।' });
      return;
    }
    setCreatingKey(true);
    try {
      const res = await fetch('/api/admin/integrations/api-keys', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          label: label.trim(),
          shopName: shopName.trim(),
          ownerUid: ownerUid.trim() || undefined,
          rateLimitPerMinute: Number(rateLimitPerMinute) || 60,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'API কী তৈরি করা যায়নি।');
      setOneTimePlainKey(data.oneTimePlainKey || null);
      setCopiedKey(false);
      setLabel('');
      setShopName('');
      setOwnerUid('');
      setRateLimitPerMinute('60');
      setFeedback({
        type: 'success',
        text: 'নতুন API কী তৈরি হয়েছে। নিচের কী-টি এখনই কপি করে রাখুন — পরে আর সম্পূর্ণ দেখা যাবে না।',
      });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'API কী তৈরি করা যায়নি।' });
    } finally {
      setCreatingKey(false);
    }
  };

  const handleCopyPlainKey = async () => {
    if (!oneTimePlainKey) return;
    try {
      await navigator.clipboard.writeText(oneTimePlainKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      setFeedback({ type: 'error', text: 'কপি করা যায়নি — ম্যানুয়ালি সিলেক্ট করে কপি করুন।' });
    }
  };

  const handleRevokeKey = async (id: number) => {
    setRevokingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/integrations/api-keys/${id}/revoke`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'বাতিল করা যায়নি।');
      setConfirmRevokeId(null);
      setFeedback({ type: 'success', text: 'API কী সফলভাবে বাতিল (revoked) করা হয়েছে।' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'বাতিল করা যায়নি।' });
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#990000]" />
            ইন্টিগ্রেশন ও API ম্যানেজমেন্ট
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            সংযুক্ত বাইরের শপ, Zavora Integration API কী, সিঙ্ক হেলথ এবং ব্যর্থ অর্ডার পুশ পর্যবেক্ষণ করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'মোট কানেকশন', value: stats.totalConnections, tone: 'text-slate-900' },
          { label: 'সংযুক্ত শপ', value: stats.connectedCount, tone: 'text-emerald-700' },
          { label: 'ত্রুটিপূর্ণ শপ', value: stats.errorCount, tone: 'text-red-700' },
          { label: 'সক্রিয় API কী', value: stats.activeApiKeys, tone: 'text-blue-700' },
          { label: 'ব্যর্থ অর্ডার পুশ', value: stats.failedPushCount, tone: 'text-amber-700' },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs font-medium text-slate-500">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* API Key Creation + One-Time Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreateApiKey}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3 h-fit"
        >
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#990000]" />
            নতুন Integration API কী তৈরি করুন
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">লেবেল *</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="যেমন: ZAVORA Production Sync"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">বাইরের শপের নাম *</label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="যেমন: ZAVORA Express"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Seller UID (ঐচ্ছিক)</label>
              <input
                type="text"
                value={ownerUid}
                onChange={(e) => setOwnerUid(e.target.value)}
                placeholder="usr_..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rate Limit / min</label>
              <input
                type="number"
                inputMode="numeric"
                min={10}
                max={600}
                value={rateLimitPerMinute}
                onChange={(e) => setRateLimitPerMinute(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creatingKey}
            className="w-full h-10 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {creatingKey ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            API কী জেনারেট করুন
          </button>

          {oneTimePlainKey && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
              <div className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                এই কী-টি শুধুমাত্র একবারই দেখানো হচ্ছে!
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-white border border-amber-200 rounded-lg px-2.5 py-2 break-all text-slate-900">
                  {oneTimePlainKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyPlainKey}
                  className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold shrink-0 inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedKey ? 'কপি হয়েছে' : 'কপি'}
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Existing API Keys List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">বিদ্যমান API কী (Masked)</h3>
          {apiKeys.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">এখনো কোনো API কী তৈরি করা হয়নি।</div>
          ) : (
            <div className="space-y-2.5">
              {apiKeys.map((k) => (
                <div key={k.id} className="rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{k.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          k.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {k.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {k.shopName} • <span className="font-mono text-slate-700">{k.keyMasked}</span> • {k.rateLimitPerMinute}/min
                    </div>
                    <div className="text-[11px] text-slate-400">
                      তৈরি: {formatTime(k.createdAt)} • শেষ ব্যবহার: {formatTime(k.lastUsedAt)}
                    </div>
                  </div>
                  {k.status === 'ACTIVE' && (
                    confirmRevokeId === k.id ? (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 self-start sm:self-center">
                        <span className="text-xs text-red-700 font-medium">বাতিল?</span>
                        <button
                          type="button"
                          disabled={revokingId === k.id}
                          onClick={() => handleRevokeKey(k.id)}
                          className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                        >
                          হ্যাঁ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeId(null)}
                          className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeId(k.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold self-start sm:self-center"
                      >
                        Revoke
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Connected External Shops Overview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <h3 className="text-base font-bold text-slate-900">সংযুক্ত বাইরের শপসমূহ</h3>
        {connections.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">কোনো সেলার এখনো বাইরের শপ কানেক্ট করেননি।</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">শপ</th>
                  <th className="py-2 pr-3 font-semibold">সেলার UID</th>
                  <th className="py-2 pr-3 font-semibold">API Key</th>
                  <th className="py-2 pr-3 font-semibold">স্ট্যাটাস</th>
                  <th className="py-2 pr-3 font-semibold">প্রোডাক্ট</th>
                  <th className="py-2 font-semibold">শেষ সিঙ্ক</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {connections.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900">{c.shopName}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[200px]">{c.shopUrl}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600">{c.ownerUid}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600">{c.apiKeyMasked}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          c.status === 'CONNECTED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : c.status === 'ERROR'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {c.statusLabelBn}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">{c.productCount}</td>
                    <td className="py-2.5 text-slate-500">{formatTime(c.lastSyncAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sync Error Logs & Failed Pushes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">সাম্প্রতিক সিঙ্ক লগ</h3>
          {syncLogs.length === 0 ? (
            <div className="py-4 text-sm text-slate-500">কোনো সিঙ্ক লগ নেই।</div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {syncLogs.slice(0, 20).map((l) => (
                <div key={l.id} className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{l.shopName} ({l.triggerType})</span>
                    <span className={l.status === 'SUCCESS' ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                      {l.status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    +{l.addedCount} নতুন • {l.updatedCount} আপডেট • {l.hiddenCount} হাইড • {l.failedCount} ব্যর্থ
                  </div>
                  {l.errorSummaryBn && <div className="text-red-600">{l.errorSummaryBn}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">ব্যর্থ অর্ডার পুশ ({failedPushes.length})</h3>
          {failedPushes.length === 0 ? (
            <div className="py-4 text-sm text-slate-500">কোনো ব্যর্থ অর্ডার পুশ নেই।</div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {failedPushes.map((p) => (
                <div key={p.id} className="rounded-xl border border-red-100 bg-red-50/50 p-2.5 text-xs space-y-0.5">
                  <div className="font-semibold text-slate-900">#{p.orderNumber} (চেষ্টা: {p.attempts})</div>
                  <div className="text-red-700">{p.lastError || 'অজানা ত্রুটি'}</div>
                  <div className="text-[11px] text-slate-500">{formatTime(p.lastAttemptAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zavora Integration API v1 Documentation Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Code2 className="w-4 h-4 text-[#990000]" />
          Zavora Integration API v1 ডকুমেন্টেশন
        </h3>
        <p className="text-xs text-slate-500">
          সকল রিকোয়েস্টে হেডার হিসেবে <code className="bg-slate-100 px-1.5 py-0.5 rounded">Authorization: Bearer &lt;API_KEY&gt;</code> অথবা <code className="bg-slate-100 px-1.5 py-0.5 rounded">x-api-key</code> পাঠাতে হবে।
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { method: 'GET', path: '/api/v1/integration/products', desc: 'প্রোডাক্ট তালিকা' },
            { method: 'GET', path: '/api/v1/integration/products/:id', desc: 'একক প্রোডাক্ট বিবরণ' },
            { method: 'PUT', path: '/api/v1/integration/products/:id/stock', desc: 'স্টক আপডেট' },
            { method: 'POST', path: '/api/v1/integration/orders', desc: 'নতুন অর্ডার তৈরি' },
            { method: 'GET', path: '/api/v1/integration/orders/:id', desc: 'অর্ডার স্ট্যাটাস দেখা' },
            { method: 'PUT', path: '/api/v1/integration/orders/:id/status', desc: 'অর্ডার স্ট্যাটাস আপডেট' },
          ].map((ep) => (
            <div key={`${ep.method}-${ep.path}`} className="rounded-xl border border-slate-200 p-3 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">
                  {ep.method}
                </span>
                <span className="font-mono text-[11px] text-slate-800 break-all">{ep.path}</span>
              </div>
              <div className="text-[11px] text-slate-500">{ep.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
