import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  GraduationCap,
  Inbox,
  KeyRound,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  CUSTOM_PRINT_PRODUCT_TYPES,
  FREELANCE_CATEGORIES,
  GUIDELINE_CATEGORIES,
  LEARNING_CATEGORIES,
  SUPPORT_TICKET_SUBJECTS,
  getCustomPrintStatusLabelBn,
  getCustomPrintTypeLabelBn,
  getFreelanceApprovalLabelBn,
  getFreelanceOrderStatusLabelBn,
  getGuidelineCategoryLabelBn,
  getSupportTicketStatusLabelBn,
} from '../../utils/businessRules';
import { formatBnDate, formatBnMoney } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  PaginationBar,
  downloadBanglaCsv,
} from './adminSharedUi';

interface AdminSupportRebuildViewProps {
  token: string;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
}

type SupportSection = 'TICKETS' | 'CUSTOM_PRINT' | 'UTILITY' | 'FREELANCE' | 'CONTENT';

const PRIORITY_META: Record<string, { label: string; classes: string }> = {
  URGENT: { label: 'অতি জরুরি', classes: 'bg-rose-100 text-rose-800 border-rose-200' },
  HIGH: { label: 'জরুরি', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  NORMAL: { label: 'মাঝারি', classes: 'bg-sky-50 text-sky-800 border-sky-200' },
  LOW: { label: 'সাধারণ', classes: 'bg-slate-100 text-slate-700 border-slate-200' },
};

function getTicketStatusClasses(status?: string | null): string {
  const s = String(status || '').toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s === 'ANSWERED') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (s === 'IN_REVIEW') return 'bg-indigo-50 text-indigo-800 border-indigo-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function getPrintStatusClasses(status?: string | null): string {
  const s = String(status || '').toUpperCase();
  if (s === 'DELIVERED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s === 'CANCELLED') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (s === 'PRINTING' || s === 'COURIER') return 'bg-sky-50 text-sky-800 border-sky-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

export const AdminSupportRebuildView: React.FC<AdminSupportRebuildViewProps> = ({
  token,
  onFeedback,
}) => {
  const [section, setSection] = useState<SupportSection>('TICKETS');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Tickets state
  const [tickets, setTickets] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('ALL');
  const [ticketSubjectFilter, setTicketSubjectFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketPage, setTicketPage] = useState(1);
  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [ticketReplies, setTicketReplies] = useState<any[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Support contacts (synced to site footer)
  const [contacts, setContacts] = useState({
    hotline: '',
    whatsapp: '',
    telegram: '',
    facebook: '',
    email: '',
  });
  const [savingContacts, setSavingContacts] = useState(false);

  // Custom Print state
  const [cpOrders, setCpOrders] = useState<any[]>([]);
  const [cpStatusFilter, setCpStatusFilter] = useState('ALL');
  const [cpSearch, setCpSearch] = useState('');
  const [cpPage, setCpPage] = useState(1);
  const [cpPrices, setCpPrices] = useState({
    advanceDeliveryBdt: '',
    TSHIRT: '',
    MUG: '',
    CAP: '',
    BAG: '',
  });
  const [savingPrices, setSavingPrices] = useState(false);

  // Utility Recharge / Bill-pay state
  const [utilConfig, setUtilConfig] = useState({
    providerName: '',
    apiBaseUrl: '',
    rechargeCommissionRatePct: '',
    billPayCommissionRatePct: '',
    hasApiKey: false,
    isConfigured: false,
    apiKeyMasked: '',
    usingEnvKey: false,
  });
  const [utilApiKeyInput, setUtilApiKeyInput] = useState('');
  const [utilSummary, setUtilSummary] = useState({
    totalRechargeBdt: 0,
    totalBillPayBdt: 0,
    totalCommissionBdt: 0,
  });
  const [utilTx, setUtilTx] = useState<any[]>([]);
  const [utilSearch, setUtilSearch] = useState('');
  const [savingUtil, setSavingUtil] = useState(false);

  // Freelance state
  const [frServices, setFrServices] = useState<any[]>([]);
  const [frOrders, setFrOrders] = useState<any[]>([]);
  const [frTab, setFrTab] = useState<'SERVICES' | 'ORDERS'>('SERVICES');
  const [frSearch, setFrSearch] = useState('');
  const [frPage, setFrPage] = useState(1);
  const [newServiceOpen, setNewServiceOpen] = useState(false);
  const [frForm, setFrForm] = useState<{
    titleBn: string;
    category: string;
    descriptionBn: string;
    priceBdt: string;
    deliveryDays: string;
  }>({
    titleBn: '',
    category: FREELANCE_CATEGORIES[0] || 'ডিজাইন',
    descriptionBn: '',
    priceBdt: '',
    deliveryDays: '3',
  });
  const [savingFr, setSavingFr] = useState(false);

  // Guidelines & Learning state
  const [guidelines, setGuidelines] = useState<any[]>([]);
  const [learningList, setLearningList] = useState<any[]>([]);
  const [contentSubTab, setContentSubTab] = useState<'CONTACTS' | 'GUIDELINES' | 'LEARNING'>('CONTACTS');
  const [gForm, setGForm] = useState<{
    id: number | null;
    titleBn: string;
    category: string;
    contentBn: string;
    videoUrl: string;
  }>({
    id: null,
    titleBn: '',
    category: GUIDELINE_CATEGORIES[0]?.key || 'HOW_TO_SELL',
    contentBn: '',
    videoUrl: '',
  });
  const [lForm, setLForm] = useState<{
    id: number | null;
    titleBn: string;
    category: string;
    itemType: string;
    descriptionBn: string;
    videoUrl: string;
    durationText: string;
  }>({
    id: null,
    titleBn: '',
    category: LEARNING_CATEGORIES[0] || 'সেলস',
    itemType: 'VIDEO',
    descriptionBn: '',
    videoUrl: '',
    durationText: '',
  });
  const [savingContent, setSavingContent] = useState(false);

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

  const fetchWithTimeout = useCallback(
    async (url: string, init?: RequestInit) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        return await fetch(url, { ...init, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    },
    []
  );

  const loadSection = useCallback(
    async (sec: SupportSection) => {
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(null);
      try {
        if (sec === 'TICKETS') {
          const params = new URLSearchParams({
            status: ticketStatusFilter,
            priority: ticketPriorityFilter,
            subjectCategory: ticketSubjectFilter,
            search: ticketSearch,
          });
          const res = await fetchWithTimeout(`/api/admin/support-tickets?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.error || 'সাপোর্ট টিকেট লোড করা যায়নি।');
          setTickets(Array.isArray(json.tickets) ? json.tickets : []);
          setUnreadCount(Number(json.unreadCount || 0));
          if (json.contacts) setContacts(json.contacts);
        } else if (sec === 'CUSTOM_PRINT') {
          const res = await fetchWithTimeout('/api/admin/custom-print', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.error || 'কাস্টম প্রিন্ট তথ্য লোড করা যায়নি।');
          setCpOrders(Array.isArray(json.orders) ? json.orders : []);
          if (json.pricesConfig) {
            setCpPrices({
              advanceDeliveryBdt: json.pricesConfig.advanceDeliveryBdt ? String(json.pricesConfig.advanceDeliveryBdt) : '',
              TSHIRT: json.pricesConfig.prices?.TSHIRT ? String(json.pricesConfig.prices.TSHIRT) : '',
              MUG: json.pricesConfig.prices?.MUG ? String(json.pricesConfig.prices.MUG) : '',
              CAP: json.pricesConfig.prices?.CAP ? String(json.pricesConfig.prices.CAP) : '',
              BAG: json.pricesConfig.prices?.BAG ? String(json.pricesConfig.prices.BAG) : '',
            });
          }
        } else if (sec === 'UTILITY') {
          const res = await fetchWithTimeout('/api/admin/utility', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.error || 'রিচার্জ ও বিল-পে তথ্য লোড করা যায়নি।');
          if (json.config) {
            setUtilConfig({
              providerName: json.config.providerName || '',
              apiBaseUrl: json.config.apiBaseUrl || '',
              rechargeCommissionRatePct: json.config.rechargeCommissionRatePct ? String(json.config.rechargeCommissionRatePct) : '',
              billPayCommissionRatePct: json.config.billPayCommissionRatePct ? String(json.config.billPayCommissionRatePct) : '',
              hasApiKey: Boolean(json.config.hasApiKey),
              isConfigured: Boolean(json.config.isConfigured),
              apiKeyMasked: json.config.apiKeyMasked || '',
              usingEnvKey: Boolean(json.config.usingEnvKey),
            });
          }
          if (json.summary) setUtilSummary(json.summary);
          setUtilTx(Array.isArray(json.transactions) ? json.transactions : []);
        } else if (sec === 'FREELANCE') {
          const res = await fetchWithTimeout('/api/admin/freelance', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json?.error || 'ফ্রিল্যান্সিং তথ্য লোড করা যায়নি।');
          setFrServices(Array.isArray(json.services) ? json.services : []);
          setFrOrders(Array.isArray(json.orders) ? json.orders : []);
        } else if (sec === 'CONTENT') {
          const [gRes, lRes, tRes] = await Promise.all([
            fetchWithTimeout('/api/admin/guidelines', { headers: { Authorization: `Bearer ${token}` } }),
            fetchWithTimeout('/api/admin/learning', { headers: { Authorization: `Bearer ${token}` } }),
            fetchWithTimeout('/api/admin/support-tickets?status=ALL', { headers: { Authorization: `Bearer ${token}` } }),
          ]);
          const [gJson, lJson, tJson] = await Promise.all([
            gRes.json().catch(() => ({})),
            lRes.json().catch(() => ({})),
            tRes.json().catch(() => ({})),
          ]);
          if (!gRes.ok) throw new Error(gJson?.error || 'গাইডলাইন লোড করা যায়নি।');
          if (!lRes.ok) throw new Error(lJson?.error || 'লার্নিং কনটেন্ট লোড করা যায়নি।');
          setGuidelines(Array.isArray(gJson.guidelines) ? gJson.guidelines : []);
          setLearningList(Array.isArray(lJson.items) ? lJson.items : []);
          if (tRes.ok && tJson.contacts) setContacts(tJson.contacts);
        }
      } catch (err: any) {
        setLoadError(
          err?.name === 'AbortError'
            ? 'সার্ভার সাড়া দিতে বেশি সময় নিচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : err?.message || 'তথ্য লোড করতে সমস্যা হয়েছে।'
        );
      } finally {
        setLoading(false);
      }
    },
    [token, ticketStatusFilter, ticketPriorityFilter, ticketSubjectFilter, ticketSearch, fetchWithTimeout]
  );

  useEffect(() => {
    loadSection(section);
  }, [section, loadSection]);

  const missingContactFields = useMemo(() => {
    const out: string[] = [];
    if (!String(contacts.hotline || '').trim()) out.push('হটলাইন নম্বর');
    if (!String(contacts.email || '').trim()) out.push('সাপোর্ট ইমেইল');
    if (!String(contacts.whatsapp || '').trim()) out.push('হোয়াটসঅ্যাপ');
    if (!String(contacts.facebook || '').trim()) out.push('ফেসবুক পেজ');
    return out;
  }, [contacts]);

  // Ticket Actions
  const handleOpenTicket = async (t: any) => {
    setActiveTicket(t);
    setThreadLoading(true);
    try {
      const res = await fetchWithTimeout(`/api/admin/support-tickets/${t.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'টিকেট থ্রেড লোড করা যায়নি।');
      setActiveTicket({ ...json.ticket, priority: t.priority, priorityLabelBn: t.priorityLabelBn });
      setTicketReplies(Array.isArray(json.replies) ? json.replies : []);
      setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, unreadByAdmin: false } : x)));
      setUnreadCount((c) => (t.unreadByAdmin ? Math.max(0, c - 1) : c));
    } catch (err: any) {
      notify('error', err?.message || 'থ্রেড লোড করা যায়নি।');
    } finally {
      setThreadLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/support-tickets/${activeTicket.id}/replies`, {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({ message: replyText.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'উত্তর পাঠানো যায়নি।');
      setReplyText('');
      setTicketReplies((p) => [...p, json.reply]);
      const updated = { ...activeTicket, ...json.ticket };
      setActiveTicket(updated);
      setTickets((p) => p.map((x) => (x.id === activeTicket.id ? updated : x)));
      notify('success', 'উত্তর পাঠানো হয়েছে এবং ব্যবহারকারীকে জানানো হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'উত্তর পাঠানো যায়নি।');
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateTicketStatus = async (ticket: any, nextStatus: string) => {
    const doUpdate = async () => {
      const res = await fetch(`/api/admin/support-tickets/${ticket.id}/status`, {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
      const updated = { ...ticket, ...json.ticket };
      setActiveTicket((prev: any) => (prev?.id === ticket.id ? updated : prev));
      setTickets((p) => p.map((x) => (x.id === ticket.id ? updated : x)));
      notify('success', `টিকেট #${ticket.ticketNumber} এর অবস্থা এখন: ${getSupportTicketStatusLabelBn(nextStatus)}`);
    };

    if (nextStatus === 'CLOSED') {
      setConfirmState({
        open: true,
        title: 'সাপোর্ট টিকেট বন্ধ করুন',
        targetName: `#${ticket.ticketNumber} • ${ticket.subject}`,
        description: 'টিকেটটি বন্ধ করলে ব্যবহারকারীকে নোটিফিকেশন পাঠানো হবে। পরে প্রয়োজনে পুনরায় খোলা যাবে।',
        confirmLabel: 'টিকেট বন্ধ করুন',
        tone: 'amber',
        onConfirm: doUpdate,
      });
    } else {
      try {
        await doUpdate();
      } catch (err: any) {
        notify('error', err?.message || 'স্ট্যাটাস পরিবর্তন ব্যর্থ।');
      }
    }
  };

  const handleUpdateTicketPriority = async (ticket: any, nextPriority: string) => {
    try {
      const res = await fetch(`/api/admin/support-tickets/${ticket.id}/priority`, {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({ priority: nextPriority }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'অগ্রাধিকার পরিবর্তন করা যায়নি।');
      setActiveTicket((prev: any) =>
        prev?.id === ticket.id ? { ...prev, priority: json.priority, priorityLabelBn: json.priorityLabelBn } : prev
      );
      setTickets((p) =>
        p.map((x) => (x.id === ticket.id ? { ...x, priority: json.priority, priorityLabelBn: json.priorityLabelBn } : x))
      );
      notify('success', `অগ্রাধিকার আপডেট হয়েছে: ${json.priorityLabelBn}`);
    } catch (err: any) {
      notify('error', err?.message || 'অগ্রাধিকার আপডেট ব্যর্থ।');
    }
  };

  // Support Contacts save (auto-syncs to site footer)
  const handleSaveContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContacts(true);
    try {
      const res = await fetch('/api/admin/support-contacts', {
        method: 'PUT',
        headers: authJsonHeaders,
        body: JSON.stringify(contacts),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'যোগাযোগ তথ্য সংরক্ষণ করা যায়নি।');
      if (json.contacts) setContacts(json.contacts);
      notify(
        'success',
        json.footerSynced
          ? 'যোগাযোগ তথ্য সংরক্ষিত হয়েছে এবং সাইটের ফুটারে স্বয়ংক্রিয়ভাবে আপডেট হয়েছে।'
          : 'যোগাযোগ তথ্য সংরক্ষিত হয়েছে।'
      );
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingContacts(false);
    }
  };

  // Custom Print Actions
  const handleSavePrintPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrices(true);
    try {
      const res = await fetch('/api/admin/custom-print/prices', {
        method: 'PUT',
        headers: authJsonHeaders,
        body: JSON.stringify({
          advanceDeliveryBdt: Number(cpPrices.advanceDeliveryBdt || 0),
          prices: {
            TSHIRT: Number(cpPrices.TSHIRT || 0),
            MUG: Number(cpPrices.MUG || 0),
            CAP: Number(cpPrices.CAP || 0),
            BAG: Number(cpPrices.BAG || 0),
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'মূল্য তালিকা সংরক্ষণ করা যায়নি।');
      notify('success', 'কাস্টম প্রিন্টের মূল্য তালিকা সংরক্ষিত হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingPrices(false);
    }
  };

  const handleUpdatePrintStatus = async (order: any, nextStatus: string) => {
    const run = async () => {
      const res = await fetch(`/api/admin/custom-print/orders/${order.id}/status`, {
        method: 'PUT',
        headers: authJsonHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'স্ট্যাটাস আপডেট করা যায়নি।');
      setCpOrders((prev) => prev.map((x) => (x.id === order.id ? json.order : x)));
      notify('success', `প্রিন্ট অর্ডার #${order.orderNumber} এর অবস্থা এখন: ${getCustomPrintStatusLabelBn(nextStatus)}`);
    };
    if (nextStatus === 'CANCELLED') {
      setConfirmState({
        open: true,
        title: 'কাস্টম প্রিন্ট অর্ডার বাতিল করুন',
        targetName: `#${order.orderNumber} • ${order.productTypeLabelBn || order.productType}`,
        description: 'বাতিল করলে অগ্রিম ডেলিভারি চার্জ (যদি কাটা হয়ে থাকে) ওয়ালেটে ফেরত দেওয়া হবে।',
        confirmLabel: 'বাতিল ও ফেরত দিন',
        tone: 'danger',
        onConfirm: run,
      });
    } else {
      try {
        await run();
      } catch (err: any) {
        notify('error', err?.message || 'আপডেট ব্যর্থ।');
      }
    }
  };

  // Utility API Actions
  const handleSaveUtility = async (e: React.FormEvent, clearKey = false) => {
    e.preventDefault();
    setSavingUtil(true);
    try {
      const res = await fetch('/api/admin/utility/config', {
        method: 'PUT',
        headers: authJsonHeaders,
        body: JSON.stringify({
          providerName: utilConfig.providerName,
          apiBaseUrl: utilConfig.apiBaseUrl,
          rechargeCommissionRatePct: Number(utilConfig.rechargeCommissionRatePct || 0),
          billPayCommissionRatePct: Number(utilConfig.billPayCommissionRatePct || 0),
          apiKey: clearKey ? '' : utilApiKeyInput.trim(),
          clearApiKey: clearKey,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'রিচার্জ API সেটিংস সংরক্ষণ করা যায়নি।');
      setUtilApiKeyInput('');
      await loadSection('UTILITY');
      notify('success', clearKey ? 'API কী মুছে ফেলা হয়েছে — সেবাটি এখন নিষ্ক্রিয়।' : 'রিচার্জ ও বিল-পে সেটিংস সংরক্ষিত হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingUtil(false);
    }
  };

  // Freelance Actions
  const handleCreateFreelanceService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFr(true);
    try {
      const res = await fetch('/api/admin/freelance/services', {
        method: 'POST',
        headers: authJsonHeaders,
        body: JSON.stringify({
          ...frForm,
          priceBdt: Number(frForm.priceBdt || 0),
          deliveryDays: Number(frForm.deliveryDays || 3),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সার্ভিস তৈরি করা যায়নি।');
      setFrServices((prev) => [json.service, ...prev]);
      setNewServiceOpen(false);
      setFrForm({
        titleBn: '',
        category: FREELANCE_CATEGORIES[0] || 'গ্রাফিক্স ডিজাইন',
        descriptionBn: '',
        priceBdt: '',
        deliveryDays: '3',
      });
      notify('success', 'নতুন ফ্রিল্যান্সিং সার্ভিস প্রকাশিত হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'সার্ভিস তৈরি ব্যর্থ।');
    } finally {
      setSavingFr(false);
    }
  };

  const handleFreelanceApproval = (svc: any, decision: 'APPROVED' | 'REJECTED') => {
    setConfirmState({
      open: true,
      title: decision === 'APPROVED' ? 'সার্ভিস অনুমোদন করুন' : 'সার্ভিস বাতিল করুন',
      targetName: svc.titleBn,
      description:
        decision === 'APPROVED'
          ? 'অনুমোদন করলে সার্ভিসটি সেলার ও রিসেলারদের জন্য দৃশ্যমান হবে।'
          : 'বাতিলের কারণ বিক্রেতাকে নোটিফিকেশনে জানানো হবে।',
      confirmLabel: decision === 'APPROVED' ? 'অনুমোদন করুন' : 'বাতিল করুন',
      tone: decision === 'APPROVED' ? 'primary' : 'danger',
      showReason: decision === 'REJECTED',
      reasonRequired: decision === 'REJECTED',
      reasonLabel: 'বাতিলের কারণ',
      onConfirm: async (reason) => {
        const res = await fetch(`/api/admin/freelance/services/${svc.id}/approval`, {
          method: 'PUT',
          headers: authJsonHeaders,
          body: JSON.stringify({ status: decision, reason }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error || 'সিদ্ধান্ত সংরক্ষণ করা যায়নি।');
        setFrServices((prev) => prev.map((x) => (x.id === svc.id ? json.service : x)));
        notify('success', `সার্ভিস "${svc.titleBn}" — ${getFreelanceApprovalLabelBn(decision)}`);
      },
    });
  };

  const handleFreelanceOrderStatus = async (ord: any, nextStatus: string) => {
    const run = async () => {
      const res = await fetch(`/api/admin/freelance/orders/${ord.id}/status`, {
        method: 'PUT',
        headers: authJsonHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'অর্ডার স্ট্যাটাস আপডেট করা যায়নি।');
      setFrOrders((prev) => prev.map((x) => (x.id === ord.id ? json.order : x)));
      notify('success', `ফ্রিল্যান্স অর্ডার #${ord.orderNumber} — ${getFreelanceOrderStatusLabelBn(nextStatus)}`);
    };
    if (nextStatus === 'CANCELLED') {
      setConfirmState({
        open: true,
        title: 'ফ্রিল্যান্স অর্ডার বাতিল করুন',
        targetName: `#${ord.orderNumber} • ${formatBnMoney(ord.priceBdt)}`,
        description: 'বাতিল করলে ওয়ালেট পেমেন্ট হলে টাকা স্বয়ংক্রিয়ভাবে ফেরত দেওয়া হবে।',
        confirmLabel: 'বাতিল ও ফেরত দিন',
        tone: 'danger',
        onConfirm: run,
      });
    } else {
      try {
        await run();
      } catch (err: any) {
        notify('error', err?.message || 'আপডেট ব্যর্থ।');
      }
    }
  };

  // Guideline & Learning Actions
  const handleSaveGuideline = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContent(true);
    try {
      const url = gForm.id ? `/api/admin/guidelines/${gForm.id}` : '/api/admin/guidelines';
      const method = gForm.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authJsonHeaders,
        body: JSON.stringify({
          titleBn: gForm.titleBn.trim(),
          category: gForm.category,
          contentBn: gForm.contentBn.trim(),
          videoUrl: gForm.videoUrl.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'গাইডলাইন সংরক্ষণ করা যায়নি।');
      setGForm({ id: null, titleBn: '', category: GUIDELINE_CATEGORIES[0]?.key || 'HOW_TO_SELL', contentBn: '', videoUrl: '' });
      await loadSection('CONTENT');
      notify('success', gForm.id ? 'গাইডলাইন আপডেট হয়েছে।' : 'নতুন গাইডলাইন যুক্ত হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingContent(false);
    }
  };

  const handleSaveLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContent(true);
    try {
      const url = lForm.id ? `/api/admin/learning/${lForm.id}` : '/api/admin/learning';
      const method = lForm.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authJsonHeaders,
        body: JSON.stringify({
          titleBn: lForm.titleBn.trim(),
          category: lForm.category,
          itemType: lForm.itemType,
          descriptionBn: lForm.descriptionBn.trim(),
          videoUrl: lForm.videoUrl.trim(),
          durationText: lForm.durationText.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'লার্নিং কনটেন্ট সংরক্ষণ করা যায়নি।');
      setLForm({
        id: null,
        titleBn: '',
        category: LEARNING_CATEGORIES[0] || 'মার্কেটিং',
        itemType: 'VIDEO',
        descriptionBn: '',
        videoUrl: '',
        durationText: '',
      });
      await loadSection('CONTENT');
      notify('success', lForm.id ? 'লার্নিং কনটেন্ট আপডেট হয়েছে।' : 'নতুন লার্নিং কনটেন্ট যুক্ত হয়েছে।');
    } catch (err: any) {
      notify('error', err?.message || 'সংরক্ষণ ব্যর্থ।');
    } finally {
      setSavingContent(false);
    }
  };

  const handleDeleteGuideline = (item: any) => {
    setConfirmState({
      open: true,
      title: 'গাইডলাইন মুছে ফেলুন',
      targetName: item.titleBn,
      description: 'মুছে ফেললে এই গাইডলাইনটি আর সেলার বা রিসেলাররা দেখতে পাবে না।',
      confirmLabel: 'মুছে ফেলুন',
      tone: 'danger',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/guidelines/${item.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('মুছে ফেলা যায়নি।');
        setGuidelines((p) => p.filter((x) => x.id !== item.id));
        notify('success', 'গাইডলাইন মুছে ফেলা হয়েছে।');
      },
    });
  };

  const handleDeleteLearning = (item: any) => {
    setConfirmState({
      open: true,
      title: 'লার্নিং কনটেন্ট মুছে ফেলুন',
      targetName: item.titleBn,
      description: 'এই লার্নিং আইটেমটি স্থায়ীভাবে মুছে যাবে।',
      confirmLabel: 'মুছে ফেলুন',
      tone: 'danger',
      onConfirm: async () => {
        const res = await fetch(`/api/admin/learning/${item.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('মুছে ফেলা যায়নি।');
        setLearningList((p) => p.filter((x) => x.id !== item.id));
        notify('success', 'লার্নিং কনটেন্ট মুছে ফেলা হয়েছে।');
      },
    });
  };

  // Filtered & paginated lists
  const PAGE_SIZE = 12;
  const pagedTickets = useMemo(() => {
    const start = (ticketPage - 1) * PAGE_SIZE;
    return tickets.slice(start, start + PAGE_SIZE);
  }, [tickets, ticketPage]);

  const filteredCpOrders = useMemo(() => {
    return cpOrders.filter((o) => {
      if (cpStatusFilter !== 'ALL' && String(o.status || '').toUpperCase() !== cpStatusFilter) return false;
      if (cpSearch.trim()) {
        const q = cpSearch.trim().toLowerCase();
        const hay = `${o.orderNumber} ${o.requesterName || ''} ${o.productTypeLabelBn || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cpOrders, cpStatusFilter, cpSearch]);

  const filteredUtilTx = useMemo(() => {
    if (!utilSearch.trim()) return utilTx;
    const q = utilSearch.trim().toLowerCase();
    return utilTx.filter((t) => `${t.txType} ${t.recipient || ''} ${t.operator || ''} ${t.status}`.toLowerCase().includes(q));
  }, [utilTx, utilSearch]);

  const filteredFrList = useMemo(() => {
    const src = frTab === 'SERVICES' ? frServices : frOrders;
    if (!frSearch.trim()) return src;
    const q = frSearch.trim().toLowerCase();
    return src.filter((x) => `${x.titleBn || ''} ${x.orderNumber || ''} ${x.shopName || x.ownerName || ''} ${x.buyerName || ''} ${x.category || ''}`.toLowerCase().includes(q));
  }, [frTab, frServices, frOrders, frSearch]);

  const navItems: Array<{ key: SupportSection; label: string; icon: any; badge?: number }> = [
    { key: 'TICKETS', label: 'টিকেট ইনবক্স', icon: MessageSquare, badge: unreadCount },
    { key: 'CUSTOM_PRINT', label: 'কাস্টমাইজ প্রিন্ট', icon: Printer },
    { key: 'UTILITY', label: 'রিচার্জ ও বিল-পে', icon: Smartphone },
    { key: 'FREELANCE', label: 'ফ্রিল্যান্সিং সার্ভিস', icon: Briefcase },
    { key: 'CONTENT', label: 'গাইডলাইন, লার্নিং ও যোগাযোগ', icon: BookOpen },
  ];

  return (
    <div className="space-y-4">
      {/* Top Sub-section Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">সাপোর্ট ও সার্ভিস ব্যবস্থাপনা</h2>
            <p className="text-xs text-slate-500">টিকেট, কাস্টম প্রিন্ট, রিচার্জ, ফ্রিল্যান্সিং এবং সাইট ফুটার যোগাযোগ এক জায়গায়</p>
          </div>
          <button
            type="button"
            onClick={() => loadSection(section)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key);
                  setNotice(null);
                  setLoadError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white text-[#990000]' : 'bg-[#990000] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty footer contact warning banner */}
      {missingContactFields.length > 0 && (section === 'TICKETS' || section === 'CONTENT') && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <span className="font-bold">সাইট ফুটারে যোগাযোগ তথ্য অসম্পূর্ণ: </span>
              <span>{missingContactFields.join(', ')} খালি আছে। সাইটে কোনো ভুয়া প্লেসহোল্ডার দেখানো হবে না।</span>
            </div>
          </div>
          {section !== 'CONTENT' && (
            <button
              type="button"
              onClick={() => {
                setSection('CONTENT');
                setContentSubTab('CONTACTS');
              }}
              className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 whitespace-nowrap cursor-pointer"
            >
              এখনই পূরণ করুন
            </button>
          )}
        </div>
      )}

      {/* Feedback Banner */}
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

      {/* Error State with Retry (Never stuck loading!) */}
      {loadError && !loading && (
        <div className="bg-white rounded-xl border border-rose-200 p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">{loadError}</p>
          <button
            type="button"
            onClick={() => loadSection(section)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {/* Loading Indicator */}
      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 flex items-center justify-center gap-2 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#990000]" />
          <span>তথ্য লোড হচ্ছে...</span>
        </div>
      )}

      {/* ================================================================
          SECTION 1: TICKETS INBOX (Master-Detail with Priority & Status)
      ================================================================ */}
      {!loading && !loadError && section === 'TICKETS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Ticket List */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-3 sm:p-4 border-b border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">টিকেট তালিকা ({tickets.length})</h3>
                {tickets.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadBanglaCsv(
                        `support-tickets-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['টিকেট নং', 'বিষয়', 'গ্রাহক', 'ফোন', 'অগ্রাধিকার', 'স্ট্যাটাস', 'তারিখ'],
                        tickets.map((t) => [
                          t.ticketNumber,
                          t.subject,
                          t.customerName,
                          t.customerPhone || '',
                          t.priorityLabelBn || 'মাঝারি',
                          t.statusLabelBn || getSupportTicketStatusLabelBn(t.status),
                          formatBnDate(t.createdAt),
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    CSV
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ticketSearch}
                  onChange={(e) => {
                    setTicketSearch(e.target.value);
                    setTicketPage(1);
                  }}
                  placeholder="টিকেট নং, নাম, মোবাইল বা বিষয়..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#990000]/20"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">স্ট্যাটাস</label>
                  <select
                    value={ticketStatusFilter}
                    onChange={(e) => {
                      setTicketStatusFilter(e.target.value);
                      setTicketPage(1);
                    }}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 text-[11px] bg-white"
                  >
                    <option value="ALL">সব</option>
                    <option value="OPEN">খোলা</option>
                    <option value="IN_REVIEW">পর্যালোচনায়</option>
                    <option value="ANSWERED">উত্তর দেওয়া</option>
                    <option value="CLOSED">বন্ধ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">অগ্রাধিকার</label>
                  <select
                    value={ticketPriorityFilter}
                    onChange={(e) => {
                      setTicketPriorityFilter(e.target.value);
                      setTicketPage(1);
                    }}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 text-[11px] bg-white"
                  >
                    <option value="ALL">সব</option>
                    <option value="URGENT">অতি জরুরি</option>
                    <option value="HIGH">জরুরি</option>
                    <option value="NORMAL">মাঝারি</option>
                    <option value="LOW">সাধারণ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">ক্যাটাগরি</label>
                  <select
                    value={ticketSubjectFilter}
                    onChange={(e) => {
                      setTicketSubjectFilter(e.target.value);
                      setTicketPage(1);
                    }}
                    className="w-full h-8 px-2 rounded-lg border border-slate-300 text-[11px] bg-white"
                  >
                    <option value="ALL">সব</option>
                    {SUPPORT_TICKET_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {pagedTickets.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard
                  icon={Inbox}
                  title="কোনো সাপোর্ট টিকেট পাওয়া যায়নি"
                  description="ফিল্টার পরিবর্তন করে দেখুন অথবা নতুন টিকেট এলে এখানে দেখা যাবে।"
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {pagedTickets.map((t) => {
                  const selected = activeTicket?.id === t.id;
                  const pMeta = PRIORITY_META[String(t.priority || 'NORMAL').toUpperCase()] || PRIORITY_META.NORMAL;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleOpenTicket(t)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                        selected ? 'bg-red-50/60 border-l-4 border-[#990000]' : 'hover:bg-slate-50 border-l-4 border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {t.unreadByAdmin && <span className="w-2 h-2 rounded-full bg-[#990000] shrink-0" />}
                            <span className="text-[11px] font-mono text-slate-500">#{t.ticketNumber}</span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${pMeta.classes}`}>
                              {t.priorityLabelBn || pMeta.label}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 mt-1 truncate">{t.subject}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {t.customerName} {t.customerPhone ? `• ${t.customerPhone}` : ''}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${getTicketStatusClasses(t.status)}`}>
                          {t.statusLabelBn || getSupportTicketStatusLabelBn(t.status)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {tickets.length > PAGE_SIZE && (
              <div className="p-2.5 border-t border-slate-100">
                <PaginationBar
                  page={ticketPage}
                  totalPages={Math.ceil(tickets.length / PAGE_SIZE)}
                  totalItems={tickets.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setTicketPage}
                />
              </div>
            )}
          </div>

          {/* Right: Ticket Thread & Reply */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 flex flex-col min-h-[420px]">
            {!activeTicket ? (
              <div className="flex-1 flex items-center justify-center p-6">
                <EmptyStateCard
                  icon={MessageSquare}
                  title="একটি টিকেট নির্বাচন করুন"
                  description="বাম পাশের তালিকা থেকে যেকোনো টিকেটে ক্লিক করে বিস্তারিত পড়ুন ও উত্তর দিন।"
                />
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold">#{activeTicket.ticketNumber}</span>
                        <span>•</span>
                        <span>{formatBnDate(activeTicket.createdAt)}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">{activeTicket.subject}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {activeTicket.customerName}
                        {activeTicket.customerPhone ? ` • ${activeTicket.customerPhone}` : ''}
                        {activeTicket.customerOrderNumber ? ` • অর্ডার: #${activeTicket.customerOrderNumber}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">অবস্থা পরিবর্তন</label>
                      <select
                        value={String(activeTicket.status || 'OPEN').toUpperCase()}
                        onChange={(e) => handleUpdateTicketStatus(activeTicket, e.target.value)}
                        className="h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white font-medium"
                      >
                        <option value="OPEN">খোলা</option>
                        <option value="IN_REVIEW">পর্যালোচনায়</option>
                        <option value="ANSWERED">উত্তর দেওয়া</option>
                        <option value="CLOSED">বন্ধ</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">অগ্রাধিকার</label>
                      <select
                        value={String(activeTicket.priority || 'NORMAL').toUpperCase()}
                        onChange={(e) => handleUpdateTicketPriority(activeTicket, e.target.value)}
                        className="h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white font-medium"
                      >
                        <option value="LOW">সাধারণ</option>
                        <option value="NORMAL">মাঝারি</option>
                        <option value="HIGH">জরুরি</option>
                        <option value="URGENT">অতি জরুরি</option>
                      </select>
                    </div>
                    {String(activeTicket.status || '').toUpperCase() !== 'CLOSED' ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateTicketStatus(activeTicket, 'CLOSED')}
                        className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        টিকেট বন্ধ করুন
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpdateTicketStatus(activeTicket, 'OPEN')}
                        className="h-8 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 cursor-pointer"
                      >
                        পুনরায় খুলুন
                      </button>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px] bg-slate-50/60">
                  {threadLoading ? (
                    <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      কথোপকথন লোড হচ্ছে...
                    </div>
                  ) : (
                    ticketReplies.map((r) => {
                      const isAdmin = String(r.senderRole || '').toUpperCase() === 'ADMIN';
                      return (
                        <div key={r.id || r.createdAt} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                              isAdmin
                                ? 'bg-[#990000] text-white border-[#990000]'
                                : 'bg-white text-slate-800 border-slate-200'
                            }`}
                          >
                            <div className={`text-[10px] font-semibold mb-1 ${isAdmin ? 'text-red-100' : 'text-slate-500'}`}>
                              {r.senderName || (isAdmin ? 'সাপোর্ট টিম' : 'গ্রাহক')} • {formatBnDate(r.createdAt)}
                            </div>
                            <p className="whitespace-pre-wrap">{r.message}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Reply Composer */}
                <form onSubmit={handleSendReply} className="p-3 sm:p-4 border-t border-slate-200 flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="এখানে আপনার উত্তর লিখুন..."
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyText.trim()}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {sendingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    পাঠান
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SECTION 2: CUSTOMIZE PRINT QUEUE
      ================================================================ */}
      {!loading && !loadError && section === 'CUSTOM_PRINT' && (
        <div className="space-y-4">
          <form onSubmit={handleSavePrintPrices} className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">কাস্টমাইজ প্রিন্ট মূল্য তালিকা</h3>
                <p className="text-xs text-slate-500">মূল্য সেট না করা পর্যন্ত ভেন্ডরদের কাছে অর্ডার ফর্ম নিষ্ক্রিয় থাকবে।</p>
              </div>
              <button
                type="submit"
                disabled={savingPrices}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {savingPrices ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                মূল্য সংরক্ষণ
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">অগ্রিম ডেলিভারি (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={cpPrices.advanceDeliveryBdt}
                  onChange={(e) => setCpPrices({ ...cpPrices, advanceDeliveryBdt: e.target.value })}
                  placeholder="যেমন: 120"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              {CUSTOM_PRINT_PRODUCT_TYPES.map((pt) => (
                <div key={pt.key}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{pt.labelBn} (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={(cpPrices as any)[pt.key] || ''}
                    onChange={(e) => setCpPrices({ ...cpPrices, [pt.key]: e.target.value })}
                    placeholder="মূল্য লিখুন"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              ))}
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">প্রিন্ট অর্ডার কিউ ({filteredCpOrders.length})</h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={cpSearch}
                  onChange={(e) => {
                    setCpSearch(e.target.value);
                    setCpPage(1);
                  }}
                  placeholder="অর্ডার নং বা নাম..."
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={cpStatusFilter}
                  onChange={(e) => {
                    setCpStatusFilter(e.target.value);
                    setCpPage(1);
                  }}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="ALL">সব অবস্থা</option>
                  <option value="PENDING">অপেক্ষমাণ</option>
                  <option value="PRINTING">প্রিন্ট চলছে</option>
                  <option value="COURIER">কুরিয়ারে</option>
                  <option value="DELIVERED">ডেলিভার্ড</option>
                  <option value="CANCELLED">বাতিল</option>
                </select>
                {filteredCpOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadBanglaCsv(
                        `custom-print-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['অর্ডার নং', 'পণ্য', 'পরিমাণ', 'মোট মূল্য', 'স্ট্যাটাস', 'তারিখ'],
                        filteredCpOrders.map((o) => [
                          o.orderNumber,
                          o.productTypeLabelBn || getCustomPrintTypeLabelBn(o.productType),
                          o.quantity || 1,
                          o.totalPriceBdt || 0,
                          o.statusLabelBn || getCustomPrintStatusLabelBn(o.status),
                          formatBnDate(o.createdAt),
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                )}
              </div>
            </div>

            {filteredCpOrders.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard
                  icon={Printer}
                  title="এখনো কোনো কাস্টম প্রিন্ট অর্ডার নেই"
                  description="মূল্য তালিকা সেট করলে সেলার ও রিসেলাররা টি-শার্ট, মগ, ক্যাপ ও ব্যাগ অর্ডার করতে পারবেন।"
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-3 px-4 font-semibold">অর্ডার</th>
                        <th className="py-3 px-3 font-semibold">পণ্য</th>
                        <th className="py-3 px-3 font-semibold">পরিমাণ ও মূল্য</th>
                        <th className="py-3 px-3 font-semibold">অবস্থা</th>
                        <th className="py-3 px-4 text-right font-semibold">পরিবর্তন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCpOrders.slice((cpPage - 1) * PAGE_SIZE, cpPage * PAGE_SIZE).map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-mono font-bold text-slate-900">#{o.orderNumber}</div>
                            <div className="text-[11px] text-slate-500">{formatBnDate(o.createdAt)}</div>
                          </td>
                          <td className="py-3 px-3">{o.productTypeLabelBn || getCustomPrintTypeLabelBn(o.productType)}</td>
                          <td className="py-3 px-3">
                            <span className="font-semibold">{o.quantity || 1}টি</span> • {formatBnMoney(o.totalPriceBdt)}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${getPrintStatusClasses(o.status)}`}>
                              {o.statusLabelBn || getCustomPrintStatusLabelBn(o.status)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <select
                              value={o.status}
                              onChange={(e) => handleUpdatePrintStatus(o, e.target.value)}
                              aria-label="প্রিন্ট অর্ডার অবস্থা"
                              className="h-8 px-2 rounded-lg border border-slate-300 text-xs bg-white"
                            >
                              <option value="PENDING">অপেক্ষমাণ</option>
                              <option value="PRINTING">প্রিন্ট চলছে</option>
                              <option value="COURIER">কুরিয়ারে</option>
                              <option value="DELIVERED">ডেলিভার্ড</option>
                              <option value="CANCELLED">বাতিল</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredCpOrders.length > PAGE_SIZE && (
                  <div className="p-3 border-t border-slate-100">
                    <PaginationBar
                      page={cpPage}
                      totalPages={Math.ceil(filteredCpOrders.length / PAGE_SIZE)}
                      totalItems={filteredCpOrders.length}
                      pageSize={PAGE_SIZE}
                      onPageChange={setCpPage}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SECTION 3: RECHARGE / BILL-PAY (Honest Disabled State Until API)
      ================================================================ */}
      {!loading && !loadError && section === 'UTILITY' && (
        <div className="space-y-4">
          {!utilConfig.isConfigured && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-amber-900">রিচার্জ ও বিল-পে সেবাটি বর্তমানে নিষ্ক্রিয়</h3>
                <p className="text-xs text-amber-800 leading-relaxed">
                  বাস্তব API প্রোভাইডারের বেস URL এবং API কী সংরক্ষণ না করা পর্যন্ত কোনো রিচার্জ বা বিল-পে লেনদেন চালু হবে না। কোনো ভুয়া সফলতা দেখানো হবে না।
                </p>
              </div>
            </div>
          )}

          <form onSubmit={(e) => handleSaveUtility(e, false)} className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#990000]" />
                <h3 className="text-sm font-bold text-slate-900">রিচার্জ ও বিল-পে API কনফিগারেশন</h3>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                  utilConfig.isConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {utilConfig.isConfigured ? 'সক্রিয় (API সংযুক্ত)' : 'নিষ্ক্রিয় (API নেই)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">প্রোভাইডারের নাম</label>
                <input
                  type="text"
                  value={utilConfig.providerName}
                  onChange={(e) => setUtilConfig({ ...utilConfig, providerName: e.target.value })}
                  placeholder="যেমন: রিচার্জ গেটওয়ে"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">API বেস URL</label>
                <input
                  type="url"
                  value={utilConfig.apiBaseUrl}
                  onChange={(e) => setUtilConfig({ ...utilConfig, apiBaseUrl: e.target.value })}
                  placeholder="https://api.provider.bd"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">রিচার্জ কমিশন (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="0.1"
                  value={utilConfig.rechargeCommissionRatePct}
                  onChange={(e) => setUtilConfig({ ...utilConfig, rechargeCommissionRatePct: e.target.value })}
                  placeholder="0"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">বিল-পে কমিশন (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="0.1"
                  value={utilConfig.billPayCommissionRatePct}
                  onChange={(e) => setUtilConfig({ ...utilConfig, billPayCommissionRatePct: e.target.value })}
                  placeholder="0"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  API কী (সার্ভারে নিরাপদে সংরক্ষিত, পরে সম্পূর্ণ দেখানো হবে না)
                </label>
                <input
                  type="password"
                  value={utilApiKeyInput}
                  onChange={(e) => setUtilApiKeyInput(e.target.value)}
                  placeholder={utilConfig.hasApiKey ? `সংরক্ষিত কী: ${utilConfig.apiKeyMasked}` : 'নতুন API কী লিখুন'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-4 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingUtil}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-[#990000] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  সংরক্ষণ
                </button>
                {utilConfig.hasApiKey && !utilConfig.usingEnvKey && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        title: 'রিচার্জ API কী মুছে ফেলুন',
                        targetName: utilConfig.providerName || 'Utility API',
                        description: 'কী মুছে ফেললে রিচার্জ ও বিল-পে সেবাটি সাথে সাথে নিষ্ক্রিয় হয়ে যাবে।',
                        confirmLabel: 'মুছে ফেলুন',
                        tone: 'danger',
                        onConfirm: () => handleSaveUtility({ preventDefault: () => {} } as any, true),
                      })
                    }
                    className="h-10 px-3 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                  >
                    কী মুছুন
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Real Transaction Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">সফল রিচার্জ মোট</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">{formatBnMoney(utilSummary.totalRechargeBdt)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">সফল বিল-পে মোট</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">{formatBnMoney(utilSummary.totalBillPayBdt)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">মোট অর্জিত কমিশন</p>
              <p className="text-xl font-bold text-emerald-700 tabular-nums mt-1">{formatBnMoney(utilSummary.totalCommissionBdt)}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">লেনদেনের তালিকা ({filteredUtilTx.length})</h3>
              <input
                type="text"
                value={utilSearch}
                onChange={(e) => setUtilSearch(e.target.value)}
                placeholder="নম্বর বা অপারেটর খুঁজুন..."
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            {filteredUtilTx.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard
                  icon={Smartphone}
                  title="এখনো কোনো রিচার্জ বা বিল-পে লেনদেন নেই"
                  description={utilConfig.isConfigured ? 'লেনদেন শুরু হলে এখানে তালিকা দেখা যাবে।' : 'প্রথমে API সংযোগ সক্রিয় করুন।'}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">ধরন</th>
                      <th className="py-3 px-3 font-semibold">নম্বর/অপারেটর</th>
                      <th className="py-3 px-3 font-semibold">পরিমাণ</th>
                      <th className="py-3 px-3 font-semibold">অবস্থা</th>
                      <th className="py-3 px-4 font-semibold">তারিখ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUtilTx.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 px-4 font-semibold">{tx.txType === 'BILL_PAY' ? 'বিল-পে' : 'মোবাইল রিচার্জ'}</td>
                        <td className="py-3 px-3">{tx.recipient || '—'} ({tx.operator || '—'})</td>
                        <td className="py-3 px-3 tabular-nums font-bold">{formatBnMoney(tx.amountBdt)}</td>
                        <td className="py-3 px-3">{tx.status === 'SUCCESS' ? 'সফল' : tx.status === 'FAILED' ? 'ব্যর্থ' : 'অপেক্ষমাণ'}</td>
                        <td className="py-3 px-4 text-slate-500">{formatBnDate(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SECTION 4: FREELANCING SERVICES (Post / Approve / Orders)
      ================================================================ */}
      {!loading && !loadError && section === 'FREELANCE' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFrTab('SERVICES');
                  setFrPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  frTab === 'SERVICES' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                সার্ভিস তালিকা ({frServices.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFrTab('ORDERS');
                  setFrPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  frTab === 'ORDERS' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                সার্ভিস অর্ডার ({frOrders.length})
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={frSearch}
                onChange={(e) => {
                  setFrSearch(e.target.value);
                  setFrPage(1);
                }}
                placeholder="সার্ভিস বা অর্ডার খুঁজুন..."
                className="h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={() => setNewServiceOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন সার্ভিস পোস্ট করুন
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {filteredFrList.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard
                  icon={Briefcase}
                  title={frTab === 'SERVICES' ? 'এখনো কোনো ফ্রিল্যান্সিং সার্ভিস নেই' : 'এখনো কোনো সার্ভিস অর্ডার নেই'}
                  description={
                    frTab === 'SERVICES'
                      ? 'উপরের বাটনে ক্লিক করে প্রথম ফ্রিল্যান্সিং সার্ভিসটি প্রকাশ করুন।'
                      : 'কোনো ভেন্ডর সার্ভিস অর্ডার করলে এখানে তালিকা দেখা যাবে।'
                  }
                  actionLabel={frTab === 'SERVICES' ? 'নতুন সার্ভিস যোগ করুন' : undefined}
                  onAction={frTab === 'SERVICES' ? () => setNewServiceOpen(true) : undefined}
                />
              </div>
            ) : frTab === 'SERVICES' ? (
              <div className="divide-y divide-slate-100">
                {filteredFrList.slice((frPage - 1) * PAGE_SIZE, frPage * PAGE_SIZE).map((s: any) => (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{s.titleBn}</h4>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                            s.approvalStatus === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : s.approvalStatus === 'REJECTED'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {s.approvalLabelBn || getFreelanceApprovalLabelBn(s.approvalStatus)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {s.category} • {formatBnMoney(s.priceBdt)} • ডেলিভারি: {s.deliveryDays || 3} দিন • {s.shopName || s.ownerName || 'অ্যাডমিন'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.approvalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleFreelanceApproval(s, 'APPROVED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          অনুমোদন
                        </button>
                      )}
                      {s.approvalStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => handleFreelanceApproval(s, 'REJECTED')}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                        >
                          বাতিল
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">অর্ডার</th>
                      <th className="py-3 px-3 font-semibold">ক্রেতা</th>
                      <th className="py-3 px-3 font-semibold">মূল্য</th>
                      <th className="py-3 px-3 font-semibold">অবস্থা</th>
                      <th className="py-3 px-4 text-right font-semibold">পরিবর্তন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFrList.slice((frPage - 1) * PAGE_SIZE, frPage * PAGE_SIZE).map((o: any) => (
                      <tr key={o.id}>
                        <td className="py-3 px-4 font-mono font-bold">#{o.orderNumber}</td>
                        <td className="py-3 px-3">{o.buyerName || '—'}</td>
                        <td className="py-3 px-3 font-bold tabular-nums">{formatBnMoney(o.priceBdt)}</td>
                        <td className="py-3 px-3">{o.statusLabelBn || getFreelanceOrderStatusLabelBn(o.status)}</td>
                        <td className="py-3 px-4 text-right">
                          <select
                            value={o.status}
                            onChange={(e) => handleFreelanceOrderStatus(o, e.target.value)}
                            aria-label="সার্ভিস অর্ডার অবস্থা"
                            className="h-8 px-2 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            <option value="PENDING">অপেক্ষমাণ</option>
                            <option value="IN_PROGRESS">কাজ চলছে</option>
                            <option value="DELIVERED">ডেলিভার্ড</option>
                            <option value="COMPLETED">সম্পন্ন</option>
                            <option value="CANCELLED">বাতিল</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {filteredFrList.length > PAGE_SIZE && (
              <div className="p-3 border-t border-slate-100">
                <PaginationBar
                  page={frPage}
                  totalPages={Math.ceil(filteredFrList.length / PAGE_SIZE)}
                  totalItems={filteredFrList.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setFrPage}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          SECTION 5: GUIDELINES, LEARNING & FOOTER SUPPORT CONTACTS
      ================================================================ */}
      {!loading && !loadError && section === 'CONTENT' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'CONTACTS', label: 'যোগাযোগ ও ফুটার তথ্য', icon: Phone },
              { id: 'GUIDELINES', label: `গাইডলাইন (${guidelines.length})`, icon: BookOpen },
              { id: 'LEARNING', label: `লার্নিং কনটেন্ট (${learningList.length})`, icon: GraduationCap },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setContentSubTab(t.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                    contentSubTab === t.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {contentSubTab === 'CONTACTS' && (
            <form onSubmit={handleSaveContacts} className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">সাপোর্ট যোগাযোগ ও সাইট ফুটার তথ্য</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  এখানকার হটলাইন, ইমেইল ও সোশ্যাল লিংক সংরক্ষণ করলে তা সরাসরি মার্কেটপ্লেস ফুটারে প্রতিফলিত হবে। খালি রাখলে কোনো ভুয়া তথ্য দেখানো হবে না।
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { key: 'hotline', label: 'হটলাইন নম্বর', placeholder: 'যেমন: 01XXXXXXXXX' },
                  { key: 'email', label: 'সাপোর্ট ইমেইল', placeholder: 'support@yourdomain.com' },
                  { key: 'whatsapp', label: 'হোয়াটসঅ্যাপ নম্বর', placeholder: '8801XXXXXXXXX' },
                  { key: 'facebook', label: 'ফেসবুক পেজ লিংক', placeholder: 'https://facebook.com/...' },
                  { key: 'telegram', label: 'টেলিগ্রাম লিংক', placeholder: 'https://t.me/...' },
                ].map((f) => {
                  const val = (contacts as any)[f.key] || '';
                  const isEmpty = !String(val).trim();
                  return (
                    <div key={f.key}>
                      <label className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                        <span>{f.label}</span>
                        {isEmpty && f.key !== 'telegram' && (
                          <span className="text-[10px] text-amber-700 font-semibold">খালি আছে</span>
                        )}
                      </label>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => setContacts({ ...contacts, [f.key]: e.target.value })}
                        placeholder={f.placeholder}
                        className={`w-full h-10 px-3 rounded-lg border text-xs ${
                          isEmpty && f.key !== 'telegram' ? 'border-amber-300 bg-amber-50/40' : 'border-slate-300'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingContacts}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#990000] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingContacts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  সংরক্ষণ ও ফুটারে আপডেট করুন
                </button>
              </div>
            </form>
          )}

          {contentSubTab === 'GUIDELINES' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <form onSubmit={handleSaveGuideline} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit">
                <h3 className="text-sm font-bold text-slate-900">{gForm.id ? 'গাইডলাইন সম্পাদনা' : 'নতুন গাইডলাইন যোগ করুন'}</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">শিরোনাম *</label>
                  <input
                    required
                    type="text"
                    value={gForm.titleBn}
                    onChange={(e) => setGForm({ ...gForm, titleBn: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={gForm.category}
                    onChange={(e) => setGForm({ ...gForm, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {GUIDELINE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.labelBn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">বিস্তারিত লেখা *</label>
                  <textarea
                    required
                    rows={4}
                    value={gForm.contentBn}
                    onChange={(e) => setGForm({ ...gForm, contentBn: e.target.value })}
                    className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ভিডিও লিংক (ঐচ্ছিক)</label>
                  <input
                    type="url"
                    value={gForm.videoUrl}
                    onChange={(e) => setGForm({ ...gForm, videoUrl: e.target.value })}
                    placeholder="https://youtube.com/..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingContent}
                    className="flex-1 h-10 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                  >
                    {gForm.id ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
                  </button>
                  {gForm.id && (
                    <button
                      type="button"
                      onClick={() => setGForm({ id: null, titleBn: '', category: GUIDELINE_CATEGORIES[0]?.key || 'HOW_TO_SELL', contentBn: '', videoUrl: '' })}
                      className="h-10 px-3 rounded-lg border border-slate-300 text-xs cursor-pointer"
                    >
                      বাতিল
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
                {guidelines.length === 0 ? (
                  <div className="p-4">
                    <EmptyStateCard icon={BookOpen} title="কোনো গাইডলাইন এখনো যুক্ত হয়নি" description="বাম পাশের ফর্ম ব্যবহার করে বিক্রেতাদের জন্য প্রথম গাইডলাইন লিখুন।" />
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {guidelines.map((g) => (
                      <div key={g.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {getGuidelineCategoryLabelBn(g.category)}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{g.titleBn}</h4>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{g.contentBn}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setGForm({ id: g.id, titleBn: g.titleBn, category: g.category, contentBn: g.contentBn, videoUrl: g.videoUrl || '' })}
                            className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGuideline(g)}
                            aria-label="মুছে ফেলুন"
                            className="p-1.5 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {contentSubTab === 'LEARNING' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <form onSubmit={handleSaveLearning} className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit">
                <h3 className="text-sm font-bold text-slate-900">{lForm.id ? 'লার্নিং আইটেম সম্পাদনা' : 'নতুন লার্নিং আইটেম যোগ করুন'}</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">শিরোনাম *</label>
                  <input
                    required
                    type="text"
                    value={lForm.titleBn}
                    onChange={(e) => setLForm({ ...lForm, titleBn: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">বিষয়</label>
                    <select
                      value={lForm.category}
                      onChange={(e) => setLForm({ ...lForm, category: e.target.value })}
                      className="w-full h-10 px-2 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {LEARNING_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ধরন</label>
                    <select
                      value={lForm.itemType}
                      onChange={(e) => setLForm({ ...lForm, itemType: e.target.value })}
                      className="w-full h-10 px-2 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="VIDEO">ভিডিও</option>
                      <option value="ARTICLE">আর্টিকেল</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">বিস্তারিত বিবরণ</label>
                  <textarea
                    rows={3}
                    value={lForm.descriptionBn}
                    onChange={(e) => setLForm({ ...lForm, descriptionBn: e.target.value })}
                    className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ভিডিও/লিংক URL</label>
                    <input
                      type="url"
                      value={lForm.videoUrl}
                      onChange={(e) => setLForm({ ...lForm, videoUrl: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">সময়কাল</label>
                    <input
                      type="text"
                      value={lForm.durationText}
                      onChange={(e) => setLForm({ ...lForm, durationText: e.target.value })}
                      placeholder="যেমন: ১০ মিনিট"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingContent}
                    className="flex-1 h-10 rounded-lg bg-[#990000] text-white text-xs font-semibold cursor-pointer"
                  >
                    {lForm.id ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
                  </button>
                  {lForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setLForm({
                          id: null,
                          titleBn: '',
                          category: LEARNING_CATEGORIES[0] || 'মার্কেটিং',
                          itemType: 'VIDEO',
                          descriptionBn: '',
                          videoUrl: '',
                          durationText: '',
                        })
                      }
                      className="h-10 px-3 rounded-lg border border-slate-300 text-xs cursor-pointer"
                    >
                      বাতিল
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
                {learningList.length === 0 ? (
                  <div className="p-4">
                    <EmptyStateCard icon={GraduationCap} title="কোনো লার্নিং কনটেন্ট নেই" description="প্রথম টিউটোরিয়াল ভিডিও বা আর্টিকেল যোগ করুন।" />
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {learningList.map((item) => (
                      <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {item.category}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {item.itemType === 'ARTICLE' ? 'আর্টিকেল' : 'ভিডিও'} {item.durationText ? `• ${item.durationText}` : ''}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{item.titleBn}</h4>
                          {item.videoUrl && (
                            <a
                              href={item.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#990000] mt-1 hover:underline"
                            >
                              লিংক দেখুন <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setLForm({
                                id: item.id,
                                titleBn: item.titleBn,
                                category: item.category,
                                itemType: item.itemType || 'VIDEO',
                                descriptionBn: item.descriptionBn || '',
                                videoUrl: item.videoUrl || '',
                                durationText: item.durationText || '',
                              })
                            }
                            className="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLearning(item)}
                            aria-label="মুছে ফেলুন"
                            className="p-1.5 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Freelance Service Modal */}
      {newServiceOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFreelanceService}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">নতুন ফ্রিল্যান্সিং সার্ভিস পোস্ট করুন</h3>
              <button type="button" onClick={() => setNewServiceOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">শিরোনাম *</label>
              <input
                required
                type="text"
                value={frForm.titleBn}
                onChange={(e) => setFrForm({ ...frForm, titleBn: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি</label>
                <select
                  value={frForm.category}
                  onChange={(e) => setFrForm({ ...frForm, category: e.target.value })}
                  className="w-full h-10 px-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {FREELANCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">মূল্য (৳) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={frForm.priceBdt}
                  onChange={(e) => setFrForm({ ...frForm, priceBdt: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ডেলিভারি সময় (দিন)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={frForm.deliveryDays}
                onChange={(e) => setFrForm({ ...frForm, deliveryDays: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বিবরণ</label>
              <textarea
                rows={3}
                value={frForm.descriptionBn}
                onChange={(e) => setFrForm({ ...frForm, descriptionBn: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNewServiceOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={savingFr}
                className="px-4 py-2 rounded-lg bg-[#990000] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                প্রকাশ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
