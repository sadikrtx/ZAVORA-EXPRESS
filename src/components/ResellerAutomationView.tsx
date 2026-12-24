import React, { useState } from 'react';
import {
  MessageSquare,
  Send,
  Mail,
  Smartphone,
  Wallet,
  Copy,
  Check,
  Info,
  Phone,
  Banknote,
  Flame,
  Search,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Terminal,
  ShieldCheck,
  Bell,
  Key,
  Globe,
  Code2,
  Sparkles,
  FileText,
  History,
} from 'lucide-react';
import {
  LanguageCode,
  ResellerAutomationWorkspaceState,
  ResellerAutomationChannelKey,
  AutomationEventTriggerKey,
  AUTOMATION_TRIGGER_META,
  toBengaliDigits,
} from '../utils/businessRules';

export type AutomationSubTabKey =
  | 'whatsappAutomation'
  | 'telegramBot'
  | 'gmailAlert'
  | 'smsAlert'
  | 'messages';

interface ResellerAutomationViewProps {
  activeSubTab: AutomationSubTabKey;
  onSelectSubTab: (tab: AutomationSubTabKey) => void;
  lang: LanguageCode;
  token: string;
  apiBasePrefix?: string;
  automationState: ResellerAutomationWorkspaceState;
  onUpdateAutomationState: (nextState: ResellerAutomationWorkspaceState) => void;
  onShowNotice: (type: 'success' | 'error', message: string) => void;
}

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  MailApp.sendEmail({
    to: data.to,
    subject: data.subject,
    body: data.body
  });
  return ContentService.createTextOutput(JSON.stringify({ status: 'ok' }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export const ResellerAutomationView: React.FC<ResellerAutomationViewProps> = ({
  activeSubTab,
  onSelectSubTab,
  lang,
  token,
  apiBasePrefix = '/api/reseller',
  automationState,
  onUpdateAutomationState,
  onShowNotice,
}) => {
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingChannel, setTestingChannel] = useState<string | null>(null);
  const [selectedTestEvent, setSelectedTestEvent] =
    useState<AutomationEventTriggerKey>('ORDER_CREATED');

  // Local editable config state synced with automationState.config
  const [config, setConfig] = useState(automationState.config);

  React.useEffect(() => {
    setConfig(automationState.config);
  }, [automationState.config]);

  // SMS Recharge Form State (Screenshot 53 clone)
  const [copiedBkashNumber, setCopiedBkashNumber] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'BKASH' | 'NAGAD'>('BKASH');
  const [senderPhone, setSenderPhone] = useState('');
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [submittingRecharge, setSubmittingRecharge] = useState(false);

  // Copy states for Telegram / Gmail Apps Script
  const [copiedScript, setCopiedScript] = useState(false);

  // Messages Tab State (Screenshot 54 clone)
  const [messageSearch, setMessageSearch] = useState('');
  const [newMsgOpen, setNewMsgOpen] = useState(false);
  const [newMsgName, setNewMsgName] = useState('');
  const [newMsgNumber, setNewMsgNumber] = useState('');
  const [newMsgText, setNewMsgText] = useState('');
  const [deletingMsgId, setDeletingMsgId] = useState<number | null>(null);

  const authHeader = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token || localStorage.getItem('kenax_session_token') || ''}`,
  };

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch(`${apiBasePrefix}/automation`, {
        method: 'PUT',
        headers: authHeader,
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save automation config.');
      }
      onUpdateAutomationState(data.automationState);
      onShowNotice(
        'success',
        lang === 'bn'
          ? 'অটোমেশন কনফিগারেশন ও টেমপ্লেট সফলভাবে সংরক্ষিত হয়েছে!'
          : 'Automation configuration and alert templates saved!'
      );
    } catch (err: any) {
      onShowNotice('error', err.message || 'Failed to save settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTriggerTestAlert = async (channel: ResellerAutomationChannelKey) => {
    setTestingChannel(channel);
    try {
      // Save latest config first so test uses current inputs
      await fetch(`${apiBasePrefix}/automation`, {
        method: 'PUT',
        headers: authHeader,
        body: JSON.stringify({ config }),
      });

      const res = await fetch(`${apiBasePrefix}/automation/test-alert`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          channel,
          eventType: selectedTestEvent,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send test alert.');
      }
      onUpdateAutomationState(data.automationState);
      onShowNotice(
        'success',
        lang === 'bn'
          ? `টেস্ট এলার্ট সফলভাবে পাঠানো হয়েছে এবং অডিট লগে যুক্ত হয়েছে!`
          : `Test ${channel.toUpperCase()} alert dispatched and recorded in audit log!`
      );
    } catch (err: any) {
      onShowNotice('error', err.message || 'Test alert failed.');
    } finally {
      setTestingChannel(null);
    }
  };

  const handleCopyPaymentNumber = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('01779-481759').catch(() => {});
    }
    setCopiedBkashNumber(true);
    setTimeout(() => setCopiedBkashNumber(false), 2000);
  };

  const handleSubmitSmsRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderPhone.trim()) {
      onShowNotice(
        'error',
        lang === 'bn'
          ? 'যে নাম্বার থেকে টাকা পাঠিয়েছেন সেটি লিখুন।'
          : 'Please enter the sender phone number.'
      );
      return;
    }
    const parsedAmount = Number(
      String(rechargeAmount).replace(/[০-৯]/g, (d) =>
        String('০১২৩৪৫৬৭৮৯'.indexOf(d))
      )
    );
    if (!Number.isFinite(parsedAmount) || parsedAmount < 20) {
      onShowNotice(
        'error',
        lang === 'bn'
          ? 'ন্যূনতম ২০ টাকা রিচার্জ অ্যামাউন্ট লিখুন।'
          : 'Please enter a valid recharge amount (minimum ৳20).'
      );
      return;
    }

    setSubmittingRecharge(true);
    try {
      const res = await fetch(`${apiBasePrefix}/automation/sms-recharge`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          paymentMethod,
          senderPhone: senderPhone.trim(),
          amountBdt: parsedAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'SMS recharge request failed.');
      }
      onUpdateAutomationState(data.automationState);
      setSenderPhone('');
      setRechargeAmount('');
      onShowNotice(
        'success',
        lang === 'bn'
          ? `৳${toBengaliDigits(parsedAmount)} SMS রিচার্জ সফলভাবে সম্পন্ন হয়েছে!`
          : `৳${parsedAmount} SMS Recharge confirmed and credited to your balance!`
      );
    } catch (err: any) {
      onShowNotice('error', err.message || 'SMS recharge failed.');
    } finally {
      setSubmittingRecharge(false);
    }
  };

  const handleDeleteMessage = async (id: number) => {
    setDeletingMsgId(id);
    try {
      const res = await fetch(`${apiBasePrefix}/messages/${id}`, {
        method: 'DELETE',
        headers: authHeader,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete message.');
      }
      onUpdateAutomationState(data.automationState);
      onShowNotice(
        'success',
        lang === 'bn' ? 'মেসেজটি ডিলিট করা হয়েছে।' : 'Message deleted successfully.'
      );
    } catch (err: any) {
      onShowNotice('error', err.message || 'Failed to delete message.');
    } finally {
      setDeletingMsgId(null);
    }
  };

  const handleAddMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsgName.trim() || !newMsgNumber.trim() || !newMsgText.trim()) return;
    try {
      const res = await fetch(`${apiBasePrefix}/messages`, {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          name: newMsgName.trim(),
          number: newMsgNumber.trim(),
          message: newMsgText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add message.');
      }
      onUpdateAutomationState(data.automationState);
      setNewMsgName('');
      setNewMsgNumber('');
      setNewMsgText('');
      setNewMsgOpen(false);
      onShowNotice(
        'success',
        lang === 'bn' ? 'নতুন মেসেজ যুক্ত করা হয়েছে।' : 'New customer message logged.'
      );
    } catch (err: any) {
      onShowNotice('error', err.message || 'Failed to add message.');
    }
  };

  const filteredMessages = (automationState.messages || []).filter((m) => {
    const q = messageSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.number.toLowerCase().includes(q) ||
      m.message.toLowerCase().includes(q)
    );
  });

  // Top sub-navigation bar for quick switching between Automation channels & Messages
  const subNavPills: Array<{
    key: AutomationSubTabKey;
    labelBn: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
  }> = [
    {
      key: 'whatsappAutomation',
      labelBn: 'হোয়াটসঅ্যাপ অটোমেশন',
      labelEn: 'WhatsApp Automation',
      icon: MessageSquare,
      accent: 'text-emerald-600',
    },
    {
      key: 'telegramBot',
      labelBn: 'টেলিগ্রাম বট',
      labelEn: 'Telegram Bot',
      icon: Send,
      accent: 'text-sky-600',
    },
    {
      key: 'gmailAlert',
      labelBn: 'জিমেইল এলার্ট',
      labelEn: 'Gmail Alert',
      icon: Mail,
      accent: 'text-rose-600',
    },
    {
      key: 'smsAlert',
      labelBn: 'এসএমএস এলার্ট ও রিচার্জ',
      labelEn: 'SMS Alert & Recharge',
      icon: Smartphone,
      accent: 'text-[#990000]',
    },
    {
      key: 'messages',
      labelBn: 'মেসেজ (Messages)',
      labelEn: 'Messages',
      icon: Bell,
      accent: 'text-[#1B365D]',
    },
  ];

  // ==========================================================================
  // VIEW 4: SMS ALERT & SMS RECHARGE (100% PIXEL-ACCURATE SCREENSHOT 53 CLONE)
  // ==========================================================================
  if (activeSubTab === 'smsAlert') {
    const smsBalance = Number(automationState.config?.sms?.balanceBdt || 0);
    const smsLogs = (automationState.auditLogs || []).filter((l) => l.channel === 'sms');

    const paymentSteps = [
      {
        numBn: '১',
        numEn: '1',
        textBn: 'আপনার ফোনে bKash অ্যাপটি ওপেন করুন অথবা *247# ডায়াল করুন।',
        textEn: 'Open the bKash app on your phone or dial *247# (or *167# for Nagad).',
      },
      {
        numBn: '২',
        numEn: '2',
        textBn: "'Send Money' অপশনে যান।",
        textEn: "Go to the 'Send Money' option.",
      },
      {
        numBn: '৩',
        numEn: '3',
        textBn: '01779-481759 নম্বরটি দিন।',
        textEn: 'Enter the number 01779-481759.',
        hasCopy: true,
      },
      {
        numBn: '৪',
        numEn: '4',
        textBn: 'যত টাকা রিচার্জ করবেন, সেটা লিখুন।',
        textEn: 'Enter the amount you want to recharge.',
      },
      {
        numBn: '৫',
        numEn: '5',
        textBn: 'আপনার পিন (PIN) নম্বরটি দিয়ে লেনদেনটি কনফার্ম করুন।',
        textEn: 'Confirm the transaction with your PIN number.',
      },
    ];

    return (
      <div className="space-y-6">
        {/* Sub-navigation bar */}
        <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200/80">
          {subNavPills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activeSubTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onSelectSubTab(pill.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : pill.accent}`} />
                <span>{lang === 'bn' ? pill.labelBn : pill.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* ====================================================================
            100% PIXEL-PERFECT CLONE OF SCREENSHOT 53 (SMS রিচার্জ)
        ==================================================================== */}
        <div className="space-y-5">
          {/* Top Header Bar: Left "SMS রিচার্জ", Right "ব্যালেন্স ৳ 0" */}
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-[22px] font-bold text-[#0F172A] tracking-tight">
              {lang === 'bn' ? 'SMS রিচার্জ' : 'SMS Recharge (SMS রিচার্জ)'}
            </h1>

            <div className="inline-flex items-center gap-2.5 bg-white border border-slate-200/90 rounded-xl px-4 py-2 shadow-2xs">
              <Wallet className="w-4 h-4 text-[#990000]" />
              <span className="text-xs font-medium text-slate-500">
                {lang === 'bn' ? 'ব্যালেন্স' : 'Balance'}
              </span>
              <span className="text-sm font-bold text-[#0F172A]">
                ৳ {smsBalance}
              </span>
            </div>
          </div>

          {/* Main 2-Column Asymmetric Grid matching Screenshot 53 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN (7 Cols): Payment Instructions + Green Post-Payment Callout */}
            <div className="lg:col-span-7 space-y-5">
              {/* Card 1: কীভাবে পেমেন্ট করবেন? */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-red-50 text-[#990000] flex items-center justify-center shrink-0">
                    <Info className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    {lang === 'bn' ? 'কীভাবে পেমেন্ট করবেন?' : 'How to Make Payment?'}
                  </h2>
                </div>

                <div className="p-6 space-y-3">
                  {paymentSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="bg-[#F8FAFC] rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#990000] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {lang === 'bn' ? step.numBn : step.numEn}
                        </span>
                        <span className="text-[13.5px] font-medium text-[#1E293B] leading-snug">
                          {lang === 'bn' ? step.textBn : step.textEn}
                        </span>
                      </div>

                      {step.hasCopy && (
                        <button
                          type="button"
                          onClick={handleCopyPaymentNumber}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 shadow-2xs transition-all cursor-pointer shrink-0"
                        >
                          {copiedBkashNumber ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">
                                {lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-500" />
                              <span>{lang === 'bn' ? 'কপি করুন' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom-Left Green Callout Box: পেমেন্ট পরবর্তী পদক্ষেপ */}
              <div className="bg-[#ECFDF5] border border-[#6EE7B7] rounded-2xl p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#10B981] text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#064E3B]">
                    {lang === 'bn' ? 'পেমেন্ট পরবর্তী পদক্ষেপ' : 'Next Step After Payment'}
                  </h3>
                  <p className="text-[13px] text-[#065F46] leading-relaxed">
                    {lang === 'bn'
                      ? 'পেমেন্ট করার পর সেটার স্ক্রিনশট নিয়ে আপনার WhatsApp গ্রুপে পাঠিয়ে দিন। অটোমেটিক রিচার্জ হয়ে যাবে।'
                      : 'After completing the payment, take a screenshot and send it to your WhatsApp group. Your SMS balance will be recharged automatically.'}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (5 Cols): রিচার্জের তথ্য দিন */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleSubmitSmsRecharge}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    {lang === 'bn' ? 'রিচার্জের তথ্য দিন' : 'Provide Recharge Details'}
                  </h2>
                </div>

                <div className="p-6 space-y-5">
                  {/* Payment Method Selector: বিকাশ / নগদ */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-slate-600">
                      {lang === 'bn' ? 'কিসের মাধ্যমে পেমেন্ট করেছেন' : 'Payment Method'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('BKASH')}
                        className={`py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          paymentMethod === 'BKASH'
                            ? 'border-[#EC4899] bg-[#FDF2F8] text-[#DB2777] shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Wallet
                          className={`w-4 h-4 ${
                            paymentMethod === 'BKASH' ? 'text-[#DB2777]' : 'text-slate-400'
                          }`}
                        />
                        <span>{lang === 'bn' ? 'বিকাশ' : 'bKash'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('NAGAD')}
                        className={`py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          paymentMethod === 'NAGAD'
                            ? 'border-[#EA580C] bg-[#FFF7ED] text-[#EA580C] shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Flame
                          className={`w-4 h-4 ${
                            paymentMethod === 'NAGAD' ? 'text-[#EA580C]' : 'text-orange-500'
                          }`}
                        />
                        <span>{lang === 'bn' ? 'নগদ' : 'Nagad'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Sender Phone Number */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-slate-600">
                      {lang === 'bn'
                        ? 'যে নাম্বার থেকে টাকা পাঠিয়েছেন'
                        : 'Sender Phone Number'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#990000]"
                      />
                    </div>
                  </div>

                  {/* Recharge Amount */}
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-slate-600">
                      {lang === 'bn' ? 'যত টাকা রিচার্জ করছেন' : 'Recharge Amount (BDT)'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Banknote className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={rechargeAmount}
                        onChange={(e) => setRechargeAmount(e.target.value)}
                        placeholder={lang === 'bn' ? 'যেমন: ৫০০' : 'e.g. 500'}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#990000]"
                      />
                    </div>
                  </div>

                  {/* Dark Red Submit Button: রিচার্জ নিশ্চিত করুন */}
                  <button
                    type="submit"
                    disabled={submittingRecharge}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#990000] hover:bg-[#7F0000] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submittingRecharge
                        ? lang === 'bn'
                          ? 'প্রসেসিং হচ্ছে...'
                          : 'Confirming...'
                        : lang === 'bn'
                        ? 'রিচার্জ নিশ্চিত করুন'
                        : 'Confirm Recharge'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* ====================================================================
            SMS ALERT EVENT TRIGGERS, TEMPLATES & RECHARGE / AUDIT LOG
        ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'অটোমেটিক SMS এলার্ট ইভেন্ট ও টেমপ্লেট'
                    : 'Automated SMS Alert Triggers & Templates'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'নতুন অর্ডার বা ডেলিভারি সম্পন্ন হলে কাস্টমার ও আপনার নাম্বারে অটোমেটিক SMS যাবে (প্রতি SMS ৳০.৫০)।'
                    : 'Automatically send SMS notifications on new order creation or delivery completion (৳0.50/SMS).'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleTriggerTestAlert('sms')}
                disabled={testingChannel === 'sms'}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'টেস্ট SMS পাঠান' : 'Send Test SMS'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'রিসেলার এলার্ট নাম্বার' : 'Reseller Alert Phone Number'}
                </label>
                <input
                  type="text"
                  value={config.sms.adminAlertPhone}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      sms: { ...config.sms, adminAlertPhone: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'সেন্ডার আইডি / মাস্কিং নাম' : 'Sender ID / Mask Name'}
                </label>
                <input
                  type="text"
                  value={config.sms.senderMaskName}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      sms: { ...config.sms, senderMaskName: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {AUTOMATION_TRIGGER_META.slice(0, 4).map((ev) => (
                <div
                  key={ev.key}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      {lang === 'bn' ? ev.labelBn : ev.labelEn}
                    </span>
                    <input
                      type="checkbox"
                      checked={!!config.sms.triggers[ev.key]}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          sms: {
                            ...config.sms,
                            triggers: {
                              ...config.sms.triggers,
                              [ev.key]: e.target.checked,
                            },
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#990000] rounded cursor-pointer"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={
                      lang === 'bn'
                        ? config.sms.templatesBn[ev.key]
                        : config.sms.templatesEn[ev.key]
                    }
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        sms: {
                          ...config.sms,
                          ...(lang === 'bn'
                            ? {
                                templatesBn: {
                                  ...config.sms.templatesBn,
                                  [ev.key]: e.target.value,
                                },
                              }
                            : {
                                templatesEn: {
                                  ...config.sms.templatesEn,
                                  [ev.key]: e.target.value,
                                },
                              }),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={savingConfig}
                className="px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#7F0000] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? 'SMS সেটিংস সেভ করুন' : 'Save SMS Alert Settings'}
              </button>
            </div>
          </div>

          {/* Recharge History & SMS Audit Log */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              {lang === 'bn'
                ? 'রিচার্জ হিস্ট্রি ও SMS অডিট লগ'
                : 'SMS Recharge History & Dispatch Logs'}
            </h3>

            {(automationState.smsRechargeHistory || []).length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'bn' ? 'সাম্প্রতিক রিচার্জসমূহ' : 'Recent Recharges'}
                </div>
                {automationState.smsRechargeHistory.slice(0, 4).map((rc) => (
                  <div
                    key={rc.id}
                    className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {rc.paymentMethod === 'BKASH'
                          ? lang === 'bn'
                            ? 'বিকাশ'
                            : 'bKash'
                          : lang === 'bn'
                          ? 'নগদ'
                          : 'Nagad'}{' '}
                        • {rc.senderPhone}
                      </div>
                      <div className="text-[11px] text-slate-500">{rc.createdAt}</div>
                    </div>
                    <span className="font-bold text-emerald-700 text-sm">
                      +৳{rc.amountBdt}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {lang === 'bn' ? 'SMS ডেলিভারি লগ' : 'Recent SMS Logs'}
              </div>
              {smsLogs.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500 text-center">
                  {lang === 'bn'
                    ? 'এখনো কোনো SMS লগ নেই। টেস্ট SMS পাঠিয়ে চেক করুন।'
                    : 'No SMS logs recorded yet.'}
                </div>
              ) : (
                smsLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{log.recipient}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                    <p className="text-slate-600 line-clamp-2">{log.messagePreview}</p>
                    <div className="text-[10px] text-slate-400">{log.createdAt}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 5: MESSAGES TAB (100% PIXEL-ACCURATE SCREENSHOT 54 CLONE)
  // ==========================================================================
  if (activeSubTab === 'messages') {
    return (
      <div className="space-y-6">
        {/* Sub-navigation bar */}
        <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200/80">
          {subNavPills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activeSubTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onSelectSubTab(pill.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : pill.accent}`} />
                <span>{lang === 'bn' ? pill.labelBn : pill.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* ====================================================================
            100% PIXEL-PERFECT CLONE OF SCREENSHOT 54 (Messages)
        ==================================================================== */}
        <div className="space-y-5">
          {/* Top Bar: Left "Messages", Right "Search messages..." */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h1 className="text-[22px] font-bold text-[#0F172A] tracking-tight">
              {lang === 'bn' ? 'Messages (মেসেজ)' : 'Messages'}
            </h1>

            <div className="flex items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  placeholder={lang === 'bn' ? 'Search messages...' : 'Search messages...'}
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1B365D]"
                />
              </div>

              <button
                type="button"
                onClick={() => setNewMsgOpen(!newMsgOpen)}
                className="px-3.5 py-2 rounded-lg bg-[#1B365D] hover:bg-[#152a4a] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'নতুন মেসেজ' : 'New Message'}</span>
              </button>
            </div>
          </div>

          {newMsgOpen && (
            <form
              onSubmit={handleAddMessage}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'কাস্টমারের নাম *' : 'Customer Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newMsgName}
                  onChange={(e) => setNewMsgName(e.target.value)}
                  placeholder="e.g. Shajidur Rahman"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'মোবাইল নাম্বার *' : 'Phone Number *'}
                </label>
                <input
                  type="text"
                  required
                  value={newMsgNumber}
                  onChange={(e) => setNewMsgNumber(e.target.value)}
                  placeholder="018XXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'মেসেজ *' : 'Message *'}
                </label>
                <input
                  type="text"
                  required
                  value={newMsgText}
                  onChange={(e) => setNewMsgText(e.target.value)}
                  placeholder={
                    lang === 'bn' ? 'কাস্টমারের মেসেজ লিখুন...' : 'Enter customer inquiry...'
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-lg bg-[#1B365D] text-white font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'যুক্ত করুন' : 'Add'}
                </button>
                <button
                  type="button"
                  onClick={() => setNewMsgOpen(false)}
                  className="py-2 px-3 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
              </div>
            </form>
          )}

          {/* Table Card with Dark Navy Header (#1B365D) matching Screenshot 54 */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1B365D] text-white text-[13px] font-bold">
                    <th className="py-3.5 px-5 w-16">Sl.</th>
                    <th className="py-3.5 px-5 w-56">Name</th>
                    <th className="py-3.5 px-5 w-44">Number</th>
                    <th className="py-3.5 px-5">Message</th>
                    <th className="py-3.5 px-5 w-48">Created At</th>
                    <th className="py-3.5 px-5 w-32 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
                  {filteredMessages.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        {lang === 'bn' ? 'কোনো মেসেজ পাওয়া যায়নি।' : 'No messages found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredMessages.map((msg, index) => (
                      <tr
                        key={msg.id}
                        className="hover:bg-slate-50/70 transition-colors align-middle"
                      >
                        <td className="py-4 px-5 text-slate-600 font-medium">{index + 1}</td>
                        <td className="py-4 px-5 font-medium text-slate-800">{msg.name}</td>
                        <td className="py-4 px-5 text-slate-600 font-mono text-xs">
                          {msg.number}
                        </td>
                        <td className="py-4 px-5 text-slate-700 whitespace-pre-line leading-relaxed">
                          {msg.message}
                        </td>
                        <td className="py-4 px-5 text-slate-500 text-xs">{msg.createdAt}</td>
                        <td className="py-4 px-5 text-center">
                          <button
                            type="button"
                            disabled={deletingMsgId === msg.id}
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-100/80 hover:bg-rose-200/80 text-rose-600 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 1: WHATSAPP AUTOMATION (PER-RESELLER API + TEMPLATES + AUDIT LOG)
  // ==========================================================================
  if (activeSubTab === 'whatsappAutomation') {
    const waLogs = (automationState.auditLogs || []).filter((l) => l.channel === 'whatsapp');

    return (
      <div className="space-y-6">
        {/* Sub-navigation bar */}
        <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200/80">
          {subNavPills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activeSubTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onSelectSubTab(pill.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : pill.accent}`} />
                <span>{lang === 'bn' ? pill.labelBn : pill.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Header Banner */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'হোয়াটসঅ্যাপ অটোমেশন ও এপিআই কানেকশন'
                    : 'WhatsApp Automation & Independent API Gateway'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {config.whatsapp.enabled
                    ? lang === 'bn'
                      ? 'সক্রিয় (Connected)'
                      : 'Active'
                    : lang === 'bn'
                    ? 'নিষ্ক্রিয়'
                    : 'Paused'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'প্রত্যেক রিসেলার তাদের নিজস্ব হোয়াটসঅ্যাপ এপিআই (Meta Cloud API / UltraMsg / GreenAPI) কানেক্ট করতে পারবেন এবং সম্পূর্ণ অডিট লগ দেখতে পারবেন।'
                  : 'Connect your own independent WhatsApp Business API credentials, customize order/delivery templates, and inspect your real-time WhatsApp Audit Log.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTriggerTestAlert('whatsapp')}
              disabled={testingChannel === 'whatsapp'}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {testingChannel === 'whatsapp'
                  ? lang === 'bn'
                    ? 'পাঠানো হচ্ছে...'
                    : 'Sending...'
                  : lang === 'bn'
                  ? 'টেস্ট হোয়াটসঅ্যাপ এলার্ট পাঠান'
                  : 'Send Test WhatsApp Alert'}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 5 Cols: Per-Reseller WhatsApp API Connection Form */}
          <form
            onSubmit={handleSaveConfig}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'হোয়াটসঅ্যাপ এপিআই কানেকশন (Per-Reseller API)'
                    : 'WhatsApp API Credentials'}
                </h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.whatsapp.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      whatsapp: { ...config.whatsapp, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                />
                <span>{lang === 'bn' ? 'অটোমেশন চালু' : 'Enable'}</span>
              </label>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'গেটওয়ে প্রোভাইডার (API Provider)' : 'WhatsApp Gateway Provider'}
                </label>
                <select
                  value={config.whatsapp.providerType}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      whatsapp: {
                        ...config.whatsapp,
                        providerType: e.target.value as any,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800"
                >
                  <option value="META_CLOUD_API">
                    Meta Official WhatsApp Cloud API (Graph v19.0)
                  </option>
                  <option value="ULTRAMSG_GREENAPI">
                    UltraMsg / GreenAPI / WaGateway Instance
                  </option>
                  <option value="CUSTOM_WEBHOOK">Custom WhatsApp Webhook Endpoint</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'এপিআই এন্ডপয়েন্ট URL *' : 'API Endpoint URL *'}
                </label>
                <input
                  type="text"
                  value={config.whatsapp.apiEndpoint}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      whatsapp: { ...config.whatsapp, apiEndpoint: e.target.value },
                    })
                  }
                  placeholder="https://graph.facebook.com/v19.0/PHONE_ID/messages"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'ইনস্ট্যান্স আইডি / Phone ID *'
                      : 'Instance ID / Phone ID *'}
                  </label>
                  <input
                    type="text"
                    value={config.whatsapp.instanceId}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: { ...config.whatsapp, instanceId: e.target.value },
                      })
                    }
                    placeholder="WA-INST-BD-8821"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'এপিআই টোকেন / Access Key *' : 'API Access Token *'}
                  </label>
                  <input
                    type="password"
                    value={config.whatsapp.accessToken}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: { ...config.whatsapp, accessToken: e.target.value },
                      })
                    }
                    placeholder="EAAGm0PX4ZCpsBA..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'কানেক্টেড হোয়াটসঅ্যাপ নাম্বার'
                      : 'Sender WhatsApp Number'}
                  </label>
                  <input
                    type="text"
                    value={config.whatsapp.senderPhone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: { ...config.whatsapp, senderPhone: e.target.value },
                      })
                    }
                    placeholder="01711000000"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'রিসেলার এলার্ট রিসিভার নাম্বার'
                      : 'Reseller Alert Number'}
                  </label>
                  <input
                    type="text"
                    value={config.whatsapp.adminAlertPhone}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: { ...config.whatsapp, adminAlertPhone: e.target.value },
                      })
                    }
                    placeholder="01883746523"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                <label className="flex items-center gap-2 font-semibold text-emerald-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.whatsapp.sendToCustomer}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: { ...config.whatsapp, sendToCustomer: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>
                    {lang === 'bn'
                      ? 'কাস্টমারের নাম্বারেও অর্ডার ও ডেলিভারি এলার্ট পাঠান'
                      : 'Send Order & Delivery Alerts to Customer WhatsApp'}
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs cursor-pointer"
            >
              {savingConfig
                ? lang === 'bn'
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                ? 'হোয়াটসঅ্যাপ এপিআই কানেক্ট ও সেভ করুন'
                : 'Connect & Save WhatsApp API'}
            </button>
          </form>

          {/* Right 7 Cols: Per-Event Triggers & Customizable Message Templates */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'অর্ডার ও ডেলিভারি এলার্ট টেমপ্লেট (বাংলা ও English)'
                    : 'Order & Delivery Event Triggers & Templates'}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'bn'
                    ? 'ভ্যারিয়েবলসমূহ: {orderNumber}, {customerName}, {customerPhone}, {totalAmount}, {storeName}'
                    : 'Supported Variables: {orderNumber}, {customerName}, {customerPhone}, {totalAmount}, {storeName}'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'টেমপ্লেট সেভ করুন' : 'Save Templates'}
              </button>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {AUTOMATION_TRIGGER_META.map((ev) => (
                <div
                  key={ev.key}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        {lang === 'bn' ? ev.labelBn : ev.labelEn}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {lang === 'bn' ? ev.descBn : ev.descEn}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!config.whatsapp.triggers[ev.key]}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          whatsapp: {
                            ...config.whatsapp,
                            triggers: {
                              ...config.whatsapp.triggers,
                              [ev.key]: e.target.checked,
                            },
                          },
                        })
                      }
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={
                      lang === 'bn'
                        ? config.whatsapp.templatesBn[ev.key]
                        : config.whatsapp.templatesEn[ev.key]
                    }
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsapp: {
                          ...config.whatsapp,
                          ...(lang === 'bn'
                            ? {
                                templatesBn: {
                                  ...config.whatsapp.templatesBn,
                                  [ev.key]: e.target.value,
                                },
                              }
                            : {
                                templatesEn: {
                                  ...config.whatsapp.templatesEn,
                                  [ev.key]: e.target.value,
                                },
                              }),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dedicated WhatsApp Audit Log Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-emerald-600" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'হোয়াটসঅ্যাপ অডিট লগ (WhatsApp Audit Log)'
                    : 'WhatsApp API Delivery Audit Log'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'আপনার স্টোর ও মার্কেটপ্লেসের প্রতিটি অর্ডারের জন্য প্রেরিত হোয়াটসঅ্যাপ মেসেজের রিয়েল-টাইম অডিট রেকর্ড।'
                    : 'Complete per-reseller audit trail of all outbound WhatsApp order and delivery notifications.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedTestEvent}
                onChange={(e) =>
                  setSelectedTestEvent(e.target.value as AutomationEventTriggerKey)
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
              >
                {AUTOMATION_TRIGGER_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {lang === 'bn' ? m.labelBn : m.labelEn}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleTriggerTestAlert('whatsapp')}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'ইভেন্ট টেস্ট করুন' : 'Test Event'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-white font-semibold">
                  <th className="py-3 px-4">{lang === 'bn' ? 'ইভেন্ট' : 'Event Trigger'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'প্রাপক (Recipient)' : 'Recipient'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'মেসেজ প্রিভিউ' : 'Message Sent'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'এপিআই রেসপন্স' : 'API Gateway Status'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'সময়' : 'Timestamp'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {waLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {log.eventType}
                      {log.orderNumber && (
                        <div className="text-[10px] text-emerald-700 font-normal">
                          #{log.orderNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{log.recipient}</td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-md">{log.messagePreview}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        {log.status}
                      </span>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {log.providerResponse}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {log.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: TELEGRAM BOT (INSTRUCTIONS + BOT TOKEN / CHAT ID + TEMPLATES)
  // ==========================================================================
  if (activeSubTab === 'telegramBot') {
    const tgLogs = (automationState.auditLogs || []).filter((l) => l.channel === 'telegram');

    const botInstructions = [
      {
        numBn: '১',
        numEn: '1',
        titleBn: 'Telegram-এ @BotFather ওপেন করুন',
        titleEn: 'Open @BotFather on Telegram',
        descBn:
          'আপনার টেলিগ্রাম অ্যাপ থেকে ভেরিফাইড @BotFather সার্চ করে Start ক্লিক করুন এবং /newbot লিখে মেসেজ দিন।',
        descEn:
          'Search for the verified @BotFather account in Telegram, press Start, and send the command /newbot.',
      },
      {
        numBn: '২',
        numEn: '2',
        titleBn: 'বটের নাম ও ইউজারনেম দিয়ে Bot Token নিন',
        titleEn: 'Set Bot Name & Copy HTTP API Token',
        descBn:
          'আপনার স্টোরের নামে বটের নাম দিন (যেমন: MyStoreOrderBot)। এরপর BotFather আপনাকে একটি HTTP API Bot Token দেবে—সেটি কপি করুন।',
        descEn:
          'Choose a display name and a username ending in "bot". @BotFather will generate an HTTP API Token (e.g. 712345:AAH...). Copy it.',
      },
      {
        numBn: '৩',
        numEn: '3',
        titleBn: 'আপনার Chat ID বা গ্রুপ আইডি সংগ্রহ করুন',
        titleEn: 'Get Your Personal or Group Chat ID',
        descBn:
          'আপনার নতুন বটে গিয়ে Start চাপুন। এরপর টেলিগ্রামে @userinfobot অথবা @getidsbot-এ মেসেজ পাঠালে আপনার Numeric Chat ID (যেমন: 582910384) পেয়ে যাবেন।',
        descEn:
          'Send "Hi" to your new bot first. Then message @userinfobot or @getidsbot on Telegram to get your numeric Chat ID (or negative Group ID).',
      },
      {
        numBn: '৪',
        numEn: '4',
        titleBn: 'নিচের বক্সে বসিয়ে কানেক্ট ও টেস্ট করুন',
        titleEn: 'Paste Credentials Below & Test Live Alert',
        descBn:
          'নিচের ঘরে Bot Token এবং Chat ID বসিয়ে সেভ করুন। এরপর "টেস্ট টেলিগ্রাম এলার্ট" বাটনে ক্লিক করলেই আপনার টেলিগ্রামে সাথে সাথে মেসেজ চলে যাবে!',
        descEn:
          'Paste your Bot Token and Chat ID in the form below, save, and click "Send Test Telegram Alert" to verify live delivery.',
      },
    ];

    return (
      <div className="space-y-6">
        {/* Sub-navigation bar */}
        <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200/80">
          {subNavPills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activeSubTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onSelectSubTab(pill.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : pill.accent}`} />
                <span>{lang === 'bn' ? pill.labelBn : pill.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'টেলিগ্রাম বট অটোমেশন (Telegram Bot Alert)'
                    : 'Telegram Bot Order & Delivery Automation'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                  @BotFather API
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'bn'
                  ? 'আপনার নিজস্ব টেলিগ্রাম বটের মাধ্যমে স্টোর ও মার্কেটপ্লেসের প্রতিটি নতুন অর্ডার এবং ডেলিভারি এলার্ট তাৎক্ষণিকভাবে পান।'
                  : 'Connect your own Telegram Bot via @BotFather to receive real-time order creation, dispatch, and delivery notifications.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleTriggerTestAlert('telegram')}
            disabled={testingChannel === 'telegram'}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {testingChannel === 'telegram'
                ? lang === 'bn'
                  ? 'পাঠানো হচ্ছে...'
                  : 'Sending...'
                : lang === 'bn'
                ? 'টেস্ট টেলিগ্রাম এলার্ট পাঠান'
                : 'Send Test Telegram Alert'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 6 Cols: Step-by-Step Instructions + Connection Form */}
          <div className="lg:col-span-6 space-y-6">
            {/* Step-by-Step Guide Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Info className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'কীভাবে টেলিগ্রাম বট তৈরি ও কানেক্ট করবেন? (ইনস্ট্রাকশন)'
                    : 'Step-by-Step Instructions: How to Connect Your Telegram Bot'}
                </h2>
              </div>

              <div className="space-y-3">
                {botInstructions.map((st, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {lang === 'bn' ? st.numBn : st.numEn}
                    </span>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold text-slate-900">
                        {lang === 'bn' ? st.titleBn : st.titleEn}
                      </div>
                      <p className="text-slate-600 leading-relaxed">
                        {lang === 'bn' ? st.descBn : st.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Connection Form */}
            <form
              onSubmit={handleSaveConfig}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'টেলিগ্রাম বট ক্রেডেনশিয়াল (Per-Reseller)'
                    : 'Telegram Bot Credentials'}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.telegram.enabled}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        telegram: { ...config.telegram, enabled: e.target.checked },
                      })
                    }
                    className="w-4 h-4 accent-sky-600 rounded"
                  />
                  <span>{lang === 'bn' ? 'সক্রিয়' : 'Enabled'}</span>
                </label>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? 'Telegram Bot Token (@BotFather থেকে প্রাপ্ত) *'
                      : 'Telegram HTTP API Bot Token *'}
                  </label>
                  <input
                    type="text"
                    value={config.telegram.botToken}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        telegram: { ...config.telegram, botToken: e.target.value },
                      })
                    }
                    placeholder="714928374:AAH8x9LmN2pQ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn'
                        ? 'Telegram Chat ID / Group ID *'
                        : 'Telegram Chat ID / Channel ID *'}
                    </label>
                    <input
                      type="text"
                      value={config.telegram.chatId}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          telegram: { ...config.telegram, chatId: e.target.value },
                        })
                      }
                      placeholder="e.g. 582910384 or -1001928374"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'বট ইউজারনেম (ঐচ্ছিক)' : 'Bot Username'}
                    </label>
                    <input
                      type="text"
                      value={config.telegram.botUsername}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          telegram: { ...config.telegram, botUsername: e.target.value },
                        })
                      }
                      placeholder="@MyStoreOrderAlertBot"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer"
              >
                {lang === 'bn'
                  ? 'টেলিগ্রাম বট কানেক্ট ও সেভ করুন'
                  : 'Connect & Save Telegram Bot'}
              </button>
            </form>
          </div>

          {/* Right 6 Cols: Telegram Event Triggers + Logs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'টেলিগ্রাম বট এলার্ট ইভেন্ট ও মেসেজ টেমপ্লেট'
                    : 'Telegram Bot Event Triggers & Message Templates'}
                </h2>
                <button
                  type="button"
                  onClick={() => handleSaveConfig()}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'সেভ করুন' : 'Save'}
                </button>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {AUTOMATION_TRIGGER_META.map((ev) => (
                  <div
                    key={ev.key}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        {lang === 'bn' ? ev.labelBn : ev.labelEn}
                      </span>
                      <input
                        type="checkbox"
                        checked={!!config.telegram.triggers[ev.key]}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            telegram: {
                              ...config.telegram,
                              triggers: {
                                ...config.telegram.triggers,
                                [ev.key]: e.target.checked,
                              },
                            },
                          })
                        }
                        className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={
                        lang === 'bn'
                          ? config.telegram.templatesBn[ev.key]
                          : config.telegram.templatesEn[ev.key]
                      }
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          telegram: {
                            ...config.telegram,
                            ...(lang === 'bn'
                              ? {
                                  templatesBn: {
                                    ...config.telegram.templatesBn,
                                    [ev.key]: e.target.value,
                                  },
                                }
                              : {
                                  templatesEn: {
                                    ...config.telegram.templatesEn,
                                    [ev.key]: e.target.value,
                                  },
                                }),
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Telegram Delivery Logs */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
                {lang === 'bn' ? 'টেলিগ্রাম এলার্ট লগ' : 'Recent Telegram Bot Logs'}
              </h3>
              {tgLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sky-800">
                      {log.eventType} • {log.recipient}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                      {log.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{log.messagePreview}</p>
                  <div className="text-[10px] text-slate-400">{log.createdAt}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 3: GMAIL ALERT (GMAIL APP PASSWORD OR GOOGLE APPS SCRIPT + TEMPLATES)
  // ==========================================================================
  const gmLogs = (automationState.auditLogs || []).filter((l) => l.channel === 'gmail');

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-slate-200/80">
        {subNavPills.map((pill) => {
          const Icon = pill.icon;
          const isActive = activeSubTab === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => onSelectSubTab(pill.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : pill.accent}`} />
              <span>{lang === 'bn' ? pill.labelBn : pill.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                {lang === 'bn'
                  ? 'জিমেইল এলার্ট অটোমেশন (Gmail App Password / Apps Script)'
                  : 'Gmail Order & Delivery Alert Automation'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                SMTP / Apps Script
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'bn'
                ? 'প্রত্যেক রিসেলার তাদের নিজস্ব Gmail App Password অথবা Google Apps Script ওয়েবহুক ব্যবহার করে অর্ডার ও ডেলিভারি ইমেইল এলার্ট চালু করতে পারবেন।'
                : 'Each reseller can connect their own Gmail account via 16-digit Google App Password or Google Apps Script Webhook.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleTriggerTestAlert('gmail')}
          disabled={testingChannel === 'gmail'}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer shrink-0"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>
            {testingChannel === 'gmail'
              ? lang === 'bn'
                ? 'পাঠানো হচ্ছে...'
                : 'Sending...'
              : lang === 'bn'
              ? 'টেস্ট জিমেইল এলার্ট পাঠান'
              : 'Send Test Gmail Alert'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Cols: Dual-Mode Connection (App Password vs Google Apps Script) */}
        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              {lang === 'bn'
                ? 'জিমেইল কানেকশন পদ্ধতি নির্বাচন করুন'
                : 'Select Gmail Connection Method'}
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.gmail.enabled}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    gmail: { ...config.gmail, enabled: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-rose-600 rounded"
              />
              <span>{lang === 'bn' ? 'চালু' : 'Enabled'}</span>
            </label>
          </div>

          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  gmail: { ...config.gmail, connectionMode: 'GMAIL_APP_PASSWORD' },
                })
              }
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                config.gmail.connectionMode === 'GMAIL_APP_PASSWORD'
                  ? 'border-rose-500 bg-rose-50/70 text-rose-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-rose-600" />
                <span>{lang === 'bn' ? '১. Gmail App Password' : '1. Gmail App Password'}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn' ? '১৬-ডিজিট গুগল অ্যাপ পাসওয়ার্ড' : '16-digit Google SMTP App Password'}
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  gmail: { ...config.gmail, connectionMode: 'APPS_SCRIPT_WEBHOOK' },
                })
              }
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                config.gmail.connectionMode === 'APPS_SCRIPT_WEBHOOK'
                  ? 'border-rose-500 bg-rose-50/70 text-rose-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-rose-600" />
                <span>{lang === 'bn' ? '২. Google Apps Script' : '2. Google Apps Script'}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn' ? 'ফ্রি ওয়েবহুক স্ক্রিপ্ট URL' : 'Serverless MailApp Webhook URL'}
              </div>
            </button>
          </div>

          {config.gmail.connectionMode === 'GMAIL_APP_PASSWORD' ? (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="font-bold text-slate-800">
                  {lang === 'bn'
                    ? 'কীভাবে Gmail App Password পাবেন?'
                    : 'How to Generate a Gmail App Password:'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {lang === 'bn'
                    ? '১. আপনার Google Account > Security অপশনে যান। ২. 2-Step Verification চালু করুন। ৩. সার্চ বারে "App Passwords" লিখে আপনার স্টোরের নামে একটি ১৬-অক্ষরের পাসওয়ার্ড তৈরি করে নিচে বসান।'
                    : '1. Go to Google Account > Security. 2. Enable 2-Step Verification. 3. Search for "App Passwords", create a new key, and paste the 16-character password below.'}
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'আপনার জিমেইল অ্যাড্রেস (Sender Gmail) *' : 'Sender Gmail Address *'}
                </label>
                <input
                  type="email"
                  value={config.gmail.gmailAddress}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      gmail: { ...config.gmail, gmailAddress: e.target.value },
                    })
                  }
                  placeholder="yourstore@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn'
                    ? '১৬-ডিজিট অ্যাপ পাসওয়ার্ড (App Password) *'
                    : '16-Digit Google App Password *'}
                </label>
                <input
                  type="password"
                  value={config.gmail.appPassword}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      gmail: { ...config.gmail, appPassword: e.target.value },
                    })
                  }
                  placeholder="abcd efgh ijkl mnop"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    {lang === 'bn'
                      ? 'Google Apps Script কোড (script.google.com-এ পেস্ট করুন):'
                      : 'Google Apps Script Snippet (Deploy as Web App):'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(APPS_SCRIPT_SNIPPET).catch(() => {});
                      setCopiedScript(true);
                      setTimeout(() => setCopiedScript(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedScript ? 'Copied' : 'Copy Code'}</span>
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                  {APPS_SCRIPT_SNIPPET}
                </pre>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn'
                    ? 'Google Apps Script Web App URL *'
                    : 'Deployed Google Apps Script Web App URL *'}
                </label>
                <input
                  type="text"
                  value={config.gmail.appsScriptWebhookUrl}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      gmail: { ...config.gmail, appsScriptWebhookUrl: e.target.value },
                    })
                  }
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
            </div>
          )}

          <div className="text-xs">
            <label className="block font-semibold text-slate-700 mb-1">
              {lang === 'bn'
                ? 'অর্ডার এলার্ট রিসিভার ইমেইল (যে ইমেইলে এলার্ট যাবে) *'
                : 'Alert Notification Recipient Email *'}
            </label>
            <input
              type="email"
              value={config.gmail.recipientEmail}
              onChange={(e) =>
                setConfig({
                  ...config,
                  gmail: { ...config.gmail, recipientEmail: e.target.value },
                })
              }
              placeholder="alerts.mystore@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
          >
            {lang === 'bn'
              ? 'জিমেইল এলার্ট সেটিংস সংরক্ষণ করুন'
              : 'Save Gmail Alert Configuration'}
          </button>
        </form>

        {/* Right 6 Cols: Email Templates & Audit Log */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                {lang === 'bn'
                  ? 'জিমেইল এলার্ট ইভেন্ট ও ইমেইল বডি টেমপ্লেট'
                  : 'Gmail Alert Triggers & Email Templates'}
              </h2>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'bn' ? 'সেভ করুন' : 'Save'}
              </button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {AUTOMATION_TRIGGER_META.map((ev) => (
                <div
                  key={ev.key}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      {lang === 'bn' ? ev.labelBn : ev.labelEn}
                    </span>
                    <input
                      type="checkbox"
                      checked={!!config.gmail.triggers[ev.key]}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          gmail: {
                            ...config.gmail,
                            triggers: {
                              ...config.gmail.triggers,
                              [ev.key]: e.target.checked,
                            },
                          },
                        })
                      }
                      className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={
                      lang === 'bn'
                        ? config.gmail.templatesBn[ev.key]
                        : config.gmail.templatesEn[ev.key]
                    }
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        gmail: {
                          ...config.gmail,
                          ...(lang === 'bn'
                            ? {
                                templatesBn: {
                                  ...config.gmail.templatesBn,
                                  [ev.key]: e.target.value,
                                },
                              }
                            : {
                                templatesEn: {
                                  ...config.gmail.templatesEn,
                                  [ev.key]: e.target.value,
                                },
                              }),
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Gmail Delivery Logs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5">
              {lang === 'bn' ? 'জিমেইল এলার্ট অডিট লগ' : 'Recent Gmail Alert Logs'}
            </h3>
            {gmLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-rose-800">
                    {log.eventType} • {log.recipient}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {log.status}
                  </span>
                </div>
                <p className="text-slate-600">{log.messagePreview}</p>
                <div className="text-[10px] text-slate-400">{log.createdAt}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
