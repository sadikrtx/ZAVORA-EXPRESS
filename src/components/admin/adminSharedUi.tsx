import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Copy, Inbox, X } from 'lucide-react';

export function shortId(raw: string | number | null | undefined, length = 8): string {
  const s = String(raw || '').trim();
  if (!s) return '—';
  if (s.length <= length + 2) return s;
  return `${s.slice(0, length)}…`;
}

export const AnimatedCounter: React.FC<{
  value: number;
  formatter?: (n: number) => string;
  durationMs?: number;
  className?: string;
}> = ({ value, formatter = (n) => Math.round(n).toLocaleString('en-IN'), durationMs = 650, className = '' }) => {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState<number>(() => target);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplay(target);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || target === 0) {
      setDisplay(target);
      return;
    }
    const startVal = 0;
    const startTs = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (target - startVal) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return <span className={`tabular-nums ${className}`}>{formatter(Math.round(display))}</span>;
};

export const GlassSparkline: React.FC<{
  values: number[];
  stroke?: string;
  fillId: string;
  className?: string;
}> = ({ values, stroke = '#34d399', fillId, className = '' }) => {
  const pts = values.length >= 2 ? values : [0, 0];
  const max = Math.max(...pts, 1);
  const min = Math.min(...pts, 0);
  const span = Math.max(max - min, 1);
  const w = 100;
  const h = 28;
  const coords = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - ((v - min) / span) * (h - 6) - 3;
    return [x, y] as const;
  });
  const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${w},${h} L0,${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={`w-full h-7 overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.38" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export function isTestRecord(...values: Array<string | null | undefined>): boolean {
  return values.some((v) => /\bTEST\b|^tmp_/i.test(String(v || '')));
}

export function normalizeRoleKey(role: string | null | undefined): string {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'seller') return 'seller';
  if (r === 'reseller') return 'reseller';
  if (r === 'customer' || r === 'user' || r === 'buyer') return 'customer';
  if (
    r === 'admin' ||
    r === 'super_admin' ||
    r === 'superadmin' ||
    r === 'administrator' ||
    r === 'manager' ||
    r === 'moderator' ||
    r === 'customer_support' ||
    r === 'finance_viewer' ||
    r === 'read_only_auditor'
  ) {
    return 'admin';
  }
  return r || 'customer';
}

export function getHumanRoleLabelBn(role: string | null | undefined): string {
  const r = String(role || '').trim().toUpperCase();
  switch (r) {
    case 'SELLER':
      return 'সেলার';
    case 'RESELLER':
      return 'রিসেলার';
    case 'CUSTOMER':
    case 'USER':
    case 'BUYER':
      return 'কাস্টমার';
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return 'সুপার অ্যাডমিন';
    case 'ADMINISTRATOR':
      return 'অ্যাডমিনিস্ট্রেটর';
    case 'MANAGER':
      return 'ম্যানেজার';
    case 'MODERATOR':
      return 'মডারেটর';
    case 'CUSTOMER_SUPPORT':
      return 'সাপোর্ট টিম';
    case 'FINANCE_VIEWER':
      return 'ফাইন্যান্স ভিউয়ার';
    case 'READ_ONLY_AUDITOR':
      return 'অডিটর';
    default:
      return 'সদস্য';
  }
}

export function getHumanAccountStatusBn(status: string | null | undefined): string {
  switch (String(status || '').toUpperCase()) {
    case 'APPROVED':
    case 'ACTIVE':
      return 'অনুমোদিত';
    case 'PENDING':
      return 'অপেক্ষমাণ';
    case 'INFO_REQUESTED':
      return 'তথ্য প্রয়োজন';
    case 'REJECTED':
      return 'বাতিল';
    case 'SUSPENDED':
      return 'স্থগিত';
    case 'DISABLED':
      return 'নিষ্ক্রিয়';
    case 'BLOCKED':
      return 'ব্লকড';
    default:
      return 'অজানা';
  }
}

export function getAccountStatusClasses(status: string | null | undefined): string {
  switch (String(status || '').toUpperCase()) {
    case 'APPROVED':
    case 'ACTIVE':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'PENDING':
    case 'INFO_REQUESTED':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'REJECTED':
    case 'SUSPENDED':
    case 'DISABLED':
    case 'BLOCKED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getHumanStoreStatusBn(status: string | null | undefined): string {
  switch (String(status || '').toUpperCase()) {
    case 'PUBLISHED':
    case 'ACTIVE':
      return 'প্রকাশিত';
    case 'DRAFT':
      return 'খসড়া';
    case 'SUSPENDED':
      return 'স্থগিত';
    case 'PENDING':
      return 'অপেক্ষমাণ';
    default:
      return 'অজানা';
  }
}

export function getHumanDomainDnsBn(status: string | null | undefined): {
  label: string;
  classes: string;
} {
  switch (String(status || '').toLowerCase()) {
    case 'configured':
    case 'verified':
    case 'active':
      return { label: 'সক্রিয়', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'error':
    case 'failed':
      return { label: 'ত্রুটি', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
    default:
      return { label: 'যাচাই বাকি', classes: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
}

export function getHumanAuditActionBn(action: string | null | undefined): string {
  const a = String(action || '').toUpperCase();
  if (a.includes('APPROVE_SELLER')) return 'সেলার আবেদন অনুমোদিত';
  if (a.includes('REJECT_SELLER')) return 'সেলার আবেদন বাতিল';
  if (a.includes('SUSPEND_SELLER')) return 'সেলার স্টোর স্থগিত';
  if (a.includes('REACTIVATE_SELLER')) return 'সেলার পুনরায় চালু';
  if (a.includes('APPROVE_RESELLER')) return 'রিসেলার আবেদন অনুমোদিত';
  if (a.includes('REJECT_RESELLER')) return 'রিসেলার আবেদন বাতিল';
  if (a.includes('SUSPEND_RESELLER')) return 'রিসেলার স্টোর স্থগিত';
  if (a.includes('REACTIVATE_RESELLER')) return 'রিসেলার পুনরায় চালু';
  if (a.includes('UPDATE_USER_ACCOUNT')) return 'অ্যাকাউন্ট তথ্য আপডেট';
  return 'স্ট্যাটাস পরিবর্তন';
}

export function downloadBanglaCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escape = (val: string | number | boolean | null | undefined) => {
    const s = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const CopyIdButton: React.FC<{ value: string; length?: number; title?: string }> = ({
  value,
  length = 8,
  title = 'আইডি কপি করুন',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`${title}: ${value}`}
      className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-300 hover:text-white bg-white/8 hover:bg-white/14 border border-white/10 px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
    >
      <span>{shortId(value, length)}</span>
      {copied ? (
        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
      ) : (
        <Copy className="w-3 h-3 text-slate-400 shrink-0" />
      )}
    </button>
  );
};

export const EmptyStateCard: React.FC<{
  icon?: React.FC<{ className?: string }>;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon = Inbox, title, description, actionLabel, onAction }) => (
  <div className="py-12 px-5 text-center flex flex-col items-center justify-center gap-3 zavora-glass-card">
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400/35 to-indigo-500/35 blur-xl"
      />
      <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-sky-500/15 to-indigo-500/25 border border-white/20 text-emerald-200 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
        <Icon className="w-6 h-6" />
      </div>
    </div>
    <p className="text-sm font-bold text-white mt-0.5">{title}</p>
    {description && <p className="text-xs text-slate-300 max-w-sm leading-relaxed">{description}</p>}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 h-9 px-4 rounded-xl zavora-btn-secondary text-xs font-semibold cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const PaginationBar: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}> = ({ page, totalPages, totalItems, pageSize, onPageChange }) => {
  if (totalItems <= pageSize && totalPages <= 1) return null;
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-t border-white/10 bg-white/4 text-xs text-slate-300">
      <span>
        দেখানো হচ্ছে <strong className="text-white tabular-nums">{start}–{end}</strong> (মোট{' '}
        <strong className="text-white tabular-nums">{totalItems}</strong>)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="h-8 px-2.5 rounded-lg zavora-btn-secondary disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 font-medium cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>পূর্ববর্তী</span>
        </button>
        <span className="px-2.5 font-semibold text-slate-100 tabular-nums">
          পৃষ্ঠা {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="h-8 px-2.5 rounded-lg zavora-btn-secondary disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 font-medium cursor-pointer"
        >
          <span>পরবর্তী</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  targetName: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary' | 'amber';
  showReason?: boolean;
  reasonRequired?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => Promise<void> | void;
}

export const ConfirmActionModal: React.FC<{
  state: ConfirmDialogState | null;
  onClose: () => void;
}> = ({ state, onClose }) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (state?.open) {
      setReason('');
      setErr(null);
      setSubmitting(false);
    }
  }, [state]);

  useEffect(() => {
    if (!state?.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state?.open, submitting, onClose]);

  if (!state?.open) return null;

  const toneBtn =
    state.tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : state.tone === 'amber'
        ? 'bg-amber-600 hover:bg-amber-700 text-white'
        : 'bg-slate-900 hover:bg-slate-800 text-white';

  const toneIcon =
    state.tone === 'danger'
      ? 'bg-rose-50 text-rose-600 border-rose-200'
      : state.tone === 'amber'
        ? 'bg-amber-50 text-amber-600 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.showReason && state.reasonRequired && !reason.trim()) {
      setErr('অনুগ্রহ করে কারণ উল্লেখ করুন।');
      return;
    }
    setSubmitting(true);
    setErr(null);
    try {
      await state.onConfirm(reason.trim());
      onClose();
    } catch (error: any) {
      setErr(error?.message || 'কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => !submitting && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md zavora-glass-card overflow-hidden zavora-admin-tab-enter"
      >
        <div className="p-5 border-b border-white/12 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${toneIcon}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{state.title}</h3>
              <p className="text-xs font-semibold text-slate-300 mt-0.5">{state.targetName}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{state.description}</p>

          {state.showReason && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-100">
                {state.reasonLabel || 'কারণ / মন্তব্য'}
                {state.reasonRequired ? <span className="text-rose-400 ml-0.5">*</span> : ' (ঐচ্ছিক)'}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={state.reasonPlaceholder || 'সিদ্ধান্তের সংক্ষিপ্ত কারণ লিখুন...'}
                className="w-full px-3 py-2 rounded-xl border border-white/15 bg-slate-950/60 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400/70 resize-none"
              />
            </div>
          )}

          {err && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 font-medium">
              {err}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-white/4 border-t border-white/10 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-9 px-4 rounded-xl zavora-btn-secondary text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60 transition-all ${toneBtn}`}
          >
            {submitting ? 'সম্পন্ন হচ্ছে...' : state.confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
