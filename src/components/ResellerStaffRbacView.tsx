import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import {
  ALL_RESELLER_FEATURE_IDS,
  DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
  LanguageCode,
  RESELLER_ASSIGNABLE_ROLES,
  RESELLER_RBAC_MODULES,
  ResellerStaffRoleKey,
  deriveResellerLegacyPermissionsFromFeatures,
  normalizeResellerStaffRoleKey,
  normalizeStaffPhone,
  resolveResellerStaffFeaturePermissions,
} from '../utils/businessRules';

interface ResellerStaffRbacViewProps {
  lang: LanguageCode;
  token: string;
  apiBasePrefix?: string;
  planName?: string;
  canManageStaff: boolean;
  hrStaffData: {
    staff: any[];
    usedStaffCount: number;
    maxStaffLimit: number;
    rolePermissions?: Partial<Record<ResellerStaffRoleKey, string[]>>;
  } | null;
  focusSection?: 'staff' | 'roles';
  onHrStaffDataUpdate: (nextData: any) => void;
  onUpgradePlan?: () => void;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

const RESELLER_ROLE_DISPLAY: Record<ResellerStaffRoleKey, { en: string; bn: string }> = {
  OWNER: { en: 'Owner', bn: 'ওনার' },
  MODERATOR: { en: 'Moderator', bn: 'মডারেটর' },
  MANAGER: { en: 'Manager', bn: 'ম্যানেজার' },
  ADMIN: { en: 'Admin', bn: 'অ্যাডমিন' },
  EMPLOYEE: { en: 'Employee', bn: 'এমপ্লয়ি' },
};

interface ResellerPermissionTreeProps {
  lang: LanguageCode;
  selectedFeatures: string[];
  onChange: (nextFeatures: string[]) => void;
  expandedModuleIds: Record<string, boolean>;
  onToggleExpand: (moduleId: string) => void;
  onSetAllExpanded?: (expanded: boolean) => void;
  testIdPrefix: string;
}

const ResellerPermissionModuleTree: React.FC<ResellerPermissionTreeProps> = ({
  lang,
  selectedFeatures,
  onChange,
  expandedModuleIds,
  onToggleExpand,
  onSetAllExpanded,
  testIdPrefix,
}) => {
  const selectedSet = useMemo(() => new Set(selectedFeatures), [selectedFeatures]);

  const toggleSubFeature = (featureId: string) => {
    const next = new Set(selectedSet);
    if (next.has(featureId)) {
      next.delete(featureId);
    } else {
      next.add(featureId);
    }
    onChange(Array.from(next));
  };

  const toggleFeatureGroup = (featureIds: string[]) => {
    const allChecked = featureIds.every((id) => selectedSet.has(id));
    const next = new Set(selectedSet);
    if (allChecked) {
      featureIds.forEach((id) => next.delete(id));
    } else {
      featureIds.forEach((id) => next.add(id));
    }
    onChange(Array.from(next));
  };

  const toggleWholeModule = (moduleId: string) => {
    const mod = RESELLER_RBAC_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    toggleFeatureGroup(mod.features.map((f) => f.id));
  };

  const allExpanded = useMemo(
    () => RESELLER_RBAC_MODULES.every((m) => Boolean(expandedModuleIds[m.id])),
    [expandedModuleIds]
  );

  const activeModuleCount = useMemo(
    () =>
      RESELLER_RBAC_MODULES.filter((mod) =>
        mod.features.some((f) => selectedSet.has(f.id))
      ).length,
    [selectedSet]
  );

  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      {/* Top summary bar for the 22 Reseller Sidebar Functions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 min-w-0">
          <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">
            {lang === 'bn'
              ? `সেলার ড্যাশবোর্ড ফাংশন সিরিয়াল (${activeModuleCount}/${RESELLER_RBAC_MODULES.length} ফাংশন সক্রিয়)`
              : `Seller Sidebar Functions (${activeModuleCount}/${RESELLER_RBAC_MODULES.length} active)`}
          </span>
        </div>

        {onSetAllExpanded && (
          <button
            type="button"
            onClick={() => onSetAllExpanded(!allExpanded)}
            data-testid={`${testIdPrefix}-expand-all-btn`}
            className="w-full sm:w-auto text-center text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            {allExpanded
              ? lang === 'bn'
                ? 'সব ফাংশন সংকুচিত করুন'
                : 'Collapse All Functions'
              : lang === 'bn'
              ? 'সব ফাংশন ও অ্যাকশন দেখুন'
              : 'Expand All Functions'}
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {RESELLER_RBAC_MODULES.map((mod, idx) => {
          const serialNum = mod.serial ?? idx + 1;
          const subIds = mod.features.map((f) => f.id);
          const checkedCount = subIds.filter((id) => selectedSet.has(id)).length;
          const allChecked = checkedCount === subIds.length && subIds.length > 0;
          const partiallyChecked = checkedCount > 0 && checkedCount < subIds.length;
          const isExpanded = Boolean(expandedModuleIds[mod.id]);

          const pageFeatures = mod.features.filter((f) => f.kind !== 'action');
          const actionFeatures = mod.features.filter((f) => f.kind === 'action');

          return (
            <div key={mod.id} className="bg-white" data-testid={`${testIdPrefix}-module-row-${mod.id}`}>
              <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 hover:bg-slate-50/80 transition-colors">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={(el) => {
                      if (el) el.indeterminate = partiallyChecked;
                    }}
                    onChange={() => toggleWholeModule(mod.id)}
                    data-testid={`${testIdPrefix}-module-check-${mod.id}`}
                    aria-label={lang === 'bn' ? mod.labelBn : mod.labelEn}
                    className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer shrink-0"
                  />

                  <button
                    type="button"
                    onClick={() => onToggleExpand(mod.id)}
                    data-testid={`${testIdPrefix}-module-expand-${mod.id}`}
                    aria-expanded={isExpanded}
                    className="flex items-center gap-1.5 sm:gap-2 text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold tabular-nums shrink-0">
                      {serialNum}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-slate-700 transition-colors truncate">
                      {lang === 'bn' ? mod.labelBn : mod.labelEn}
                    </span>
                    <span className="text-[11px] sm:text-xs text-slate-500 tabular-nums shrink-0 font-medium">
                      ({checkedCount}/{subIds.length})
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                  <label className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={() => toggleWholeModule(mod.id)}
                      data-testid={`${testIdPrefix}-module-all-${mod.id}`}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                    />
                    <span className="hidden xs:inline sm:inline">
                      {lang === 'bn' ? 'অল অ্যাক্সেস' : 'All Access'}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => onToggleExpand(mod.id)}
                    aria-label={`Toggle ${mod.labelEn}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="px-3 sm:px-4 pb-4 pt-2.5 bg-slate-50/70 border-t border-slate-100 space-y-3">
                  {/* Group 1: Feature / Sub-Menu Access */}
                  {pageFeatures.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {lang === 'bn' ? 'ফিচার ও সাব-মেনু অ্যাক্সেস' : 'Features & Sub-Menus'}
                        </span>
                        {pageFeatures.length > 1 && (
                          <button
                            type="button"
                            onClick={() => toggleFeatureGroup(pageFeatures.map((f) => f.id))}
                            className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                          >
                            {pageFeatures.every((f) => selectedSet.has(f.id))
                              ? lang === 'bn'
                                ? 'সব আনচেক'
                                : 'Uncheck All'
                              : lang === 'bn'
                              ? 'সব ফিচার সিলেক্ট'
                              : 'Select All Features'}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {pageFeatures.map((feat) => {
                          const checked = selectedSet.has(feat.id);
                          return (
                            <label
                              key={feat.id}
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer select-none ${
                                checked
                                  ? 'bg-white border-slate-900/40 text-slate-900 font-semibold shadow-2xs'
                                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSubFeature(feat.id)}
                                data-testid={`${testIdPrefix}-sub-${feat.id}`}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer shrink-0"
                              />
                              <span className="leading-snug">
                                {lang === 'bn' ? feat.labelBn : feat.labelEn}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Group 2: Individual Action Buttons inside the Function */}
                  {actionFeatures.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {lang === 'bn' ? 'অ্যাকশন বাটন ও অপারেশন' : 'Action Buttons & Operations'}
                        </span>
                        {actionFeatures.length > 1 && (
                          <button
                            type="button"
                            onClick={() => toggleFeatureGroup(actionFeatures.map((f) => f.id))}
                            className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                          >
                            {actionFeatures.every((f) => selectedSet.has(f.id))
                              ? lang === 'bn'
                                ? 'সব আনচেক'
                                : 'Uncheck All'
                              : lang === 'bn'
                              ? 'সব অ্যাকশন সিলেক্ট'
                              : 'Select All Actions'}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {actionFeatures.map((feat) => {
                          const checked = selectedSet.has(feat.id);
                          return (
                            <label
                              key={feat.id}
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer select-none ${
                                checked
                                  ? 'bg-white border-slate-900/40 text-slate-900 font-semibold shadow-2xs'
                                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSubFeature(feat.id)}
                                data-testid={`${testIdPrefix}-sub-${feat.id}`}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer shrink-0"
                              />
                              <span className="leading-snug">
                                {lang === 'bn' ? feat.labelBn : feat.labelEn}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ResellerStaffRbacView: React.FC<ResellerStaffRbacViewProps> = ({
  lang,
  token,
  apiBasePrefix = '/api/reseller',
  planName,
  canManageStaff,
  hrStaffData,
  focusSection = 'staff',
  onHrStaffDataUpdate,
  onUpgradePlan,
  onFeedback,
}) => {
  const [roleTemplates, setRoleTemplates] = useState<Partial<Record<ResellerStaffRoleKey, string[]>>>(() => ({
    ...DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
    ...(hrStaffData?.rolePermissions || {}),
  }));

  useEffect(() => {
    if (hrStaffData?.rolePermissions) {
      setRoleTemplates({
        ...DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
        ...hrStaffData.rolePermissions,
      });
    }
  }, [hrStaffData?.rolePermissions]);

  const buildExpandedMap = (expanded: boolean): Record<string, boolean> => {
    const next: Record<string, boolean> = {};
    RESELLER_RBAC_MODULES.forEach((m) => {
      next[m.id] = expanded;
    });
    return next;
  };

  // 1. Create Staff Form + Role Selector Only (No scrollable checkbox tree inside Create Staff)
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staffRole, setStaffRole] = useState<ResellerStaffRoleKey>('MODERATOR');
  const [creatingStaff, setCreatingStaff] = useState(false);

  // 2. Role Permissions Matrix State (Where default permissions for Moderator, Manager, Admin, Employee are saved)
  const [selectedConfigRole, setSelectedConfigRole] = useState<ResellerStaffRoleKey>('MODERATOR');
  const [roleDraftFeatures, setRoleDraftFeatures] = useState<string[]>(() =>
    resolveResellerStaffFeaturePermissions('MODERATOR', hrStaffData?.rolePermissions)
  );
  const [roleExpandedModules, setRoleExpandedModules] = useState<Record<string, boolean>>({
    dashboard: true,
    store_builder: true,
    custom_domain: true,
    orders: true,
    products: true,
  });
  const [savingRoleMatrix, setSavingRoleMatrix] = useState(false);

  useEffect(() => {
    setRoleDraftFeatures(resolveResellerStaffFeaturePermissions(selectedConfigRole, roleTemplates));
  }, [selectedConfigRole, roleTemplates]);

  // 3. Per-Person Individual Role & Permission Override State
  const [inlineStaffId, setInlineStaffId] = useState<string | null>(null);
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [editingRole, setEditingRole] = useState<ResellerStaffRoleKey>('MODERATOR');
  const [editingFeatures, setEditingFeatures] = useState<string[]>([]);
  const [editingPassword, setEditingPassword] = useState('');
  const [editExpandedModules, setEditExpandedModules] = useState<Record<string, boolean>>({
    dashboard: true,
    orders: true,
    products: true,
  });
  const [savingStaffEdit, setSavingStaffEdit] = useState(false);

  const staffMembers = useMemo(() => hrStaffData?.staff || [], [hrStaffData]);
  const usedSeats = Number(hrStaffData?.usedStaffCount || 0);
  const maxSeats = Number(hrStaffData?.maxStaffLimit || 0);
  const quotaReached = usedSeats >= maxSeats && maxSeats > 0;

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token || localStorage.getItem('kenax_session_token') || ''}`,
  };

  const openInlineStaffAccess = (member: any) => {
    const normalizedRole = normalizeResellerStaffRoleKey(member.role);
    const effectiveFeatures = resolveResellerStaffFeaturePermissions(
      normalizedRole,
      roleTemplates,
      Array.isArray(member.featurePermissions) ? member.featurePermissions : null
    );
    if (inlineStaffId === member.id) {
      setInlineStaffId(null);
      return;
    }
    setInlineStaffId(member.id);
    setEditingRole(normalizedRole);
    setEditingFeatures(effectiveFeatures);
    setEditingPassword('');
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStaff) return;
    setCreatingStaff(true);
    try {
      const cleanPhone = normalizeStaffPhone(staffPhone);
      const roleDefaultFeatures = resolveResellerStaffFeaturePermissions(staffRole, roleTemplates);
      const res = await fetch(`${apiBasePrefix}/hr-staff`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          fullName: staffName.trim(),
          phone: cleanPhone,
          password: staffPassword,
          role: staffRole,
          permissions: deriveResellerLegacyPermissionsFromFeatures(roleDefaultFeatures),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback(
          'error',
          data.error || (lang === 'bn' ? 'স্টাফ তৈরি করা যায়নি।' : 'Failed to create staff member.')
        );
      } else {
        if (data.hrStaffData) {
          onHrStaffDataUpdate(data.hrStaffData);
        }
        onFeedback(
          'success',
          lang === 'bn'
            ? `${data.staffMember?.fullName || staffName} (${RESELLER_ROLE_DISPLAY[staffRole].bn}) সফলভাবে যুক্ত হয়েছে। চাইলে নিচের স্টাফ তালিকা থেকে তাকে ইন্ডিভিজুয়াল পারমিশন দিতে পারবেন।`
            : `${data.staffMember?.fullName || staffName} added as ${RESELLER_ROLE_DISPLAY[staffRole].en}.`
        );
        setStaffName('');
        setStaffPhone('');
        setStaffPassword('');
      }
    } catch {
      onFeedback(
        'error',
        lang === 'bn' ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Network error creating staff.'
      );
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleSaveRolePermissions = async () => {
    if (!canManageStaff) return;
    setSavingRoleMatrix(true);
    try {
      const res = await fetch(`${apiBasePrefix}/hr-staff/roles`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          role: selectedConfigRole,
          featurePermissions: roleDraftFeatures,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data.error || 'Failed to save role permissions.');
      } else {
        if (data.hrStaffData) {
          onHrStaffDataUpdate(data.hrStaffData);
          if (data.hrStaffData.rolePermissions) {
            setRoleTemplates({
              ...DEFAULT_RESELLER_ROLE_FEATURE_PERMISSIONS,
              ...data.hrStaffData.rolePermissions,
            });
          }
        }
        onFeedback(
          'success',
          lang === 'bn'
            ? `${RESELLER_ROLE_DISPLAY[selectedConfigRole].bn} রোলের ডিফল্ট পারমিশন সংরক্ষণ করা হয়েছে।`
            : `${RESELLER_ROLE_DISPLAY[selectedConfigRole].en} default role permissions saved.`
        );
      }
    } catch {
      onFeedback('error', 'Network error saving role permissions.');
    } finally {
      setSavingRoleMatrix(false);
    }
  };

  const handleSaveStaffAccessForMember = async (
    targetStaffId: string,
    resetToRoleDefault = false
  ) => {
    if (!targetStaffId || !canManageStaff) return;
    setSavingStaffEdit(true);
    try {
      const defaultForRole = resolveResellerStaffFeaturePermissions(editingRole, roleTemplates);
      const effectiveToUse = resetToRoleDefault ? defaultForRole : editingFeatures;
      const payload: Record<string, any> = {
        role: editingRole,
        featurePermissions: resetToRoleDefault ? null : editingFeatures,
        permissions: deriveResellerLegacyPermissionsFromFeatures(effectiveToUse),
      };
      if (editingPassword.trim()) {
        payload.password = editingPassword;
      }
      const res = await fetch(`${apiBasePrefix}/hr-staff/${targetStaffId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data.error || 'Failed to update staff member.');
      } else {
        if (data.hrStaffData) {
          onHrStaffDataUpdate(data.hrStaffData);
        }
        onFeedback(
          'success',
          resetToRoleDefault
            ? lang === 'bn'
              ? 'স্টাফের পারমিশন রোল ডিফল্টে রিসেট করা হয়েছে।'
              : 'Staff permissions reset to role default.'
            : lang === 'bn'
            ? 'স্টাফের ইন্ডিভিজুয়াল রোল ও পারমিশন সংরক্ষণ করা হয়েছে।'
            : 'Individual staff role and permissions saved.'
        );
        setEditingStaff(null);
        setInlineStaffId(null);
        setEditingPassword('');
      }
    } catch {
      onFeedback('error', 'Network error updating staff member.');
    } finally {
      setSavingStaffEdit(false);
    }
  };

  const handleToggleStaffStatus = async (member: any) => {
    if (!canManageStaff) return;
    try {
      const nextStatus = member.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      const res = await fetch(`${apiBasePrefix}/hr-staff/${member.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data.error || 'Failed to update staff status.');
      } else {
        if (data.hrStaffData) {
          onHrStaffDataUpdate(data.hrStaffData);
        }
        onFeedback(
          'success',
          lang === 'bn'
            ? nextStatus === 'ACTIVE'
              ? 'স্টাফ অ্যাকাউন্ট সক্রিয় করা হয়েছে।'
              : 'স্টাফ অ্যাকাউন্ট স্থগিত করা হয়েছে।'
            : `Staff account ${nextStatus === 'ACTIVE' ? 'activated' : 'suspended'}.`
        );
      }
    } catch {
      onFeedback('error', 'Network error updating staff status.');
    }
  };

  const handleRemoveStaff = async (memberId: string) => {
    if (!canManageStaff) return;
    try {
      const res = await fetch(`${apiBasePrefix}/hr-staff/${memberId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback('error', data.error || 'Failed to remove staff member.');
      } else {
        if (data.hrStaffData) {
          onHrStaffDataUpdate(data.hrStaffData);
        }
        onFeedback(
          'success',
          lang === 'bn' ? 'স্টাফ মেম্বার রিমুভ করা হয়েছে।' : 'Staff member removed.'
        );
      }
    } catch {
      onFeedback('error', 'Network error removing staff member.');
    }
  };

  const allRoleFeaturesSelected = roleDraftFeatures.length === ALL_RESELLER_FEATURE_IDS.length;

  const createStaffCard = canManageStaff && (
    <section
      key="create-staff-card"
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-slate-700 shrink-0" />
          <span>{lang === 'bn' ? 'নতুন স্টাফ তৈরি করুন' : 'Create Staff Member'}</span>
        </h2>

        {hrStaffData && (
          <div className="flex items-center gap-2">
            <span
              data-testid="reseller-staff-quota-badge"
              className="text-xs font-semibold text-slate-600 tabular-nums"
            >
              {planName ? `${planName} · ` : ''}
              {usedSeats} / {maxSeats} {lang === 'bn' ? 'জন' : 'seats'}
            </span>
            {quotaReached && onUpgradePlan && (
              <button
                type="button"
                onClick={onUpgradePlan}
                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold cursor-pointer hover:bg-amber-100 transition-colors"
              >
                {lang === 'bn' ? 'প্ল্যান আপগ্রেড' : 'Upgrade'}
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleCreateStaff} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left Side: Name, Mobile Number, Password */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="reseller-rbac-staff-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {lang === 'bn' ? 'স্টাফের নাম' : 'Staff Name'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <input
              id="reseller-rbac-staff-name"
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              data-testid="reseller-create-staff-name-input"
              placeholder={lang === 'bn' ? 'নাম লিখুন' : 'Enter full name'}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="reseller-rbac-staff-phone"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {lang === 'bn' ? 'মোবাইল নাম্বার' : 'Mobile Number'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <input
              id="reseller-rbac-staff-phone"
              type="tel"
              required
              value={staffPhone}
              onChange={(e) => setStaffPhone(e.target.value)}
              data-testid="reseller-create-staff-phone-input"
              placeholder="017XXXXXXXX"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="reseller-rbac-staff-password"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <input
                id="reseller-rbac-staff-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                data-testid="reseller-create-staff-password-input"
                placeholder={lang === 'bn' ? 'পাসওয়ার্ড লিখুন' : 'Enter password'}
                className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: ONLY Role Selection (Moderator, Manager, Admin, Employee) + Submit Button (NO Scrollbar) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {lang === 'bn'
                ? 'রোল নির্বাচন করুন (মডারেটর, ম্যানেজার, অ্যাডমিন, এমপ্লয়ি)'
                : 'Select Staff Role (Moderator, Manager, Admin, Employee)'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-stretch">
            {RESELLER_ASSIGNABLE_ROLES.map((r) => {
              const selected = staffRole === r;
              const defaultCount = resolveResellerStaffFeaturePermissions(r, roleTemplates).length;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setStaffRole(r)}
                  data-testid={`reseller-create-staff-role-${r.toLowerCase()}`}
                  className={`h-full flex flex-col items-start justify-between p-3 rounded-xl border text-left cursor-pointer transition-colors select-none ${
                    selected
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1.5">
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {lang === 'bn' ? RESELLER_ROLE_DISPLAY[r].bn : RESELLER_ROLE_DISPLAY[r].en}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        selected ? 'border-white bg-white text-slate-900' : 'border-slate-300'
                      }`}
                    >
                      {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] tabular-nums whitespace-nowrap truncate w-full ${
                      selected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {lang === 'bn' ? `${defaultCount}টি পারমিশন` : `${defaultCount} perms`}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={creatingStaff || quotaReached}
            data-testid="reseller-create-staff-submit-btn"
            className="w-full h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {creatingStaff
                ? lang === 'bn'
                  ? 'তৈরি হচ্ছে...'
                  : 'Creating...'
                : lang === 'bn'
                ? 'স্টাফ তৈরি করুন'
                : 'Create Staff'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );

  const rolePermissionsCard = (
    <section
      key="role-permissions-card"
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 sm:space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-slate-700 shrink-0" />
          <span>
            {lang === 'bn'
              ? 'রোল পারমিশন (ডিফল্ট রোল সেটিংস)'
              : 'Role Permissions (Default Role Settings)'}
          </span>
        </h2>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <label className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
            <input
              type="checkbox"
              checked={allRoleFeaturesSelected}
              onChange={(e) =>
                setRoleDraftFeatures(e.target.checked ? [...ALL_RESELLER_FEATURE_IDS] : [])
              }
              data-testid="reseller-role-matrix-all-access-checkbox"
              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
            />
            <span>{lang === 'bn' ? 'সবগুলোতে অ্যাক্সেস' : 'All Access'}</span>
          </label>

          {canManageStaff && (
            <button
              type="button"
              onClick={handleSaveRolePermissions}
              disabled={savingRoleMatrix}
              data-testid="reseller-save-role-permissions-btn"
              className="flex-1 sm:flex-initial h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>
                {savingRoleMatrix
                  ? lang === 'bn'
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                  ? `${RESELLER_ROLE_DISPLAY[selectedConfigRole].bn} পারমিশন সেভ করুন`
                  : `Save ${RESELLER_ROLE_DISPLAY[selectedConfigRole].en} Permissions`}
              </span>
            </button>
          )}
        </div>
      </div>

      <div
        className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto"
        role="tablist"
        aria-label="Configurable Store Staff Roles"
      >
        {RESELLER_ASSIGNABLE_ROLES.map((r) => {
          const active = selectedConfigRole === r;
          const roleCount = resolveResellerStaffFeaturePermissions(r, roleTemplates).length;
          return (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedConfigRole(r)}
              data-testid={`reseller-role-tab-${r.toLowerCase()}`}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                active ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{lang === 'bn' ? RESELLER_ROLE_DISPLAY[r].bn : RESELLER_ROLE_DISPLAY[r].en}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">({roleCount})</span>
            </button>
          );
        })}
      </div>

      <ResellerPermissionModuleTree
        lang={lang}
        selectedFeatures={roleDraftFeatures}
        onChange={setRoleDraftFeatures}
        expandedModuleIds={roleExpandedModules}
        onToggleExpand={(moduleId) =>
          setRoleExpandedModules((prev) => ({
            ...prev,
            [moduleId]: !prev[moduleId],
          }))
        }
        onSetAllExpanded={(exp) => setRoleExpandedModules(buildExpandedMap(exp))}
        testIdPrefix="reseller-role-matrix"
      />
    </section>
  );

  const renderInlinePersonEditor = (st: any) => {
    const hasCustomOverride = Array.isArray(st.featurePermissions);
    return (
      <div
        className="p-3.5 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4"
        data-testid={`reseller-inline-person-editor-${st.id}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900">
              {st.fullName} —{' '}
              {lang === 'bn'
                ? 'ইন্ডিভিজুয়াল রোল ও পারমিশন কাস্টমাইজ করুন:'
                : 'Customize Individual Role & Access:'}
            </div>
            <div className="grid grid-cols-2 sm:flex flex-wrap items-center gap-2">
              {RESELLER_ASSIGNABLE_ROLES.map((r) => {
                const active = editingRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setEditingRole(r);
                      setEditingFeatures(resolveResellerStaffFeaturePermissions(r, roleTemplates));
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'bn' ? RESELLER_ROLE_DISPLAY[r].bn : RESELLER_ROLE_DISPLAY[r].en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none px-3 py-1.5 rounded-lg border border-slate-200 bg-white">
              <input
                type="checkbox"
                checked={editingFeatures.length === ALL_RESELLER_FEATURE_IDS.length}
                onChange={(e) =>
                  setEditingFeatures(e.target.checked ? [...ALL_RESELLER_FEATURE_IDS] : [])
                }
                className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
              />
              <span>{lang === 'bn' ? 'অল অ্যাক্সেস' : 'All Access'}</span>
            </label>

            {hasCustomOverride && (
              <button
                type="button"
                disabled={savingStaffEdit}
                onClick={() => handleSaveStaffAccessForMember(st.id, true)}
                data-testid={`reseller-reset-inline-staff-${st.id}`}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'রোল ডিফল্টে রিসেট' : 'Reset to Role Default'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={savingStaffEdit}
              onClick={() => handleSaveStaffAccessForMember(st.id, false)}
              data-testid={`reseller-save-inline-staff-${st.id}`}
              className="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {savingStaffEdit
                  ? lang === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                  ? 'ইন্ডিভিজুয়াল অ্যাক্সেস সেভ করুন'
                  : 'Save Individual Access'}
              </span>
            </button>
          </div>
        </div>

        <ResellerPermissionModuleTree
          lang={lang}
          selectedFeatures={editingFeatures}
          onChange={setEditingFeatures}
          expandedModuleIds={editExpandedModules}
          onToggleExpand={(moduleId) =>
            setEditExpandedModules((prev) => ({
              ...prev,
              [moduleId]: !prev[moduleId],
            }))
          }
          onSetAllExpanded={(exp) => setEditExpandedModules(buildExpandedMap(exp))}
          testIdPrefix={`reseller-inline-staff-${st.id}`}
        />
      </div>
    );
  };

  const staffListCard = (
    <section
      key="staff-list-card"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          {lang === 'bn'
            ? 'স্টাফ তালিকা ও ইন্ডিভিজুয়াল রোল অ্যাক্সেস'
            : 'Staff Members & Individual Role Access'}
        </h2>
        <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
          {staffMembers.length} {lang === 'bn' ? 'জন' : 'members'}
        </span>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="block md:hidden divide-y divide-slate-100">
        {staffMembers.map((st: any) => {
          const normalizedRole = normalizeResellerStaffRoleKey(st.role);
          const isOwner = normalizedRole === 'OWNER' || Boolean(st.isOwnerProtected);
          const hasCustomOverride = Array.isArray(st.featurePermissions);
          const effectiveFeatures = resolveResellerStaffFeaturePermissions(
            normalizedRole,
            roleTemplates,
            hasCustomOverride ? st.featurePermissions : null
          );
          const roleLabel = RESELLER_ROLE_DISPLAY[normalizedRole]?.[lang] || st.role;
          const isInlineOpen = inlineStaffId === st.id;

          return (
            <div key={`mob-st-${st.id}`}>
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{st.fullName}</div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5 truncate">
                      {st.phone || st.email}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      st.status === 'ACTIVE' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {st.status === 'ACTIVE'
                      ? lang === 'bn'
                        ? 'সক্রিয়'
                        : 'Active'
                      : lang === 'bn'
                      ? 'স্থগিত'
                      : 'Suspended'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-900">{roleLabel}</span>
                    {!isOwner && (
                      <span className="text-slate-400">
                        ·{' '}
                        {hasCustomOverride
                          ? lang === 'bn'
                            ? 'ইন্ডিভিজুয়াল কাস্টম'
                            : 'Custom Override'
                          : lang === 'bn'
                          ? 'রোল ডিফল্ট'
                          : 'Role Default'}
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums font-medium">
                    {effectiveFeatures.length} / {ALL_RESELLER_FEATURE_IDS.length}
                  </span>
                </div>

                {!isOwner && canManageStaff && (
                  <div className="grid grid-cols-12 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openInlineStaffAccess(st)}
                      data-testid={`reseller-mobile-inline-staff-btn-${st.id}`}
                      className={`col-span-7 h-9 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                        isInlineOpen
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {lang === 'bn' ? 'ইন্ডিভিজুয়াল রোল ও অ্যাক্সেস' : 'Individual Access'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStaffStatus(st)}
                      className="col-span-3 h-9 px-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer truncate"
                    >
                      {st.status === 'ACTIVE'
                        ? lang === 'bn'
                          ? 'স্থগিত'
                          : 'Suspend'
                        : lang === 'bn'
                        ? 'সক্রিয়'
                        : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveStaff(st.id)}
                      aria-label={lang === 'bn' ? 'রিমুভ' : 'Remove'}
                      className="col-span-2 h-9 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              {isInlineOpen && !isOwner && canManageStaff && renderInlinePersonEditor(st)}
            </div>
          );
        })}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th className="py-3 px-5">{lang === 'bn' ? 'নাম' : 'Name'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'মোবাইল / ইমেইল' : 'Mobile / Email'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'রোল' : 'Role'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'পারমিশন ধরন' : 'Access Mode'}</th>
              <th className="py-3 px-4">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</th>
              <th className="py-3 px-5 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {staffMembers.map((st: any) => {
              const normalizedRole = normalizeResellerStaffRoleKey(st.role);
              const isOwner = normalizedRole === 'OWNER' || Boolean(st.isOwnerProtected);
              const hasCustomOverride = Array.isArray(st.featurePermissions);
              const effectiveFeatures = resolveResellerStaffFeaturePermissions(
                normalizedRole,
                roleTemplates,
                hasCustomOverride ? st.featurePermissions : null
              );
              const roleLabel = RESELLER_ROLE_DISPLAY[normalizedRole]?.[lang] || st.role;
              const isInlineOpen = inlineStaffId === st.id;

              return (
                <React.Fragment key={st.id}>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{st.fullName}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600 tabular-nums">
                      {st.phone || st.email}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">{roleLabel}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums">
                      <span className="font-medium text-slate-800">
                        {effectiveFeatures.length} / {ALL_RESELLER_FEATURE_IDS.length}
                      </span>
                      {!isOwner && (
                        <span className="ml-1.5 text-slate-400">
                          ·{' '}
                          {hasCustomOverride
                            ? lang === 'bn'
                              ? 'ইন্ডিভিজুয়াল'
                              : 'Custom'
                            : lang === 'bn'
                            ? 'ডিফল্ট'
                            : 'Default'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <span className={st.status === 'ACTIVE' ? 'text-emerald-700' : 'text-rose-700'}>
                        {st.status === 'ACTIVE'
                          ? lang === 'bn'
                            ? 'সক্রিয়'
                            : 'Active'
                          : lang === 'bn'
                          ? 'স্থগিত'
                          : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {isOwner ? (
                        <span className="text-xs font-medium text-slate-400">
                          {lang === 'bn' ? 'মূল মালিক' : 'Owner'}
                        </span>
                      ) : (
                        canManageStaff && (
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openInlineStaffAccess(st)}
                              data-testid={`reseller-inline-staff-btn-${st.id}`}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                                isInlineOpen
                                  ? 'bg-slate-900 border-slate-900 text-white'
                                  : 'border-slate-200 hover:bg-slate-100 text-slate-800'
                              }`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'bn' ? 'ইন্ডিভিজুয়াল রোল ও অ্যাক্সেস' : 'Individual Access'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaff(st);
                                setEditingRole(normalizedRole);
                                setEditingFeatures(effectiveFeatures);
                                setEditingPassword('');
                              }}
                              data-testid={`reseller-edit-staff-access-${st.id}`}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStaffStatus(st)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                            >
                              {st.status === 'ACTIVE' ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>{lang === 'bn' ? 'স্থগিত' : 'Suspend'}</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>{lang === 'bn' ? 'সক্রিয়' : 'Activate'}</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStaff(st.id)}
                              aria-label={lang === 'bn' ? 'রিমুভ' : 'Remove'}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )
                      )}
                    </td>
                  </tr>
                  {isInlineOpen && !isOwner && canManageStaff && (
                    <tr>
                      <td colSpan={6} className="p-0">
                        {renderInlinePersonEditor(st)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="space-y-5 sm:space-y-6" data-testid="reseller-staff-rbac-view">
      {focusSection === 'roles' ? (
        <>
          {rolePermissionsCard}
          {createStaffCard}
          {staffListCard}
        </>
      ) : (
        <>
          {createStaffCard}
          {rolePermissionsCard}
          {staffListCard}
        </>
      )}

      {/* EDIT INDIVIDUAL STAFF ACCESS MODAL */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90dvh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 truncate">{editingStaff.fullName}</h3>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="grid grid-cols-2 sm:flex flex-wrap items-center gap-2">
                  {RESELLER_ASSIGNABLE_ROLES.map((r) => {
                    const active = editingRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setEditingRole(r);
                          setEditingFeatures(
                            resolveResellerStaffFeaturePermissions(r, roleTemplates)
                          );
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'bn' ? RESELLER_ROLE_DISPLAY[r].bn : RESELLER_ROLE_DISPLAY[r].en}
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editingFeatures.length === ALL_RESELLER_FEATURE_IDS.length}
                    onChange={(e) =>
                      setEditingFeatures(
                        e.target.checked ? [...ALL_RESELLER_FEATURE_IDS] : []
                      )
                    }
                    className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                  <span>{lang === 'bn' ? 'অল অ্যাক্সেস' : 'All Access'}</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="reseller-edit-staff-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {lang === 'bn' ? 'নতুন পাসওয়ার্ড (ঐচ্ছিক)' : 'New Password (Optional)'}
                </label>
                <input
                  id="reseller-edit-staff-password"
                  type="password"
                  autoComplete="new-password"
                  value={editingPassword}
                  onChange={(e) => setEditingPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full sm:max-w-xs h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <ResellerPermissionModuleTree
                lang={lang}
                selectedFeatures={editingFeatures}
                onChange={setEditingFeatures}
                expandedModuleIds={editExpandedModules}
                onToggleExpand={(moduleId) =>
                  setEditExpandedModules((prev) => ({
                    ...prev,
                    [moduleId]: !prev[moduleId],
                  }))
                }
                onSetAllExpanded={(exp) => setEditExpandedModules(buildExpandedMap(exp))}
                testIdPrefix="reseller-edit-staff"
              />
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2 bg-slate-50/50">
              {Array.isArray(editingStaff.featurePermissions) && (
                <button
                  type="button"
                  disabled={savingStaffEdit}
                  onClick={() => handleSaveStaffAccessForMember(editingStaff.id, true)}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রোল ডিফল্টে রিসেট' : 'Reset to Role Default'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={savingStaffEdit}
                onClick={() => handleSaveStaffAccessForMember(editingStaff.id, false)}
                data-testid="reseller-save-staff-access-modal-btn"
                className="h-9 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingStaffEdit
                  ? lang === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                  ? 'ইন্ডিভিজুয়াল অ্যাক্সেস সেভ করুন'
                  : 'Save Individual Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
