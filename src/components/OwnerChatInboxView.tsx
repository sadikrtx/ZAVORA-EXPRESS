import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Package,
} from 'lucide-react';
import { containsBlockedContactInfo } from '../utils/businessRules';
import { ProductVisual } from './ProductVisual';

interface ConversationItem {
  id: number;
  productId: number;
  productTitle: string;
  productImageUrl?: string | null;
  customerName: string;
  lastMessageText?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
}

interface ChatMessageItem {
  id: number;
  senderRole: string;
  senderDisplayName: string;
  body: string;
  createdAt: string;
}

interface OwnerChatInboxViewProps {
  apiPrefix: string;
  token: string;
  onUnreadTotalChange?: (unreadTotal: number) => void;
}

function formatMessageTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const OwnerChatInboxView: React.FC<OwnerChatInboxViewProps> = ({
  apiPrefix,
  token,
  onUnreadTotalChange,
}) => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationItem | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sendSuccess, setSendSuccess] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const fetchConversations = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingList(true);
      try {
        const res = await fetch(`${apiPrefix}/chat/conversations`, {
          headers: authHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'মেসেজ তালিকা লোড করা যায়নি।');
        }
        const rows = Array.isArray(data.conversations) ? data.conversations : [];
        setConversations(rows);
        setListError('');
        if (onUnreadTotalChange) {
          onUnreadTotalChange(Number(data.unreadTotal || 0));
        }
      } catch (err: any) {
        if (!silent) setListError(err.message || 'মেসেজ তালিকা লোড করা যায়নি।');
      } finally {
        if (!silent) setLoadingList(false);
      }
    },
    [apiPrefix, authHeaders, onUnreadTotalChange]
  );

  const fetchMessages = useCallback(
    async (convId: number, silent = false) => {
      if (!silent) setLoadingMessages(true);
      try {
        const res = await fetch(`${apiPrefix}/chat/conversations/${convId}/messages`, {
          headers: authHeaders(),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'মেসেজ লোড করা যায়নি।');
        }
        const nextMsgs = Array.isArray(data.messages) ? data.messages : [];
        setMessages(nextMsgs);
        if (data.conversation) {
          setActiveConv({
            ...data.conversation,
            unreadCount: 0,
          });
        }
        setConversations((prev) => {
          const updated = prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c));
          if (onUnreadTotalChange) {
            onUnreadTotalChange(updated.reduce((acc, c) => acc + Number(c.unreadCount || 0), 0));
          }
          return updated;
        });
        setSendError('');
      } catch (err: any) {
        if (!silent) setSendError(err.message || 'মেসেজ লোড করা যায়নি।');
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [apiPrefix, authHeaders, onUnreadTotalChange]
  );

  useEffect(() => {
    fetchConversations();
    const timer = window.setInterval(() => {
      fetchConversations(true);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [fetchConversations]);

  useEffect(() => {
    if (!selectedId) return;
    fetchMessages(selectedId);
    const timer = window.setInterval(() => {
      fetchMessages(selectedId, true);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [selectedId, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedId]);

  const handleOpenConversation = (conv: ConversationItem) => {
    setSelectedId(conv.id);
    setActiveConv(conv);
    setSendError('');
    setSendSuccess('');
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    const trimmed = replyText.trim();
    if (!trimmed) {
      setSendError('রিপ্লাই লিখুন।');
      return;
    }
    const contactCheck = containsBlockedContactInfo(trimmed);
    if (contactCheck.blocked) {
      setSendError(
        contactCheck.reason || 'ফোন নম্বর, WhatsApp, ইমেইল বা বাইরের যোগাযোগের তথ্য পাঠানো যাবে না।'
      );
      return;
    }
    setSending(true);
    setSendError('');
    setSendSuccess('');
    try {
      const res = await fetch(`${apiPrefix}/chat/conversations/${selectedId}/messages`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSendError(data.error || 'মেসেজ পাঠানো যায়নি।');
        return;
      }
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      setReplyText('');
      setConversations((prev) =>
        prev.map((c) =>
          c.id === selectedId
            ? {
                ...c,
                lastMessageText: trimmed,
                lastMessageAt: new Date().toISOString(),
                unreadCount: 0,
              }
            : c
        )
      );
      setSendSuccess('মেসেজ পাঠানো হয়েছে।');
      window.setTimeout(() => setSendSuccess(''), 2500);
    } catch (err: any) {
      setSendError(err.message || 'মেসেজ পাঠানো যায়নি।');
    } finally {
      setSending(false);
    }
  };

  const totalUnread = conversations.reduce((sum, c) => sum + Number(c.unreadCount || 0), 0);

  return (
    <div data-testid="owner-chat-inbox" className="space-y-4">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">মেসেজ ইনবক্স</h2>
            {totalUnread > 0 && (
              <span
                data-testid="owner-chat-unread-badge"
                className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold"
              >
                {totalUnread} নতুন
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            নিরাপদ ইন-প্ল্যাটফর্ম চ্যাট — কাস্টমার বা সেলারের ফোন নম্বর ও ইমেইল সম্পূর্ণ গোপন থাকে।
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchConversations()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          রিফ্রেশ
        </button>
      </div>

      {/* Main Split View */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Conversation List */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col ${
            selectedId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-700">
            কনভার্সেশন ({conversations.length})
          </div>

          {loadingList ? (
            <div className="p-6 text-center text-xs text-slate-500">মেসেজ লোড হচ্ছে...</div>
          ) : listError ? (
            <div className="p-4 m-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {listError}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center space-y-2 my-auto">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">এখনো কোনো মেসেজ নেই</div>
              <div className="text-xs text-slate-500">
                মার্কেটপ্লেস থেকে কাস্টমার কোনো প্রশ্ন করলে এখানে দেখা যাবে।
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-y-auto max-h-[520px]">
              {conversations.map((conv) => {
                const isSelected = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    data-testid={`owner-chat-item-${conv.id}`}
                    onClick={() => handleOpenConversation(conv)}
                    className={`w-full text-left p-3.5 transition flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-red-50/60 border-l-4 border-l-[#990000]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                      <ProductVisual
                        src={conv.productImageUrl || ''}
                        alt={conv.productTitle}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {conv.customerName}
                        </div>
                        {Number(conv.unreadCount || 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-[#990000] truncate mt-0.5 flex items-center gap-1">
                        <Package className="w-3 h-3 shrink-0" />
                        {conv.productTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-1">
                        {conv.lastMessageText || 'কোনো বার্তা নেই'}
                      </div>
                      {conv.lastMessageAt && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          {formatMessageTime(conv.lastMessageAt)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Message Thread */}
        <div
          className={`lg:col-span-8 flex flex-col min-h-[480px] ${
            selectedId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedId || !activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-2" />
              <div className="text-sm font-semibold text-slate-700">একটি কনভার্সেশন নির্বাচন করুন</div>
              <div className="text-xs text-slate-500 mt-1">
                বাম পাশ থেকে যেকোনো কাস্টমারের মেসেজ খুলে রিপ্লাই দিন।
              </div>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="lg:hidden p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer"
                  aria-label="পিছনে যান"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                  <ProductVisual
                    src={activeConv.productImageUrl || ''}
                    alt={activeConv.productTitle}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {activeConv.customerName}
                  </div>
                  <div className="text-xs text-slate-600 truncate">
                    পণ্য: {activeConv.productTitle}
                  </div>
                </div>
              </div>

              {/* Privacy Warning */}
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 text-[11px] text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ফোন নম্বর, WhatsApp/Telegram লিংক বা ইমেইল শেয়ার করা সম্পূর্ণ নিষিদ্ধ।
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40 max-h-[380px]">
                {loadingMessages ? (
                  <div className="text-center text-xs text-slate-500 py-8">মেসেজ লোড হচ্ছে...</div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-xs text-slate-500 py-8">
                    এই চ্যাটে এখনো কোনো বার্তা নেই।
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderRole === 'owner';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-[10px] text-slate-500 mb-0.5 px-1">
                          {isMine ? 'আপনি' : msg.senderDisplayName}
                        </div>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isMine
                              ? 'bg-[#990000] text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          {msg.body}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 px-1">
                          {formatMessageTime(msg.createdAt)}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Box */}
              <form onSubmit={handleSendReply} className="p-3 sm:p-4 border-t border-slate-200 bg-white space-y-2">
                {sendError && (
                  <div
                    data-testid="owner-chat-error"
                    className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
                  >
                    {sendError}
                  </div>
                )}
                {sendSuccess && (
                  <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
                    {sendSuccess}
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    data-testid="owner-chat-reply-input"
                    value={replyText}
                    onChange={(e) => {
                      setReplyText(e.target.value);
                      if (sendError) setSendError('');
                    }}
                    placeholder="কাস্টমারকে রিপ্লাই লিখুন..."
                    maxLength={1000}
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    data-testid="owner-chat-send-btn"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#990000] hover:bg-[#7d0000] disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">{sending ? 'পাঠানো হচ্ছে...' : 'পাঠান'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
