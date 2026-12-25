import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Search,
  Shield,
  Trash2,
  UserCog,
  UserPlus,
} from 'lucide-react';
import {
  ADMIN_RBAC_MODULES,
  AdminRbacRoleConfigMap,
  DEFAULT_ROLE_FEATURE_PERMISSIONS,
  StaffRole,
  normalizeAppRole,
} from '../../utils/businessRules';
import { formatBnDate } from './adminNavConfig';
import {
  ConfirmActionModal,
  ConfirmDialogState,
  EmptyStateCard,
  getAccountStatusClasses,
  getHumanAccountStatusBn,
  getHumanRoleLabelBn,
} from './adminSharedUi';

interface AdminStaffRebuildViewProps {
  token: string;
  currentAdmin: { uid: string; email: string; fullName: string; role: string };
  users: any[];
  adminRbacConfig?: AdminRbacRoleConfigMap;
  onRefreshConsole: (silent?: boolean) => Promise<void> | void;
  onFeedback?: (type: 'success' | 'error', text: string) => void;
  onUpdateUserAccount: (
    uid: string,
    payload: { accountStatus?: string; role?: string }
  ) => Promise<void>;
}

interface PendingInvite {
  uid: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

const ASSIGNABLE_ROLES: StaffRole[] = [
  'ADMINISTRATOR',
  'MANAGER',
  'MODERATOR',
  'EMPLOYEE',
  'CUSTOMER_SUPPORT',
  'FINANCE_VIEWER',
  'READ_ONLY_AUDITOR',
];

export const AdminStaffRebuildView: React.FC<AdminStaffRebuildViewProps> = ({
  token,
  currentAdmin,
  users,
  adminRbacConfig,
  onRefreshConsole,
  onFeedback,
  onUpdateUserAccount,
}) => {
  const [subTab, setSubTab] = useState<'LIST' | 'INVITE' | 'MATRIX'>('LIST');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Invite form (NO password field — admin never sets another's password!)
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('CUSTOMER_SUPPORT');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);

  // Matrix state
  const [matrixRole, setMatrixRole] = useState<StaffRole>('CUSTOMER_SUPPORT');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixSelection, setMatrixSelection] = useState<string[]>([]);
  const [matrixSaving, setMatrixSaving] = useState(false);

  // Staff list search
  const [staffSearch, setStaffSearch] = useState('');

