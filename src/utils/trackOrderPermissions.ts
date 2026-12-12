export interface PlanTrackOrderPermission {
  allowCancelRequest: boolean;
  allowReturnRequest: boolean;
  allowSpecificProductRequest: boolean;
  allowSpecificProductCancelReturn: boolean;
}

export type TrackOrderPermissionFlags = PlanTrackOrderPermission;

export interface ResellerTrackOrderOverride {
  allowCancelRequest?: boolean;
  allowReturnRequest?: boolean;
  allowSpecificProductRequest?: boolean;
  allowSpecificProductCancelReturn?: boolean;
}

export interface TrackOrderAdminPermissionPolicy {
  globalDefault: PlanTrackOrderPermission;
  planPermissions: Record<string, PlanTrackOrderPermission>;
  resellerOverrides: Record<string, ResellerTrackOrderOverride>;
  updatedAt: string;
}

export interface ResellerTrackOrderStoreSettings {
  enableCancelRequest: boolean;
  enableReturnRequest: boolean;
  enableSpecificProductRequest: boolean;
  allowSpecificProductCancelReturn: boolean;
  updatedAt?: string;
}

const DEFAULT_PLAN_PERM: PlanTrackOrderPermission = {
  allowCancelRequest: true,
  allowReturnRequest: true,
  allowSpecificProductRequest: true,
  allowSpecificProductCancelReturn: true,
};

export const DEFAULT_TRACK_ORDER_ADMIN_POLICY: TrackOrderAdminPermissionPolicy = {
  globalDefault: { ...DEFAULT_PLAN_PERM },
  planPermissions: {
    plan_free: { ...DEFAULT_PLAN_PERM },
    plan_starter: { ...DEFAULT_PLAN_PERM },
    plan_pro: { ...DEFAULT_PLAN_PERM },
    plan_vip: { ...DEFAULT_PLAN_PERM },
  },
  resellerOverrides: {},
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_RESELLER_TRACK_ORDER_SETTINGS: ResellerTrackOrderStoreSettings = {
  enableCancelRequest: true,
  enableReturnRequest: true,
  enableSpecificProductRequest: true,
  allowSpecificProductCancelReturn: true,
};

const ADMIN_POLICY_STORAGE_KEY = 'zavora_track_order_admin_policy_v1';
const RESELLER_SETTINGS_STORAGE_KEY = 'zavora_reseller_track_order_settings_v1';

export function sanitizeTrackOrderAdminPolicy(input: any): TrackOrderAdminPermissionPolicy {
  const basePlans: Record<string, PlanTrackOrderPermission> = {
    ...DEFAULT_TRACK_ORDER_ADMIN_POLICY.planPermissions,
  };

  if (input && typeof input === 'object' && input.planPermissions) {
    for (const [planId, perms] of Object.entries(input.planPermissions)) {
      if (perms && typeof perms === 'object') {
        const p = perms as any;
        const specVal =
          p.allowSpecificProductCancelReturn !== undefined
            ? Boolean(p.allowSpecificProductCancelReturn)
            : p.allowSpecificProductRequest !== undefined
            ? Boolean(p.allowSpecificProductRequest)
            : true;
        basePlans[planId] = {
          allowCancelRequest:
            p.allowCancelRequest !== undefined ? Boolean(p.allowCancelRequest) : true,
          allowReturnRequest:
            p.allowReturnRequest !== undefined ? Boolean(p.allowReturnRequest) : true,
          allowSpecificProductRequest: specVal,
          allowSpecificProductCancelReturn: specVal,
        };
      }
    }
  }

  const overrides: Record<string, ResellerTrackOrderOverride> = {};
  if (input && typeof input === 'object' && input.resellerOverrides) {
    for (const [uid, ov] of Object.entries(input.resellerOverrides)) {
      if (ov && typeof ov === 'object') {
        const o = ov as any;
        const cleanOv: ResellerTrackOrderOverride = {};
        if (o.allowCancelRequest !== undefined) {
          cleanOv.allowCancelRequest = Boolean(o.allowCancelRequest);
        }
        if (o.allowReturnRequest !== undefined) {
          cleanOv.allowReturnRequest = Boolean(o.allowReturnRequest);
        }
        if (
          o.allowSpecificProductCancelReturn !== undefined ||
          o.allowSpecificProductRequest !== undefined
        ) {
          const val =
            o.allowSpecificProductCancelReturn !== undefined
              ? Boolean(o.allowSpecificProductCancelReturn)
              : Boolean(o.allowSpecificProductRequest);
          cleanOv.allowSpecificProductRequest = val;
          cleanOv.allowSpecificProductCancelReturn = val;
        }
        if (Object.keys(cleanOv).length > 0) {
          overrides[uid] = cleanOv;
        }
      }
    }
  }

  return {
    globalDefault: { ...DEFAULT_PLAN_PERM },
    planPermissions: basePlans,
    resellerOverrides: overrides,
    updatedAt:
      input && typeof input.updatedAt === 'string'
        ? input.updatedAt
        : new Date().toISOString(),
  };
}

export function sanitizeResellerTrackOrderSettings(
  input: any
): ResellerTrackOrderStoreSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_RESELLER_TRACK_ORDER_SETTINGS };
  }
  const specVal =
    input.allowSpecificProductCancelReturn !== undefined
      ? Boolean(input.allowSpecificProductCancelReturn)
      : input.enableSpecificProductRequest !== undefined
      ? Boolean(input.enableSpecificProductRequest)
      : DEFAULT_RESELLER_TRACK_ORDER_SETTINGS.allowSpecificProductCancelReturn;

  return {
    enableCancelRequest:
      input.enableCancelRequest !== undefined
        ? Boolean(input.enableCancelRequest)
        : DEFAULT_RESELLER_TRACK_ORDER_SETTINGS.enableCancelRequest,
    enableReturnRequest:
      input.enableReturnRequest !== undefined
        ? Boolean(input.enableReturnRequest)
        : DEFAULT_RESELLER_TRACK_ORDER_SETTINGS.enableReturnRequest,
    enableSpecificProductRequest: specVal,
    allowSpecificProductCancelReturn: specVal,
    updatedAt:
      typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
  };
}

