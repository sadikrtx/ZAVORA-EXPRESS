import type { Express, RequestHandler } from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import { eq, desc, and, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  customerSupportTickets,
  supportTicketReplies,
  guidelinePages,
  learningItems,
  learningProgress,
  customPrintOrders,
  utilityTransactions,
  freelanceServices,
  freelanceServiceOrders,
  featureRegistry,
  notifications,
  stores,
  brandSettings,
} from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  normalizeAppRole,
  normalizeBdMobileNumber,
  SUPPORT_TICKET_SUBJECTS,
  getSupportTicketStatusLabelBn,
  DEFAULT_SUPPORT_CONTACTS,
  sanitizeSupportContacts,
  GUIDELINE_CATEGORIES,
  getGuidelineCategoryLabelBn,
  DEFAULT_CUSTOM_PRINT_PRICES,
  sanitizeCustomPrintPrices,
  isCustomPrintConfigured,
  getCustomPrintTypeLabelBn,
  getCustomPrintStatusLabelBn,
  CUSTOM_PRINT_PRODUCT_TYPES,
  MOBILE_OPERATORS,
  BILL_PAY_TYPES,
  maskSecretApiKey,
  FREELANCE_CATEGORIES,
  getFreelanceApprovalLabelBn,
  getFreelanceOrderStatusLabelBn,
  sanitizeSafeHttpUrl,
  type SupportContactsConfig,
  type CustomPrintPricesConfig,
  type CustomPrintProductTypeKey,
} from '../utils/businessRules.ts';

export const SUPPORT_CONTACTS_CONFIG_KEY = 'platform_support_contacts_v1';
export const SUPPORT_TICKET_PRIORITIES_KEY = 'support_ticket_priorities_v1';
export const CUSTOM_PRINT_PRICES_CONFIG_KEY = 'custom_print_prices_v1';
export const UTILITY_RECHARGE_CONFIG_KEY = 'utility_recharge_config_v1';

export const PROMPT12_FEATURE_CONFIG_KEYS = [
  SUPPORT_CONTACTS_CONFIG_KEY,
  SUPPORT_TICKET_PRIORITIES_KEY,
  CUSTOM_PRINT_PRICES_CONFIG_KEY,
  UTILITY_RECHARGE_CONFIG_KEY,
] as const;

type TicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
function getTicketPriorityLabelBn(p?: string | null): string {
  const v = String(p || 'NORMAL').toUpperCase();
  if (v === 'URGENT') return 'অতি জরুরি';
  if (v === 'HIGH') return 'জরুরি';
  if (v === 'LOW') return 'সাধারণ';
  return 'মাঝারি';
}

interface StoredUtilityConfig {
  providerName: string;
  apiBaseUrl: string;
  apiKey: string;
  rechargeCommissionRatePct: number;
  billPayCommissionRatePct: number;
}

async function readFeatureJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const rows = await db
      .select({ userOverrides: featureRegistry.userOverrides })
      .from(featureRegistry)
      .where(eq(featureRegistry.key, key))
      .limit(1);
    if (rows.length === 0 || !rows[0].userOverrides) return fallback;
    return JSON.parse(rows[0].userOverrides) as T;
  } catch {
    return fallback;
  }
}

async function writeFeatureJson(key: string, nameEn: string, nameBn: string, payload: unknown): Promise<void> {
  const serialized = JSON.stringify(payload);
  const existing = await db
    .select({ key: featureRegistry.key })
    .from(featureRegistry)
    .where(eq(featureRegistry.key, key))
    .limit(1);
  if (existing.length > 0) {
    await db
      .update(featureRegistry)
      .set({ userOverrides: serialized, updatedAt: new Date() })
      .where(eq(featureRegistry.key, key));
  } else {
    await db.insert(featureRegistry).values({
      key,
      nameEn,
      nameBn,
      descriptionEn: `System configuration for ${nameEn}`,
      descriptionBn: `${nameBn} এর সিস্টেম কনফিগারেশন`,
      globalEnabled: true,
      allowedPlans: '[]',
      allowedRoles: '["SUPER_ADMIN"]',
      userOverrides: serialized,
      storeOverrides: '{}',
    });
  }
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
    return false;
  }
  return true;
}

async function validateExternalApiUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { ok: false, error: 'সঠিক API URL দিন।' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'সঠিক http/https API URL দিন।' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'শুধুমাত্র https অথবা http প্রোটোকল অনুমোদিত।' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host === '127.0.0.1' || host === '0.0.0.0') {
    return { ok: false, error: 'লোকাল বা প্রাইভেট ঠিকানা API URL হিসেবে ব্যবহার করা যাবে না।' };
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      return { ok: false, error: 'প্রাইভেট আইপি ঠিকানা অনুমোদিত নয়।' };
    }
  } else {
    try {
      const addrs = await dns.lookup(host, { all: true });
      if (!addrs.length || addrs.some((a) => isPrivateOrBlockedIp(a.address))) {
        return { ok: false, error: 'প্রাইভেট নেটওয়ার্ক হোস্ট অনুমোদিত নয়।' };
      }
    } catch {
      return { ok: false, error: 'API হোস্টনেম যাচাই করা যায়নি।' };
    }
  }
  return { ok: true, url: parsed };
}

function sanitizeImageOrDataUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) {
    const allowedPrefix = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
    if (allowedPrefix.test(trimmed) && trimmed.length <= 4 * 1024 * 1024) {
      return trimmed;
    }
    return '';
  }
  return sanitizeSafeHttpUrl(trimmed);
}

function makeOrderCode(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.floor(1000 + Math.random() * 8999);
  return `${prefix}-${ts}${rand}`;
}

export interface ServicesAndSupportDeps {
  requireAuth: RequestHandler;
  requireApprovedVendor: RequestHandler;
  requireAdminPermission: (perm: any) => RequestHandler;
  applyWalletLedgerEntry: (tx: any, params: any) => Promise<any>;
  loadAuthoritativeUserWallet: (executor: any, uid: string, role?: string | null) => Promise<any>;
  recordAuditLog: (entry: any) => Promise<void>;
  resolveStaffPermissions: (role: string, customJson?: string) => string[];
}

