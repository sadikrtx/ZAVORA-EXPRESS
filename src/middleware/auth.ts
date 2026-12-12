import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, getUserByUidOrEmail, findResellerStaffAccount } from '../db/users.ts';
import {
  AdminPermissionKey,
  ResellerStaffRoleKey,
  hasStaffPermission,
  isStaffRole,
  resolveStaffPermissions,
} from '../utils/businessRules.ts';

const SESSION_SECRET = process.env.SESSION_SECRET || 'kenax-reseller-hub-hmac-secret-2026';

export function createSignedSessionToken(uid: string, email: string): string {
  const payload = Buffer.from(JSON.stringify({ uid, email, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `kxh_sess_${payload}.${sig}`;
}

export function verifySignedSessionToken(token: string): { uid: string; email: string } | null {
  if (!token.startsWith('kxh_sess_')) return null;
  const raw = token.slice('kxh_sess_'.length);
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed && typeof parsed.uid === 'string' && typeof parsed.email === 'string') {
      return { uid: parsed.uid, email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: string;
  accountStatus: string;
  planId: string;
  walletBalanceBdt: number;
  pendingSettlementBdt: number;
  customPermissionsJson?: string;
}

export interface ResellerStaffSessionContext {
  staffId: string;
  staffUid: string;
  resellerUid: string;
  fullName: string;
  email: string;
  phone: string;
  storeRole: ResellerStaffRoleKey;
  featurePermissions: string[];
  status: string;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  staffPermissions?: AdminPermissionKey[];
  resellerStaffSession?: ResellerStaffSessionContext;
}

/**
 * Server-side authentication middleware.
 * Never trusts roles or permissions sent by the browser; always resolves user record from PostgreSQL.
 */
export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1].trim();

  try {
    // 1. Check server-signed session token first (for email/password & seeded account sessions)
    if (token.startsWith('kxh_sess_')) {
      const verified = verifySignedSessionToken(token);
      if (!verified) {
        return res.status(401).json({ error: 'Unauthorized: Invalid session signature' });
      }
      if (verified.uid.startsWith('rstaff_')) {
        const match = await findResellerStaffAccount(verified.uid);
        if (!match || !match.ownerUser) {
          return res.status(401).json({ error: 'Unauthorized: Store staff account not found' });
        }
        if (match.staff.status !== 'ACTIVE') {
          return res.status(403).json({ error: 'This store staff account has been suspended.' });
        }
        req.user = match.ownerUser;
        req.resellerStaffSession = {
          staffId: match.staff.id,
          staffUid: match.staff.staffUid,
          resellerUid: match.ownerUser.uid,
          fullName: match.staff.fullName,
          email: match.staff.email,
          phone: match.staff.phone,
          storeRole: match.storeRole,
          featurePermissions: match.resolvedFeatures,
          status: match.staff.status,
        };
        return next();
      }
      const dbUser = await getUserByUidOrEmail(verified.uid);
      if (!dbUser) {
        return res.status(401).json({ error: 'Unauthorized: Account not found' });
      }
      req.user = dbUser;
      req.staffPermissions = resolveStaffPermissions(dbUser.role, dbUser.customPermissionsJson);
      return next();
    }

    // 2. Otherwise verify Firebase Auth ID Token using Firebase Admin SDK
    const decodedToken = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email || `${decodedToken.uid}@firebase.user`,
      decodedToken.name
    );
    req.user = dbUser;
    req.staffPermissions = resolveStaffPermissions(dbUser.role, dbUser.customPermissionsJson);
    return next();
  } catch (error) {
    console.error('Error verifying authentication token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireApprovedReseller = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.user.accountStatus !== 'APPROVED' && !isStaffRole(req.user.role)) {
    return res.status(403).json({
      error: `Account status is ${req.user.accountStatus}. Only approved resellers can perform this action.`,
      code: 'ACCOUNT_NOT_APPROVED',
    });
  }
  next();
};

export const requireSuperAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!isStaffRole(req.user.role) || req.user.accountStatus !== 'APPROVED') {
    return res.status(403).json({
      error: 'Forbidden: Authorized Admin / Staff privileges required.',
      code: 'ADMIN_STAFF_REQUIRED',
    });
  }
  next();
};

/**
 * Granular server-side permission middleware for Super Admin & Staff routes.
 */
export const requireAdminPermission = (requiredPerm: AdminPermissionKey) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const urlPath = req.originalUrl || req.path || '';
    if (
      req.user.role === 'RESELLER' &&
      req.user.accountStatus === 'APPROVED' &&
      (urlPath.startsWith('/api/admin/supplier') || urlPath.startsWith('/api/admin/dealer'))
    ) {
      return next();
    }
    if (!isStaffRole(req.user.role) || req.user.accountStatus !== 'APPROVED') {
      return res.status(403).json({
        error: 'Forbidden: Authorized staff role required.',
        code: 'ADMIN_STAFF_REQUIRED',
      });
    }
    if (
      !hasStaffPermission(
        {
          role: req.user.role,
          accountStatus: req.user.accountStatus,
          customPermissionsJson: req.user.customPermissionsJson,
        },
        requiredPerm
      )
    ) {
      return res.status(403).json({
        error: `Forbidden: Role "${req.user.role}" lacks required "${requiredPerm}" permission.`,
        code: 'MISSING_GRANULAR_PERMISSION',
        requiredPermission: requiredPerm,
      });
    }
    next();
  };
};