export function loadTrackOrderAdminPolicyLocal(): TrackOrderAdminPermissionPolicy {
  if (typeof window === 'undefined') return DEFAULT_TRACK_ORDER_ADMIN_POLICY;
  try {
    const raw = window.localStorage.getItem(ADMIN_POLICY_STORAGE_KEY);
    if (!raw) return DEFAULT_TRACK_ORDER_ADMIN_POLICY;
    return sanitizeTrackOrderAdminPolicy(JSON.parse(raw));
  } catch {
    return DEFAULT_TRACK_ORDER_ADMIN_POLICY;
  }
}

export function saveTrackOrderAdminPolicyLocal(
  policy: TrackOrderAdminPermissionPolicy
): TrackOrderAdminPermissionPolicy {
  const sanitized = sanitizeTrackOrderAdminPolicy(policy);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_POLICY_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new CustomEvent('zavora-track-order-permissions-updated'));
    } catch {
      // ignore storage errors
    }
  }
  return sanitized;
}

export function loadAllResellerTrackOrderSettingsLocal(): Record<
  string,
  ResellerTrackOrderStoreSettings
> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RESELLER_SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadResellerTrackOrderSettingsLocal(
  resellerUid?: string | null,
  storeSlug?: string | null
): ResellerTrackOrderStoreSettings {
  const map = loadAllResellerTrackOrderSettingsLocal();
  if (resellerUid && map[resellerUid]) {
    return sanitizeResellerTrackOrderSettings(map[resellerUid]);
  }
  if (storeSlug && map[storeSlug]) {
    return sanitizeResellerTrackOrderSettings(map[storeSlug]);
  }
  if (map['DEFAULT_STORE']) {
    return sanitizeResellerTrackOrderSettings(map['DEFAULT_STORE']);
  }
  return { ...DEFAULT_RESELLER_TRACK_ORDER_SETTINGS };
}