  const notify = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    onFeedback?.(type, text);
  };

  // Single authoritative count of staff accounts
  const staffAccounts = useMemo(
    () => (users || []).filter((u) => normalizeAppRole(u.role) === 'admin'),
    [users]
  );

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffAccounts;
    return staffAccounts.filter(
      (u) =>
        String(u.fullName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        getHumanRoleLabelBn(u.role).toLowerCase().includes(q)
    );
  }, [staffAccounts, staffSearch]);

  const loadInvites = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/staff/invites', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(json.invites)) {
        setPendingInvites(json.invites.filter((i: PendingInvite) => i.status === 'PENDING'));
      }
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    loadInvites();
  }, [loadInvites]);

  useEffect(() => {
    const saved =
      adminRbacConfig?.rolePermissions?.[matrixRole] ||
      DEFAULT_ROLE_FEATURE_PERMISSIONS[matrixRole] ||
      [];
    setMatrixSelection(Array.from(new Set(saved)));
  }, [matrixRole, adminRbacConfig]);

  const filteredModules = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    if (!q) return ADMIN_RBAC_MODULES;
    return ADMIN_RBAC_MODULES.map((mod) => ({
      ...mod,
      features: mod.features.filter(
        (f) =>
          f.labelBn.toLowerCase().includes(q) ||
          mod.labelBn.toLowerCase().includes(q) ||
          f.labelEn.toLowerCase().includes(q)
      ),
    })).filter((mod) => mod.features.length > 0);
  }, [matrixSearch]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteBusy(true);
    setGeneratedInviteUrl(null);
    try {
      const res = await fetch('/api/admin/staff/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: inviteName.trim(),
          email: inviteEmail.trim(),
          phone: invitePhone.trim(),
          role: inviteRole,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || 'ইনভাইট পাঠানো যায়নি।');
        return;
      }
      const fullUrl = `${window.location.origin}${json.invitePath}`;
      setGeneratedInviteUrl(fullUrl);
      setInviteName('');
      setInviteEmail('');
      setInvitePhone('');
      notify('success', 'এককালীন ইনভাইট লিংক তৈরি হয়েছে। স্টাফ নিজেই নিজের পাসওয়ার্ড সেট করবেন।');
      await Promise.all([loadInvites(), onRefreshConsole(true)]);
    } catch {
      notify('error', 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRevokeInvite = async (inv: PendingInvite) => {
    const res = await fetch(`/api/admin/staff/invites/${inv.uid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      notify('error', 'ইনভাইট বাতিল করা যায়নি।');
      return;
    }
    notify('success', `${inv.email}-এর ইনভাইট বাতিল করা হয়েছে।`);
    await Promise.all([loadInvites(), onRefreshConsole(true)]);
  };

  const handleSaveMatrix = async () => {
    setMatrixSaving(true);
    try {
      const res = await fetch('/api/admin/rbac/roles', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role: matrixRole,
          featurePermissions: matrixSelection,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify('error', json?.error || 'পারমিশন ম্যাট্রিক্স সংরক্ষণ করা যায়নি।');
        return;
      }
      notify('success', `${getHumanRoleLabelBn(matrixRole)} ভূমিকার পারমিশন সংরক্ষণ হয়েছে।`);
      await onRefreshConsole(true);
    } finally {
      setMatrixSaving(false);
    }
  };

  const matrixSet = useMemo(() => new Set(matrixSelection), [matrixSelection]);

  return (
    <div className="space-y-4">
      {/* Header — One single consistent staff count */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserCog className="w-5 h-5 text-[#990000]" />
            স্টাফ ও ভূমিকা
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            সাপোর্ট, ফাইন্যান্স, অডিটরসহ সব স্টাফ ভূমিকা ইমেইল ইনভাইট ও গ্রুপভিত্তিক পারমিশনে পরিচালনা করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 inline-flex items-center font-semibold text-slate-700">
            মোট স্টাফ: <strong className="ml-1 text-slate-900">{staffAccounts.length}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSubTab('INVITE')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            ইমেইলে ইনভাইট করুন
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center gap-2 ${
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

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'LIST', label: `স্টাফ তালিকা (${staffAccounts.length})` },
            { id: 'INVITE', label: `ইমেইল ইনভাইট (${pendingInvites.length} অপেক্ষমাণ)` },
            { id: 'MATRIX', label: 'পারমিশন ম্যাট্রিক্স' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              subTab === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'LIST' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <div className="relative max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="নাম, ইমেইল বা ভূমিকা খুঁজুন"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          {filteredStaff.length === 0 ? (
            <div className="p-6">
              <EmptyStateCard title="কোনো স্টাফ পাওয়া যায়নি" description="আপনার সার্চের সাথে কোনো স্টাফ মেলেনি।" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredStaff.map((st) => {
                const isSelf = st.uid === currentAdmin.uid;
                const isActive = st.accountStatus === 'APPROVED';
                return (
                  <div
                    key={st.uid}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{st.fullName || st.email}</span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                            আপনি
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                          {getHumanRoleLabelBn(st.role)}
                        </span>
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${getAccountStatusClasses(st.accountStatus)}`}>
                          {getHumanAccountStatusBn(st.accountStatus)}
                        </span>
                      </div>
                      <div className="text-slate-500">{st.email}</div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isSelf}
                        title={isSelf ? 'আপনি নিজের অ্যাকাউন্ট স্থগিত করতে পারবেন না' : undefined}
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            title: isActive ? 'স্টাফ অ্যাকাউন্ট স্থগিত করুন' : 'স্টাফ অ্যাকাউন্ট সক্রিয় করুন',
                            targetName: `${st.fullName || st.email} (${st.email})`,
                            description: isActive
                              ? 'স্থগিত করলে এই স্টাফ অ্যাডমিন প্যানেলে লগইন করতে পারবেন না।'
                              : 'সক্রিয় করলে এই স্টাফ আবার নির্ধারিত ভূমিকায় কাজ করতে পারবেন।',
                            confirmLabel: isActive ? 'স্থগিত করুন' : 'সক্রিয় করুন',
                            tone: isActive ? 'danger' : 'primary',
                            onConfirm: async () =>
                              onUpdateUserAccount(st.uid, {
                                accountStatus: isActive ? 'SUSPENDED' : 'APPROVED',
                              }),
                          })
                        }
                        className={`h-8 px-3 rounded-lg text-xs font-semibold border ${
                          isSelf
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            : isActive
                            ? 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer'
                            : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer'
                        }`}
                      >
                        {isSelf ? 'নিজের অ্যাকাউন্ট সুরক্ষিত' : isActive ? 'স্থগিত করুন' : 'সক্রিয় করুন'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'INVITE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form
            onSubmit={handleSendInvite}
            className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#990000]" />
              <h3 className="text-sm font-bold text-slate-900">নতুন স্টাফকে ইমেইল ইনভাইট পাঠান</h3>
            </div>
            <p className="text-xs text-slate-500">
              নিরাপত্তার জন্য অ্যাডমিন কখনোই অন্যের পাসওয়ার্ড সেট করবেন না। ইনভাইট লিংক থেকে স্টাফ নিজেই পাসওয়ার্ড তৈরি করবেন।
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">পূর্ণ নাম</label>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="উদাহরণ: নুসরাত জাহান"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">ইমেইল ঠিকানা</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="staff@yourdomain.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">মোবাইল (ঐচ্ছিক)</label>
                <input
                  type="tel"
                  value={invitePhone}
                  onChange={(e) => setInvitePhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">ভূমিকা</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StaffRole)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {getHumanRoleLabelBn(r)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={inviteBusy}
              className="h-9 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {inviteBusy ? 'তৈরি হচ্ছে...' : 'ইনভাইট লিংক তৈরি করুন'}
            </button>

            {generatedInviteUrl && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 space-y-2 text-xs">
                <div className="font-semibold text-emerald-900">এককালীন ইনভাইট লিংক প্রস্তুত (৪৮ ঘণ্টা মেয়াদ):</div>
                <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded px-2.5 py-1.5">
                  <code className="font-mono text-[11px] text-slate-800 break-all flex-1">{generatedInviteUrl}</code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedInviteUrl).catch(() => {});
                      setCopiedLink(true);
                      window.setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 shrink-0 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">অপেক্ষমাণ ইনভাইটসমূহ</h3>
            {pendingInvites.length === 0 ? (
              <EmptyStateCard title="কোনো অপেক্ষমাণ ইনভাইট নেই" description="নতুন স্টাফকে ইনভাইট পাঠালে এখানে তালিকা দেখা যাবে।" />
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {pendingInvites.map((inv) => (
                  <div key={inv.uid} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{inv.fullName}</div>
                      <div className="text-[11px] text-slate-500">
                        {inv.email} · {getHumanRoleLabelBn(inv.role)} · মেয়াদ: {formatBnDate(inv.expiresAt)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          title: 'ইনভাইট বাতিল করুন',
                          targetName: inv.email,
                          description: 'বাতিল করলে এই লিংক দিয়ে আর অ্যাকাউন্ট সক্রিয় করা যাবে না।',
                          confirmLabel: 'বাতিল করুন',
                          tone: 'danger',
                          onConfirm: async () => handleRevokeInvite(inv),
                        })
                      }
                      className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'MATRIX' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#990000]" />
                <label className="text-xs font-semibold text-slate-700">ভূমিকা:</label>
                <select
                  value={matrixRole}
                  onChange={(e) => setMatrixRole(e.target.value as StaffRole)}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {getHumanRoleLabelBn(r)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={matrixSearch}
                  onChange={(e) => setMatrixSearch(e.target.value)}
                  placeholder="পারমিশন খুঁজুন..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={matrixSaving}
              onClick={handleSaveMatrix}
              className="h-9 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
            >
              {matrixSaving ? 'সংরক্ষণ হচ্ছে...' : 'পারমিশন সংরক্ষণ করুন'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredModules.map((mod) => {
              const allIds = mod.features.map((f) => f.id);
              const checkedCount = allIds.filter((id) => matrixSet.has(id)).length;
              return (
                <div key={mod.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <h4 className="text-xs font-bold text-slate-900">{mod.labelBn}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        const next = new Set(matrixSet);
                        const allOn = checkedCount === allIds.length;
                        for (const id of allIds) {
                          if (allOn) next.delete(id);
                          else next.add(id);
                        }
                        setMatrixSelection(Array.from(next));
                      }}
                      className="text-[11px] font-semibold text-[#990000] hover:underline cursor-pointer"
                    >
                      {checkedCount === allIds.length ? 'সব বন্ধ' : 'সব চালু'} ({checkedCount}/{allIds.length})
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {mod.features.map((feat) => {
                      const on = matrixSet.has(feat.id);
                      return (
                        <label
                          key={feat.id}
                          className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:text-slate-900"
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => {
                              const next = new Set(matrixSet);
                              if (on) next.delete(feat.id);
                              else next.add(feat.id);
                              setMatrixSelection(Array.from(next));
                            }}
                            className="rounded border-slate-300 text-[#990000]"
                          />
                          <span>{feat.labelBn}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
