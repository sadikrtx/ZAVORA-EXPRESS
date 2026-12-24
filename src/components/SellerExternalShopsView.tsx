import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plug,
  Download,
  Unplug,
  Package,
  History,
  Send,
  ShieldCheck,
  Loader2,
  X,
  Eye,
  EyeOff,
  ArrowUpRight,
} from 'lucide-react';

interface SellerExternalShopsViewProps {
  token: string;
}

interface ConnectionRow {
  id: number;
  shopName: string;
  shopUrl: string;
  apiKeyMasked: string;
  hasApiKey: boolean;
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | string;
  statusLabelBn: string;
  lastTestAt?: string | null;
  lastTestMessage?: string | null;
  lastSyncAt?: string | null;
  lastSyncStatus?: string | null;
  lastSyncError?: string | null;
  productCount: number;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
}

interface PreviewProduct {
  externalProductId: string;
  title: string;
  sku: string;
  category: string;
  priceBdt: number;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
  alreadyImported: boolean;
}

interface ImportedProductRow {
  linkId: number;
  connectionId: number;
  externalProductId: string;
  externalStatus: string;
  connectionDisconnected: boolean;
  lastSyncedAt?: string | null;
  id: number;
  title: string;
  imageUrl: string;
  sellingPriceBdt: number;
  resellerPriceBdt: number | null;
  maxSellingPriceBdt: number | null;
  stockQuantity: number;
  publicationStatus: string;
  showOnMarketplace: boolean;
  resellEnabled: boolean;
  marketplaceApprovalStatus: string;
}

interface SyncLogRow {
  id: number;
  connectionId: number;
  shopName: string;
  triggerType: string;
  addedCount: number;
  updatedCount: number;
  hiddenCount: number;
  skippedCount: number;
  failedCount: number;
  status: string;
  errorSummaryBn?: string | null;
  createdAt: string;
}

interface OrderPushRow {
  id: number;
  connectionId: number;
  orderId: number;
  orderNumber: string;
  externalOrderId?: string | null;
  externalOrderStatus?: string | null;
  status: string;
  attempts: number;
  lastError?: string | null;
  lastAttemptAt?: string | null;
  lastStatusSyncAt?: string | null;
}

