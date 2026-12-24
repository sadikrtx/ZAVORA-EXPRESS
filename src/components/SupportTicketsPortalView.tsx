import React, { useEffect, useState, useCallback } from 'react';
import {
  MessageSquare,
  Plus,
  Send,
  XCircle,
  PhoneCall,
  Mail,
  Globe,
  CheckCircle2,
  Clock,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  SUPPORT_TICKET_SUBJECTS,
  SupportContactsConfig,
  getSupportTicketStatusLabelBn,
  sanitizeSafeHttpUrl,
} from '../utils/businessRules';

interface SupportTicketsPortalViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string;
}

interface TicketSummary {
  id: number;
  ticketNumber: string;
  subjectCategory?: string | null;
  subject: string;
  message: string;
  customerOrderNumber?: string | null;
  status: string;
  statusLabelBn?: string;
  unreadByUser?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface TicketReply {
  id: number;
  senderName: string;
  senderRole: string;
  message: string;
  createdAt?: string;
}

function getStatusBadgeClass(status: string): string {
  const s = String(status || 'OPEN').toUpperCase();
  if (s === 'CLOSED' || s === 'RESOLVED') return 'bg-slate-100 text-slate-700 border-slate-200';
  if (s === 'ANSWERED' || s === 'IN_REVIEW') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

export const SupportTicketsPortalView: React.FC<SupportTicketsPortalViewProps> = ({
  apiPrefix,
  token,
}) => {
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [contacts, setContacts] = useState<SupportContactsConfig | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create form
  const [subjectCategory, setSubjectCategory] = useState<string>(SUPPORT_TICKET_SUBJECTS[0]);
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Selected thread
  const [activeTicket, setActiveTicket] = useState<TicketSummary | null>(null);
  const [replies, setReplies] = useState<TicketReply[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/support-tickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'টিকেট লোড করা যায়নি।');
      setTickets(Array.isArray(json.tickets) ? json.tickets : []);
      setContacts(json.contacts || null);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'সাপোর্ট টিকেট লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const openTicketThread = async (ticket: TicketSummary) => {
    setActiveTicket(ticket);
    setConfirmCloseOpen(false);
    setThreadLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/support-tickets/${ticket.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'টিকেট থ্রেড লোড করা যায়নি।');
      setActiveTicket(json.ticket);
      setReplies(Array.isArray(json.replies) ? json.replies : []);
      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, unreadByUser: false } : t))
      );
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'টিকেটের বিস্তারিত লোড করা যায়নি।' });
    } finally {
      setThreadLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (message.trim().length < 5) {
      setNotice({ type: 'error', text: 'আপনার সমস্যা বা বিস্তারিত বার্তা লিখুন (কমপক্ষে ৫ অক্ষর)।' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${apiPrefix}/support-tickets`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          subjectCategory,
          subject: subject.trim(),
          orderNumber: orderNumber.trim(),
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'টিকেট জমা দেওয়া যায়নি।');
      setSubject('');
      setOrderNumber('');
      setMessage('');
      setNotice({ type: 'success', text: `টিকেট #${json.ticket.ticketNumber} সফলভাবে খোলা হয়েছে।` });
      await loadTickets();
      await openTicketThread(json.ticket);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'টিকেট জমা দেওয়া যায়নি।' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setReplying(true);
    setNotice(null);
    try {
      const res = await fetch(`${apiPrefix}/support-tickets/${activeTicket.id}/replies`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message: replyText.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'উত্তর পাঠানো যায়নি।');
      setReplies((prev) => [...prev, json.reply]);
      setActiveTicket(json.ticket);
      setTickets((prev) => prev.map((t) => (t.id === activeTicket.id ? json.ticket : t)));
      setReplyText('');
      setNotice({ type: 'success', text: 'আপনার উত্তর পাঠানো হয়েছে।' });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'উত্তর পাঠানো যায়নি।' });
    } finally {
      setReplying(false);
    }
  };

  const handleCloseTicket = async () => {
    if (!activeTicket) return;
    setClosing(true);
    try {
      const res = await fetch(`${apiPrefix}/support-tickets/${activeTicket.id}/close`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'টিকেট বন্ধ করা যায়নি।');
      setActiveTicket(json.ticket);
      setTickets((prev) => prev.map((t) => (t.id === activeTicket.id ? json.ticket : t)));
      setConfirmCloseOpen(false);
      setNotice({ type: 'success', text: 'টিকেটটি বন্ধ করা হয়েছে।' });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'টিকেট বন্ধ করা যায়নি।' });
    } finally {
      setClosing(false);
    }
  };

  const hasAnyContact =
    contacts &&
    Boolean(
      contacts.hotline ||
        contacts.whatsapp ||
        contacts.telegram ||
        contacts.facebook ||
        contacts.email
    );

  return (
    <div data-testid="vendor-support-view" className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">সাপোর্ট টিকেট</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            যেকোনো অর্ডার, পেমেন্ট বা ওয়ালেট সংক্রান্ত সমস্যার জন্য সরাসরি অ্যাডমিন টিমের সাথে কথা বলুন।
          </p>
        </div>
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

      {/* Real Admin Support Contacts Only (No Placeholders) */}
      {hasAnyContact && contacts && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">সরাসরি যোগাযোগ</h2>
          <div className="flex flex-wrap gap-2.5">
            {contacts.hotline && (
              <a
                href={`tel:${contacts.hotline.replace(/[^+\d]/g, '')}`}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:opacity-90"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>হটলাইন: {contacts.hotline}</span>
              </a>
            )}
            {contacts.whatsapp && (
              <a
                href={
                  contacts.whatsapp.startsWith('http')
                    ? sanitizeSafeHttpUrl(contacts.whatsapp)
                    : `https://wa.me/${contacts.whatsapp.replace(/[^\d]/g, '')}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-green-200 bg-green-50 text-green-800 text-xs font-semibold hover:opacity-90"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp: {contacts.whatsapp}</span>
              </a>
            )}
            {contacts.telegram && sanitizeSafeHttpUrl(contacts.telegram) && (
              <a
                href={sanitizeSafeHttpUrl(contacts.telegram)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-800 text-xs font-semibold hover:opacity-90"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Telegram</span>
              </a>
            )}
            {contacts.facebook && sanitizeSafeHttpUrl(contacts.facebook) && (
              <a
                href={sanitizeSafeHttpUrl(contacts.facebook)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold hover:opacity-90"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </a>
            )}
            {contacts.email && (
              <a
                href={`mailto:${contacts.email}`}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold hover:opacity-90"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{contacts.email}</span>
              </a>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Left: Create New Ticket Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#990000]" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900">নতুন টিকেট খুলুন</h2>
          </div>

          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বিষয় *</label>
              <select
                data-testid="support-category-select"
                value={subjectCategory}
                onChange={(e) => setSubjectCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
              >
                {SUPPORT_TICKET_SUBJECTS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সংক্ষিপ্ত শিরোনাম (ঐচ্ছিক)
              </label>
              <input
                type="text"
                data-testid="support-subject-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="যেমন: উত্তোলন এখনো আসেনি"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                অর্ডার নম্বর (ঐচ্ছিক)
              </label>
              <input
                type="text"
                data-testid="support-order-input"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="ORD-..."
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বিস্তারিত বার্তা *
              </label>
              <textarea
                rows={4}
                required
                data-testid="support-message-input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="আপনার সমস্যাটি পরিষ্কারভাবে লিখুন..."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              data-testid="support-submit-btn"
              className="w-full h-11 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{submitting ? 'পাঠানো হচ্ছে...' : 'টিকেট জমা দিন'}</span>
            </button>
          </form>
        </div>

        {/* Right: Ticket List OR Active Thread View */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          {!activeTicket ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">আমার টিকেটসমূহ</h2>
                <span className="text-xs font-semibold text-slate-500 font-mono">
                  মোট: {tickets.length}
                </span>
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>লোড হচ্ছে...</span>
                </div>
              ) : tickets.length === 0 ? (
                <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="text-sm font-semibold text-slate-700">এখনো কোনো টিকেট নেই</div>
                  <p className="text-xs text-slate-500">
                    কোনো সহায়তার প্রয়োজন হলে বাম পাশের ফর্ম থেকে নতুন টিকেট খুলুন।
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`support-ticket-item-${t.id}`}
                      onClick={() => openTicketThread(t)}
                      className="w-full text-left p-3.5 sm:p-4 rounded-xl border border-slate-200 hover:border-[#990000]/40 hover:bg-slate-50/70 transition space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2">
                          {t.unreadByUser && (
                            <span className="w-2 h-2 rounded-full bg-[#990000] shrink-0" />
                          )}
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {t.subject}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadgeClass(
                            t.status
                          )}`}
                        >
                          {t.statusLabelBn || getSupportTicketStatusLabelBn(t.status)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{t.message}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                        <span className="font-mono">{t.ticketNumber}</span>
                        {t.subjectCategory && <span>বিষয়: {t.subjectCategory}</span>}
                        {t.customerOrderNumber && (
                          <span className="font-mono">অর্ডার: {t.customerOrderNumber}</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTicket(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>তালিকায় ফিরুন</span>
                </button>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(
                      activeTicket.status
                    )}`}
                  >
                    {activeTicket.statusLabelBn || getSupportTicketStatusLabelBn(activeTicket.status)}
                  </span>
                  {String(activeTicket.status).toUpperCase() !== 'CLOSED' && (
                    <button
                      type="button"
                      data-testid="support-close-ticket-btn"
                      onClick={() => setConfirmCloseOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>বন্ধ করুন</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {activeTicket.subject}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                  <span className="font-mono">{activeTicket.ticketNumber}</span>
                  {activeTicket.subjectCategory && <span>বিষয়: {activeTicket.subjectCategory}</span>}
                  {activeTicket.customerOrderNumber && (
                    <span className="font-mono">অর্ডার: {activeTicket.customerOrderNumber}</span>
                  )}
                </div>
              </div>

              {confirmCloseOpen && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-900">
                    আপনি কি নিশ্চিত এই টিকেটটি বন্ধ করতে চান?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmCloseOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      না
                    </button>
                    <button
                      type="button"
                      disabled={closing}
                      onClick={handleCloseTicket}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {closing ? 'বন্ধ হচ্ছে...' : 'হ্যাঁ, বন্ধ করুন'}
                    </button>
                  </div>
                </div>
              )}

              {/* Replies Thread */}
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {threadLoading ? (
                  <div className="py-8 flex justify-center text-xs text-slate-500 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>বার্তা লোড হচ্ছে...</span>
                  </div>
                ) : (
                  replies.map((r) => {
                    const isAdmin = r.senderRole === 'ADMIN';
                    return (
                      <div
                        key={r.id}
                        className={`p-3.5 rounded-xl border text-xs sm:text-sm space-y-1 ${
                          isAdmin
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={`font-bold ${
                              isAdmin ? 'text-emerald-800' : 'text-slate-800'
                            }`}
                          >
                            {isAdmin ? 'সাপোর্ট টিম (Admin)' : r.senderName}
                          </span>
                          <span className="text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {r.createdAt
                              ? new Date(r.createdAt).toLocaleString('bn-BD', {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })
                              : ''}
                          </span>
                        </div>
                        <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                          {r.message}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply Box */}
              {String(activeTicket.status).toUpperCase() === 'CLOSED' ? (
                <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 text-center">
                  এই টিকেটটি বন্ধ করা হয়েছে। নতুন সমস্যার জন্য নতুন টিকেট খুলুন।
                </div>
              ) : (
                <form onSubmit={handleReply} className="space-y-2.5 pt-2 border-t border-slate-100">
                  <textarea
                    rows={3}
                    required
                    data-testid="support-reply-input"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="আপনার উত্তর লিখুন..."
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
                  />
                  <button
                    type="submit"
                    disabled={replying || !replyText.trim()}
                    data-testid="support-reply-send-btn"
                    className="px-4 h-10 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {replying ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>উত্তর পাঠান</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
