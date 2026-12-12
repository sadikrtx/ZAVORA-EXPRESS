import React, { useState } from 'react';
import {
  Sparkles,
  PlusCircle,
  CheckCircle2,
  Send,
  Layers,
  Briefcase,
  CreditCard,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import { LanguageCode, formatBdt, formatNumber } from '../utils/businessRules';

interface AdminServicesHubSectionProps {
  lang: LanguageCode;
  token: string;
  categories: any[];
  catalog: any[];
  serviceOrders: any[];
  serviceMessages: any[];
  metrics: any;
  onRefresh: () => Promise<void>;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export const AdminServicesHubSection: React.FC<AdminServicesHubSectionProps> = ({
  lang,
  token,
  categories,
  catalog,
  serviceOrders,
  serviceMessages,
  metrics,
  onRefresh,
  onFeedback,
}) => {
  const [adminView, setAdminView] = useState<'ORDERS' | 'CATALOG' | 'CATEGORIES' | 'CHAT'>(
    'ORDERS'
  );

  // Selected Order Management State
  const [selectedOrder, setSelectedOrder] = useState<any | null>(
    () => serviceOrders[0] || null
  );
  const [nextOrderStatus, setNextOrderStatus] = useState<string>('IN_PROGRESS');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<string>('VERIFIED_PAID');
  const [specialistName, setSpecialistName] = useState<string>('');
  const [deliverableTitle, setDeliverableTitle] = useState<string>('');
  const [deliverableMetrics, setDeliverableMetrics] = useState<string>('');
  const [deliverableUrl, setDeliverableUrl] = useState<string>('');
  const [savingOrder, setSavingOrder] = useState(false);

  // New Category Form
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catDescEn, setCatDescEn] = useState('');
  const [catDescBn, setCatDescBn] = useState('');
  const [catBadge, setCatBadge] = useState('GROWTH');
  const [savingCat, setSavingCat] = useState(false);

  // New Service Offering Form
  const [srvCategorySlug, setSrvCategorySlug] = useState(
    categories[0]?.slug || 'meta-advertising'
  );
  const [srvTitleEn, setSrvTitleEn] = useState('');
  const [srvTitleBn, setSrvTitleBn] = useState('');
  const [srvSummaryEn, setSrvSummaryEn] = useState('');
  const [srvSummaryBn, setSrvSummaryBn] = useState('');
  const [srvPriceBdt, setSrvPriceBdt] = useState('1990');
  const [srvDeliveryDays, setSrvDeliveryDays] = useState('3');
  const [srvRevisions, setSrvRevisions] = useState('2');
  const [srvFeatured, setSrvFeatured] = useState(true);
  const [savingSrv, setSavingSrv] = useState(false);

  // Admin Chat Reply
  const [chatOrderId, setChatOrderId] = useState<number>(serviceOrders[0]?.id || 1);
  const [adminChatText, setAdminChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const handleSelectOrder = (ord: any) => {
    setSelectedOrder(ord);
    setNextOrderStatus(ord.orderStatus);
    setNextPaymentStatus(ord.paymentStatus);
    setSpecialistName(ord.assignedSpecialist || 'Xig Growth & Meta Ads Team');
    setDeliverableTitle('');
    setDeliverableMetrics('');
    setDeliverableUrl('');
  };

  const handleSaveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      const res = await fetch(`/api/admin/services/orders/${selectedOrder.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          orderStatus: nextOrderStatus,
          paymentStatus: nextPaymentStatus,
          assignedSpecialist: specialistName,
          newDeliverableTitle: deliverableTitle,
          newDeliverableMetrics: deliverableMetrics,
          newDeliverableUrl: deliverableUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedOrder(data.serviceOrder);
        setDeliverableTitle('');
        setDeliverableMetrics('');
        setDeliverableUrl('');
        onFeedback(
          'success',
          lang === 'bn'
            ? `সার্ভিস অর্ডার ${data.serviceOrder.orderNumber} সফলভাবে আপডেট হয়েছে।`
            : `Service Order ${data.serviceOrder.orderNumber} updated.`
        );
        await onRefresh();
      } else {
        const err = await res.json();
        onFeedback('error', err.error || 'Failed to update service order.');
      }
    } catch {
      onFeedback('error', 'Network error updating service order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameEn.trim() || !catNameBn.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch('/api/admin/services/categories', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          nameEn: catNameEn,
          nameBn: catNameBn,
          descriptionEn: catDescEn || catNameEn,
          descriptionBn: catDescBn || catNameBn,
          badgeText: catBadge,
        }),
      });
      if (res.ok) {
        setCatNameEn('');
        setCatNameBn('');
        setCatDescEn('');
        setCatDescBn('');
        onFeedback(
          'success',
          lang === 'bn'
            ? 'নতুন সার্ভিস ক্যাটাগরি সফলভাবে যুক্ত হয়েছে।'
            : 'New service category created.'
        );
        await onRefresh();
      }
    } catch {
      onFeedback('error', 'Failed to create category.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvTitleEn.trim() || !srvTitleBn.trim()) return;
    setSavingSrv(true);
    try {
      const res = await fetch('/api/admin/services/catalog', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          categorySlug: srvCategorySlug,
          titleEn: srvTitleEn,
          titleBn: srvTitleBn,
          shortSummaryEn: srvSummaryEn || srvTitleEn,
          shortSummaryBn: srvSummaryBn || srvTitleBn,
          startingPriceBdt: Number(srvPriceBdt || 1990),
          deliveryDays: Number(srvDeliveryDays || 3),
          revisionsAllowed: Number(srvRevisions || 2),
          isFeatured: srvFeatured,
        }),
      });
      if (res.ok) {
        setSrvTitleEn('');
        setSrvTitleBn('');
        setSrvSummaryEn('');
        setSrvSummaryBn('');
        onFeedback(
          'success',
          lang === 'bn'
            ? 'নতুন সার্ভিস সফলভাবে ক্যাটালগে প্রকাশিত হয়েছে!'
            : 'New service published to catalog!'
        );
        await onRefresh();
      }
    } catch {
      onFeedback('error', 'Failed to create service.');
    } finally {
      setSavingSrv(false);
    }
  };

  const handleToggleServiceActive = async (srv: any) => {
    try {
      const res = await fetch(`/api/admin/services/catalog/${srv.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ isActive: !srv.isActive }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } catch {
      // ignore
    }
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminChatText.trim() || !chatOrderId) return;
    setSendingChat(true);
    try {
      const res = await fetch(`/api/admin/services/orders/${chatOrderId}/messages`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ message: adminChatText.trim() }),
      });
      if (res.ok) {
        setAdminChatText('');
        onFeedback(
          'success',
          lang === 'bn'
            ? 'রিসেলারের চ্যাটে উত্তর পাঠানো হয়েছে।'
            : 'Specialist reply sent to reseller.'
        );
        await onRefresh();
      }
    } catch {
      onFeedback('error', 'Failed to send reply.');
    } finally {
      setSendingChat(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-services-hub-section">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? 'মোট সার্ভিস অর্ডার' : 'Total Service Orders'}
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {formatNumber(metrics?.totalOrders || serviceOrders.length, lang)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? 'চলমান ক্যাম্পেইন' : 'Active Campaigns'}
          </div>
          <div className="text-2xl font-mono font-bold text-indigo-600 tabular-nums mt-1">
            {formatNumber(metrics?.activeInProgressCount || 0, lang)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? 'পেমেন্ট ভেরিফিকেশন বাকি' : 'Pending Verification'}
          </div>
          <div className="text-2xl font-mono font-bold text-amber-600 tabular-nums mt-1">
            {formatNumber(metrics?.pendingPaymentVerificationCount || 0, lang)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? 'ভেরিফাইড সার্ভিস রেভিনিউ' : 'Verified Service Revenue'}
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-600 tabular-nums mt-1">
            {formatBdt(metrics?.verifiedRevenueBdt || 0, lang)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? 'ম্যানেজড অ্যাড বাজেট' : 'Managed Ad Budget'}
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums mt-1">
            {formatBdt(metrics?.totalManagedAdBudgetBdt || 0, lang)}
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
        {[
          {
            id: 'ORDERS' as const,
            labelBn: `রিসেলার সার্ভিস অর্ডার ও পেমেন্ট (${serviceOrders.length})`,
            labelEn: `Service Orders & Payments (${serviceOrders.length})`,
            icon: Briefcase,
          },
          {
            id: 'CATALOG' as const,
            labelBn: `সার্ভিস ক্যাটালগ (${catalog.length})`,
            labelEn: `Service Catalog (${catalog.length})`,
            icon: Sparkles,
          },
          {
            id: 'CATEGORIES' as const,
            labelBn: `সার্ভিস ক্যাটাগরি (${categories.length})`,
            labelEn: `Categories (${categories.length})`,
            icon: Layers,
          },
          {
            id: 'CHAT' as const,
            labelBn: 'রিসেলার সাপোর্ট চ্যাট',
            labelEn: 'Service Support Chat',
            icon: MessageSquare,
          },
        ].map((tItem) => {
          const Icon = tItem.icon;
          return (
            <button
              key={tItem.id}
              onClick={() => setAdminView(tItem.id)}
              data-testid={`admin-services-subtab-${tItem.id.toLowerCase()}`}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                adminView === tItem.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? tItem.labelBn : tItem.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* 1. SERVICE ORDERS, PAYMENT VERIFICATION & DELIVERABLES */}
      {adminView === 'ORDERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn'
                ? 'সকল রিসেলার সার্ভিস অর্ডার তালিকা'
                : 'All Reseller Service Orders'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-2.5 px-2">Order</th>
                    <th className="py-2.5 px-2">Reseller & Store</th>
                    <th className="py-2.5 px-2">Service</th>
                    <th className="py-2.5 px-2 text-right">Total (৳)</th>
                    <th className="py-2.5 px-2 text-right">Payment & Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {serviceOrders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => handleSelectOrder(ord)}
                      className={`cursor-pointer transition-colors ${
                        selectedOrder?.id === ord.id ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-2 font-mono font-bold text-indigo-600 whitespace-nowrap">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-semibold text-slate-900">{ord.resellerName}</div>
                        <div className="text-[11px] text-slate-500">{ord.storeName}</div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium text-slate-800 truncate max-w-[165px]">
                          {lang === 'bn' ? ord.serviceTitleBn : ord.serviceTitleEn}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {ord.selectedTier}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                        {formatBdt(ord.totalPayableBdt, lang)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-[11px] whitespace-nowrap">
                        <div className="font-bold text-slate-900">{ord.orderStatus}</div>
                        <div
                          className={
                            ord.paymentStatus === 'VERIFIED_PAID'
                              ? 'text-emerald-600 font-semibold text-[10px]'
                              : 'text-amber-600 font-semibold text-[10px]'
                          }
                        >
                          {ord.paymentMethod} ·{' '}
                          {ord.paymentStatus === 'VERIFIED_PAID' ? 'PAID' : 'PENDING'}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right 5 Cols: Order Inspector, Payment Verification & Deliverable Publisher */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
            {selectedOrder ? (
              <form onSubmit={handleSaveOrderUpdate} className="space-y-4">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-mono font-bold text-indigo-600">
                      {selectedOrder.orderNumber}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {selectedOrder.resellerName} ({selectedOrder.storeName})
                    </h4>
                  </div>
                  <div className="text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {formatBdt(selectedOrder.totalPayableBdt, lang)}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-700">
                    Payment Proof: {selectedOrder.paymentMethod} · TrxID:{' '}
                    <span className="font-mono">{selectedOrder.transactionId || 'N/A'}</span> ·
                    Phone: <span className="font-mono">{selectedOrder.senderPhone || 'N/A'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Payment Verification
                    </label>
                    <select
                      value={nextPaymentStatus}
                      onChange={(e) => setNextPaymentStatus(e.target.value)}
                      data-testid="admin-service-payment-select"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                      <option value="VERIFIED_PAID">VERIFIED_PAID</option>
                      <option value="REJECTED">REJECTED</option>
                      <option value="REFUNDED">REFUNDED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Service Order Status
                    </label>
                    <select
                      value={nextOrderStatus}
                      onChange={(e) => setNextOrderStatus(e.target.value)}
                      data-testid="admin-service-status-select"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="QUEUED">QUEUED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="WAITING_FOR_RESELLER_INPUT">WAITING_FOR_RESELLER_INPUT</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="REVISION_REQUESTED">REVISION_REQUESTED</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Specialist / Media Buyer
                  </label>
                  <input
                    type="text"
                    value={specialistName}
                    onChange={(e) => setSpecialistName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="text-xs font-bold text-slate-800">
                    {lang === 'bn'
                      ? 'নতুন ডেলিভারেবল বা ক্যাম্পেইন রিপোর্ট যুক্ত করুন'
                      : 'Attach New Deliverable / Campaign Report'}
                  </div>
                  <input
                    type="text"
                    value={deliverableTitle}
                    onChange={(e) => setDeliverableTitle(e.target.value)}
                    placeholder="Deliverable Title (e.g. Week 1 Meta Ads ROAS Report)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={deliverableMetrics}
                    onChange={(e) => setDeliverableMetrics(e.target.value)}
                    placeholder="Metrics Summary (e.g. Reach: 42,000 • CTR: 4.5% • 38 Orders)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={deliverableUrl}
                    onChange={(e) => setDeliverableUrl(e.target.value)}
                    placeholder="Report or Asset URL (https://...)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingOrder}
                  data-testid="admin-save-service-order-btn"
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {savingOrder
                    ? 'Saving...'
                    : lang === 'bn'
                    ? 'অর্ডার, পেমেন্ট ও ডেলিভারেবল আপডেট করুন'
                    : 'Save Order, Payment & Deliverable'}
                </button>
              </form>
            ) : (
              <div className="text-xs text-slate-500">Select a service order to inspect.</div>
            )}
          </div>
        </div>
      )}

      {/* 2. DYNAMIC SERVICE CATALOG MANAGER */}
      {adminView === 'CATALOG' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? 'সক্রিয় সার্ভিস ক্যাটালগ' : 'Dynamic Service Catalog'}
            </h3>
            <div className="divide-y divide-slate-100">
              {catalog.map((srv) => (
                <div key={srv.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-indigo-600 font-semibold">
                      {srv.code} · {srv.categorySlug}
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      {lang === 'bn' ? srv.titleBn : srv.titleEn}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Starting: {formatBdt(srv.startingPriceBdt, lang)} · {srv.deliveryDays} Days
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleServiceActive(srv)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      srv.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {srv.isActive ? 'ACTIVE' : 'PAUSED'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateService}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'bn'
                ? 'নতুন মার্কেটিং সার্ভিস যুক্ত করুন'
                : 'Add New Service Offering'}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={srvCategorySlug}
                onChange={(e) => setSrvCategorySlug(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.nameEn} ({c.nameBn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Service Title (English) *
              </label>
              <input
                type="text"
                required
                value={srvTitleEn}
                onChange={(e) => setSrvTitleEn(e.target.value)}
                placeholder="e.g. Google Shopping & Search Ads Setup"
                data-testid="admin-new-service-title-en"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Service Title (Bengali) *
              </label>
              <input
                type="text"
                required
                value={srvTitleBn}
                onChange={(e) => setSrvTitleBn(e.target.value)}
                placeholder="যেমন: গুগল শপিং ও সার্চ অ্যাডস ক্যাম্পেইন সেটআপ"
                data-testid="admin-new-service-title-bn"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Starting ৳ *
                </label>
                <input
                  type="number"
                  required
                  value={srvPriceBdt}
                  onChange={(e) => setSrvPriceBdt(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Days *
                </label>
                <input
                  type="number"
                  required
                  value={srvDeliveryDays}
                  onChange={(e) => setSrvDeliveryDays(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Revisions
                </label>
                <input
                  type="number"
                  required
                  value={srvRevisions}
                  onChange={(e) => setSrvRevisions(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSrv}
              data-testid="admin-create-service-btn"
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              {savingSrv ? 'Publishing...' : 'Publish Service to Catalog'}
            </button>
          </form>
        </div>
      )}

      {/* 3. DYNAMIC CATEGORIES MANAGER */}
      {adminView === 'CATEGORIES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Service Categories</h3>
            <div className="divide-y divide-slate-100">
              {categories.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {c.nameEn} / {c.nameBn}
                    </div>
                    <div className="text-xs text-slate-500">{c.descriptionEn}</div>
                  </div>
                  <span className="text-xs font-mono text-indigo-600">{c.slug}</span>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">Create Service Category</h3>
            <input
              type="text"
              required
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              placeholder="Category Name (English)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              placeholder="ক্যাটাগরির নাম (বাংলা)"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              value={catDescEn}
              onChange={(e) => setCatDescEn(e.target.value)}
              placeholder="Category Description"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={savingCat}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Add Category
            </button>
          </form>
        </div>
      )}

      {/* 4. ADMIN SPECIALIST SUPPORT CHAT */}
      {adminView === 'CHAT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="lg:col-span-4 space-y-2 border-r border-slate-100 pr-4">
            {serviceOrders.map((ord) => (
              <button
                key={ord.id}
                onClick={() => setChatOrderId(ord.id)}
                className={`w-full text-left p-3 rounded-lg border text-xs cursor-pointer ${
                  chatOrderId === ord.id
                    ? 'bg-indigo-50 border-indigo-300'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-mono font-bold text-indigo-600">{ord.orderNumber}</div>
                <div className="font-semibold text-slate-900">{ord.resellerName}</div>
                <div className="text-[11px] text-slate-500 truncate">{ord.serviceTitleEn}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {serviceMessages
                .filter((m) => m.serviceOrderId === chatOrderId)
                .map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-xs ${
                      m.senderRole === 'ADMIN_SPECIALIST'
                        ? 'bg-slate-900 text-white ml-8'
                        : 'bg-slate-100 text-slate-900 mr-8'
                    }`}
                  >
                    <div className="text-[10px] opacity-75 font-bold mb-1">{m.senderName}</div>
                    <div>{m.message}</div>
                  </div>
                ))}
            </div>
            <form onSubmit={handleSendAdminReply} className="flex gap-2">
              <input
                type="text"
                value={adminChatText}
                onChange={(e) => setAdminChatText(e.target.value)}
                placeholder="Reply as Xig Services Specialist..."
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Send Reply
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
