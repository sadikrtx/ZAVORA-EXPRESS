import crypto from 'node:crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  auditLogs,
  featureRegistry,
  orders,
  payverifySettings,
  resellerProducts,
  stores,
  users,
} from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { hashPassword, verifyPassword } from '../utils/password.ts';
import { decryptSecret, encryptSecret, verifyHashTimingSafe } from '../utils/secretVault.ts';
import {
  AdminPermissionKey,
  deriveAdminPermissionsFromFeatures,
  isStaffRole,
  normalizeAppRole,
  normalizeStaffPhone,
} from '../utils/businessRules.ts';

const STAFF_INVITES_KEY = 'staff_email_invites_v1';
const MAINTENANCE_MODE_KEY = 'platform_maintenance_mode_v1';
const ADMIN_2FA_KEY = 'admin_totp_2fa_settings_v1';

interface StoredStaffInvite {
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  tokenHash: string;
  invitedByUid: string;
  invitedByEmail: string;
  createdAt: string;
  expiresAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED';
  acceptedAt?: string;
}

interface MaintenanceConfig {
  enabled: boolean;
  messageBn: string;
  updatedAt?: string;
  updatedBy?: string;
}

interface StoredTwoFactorRecord {
  enabled: boolean;
  secretEncrypted: string;
  pendingSecretEncrypted?: string;
  enabledAt?: string;
}

