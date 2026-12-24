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
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import {
  ADMIN_RBAC_MODULES,
  ALL_ADMIN_FEATURE_IDS,
  AdminRbacRoleConfigMap,
  DEFAULT_ROLE_FEATURE_PERMISSIONS,
  LanguageCode,
  STAFF_ROLES,
  StaffRole,
  deriveAdminPermissionsFromFeatures,
  normalizeStaffPhone,
  resolveStaffFeaturePermissions,
  normalizeAppRole,
} from '../utils/businessRules';

interface AdminStaffRbacViewProps {
  lang: LanguageCode;
  token: string;
  currentAdmin: {
    uid: string;
    email: string;
    fullName: string;
    role: string;
    rawRole?: string;
  };
  users: any[];
  adminRbacConfig?: AdminRbacRoleConfigMap;
  onRefreshConsole: (silent?: boolean) => Promise<void> | void;
  onFeedback: (feedback: { type: 'success' | 'error'; text: string } | null) => void;
  onUpdateUserAccount: (
    uid: string,
    payload: {
      accountStatus?: string;
      role?: string;
      customPermissions?: any[];
      featurePermissions?: string[] | null;
    }
  ) => Promise<void>;
}

const ROLE_DISPLAY_NAMES: Record<StaffRole, { en: string; bn: string }> = {
  SUPER_ADMIN: { en: 'Super Admin', bn: 'সুপার অ্যাডমিন' },
  ADMINISTRATOR: { en: 'Admin', bn: 'অ্যাডমিন' },
  MANAGER: { en: 'Manager', bn: 'ম্যানেজার' },
  MODERATOR: { en: 'Moderator', bn: 'মডারেটর' },
  EMPLOYEE: { en: 'Employee', bn: 'এমপ্লয়ি' },
  CUSTOMER_SUPPORT: { en: 'Support', bn: 'সাপোর্ট' },
  FINANCE_VIEWER: { en: 'Finance', bn: 'ফাইন্যান্স' },
  READ_ONLY_AUDITOR: { en: 'Auditor', bn: 'অডিটর' },
};

const PRIMARY_ASSIGNABLE_ROLES: StaffRole[] = [
  'MODERATOR',
  'MANAGER',
  'ADMINISTRATOR',
  'EMPLOYEE',
];

const ALL_CONFIGURABLE_ROLES: StaffRole[] = [
  'MODERATOR',
  'MANAGER',
  'ADMINISTRATOR',
  'EMPLOYEE',
  'CUSTOMER_SUPPORT',
  'FINANCE_VIEWER',
  'READ_ONLY_AUDITOR',
];

interface PermissionTreeProps {
  lang: LanguageCode;
  selectedFeatures: string[];
  onChange: (nextFeatures: string[]) => void;
  expandedModuleIds: Record<string, boolean>;
  onToggleExpand: (moduleId: string) => void;
  onSetAllExpanded?: (expanded: boolean) => void;
  testIdPrefix: string;
}

