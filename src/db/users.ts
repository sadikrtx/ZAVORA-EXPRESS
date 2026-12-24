import { db } from './index.ts';
import { users, plans, featureRegistry, auditLogs } from './schema.ts';
import { eq } from 'drizzle-orm';
import {
  resolveFeatureEntitlement,
  resolveResellerStaffFeaturePermissions,
  normalizeResellerStaffRoleKey,
  normalizeStaffPhone,
  normalizeAppRole,
  getRoleBadgeBn,
  isDemoLockedAccount,
  type FeatureRegistryItem,
} from '../utils/businessRules.ts';

export function serializeSafeUser<T extends Record<string, any>>(userRecord: T) {
  const { passwordHash: _removedPasswordHash, ...safeRest } = userRecord;
  const role = normalizeAppRole(userRecord.role);
  return {
    ...safeRest,
    role,
    rawRole: userRecord.role,
    roleBadgeBn: getRoleBadgeBn(userRecord.role),
    isDemoLocked: isDemoLockedAccount(userRecord),
  };
}

export async function getOrCreateUser(uid: string, email: string, fullName?: string) {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    // Check if a user already exists by email first
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingByEmail.length > 0) {
      return existingByEmail[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: fullName || normalizedEmail.split('@')[0],
        emailVerified: true,
        role: 'customer',
        accountStatus: 'APPROVED',
        planId: 'plan_free',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserByUidOrEmail(identifier: string) {
  try {
    const cleanId = identifier.trim();
    const byUid = await db.select().from(users).where(eq(users.uid, cleanId)).limit(1);
    if (byUid.length > 0) return byUid[0];

    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanId.toLowerCase()))
      .limit(1);
    if (byEmail.length > 0) return byEmail[0];

    const normalizedPhone = cleanId.replace(/[\s\-()]/g, '');
    if (normalizedPhone && /^\+?\d{6,16}$/.test(normalizedPhone)) {
      const byPhone = await db
        .select()
        .from(users)
        .where(eq(users.phone, normalizedPhone))
        .limit(1);
      if (byPhone.length > 0) return byPhone[0];
    }
    return null;
  } catch (error) {
    console.error('Database query failed in getUserByUidOrEmail:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function computeUserEntitlements(userRecord: {
  uid: string;
  role: string;
  planId: string;
  accountStatus: string;
}) {
  try {
    const allFeatures = await db.select().from(featureRegistry);
    const allPlans = await db.select().from(plans);
    const activePlan = allPlans.find((p) => p.id === userRecord.planId) || allPlans[0] || null;

    const entitlements: Record<string, boolean> = {};
    for (const f of allFeatures) {
      let allowedPlans: string[] = [];
      let allowedRoles: string[] = [];
      let userOverrides: Record<string, boolean> = {};
      try {
        allowedPlans = JSON.parse(f.allowedPlans);
        allowedRoles = JSON.parse(f.allowedRoles);
        userOverrides = JSON.parse(f.userOverrides);
      } catch {
        // fallback defaults
      }

      const item: FeatureRegistryItem = {
        key: f.key,
        globalEnabled: f.globalEnabled,
        allowedPlans,
        allowedRoles,
        userOverrides,
      };
      entitlements[f.key] = resolveFeatureEntitlement(item, userRecord);
    }

    return { plan: activePlan, entitlements };
  } catch (error) {
    console.error('Failed to compute entitlements:', error);
    throw new Error('Failed to compute user entitlements.', { cause: error });
  }
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
}) {
  try {
    await db.insert(auditLogs).values(params);
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

export async function findResellerStaffAccount(identifierOrStaffUid: string) {
  const clean = String(identifierOrStaffUid || '').trim();
  if (!clean) return null;
  const cleanLower = clean.toLowerCase();
  const cleanPhone = normalizeStaffPhone(clean);

  try {
    const rows = await db
      .select()
      .from(featureRegistry)
      .where(eq(featureRegistry.key, 'reseller_hr_staff_and_limits_v1'))
      .limit(1);
    if (rows.length === 0) return null;

    let policy: any = {};
    let staffByReseller: Record<string, any[]> = {};
    try {
      policy = JSON.parse(rows[0].storeOverrides || '{}') || {};
    } catch {}
    try {
      staffByReseller = JSON.parse(rows[0].userOverrides || '{}') || {};
    } catch {}

    for (const [resellerUid, list] of Object.entries(staffByReseller)) {
      if (!Array.isArray(list)) continue;
      for (const member of list) {
        if (!member || member.role === 'OWNER' || member.isOwnerProtected) continue;
        const memberUid = String(member.staffUid || `rstaff_${member.id}`);
        const memberEmail = String(member.email || '').toLowerCase().trim();
        const memberPhone = normalizeStaffPhone(String(member.phone || ''));

        const matched =
          memberUid === clean ||
          member.id === clean ||
          (memberEmail && memberEmail === cleanLower) ||
          (cleanPhone && /^\+?\d{6,16}$/.test(cleanPhone) && memberPhone === cleanPhone);

        if (matched) {
          const ownerUser = await getUserByUidOrEmail(resellerUid);
          if (!ownerUser) return null;
          const storeRole = normalizeResellerStaffRoleKey(member.role);
          const roleTemplates = policy?.resellerRolePermissions?.[resellerUid] || {};
          const resolvedFeatures = resolveResellerStaffFeaturePermissions(
            storeRole,
            roleTemplates,
            Array.isArray(member.featurePermissions) ? member.featurePermissions : null
          );
          return {
            staff: {
              ...member,
              staffUid: memberUid,
            },
            ownerUser,
            storeRole,
            roleTemplates,
            resolvedFeatures,
          };
        }
      }
    }
    return null;
  } catch (error) {
    console.error('findResellerStaffAccount error:', error);
    return null;
  }
}