// Base32 RFC 4648 encoding/decoding for standard TOTP authenticator apps
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function decodeBase32(input: string): Buffer {
  const clean = String(input || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function generateTotpCode(secretBase32: string, stepOffset = 0): string {
  const key = decodeBase32(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / 30) + stepOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(secretBase32: string, userCode: string): boolean {
  const clean = String(userCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotpCode(secretBase32, offset);
    if (
      crypto.timingSafeEqual(Buffer.from(clean, 'utf8'), Buffer.from(expected, 'utf8'))
    ) {
      return true;
    }
  }
  return false;
}

async function readFeatureJson<T>(key: string, fallback: T): Promise<T> {
  const rows = await db
    .select()
    .from(featureRegistry)
    .where(eq(featureRegistry.key, key))
    .limit(1);
  if (!rows.length || !rows[0].userOverrides) return fallback;
  try {
    return JSON.parse(rows[0].userOverrides) as T;
  } catch {
    return fallback;
  }
}

async function writeFeatureJson<T>(
  key: string,
  nameEn: string,
  nameBn: string,
  payload: T,
  globalEnabled = true
): Promise<void> {
  const existing = await db
    .select({ key: featureRegistry.key })
    .from(featureRegistry)
    .where(eq(featureRegistry.key, key))
    .limit(1);
  if (existing.length > 0) {
    await db
      .update(featureRegistry)
      .set({
        globalEnabled,
        userOverrides: JSON.stringify(payload),
        updatedAt: new Date(),
      })
      .where(eq(featureRegistry.key, key));
  } else {
    await db.insert(featureRegistry).values({
      key,
      nameEn,
      nameBn,
      descriptionEn: nameEn,
      descriptionBn: nameBn,
      globalEnabled,
      allowedPlans: '["plan_vip"]',
      allowedRoles: '["SUPER_ADMIN"]',
      userOverrides: JSON.stringify(payload),
      storeOverrides: '{}',
    });
  }
}

function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(String(raw || '')).digest('hex');
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(raw || '').trim());
}

export function registerAdminSystemSecurityRoutes(
  app: Express,
  deps: {
    requireAuth: (req: AuthRequest, res: Response, next: NextFunction) => any;
    requireSuperAdmin: (req: AuthRequest, res: Response, next: NextFunction) => any;
    requireAdminPermission: (perm: AdminPermissionKey) => (req: AuthRequest, res: Response, next: NextFunction) => any;
    recordAuditLog: (entry: {
      actorUid: string;
      actorEmail: string;
      actorRole: string;
      action: string;
      targetEntity: string;
      targetId: string;
      details: string;
    }) => Promise<any>;
  }
) {
  const { requireAuth, requireSuperAdmin, requireAdminPermission, recordAuditLog } = deps;

  // =========================================================================
  // 1. PUBLIC MAINTENANCE STATUS
  // =========================================================================
  app.get('/api/public/maintenance-status', async (_req: Request, res: Response) => {
    try {
      const cfg = await readFeatureJson<MaintenanceConfig>(MAINTENANCE_MODE_KEY, {
        enabled: false,
        messageBn: 'সিস্টেম রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
      res.json({ enabled: Boolean(cfg.enabled), messageBn: cfg.messageBn || '' });
    } catch {
      res.json({ enabled: false, messageBn: '' });
    }
  });

  // =========================================================================
  // 2. REAL SYSTEM HEALTH & TELEMETRY SUMMARY (NO FAKE CHARTS / NO SECRETS)
  // =========================================================================
  app.get(
    '/api/admin/system-health',
    requireAuth,
    requireAdminPermission('view'),
    async (_req: AuthRequest, res: Response) => {
      try {
        const pingStart = Date.now();
        let dbConnected = false;
        let dbLatencyMs = 0;
        try {
          await db.execute(sql`SELECT 1`);
          dbConnected = true;
          dbLatencyMs = Date.now() - pingStart;
        } catch {
          dbConnected = false;
          dbLatencyMs = 0;
        }

        const [
          userRows,
          storeCountRows,
          productCountRows,
          orderCountRows,
          auditCountRows,
          featureRows,
          pvRows,
          recentAuditRows,
        ] = await Promise.all([
          db.select({ role: users.role }).from(users),
          db.select({ c: sql<number>`count(*)::int` }).from(stores),
          db.select({ c: sql<number>`count(*)::int` }).from(resellerProducts),
          db.select({ c: sql<number>`count(*)::int` }).from(orders),
          db.select({ c: sql<number>`count(*)::int` }).from(auditLogs),
          db.select({ key: featureRegistry.key, globalEnabled: featureRegistry.globalEnabled }).from(featureRegistry),
          db
            .select({
              isEnabled: payverifySettings.isEnabled,
              hasKey: sql<boolean>`(${payverifySettings.storeApiKeyEncrypted} IS NOT NULL AND ${payverifySettings.storeApiKeyEncrypted} <> '')`,
              hasWebhook: sql<boolean>`(${payverifySettings.webhookSecretEncrypted} IS NOT NULL AND ${payverifySettings.webhookSecretEncrypted} <> '')`,
            })
            .from(payverifySettings)
            .where(eq(payverifySettings.id, 'default'))
            .limit(1)
            .catch(() => [] as Array<{ isEnabled: boolean; hasKey: boolean; hasWebhook: boolean }>),
          db
            .select({
              id: auditLogs.id,
              action: auditLogs.action,
              details: auditLogs.details,
              actorEmail: auditLogs.actorEmail,
              createdAt: auditLogs.createdAt,
            })
            .from(auditLogs)
            .orderBy(desc(auditLogs.id))
            .limit(200),
        ]);

        const roleCounts = { sellers: 0, resellers: 0, customers: 0, staff: 0 };
        for (const row of userRows) {
          const r = normalizeAppRole(row.role);
          if (r === 'seller') roleCounts.sellers++;
          else if (r === 'reseller') roleCounts.resellers++;
          else if (r === 'admin') roleCounts.staff++;
          else roleCounts.customers++;
        }

        const internalConfigKeys = new Set([
          STAFF_INVITES_KEY,
          MAINTENANCE_MODE_KEY,
          ADMIN_2FA_KEY,
          'audit_log_retention_policy_v1',
          'admin_rbac_matrix_v1',
          'platform_wallet_settings_v1',
          'support_ticket_priorities_v1',
          'support_contacts_v1',
        ]);
        const realFeatures = featureRows.filter(
          (f) =>
            !internalConfigKeys.has(f.key) &&
            !f.key.startsWith('connector_') &&
            !f.key.endsWith('_v1')
        );

        const errorEvents = recentAuditRows
          .filter((row) =>
            /(FAIL|ERROR|DENIED|REJECT|BLOCK|FORBIDDEN)/i.test(`${row.action} ${row.details}`)
          )
          .slice(0, 15);

        const pv = pvRows[0];
        const mem = process.memoryUsage();
        const envChecks = [
          {
            key: 'DATABASE_URL',
            labelBn: 'ডাটাবেস সংযোগ',
            ok: dbConnected,
            fixBn: 'সার্ভার এনভায়রনমেন্টে সঠিক DATABASE_URL সেট করে সার্ভার রিস্টার্ট করুন।',
          },
          {
            key: 'APP_URL',
            labelBn: 'অ্যাপ ডোমেইন (APP_URL)',
            ok: Boolean(String(process.env.APP_URL || '').trim()),
            fixBn: 'Settings → Secrets/Env-এ APP_URL=https://আপনার-ডোমেইন.com সেট করুন।',
          },
          {
            key: 'ENCRYPTION_KEY',
            labelBn: 'সার্ভার এনক্রিপশন কী',
            ok: Boolean(
              String(process.env.EXTERNAL_API_ENCRYPTION_KEY || process.env.JWT_SECRET || '').trim()
            ),
            fixBn:
              'Settings → Secrets-এ ৩২+ অক্ষরের স্থায়ী EXTERNAL_API_ENCRYPTION_KEY সেট করুন যাতে রিস্টার্টে কী পরিবর্তন না হয়।',
          },
          {
            key: 'PAYVERIFY',
            labelBn: 'PayVerify পেমেন্ট গেটওয়ে',
            ok: Boolean(pv?.isEnabled && pv?.hasKey && pv?.hasWebhook),
            fixBn:
              'ইন্টিগ্রেশন ট্যাবে PayVerify API Key ও Webhook Secret সংরক্ষণ করে গেটওয়ে চালু করুন।',
          },
        ];

        res.json({
          ok: true,
          checkedAt: new Date().toISOString(),
          database: { connected: dbConnected, latencyMs: dbLatencyMs },
          runtime: {
            uptimeSeconds: Math.floor(process.uptime()),
            nodeVersion: process.version,
            rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
            heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
            heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 10) / 10,
          },
          counts: {
            users: userRows.length,
            ...roleCounts,
            stores: storeCountRows[0]?.c ?? 0,
            products: productCountRows[0]?.c ?? 0,
            orders: orderCountRows[0]?.c ?? 0,
            auditLogs: auditCountRows[0]?.c ?? 0,
          },
          flags: {
            total: realFeatures.length,
            enabled: realFeatures.filter((f) => f.globalEnabled).length,
            disabled: realFeatures.filter((f) => !f.globalEnabled).length,
          },
          recentErrors: errorEvents,
          envChecks,
        });
      } catch (error) {
        console.error('GET /api/admin/system-health error:', error);
        res.status(500).json({ error: 'সিস্টেম হেলথ তথ্য লোড করা যায়নি।' });
      }
    }
  );

  // =========================================================================
  // 3. STAFF EMAIL INVITE FLOW (ADMIN NEVER SETS ANOTHER'S PASSWORD)
  // =========================================================================
  app.get(
    '/api/admin/staff/invites',
    requireAuth,
    requireAdminPermission('manage_users_permissions'),
    async (_req: AuthRequest, res: Response) => {
      try {
        const list = await readFeatureJson<StoredStaffInvite[]>(STAFF_INVITES_KEY, []);
        const safe = list.map(({ tokenHash: _omit, ...rest }) => rest);
        res.json({ ok: true, invites: safe });
      } catch (error) {
        console.error('GET /api/admin/staff/invites error:', error);
        res.status(500).json({ error: 'ইনভাইট তালিকা লোড করা যায়নি।' });
      }
    }
  );

  app.post(
    '/api/admin/staff/invite',
    requireAuth,
    requireAdminPermission('manage_users_permissions'),
    async (req: AuthRequest, res: Response) => {
      try {
        const cleanName = String(req.body?.fullName || '').trim();
        const cleanEmail = String(req.body?.email || '').toLowerCase().trim();
        const cleanPhone = normalizeStaffPhone(String(req.body?.phone || ''));
        const requestedRole = String(req.body?.role || '').toUpperCase().trim();
        const featurePermissions = Array.isArray(req.body?.featurePermissions)
          ? req.body.featurePermissions.map((v: any) => String(v))
          : null;

        if (!cleanName || !isValidEmail(cleanEmail) || !requestedRole) {
          return res.status(400).json({
            error: 'স্টাফের নাম, সঠিক ইমেইল ঠিকানা এবং ভূমিকা নির্বাচন করা আবশ্যক।',
          });
        }
        if (!isStaffRole(requestedRole) || requestedRole === 'SUPER_ADMIN') {
          return res.status(400).json({ error: 'বৈধ স্টাফ ভূমিকা নির্বাচন করুন।' });
        }

        const existing = await db
          .select({ uid: users.uid })
          .from(users)
          .where(eq(users.email, cleanEmail))
          .limit(1);
        if (existing.length > 0) {
          return res.status(400).json({ error: 'এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।' });
        }

        const uid = `usr_staff_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        const plainToken = crypto.randomBytes(32).toString('base64url');
        const tokenHash = sha256Hex(plainToken);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
        const derivedPerms = featurePermissions
          ? deriveAdminPermissionsFromFeatures(featurePermissions)
          : [];

        // Unreachable random password until the invited person sets their own password via invite link
        const unreachableHash = hashPassword(crypto.randomBytes(40).toString('hex'));

        await db.insert(users).values({
          uid,
          email: cleanEmail,
          passwordHash: unreachableHash,
          fullName: cleanName,
          phone: cleanPhone || null,
          phoneVerified: false,
          emailVerified: false,
          role: requestedRole,
          accountStatus: 'PENDING',
          planId: 'plan_vip',
          businessName: 'ZAVORA Platform Staff',
          customPermissionsJson: JSON.stringify(derivedPerms),
          internalNotes: `Invited by ${req.user!.email} on ${now.toISOString()}`,
        });

        const list = await readFeatureJson<StoredStaffInvite[]>(STAFF_INVITES_KEY, []);
        const newInvite: StoredStaffInvite = {
          uid,
          email: cleanEmail,
          fullName: cleanName,
          phone: cleanPhone || null,
          role: requestedRole,
          tokenHash,
          invitedByUid: req.user!.uid,
          invitedByEmail: req.user!.email,
          createdAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          status: 'PENDING',
        };
        await writeFeatureJson(
          STAFF_INVITES_KEY,
          'Staff Email Invitations',
          'স্টাফ ইমেইল ইনভাইট',
          [newInvite, ...list].slice(0, 200)
        );

        await recordAuditLog({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email,
          actorRole: req.user!.role,
          action: 'INVITE_STAFF_BY_EMAIL',
          targetEntity: 'users',
          targetId: uid,
          details: `Invited ${cleanName} (${cleanEmail}) as ${requestedRole} (48h one-time link)`,
        });

        const invitePath = `/admin/accept-invite?token=${encodeURIComponent(plainToken)}`;
        res.status(201).json({
          ok: true,
          invite: {
            uid,
            email: cleanEmail,
            fullName: cleanName,
            role: requestedRole,
            expiresAt: expiresAt.toISOString(),
            status: 'PENDING',
          },
          invitePath,
          emailDeliveryNoteBn:
            'ইমেইল সার্ভিস কনফিগার করা না থাকলে নিচের এককালীন ইনভাইট লিংকটি কপি করে স্টাফকে নিরাপদে পাঠান (৪৮ ঘণ্টা মেয়াদ)।',
        });
      } catch (error) {
        console.error('POST /api/admin/staff/invite error:', error);
        res.status(500).json({ error: 'স্টাফ ইনভাইট তৈরি করা যায়নি।' });
      }
    }
  );

  app.delete(
    '/api/admin/staff/invites/:uid',
    requireAuth,
    requireAdminPermission('manage_users_permissions'),
    async (req: AuthRequest, res: Response) => {
      try {
        const targetUid = String(req.params.uid || '').trim();
        const list = await readFeatureJson<StoredStaffInvite[]>(STAFF_INVITES_KEY, []);
        const idx = list.findIndex((item) => item.uid === targetUid && item.status === 'PENDING');
        if (idx === -1) {
          return res.status(404).json({ error: 'অপেক্ষমাণ ইনভাইট পাওয়া যায়নি।' });
        }
        list[idx] = { ...list[idx], status: 'REVOKED' };
        await writeFeatureJson(
          STAFF_INVITES_KEY,
          'Staff Email Invitations',
          'স্টাফ ইমেইল ইনভাইট',
          list
        );
        await db
          .update(users)
          .set({ accountStatus: 'DISABLED', updatedAt: new Date() })
          .where(eq(users.uid, targetUid));

        await recordAuditLog({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email,
          actorRole: req.user!.role,
          action: 'REVOKE_STAFF_INVITE',
          targetEntity: 'users',
          targetId: targetUid,
          details: `Revoked pending staff invite for ${list[idx].email}`,
        });

        res.json({ ok: true });
      } catch (error) {
        console.error('DELETE /api/admin/staff/invites/:uid error:', error);
        res.status(500).json({ error: 'ইনভাইট বাতিল করা যায়নি।' });
      }
    }
  );

  // Public: invited staff sets their own password to activate their account
  app.post('/api/admin/staff/accept-invite', async (req: Request, res: Response) => {
    try {
      const rawToken = String(req.body?.token || '').trim();
      const newPassword = String(req.body?.password || '');
      if (!rawToken || rawToken.length < 20) {
        return res.status(400).json({ error: 'ইনভাইট লিংকটি সঠিক নয়।' });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      }

      const incomingHash = sha256Hex(rawToken);
      const list = await readFeatureJson<StoredStaffInvite[]>(STAFF_INVITES_KEY, []);
      const idx = list.findIndex(
        (item) =>
          item.status === 'PENDING' && verifyHashTimingSafe(item.tokenHash, incomingHash)
      );
      if (idx === -1) {
        return res.status(400).json({ error: 'ইনভাইট লিংকটি মেয়াদোত্তীর্ণ বা আগেই ব্যবহৃত হয়েছে।' });
      }

      const invite = list[idx];
      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: 'এই ইনভাইট লিংকটির মেয়াদ শেষ হয়ে গেছে।' });
      }

      await db
        .update(users)
        .set({
          passwordHash: hashPassword(newPassword),
          emailVerified: true,
          accountStatus: 'APPROVED',
          updatedAt: new Date(),
        })
        .where(eq(users.uid, invite.uid));

      list[idx] = { ...invite, status: 'ACCEPTED', acceptedAt: new Date().toISOString() };
      await writeFeatureJson(
        STAFF_INVITES_KEY,
        'Staff Email Invitations',
        'স্টাফ ইমেইল ইনভাইট',
        list
      );

      await recordAuditLog({
        actorUid: invite.uid,
        actorEmail: invite.email,
        actorRole: invite.role,
        action: 'ACCEPT_STAFF_INVITE',
        targetEntity: 'users',
        targetId: invite.uid,
        details: `Staff member ${invite.email} accepted invite and activated account`,
      });

      res.json({ ok: true, email: invite.email });
    } catch (error) {
      console.error('POST /api/admin/staff/accept-invite error:', error);
      res.status(500).json({ error: 'অ্যাকাউন্ট সক্রিয় করা যায়নি।' });
    }
  });

  // =========================================================================
  // 4. REAL SETTINGS & SECURITY (2FA, MAINTENANCE, PASSWORD CHANGE, SESSION)
  // =========================================================================
  app.get(
    '/api/admin/security/settings',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const [maint, twoFaMap] = await Promise.all([
          readFeatureJson<MaintenanceConfig>(MAINTENANCE_MODE_KEY, {
            enabled: false,
            messageBn: 'সিস্টেম রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
          }),
          readFeatureJson<Record<string, StoredTwoFactorRecord>>(ADMIN_2FA_KEY, {}),
        ]);
        const myTwoFa = twoFaMap[req.user!.uid];
        const forwardedIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
        res.json({
          ok: true,
          maintenance: maint,
          twoFactor: {
            enabled: Boolean(myTwoFa?.enabled),
            enabledAt: myTwoFa?.enabledAt || null,
          },
          currentSession: {
            uid: req.user!.uid,
            email: req.user!.email,
            role: req.user!.role,
            ipAddress: forwardedIp || req.socket?.remoteAddress || 'অজানা',
            userAgent: String(req.headers['user-agent'] || 'অজানা ব্রাউজার').slice(0, 180),
          },
        });
      } catch (error) {
        console.error('GET /api/admin/security/settings error:', error);
        res.status(500).json({ error: 'সিকিউরিটি সেটিংস লোড করা যায়নি।' });
      }
    }
  );

  app.put(
    '/api/admin/security/maintenance',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const enabled = Boolean(req.body?.enabled);
        const messageBn = String(
          req.body?.messageBn || 'সিস্টেম রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
        )
          .trim()
          .slice(0, 300);

        const next: MaintenanceConfig = {
          enabled,
          messageBn,
          updatedAt: new Date().toISOString(),
          updatedBy: req.user!.email,
        };
        await writeFeatureJson(
          MAINTENANCE_MODE_KEY,
          'Platform Maintenance Mode',
          'প্ল্যাটফর্ম মেইনটেন্যান্স মোড',
          next,
          !enabled
        );

        await recordAuditLog({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email,
          actorRole: req.user!.role,
          action: enabled ? 'ENABLE_MAINTENANCE_MODE' : 'DISABLE_MAINTENANCE_MODE',
          targetEntity: 'settings',
          targetId: MAINTENANCE_MODE_KEY,
          details: `Maintenance mode ${enabled ? 'enabled' : 'disabled'} by ${req.user!.email}`,
        });

        res.json({ ok: true, maintenance: next });
      } catch (error) {
        console.error('PUT /api/admin/security/maintenance error:', error);
        res.status(500).json({ error: 'মেইনটেন্যান্স মোড সংরক্ষণ করা যায়নি।' });
      }
    }
  );

  app.post(
    '/api/admin/security/change-password',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const currentPassword = String(req.body?.currentPassword || '');
        const newPassword = String(req.body?.newPassword || '');
        if (!currentPassword || !newPassword) {
          return res.status(400).json({ error: 'বর্তমান এবং নতুন পাসওয়ার্ড দুটিই দিন।' });
        }
        if (newPassword.length < 8) {
          return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
        }
        if (currentPassword === newPassword) {
          return res.status(400).json({ error: 'নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ডের চেয়ে আলাদা হতে হবে।' });
        }

        const [me] = await db
          .select()
          .from(users)
          .where(eq(users.uid, req.user!.uid))
          .limit(1);
        if (!me || !verifyPassword(currentPassword, me.passwordHash)) {
          return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
        }

        await db
          .update(users)
          .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
          .where(eq(users.uid, me.uid));

        await recordAuditLog({
          actorUid: me.uid,
          actorEmail: me.email,
          actorRole: me.role,
          action: 'ADMIN_PASSWORD_CHANGED',
          targetEntity: 'users',
          targetId: me.uid,
          details: `Admin ${me.email} changed their own account password`,
        });

        res.json({ ok: true });
      } catch (error) {
        console.error('POST /api/admin/security/change-password error:', error);
        res.status(500).json({ error: 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' });
      }
    }
  );

  app.post(
    '/api/admin/security/2fa/setup',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const secretBase32 = encodeBase32(crypto.randomBytes(20));
        const map = await readFeatureJson<Record<string, StoredTwoFactorRecord>>(ADMIN_2FA_KEY, {});
        map[req.user!.uid] = {
          enabled: Boolean(map[req.user!.uid]?.enabled),
          secretEncrypted: map[req.user!.uid]?.secretEncrypted || '',
          pendingSecretEncrypted: encryptSecret(secretBase32),
          enabledAt: map[req.user!.uid]?.enabledAt,
        };
        await writeFeatureJson(
          ADMIN_2FA_KEY,
          'Admin 2FA TOTP Settings',
          'অ্যাডমিন টু-ফ্যাক্টর সিকিউরিটি',
          map
        );
        const label = encodeURIComponent(`Zavora Admin:${req.user!.email}`);
        const otpauthUri = `otpauth://totp/${label}?secret=${secretBase32}&issuer=Zavora%20Express`;
        res.json({ ok: true, secret: secretBase32, otpauthUri });
      } catch (error) {
        console.error('POST /api/admin/security/2fa/setup error:', error);
        res.status(500).json({ error: '2FA সেটআপ শুরু করা যায়নি।' });
      }
    }
  );

  app.post(
    '/api/admin/security/2fa/enable',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const code = String(req.body?.code || '').trim();
        const map = await readFeatureJson<Record<string, StoredTwoFactorRecord>>(ADMIN_2FA_KEY, {});
        const rec = map[req.user!.uid];
        if (!rec?.pendingSecretEncrypted) {
          return res.status(400).json({ error: 'প্রথমে 2FA সেটআপ শুরু করুন।' });
        }
        const secret = decryptSecret(rec.pendingSecretEncrypted);
        if (!secret || !verifyTotpCode(secret, code)) {
          return res.status(400).json({ error: 'অথেনটিকেটর কোডটি সঠিক নয়। আবার চেষ্টা করুন।' });
        }
        map[req.user!.uid] = {
          enabled: true,
          secretEncrypted: rec.pendingSecretEncrypted,
          enabledAt: new Date().toISOString(),
        };
        await writeFeatureJson(
          ADMIN_2FA_KEY,
          'Admin 2FA TOTP Settings',
          'অ্যাডমিন টু-ফ্যাক্টর সিকিউরিটি',
          map
        );
        await recordAuditLog({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email,
          actorRole: req.user!.role,
          action: 'ENABLE_ADMIN_2FA',
          targetEntity: 'users',
          targetId: req.user!.uid,
          details: `Admin ${req.user!.email} enabled TOTP two-factor authentication`,
        });
        res.json({ ok: true, enabled: true });
      } catch (error) {
        console.error('POST /api/admin/security/2fa/enable error:', error);
        res.status(500).json({ error: '2FA চালু করা যায়নি।' });
      }
    }
  );

  app.post(
    '/api/admin/security/2fa/disable',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const password = String(req.body?.password || '');
        const [me] = await db
          .select()
          .from(users)
          .where(eq(users.uid, req.user!.uid))
          .limit(1);
        if (!me || !verifyPassword(password, me.passwordHash)) {
          return res.status(400).json({ error: '2FA বন্ধ করতে বর্তমান সঠিক পাসওয়ার্ড দিন।' });
        }
        const map = await readFeatureJson<Record<string, StoredTwoFactorRecord>>(ADMIN_2FA_KEY, {});
        delete map[req.user!.uid];
        await writeFeatureJson(
          ADMIN_2FA_KEY,
          'Admin 2FA TOTP Settings',
          'অ্যাডমিন টু-ফ্যাক্টর সিকিউরিটি',
          map
        );
        await recordAuditLog({
          actorUid: me.uid,
          actorEmail: me.email,
          actorRole: me.role,
          action: 'DISABLE_ADMIN_2FA',
          targetEntity: 'users',
          targetId: me.uid,
          details: `Admin ${me.email} disabled TOTP two-factor authentication`,
        });
        res.json({ ok: true, enabled: false });
      } catch (error) {
        console.error('POST /api/admin/security/2fa/disable error:', error);
        res.status(500).json({ error: '2FA বন্ধ করা যায়নি।' });
      }
    }
  );
}
