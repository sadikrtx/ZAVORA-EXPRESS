import React, { useState, useEffect, useRef } from 'react';
import { X, Send, ShieldCheck, MessageSquare, Lock, AlertCircle, LogIn } from 'lucide-react';
import { containsBlockedContactInfo } from '../utils/businessRules';

interface ChatMessageItem {
  id: number;
  senderRole: 'customer' | 'owner' | string;
  senderDisplayName: string;
  body: string;
  createdAt?: string | Date | null;
}

interface CustomerSellerChatDrawerProps {
  open: boolean;
  onClose: () => void;
  product: {
    id: number;
    title: string;
    titleBn?: string | null;
    images?: string[];
  };
  customerToken: string | null;
  customerProfile: any | null;
  onRequireLogin: () => void;
}

export const CustomerSellerChatDrawer: React.FC<CustomerSellerChatDrawerProps> = ({
  open,
  onClose,
  product,
  customerToken,
  customerProfile,
  onRequireLogin,
}) => {
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !customerToken) return;
    let cancelled = false;
    const loadExisting = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/customer/chat/conversations', {
          headers: { Authorization: `Bearer ${customerToken}` },
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const found = (data.conversations || []).find(
          (c: any) => Number(c.productId) === Number(product.id)
        );
        if (found) {
          setConversationId(found.id);
          const msgRes = await fetch(`/api/customer/chat/conversations/${found.id}/messages`, {
            headers: { Authorization: `Bearer ${customerToken}` },
          });
          if (msgRes.ok && !cancelled) {
            const msgData = await msgRes.json();
            setMessages(Array.isArray(msgData.messages) ? msgData.messages : []);
          }
        } else {
          setConversationId(null);
          setMessages([]);
        }
      } catch (e) {
        console.error('Load seller chat error:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadExisting();
    return () => {
      cancelled = true;
    };
  }, [open, customerToken, product.id]);

  // Light polling while chat drawer is open so replies appear automatically
  useEffect(() => {
    if (!open || !customerToken || !conversationId) return;
    const timer = window.setInterval(async () => {
      try {
        const msgRes = await fetch(`/api/customer/chat/conversations/${conversationId}/messages`, {
          headers: { Authorization: `Bearer ${customerToken}` },
        });
        if (msgRes.ok) {
          const msgData = await msgRes.json();
          if (Array.isArray(msgData.messages)) {
            setMessages(msgData.messages);
          }
        }
      } catch {}
    }, 6000);
    return () => window.clearInterval(timer);
  }, [open, customerToken, conversationId]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) {
      onRequireLogin();
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) return;

    const contactCheck = containsBlockedContactInfo(trimmed);
    if (contactCheck.blocked) {
      setErrorMsg(contactCheck.reason || 'ফোন নম্বর, WhatsApp লিংক বা ইমেইল শেয়ার করা যাবে না।');
      return;
    }

    setSending(true);
    setErrorMsg(null);
    try {
      if (!conversationId) {
        const res = await fetch('/api/customer/chat/conversations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${customerToken}`,
          },
          body: JSON.stringify({
            productId: product.id,
            message: trimmed,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'মেসেজ পাঠানো যায়নি।');
          return;
        }
        setConversationId(data.conversation.id);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setDraft('');
      } else {
        const res = await fetch(`/api/customer/chat/conversations/${conversationId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${customerToken}`,
          },
          body: JSON.stringify({ message: trimmed }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'মেসেজ পাঠানো যায়নি।');
          return;
        }
        if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
        setDraft('');
      }
    } catch {
      setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-testid="seller-chat-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md h-full bg-white shadow-2xl flex flex-col border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">
                Zavora Verified Seller
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {product.titleBn || product.title}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-seller-chat-btn"
            aria-label="Close chat"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Privacy Notice */}
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200/70 text-[11px] text-amber-900 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>নিরাপত্তার জন্য মেসেজে ফোন নম্বর, WhatsApp লিংক বা ইমেইল শেয়ার করা যাবে না।</span>
        </div>

        {/* Body */}
        {!customerToken || !customerProfile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <MessageSquare className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">
                সেলারের সাথে চ্যাট করতে সাইন ইন করুন
              </h3>
              <p className="text-xs text-slate-600 max-w-xs">
                পণ্য সম্পর্কে যেকোনো প্রশ্ন পাঠাতে আগে আপনার Zavora অ্যাকাউন্টে লগইন করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={onRequireLogin}
              data-testid="chat-login-prompt-btn"
              className="px-5 py-2.5 rounded-xl bg-[#061A40] hover:bg-[#0F2C65] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>লগইন / সাইন আপ করুন</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  মেসেজ লোড হচ্ছে...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs text-slate-500">
                    পণ্যটির সাইজ, স্টক বা ডেলিভারি সম্পর্কে প্রশ্ন পাঠান।
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isCustomer = m.senderRole === 'customer';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {isCustomer ? 'আপনি' : 'Zavora Verified Seller'}
                      </span>
                      <div
                        className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed break-words ${
                          isCustomer
                            ? 'bg-[#061A40] text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {m.body}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {errorMsg && (
              <div
                data-testid="seller-chat-error"
                className="mx-3 mb-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                data-testid="seller-chat-input"
                placeholder="আপনার প্রশ্ন লিখুন..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#061A40]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                data-testid="seller-chat-send-btn"
                className="px-4 py-2.5 rounded-xl bg-[#061A40] hover:bg-[#0F2C65] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>পাঠান</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
