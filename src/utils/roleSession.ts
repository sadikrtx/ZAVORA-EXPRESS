export type SessionRole = 'customer' | 'seller' | 'reseller' | 'admin';

const ROLE_TOKEN_KEYS: Record<SessionRole, string> = {
  customer: 'zavora_session_customer',
  seller: 'zavora_session_seller',
  reseller: 'zavora_session_reseller',
  admin: 'zavora_session_admin',
};

const LEGACY_TOKEN_KEYS = ['kenax_session_token', 'kenax_customer_token', 'kenax_admin_token'];

export function routeTypeToSessionRole(routeType: string): SessionRole {
  if (routeType === 'SELLER_DASHBOARD' || routeType === 'SELLER_ENTRY') {
    return 'seller';
  }
  if (routeType === 'RESELLER_DASHBOARD' || routeType === 'PARTNER_RESELLER_ENTRY') {
    return 'reseller';
  }
  if (routeType === 'SUPER_ADMIN' || routeType === 'ADMIN_LOGIN') {
    return 'admin';
  }
  return 'customer';
}

export function getRoleToken(role: SessionRole): string | null {
  try {
    return localStorage.getItem(ROLE_TOKEN_KEYS[role]) || null;
  } catch {
    return null;
  }
}

export function setRoleToken(role: SessionRole, token: string): void {
  try {
    localStorage.setItem(ROLE_TOKEN_KEYS[role], token);
  } catch {
    // ignore storage errors
  }
}

export function clearRoleToken(role: SessionRole): void {
  try {
    const existing = localStorage.getItem(ROLE_TOKEN_KEYS[role]);
    localStorage.removeItem(ROLE_TOKEN_KEYS[role]);
    // Only clear legacy shared token if it belonged to this exact role session
    if (existing) {
      for (const legacyKey of LEGACY_TOKEN_KEYS) {
        if (localStorage.getItem(legacyKey) === existing) {
          localStorage.removeItem(legacyKey);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function getLegacyMigrationToken(): string | null {
  try {
    for (const legacyKey of LEGACY_TOKEN_KEYS) {
      const val = localStorage.getItem(legacyKey);
      if (val) return val;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLegacyMigrationTokenIfMatches(token: string | null | undefined): void {
  if (!token) return;
  try {
    for (const legacyKey of LEGACY_TOKEN_KEYS) {
      if (localStorage.getItem(legacyKey) === token) {
        localStorage.removeItem(legacyKey);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function getOtherActiveSessionRoles(excludedRole: SessionRole): SessionRole[] {
  const allRoles: SessionRole[] = ['customer', 'seller', 'reseller', 'admin'];
  const active: SessionRole[] = [];
  for (const role of allRoles) {
    if (role === excludedRole) continue;
    if (getRoleToken(role)) {
      active.push(role);
    }
  }
  return active;
}