export function saveResellerTrackOrderSettingsLocal(
  settings: ResellerTrackOrderStoreSettings,
  resellerUid?: string | null,
  storeSlug?: string | null
): ResellerTrackOrderStoreSettings {
  const sanitized = sanitizeResellerTrackOrderSettings(settings);
  if (typeof window !== 'undefined') {
    try {
      const map = loadAllResellerTrackOrderSettingsLocal();
      if (resellerUid) map[resellerUid] = sanitized;
      if (storeSlug) map[storeSlug] = sanitized;
      map['DEFAULT_STORE'] = sanitized;
      window.localStorage.setItem(RESELLER_SETTINGS_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(new CustomEvent('zavora-track-order-permissions-updated'));
    } catch {
      // ignore storage errors
    }
  }
  return sanitized;
}

export function resolveEffectiveTrackOrderPermissions(
  policyOrParams?:
    | TrackOrderAdminPermissionPolicy
    | {
        policy?: TrackOrderAdminPermissionPolicy | null;
        resellerUid?: string | null;
        planId?: string | null;
        storeSettings?: ResellerTrackOrderStoreSettings | null;
      }
    | null,
  storeSettingsArg?: ResellerTrackOrderStoreSettings | null,
  resellerUidArg?: string | null,
  planIdArg?: string | null
) {
  let policy: TrackOrderAdminPermissionPolicy;
  let storeSettings: ResellerTrackOrderStoreSettings;
  let resellerUid: string | null = null;
  let planId: string | null = null;

  if (
    policyOrParams &&
    typeof policyOrParams === 'object' &&
    'planPermissions' in policyOrParams
  ) {
    policy = policyOrParams as TrackOrderAdminPermissionPolicy;
    resellerUid = resellerUidArg || null;
    planId = planIdArg || null;
    storeSettings =
      storeSettingsArg || loadResellerTrackOrderSettingsLocal(resellerUid, null);
  } else {
    const p = (policyOrParams || {}) as {
      policy?: TrackOrderAdminPermissionPolicy | null;
      resellerUid?: string | null;
      planId?: string | null;
      storeSettings?: ResellerTrackOrderStoreSettings | null;
    };
    policy = p.policy || loadTrackOrderAdminPolicyLocal();
    resellerUid = p.resellerUid || resellerUidArg || null;
    planId = p.planId || planIdArg || null;
    storeSettings =
      p.storeSettings ||
      storeSettingsArg ||
      loadResellerTrackOrderSettingsLocal(resellerUid, null);
  }

  const normalizedPlanId = (planId || 'plan_pro').toLowerCase().startsWith('plan_')
    ? (planId || 'plan_pro').toLowerCase()
    : `plan_${(planId || 'pro').toLowerCase()}`;

  const planPerms: PlanTrackOrderPermission =
    policy.planPermissions[normalizedPlanId] ||
    policy.planPermissions['plan_pro'] ||
    policy.globalDefault ||
    DEFAULT_PLAN_PERM;

  const override: ResellerTrackOrderOverride =
    (resellerUid && policy.resellerOverrides[resellerUid]) ||
    policy.resellerOverrides['reseller_demo_1'] ||
    policy.resellerOverrides['usr_reseller_dhaka'] ||
    {};

  const adminPermitsCancel =
    override.allowCancelRequest !== undefined
      ? Boolean(override.allowCancelRequest)
      : Boolean(planPerms.allowCancelRequest);

  const adminPermitsReturn =
    override.allowReturnRequest !== undefined
      ? Boolean(override.allowReturnRequest)
      : Boolean(planPerms.allowReturnRequest);

  const adminPermitsSpecificProduct =
    override.allowSpecificProductCancelReturn !== undefined
      ? Boolean(override.allowSpecificProductCancelReturn)
      : override.allowSpecificProductRequest !== undefined
      ? Boolean(override.allowSpecificProductRequest)
      : Boolean(
          planPerms.allowSpecificProductCancelReturn ??
            planPerms.allowSpecificProductRequest
        );

  const resellerToggleCancel = Boolean(storeSettings.enableCancelRequest);
  const resellerToggleReturn = Boolean(storeSettings.enableReturnRequest);
  const resellerToggleSpecificProduct = Boolean(
    storeSettings.allowSpecificProductCancelReturn ??
      storeSettings.enableSpecificProductRequest
  );

  const cancelEnabledOnTrackPage = adminPermitsCancel && resellerToggleCancel;
  const returnEnabledOnTrackPage = adminPermitsReturn && resellerToggleReturn;
  const specificProductEnabledOnTrackPage =
    adminPermitsSpecificProduct && resellerToggleSpecificProduct;

  return {
    adminPermitsCancel,
    adminPermitsReturn,
    adminPermitsSpecificProduct,
    adminAllowsCancel: adminPermitsCancel,
    adminAllowsReturn: adminPermitsReturn,
    adminAllowsItemLevel: adminPermitsSpecificProduct,
    resellerToggleCancel,
    resellerToggleReturn,
    resellerToggleSpecificProduct,
    cancelEnabledOnTrackPage,
    returnEnabledOnTrackPage,
    specificProductEnabledOnTrackPage,
    itemLevelCancelReturnEnabled: specificProductEnabledOnTrackPage,
  };
}

/**
 * Cancel Request is strictly allowed ONLY when order is in Confirmed or Processing state.
 * Once Delivered (or Shipped/Cancelled), Cancel Request is NOT available.
 */
export function isCancelRequestAllowedForStatus(orderStatus?: string | null): boolean {
  const st = String(orderStatus || '')
    .trim()
    .toUpperCase();
  return st === 'CONFIRMED' || st === 'PROCESSING';
}

/**
 * Return Request is strictly allowed ONLY after the order is Delivered.
 * When Confirmed or Processing, Return Request is NOT available.
 */
export function isReturnRequestAllowedForStatus(orderStatus?: string | null): boolean {
  const st = String(orderStatus || '')
    .trim()
    .toUpperCase();
  return st === 'DELIVERED' || st === 'COMPLETED';
}
