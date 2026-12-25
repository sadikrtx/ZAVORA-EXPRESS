import React, { useMemo, useState } from 'react';
import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import {
  ALL_THEME_DESIGN_MODULES,
  ThemeDesignModuleKey,
  ThemeDesignPermissionPolicy,
  resolveResellerThemeDesignPermissions,
} from '../../utils/businessRules';
import { ConfirmActionModal, ConfirmDialogState } from './adminSharedUi';

interface AdminThemePermissionsViewProps {
  policy: ThemeDesignPermissionPolicy;
  resellers: Array<{ uid: string; fullName?: string; shopName?: string; email?: string }>;
  selectedScopeUid: string;
  onChangeScopeUid: (uid: string) => void;
  saving: boolean;
  onToggleModule: (key: ThemeDesignModuleKey) => void;
  onSetAll: (enabled: boolean) => void;
}

const GROUP_META = [
  {
    sectionId: 'DESIGN_FOUNDATION' as const,
    titleBn: 'ডিজাইন ভিত্তি',
    descBn: 'স্টোরের মূল থিম, রঙ এবং ব্র্যান্ড পরিচয় সংক্রান্ত অনুমতি।',
    accent: 'border-l-[#990000]',
  },
  {
    sectionId: 'LAYOUT_NAVIGATION' as const,
    titleBn: 'লেআউট ও নেভিগেশন',
    descBn: 'হেডার, মেনু, হিরো ব্যানার এবং ক্রেতাদের চলাফেরার কাঠামো।',
    accent: 'border-l-slate-800',
  },
  {
    sectionId: 'CONTENT_ELEMENTS' as const,
    titleBn: 'কনটেন্ট ও উপাদান',
    descBn: 'হোমপেজের সেকশন, পণ্য কার্ড, ফুটার ও অতিরিক্ত ভিজ্যুয়াল অংশ।',
    accent: 'border-l-slate-500',
  },
];

export const AdminThemePermissionsView: React.FC<AdminThemePermissionsViewProps> = ({
  policy,
  resellers,
  selectedScopeUid,
  onChangeScopeUid,
  saving,
  onToggleModule,
  onSetAll,
}) => {
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const activeMap = useMemo(
    () => resolveResellerThemeDesignPermissions(policy, selectedScopeUid === 'GLOBAL' ? null : selectedScopeUid),
    [policy, selectedScopeUid]
  );

  const enabledCount = ALL_THEME_DESIGN_MODULES.filter((m) => Boolean(activeMap[m.key])).length;

  const selectedLabel =
    selectedScopeUid === 'GLOBAL'
      ? 'সব রিসেলারের ডিফল্ট'
      : resellers.find((r) => r.uid === selectedScopeUid)?.shopName ||
        resellers.find((r) => r.uid === selectedScopeUid)?.fullName ||
        'নির্বাচিত রিসেলার';

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#990000]" />
              থিম পারমিশন নিয়ম
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              রিসেলার ড্যাশবোর্ডের কোন কোন ডিজাইন মডিউল রিসেলাররা পরিবর্তন করতে পারবেন তা এখান থেকে চালু বা বন্ধ করুন। বর্তমানে{' '}
              <strong className="text-slate-800">{enabledCount}/{ALL_THEME_DESIGN_MODULES.length}টি</strong> চালু আছে।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                setConfirmState({
                  open: true,
                  title: 'সবগুলো পারমিশন চালু করুন',
                  targetName: selectedLabel,
                  description: `${selectedLabel}-এর জন্য সব ${ALL_THEME_DESIGN_MODULES.length}টি থিম ডিজাইন মডিউল সম্পাদনার অনুমতি চালু হবে।`,
                  confirmLabel: 'সব চালু করুন',
                  tone: 'primary',
                  onConfirm: async () => onSetAll(true),
                })
              }
              className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              সব চালু করুন
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                setConfirmState({
                  open: true,
                  title: 'সবগুলো পারমিশন বন্ধ করুন',
                  targetName: selectedLabel,
                  description: `${selectedLabel}-এর জন্য সব থিম ডিজাইন মডিউল লক হয়ে যাবে এবং তারা নিজে এডিট করতে পারবেন না।`,
                  confirmLabel: 'সব বন্ধ করুন',
                  tone: 'danger',
                  onConfirm: async () => onSetAll(false),
                })
              }
              className="h-9 px-3.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              সব বন্ধ করুন
            </button>
          </div>
        </div>

        <div className="max-w-sm">
          <label className="block text-xs font-semibold text-slate-700 mb-1">কোন রিসেলারের জন্য নিয়ম দেখছেন</label>
          <select
            value={selectedScopeUid}
            onChange={(e) => onChangeScopeUid(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white font-medium"
          >
            <option value="GLOBAL">সব রিসেলারের ডিফল্ট নিয়ম</option>
            {resellers.map((r) => (
              <option key={r.uid} value={r.uid}>
                {r.shopName || r.fullName || r.email || r.uid}
              </option>
            ))}
          </select>
        </div>
      </div>

      {GROUP_META.map((grp) => {
        const cards = ALL_THEME_DESIGN_MODULES.filter((m) => m.sectionId === grp.sectionId);
        return (
          <div key={grp.sectionId} className="space-y-2.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{grp.titleBn}</h3>
              <p className="text-xs text-slate-500">{grp.descBn}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {cards.map((card) => {
                const isAllowed = Boolean(activeMap[card.key]);
                return (
                  <div
                    key={card.key}
                    className={`bg-white rounded-xl border border-slate-200 border-l-4 ${grp.accent} p-4 flex items-center justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">{card.titleBn.replace(/\s*\([^)]*\)/g, '')}</span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                            isAllowed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {isAllowed ? 'চালু' : 'বন্ধ'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{card.subtitleBn}</p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => onToggleModule(card.key)}
                      aria-label={`${card.titleBn} ${isAllowed ? 'বন্ধ করুন' : 'চালু করুন'}`}
                      className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer ${
                        isAllowed
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {isAllowed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-rose-600" />}
                      {isAllowed ? 'চালু' : 'বন্ধ'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <ConfirmActionModal state={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
};