const PermissionModuleTree: React.FC<PermissionTreeProps> = ({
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
    const mod = ADMIN_RBAC_MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    toggleFeatureGroup(mod.features.map((f) => f.id));
  };

  const allExpanded = useMemo(
    () => ADMIN_RBAC_MODULES.every((m) => Boolean(expandedModuleIds[m.id])),
    [expandedModuleIds]
  );

  const activeModuleCount = useMemo(
    () =>
      ADMIN_RBAC_MODULES.filter((mod) =>
        mod.features.some((f) => selectedSet.has(f.id))
      ).length,
    [selectedSet]
  );

  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      {/* Top summary bar for the 26 Super Admin Sidebar Functions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 min-w-0">
          <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">
            {lang === 'bn'
              ? `সুপার অ্যাডমিন ড্যাশবোর্ড ফাংশন সিরিয়াল (${activeModuleCount}/${ADMIN_RBAC_MODULES.length} ফাংশন সক্রিয়)`
              : `Super Admin Sidebar Functions (${activeModuleCount}/${ADMIN_RBAC_MODULES.length} active)`}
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
        {ADMIN_RBAC_MODULES.map((mod, idx) => {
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

                  {/* Group 2: Action Buttons & Operations */}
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

export const AdminStaffRbacView: React.FC<AdminStaffRbacViewProps> = ({
  lang,
  token,
  currentAdmin,
  users,
  adminRbacConfig,
  onRefreshConsole,
  onFeedback,
  onUpdateUserAccount,
}) => {
  const effectiveAdminRole = String(
    currentAdmin.rawRole ||
      (normalizeAppRole(currentAdmin.role) === 'admin' ? 'SUPER_ADMIN' : currentAdmin.role || '')
  ).toUpperCase();

  const canManageStaff =
    effectiveAdminRole === 'SUPER_ADMIN' ||
    Boolean(
      resolveStaffFeaturePermissions(
        effectiveAdminRole,
        adminRbacConfig?.rolePermissions,
        adminRbacConfig?.userFeatureOverrides?.[currentAdmin.uid]
      ).includes('governance.staff_rbac')
    );

  // Role Permission Templates State (synced from server config)
  const [roleTemplates, setRoleTemplates] = useState<Partial<Record<StaffRole, string[]>>>(() => ({
    ...DEFAULT_ROLE_FEATURE_PERMISSIONS,
    ...(adminRbacConfig?.rolePermissions || {}),
  }));

  useEffect(() => {
    if (adminRbacConfig?.rolePermissions) {
      setRoleTemplates({
        ...DEFAULT_ROLE_FEATURE_PERMISSIONS,
        ...adminRbacConfig.rolePermissions,
      });
    }
  }, [adminRbacConfig]);

  const buildExpandedMap = (expanded: boolean): Record<string, boolean> => {
    const next: Record<string, boolean> = {};
    ADMIN_RBAC_MODULES.forEach((m) => {
      next[m.id] = expanded;
    });
    return next;
  };

  // 1. Create Staff Form + Role Selector Only (No scrollable checkbox tree inside Create Staff)
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staffRole, setStaffRole] = useState<StaffRole>('MODERATOR');
  const [creatingStaff, setCreatingStaff] = useState(false);

  // 2. Role Permissions Editor State
  const [selectedConfigRole, setSelectedConfigRole] = useState<StaffRole>('MODERATOR');
  const [roleDraftFeatures, setRoleDraftFeatures] = useState<string[]>(() =>
    resolveStaffFeaturePermissions('MODERATOR', adminRbacConfig?.rolePermissions)
  );
  const [roleExpandedModules, setRoleExpandedModules] = useState<Record<string, boolean>>({
    overview: true,
    user_management: true,
    order_management: true,
    product_management: true,
  });
  const [savingRoleMatrix, setSavingRoleMatrix] = useState(false);

  useEffect(() => {
    setRoleDraftFeatures(resolveStaffFeaturePermissions(selectedConfigRole, roleTemplates));
  }, [selectedConfigRole, roleTemplates]);

  // 3. Per-Person Inline & Modal Staff Access Override State
  const [inlineStaffUid, setInlineStaffUid] = useState<string | null>(null);
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [editingRole, setEditingRole] = useState<StaffRole>('MODERATOR');
  const [editingFeatures, setEditingFeatures] = useState<string[]>([]);
  const [editExpandedModules, setEditExpandedModules] = useState<Record<string, boolean>>({
    overview: true,
    user_management: true,
    order_management: true,
  });
  const [savingStaffEdit, setSavingStaffEdit] = useState(false);

  const getStaffSubRole = (st: any): string =>
    String(st?.rawRole || (normalizeAppRole(st?.role) === 'admin' ? 'ADMINISTRATOR' : st?.role || 'MODERATOR')).toUpperCase();

  const staffMembers = useMemo(
    () =>
      (users || []).filter(
        (u: any) =>
          normalizeAppRole(u.role) === 'admin' ||
          STAFF_ROLES.includes(String(u.rawRole || u.role || '').toUpperCase() as StaffRole)
      ),
    [users]
  );

  const openInlineStaffAccess = (st: any) => {
    const subRole = getStaffSubRole(st);
    const userOverride = adminRbacConfig?.userFeatureOverrides?.[st.uid] || null;
    const effectiveFeatures = resolveStaffFeaturePermissions(
      subRole,
      roleTemplates,
      userOverride
    );
    if (inlineStaffUid === st.uid) {
      setInlineStaffUid(null);
      return;
    }
    setInlineStaffUid(st.uid);
    setEditingRole(subRole as StaffRole);
    setEditingFeatures(effectiveFeatures);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageStaff) return;
    onFeedback(null);
    setCreatingStaff(true);
    try {
      const cleanPhone = normalizeStaffPhone(staffPhone);
      const roleDefaultFeatures = resolveStaffFeaturePermissions(staffRole, roleTemplates);
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: staffName.trim(),
          phone: cleanPhone,
          password: staffPassword,
          role: staffRole,
          customPermissions: deriveAdminPermissionsFromFeatures(roleDefaultFeatures),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onFeedback({
          type: 'error',
          text: json.error || (lang === 'bn' ? 'স্টাফ তৈরি করা যায়নি।' : 'Failed to create staff member.'),
        });
      } else {
        onFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `${json.staff.fullName} (${ROLE_DISPLAY_NAMES[staffRole].bn}) সফলভাবে যুক্ত হয়েছে। চাইলে স্টাফ তালিকা থেকে তাকে ইন্ডিভিজুয়াল পারমিশন দিতে পারবেন।`
              : `${json.staff.fullName} added as ${ROLE_DISPLAY_NAMES[staffRole].en}.`,
        });
        setStaffName('');
        setStaffPhone('');
        setStaffPassword('');
        await onRefreshConsole(true);
      }
    } catch {
      onFeedback({
        type: 'error',
        text: lang === 'bn' ? 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' : 'Network error creating staff.',
      });
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleSaveRolePermissions = async () => {
    if (!canManageStaff) return;
    onFeedback(null);
    setSavingRoleMatrix(true);
    try {
      const res = await fetch('/api/admin/rbac/roles', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role: selectedConfigRole,
          featurePermissions: roleDraftFeatures,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onFeedback({
          type: 'error',
          text: json.error || 'Failed to save role permissions.',
        });
      } else {
        if (json.adminRbacConfig?.rolePermissions) {
          setRoleTemplates({
            ...DEFAULT_ROLE_FEATURE_PERMISSIONS,
            ...json.adminRbacConfig.rolePermissions,
          });
        }
        onFeedback({
          type: 'success',
          text:
            lang === 'bn'
              ? `${ROLE_DISPLAY_NAMES[selectedConfigRole].bn} রোলের ডিফল্ট পারমিশন সংরক্ষণ করা হয়েছে।`
              : `${ROLE_DISPLAY_NAMES[selectedConfigRole].en} default role permissions saved.`,
        });
        await onRefreshConsole(true);
      }
    } catch {
      onFeedback({
        type: 'error',
        text: 'Network error saving role permissions.',
      });
    } finally {
      setSavingRoleMatrix(false);
    }
  };

  const handleSaveStaffAccessForUid = async (targetUid: string, resetToRoleDefault = false) => {
    if (!targetUid) return;
    setSavingStaffEdit(true);
    try {
      const defaultForRole = resolveStaffFeaturePermissions(editingRole, roleTemplates);
      const effectiveToUse = resetToRoleDefault ? defaultForRole : editingFeatures;
      await onUpdateUserAccount(targetUid, {
        role: editingRole,
        featurePermissions: resetToRoleDefault ? null : editingFeatures,
        customPermissions: deriveAdminPermissionsFromFeatures(effectiveToUse),
      });
      setEditingStaff(null);
      setInlineStaffUid(null);
    } finally {
      setSavingStaffEdit(false);
    }
  };

  const allRoleFeaturesSelected = roleDraftFeatures.length === ALL_ADMIN_FEATURE_IDS.length;

  const renderInlinePersonEditor = (st: any) => {
    const hasCustomOverride = Array.isArray(adminRbacConfig?.userFeatureOverrides?.[st.uid]);
    return (
      <div
        className="p-3.5 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4"
        data-testid={`admin-inline-person-editor-${st.uid}`}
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
              {ALL_CONFIGURABLE_ROLES.map((r) => {
                const active = editingRole === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setEditingRole(r);
                      setEditingFeatures(resolveStaffFeaturePermissions(r, roleTemplates));
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'bn' ? ROLE_DISPLAY_NAMES[r].bn : ROLE_DISPLAY_NAMES[r].en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none px-3 py-1.5 rounded-lg border border-slate-200 bg-white">
              <input
                type="checkbox"
                checked={editingFeatures.length === ALL_ADMIN_FEATURE_IDS.length}
                onChange={(e) =>
                  setEditingFeatures(e.target.checked ? [...ALL_ADMIN_FEATURE_IDS] : [])
                }
                className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
              />
              <span>{lang === 'bn' ? 'অল অ্যাক্সেস' : 'All Access'}</span>
            </label>

            {hasCustomOverride && (
              <button
                type="button"
                disabled={savingStaffEdit}
                onClick={() => handleSaveStaffAccessForUid(st.uid, true)}
                data-testid={`admin-reset-inline-staff-${st.uid}`}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'রোল ডিফল্টে রিসেট' : 'Reset to Role Default'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={savingStaffEdit}
              onClick={() => handleSaveStaffAccessForUid(st.uid, false)}
              data-testid={`admin-save-inline-staff-${st.uid}`}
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

        <PermissionModuleTree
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
          testIdPrefix={`admin-inline-staff-${st.uid}`}
        />
      </div>
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6" data-testid="admin-staff-rbac-view">
      {/* ====================================================================
          1. CREATE STAFF MEMBER + ROLE SELECTOR ONLY (NO SCROLLBAR)
      ==================================================================== */}
      {canManageStaff && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-slate-700 shrink-0" />
              <span>{lang === 'bn' ? 'নতুন স্টাফ তৈরি করুন' : 'Create Staff Member'}</span>
            </h2>
          </div>

          <form onSubmit={handleCreateStaff} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            {/* Left Side: Name, Mobile Number, Password */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="rbac-staff-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {lang === 'bn' ? 'স্টাফের নাম' : 'Staff Name'} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="rbac-staff-name"
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  data-testid="create-staff-name-input"
                  placeholder={lang === 'bn' ? 'নাম লিখুন' : 'Enter full name'}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="rbac-staff-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {lang === 'bn' ? 'মোবাইল নাম্বার' : 'Mobile Number'} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="rbac-staff-phone"
                  type="tel"
                  required
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  data-testid="create-staff-phone-input"
                  placeholder="017XXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="rbac-staff-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'} <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    id="rbac-staff-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    data-testid="create-staff-password-input"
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

            {/* Right Side: ONLY Role Selection (Moderator, Manager, Admin, Employee) + Submit Button */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'bn'
                    ? 'রোল নির্বাচন করুন (মডারেটর, ম্যানেজার, অ্যাডমিন, এমপ্লয়ি)'
                    : 'Select Staff Role (Moderator, Manager, Admin, Employee)'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-stretch">
                {PRIMARY_ASSIGNABLE_ROLES.map((r) => {
                  const selected = staffRole === r;
                  const defaultCount = resolveStaffFeaturePermissions(r, roleTemplates).length;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setStaffRole(r)}
                      data-testid={`create-staff-role-${r.toLowerCase()}`}
                      className={`h-full flex flex-col items-start justify-between p-3 rounded-xl border text-left cursor-pointer transition-colors select-none ${
                        selected
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1.5">
                        <span className="text-xs sm:text-sm font-bold truncate">
                          {lang === 'bn' ? ROLE_DISPLAY_NAMES[r].bn : ROLE_DISPLAY_NAMES[r].en}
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
                disabled={creatingStaff}
                data-testid="create-staff-submit-btn"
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
      )}

      {/* ====================================================================
          2. ROLE PERMISSIONS (MODERATOR / MANAGER / ADMIN / EMPLOYEE)
      ==================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 sm:space-y-5">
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
                  setRoleDraftFeatures(e.target.checked ? [...ALL_ADMIN_FEATURE_IDS] : [])
                }
                data-testid="role-matrix-all-access-checkbox"
                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
              />
              <span>{lang === 'bn' ? 'সবগুলোতে অ্যাক্সেস' : 'All Access'}</span>
            </label>

            {canManageStaff && (
              <button
                type="button"
                onClick={handleSaveRolePermissions}
                disabled={savingRoleMatrix}
                data-testid="save-role-permissions-btn"
                className="flex-1 sm:flex-initial h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {savingRoleMatrix
                    ? lang === 'bn'
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'Saving...'
                    : lang === 'bn'
                    ? `${ROLE_DISPLAY_NAMES[selectedConfigRole].bn} পারমিশন সেভ করুন`
                    : `Save ${ROLE_DISPLAY_NAMES[selectedConfigRole].en} Permissions`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Role Selector Bar */}
        <div
          className="grid grid-cols-2 sm:inline-flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto"
          role="tablist"
          aria-label="Configurable Staff Roles"
        >
          {ALL_CONFIGURABLE_ROLES.map((r) => {
            const active = selectedConfigRole === r;
            const roleCount = resolveStaffFeaturePermissions(r, roleTemplates).length;
            return (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedConfigRole(r)}
                data-testid={`role-tab-${r.toLowerCase()}`}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{lang === 'bn' ? ROLE_DISPLAY_NAMES[r].bn : ROLE_DISPLAY_NAMES[r].en}</span>
                <span className="text-[11px] text-slate-400 tabular-nums">({roleCount})</span>
              </button>
            );
          })}
        </div>

        {/* Granular 26-Module & Sub-Feature Permission Checkboxes */}
        <PermissionModuleTree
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
          testIdPrefix="role-matrix"
        />
      </section>

      {/* ====================================================================
          3. STAFF MEMBERS LIST + PER-PERSON INDIVIDUAL ROLE & ACCESS
      ==================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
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
            const isOwner = st.uid === 'usr_super_admin';
            const userOverride = adminRbacConfig?.userFeatureOverrides?.[st.uid] || null;
            const hasCustomOverride = Array.isArray(userOverride);
            const subRole = getStaffSubRole(st);
            const effectiveFeatures = resolveStaffFeaturePermissions(
              subRole,
              roleTemplates,
              userOverride
            );
            const roleLabel =
              ROLE_DISPLAY_NAMES[subRole as StaffRole]?.[lang] || subRole;
            const isInlineOpen = inlineStaffUid === st.uid;

            return (
              <div key={`mob-st-${st.uid}`}>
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
                        st.accountStatus === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {st.accountStatus === 'APPROVED'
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
                      {effectiveFeatures.length} / {ALL_ADMIN_FEATURE_IDS.length}
                    </span>
                  </div>

                  {!isOwner && canManageStaff && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openInlineStaffAccess(st)}
                        data-testid={`admin-mobile-inline-staff-btn-${st.uid}`}
                        className={`flex-1 h-9 px-3 rounded-lg border text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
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
                        onClick={() =>
                          onUpdateUserAccount(st.uid, {
                            accountStatus: st.accountStatus === 'APPROVED' ? 'SUSPENDED' : 'APPROVED',
                          })
                        }
                        className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        {st.accountStatus === 'APPROVED'
                          ? lang === 'bn'
                            ? 'স্থগিত'
                            : 'Suspend'
                          : lang === 'bn'
                          ? 'সক্রিয়'
                          : 'Activate'}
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
                const isOwner = st.uid === 'usr_super_admin';
                const userOverride = adminRbacConfig?.userFeatureOverrides?.[st.uid] || null;
                const hasCustomOverride = Array.isArray(userOverride);
                const subRole = getStaffSubRole(st);
                const effectiveFeatures = resolveStaffFeaturePermissions(
                  subRole,
                  roleTemplates,
                  userOverride
                );
                const roleLabel =
                  ROLE_DISPLAY_NAMES[subRole as StaffRole]?.[lang] || subRole;
                const isInlineOpen = inlineStaffUid === st.uid;

                return (
                  <React.Fragment key={st.uid}>
                    <tr className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">{st.fullName}</td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600 tabular-nums">
                        {st.phone || st.email}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-800">{roleLabel}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums">
                        <span className="font-medium text-slate-800">
                          {effectiveFeatures.length} / {ALL_ADMIN_FEATURE_IDS.length}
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
                        <span
                          className={
                            st.accountStatus === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'
                          }
                        >
                          {st.accountStatus === 'APPROVED'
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
                            {lang === 'bn' ? 'মূল অ্যাডমিন' : 'Owner'}
                          </span>
                        ) : (
                          canManageStaff && (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openInlineStaffAccess(st)}
                                data-testid={`admin-inline-staff-btn-${st.uid}`}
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
                                  setEditingRole(subRole as StaffRole);
                                  setEditingFeatures(effectiveFeatures);
                                }}
                                data-testid={`edit-staff-access-${st.uid}`}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateUserAccount(st.uid, {
                                    accountStatus:
                                      st.accountStatus === 'APPROVED' ? 'SUSPENDED' : 'APPROVED',
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                              >
                                {st.accountStatus === 'APPROVED' ? (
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

      {/* ====================================================================
          4. EDIT INDIVIDUAL STAFF ACCESS MODAL
      ==================================================================== */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90dvh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {editingStaff.fullName}
              </h3>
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
                  {ALL_CONFIGURABLE_ROLES.map((r) => {
                    const active = editingRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setEditingRole(r);
                          setEditingFeatures(resolveStaffFeaturePermissions(r, roleTemplates));
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'bn' ? ROLE_DISPLAY_NAMES[r].bn : ROLE_DISPLAY_NAMES[r].en}
                      </button>
                    );
                  })}
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editingFeatures.length === ALL_ADMIN_FEATURE_IDS.length}
                    onChange={(e) =>
                      setEditingFeatures(e.target.checked ? [...ALL_ADMIN_FEATURE_IDS] : [])
                    }
                    className="w-3.5 h-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                  <span>{lang === 'bn' ? 'অল অ্যাক্সেস' : 'All Access'}</span>
                </label>
              </div>

              <PermissionModuleTree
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
                testIdPrefix="edit-staff"
              />
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2 bg-slate-50/50">
              {Array.isArray(adminRbacConfig?.userFeatureOverrides?.[editingStaff.uid]) && (
                <button
                  type="button"
                  disabled={savingStaffEdit}
                  onClick={() => handleSaveStaffAccessForUid(editingStaff.uid, true)}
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
                onClick={() => handleSaveStaffAccessForUid(editingStaff.uid, false)}
                data-testid="save-staff-access-modal-btn"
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