interface ImportSummary {
  addedCount: number;
  updatedCount: number;
  hiddenCount: number;
  skippedCount: number;
  failedCount: number;
  details: Array<{ externalProductId: string; title: string; action: string; reason?: string }>;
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

export const SellerExternalShopsView: React.FC<SellerExternalShopsViewProps> = ({ token }) => {
  const [subTab, setSubTab] = useState<'connections' | 'products' | 'logs' | 'pushes'>('connections');
  const [connections, setConnections] = useState<ConnectionRow[]>([]);
  const [importedProducts, setImportedProducts] = useState<ImportedProductRow[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogRow[]>([]);
  const [orderPushes, setOrderPushes] = useState<OrderPushRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Connect form
  const [shopName, setShopName] = useState('');
  const [shopUrl, setShopUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [savingConn, setSavingConn] = useState(false);

  // Per-connection action states
  const [busyConnId, setBusyConnId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string>('');
  const [confirmDisconnectId, setConfirmDisconnectId] = useState<number | null>(null);

  // Import preview modal
  const [previewConn, setPreviewConn] = useState<ConnectionRow | null>(null);
  const [previewItems, setPreviewItems] = useState<PreviewProduct[]>([]);
  const [selectedExtIds, setSelectedExtIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [lastSummary, setLastSummary] = useState<ImportSummary | null>(null);

  // Bulk channel selection
  const [selectedProdIds, setSelectedProdIds] = useState<number[]>([]);
  const [bulkMarketplace, setBulkMarketplace] = useState<'keep' | 'on' | 'off'>('keep');
  const [bulkResell, setBulkResell] = useState<'keep' | 'on' | 'off'>('keep');
  const [bulkResellerPrice, setBulkResellerPrice] = useState('');
  const [bulkMaxPrice, setBulkMaxPrice] = useState('');
  const [applyingBulk, setApplyingBulk] = useState(false);

  // Retry push
  const [retryingPushId, setRetryingPushId] = useState<number | null>(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/seller/external-shops', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'তথ্য লোড করা যায়নি।');
      setConnections(Array.isArray(data.connections) ? data.connections : []);
      setImportedProducts(Array.isArray(data.importedProducts) ? data.importedProducts : []);
      setSyncLogs(Array.isArray(data.syncLogs) ? data.syncLogs : []);
      setOrderPushes(Array.isArray(data.orderPushes) ? data.orderPushes : []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'বাইরের শপের তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConnectShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!shopName.trim() || !shopUrl.trim() || !apiKey.trim()) {
      setFeedback({ type: 'error', text: 'শপের নাম, শপ URL এবং API কী সবগুলো পূরণ করুন।' });
      return;
    }
    setSavingConn(true);
    try {
      const res = await fetch('/api/seller/external-shops', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ shopName: shopName.trim(), shopUrl: shopUrl.trim(), apiKey: apiKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'সংযোগ সংরক্ষণ করা যায়নি।');
      setShopName('');
      setShopUrl('');
      setApiKey('');
      setShowKeyInput(false);
      setFeedback({ type: 'success', text: 'নতুন বাইরের শপ নিরাপদে সংযুক্ত হয়েছে। API কী এনক্রিপ্ট করে সংরক্ষিত।' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সংযোগ ব্যর্থ হয়েছে।' });
    } finally {
      setSavingConn(false);
    }
  };

  const handleTestConnection = async (conn: ConnectionRow) => {
    setBusyConnId(conn.id);
    setBusyAction('test');
    setFeedback(null);
    try {
      const res = await fetch(`/api/seller/external-shops/${conn.id}/test`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setFeedback({ type: 'error', text: data?.message || data?.error || 'সংযোগ পরীক্ষা ব্যর্থ হয়েছে।' });
      } else {
        setFeedback({ type: 'success', text: data?.message || 'সংযোগ সফল হয়েছে।' });
      }
      await loadData();
    } catch {
      setFeedback({ type: 'error', text: 'সংযোগ পরীক্ষা করার সময় নেটওয়ার্ক ত্রুটি হয়েছে।' });
    } finally {
      setBusyConnId(null);
      setBusyAction('');
    }
  };

  const handleOpenPreview = async (conn: ConnectionRow) => {
    setBusyConnId(conn.id);
    setBusyAction('preview');
    setFeedback(null);
    setLastSummary(null);
    try {
      const res = await fetch(`/api/seller/external-shops/${conn.id}/preview`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'প্রোডাক্ট প্রিভিউ আনা যায়নি।');
      const items: PreviewProduct[] = Array.isArray(data.products) ? data.products : [];
      setPreviewConn(conn);
      setPreviewItems(items);
      setSelectedExtIds(items.filter((i) => !i.alreadyImported && i.isActive).map((i) => i.externalProductId));
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'প্রোডাক্ট লোড ব্যর্থ হয়েছে।' });
    } finally {
      setBusyConnId(null);
      setBusyAction('');
    }
  };

  const handleImportSelected = async () => {
    if (!previewConn || selectedExtIds.length === 0) return;
    setImporting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/seller/external-shops/${previewConn.id}/import`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ externalProductIds: selectedExtIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'ইমপোর্ট ব্যর্থ হয়েছে।');
      setLastSummary({
        addedCount: data.addedCount || 0,
        updatedCount: data.updatedCount || 0,
        hiddenCount: data.hiddenCount || 0,
        skippedCount: data.skippedCount || 0,
        failedCount: data.failedCount || 0,
        details: Array.isArray(data.details) ? data.details : [],
      });
      setFeedback({
        type: data.failedCount > 0 ? 'error' : 'success',
        text: `ইমপোর্ট সম্পন্ন: নতুন ${data.addedCount || 0}, আপডেট ${data.updatedCount || 0}, বাদ ${data.skippedCount || 0}${data.failedCount > 0 ? `, ব্যর্থ ${data.failedCount}` : ''}`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'ইমপোর্ট করা যায়নি।' });
    } finally {
      setImporting(false);
    }
  };

  const handleSyncNow = async (conn: ConnectionRow) => {
    setBusyConnId(conn.id);
    setBusyAction('sync');
    setFeedback(null);
    try {
      const res = await fetch(`/api/seller/external-shops/${conn.id}/sync`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'সিঙ্ক ব্যর্থ হয়েছে।');
      setFeedback({
        type: data.failedCount > 0 ? 'error' : 'success',
        text: `সিঙ্ক সম্পন্ন (${conn.shopName}): নতুন ${data.addedCount || 0}, আপডেট ${data.updatedCount || 0}, হাইড ${data.hiddenCount || 0}, বাদ ${data.skippedCount || 0}`,
      });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সিঙ্ক ব্যর্থ হয়েছে।' });
    } finally {
      setBusyConnId(null);
      setBusyAction('');
    }
  };

  const handleDisconnect = async (connId: number) => {
    setBusyConnId(connId);
    setBusyAction('disconnect');
    setFeedback(null);
    try {
      const res = await fetch(`/api/seller/external-shops/${connId}/disconnect`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'বিচ্ছিন্ন করা যায়নি।');
      setConfirmDisconnectId(null);
      setFeedback({ type: 'success', text: 'শপটি বিচ্ছিন্ন করা হয়েছে। ইমপোর্ট করা প্রোডাক্টগুলো "বিচ্ছিন্ন" হিসেবে সংরক্ষিত আছে।' });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'বিচ্ছিন্ন করা যায়নি।' });
    } finally {
      setBusyConnId(null);
      setBusyAction('');
    }
  };

  const handleBulkChannelUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProdIds.length === 0) {
      setFeedback({ type: 'error', text: 'বাল্ক আপডেটের জন্য কমপক্ষে একটি প্রোডাক্ট নির্বাচন করুন।' });
      return;
    }
    const payload: Record<string, any> = { productIds: selectedProdIds };
    if (bulkMarketplace !== 'keep') payload.showOnMarketplace = bulkMarketplace === 'on';
    if (bulkResell !== 'keep') payload.resellEnabled = bulkResell === 'on';
    if (bulkResellerPrice.trim()) payload.resellerPriceBdt = Number(bulkResellerPrice);
    if (bulkMaxPrice.trim()) payload.maxSellingPriceBdt = Number(bulkMaxPrice);

    setApplyingBulk(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/seller/external-shops/products/bulk-channel', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'বাল্ক সেটিংস আপডেট ব্যর্থ।');
      setFeedback({ type: 'success', text: `${data.updatedCount}টি প্রোডাক্টের চ্যানেল সেটিংস আপডেট হয়েছে।` });
      setSelectedProdIds([]);
      setBulkMarketplace('keep');
      setBulkResell('keep');
      setBulkResellerPrice('');
      setBulkMaxPrice('');
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'বাল্ক আপডেট ব্যর্থ হয়েছে।' });
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleRetryPush = async (pushId: number) => {
    setRetryingPushId(pushId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/seller/external-shops/order-pushes/${pushId}/retry`, {
        method: 'POST',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'পুনরায় চেষ্টা ব্যর্থ।');
      if (data?.push?.status === 'PUSHED') {
        setFeedback({ type: 'success', text: `অর্ডার #${data.push.orderNumber} সফলভাবে বাইরের শপে পাঠানো হয়েছে।` });
      } else {
        setFeedback({ type: 'error', text: `অর্ডার পাঠানো যায়নি: ${data?.push?.lastError || 'অজানা ত্রুটি'}` });
      }
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'পুনরায় চেষ্টা ব্যর্থ হয়েছে।' });
    } finally {
      setRetryingPushId(null);
    }
  };

  const toggleAllImported = () => {
    if (selectedProdIds.length === importedProducts.length) {
      setSelectedProdIds([]);
    } else {
      setSelectedProdIds(importedProducts.map((p) => p.id));
    }
  };

  const connNameById = useMemo(() => {
    const map = new Map<number, string>();
    connections.forEach((c) => map.set(c.id, c.shopName));
    return map;
  }, [connections]);

  const failedPushCount = orderPushes.filter((p) => p.status === 'FAILED').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#990000]" />
            বাইরের শপ কানেক্ট
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            ZAVORA Express বা একই API ফরম্যাটের যেকোনো বাইরের শপ কানেক্ট করুন, প্রোডাক্ট ইমপোর্ট ও অটো-সিঙ্ক চালু রাখুন।
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      {/* Feedback Banner */}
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

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'connections' as const, label: `কানেকশন (${connections.length})`, icon: Plug },
          { key: 'products' as const, label: `ইমপোর্ট প্রোডাক্ট (${importedProducts.length})`, icon: Package },
          { key: 'logs' as const, label: `সিঙ্ক লগ (${syncLogs.length})`, icon: History },
          {
            key: 'pushes' as const,
            label: `অর্ডার পুশ (${orderPushes.length})${failedPushCount > 0 ? ` • ${failedPushCount} ব্যর্থ` : ''}`,
            icon: Send,
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                active
                  ? 'bg-[#990000] text-white border-[#990000]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONNECTIONS */}
      {subTab === 'connections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Connect New Shop Card */}
          <form
            onSubmit={handleConnectShop}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4 h-fit"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">নতুন বাইরের শপ যুক্ত করুন</h3>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                API কী সার্ভারে এনক্রিপ্টেড অবস্থায় সংরক্ষিত হয় এবং পরে আর সম্পূর্ণ দেখানো হয় না।
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">শপের নাম *</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="যেমন: ZAVORA Express"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">শপ URL *</label>
                <input
                  type="url"
                  value={shopUrl}
                  onChange={(e) => setShopUrl(e.target.value)}
                  placeholder="https://zavoraexpress.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">API Key *</label>
                <div className="relative">
                  <input
                    type={showKeyInput ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="zvr_live_..."
                    autoComplete="off"
                    className="w-full h-10 pl-3 pr-10 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyInput((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle API Key visibility"
                  >
                    {showKeyInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConn}
              className="w-full h-10 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {savingConn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plug className="w-4 h-4" />}
              শপ কানেক্ট করুন
            </button>
          </form>

          {/* Existing Connections */}
          <div className="lg:col-span-7 space-y-3">
            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#990000]" />
                কানেকশন লোড হচ্ছে...
              </div>
            ) : connections.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                এখনো কোনো বাইরের শপ কানেক্ট করা হয়নি। বাম পাশের ফর্ম দিয়ে ZAVORA Express বা অন্য শপ যুক্ত করুন।
              </div>
            ) : (
              connections.map((conn) => {
                const isBusy = busyConnId === conn.id;
                const statusBadge =
                  conn.status === 'CONNECTED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : conn.status === 'ERROR'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                return (
                  <div
                    key={conn.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-base truncate">{conn.shopName}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${statusBadge}`}>
                            {conn.statusLabelBn}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 break-all mt-0.5">{conn.shopUrl}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          API Key: <span className="font-mono text-slate-700">{conn.apiKeyMasked}</span>
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        <div className="font-semibold text-slate-800">{conn.productCount}টি প্রোডাক্ট</div>
                        <div>শেষ সিঙ্ক: {formatTime(conn.lastSyncAt)}</div>
                      </div>
                    </div>

                    {conn.lastSyncError && (
                      <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-700">
                        সর্বশেষ ত্রুটি: {conn.lastSyncError}
                      </div>
                    )}
                    {conn.lastTestMessage && (
                      <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-xs text-slate-600">
                        সংযোগ পরীক্ষা: {conn.lastTestMessage}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTestConnection(conn)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
                      >
                        {isBusy && busyAction === 'test' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                        সংযোগ পরীক্ষা করুন
                      </button>

                      {conn.status !== 'DISCONNECTED' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOpenPreview(conn)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-60"
                          >
                            {isBusy && busyAction === 'preview' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                            প্রোডাক্ট ইমপোর্ট করুন
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSyncNow(conn)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
                          >
                            {isBusy && busyAction === 'sync' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                            এখন সিঙ্ক করুন
                          </button>

                          {confirmDisconnectId === conn.id ? (
                            <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                              <span className="text-xs text-red-700 font-medium">বিচ্ছিন্ন করবেন?</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDisconnect(conn.id)}
                                className="px-2 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                              >
                                হ্যাঁ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDisconnectId(null)}
                                className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
                              >
                                না
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDisconnectId(conn.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-60 ml-auto"
                            >
                              <Unplug className="w-3.5 h-3.5" />
                              বিচ্ছিন্ন করুন
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: IMPORTED PRODUCTS & BULK CHANNEL SET */}
      {subTab === 'products' && (
        <div className="space-y-4">
          {/* Bulk Channel Control Card */}
          <form
            onSubmit={handleBulkChannelUpdate}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                বাল্ক চ্যানেল সেটিংস ({selectedProdIds.length}টি নির্বাচিত)
              </h3>
              <button
                type="button"
                onClick={toggleAllImported}
                className="text-xs font-semibold text-[#990000] hover:underline"
              >
                {selectedProdIds.length === importedProducts.length && importedProducts.length > 0
                  ? 'সব নির্বাচন বাতিল করুন'
                  : 'সবগুলো নির্বাচন করুন'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">মার্কেটপ্লেস</label>
                <select
                  value={bulkMarketplace}
                  onChange={(e) => setBulkMarketplace(e.target.value as any)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="keep">অপরিবর্তিত রাখুন</option>
                  <option value="on">চালু (অনুমোদনের জন্য যাবে)</option>
                  <option value="off">বন্ধ করুন</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">রিসেল</label>
                <select
                  value={bulkResell}
                  onChange={(e) => setBulkResell(e.target.value as any)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="keep">অপরিবর্তিত রাখুন</option>
                  <option value="on">চালু করুন</option>
                  <option value="off">বন্ধ করুন</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">রিসেলার প্রাইস (৳)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={bulkResellerPrice}
                  onChange={(e) => setBulkResellerPrice(e.target.value)}
                  placeholder="যেমন: 450"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">সর্বোচ্চ মূল্য (৳)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={bulkMaxPrice}
                  onChange={(e) => setBulkMaxPrice(e.target.value)}
                  placeholder="যেমন: 650"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={applyingBulk || selectedProdIds.length === 0}
                  className="w-full h-9 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {applyingBulk && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  প্রয়োগ করুন
                </button>
              </div>
            </div>
          </form>

          {importedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              এখনো কোনো প্রোডাক্ট ইমপোর্ট করা হয়নি।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {importedProducts.map((p) => {
                const checked = selectedProdIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`bg-white rounded-2xl border p-3.5 shadow-sm flex gap-3 cursor-pointer transition ${
                      checked ? 'border-[#990000] ring-1 ring-[#990000]/20' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedProdIds((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className="mt-1 w-4 h-4 accent-[#990000] shrink-0"
                    />
                    <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-6 h-6 text-slate-400 m-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-sm font-bold text-slate-900 line-clamp-1">{p.title}</div>
                      <div className="text-xs text-slate-500">
                        {connNameById.get(p.connectionId) || 'External'} • ID: {p.externalProductId} • স্টক: {p.stockQuantity}
                      </div>
                      <div className="text-xs text-slate-700 font-medium">
                        মূল্য: ৳{p.sellingPriceBdt}
                        {p.resellerPriceBdt ? ` • রিসেলার: ৳${p.resellerPriceBdt}` : ''}
                        {p.maxSellingPriceBdt ? ` • সর্বোচ্চ: ৳${p.maxSellingPriceBdt}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {p.connectionDisconnected && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            বিচ্ছিন্ন
                          </span>
                        )}
                        {p.publicationStatus !== 'PUBLISHED' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            লুকানো
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            p.showOnMarketplace
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          মার্কেটপ্লেস: {p.showOnMarketplace ? 'ON' : 'OFF'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            p.resellEnabled
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          রিসেল: {p.resellEnabled ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SYNC LOGS */}
      {subTab === 'logs' && (
        <div className="space-y-3">
          {syncLogs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              এখনো কোনো সিঙ্ক লগ নেই।
            </div>
          ) : (
            syncLogs.map((log) => {
              const targetConn = connections.find((c) => c.id === log.connectionId);
              const badge =
                log.status === 'SUCCESS'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : log.status === 'PARTIAL'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-red-50 text-red-700 border-red-200';
              return (
                <div key={log.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{log.shopName}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge}`}>{log.status}</span>
                      <span className="text-[11px] text-slate-500">{log.triggerType}</span>
                    </div>
                    <div className="text-xs text-slate-600">
                      নতুন {log.addedCount} • আপডেট {log.updatedCount} • হাইড {log.hiddenCount} • বাদ {log.skippedCount} • ব্যর্থ {log.failedCount}
                    </div>
                    {log.errorSummaryBn && <div className="text-xs text-red-600">{log.errorSummaryBn}</div>}
                    <div className="text-[11px] text-slate-400">{formatTime(log.createdAt)}</div>
                  </div>
                  {log.status !== 'SUCCESS' && targetConn && targetConn.status !== 'DISCONNECTED' && (
                    <button
                      type="button"
                      onClick={() => handleSyncNow(targetConn)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-center"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      আবার চেষ্টা করুন
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: OUTBOUND ORDER PUSHES */}
      {subTab === 'pushes' && (
        <div className="space-y-3">
          {orderPushes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              এখনো কোনো বাইরের শপে অর্ডার পুশ হয়নি।
            </div>
          ) : (
            orderPushes.map((p) => {
              const badge =
                p.status === 'PUSHED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : p.status === 'FAILED'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200';
              return (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm inline-flex items-center gap-1">
                        #{p.orderNumber}
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge}`}>{p.status}</span>
                      <span className="text-xs text-slate-500">{connNameById.get(p.connectionId) || 'External'}</span>
                    </div>
                    <div className="text-xs text-slate-600">
                      বাইরের অর্ডার ID: {p.externalOrderId || '—'} • স্ট্যাটাস: {p.externalOrderStatus || '—'} • চেষ্টা: {p.attempts}
                    </div>
                    {p.lastError && <div className="text-xs text-red-600">{p.lastError}</div>}
                    <div className="text-[11px] text-slate-400">শেষ চেষ্টা: {formatTime(p.lastAttemptAt)}</div>
                  </div>
                  {p.status === 'FAILED' && (
                    <button
                      type="button"
                      disabled={retryingPushId === p.id}
                      onClick={() => handleRetryPush(p.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-60 self-start sm:self-center"
                    >
                      {retryingPushId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      পুনরায় পাঠান
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* IMPORT PREVIEW MODAL */}
      {previewConn && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-3xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">প্রোডাক্ট ইমপোর্ট প্রিভিউ — {previewConn.shopName}</h3>
                <p className="text-xs text-slate-500">
                  ইমপোর্ট করা প্রোডাক্ট ডিফল্টভাবে মার্কেটপ্লেস OFF ও রিসেল OFF থাকবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewConn(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {lastSummary && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                  <div className="font-bold text-slate-900">
                    ফলাফল: নতুন {lastSummary.addedCount}, আপডেট {lastSummary.updatedCount}, বাদ {lastSummary.skippedCount}, হাইড {lastSummary.hiddenCount}, ব্যর্থ {lastSummary.failedCount}
                  </div>
                  {lastSummary.details
                    .filter((d) => d.action === 'FAILED' || d.action === 'SKIPPED')
                    .slice(0, 8)
                    .map((d, i) => (
                      <div key={i} className="text-red-700">
                        • {d.title} ({d.externalProductId}): {d.reason || d.action}
                      </div>
                    ))}
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  মোট {previewItems.length}টি প্রোডাক্ট • নির্বাচিত {selectedExtIds.length}টি
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedExtIds(
                      selectedExtIds.length === previewItems.length
                        ? []
                        : previewItems.map((i) => i.externalProductId)
                    )
                  }
                  className="font-semibold text-[#990000] hover:underline"
                >
                  {selectedExtIds.length === previewItems.length ? 'সব বাতিল করুন' : 'সব নির্বাচন করুন'}
                </button>
              </div>

              {previewItems.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">কোনো প্রোডাক্ট পাওয়া যায়নি।</div>
              ) : (
                <div className="space-y-2">
                  {previewItems.map((item) => {
                    const checked = selectedExtIds.includes(item.externalProductId);
                    return (
                      <label
                        key={item.externalProductId}
                        className={`rounded-xl border p-3 flex items-center gap-3 cursor-pointer ${
                          checked ? 'border-[#990000] bg-red-50/20' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedExtIds((prev) =>
                              prev.includes(item.externalProductId)
                                ? prev.filter((id) => id !== item.externalProductId)
                                : [...prev, item.externalProductId]
                            )
                          }
                          className="w-4 h-4 accent-[#990000] shrink-0"
                        />
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-400 m-3.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-900 truncate">{item.title}</div>
                          <div className="text-xs text-slate-500">
                            ৳{item.priceBdt} • স্টক: {item.stockQuantity} • SKU: {item.sku}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {item.alreadyImported && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              আগে ইমপোর্টকৃত
                            </span>
                          )}
                          {!item.isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              লুকানো
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-4 sm:px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setPreviewConn(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                disabled={importing || selectedExtIds.length === 0}
                onClick={handleImportSelected}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-sm font-semibold disabled:opacity-50"
              >
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                নির্বাচিত ইমপোর্ট করুন ({selectedExtIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
