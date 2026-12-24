import React, { useEffect, useState, useCallback } from 'react';
import {
  MessageSquare,
  BookOpen,
  Printer,
  Smartphone,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Trash2,
  Save,
  KeyRound,
} from 'lucide-react';
import {
  SUPPORT_TICKET_SUBJECTS,
  getSupportTicketStatusLabelBn,
  GUIDELINE_CATEGORIES,
  getGuidelineCategoryLabelBn,
  LEARNING_CATEGORIES,
  CUSTOM_PRINT_PRODUCT_TYPES,
  getCustomPrintStatusLabelBn,
  getCustomPrintTypeLabelBn,
  getFreelanceApprovalLabelBn,
  getFreelanceOrderStatusLabelBn,
} from '../utils/businessRules';

interface AdminSupportAndServicesViewProps {
  token: string;
}

type SectionKey = 'TICKETS' | 'CONTENT' | 'CUSTOM_PRINT' | 'UTILITY' | 'FREELANCE';

export const AdminSupportAndServicesView: React.FC<AdminSupportAndServicesViewProps> = ({
  token,
}) => {
  const [section, setSection] = useState<SectionKey>('TICKETS');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Tickets
  const [tickets, setTickets] = useState<any[]>([]);
  const [unreadTickets, setUnreadTickets] = useState(0);
  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketSubjectFilter, setTicketSubjectFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [ticketReplies, setTicketReplies] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [contacts, setContacts] = useState({
    hotline: '',
    whatsapp: '',
    telegram: '',
    facebook: '',
    email: '',
  });

  // Guidelines & Learning
  const [guidelines, setGuidelines] = useState<any[]>([]);
  const [gForm, setGForm] = useState({
    titleBn: '',
    category: 'HOW_TO_SELL',
    contentBn: '',
    videoUrl: '',
  });
  const [learningList, setLearningList] = useState<any[]>([]);
  const [lForm, setLForm] = useState({
    titleBn: '',
    category: LEARNING_CATEGORIES[0] as string,
    itemType: 'VIDEO',
    descriptionBn: '',
    videoUrl: '',
    durationText: '',
  });

  // Custom Print
  const [cpPrices, setCpPrices] = useState({
    advanceDeliveryBdt: 0,
    TSHIRT: 0,
    MUG: 0,
    CAP: 0,
    BAG: 0,
  });
  const [cpOrders, setCpOrders] = useState<any[]>([]);

  // Utility API
  const [utilConfig, setUtilConfig] = useState({
    providerName: '',
    apiBaseUrl: '',
    rechargeCommissionRatePct: 0,
    billPayCommissionRatePct: 0,
    hasApiKey: false,
    apiKeyMasked: '',
  });
  const [utilApiKeyInput, setUtilApiKeyInput] = useState('');
  const [utilSummary, setUtilSummary] = useState({
    totalRechargeBdt: 0,
    totalBillPayBdt: 0,
    totalCommissionBdt: 0,
  });
  const [utilTx, setUtilTx] = useState<any[]>([]);

  // Freelance
  const [frServices, setFrServices] = useState<any[]>([]);
  const [frOrders, setFrOrders] = useState<any[]>([]);

  const headers = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadSection = useCallback(
    async (sec: SectionKey) => {
      setLoading(true);
      try {
        if (sec === 'TICKETS') {
          const params = new URLSearchParams({
            status: ticketStatusFilter,
            subjectCategory: ticketSubjectFilter,
            search: ticketSearch,
          });
          const res = await fetch(`/api/admin/support-tickets?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json();
          if (res.ok) {
            setTickets(json.tickets || []);
            setUnreadTickets(Number(json.unreadCount || 0));
            if (json.contacts) setContacts(json.contacts);
          }
        } else if (sec === 'CONTENT') {
          const [gRes, lRes] = await Promise.all([
            fetch('/api/admin/guidelines', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('/api/admin/learning', { headers: { Authorization: `Bearer ${token}` } }),
          ]);
          const gJson = await gRes.json();
          const lJson = await lRes.json();
          if (gRes.ok) setGuidelines(gJson.guidelines || []);
          if (lRes.ok) setLearningList(lJson.items || []);
        } else if (sec === 'CUSTOM_PRINT') {
          const res = await fetch('/api/admin/custom-print', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json();
          if (res.ok) {
            setCpOrders(json.orders || []);
            if (json.pricesConfig) {
              setCpPrices({
                advanceDeliveryBdt: Number(json.pricesConfig.advanceDeliveryBdt || 0),
                TSHIRT: Number(json.pricesConfig.prices?.TSHIRT || 0),
                MUG: Number(json.pricesConfig.prices?.MUG || 0),
                CAP: Number(json.pricesConfig.prices?.CAP || 0),
                BAG: Number(json.pricesConfig.prices?.BAG || 0),
              });
            }
          }
        } else if (sec === 'UTILITY') {
          const res = await fetch('/api/admin/utility', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json();
          if (res.ok) {
            if (json.config) setUtilConfig(json.config);
            if (json.summary) setUtilSummary(json.summary);
            setUtilTx(json.transactions || []);
          }
        } else if (sec === 'FREELANCE') {
          const res = await fetch('/api/admin/freelance', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json();
          if (res.ok) {
            setFrServices(json.services || []);
            setFrOrders(json.orders || []);
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [token, ticketStatusFilter, ticketSubjectFilter, ticketSearch]
  );

  useEffect(() => {
    loadSection(section);
  }, [section, loadSection]);

  const openTicket = async (t: any) => {
    const res = await fetch(`/api/admin/support-tickets/${t.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (res.ok) {
      setActiveTicket(json.ticket);
      setTicketReplies(json.replies || []);
      setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, unreadByAdmin: false } : x)));
    }
  };

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    const res = await fetch(`/api/admin/support-tickets/${activeTicket.id}/replies`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ message: replyText.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ type: 'error', text: json?.error || 'উত্তর পাঠানো যায়নি।' });
      return;
    }
    setReplyText('');
    setTicketReplies((p) => [...p, json.reply]);
    setActiveTicket(json.ticket);
    setTickets((p) => p.map((x) => (x.id === activeTicket.id ? json.ticket : x)));
    setNotice({ type: 'success', text: 'উত্তর পাঠানো হয়েছে এবং ইউজারকে নোটিফিকেশন দেওয়া হয়েছে।' });
  };

  const handleTicketStatus = async (status: 'OPEN' | 'CLOSED') => {
    if (!activeTicket) return;
    const res = await fetch(`/api/admin/support-tickets/${activeTicket.id}/status`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok) {
      setActiveTicket(json.ticket);
      setTickets((p) => p.map((x) => (x.id === activeTicket.id ? json.ticket : x)));
      setNotice({ type: 'success', text: `টিকেট স্ট্যাটাস পরিবর্তন: ${getSupportTicketStatusLabelBn(status)}` });
    }
  };

  const handleSaveContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/support-contacts', {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify(contacts),
    });
    if (res.ok) setNotice({ type: 'success', text: 'সাপোর্ট যোগাযোগ তথ্য সংরক্ষিত হয়েছে।' });
    else setNotice({ type: 'error', text: 'সংরক্ষণ করা যায়নি।' });
  };

  const handleCreateGuideline = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/guidelines', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(gForm),
    });
    const json = await res.json();
    if (!res.ok) return setNotice({ type: 'error', text: json?.error || 'তৈরি করা যায়নি।' });
    setGForm({ titleBn: '', category: 'HOW_TO_SELL', contentBn: '', videoUrl: '' });
    setNotice({ type: 'success', text: 'গাইডলাইন যুক্ত হয়েছে।' });
    loadSection('CONTENT');
  };

  const handleCreateLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/learning', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(lForm),
    });
    const json = await res.json();
    if (!res.ok) return setNotice({ type: 'error', text: json?.error || 'তৈরি করা যায়নি।' });
    setLForm({
      titleBn: '',
      category: LEARNING_CATEGORIES[0],
      itemType: 'VIDEO',
      descriptionBn: '',
      videoUrl: '',
      durationText: '',
    });
    setNotice({ type: 'success', text: 'লার্নিং কনটেন্ট যুক্ত হয়েছে।' });
    loadSection('CONTENT');
  };

  const handleSaveCpPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/custom-print/prices', {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({
        advanceDeliveryBdt: cpPrices.advanceDeliveryBdt,
        prices: {
          TSHIRT: cpPrices.TSHIRT,
          MUG: cpPrices.MUG,
          CAP: cpPrices.CAP,
          BAG: cpPrices.BAG,
        },
      }),
    });
    if (res.ok) {
      setNotice({ type: 'success', text: 'কাস্টম প্রিন্ট মূল্য তালিকা সংরক্ষিত হয়েছে।' });
      loadSection('CUSTOM_PRINT');
    } else setNotice({ type: 'error', text: 'মূল্য তালিকা সংরক্ষণ করা যায়নি।' });
  };

  const handleCpOrderStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/custom-print/orders/${id}/status`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice({ type: 'success', text: 'অর্ডার স্ট্যাটাস আপডেট হয়েছে।' });
      loadSection('CUSTOM_PRINT');
    }
  };

  const handleSaveUtilityConfig = async (e: React.FormEvent, clearKey = false) => {
    e.preventDefault();
    const res = await fetch('/api/admin/utility/config', {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({
        providerName: utilConfig.providerName,
        apiBaseUrl: utilConfig.apiBaseUrl,
        rechargeCommissionRatePct: utilConfig.rechargeCommissionRatePct,
        billPayCommissionRatePct: utilConfig.billPayCommissionRatePct,
        apiKey: utilApiKeyInput.trim() || undefined,
        clearApiKey: clearKey,
      }),
    });
    const json = await res.json();
    if (!res.ok) return setNotice({ type: 'error', text: json?.error || 'সংরক্ষণ করা যায়নি।' });
    setUtilConfig(json.config);
    setUtilApiKeyInput('');
    setNotice({ type: 'success', text: clearKey ? 'API কী মুছে ফেলা হয়েছে।' : 'রিচার্জ API সেটিংস সংরক্ষিত হয়েছে।' });
  };

  const handleApproveService = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    const res = await fetch(`/api/admin/freelance/services/${id}/approval`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice({ type: 'success', text: status === 'APPROVED' ? 'সার্ভিস অনুমোদিত হয়েছে।' : 'সার্ভিস বাতিল হয়েছে।' });
      loadSection('FREELANCE');
    }
  };

  const handleFreelanceOrderStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/freelance/orders/${id}/status`, {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice({ type: 'success', text: 'ফ্রিল্যান্সিং অর্ডার স্ট্যাটাস আপডেট হয়েছে।' });
      loadSection('FREELANCE');
    }
  };

  return (
    <div data-testid="admin-support-services-view" className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">সাপোর্ট ও সার্ভিস ব্যবস্থাপনা</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          টিকেট ইনবক্স, গাইডলাইন/লার্নিং, কাস্টম প্রিন্ট, মোবাইল রিচার্জ API এবং ফ্রিল্যান্সিং মার্কেটপ্লেস।
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'TICKETS', label: 'সাপোর্ট টিকেট', icon: MessageSquare, badge: unreadTickets },
            { key: 'CONTENT', label: 'গাইডলাইন ও লার্নিং', icon: BookOpen },
            { key: 'CUSTOM_PRINT', label: 'কাস্টম প্রিন্ট', icon: Printer },
            { key: 'UTILITY', label: 'রিচার্জ ও বিল পে API', icon: Smartphone },
            { key: 'FREELANCE', label: 'ফ্রিল্যান্সিং', icon: Briefcase },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              data-testid={`admin-ss-tab-${t.key}`}
              onClick={() => setSection(t.key)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition ${
                section === t.key
                  ? 'bg-[#990000] text-white border-[#990000]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {'badge' in t && Number(t.badge || 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-900">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loading && (
        <div className="py-4 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>লোড হচ্ছে...</span>
        </div>
      )}

      {/* 1. TICKETS */}
      {section === 'TICKETS' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ticketStatusFilter}
                  onChange={(e) => setTicketStatusFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs"
                >
                  <option value="ALL">সব স্ট্যাটাস</option>
                  <option value="OPEN">খোলা</option>
                  <option value="ANSWERED">উত্তর পেয়েছেন</option>
                  <option value="CLOSED">বন্ধ</option>
                </select>
                <select
                  value={ticketSubjectFilter}
                  onChange={(e) => setTicketSubjectFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs"
                >
                  <option value="ALL">সব বিষয়</option>
                  {SUPPORT_TICKET_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="টিকেট নম্বর বা নাম খুঁজুন..."
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
              />
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openTicket(t)}
                    className={`w-full text-left p-3 rounded-xl border text-xs space-y-1 cursor-pointer ${
                      activeTicket?.id === t.id
                        ? 'bg-rose-50 border-[#990000]/40'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5 truncate">
                        {t.unreadByAdmin && <span className="w-2 h-2 rounded-full bg-[#990000]" />}
                        {t.subject}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
                        {t.statusLabelBn || getSupportTicketStatusLabelBn(t.status)}
                      </span>
                    </div>
                    <div className="text-slate-500">
                      {t.customerName} · <span className="font-mono">{t.ticketNumber}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
              {!activeTicket ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  বিস্তারিত দেখতে বাম পাশ থেকে একটি টিকেট নির্বাচন করুন।
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{activeTicket.subject}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {activeTicket.ticketNumber} · {activeTicket.customerName}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {String(activeTicket.status).toUpperCase() === 'CLOSED' ? (
                        <button
                          type="button"
                          onClick={() => handleTicketStatus('OPEN')}
                          className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold cursor-pointer"
                        >
                          পুনরায় খুলুন
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTicketStatus('CLOSED')}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          বন্ধ করুন
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 max-h-[280px] overflow-y-auto">
                    {ticketReplies.map((r) => (
                      <div
                        key={r.id}
                        className={`p-3 rounded-xl border text-xs ${
                          r.senderRole === 'ADMIN'
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="font-bold text-slate-800 mb-0.5">{r.senderName}</div>
                        <div className="whitespace-pre-wrap text-slate-700">{r.message}</div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAdminReply} className="space-y-2">
                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="অ্যাডমিন উত্তর লিখুন..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 rounded-xl bg-[#990000] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>উত্তর পাঠান</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* Support Contacts Editor */}
          <form
            onSubmit={handleSaveContacts}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">
              সাপোর্ট যোগাযোগ তথ্য (খালি রাখলে দেখাবে না)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(['hotline', 'whatsapp', 'telegram', 'facebook', 'email'] as const).map((field) => (
                <div key={field}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1 capitalize">
                    {field}
                  </label>
                  <input
                    type="text"
                    value={(contacts as any)[field] || ''}
                    onChange={(e) => setContacts((p) => ({ ...p, [field]: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="px-4 h-9 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>সংরক্ষণ করুন</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. GUIDELINES & LEARNING */}
      {section === 'CONTENT' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">সেলস গাইডলাইন যুক্ত করুন</h2>
            <form onSubmit={handleCreateGuideline} className="space-y-3">
              <input
                type="text"
                required
                placeholder="শিরোনাম (বাংলা)"
                value={gForm.titleBn}
                onChange={(e) => setGForm((p) => ({ ...p, titleBn: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
              <select
                value={gForm.category}
                onChange={(e) => setGForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              >
                {GUIDELINE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.labelBn}
                  </option>
                ))}
              </select>
              <input
                type="url"
                placeholder="ভিডিও লিংক (ঐচ্ছিক - YouTube/Drive/Direct)"
                value={gForm.videoUrl}
                onChange={(e) => setGForm((p) => ({ ...p, videoUrl: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
              <textarea
                rows={4}
                required
                placeholder="বাংলা কনটেন্ট লিখুন..."
                value={gForm.contentBn}
                onChange={(e) => setGForm((p) => ({ ...p, contentBn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
              >
                গাইডলাইন প্রকাশ করুন
              </button>
            </form>
            <div className="space-y-2 pt-3 border-t border-slate-100">
              {guidelines.map((g) => (
                <div key={g.id} className="p-3 rounded-xl border border-slate-200 flex justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{g.titleBn}</div>
                    <div className="text-slate-500">{getGuidelineCategoryLabelBn(g.category)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/guidelines/${g.id}`, {
                        method: 'DELETE',
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      loadSection('CONTENT');
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">লার্নিং আইটেম যুক্ত করুন</h2>
            <form onSubmit={handleCreateLearning} className="space-y-3">
              <input
                type="text"
                required
                placeholder="শিরোনাম (বাংলা)"
                value={lForm.titleBn}
                onChange={(e) => setLForm((p) => ({ ...p, titleBn: e.target.value }))}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={lForm.category}
                  onChange={(e) => setLForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm"
                >
                  {LEARNING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={lForm.itemType}
                  onChange={(e) => setLForm((p) => ({ ...p, itemType: e.target.value }))}
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="VIDEO">ভিডিও</option>
                  <option value="ARTICLE">আর্টিকেল</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="url"
                  placeholder="ভিডিও লিংক (ঐচ্ছিক)"
                  value={lForm.videoUrl}
                  onChange={(e) => setLForm((p) => ({ ...p, videoUrl: e.target.value }))}
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
                <input
                  type="text"
                  placeholder="সময় (যেমন: 05:30)"
                  value={lForm.durationText}
                  onChange={(e) => setLForm((p) => ({ ...p, durationText: e.target.value }))}
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <textarea
                rows={4}
                required
                placeholder="বিবরণ লিখুন..."
                value={lForm.descriptionBn}
                onChange={(e) => setLForm((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
              >
                লার্নিং প্রকাশ করুন
              </button>
            </form>
            <div className="space-y-2 pt-3 border-t border-slate-100">
              {learningList.map((item) => (
                <div key={item.id} className="p-3 rounded-xl border border-slate-200 flex justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{item.titleBn}</div>
                    <div className="text-slate-500">
                      {item.category} · {item.itemType === 'VIDEO' ? 'ভিডিও' : 'আর্টিকেল'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/learning/${item.id}`, {
                        method: 'DELETE',
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      loadSection('CONTENT');
                    }}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. CUSTOM PRINT */}
      {section === 'CUSTOM_PRINT' && (
        <div className="space-y-5">
          <form onSubmit={handleSaveCpPrices} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              কাস্টম প্রিন্ট মূল্য তালিকা (0 রাখলে "শীঘ্রই আসছে" দেখাবে)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {CUSTOM_PRINT_PRODUCT_TYPES.map((t) => (
                <div key={t.key}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.labelBn} (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={(cpPrices as any)[t.key]}
                    onChange={(e) => setCpPrices((p) => ({ ...p, [t.key]: Number(e.target.value) || 0 }))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  অগ্রিম ডেলিভারি (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cpPrices.advanceDeliveryBdt}
                  onChange={(e) =>
                    setCpPrices((p) => ({ ...p, advanceDeliveryBdt: Number(e.target.value) || 0 }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-4 h-10 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
            >
              মূল্য তালিকা সংরক্ষণ করুন
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">অর্ডার কিউ ({cpOrders.length})</h2>
            {cpOrders.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">কোনো কাস্টম প্রিন্ট অর্ডার নেই।</div>
            ) : (
              <div className="space-y-3">
                {cpOrders.map((o) => (
                  <div key={o.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3 justify-between text-xs">
                    <div className="flex gap-3 items-center">
                      <img src={o.designImageUrl} alt={o.orderNumber} className="w-12 h-12 rounded-lg object-cover border" />
                      <div>
                        <div className="font-mono font-bold text-slate-900">
                          {o.orderNumber} · {getCustomPrintTypeLabelBn(o.productType)} x{o.quantity}
                        </div>
                        <div className="text-slate-600">
                          {o.shopName} → {o.customerName} ({o.customerPhone})
                        </div>
                        <div className="text-slate-500 font-mono">
                          মোট: ৳{o.totalAmountBdt} · লাভ: ৳{o.profitBdt} · অগ্রিম: ৳{o.advanceDeliveryBdt}
                        </div>
                      </div>
                    </div>
                    <select
                      value={o.status}
                      onChange={(e) => handleCpOrderStatus(o.id, e.target.value)}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold"
                    >
                      {['PENDING', 'PRINTING', 'COURIER', 'DELIVERED', 'CANCELLED'].map((st) => (
                        <option key={st} value={st}>
                          {getCustomPrintStatusLabelBn(st)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. UTILITY API */}
      {section === 'UTILITY' && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">মোট রিচার্জ</div>
              <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">
                ৳{utilSummary.totalRechargeBdt}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">মোট বিল পে</div>
              <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">
                ৳{utilSummary.totalBillPayBdt}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs text-slate-500">মোট কমিশন</div>
              <div className="text-lg font-extrabold font-mono text-emerald-700 mt-1">
                ৳{utilSummary.totalCommissionBdt}
              </div>
            </div>
          </div>

          <form onSubmit={(e) => handleSaveUtilityConfig(e, false)} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#990000]" />
                <span>মোবাইল রিচার্জ ও বিল পে API কনফিগারেশন (সার্ভার-সাইড)</span>
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  utilConfig.hasApiKey && utilConfig.apiBaseUrl
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {utilConfig.hasApiKey && utilConfig.apiBaseUrl ? 'সংযুক্ত' : 'অসংযুক্ত (শীঘ্রই আসছে)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">প্রোভাইডার নাম</label>
                <input
                  type="text"
                  value={utilConfig.providerName}
                  onChange={(e) => setUtilConfig((p) => ({ ...p, providerName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">API Endpoint URL (https://)</label>
                <input
                  type="url"
                  value={utilConfig.apiBaseUrl}
                  onChange={(e) => setUtilConfig((p) => ({ ...p, apiBaseUrl: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  রিচার্জ কমিশন (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={25}
                  value={utilConfig.rechargeCommissionRatePct}
                  onChange={(e) =>
                    setUtilConfig((p) => ({ ...p, rechargeCommissionRatePct: Number(e.target.value) || 0 }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  বিল পে কমিশন (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={25}
                  value={utilConfig.billPayCommissionRatePct}
                  onChange={(e) =>
                    setUtilConfig((p) => ({ ...p, billPayCommissionRatePct: Number(e.target.value) || 0 }))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  API Key (শুধুমাত্র সার্ভারে সংরক্ষিত থাকে{utilConfig.hasApiKey ? ` — বর্তমান: ${utilConfig.apiKeyMasked}` : ''})
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder={utilConfig.hasApiKey ? 'পরিবর্তন করতে নতুন কী দিন, নাহলে খালি রাখুন' : 'API কী লিখুন'}
                  value={utilApiKeyInput}
                  onChange={(e) => setUtilApiKeyInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-[#990000] text-white text-xs font-bold cursor-pointer"
              >
                সেটিংস সংরক্ষণ করুন
              </button>
              {utilConfig.hasApiKey && (
                <button
                  type="button"
                  onClick={(e) => handleSaveUtilityConfig(e, true)}
                  className="px-4 h-10 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  API কী সরিয়ে ফেলুন
                </button>
              )}
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900">সকল লেনদেন ({utilTx.length})</h2>
            {utilTx.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">কোনো লেনদেন নেই।</div>
            ) : (
              utilTx.map((tx) => (
                <div key={tx.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <span>
                    {tx.txNumber} · {tx.providerOrOperator} ({tx.accountOrMobile})
                  </span>
                  <span className="font-mono font-bold">
                    ৳{tx.amountBdt} · {tx.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. FREELANCE */}
      {section === 'FREELANCE' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">সার্ভিস অনুমোদন ({frServices.length})</h2>
            {frServices.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">কোনো ফ্রিল্যান্সিং সার্ভিস জমা পড়েনি।</div>
            ) : (
              frServices.map((s) => (
                <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{s.titleBn}</div>
                      <div className="text-slate-500">
                        {s.shopName} · {s.category} · ৳{s.priceBdt}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 h-fit rounded-full text-[10px] font-bold bg-slate-100 border">
                      {getFreelanceApprovalLabelBn(s.approvalStatus)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleApproveService(s.id, 'APPROVED')}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      অনুমোদন
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveService(s.id, 'REJECTED')}
                      className="px-3 py-1 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      বাতিল
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">সার্ভিস অর্ডার কিউ ({frOrders.length})</h2>
            {frOrders.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">কোনো সার্ভিস অর্ডার নেই।</div>
            ) : (
              frOrders.map((o) => (
                <div key={o.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                    <div className="text-slate-700">{o.serviceTitleBn}</div>
                    <div className="text-slate-500">
                      {o.buyerName} · ৳{o.priceBdt} · {o.paymentMethod === 'WALLET' ? 'ওয়ালেট' : 'COD অনুরোধ'}
                    </div>
                  </div>
                  <select
                    value={o.status}
                    onChange={(e) => handleFreelanceOrderStatus(o.id, e.target.value)}
                    className="h-9 px-2 rounded-lg border border-slate-200 text-xs font-semibold"
                  >
                    {['PENDING', 'IN_PROGRESS', 'DELIVERED', 'COMPLETED', 'CANCELLED'].map((st) => (
                      <option key={st} value={st}>
                        {getFreelanceOrderStatusLabelBn(st)}
                      </option>
                    ))}
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