export function registerServicesAndSupportRoutes(app: Express, deps: ServicesAndSupportDeps) {
  const {
    requireAuth,
    requireApprovedVendor,
    requireAdminPermission,
    applyWalletLedgerEntry,
    loadAuthoritativeUserWallet,
    recordAuditLog,
    resolveStaffPermissions,
  } = deps;

  const ensureVendorRole: RequestHandler = (req: AuthRequest, res, next) => {
    const role = normalizeAppRole(req.user?.role || '');
    if (role !== 'seller' && role !== 'reseller') {
      return res.status(403).json({ error: 'এই সেকশনটি শুধুমাত্র সেলার এবং রিসেলারদের জন্য।' });
    }
    next();
  };

  const loadSupportContacts = async (): Promise<SupportContactsConfig> => {
    const raw = await readFeatureJson<Partial<SupportContactsConfig>>(SUPPORT_CONTACTS_CONFIG_KEY, DEFAULT_SUPPORT_CONTACTS);
    return sanitizeSupportContacts(raw);
  };

  const loadCustomPrintPrices = async (): Promise<CustomPrintPricesConfig> => {
    const raw = await readFeatureJson<Partial<CustomPrintPricesConfig>>(CUSTOM_PRINT_PRICES_CONFIG_KEY, DEFAULT_CUSTOM_PRINT_PRICES);
    return sanitizeCustomPrintPrices(raw);
  };

  const loadUtilityStoredConfig = async (): Promise<StoredUtilityConfig> => {
    const raw = await readFeatureJson<Partial<StoredUtilityConfig>>(UTILITY_RECHARGE_CONFIG_KEY, {});
    const envKey = String(process.env.UTILITY_RECHARGE_API_KEY || '').trim();
    const dbKey = String(raw?.apiKey || '').trim();
    const pct = (v: any) => {
      const n = Number(v || 0);
      if (!Number.isFinite(n) || n < 0) return 0;
      return Math.min(25, Math.round(n * 100) / 100);
    };
    return {
      providerName: String(raw?.providerName || '').trim().slice(0, 80),
      apiBaseUrl: String(raw?.apiBaseUrl || '').trim().slice(0, 240),
      apiKey: envKey || dbKey,
      rechargeCommissionRatePct: pct(raw?.rechargeCommissionRatePct),
      billPayCommissionRatePct: pct(raw?.billPayCommissionRatePct),
    };
  };

  const getVendorShopName = async (reqUser: NonNullable<AuthRequest['user']>): Promise<string> => {
    const myStores = await db
      .select({ name: stores.name, nameBn: stores.nameBn })
      .from(stores)
      .where(eq(stores.ownerUid, reqUser.uid))
      .limit(1);
    if (myStores.length > 0 && (myStores[0].nameBn || myStores[0].name)) {
      return String(myStores[0].nameBn || myStores[0].name).trim();
    }
    return String((reqUser as any).resellerStoreName || (reqUser as any).sellerStoreName || reqUser.fullName || 'Zavora Partner').trim();
  };

  // ==========================================================================
  // 1. সাপোর্ট টিকেট (Reseller/Seller + Admin Threading & Contacts)
  // ==========================================================================
  const handleListMyTickets = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const [tickets, contacts] = await Promise.all([
        db
          .select()
          .from(customerSupportTickets)
          .where(eq(customerSupportTickets.customerUid, uid))
          .orderBy(desc(customerSupportTickets.id)),
        loadSupportContacts(),
      ]);
      const formatted = tickets.map((t) => ({
        ...t,
        statusLabelBn: getSupportTicketStatusLabelBn(t.status),
      }));
      const unreadCount = formatted.filter((t) => Boolean(t.unreadByUser)).length;
      res.json({ tickets: formatted, contacts, unreadCount });
    } catch (error) {
      console.error('List support tickets error:', error);
      res.status(500).json({ error: 'সাপোর্ট টিকেট লোড করা যায়নি।' });
    }
  };

  const handleCreateMyTicket = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const rawCategory = String(req.body?.subjectCategory || '').trim();
      const subjectCategory = (SUPPORT_TICKET_SUBJECTS as readonly string[]).includes(rawCategory)
        ? rawCategory
        : 'অন্যান্য';
      const subjectInput = String(req.body?.subject || '').trim();
      const subject = subjectInput.length >= 2 ? subjectInput.slice(0, 140) : `${subjectCategory} সংক্রান্ত সহায়তা`;
      const message = String(req.body?.message || '').trim().slice(0, 3000);
      const orderNumber = String(req.body?.orderNumber || '').trim().slice(0, 60) || null;

      if (!message || message.length < 5) {
        return res.status(400).json({ error: 'আপনার সমস্যা বা বিস্তারিত বার্তা লিখুন (কমপক্ষে ৫ অক্ষর)।' });
      }

      const role = normalizeAppRole(req.user!.role);
      const reqType = role === 'seller' ? 'SELLER_SUPPORT' : 'RESELLER_SUPPORT';
      const phone =
        String((req.user as any).sellerMobile || (req.user as any).resellerMobile || (req.user as any).phone || '').trim() ||
        'N/A';

      const ticketNumber = makeOrderCode('TKT');
      const [inserted] = await db
        .insert(customerSupportTickets)
        .values({
          ticketNumber,
          customerUid: uid,
          customerName: req.user!.fullName,
          customerPhone: phone,
          customerEmail: req.user!.email,
          customerOrderNumber: orderNumber,
          requestType: reqType,
          subjectCategory,
          subject,
          message,
          status: 'OPEN',
          unreadByAdmin: true,
          unreadByUser: false,
          updatedAt: new Date(),
        })
        .returning();

      await db.insert(supportTicketReplies).values({
        ticketId: inserted.id,
        senderUid: uid,
        senderName: req.user!.fullName,
        senderRole: 'USER',
        message,
      });

      await db.insert(notifications).values({
        recipientUid: 'usr_super_admin',
        titleEn: `New Support Ticket: ${ticketNumber}`,
        titleBn: `নতুন সাপোর্ট টিকেট: ${ticketNumber}`,
        messageEn: `${req.user!.fullName} (${role}) opened ticket "${subject}".`,
        messageBn: `${req.user!.fullName} (${role === 'seller' ? 'সেলার' : 'রিসেলার'}) টিকেট খুলেছেন: "${subjectCategory}" — ${subject}`,
        category: 'SUPPORT',
        isRead: false,
      });

      res.status(201).json({
        ticket: { ...inserted, statusLabelBn: getSupportTicketStatusLabelBn(inserted.status) },
      });
    } catch (error) {
      console.error('Create support ticket error:', error);
      res.status(500).json({ error: 'সাপোর্ট টিকেট জমা দেওয়া যায়নি।' });
    }
  };

  const handleGetMyTicketThread = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const ticketId = Number(req.params.id);
      if (!Number.isFinite(ticketId) || ticketId <= 0) {
        return res.status(400).json({ error: 'সঠিক টিকেট আইডি দিন।' });
      }
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(and(eq(customerSupportTickets.id, ticketId), eq(customerSupportTickets.customerUid, uid)))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const ticket = rows[0];
      if (ticket.unreadByUser) {
        await db
          .update(customerSupportTickets)
          .set({ unreadByUser: false })
          .where(eq(customerSupportTickets.id, ticketId));
      }
      const replies = await db
        .select()
        .from(supportTicketReplies)
        .where(eq(supportTicketReplies.ticketId, ticketId))
        .orderBy(supportTicketReplies.id);

      const finalReplies =
        replies.length > 0
          ? replies
          : [
              {
                id: 0,
                ticketId: ticket.id,
                senderUid: ticket.customerUid || uid,
                senderName: ticket.customerName,
                senderRole: 'USER',
                message: ticket.message,
                createdAt: ticket.createdAt,
              },
            ];
      res.json({
        ticket: { ...ticket, unreadByUser: false, statusLabelBn: getSupportTicketStatusLabelBn(ticket.status) },
        replies: finalReplies,
      });
    } catch (error) {
      console.error('Get ticket thread error:', error);
      res.status(500).json({ error: 'টিকেটের বিস্তারিত লোড করা যায়নি।' });
    }
  };

  const handleReplyMyTicket = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const ticketId = Number(req.params.id);
      const message = String(req.body?.message || '').trim().slice(0, 3000);
      if (!Number.isFinite(ticketId) || ticketId <= 0) {
        return res.status(400).json({ error: 'সঠিক টিকেট আইডি দিন।' });
      }
      if (!message || message.length < 2) {
        return res.status(400).json({ error: 'উত্তর লিখুন।' });
      }
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(and(eq(customerSupportTickets.id, ticketId), eq(customerSupportTickets.customerUid, uid)))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const ticket = rows[0];
      if (String(ticket.status).toUpperCase() === 'CLOSED') {
        return res.status(400).json({ error: 'এই টিকেটটি বন্ধ করা হয়েছে। নতুন উত্তর দেওয়া যাবে না।' });
      }
      const [reply] = await db
        .insert(supportTicketReplies)
        .values({
          ticketId,
          senderUid: uid,
          senderName: req.user!.fullName,
          senderRole: 'USER',
          message,
        })
        .returning();
      const [updatedTicket] = await db
        .update(customerSupportTickets)
        .set({
          status: 'OPEN',
          unreadByAdmin: true,
          unreadByUser: false,
          updatedAt: new Date(),
        })
        .where(eq(customerSupportTickets.id, ticketId))
        .returning();
      await db.insert(notifications).values({
        recipientUid: 'usr_super_admin',
        titleEn: `Ticket Reply: ${ticket.ticketNumber}`,
        titleBn: `টিকেটে নতুন উত্তর: ${ticket.ticketNumber}`,
        messageEn: `${req.user!.fullName} replied on ticket ${ticket.ticketNumber}.`,
        messageBn: `${req.user!.fullName} টিকেট #${ticket.ticketNumber}-এ নতুন উত্তর দিয়েছেন।`,
        category: 'SUPPORT',
        isRead: false,
      });
      res.status(201).json({
        reply,
        ticket: { ...updatedTicket, statusLabelBn: getSupportTicketStatusLabelBn(updatedTicket.status) },
      });
    } catch (error) {
      console.error('Reply ticket error:', error);
      res.status(500).json({ error: 'উত্তর পাঠানো যায়নি।' });
    }
  };

  const handleCloseMyTicket = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const ticketId = Number(req.params.id);
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(and(eq(customerSupportTickets.id, ticketId), eq(customerSupportTickets.customerUid, uid)))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const [updated] = await db
        .update(customerSupportTickets)
        .set({ status: 'CLOSED', closedAt: new Date(), unreadByUser: false, updatedAt: new Date() })
        .where(eq(customerSupportTickets.id, ticketId))
        .returning();
      res.json({ ticket: { ...updated, statusLabelBn: getSupportTicketStatusLabelBn(updated.status) } });
    } catch (error) {
      console.error('Close ticket error:', error);
      res.status(500).json({ error: 'টিকেট বন্ধ করা যায়নি।' });
    }
  };

  for (const prefix of ['/api/reseller', '/api/seller']) {
    app.get(`${prefix}/support-tickets`, requireAuth, requireApprovedVendor, ensureVendorRole, handleListMyTickets);
    app.post(`${prefix}/support-tickets`, requireAuth, requireApprovedVendor, ensureVendorRole, handleCreateMyTicket);
    app.get(`${prefix}/support-tickets/:id`, requireAuth, requireApprovedVendor, ensureVendorRole, handleGetMyTicketThread);
    app.post(`${prefix}/support-tickets/:id/replies`, requireAuth, requireApprovedVendor, ensureVendorRole, handleReplyMyTicket);
    app.post(`${prefix}/support-tickets/:id/close`, requireAuth, requireApprovedVendor, ensureVendorRole, handleCloseMyTicket);
  }

  // Admin Support Inbox
  app.get('/api/admin/support-tickets', requireAuth, requireAdminPermission('view'), async (req: AuthRequest, res) => {
    try {
      const statusFilter = String(req.query.status || 'ALL').toUpperCase();
      const subjectFilter = String(req.query.subjectCategory || 'ALL').trim();
      const search = String(req.query.search || '').trim().toLowerCase();

      const priorityFilter = String(req.query.priority || 'ALL').toUpperCase();
      const [allTickets, contacts, priorityMap] = await Promise.all([
        db.select().from(customerSupportTickets).orderBy(desc(customerSupportTickets.id)),
        loadSupportContacts(),
        readFeatureJson<Record<string, TicketPriority>>(SUPPORT_TICKET_PRIORITIES_KEY, {}),
      ]);

      const unreadCount = allTickets.filter((t) => Boolean(t.unreadByAdmin)).length;
      const filtered = allTickets
        .map((t) => {
          const priority = (priorityMap?.[String(t.id)] || 'NORMAL').toUpperCase() as TicketPriority;
          return {
            ...t,
            priority,
            priorityLabelBn: getTicketPriorityLabelBn(priority),
            statusLabelBn: getSupportTicketStatusLabelBn(t.status),
          };
        })
        .filter((t) => {
          const st = String(t.status || 'OPEN').toUpperCase();
          if (statusFilter === 'OPEN' && st !== 'OPEN') return false;
          if (statusFilter === 'IN_REVIEW' && st !== 'IN_REVIEW') return false;
          if (statusFilter === 'ANSWERED' && st !== 'ANSWERED' && st !== 'IN_REVIEW') return false;
          if (statusFilter === 'CLOSED' && st !== 'CLOSED' && st !== 'RESOLVED') return false;
          if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
          if (subjectFilter !== 'ALL' && (t.subjectCategory || 'অন্যান্য') !== subjectFilter) return false;
          if (search) {
            const hay = `${t.ticketNumber} ${t.subject} ${t.customerName} ${t.customerPhone || ''} ${t.customerOrderNumber || ''}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        });

      res.json({ tickets: filtered, totalCount: allTickets.length, unreadCount, contacts });
    } catch (error) {
      console.error('Admin list support tickets error:', error);
      res.status(500).json({ error: 'সাপোর্ট ইনবক্স লোড করা যায়নি।' });
    }
  });

  app.get('/api/admin/support-tickets/:id', requireAuth, requireAdminPermission('view'), async (req: AuthRequest, res) => {
    try {
      const ticketId = Number(req.params.id);
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(eq(customerSupportTickets.id, ticketId))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const ticket = rows[0];
      if (ticket.unreadByAdmin) {
        await db
          .update(customerSupportTickets)
          .set({ unreadByAdmin: false })
          .where(eq(customerSupportTickets.id, ticketId));
      }
      const replies = await db
        .select()
        .from(supportTicketReplies)
        .where(eq(supportTicketReplies.ticketId, ticketId))
        .orderBy(supportTicketReplies.id);
      const finalReplies =
        replies.length > 0
          ? replies
          : [
              {
                id: 0,
                ticketId: ticket.id,
                senderUid: ticket.customerUid || '',
                senderName: ticket.customerName,
                senderRole: 'USER',
                message: ticket.message,
                createdAt: ticket.createdAt,
              },
            ];
      res.json({
        ticket: { ...ticket, unreadByAdmin: false, statusLabelBn: getSupportTicketStatusLabelBn(ticket.status) },
        replies: finalReplies,
      });
    } catch (error) {
      console.error('Admin ticket thread error:', error);
      res.status(500).json({ error: 'টিকেট থ্রেড লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/support-tickets/:id/replies', requireAuth, requireAdminPermission('view'), async (req: AuthRequest, res) => {
    try {
      const ticketId = Number(req.params.id);
      const message = String(req.body?.message || '').trim().slice(0, 3000);
      if (!message || message.length < 2) {
        return res.status(400).json({ error: 'উত্তর লিখুন।' });
      }
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(eq(customerSupportTickets.id, ticketId))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const ticket = rows[0];
      const [reply] = await db
        .insert(supportTicketReplies)
        .values({
          ticketId,
          senderUid: req.user!.uid,
          senderName: req.user!.fullName || 'Zavora Support Team',
          senderRole: 'ADMIN',
          message,
        })
        .returning();
      const [updated] = await db
        .update(customerSupportTickets)
        .set({
          status: 'ANSWERED',
          unreadByAdmin: false,
          unreadByUser: true,
          resolutionNote: message.slice(0, 500),
          updatedAt: new Date(),
        })
        .where(eq(customerSupportTickets.id, ticketId))
        .returning();

      if (ticket.customerUid) {
        await db.insert(notifications).values({
          recipientUid: ticket.customerUid,
          titleEn: `Admin Replied: ${ticket.ticketNumber}`,
          titleBn: `সাপোর্ট টিকেটে উত্তর এসেছে`,
          messageEn: `Support team replied to ticket #${ticket.ticketNumber}.`,
          messageBn: `আপনার সাপোর্ট টিকেট #${ticket.ticketNumber} (${ticket.subject})-এ অ্যাডমিন উত্তর দিয়েছেন।`,
          category: 'SUPPORT',
          isRead: false,
        });
      }

      res.status(201).json({
        reply,
        ticket: { ...updated, statusLabelBn: getSupportTicketStatusLabelBn(updated.status) },
      });
    } catch (error) {
      console.error('Admin reply ticket error:', error);
      res.status(500).json({ error: 'উত্তর পাঠানো যায়নি।' });
    }
  });

  app.post('/api/admin/support-tickets/:id/status', requireAuth, requireAdminPermission('view'), async (req: AuthRequest, res) => {
    try {
      const ticketId = Number(req.params.id);
      const nextStatusRaw = String(req.body?.status || '').toUpperCase();
      const allowedStatuses = ['OPEN', 'IN_REVIEW', 'ANSWERED', 'RESOLVED', 'CLOSED'];
      const nextStatus = allowedStatuses.includes(nextStatusRaw) ? nextStatusRaw : 'OPEN';
      const rows = await db
        .select()
        .from(customerSupportTickets)
        .where(eq(customerSupportTickets.id, ticketId))
        .limit(1);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const ticket = rows[0];
      const [updated] = await db
        .update(customerSupportTickets)
        .set({
          status: nextStatus,
          closedAt: nextStatus === 'CLOSED' ? new Date() : null,
          unreadByAdmin: false,
          unreadByUser: true,
          updatedAt: new Date(),
        })
        .where(eq(customerSupportTickets.id, ticketId))
        .returning();

      if (ticket.customerUid) {
        await db.insert(notifications).values({
          recipientUid: ticket.customerUid,
          titleEn: nextStatus === 'CLOSED' ? `Ticket Closed: ${ticket.ticketNumber}` : `Ticket Reopened: ${ticket.ticketNumber}`,
          titleBn: nextStatus === 'CLOSED' ? `সাপোর্ট টিকেট বন্ধ হয়েছে` : `সাপোর্ট টিকেট পুনরায় খোলা হয়েছে`,
          messageEn: `Ticket #${ticket.ticketNumber} status changed to ${nextStatus}.`,
          messageBn: `আপনার টিকেট #${ticket.ticketNumber} এর অবস্থা এখন: ${getSupportTicketStatusLabelBn(nextStatus)}।`,
          category: 'SUPPORT',
          isRead: false,
        });
      }
      res.json({ ticket: { ...updated, statusLabelBn: getSupportTicketStatusLabelBn(updated.status) } });
    } catch (error) {
      console.error('Admin update ticket status error:', error);
      res.status(500).json({ error: 'টিকেট স্ট্যাটাস পরিবর্তন করা যায়নি।' });
    }
  });

  app.post('/api/admin/support-tickets/:id/priority', requireAuth, requireAdminPermission('view'), async (req: AuthRequest, res) => {
    try {
      const ticketId = Number(req.params.id);
      const rawPriority = String(req.body?.priority || 'NORMAL').toUpperCase();
      const allowed: TicketPriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
      if (!allowed.includes(rawPriority as TicketPriority)) {
        return res.status(400).json({ error: 'সঠিক অগ্রাধিকার নির্বাচন করুন।' });
      }
      const existingRows = await db
        .select({ id: customerSupportTickets.id })
        .from(customerSupportTickets)
        .where(eq(customerSupportTickets.id, ticketId))
        .limit(1);
      if (existingRows.length === 0) {
        return res.status(404).json({ error: 'টিকেট পাওয়া যায়নি।' });
      }
      const currentMap = await readFeatureJson<Record<string, TicketPriority>>(SUPPORT_TICKET_PRIORITIES_KEY, {});
      const nextMap: Record<string, TicketPriority> = { ...(currentMap || {}), [String(ticketId)]: rawPriority as TicketPriority };
      await writeFeatureJson(
        SUPPORT_TICKET_PRIORITIES_KEY,
        'Support Ticket Priorities',
        'সাপোর্ট টিকেট অগ্রাধিকার',
        nextMap
      );
      res.json({
        ticketId,
        priority: rawPriority,
        priorityLabelBn: getTicketPriorityLabelBn(rawPriority),
      });
    } catch (error) {
      console.error('Admin update ticket priority error:', error);
      res.status(500).json({ error: 'অগ্রাধিকার পরিবর্তন করা যায়নি।' });
    }
  });

  app.put('/api/admin/support-contacts', requireAuth, requireAdminPermission('edit'), async (req: AuthRequest, res) => {
    try {
      const cleaned = sanitizeSupportContacts(req.body || {});
      await writeFeatureJson(
        SUPPORT_CONTACTS_CONFIG_KEY,
        'Support Contact Channels',
        'সাপোর্ট যোগাযোগ তথ্য',
        cleaned
      );

      // Sync edited contact/hotline fields directly into brandSettings so site footer reflects them immediately
      let footerSynced = false;
      try {
        const existingBrand = await db
          .select()
          .from(brandSettings)
          .where(eq(brandSettings.id, 'default'))
          .limit(1);
        const safeFb = sanitizeSafeHttpUrl(cleaned.facebook) || '';
        const safeTg = sanitizeSafeHttpUrl(cleaned.telegram) || '';
        if (existingBrand.length > 0) {
          await db
            .update(brandSettings)
            .set({
              hotline: String(cleaned.hotline || '').trim().slice(0, 40),
              whatsapp: String(cleaned.whatsapp || '').trim().slice(0, 40),
              email: String(cleaned.email || '').trim().slice(0, 120),
              facebookUrl: safeFb,
              telegramUrl: safeTg,
              updatedByUid: req.user!.uid,
              updatedAt: new Date(),
            })
            .where(eq(brandSettings.id, 'default'));
          footerSynced = true;
        }
      } catch (syncErr) {
        console.warn('Could not sync support contacts to brandSettings footer:', syncErr);
      }

      const missingFields = (['hotline', 'email', 'whatsapp', 'facebook'] as const).filter(
        (k) => !String((cleaned as any)[k] || '').trim()
      );

      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'UPDATE_SUPPORT_CONTACTS',
        targetEntity: 'feature_registry',
        targetId: SUPPORT_CONTACTS_CONFIG_KEY,
        details: `Updated platform support contact channels (footerSynced=${footerSynced})`,
      });
      res.json({ contacts: cleaned, footerSynced, missingFields });
    } catch (error) {
      console.error('Update support contacts error:', error);
      res.status(500).json({ error: 'সাপোর্ট যোগাযোগ তথ্য সংরক্ষণ করা যায়নি।' });
    }
  });

  // ==========================================================================
  // 2. সেলস গাইডলাইন + লার্নিং (Admin Managed + Per-User Progress)
  // ==========================================================================
  const handleListGuidelines = async (req: AuthRequest, res: any) => {
    try {
      const search = String(req.query.search || '').trim().toLowerCase();
      const cat = String(req.query.category || 'ALL').toUpperCase();
      const rows = await db
        .select()
        .from(guidelinePages)
        .where(eq(guidelinePages.isPublished, true))
        .orderBy(guidelinePages.displayOrder, desc(guidelinePages.id));

      const filtered = rows
        .filter((g) => {
          if (cat !== 'ALL' && g.category !== cat) return false;
          if (search) {
            const hay = `${g.titleBn} ${g.contentBn} ${getGuidelineCategoryLabelBn(g.category)}`.toLowerCase();
            if (!hay.includes(search)) return false;
          }
          return true;
        })
        .map((g) => ({ ...g, categoryLabelBn: getGuidelineCategoryLabelBn(g.category) }));
      res.json({ guidelines: filtered, categories: GUIDELINE_CATEGORIES });
    } catch (error) {
      console.error('List guidelines error:', error);
      res.status(500).json({ error: 'গাইডলাইন লোড করা যায়নি।' });
    }
  };

  const handleListLearning = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const [items, progressRows] = await Promise.all([
        db
          .select()
          .from(learningItems)
          .where(eq(learningItems.isPublished, true))
          .orderBy(learningItems.displayOrder, desc(learningItems.id)),
        db
          .select({ learningItemId: learningProgress.learningItemId })
          .from(learningProgress)
          .where(eq(learningProgress.userUid, uid)),
      ]);
      const watchedSet = new Set(progressRows.map((p) => p.learningItemId));
      res.json({
        items: items.map((item) => ({
          ...item,
          isWatched: watchedSet.has(item.id),
        })),
        watchedCount: items.filter((i) => watchedSet.has(i.id)).length,
        totalCount: items.length,
      });
    } catch (error) {
      console.error('List learning error:', error);
      res.status(500).json({ error: 'লার্নিং কনটেন্ট লোড করা যায়নি।' });
    }
  };

  const handleToggleLearningWatched = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const itemId = Number(req.params.id);
      if (!Number.isFinite(itemId) || itemId <= 0) {
        return res.status(400).json({ error: 'সঠিক লার্নিং আইটেম নির্বাচন করুন।' });
      }
      const exists = await db
        .select({ id: learningItems.id })
        .from(learningItems)
        .where(eq(learningItems.id, itemId))
        .limit(1);
      if (exists.length === 0) {
        return res.status(404).json({ error: 'লার্নিং কনটেন্ট পাওয়া যায়নি।' });
      }
      const cur = await db
        .select()
        .from(learningProgress)
        .where(and(eq(learningProgress.userUid, uid), eq(learningProgress.learningItemId, itemId)))
        .limit(1);
      let isWatched = false;
      if (cur.length > 0) {
        await db.delete(learningProgress).where(eq(learningProgress.id, cur[0].id));
        isWatched = false;
      } else {
        await db.insert(learningProgress).values({ userUid: uid, learningItemId: itemId });
        isWatched = true;
      }
      res.json({ itemId, isWatched });
    } catch (error) {
      console.error('Toggle learning watched error:', error);
      res.status(500).json({ error: 'প্রগ্রেস সংরক্ষণ করা যায়নি।' });
    }
  };

  for (const prefix of ['/api/vendor', '/api/reseller', '/api/seller']) {
    app.get(`${prefix}/guidelines`, requireAuth, requireApprovedVendor, ensureVendorRole, handleListGuidelines);
    app.get(`${prefix}/learning`, requireAuth, requireApprovedVendor, ensureVendorRole, handleListLearning);
    app.post(`${prefix}/learning/:id/toggle-watched`, requireAuth, requireApprovedVendor, ensureVendorRole, handleToggleLearningWatched);
  }

  // Admin Guidelines CRUD
  app.get('/api/admin/guidelines', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(guidelinePages)
        .orderBy(guidelinePages.displayOrder, desc(guidelinePages.id));
      res.json({ guidelines: rows.map((g) => ({ ...g, categoryLabelBn: getGuidelineCategoryLabelBn(g.category) })) });
    } catch (error) {
      console.error('Admin list guidelines error:', error);
      res.status(500).json({ error: 'গাইডলাইন লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/guidelines', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 180);
      const contentBn = String(req.body?.contentBn || '').trim().slice(0, 20000);
      const category = String(req.body?.category || 'HOW_TO_SELL').toUpperCase();
      const videoUrl = sanitizeSafeHttpUrl(req.body?.videoUrl || '') || null;
      const displayOrder = Math.max(1, Math.round(Number(req.body?.displayOrder || 1)));
      const isPublished = req.body?.isPublished !== false;
      if (!titleBn || !contentBn) {
        return res.status(400).json({ error: 'শিরোনাম এবং বাংলা কনটেন্ট আবশ্যক।' });
      }
      const slug = `${titleBn.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'guide'}-${Date.now().toString(36)}`.slice(0, 80);
      const [created] = await db
        .insert(guidelinePages)
        .values({ slug, titleBn, category, contentBn, videoUrl, displayOrder, isPublished })
        .returning();
      res.status(201).json({ guideline: { ...created, categoryLabelBn: getGuidelineCategoryLabelBn(created.category) } });
    } catch (error) {
      console.error('Admin create guideline error:', error);
      res.status(500).json({ error: 'গাইডলাইন তৈরি করা যায়নি।' });
    }
  });

  app.put('/api/admin/guidelines/:id', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const id = Number(req.params.id);
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 180);
      const contentBn = String(req.body?.contentBn || '').trim().slice(0, 20000);
      const category = String(req.body?.category || 'HOW_TO_SELL').toUpperCase();
      const videoUrl = sanitizeSafeHttpUrl(req.body?.videoUrl || '') || null;
      const displayOrder = Math.max(1, Math.round(Number(req.body?.displayOrder || 1)));
      const isPublished = req.body?.isPublished !== false;
      if (!titleBn || !contentBn) {
        return res.status(400).json({ error: 'শিরোনাম এবং বাংলা কনটেন্ট আবশ্যক।' });
      }
      const [updated] = await db
        .update(guidelinePages)
        .set({ titleBn, category, contentBn, videoUrl, displayOrder, isPublished, updatedAt: new Date() })
        .where(eq(guidelinePages.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'গাইডলাইন পাওয়া যায়নি।' });
      res.json({ guideline: { ...updated, categoryLabelBn: getGuidelineCategoryLabelBn(updated.category) } });
    } catch (error) {
      console.error('Admin update guideline error:', error);
      res.status(500).json({ error: 'গাইডলাইন আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/guidelines/:id', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const id = Number(req.params.id);
      await db.delete(guidelinePages).where(eq(guidelinePages.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Admin delete guideline error:', error);
      res.status(500).json({ error: 'গাইডলাইন মুছে ফেলা যায়নি।' });
    }
  });

  // Admin Learning CRUD
  app.get('/api/admin/learning', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const rows = await db
        .select()
        .from(learningItems)
        .orderBy(learningItems.displayOrder, desc(learningItems.id));
      res.json({ items: rows });
    } catch (error) {
      console.error('Admin list learning error:', error);
      res.status(500).json({ error: 'লার্নিং তালিকা লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/learning', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 180);
      const category = String(req.body?.category || 'সেলস').trim().slice(0, 60);
      const itemType = String(req.body?.itemType || 'VIDEO').toUpperCase() === 'ARTICLE' ? 'ARTICLE' : 'VIDEO';
      const descriptionBn = String(req.body?.descriptionBn || '').trim().slice(0, 15000);
      const videoUrl = sanitizeSafeHttpUrl(req.body?.videoUrl || '') || null;
      const durationText = String(req.body?.durationText || '').trim().slice(0, 30) || null;
      const displayOrder = Math.max(1, Math.round(Number(req.body?.displayOrder || 1)));
      const isPublished = req.body?.isPublished !== false;
      if (!titleBn || !descriptionBn) {
        return res.status(400).json({ error: 'শিরোনাম এবং বিবরণ আবশ্যক।' });
      }
      const [created] = await db
        .insert(learningItems)
        .values({ titleBn, category, itemType, descriptionBn, videoUrl, durationText, displayOrder, isPublished })
        .returning();
      res.status(201).json({ item: created });
    } catch (error) {
      console.error('Admin create learning error:', error);
      res.status(500).json({ error: 'লার্নিং আইটেম তৈরি করা যায়নি।' });
    }
  });

  app.put('/api/admin/learning/:id', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const id = Number(req.params.id);
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 180);
      const category = String(req.body?.category || 'সেলস').trim().slice(0, 60);
      const itemType = String(req.body?.itemType || 'VIDEO').toUpperCase() === 'ARTICLE' ? 'ARTICLE' : 'VIDEO';
      const descriptionBn = String(req.body?.descriptionBn || '').trim().slice(0, 15000);
      const videoUrl = sanitizeSafeHttpUrl(req.body?.videoUrl || '') || null;
      const durationText = String(req.body?.durationText || '').trim().slice(0, 30) || null;
      const displayOrder = Math.max(1, Math.round(Number(req.body?.displayOrder || 1)));
      const isPublished = req.body?.isPublished !== false;
      if (!titleBn || !descriptionBn) {
        return res.status(400).json({ error: 'শিরোনাম এবং বিবরণ আবশ্যক।' });
      }
      const [updated] = await db
        .update(learningItems)
        .set({ titleBn, category, itemType, descriptionBn, videoUrl, durationText, displayOrder, isPublished, updatedAt: new Date() })
        .where(eq(learningItems.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'লার্নিং আইটেম পাওয়া যায়নি।' });
      res.json({ item: updated });
    } catch (error) {
      console.error('Admin update learning error:', error);
      res.status(500).json({ error: 'লার্নিং আইটেম আপডেট করা যায়নি।' });
    }
  });

  app.delete('/api/admin/learning/:id', requireAuth, requireAdminPermission('edit'), async (req, res) => {
    try {
      const id = Number(req.params.id);
      await db.delete(learningProgress).where(eq(learningProgress.learningItemId, id));
      await db.delete(learningItems).where(eq(learningItems.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Admin delete learning error:', error);
      res.status(500).json({ error: 'লার্নিং আইটেম মুছে ফেলা যায়নি।' });
    }
  });

  // ==========================================================================
  // 3. কাস্টমাইজ প্রিন্ট (Admin Price List + Wallet Advance Rule + Honest State)
  // ==========================================================================
  const handleGetVendorCustomPrint = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const [pricesConfig, myOrders, wallet] = await Promise.all([
        loadCustomPrintPrices(),
        db
          .select()
          .from(customPrintOrders)
          .where(eq(customPrintOrders.requesterUid, uid))
          .orderBy(desc(customPrintOrders.id)),
        loadAuthoritativeUserWallet(db, uid, req.user!.role),
      ]);
      res.json({
        pricesConfig,
        isConfigured: isCustomPrintConfigured(pricesConfig),
        withdrawableBalanceBdt: wallet.withdrawableBalanceBdt,
        orders: myOrders.map((o) => ({
          ...o,
          productTypeLabelBn: getCustomPrintTypeLabelBn(o.productType),
          statusLabelBn: getCustomPrintStatusLabelBn(o.status),
        })),
      });
    } catch (error) {
      console.error('Get custom print error:', error);
      res.status(500).json({ error: 'কাস্টম প্রিন্ট তথ্য লোড করা যায়নি।' });
    }
  };

  const handleCreateCustomPrintOrder = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role);
      const pricesConfig = await loadCustomPrintPrices();
      if (!isCustomPrintConfigured(pricesConfig)) {
        return res.status(503).json({
          error: 'কাস্টমাইজ প্রিন্ট সার্ভিসটি শীঘ্রই আসছে। অ্যাডমিন এখনো মূল্য তালিকা নির্ধারণ করেননি।',
          code: 'NOT_CONFIGURED',
        });
      }

      const rawType = String(req.body?.productType || '').toUpperCase() as CustomPrintProductTypeKey;
      const validTypes = CUSTOM_PRINT_PRODUCT_TYPES.map((t) => t.key) as string[];
      if (!validTypes.includes(rawType)) {
        return res.status(400).json({ error: 'সঠিক প্রোডাক্ট ধরন নির্বাচন করুন।' });
      }
      const unitPriceBdt = Math.round(Number(pricesConfig.prices[rawType] || 0));
      if (unitPriceBdt <= 0) {
        return res.status(400).json({ error: 'এই প্রোডাক্টের মূল্য এখনো নির্ধারিত হয়নি।' });
      }

      const quantity = Math.max(1, Math.min(500, Math.round(Number(req.body?.quantity || 1))));
      const sizeOrColor = String(req.body?.sizeOrColor || 'Standard').trim().slice(0, 80);
      const designImageUrl = sanitizeImageOrDataUrl(req.body?.designImageUrl || '');
      const customerName = String(req.body?.customerName || '').trim().slice(0, 120);
      const customerPhone = normalizeBdMobileNumber(String(req.body?.customerPhone || ''));
      const customerAddress = String(req.body?.customerAddress || '').trim().slice(0, 400);
      const sellingPriceRaw = Math.round(Number(req.body?.sellingPriceBdt || unitPriceBdt));
      const sellingPriceBdt = Number.isFinite(sellingPriceRaw) && sellingPriceRaw >= unitPriceBdt ? sellingPriceRaw : unitPriceBdt;

      if (!designImageUrl) {
        return res.status(400).json({ error: 'ডিজাইন ছবি আপলোড করুন অথবা সঠিক ছবির লিংক দিন।' });
      }
      if (!customerName || customerName.length < 2) {
        return res.status(400).json({ error: 'কাস্টমারের নাম লিখুন।' });
      }
      if (!customerPhone) {
        return res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      }
      if (!customerAddress || customerAddress.length < 4) {
        return res.status(400).json({ error: 'ডেলিভারি ঠিকানা লিখুন।' });
      }

      const totalAmountBdt = unitPriceBdt * quantity;
      const profitBdt = (sellingPriceBdt - unitPriceBdt) * quantity;
      const advanceDeliveryBdt = Math.max(0, Math.round(Number(pricesConfig.advanceDeliveryBdt || 0)));
      const shopName = await getVendorShopName(req.user!);
      const orderNumber = makeOrderCode('CPR');

      const txResult = await db.transaction(async (tx) => {
        let ledgerEntryId: number | null = null;
        if (advanceDeliveryBdt > 0) {
          const wallet = await loadAuthoritativeUserWallet(tx, uid, role);
          if (wallet.withdrawableBalanceBdt < advanceDeliveryBdt) {
            return {
              ok: false as const,
              status: 400,
              error: `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। অগ্রিম ডেলিভারি চার্জ ৳${advanceDeliveryBdt} প্রয়োজন (বর্তমান উত্তোলনযোগ্য: ৳${wallet.withdrawableBalanceBdt})।`,
            };
          }
          const deb = await applyWalletLedgerEntry(tx, {
            targetUid: uid,
            entryType: 'CUSTOM_PRINT_ADVANCE',
            amountBdt: -advanceDeliveryBdt,
            transactionCodePrefix: 'CPA',
            settlementStatus: 'SETTLED',
            description: `কাস্টম প্রিন্ট অগ্রিম ডেলিভারি চার্জ — #${orderNumber}`,
          });
          ledgerEntryId = deb?.ledgerRow?.id || null;
        }
        const [created] = await tx
          .insert(customPrintOrders)
          .values({
            orderNumber,
            requesterUid: uid,
            requesterRole: role,
            requesterName: req.user!.fullName,
            shopName,
            productType: rawType,
            designImageUrl,
            quantity,
            sizeOrColor,
            customerName,
            customerPhone,
            customerAddress,
            unitPriceBdt,
            sellingPriceBdt,
            profitBdt,
            advanceDeliveryBdt,
            totalAmountBdt,
            ledgerEntryId,
            status: 'PENDING',
          })
          .returning();

        await tx.insert(notifications).values({
          recipientUid: 'usr_super_admin',
          titleEn: `New Custom Print Order: ${orderNumber}`,
          titleBn: `নতুন কাস্টম প্রিন্ট অর্ডার: ${orderNumber}`,
          messageEn: `${shopName} ordered ${quantity}x ${rawType}.`,
          messageBn: `${shopName} নতুন কাস্টম প্রিন্ট অর্ডার দিয়েছেন (${getCustomPrintTypeLabelBn(rawType)} x${quantity})।`,
          category: 'CUSTOM_PRINT',
          isRead: false,
        });

        return { ok: true as const, order: created };
      });

      if (!txResult.ok) {
        return res.status(txResult.status).json({ error: txResult.error });
      }
      res.status(201).json({
        order: {
          ...txResult.order,
          productTypeLabelBn: getCustomPrintTypeLabelBn(txResult.order.productType),
          statusLabelBn: getCustomPrintStatusLabelBn(txResult.order.status),
        },
      });
    } catch (error) {
      console.error('Create custom print order error:', error);
      res.status(500).json({ error: 'কাস্টম প্রিন্ট অর্ডার জমা দেওয়া যায়নি।' });
    }
  };

  for (const prefix of ['/api/vendor', '/api/reseller', '/api/seller']) {
    app.get(`${prefix}/custom-print`, requireAuth, requireApprovedVendor, ensureVendorRole, handleGetVendorCustomPrint);
    app.post(`${prefix}/custom-print/orders`, requireAuth, requireApprovedVendor, ensureVendorRole, handleCreateCustomPrintOrder);
  }

  app.get('/api/admin/custom-print', requireAuth, requireAdminPermission('view_financial_data'), async (_req, res) => {
    try {
      const [pricesConfig, allOrders] = await Promise.all([
        loadCustomPrintPrices(),
        db.select().from(customPrintOrders).orderBy(desc(customPrintOrders.id)),
      ]);
      res.json({
        pricesConfig,
        isConfigured: isCustomPrintConfigured(pricesConfig),
        orders: allOrders.map((o) => ({
          ...o,
          productTypeLabelBn: getCustomPrintTypeLabelBn(o.productType),
          statusLabelBn: getCustomPrintStatusLabelBn(o.status),
        })),
      });
    } catch (error) {
      console.error('Admin custom print load error:', error);
      res.status(500).json({ error: 'কাস্টম প্রিন্ট কিউ লোড করা যায়নি।' });
    }
  });

  app.put('/api/admin/custom-print/prices', requireAuth, requireAdminPermission('view_financial_data'), async (req: AuthRequest, res) => {
    try {
      const actorPerms = resolveStaffPermissions(req.user!.role, req.user!.customPermissionsJson);
      if (!actorPerms.includes('edit') && !actorPerms.includes('approve')) {
        return res.status(403).json({ error: 'মূল্য তালিকা পরিবর্তনের অনুমতি নেই।' });
      }
      const cleaned = sanitizeCustomPrintPrices(req.body || {});
      await writeFeatureJson(
        CUSTOM_PRINT_PRICES_CONFIG_KEY,
        'Custom Print Price List',
        'কাস্টম প্রিন্ট মূল্য তালিকা',
        cleaned
      );
      res.json({ pricesConfig: cleaned, isConfigured: isCustomPrintConfigured(cleaned) });
    } catch (error) {
      console.error('Save custom print prices error:', error);
      res.status(500).json({ error: 'মূল্য তালিকা সংরক্ষণ করা যায়নি।' });
    }
  });

  app.put('/api/admin/custom-print/orders/:id/status', requireAuth, requireAdminPermission('view_financial_data'), async (req: AuthRequest, res) => {
    try {
      const orderId = Number(req.params.id);
      const nextStatus = String(req.body?.status || '').toUpperCase();
      const adminNote = String(req.body?.adminNote || '').trim().slice(0, 500) || null;
      const allowed = ['PENDING', 'PRINTING', 'COURIER', 'DELIVERED', 'CANCELLED'];
      if (!allowed.includes(nextStatus)) {
        return res.status(400).json({ error: 'সঠিক স্ট্যাটাস নির্বাচন করুন।' });
      }
      const txResult = await db.transaction(async (tx) => {
        const rows = await tx.select().from(customPrintOrders).where(eq(customPrintOrders.id, orderId)).limit(1);
        if (rows.length === 0) return { ok: false as const, status: 404, error: 'অর্ডার পাওয়া যায়নি।' };
        const ord = rows[0];
        let refundLedgerEntryId = ord.refundLedgerEntryId;
        if (nextStatus === 'CANCELLED' && ord.ledgerEntryId && !ord.refundLedgerEntryId && ord.advanceDeliveryBdt > 0) {
          const ref = await applyWalletLedgerEntry(tx, {
            targetUid: ord.requesterUid,
            entryType: 'ADVANCE_DELIVERY_REFUND',
            amountBdt: ord.advanceDeliveryBdt,
            transactionCodePrefix: 'CPRF',
            settlementStatus: 'SETTLED',
            description: `কাস্টম প্রিন্ট অর্ডার বাতিল অগ্রিম ফেরত — #${ord.orderNumber}`,
          });
          refundLedgerEntryId = ref?.ledgerRow?.id || null;
        }
        const [updated] = await tx
          .update(customPrintOrders)
          .set({ status: nextStatus, adminNote, refundLedgerEntryId, updatedAt: new Date() })
          .where(eq(customPrintOrders.id, orderId))
          .returning();
        await tx.insert(notifications).values({
          recipientUid: ord.requesterUid,
          titleEn: `Custom Print Status: ${ord.orderNumber}`,
          titleBn: `কাস্টম প্রিন্ট আপডেট: #${ord.orderNumber}`,
          messageEn: `Your custom print order is now ${nextStatus}.`,
          messageBn: `আপনার কাস্টম প্রিন্ট অর্ডার #${ord.orderNumber} এর অবস্থা: ${getCustomPrintStatusLabelBn(nextStatus)}।`,
          category: 'CUSTOM_PRINT',
          isRead: false,
        });
        return { ok: true as const, order: updated };
      });
      if (!txResult.ok) return res.status(txResult.status).json({ error: txResult.error });
      res.json({
        order: {
          ...txResult.order,
          productTypeLabelBn: getCustomPrintTypeLabelBn(txResult.order.productType),
          statusLabelBn: getCustomPrintStatusLabelBn(txResult.order.status),
        },
      });
    } catch (error) {
      console.error('Update custom print status error:', error);
      res.status(500).json({ error: 'স্ট্যাটাস আপডেট করা যায়নি।' });
    }
  });

  // ==========================================================================
  // 4. মোবাইল রিচার্জ + বিল পে (Honest state, real records only, server-side key)
  // ==========================================================================
  const handleGetVendorUtility = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const [cfg, txRows, wallet] = await Promise.all([
        loadUtilityStoredConfig(),
        db
          .select()
          .from(utilityTransactions)
          .where(eq(utilityTransactions.userUid, uid))
          .orderBy(desc(utilityTransactions.id)),
        loadAuthoritativeUserWallet(db, uid, req.user!.role),
      ]);
      const isConnected = Boolean(cfg.apiKey && cfg.apiBaseUrl);
      let totalRechargeBdt = 0;
      let totalBillPayBdt = 0;
      let totalCommissionBdt = 0;
      for (const r of txRows) {
        if (r.status === 'SUCCESS') {
          if (r.txType === 'RECHARGE') totalRechargeBdt += Math.round(Number(r.amountBdt || 0));
          if (r.txType === 'BILL_PAY') totalBillPayBdt += Math.round(Number(r.amountBdt || 0));
          totalCommissionBdt += Math.round(Number(r.commissionBdt || 0));
        }
      }
      res.json({
        isConnected,
        providerName: isConnected ? cfg.providerName || 'Connected API' : '',
        rechargeCommissionRatePct: cfg.rechargeCommissionRatePct,
        billPayCommissionRatePct: cfg.billPayCommissionRatePct,
        withdrawableBalanceBdt: wallet.withdrawableBalanceBdt,
        summary: {
          totalRechargeBdt,
          totalBillPayBdt,
          totalCommissionBdt,
        },
        transactions: txRows,
      });
    } catch (error) {
      console.error('Get vendor utility error:', error);
      res.status(500).json({ error: 'রিচার্জ ও বিল পে তথ্য লোড করা যায়নি।' });
    }
  };

  const handleSubmitUtilityTx = (txType: 'RECHARGE' | 'BILL_PAY') => async (req: AuthRequest, res: any) => {
    try {
      const cfg = await loadUtilityStoredConfig();
      if (!cfg.apiKey || !cfg.apiBaseUrl) {
        return res.status(503).json({
          error: 'সার্ভিসটি শীঘ্রই চালু হচ্ছে',
          code: 'SERVICE_NOT_CONNECTED',
        });
      }
      const urlCheck = await validateExternalApiUrl(cfg.apiBaseUrl);
      if (!urlCheck.ok) {
        return res.status(503).json({ error: 'সার্ভিসটি শীঘ্রই চালু হচ্ছে', code: 'SERVICE_URL_INVALID' });
      }

      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role);
      const amountBdt = Math.round(Number(req.body?.amountBdt || 0));
      if (!Number.isFinite(amountBdt) || amountBdt < (txType === 'RECHARGE' ? 10 : 1) || amountBdt > 50000) {
        return res.status(400).json({ error: 'সঠিক টাকার পরিমাণ লিখুন।' });
      }

      let providerOrOperator = '';
      let subType = '';
      let accountOrMobile = '';

      if (txType === 'RECHARGE') {
        const op = String(req.body?.operator || '').trim();
        if (!(MOBILE_OPERATORS as readonly string[]).includes(op)) {
          return res.status(400).json({ error: 'সঠিক অপারেটর নির্বাচন করুন।' });
        }
        const mobile = normalizeBdMobileNumber(String(req.body?.mobile || ''));
        if (!mobile) {
          return res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' });
        }
        providerOrOperator = op;
        subType = String(req.body?.connectionType || 'PREPAID').toUpperCase() === 'POSTPAID' ? 'POSTPAID' : 'PREPAID';
        accountOrMobile = mobile;
      } else {
        const bType = String(req.body?.billType || 'OTHER').toUpperCase();
        const validBillTypes = BILL_PAY_TYPES.map((b) => b.key) as string[];
        if (!validBillTypes.includes(bType)) {
          return res.status(400).json({ error: 'সঠিক বিলের ধরন নির্বাচন করুন।' });
        }
        providerOrOperator = String(req.body?.biller || '').trim().slice(0, 100);
        accountOrMobile = String(req.body?.accountNumber || '').trim().slice(0, 80);
        if (!providerOrOperator || !accountOrMobile) {
          return res.status(400).json({ error: 'বিলার ও অ্যাকাউন্ট নম্বর আবশ্যক।' });
        }
        subType = bType;
      }

      const ratePct = txType === 'RECHARGE' ? cfg.rechargeCommissionRatePct : cfg.billPayCommissionRatePct;
      const commissionBdt = Math.max(0, Math.round((amountBdt * ratePct) / 100));
      const txNumber = makeOrderCode(txType === 'RECHARGE' ? 'RCH' : 'BIL');

      // Step 1: Atomically verify balance & debit wallet + insert PENDING row
      const debitRes = await db.transaction(async (tx) => {
        const wallet = await loadAuthoritativeUserWallet(tx, uid, role);
        if (wallet.withdrawableBalanceBdt < amountBdt) {
          return {
            ok: false as const,
            status: 400,
            error: `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই (উত্তোলনযোগ্য: ৳${wallet.withdrawableBalanceBdt})।`,
          };
        }
        const deb = await applyWalletLedgerEntry(tx, {
          targetUid: uid,
          entryType: 'UTILITY_RECHARGE_DEBIT',
          amountBdt: -amountBdt,
          transactionCodePrefix: 'UTD',
          settlementStatus: 'SETTLED',
          description: `${txType === 'RECHARGE' ? 'মোবাইল রিচার্জ' : 'বিল পে'} — ${providerOrOperator} (${accountOrMobile}) #${txNumber}`,
        });
        const [row] = await tx
          .insert(utilityTransactions)
          .values({
            txNumber,
            userUid: uid,
            userRole: role,
            txType,
            providerOrOperator,
            subType,
            accountOrMobile,
            amountBdt,
            commissionRatePct: String(ratePct),
            commissionBdt,
            status: 'PENDING',
            debitLedgerEntryId: deb?.ledgerRow?.id || null,
          })
          .returning();
        return { ok: true as const, row };
      });
      if (!debitRes.ok) {
        return res.status(debitRes.status).json({ error: debitRes.error });
      }

      // Step 2: Call real external API with server-side API key
      let apiOk = false;
      let externalRef = '';
      let note = '';
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const resp = await fetch(urlCheck.url.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.apiKey}`,
          },
          body: JSON.stringify({
            txNumber,
            txType,
            provider: providerOrOperator,
            subType,
            account: accountOrMobile,
            amountBdt,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const json: any = await resp.json().catch(() => ({}));
        if (resp.ok) {
          apiOk = true;
          externalRef = String(json?.ref || json?.transactionId || json?.id || '').slice(0, 120);
          note = String(json?.message || 'সফল হয়েছে').slice(0, 200);
        } else {
          note = String(json?.error || json?.message || `API ত্রুটি (${resp.status})`).slice(0, 200);
        }
      } catch (err: any) {
        note = String(err?.message || 'সার্ভিস প্রোভাইডারের সাথে সংযোগ ব্যর্থ হয়েছে।').slice(0, 200);
      }

      // Step 3: Finalize atomically (credit commission on success, refund on failure)
      const finalRow = await db.transaction(async (tx) => {
        if (apiOk) {
          let commLedgerId: number | null = null;
          if (commissionBdt > 0) {
            const cr = await applyWalletLedgerEntry(tx, {
              targetUid: uid,
              entryType: 'UTILITY_COMMISSION',
              amountBdt: commissionBdt,
              transactionCodePrefix: 'UTC',
              settlementStatus: 'SETTLED',
              description: `${txType === 'RECHARGE' ? 'রিচার্জ' : 'বিল পে'} কমিশন — #${txNumber}`,
            });
            commLedgerId = cr?.ledgerRow?.id || null;
          }
          const [upd] = await tx
            .update(utilityTransactions)
            .set({ status: 'SUCCESS', externalRef, note, commissionLedgerEntryId: commLedgerId })
            .where(eq(utilityTransactions.id, debitRes.row.id))
            .returning();
          return upd;
        } else {
          const rf = await applyWalletLedgerEntry(tx, {
            targetUid: uid,
            entryType: 'UTILITY_RECHARGE_REFUND',
            amountBdt,
            transactionCodePrefix: 'UTR',
            settlementStatus: 'SETTLED',
            description: `ব্যর্থ ${txType === 'RECHARGE' ? 'রিচার্জ' : 'বিল পে'} ফেরত — #${txNumber}`,
          });
          const [upd] = await tx
            .update(utilityTransactions)
            .set({ status: 'FAILED', note, commissionBdt: 0, refundLedgerEntryId: rf?.ledgerRow?.id || null })
            .where(eq(utilityTransactions.id, debitRes.row.id))
            .returning();
          return upd;
        }
      });

      if (!apiOk) {
        return res.status(502).json({ error: `লেনদেন ব্যর্থ হয়েছে এবং টাকা ওয়ালেটে ফেরত দেওয়া হয়েছে। (${note})`, transaction: finalRow });
      }
      res.status(201).json({ transaction: finalRow });
    } catch (error) {
      console.error('Submit utility tx error:', error);
      res.status(500).json({ error: 'লেনদেন সম্পন্ন করা যায়নি।' });
    }
  };

  for (const prefix of ['/api/vendor', '/api/reseller', '/api/seller']) {
    app.get(`${prefix}/utility`, requireAuth, requireApprovedVendor, ensureVendorRole, handleGetVendorUtility);
    app.post(`${prefix}/utility/recharge`, requireAuth, requireApprovedVendor, ensureVendorRole, handleSubmitUtilityTx('RECHARGE'));
    app.post(`${prefix}/utility/bill-pay`, requireAuth, requireApprovedVendor, ensureVendorRole, handleSubmitUtilityTx('BILL_PAY'));
  }

  app.get('/api/admin/utility', requireAuth, requireAdminPermission('view_financial_data'), async (_req, res) => {
    try {
      const [cfg, txRows] = await Promise.all([
        loadUtilityStoredConfig(),
        db.select().from(utilityTransactions).orderBy(desc(utilityTransactions.id)),
      ]);
      const summary = txRows.reduce(
        (acc, r) => {
          if (r.status === 'SUCCESS') {
            if (r.txType === 'RECHARGE') acc.totalRechargeBdt += r.amountBdt;
            if (r.txType === 'BILL_PAY') acc.totalBillPayBdt += r.amountBdt;
            acc.totalCommissionBdt += r.commissionBdt;
          }
          return acc;
        },
        { totalRechargeBdt: 0, totalBillPayBdt: 0, totalCommissionBdt: 0 }
      );
      res.json({
        config: {
          providerName: cfg.providerName,
          apiBaseUrl: cfg.apiBaseUrl,
          rechargeCommissionRatePct: cfg.rechargeCommissionRatePct,
          billPayCommissionRatePct: cfg.billPayCommissionRatePct,
          hasApiKey: Boolean(cfg.apiKey),
          isConfigured: Boolean(cfg.apiKey && cfg.apiBaseUrl),
          apiKeyMasked: maskSecretApiKey(cfg.apiKey),
          usingEnvKey: Boolean(process.env.UTILITY_RECHARGE_API_KEY),
        },
        summary,
        transactions: txRows.slice(0, 100),
      });
    } catch (error) {
      console.error('Admin utility load error:', error);
      res.status(500).json({ error: 'ইউটিলিটি সেটিংস লোড করা যায়নি।' });
    }
  });

  app.put('/api/admin/utility/config', requireAuth, requireAdminPermission('view_financial_data'), async (req: AuthRequest, res) => {
    try {
      const actorPerms = resolveStaffPermissions(req.user!.role, req.user!.customPermissionsJson);
      if (!actorPerms.includes('approve') && !actorPerms.includes('edit')) {
        return res.status(403).json({ error: 'রিচার্জ API সেটিংস পরিবর্তনের অনুমতি নেই।' });
      }
      const existing = await readFeatureJson<Partial<StoredUtilityConfig>>(UTILITY_RECHARGE_CONFIG_KEY, {});
      const apiBaseUrl = String(req.body?.apiBaseUrl || '').trim();
      if (apiBaseUrl) {
        const check = await validateExternalApiUrl(apiBaseUrl);
        if (!check.ok) {
          return res.status(400).json({ error: check.error });
        }
      }
      const pct = (v: any) => {
        const n = Number(v || 0);
        if (!Number.isFinite(n) || n < 0) return 0;
        return Math.min(25, Math.round(n * 100) / 100);
      };
      const incomingKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
      const clearApiKey = Boolean(req.body?.clearApiKey);
      const nextKey = clearApiKey ? '' : incomingKey || String(existing?.apiKey || '').trim();

      const nextPayload: StoredUtilityConfig = {
        providerName: String(req.body?.providerName || '').trim().slice(0, 80),
        apiBaseUrl: apiBaseUrl.slice(0, 240),
        apiKey: nextKey,
        rechargeCommissionRatePct: pct(req.body?.rechargeCommissionRatePct),
        billPayCommissionRatePct: pct(req.body?.billPayCommissionRatePct),
      };
      await writeFeatureJson(
        UTILITY_RECHARGE_CONFIG_KEY,
        'Utility Recharge & Bill Pay Config',
        'মোবাইল রিচার্জ ও বিল পে কনফিগারেশন',
        nextPayload
      );
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'UPDATE_UTILITY_RECHARGE_CONFIG',
        targetEntity: 'feature_registry',
        targetId: UTILITY_RECHARGE_CONFIG_KEY,
        details: `Updated utility config (hasApiKey=${Boolean(nextPayload.apiKey)})`,
      });
      res.json({
        config: {
          providerName: nextPayload.providerName,
          apiBaseUrl: nextPayload.apiBaseUrl,
          rechargeCommissionRatePct: nextPayload.rechargeCommissionRatePct,
          billPayCommissionRatePct: nextPayload.billPayCommissionRatePct,
          hasApiKey: Boolean(process.env.UTILITY_RECHARGE_API_KEY || nextPayload.apiKey),
          apiKeyMasked: maskSecretApiKey(process.env.UTILITY_RECHARGE_API_KEY || nextPayload.apiKey),
        },
      });
    } catch (error) {
      console.error('Save utility config error:', error);
      res.status(500).json({ error: 'ইউটিলিটি সেটিংস সংরক্ষণ করা যায়নি।' });
    }
  });

  // ==========================================================================
  // 5. ফ্রিল্যান্সিং মার্কেটপ্লেস (Service-wise, Admin Approval, No fake gigs)
  // ==========================================================================
  const handleGetVendorFreelance = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const cat = String(req.query.category || 'ALL').trim();
      const [allApproved, myServices, myOrders, wallet] = await Promise.all([
        db
          .select()
          .from(freelanceServices)
          .where(and(eq(freelanceServices.approvalStatus, 'APPROVED'), eq(freelanceServices.isActive, true)))
          .orderBy(desc(freelanceServices.id)),
        db
          .select()
          .from(freelanceServices)
          .where(eq(freelanceServices.ownerUid, uid))
          .orderBy(desc(freelanceServices.id)),
        db
          .select()
          .from(freelanceServiceOrders)
          .where(or(eq(freelanceServiceOrders.buyerUid, uid), eq(freelanceServiceOrders.sellerUid, uid)))
          .orderBy(desc(freelanceServiceOrders.id)),
        loadAuthoritativeUserWallet(db, uid, req.user!.role),
      ]);
      const visible = allApproved.filter((s) => cat === 'ALL' || s.category === cat);
      res.json({
        services: visible,
        myServices: myServices.map((s) => ({ ...s, approvalLabelBn: getFreelanceApprovalLabelBn(s.approvalStatus) })),
        myOrders: myOrders.map((o) => ({ ...o, statusLabelBn: getFreelanceOrderStatusLabelBn(o.status) })),
        withdrawableBalanceBdt: wallet.withdrawableBalanceBdt,
        categories: FREELANCE_CATEGORIES,
      });
    } catch (error) {
      console.error('Load freelance error:', error);
      res.status(500).json({ error: 'ফ্রিল্যান্সিং সার্ভিস লোড করা যায়নি।' });
    }
  };

  const handlePostFreelanceService = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role);
      const category = (FREELANCE_CATEGORIES as readonly string[]).includes(String(req.body?.category || '').trim())
        ? String(req.body.category).trim()
        : 'অন্যান্য';
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 140);
      const descriptionBn = String(req.body?.descriptionBn || '').trim().slice(0, 4000);
      const priceBdt = Math.round(Number(req.body?.priceBdt || 0));
      const deliveryDays = Math.max(1, Math.min(90, Math.round(Number(req.body?.deliveryDays || 3))));
      if (!titleBn || titleBn.length < 3) {
        return res.status(400).json({ error: 'সার্ভিসের শিরোনাম লিখুন।' });
      }
      if (!descriptionBn || descriptionBn.length < 10) {
        return res.status(400).json({ error: 'সার্ভিসের বিস্তারিত বিবরণ লিখুন।' });
      }
      if (!Number.isFinite(priceBdt) || priceBdt < 50) {
        return res.status(400).json({ error: 'সঠিক মূল্য দিন (কমপক্ষে ৳50)।' });
      }
      const shopName = await getVendorShopName(req.user!);
      const [created] = await db
        .insert(freelanceServices)
        .values({
          ownerUid: uid,
          ownerRole: role,
          shopName,
          category,
          titleBn,
          descriptionBn,
          priceBdt,
          deliveryDays,
          approvalStatus: 'PENDING',
          isActive: true,
        })
        .returning();
      await db.insert(notifications).values({
        recipientUid: 'usr_super_admin',
        titleEn: `New Freelance Service Submitted`,
        titleBn: `নতুন ফ্রিল্যান্সিং সার্ভিস অনুমোদনের অপেক্ষায়`,
        messageEn: `${shopName} submitted "${titleBn}".`,
        messageBn: `${shopName} একটি নতুন সার্ভিস জমা দিয়েছেন: "${titleBn}" (৳${priceBdt})।`,
        category: 'FREELANCE',
        isRead: false,
      });
      res.status(201).json({ service: { ...created, approvalLabelBn: getFreelanceApprovalLabelBn(created.approvalStatus) } });
    } catch (error) {
      console.error('Post freelance service error:', error);
      res.status(500).json({ error: 'সার্ভিস জমা দেওয়া যায়নি।' });
    }
  };

  const handleOrderFreelanceService = async (req: AuthRequest, res: any) => {
    try {
      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role);
      const serviceId = Number(req.body?.serviceId);
      const paymentMethod = String(req.body?.paymentMethod || 'COD_REQUEST').toUpperCase() === 'WALLET' ? 'WALLET' : 'COD_REQUEST';
      const briefNote = String(req.body?.briefNote || '').trim().slice(0, 2000);
      if (!Number.isFinite(serviceId) || serviceId <= 0) {
        return res.status(400).json({ error: 'সঠিক সার্ভিস নির্বাচন করুন।' });
      }
      const txResult = await db.transaction(async (tx) => {
        const rows = await tx.select().from(freelanceServices).where(eq(freelanceServices.id, serviceId)).limit(1);
        if (rows.length === 0 || rows[0].approvalStatus !== 'APPROVED' || !rows[0].isActive) {
          return { ok: false as const, status: 404, error: 'অনুমোদিত সার্ভিস পাওয়া যায়নি।' };
        }
        const svc = rows[0];
        if (svc.ownerUid === uid) {
          return { ok: false as const, status: 400, error: 'নিজের সার্ভিস নিজে অর্ডার করা যাবে না।' };
        }
        const orderNumber = makeOrderCode('FRL');
        let ledgerEntryId: number | null = null;
        if (paymentMethod === 'WALLET') {
          const wallet = await loadAuthoritativeUserWallet(tx, uid, role);
          if (wallet.withdrawableBalanceBdt < svc.priceBdt) {
            return {
              ok: false as const,
              status: 400,
              error: `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই (প্রয়োজন ৳${svc.priceBdt}, উত্তোলনযোগ্য: ৳${wallet.withdrawableBalanceBdt})।`,
            };
          }
          const deb = await applyWalletLedgerEntry(tx, {
            targetUid: uid,
            entryType: 'FREELANCE_ORDER_PAYMENT',
            amountBdt: -svc.priceBdt,
            transactionCodePrefix: 'FOP',
            settlementStatus: 'SETTLED',
            description: `ফ্রিল্যান্সিং সার্ভিস অর্ডার — ${svc.titleBn} (#${orderNumber})`,
          });
          ledgerEntryId = deb?.ledgerRow?.id || null;
        }
        const [order] = await tx
          .insert(freelanceServiceOrders)
          .values({
            orderNumber,
            serviceId: svc.id,
            serviceTitleBn: svc.titleBn,
            sellerUid: svc.ownerUid,
            buyerUid: uid,
            buyerName: req.user!.fullName,
            buyerRole: role,
            priceBdt: svc.priceBdt,
            paymentMethod,
            briefNote,
            ledgerEntryId,
            status: 'PENDING',
          })
          .returning();
        await tx.insert(notifications).values({
          recipientUid: 'usr_super_admin',
          titleEn: `New Freelance Order: ${orderNumber}`,
          titleBn: `নতুন ফ্রিল্যান্সিং অর্ডার: #${orderNumber}`,
          messageEn: `${req.user!.fullName} ordered "${svc.titleBn}".`,
          messageBn: `${req.user!.fullName} "${svc.titleBn}" অর্ডার করেছেন (${paymentMethod === 'WALLET' ? 'ওয়ালেট পেমেন্ট' : 'COD অনুরোধ'})।`,
          category: 'FREELANCE',
          isRead: false,
        });
        return { ok: true as const, order };
      });
      if (!txResult.ok) return res.status(txResult.status).json({ error: txResult.error });
      res.status(201).json({ order: { ...txResult.order, statusLabelBn: getFreelanceOrderStatusLabelBn(txResult.order.status) } });
    } catch (error) {
      console.error('Order freelance service error:', error);
      res.status(500).json({ error: 'সার্ভিস অর্ডার করা যায়নি।' });
    }
  };

  for (const prefix of ['/api/vendor', '/api/reseller', '/api/seller']) {
    app.get(`${prefix}/freelance`, requireAuth, requireApprovedVendor, ensureVendorRole, handleGetVendorFreelance);
    app.post(`${prefix}/freelance/services`, requireAuth, requireApprovedVendor, ensureVendorRole, handlePostFreelanceService);
    app.post(`${prefix}/freelance/orders`, requireAuth, requireApprovedVendor, ensureVendorRole, handleOrderFreelanceService);
  }

  app.get('/api/admin/freelance', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const [services, ordersRows] = await Promise.all([
        db.select().from(freelanceServices).orderBy(desc(freelanceServices.id)),
        db.select().from(freelanceServiceOrders).orderBy(desc(freelanceServiceOrders.id)),
      ]);
      res.json({
        services: services.map((s) => ({ ...s, approvalLabelBn: getFreelanceApprovalLabelBn(s.approvalStatus) })),
        orders: ordersRows.map((o) => ({ ...o, statusLabelBn: getFreelanceOrderStatusLabelBn(o.status) })),
      });
    } catch (error) {
      console.error('Admin freelance load error:', error);
      res.status(500).json({ error: 'ফ্রিল্যান্সিং তথ্য লোড করা যায়নি।' });
    }
  });

  app.post('/api/admin/freelance/services', requireAuth, requireAdminPermission('edit'), async (req: AuthRequest, res) => {
    try {
      const titleBn = String(req.body?.titleBn || '').trim().slice(0, 140);
      const category = String(req.body?.category || FREELANCE_CATEGORIES[0] || 'অন্যান্য').trim().slice(0, 60);
      const descriptionBn = String(req.body?.descriptionBn || '').trim().slice(0, 2000);
      const priceBdt = Math.max(0, Math.round(Number(req.body?.priceBdt || 0)));
      const deliveryDays = Math.max(1, Math.min(90, Math.round(Number(req.body?.deliveryDays || 3))));
      if (titleBn.length < 3) {
        return res.status(400).json({ error: 'সার্ভিসের শিরোনাম কমপক্ষে ৩ অক্ষরের হতে হবে।' });
      }
      if (!priceBdt || priceBdt <= 0) {
        return res.status(400).json({ error: 'সঠিক সার্ভিস মূল্য (৳) লিখুন।' });
      }
      const [created] = await db
        .insert(freelanceServices)
        .values({
          ownerUid: req.user!.uid,
          shopName: req.user!.fullName || 'Zavora Admin',
          ownerRole: 'admin',
          titleBn,
          category,
          descriptionBn: descriptionBn || titleBn,
          priceBdt,
          deliveryDays,
          approvalStatus: 'APPROVED',
        })
        .returning();
      res.status(201).json({
        service: { ...created, approvalLabelBn: getFreelanceApprovalLabelBn(created.approvalStatus) },
      });
    } catch (error) {
      console.error('Admin create freelance service error:', error);
      res.status(500).json({ error: 'ফ্রিল্যান্সিং সার্ভিস তৈরি করা যায়নি।' });
    }
  });

  app.put('/api/admin/freelance/services/:id/approval', requireAuth, requireAdminPermission('approve'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const decision = String(req.body?.status || '').toUpperCase() === 'APPROVED' ? 'APPROVED' : 'REJECTED';
      const rejectionReason = decision === 'REJECTED' ? String(req.body?.reason || '').trim().slice(0, 300) || 'অ্যাডমিন কর্তৃক বাতিল' : null;
      const [updated] = await db
        .update(freelanceServices)
        .set({ approvalStatus: decision, rejectionReason, updatedAt: new Date() })
        .where(eq(freelanceServices.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: 'সার্ভিস পাওয়া যায়নি।' });
      await db.insert(notifications).values({
        recipientUid: updated.ownerUid,
        titleEn: `Freelance Service ${decision}`,
        titleBn: decision === 'APPROVED' ? 'আপনার সার্ভিস অনুমোদিত হয়েছে' : 'আপনার সার্ভিস বাতিল হয়েছে',
        messageEn: `"${updated.titleBn}" was ${decision.toLowerCase()}.`,
        messageBn: `"${updated.titleBn}" — অবস্থা: ${getFreelanceApprovalLabelBn(decision)}${rejectionReason ? ` (কারণ: ${rejectionReason})` : ''}।`,
        category: 'FREELANCE',
        isRead: false,
      });
      res.json({ service: { ...updated, approvalLabelBn: getFreelanceApprovalLabelBn(updated.approvalStatus) } });
    } catch (error) {
      console.error('Admin approve freelance service error:', error);
      res.status(500).json({ error: 'অনুমোদন আপডেট করা যায়নি।' });
    }
  });

  app.put('/api/admin/freelance/orders/:id/status', requireAuth, requireAdminPermission('view_financial_data'), async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const nextStatus = String(req.body?.status || '').toUpperCase();
      const adminNote = String(req.body?.adminNote || '').trim().slice(0, 500) || null;
      const allowed = ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'COMPLETED', 'CANCELLED'];
      if (!allowed.includes(nextStatus)) {
        return res.status(400).json({ error: 'সঠিক স্ট্যাটাস নির্বাচন করুন।' });
      }
      const txResult = await db.transaction(async (tx) => {
        const rows = await tx.select().from(freelanceServiceOrders).where(eq(freelanceServiceOrders.id, id)).limit(1);
        if (rows.length === 0) return { ok: false as const, status: 404, error: 'অর্ডার পাওয়া যায়নি।' };
        const ord = rows[0];
        let refundLedgerEntryId = ord.refundLedgerEntryId;
        if (nextStatus === 'CANCELLED' && ord.ledgerEntryId && !ord.refundLedgerEntryId && ord.paymentMethod === 'WALLET') {
          const rf = await applyWalletLedgerEntry(tx, {
            targetUid: ord.buyerUid,
            entryType: 'FREELANCE_ORDER_REFUND',
            amountBdt: ord.priceBdt,
            transactionCodePrefix: 'FOR',
            settlementStatus: 'SETTLED',
            description: `ফ্রিল্যান্সিং অর্ডার বাতিল ফেরত — #${ord.orderNumber}`,
          });
          refundLedgerEntryId = rf?.ledgerRow?.id || null;
        }
        const [updated] = await tx
          .update(freelanceServiceOrders)
          .set({ status: nextStatus, adminNote, refundLedgerEntryId, updatedAt: new Date() })
          .where(eq(freelanceServiceOrders.id, id))
          .returning();
        await tx.insert(notifications).values({
          recipientUid: ord.buyerUid,
          titleEn: `Freelance Order Update: ${ord.orderNumber}`,
          titleBn: `ফ্রিল্যান্সিং অর্ডার আপডেট: #${ord.orderNumber}`,
          messageEn: `Order status changed to ${nextStatus}.`,
          messageBn: `আপনার অর্ডার #${ord.orderNumber} এর অবস্থা এখন: ${getFreelanceOrderStatusLabelBn(nextStatus)}।`,
          category: 'FREELANCE',
          isRead: false,
        });
        return { ok: true as const, order: updated };
      });
      if (!txResult.ok) return res.status(txResult.status).json({ error: txResult.error });
      res.json({ order: { ...txResult.order, statusLabelBn: getFreelanceOrderStatusLabelBn(txResult.order.status) } });
    } catch (error) {
      console.error('Admin update freelance order status error:', error);
      res.status(500).json({ error: 'স্ট্যাটাস আপডেট করা যায়নি।' });
    }
  });
}
