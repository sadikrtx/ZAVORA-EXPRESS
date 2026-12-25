import type { Express, RequestHandler } from 'express';
import crypto from 'node:crypto';
import { eq, desc, asc, and, ne, inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  users,
  plans,
  stores,
  resellerProducts,
  resellerStoreLinks,
  externalProductLinks,
  notifications,
  payverifySettings,
  planPurchases,
  planPaymentWebhookLogs,
} from '../db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { normalizeAppRole, maskSecretApiKey, sanitizeSafeHttpUrl } from '../utils/businessRules.ts';
import {
  encryptSecret,
  decryptSecret,
  verifyHashTimingSafe,
  validateExternalShopUrl,
} from '../utils/secretVault.ts';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseFeaturesList(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((x) => String(x).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function serializePlan(p: any) {
  return {
    id: p.id,
    nameEn: p.nameEn,
    nameBn: p.nameBn,
    taglineEn: p.taglineEn,
    taglineBn: p.taglineBn,
    monthlyPriceBdt: p.monthlyPriceBdt,
    yearlyPriceBdt: p.yearlyPriceBdt,
    durationDays: p.durationDays ?? 30,
    maxOwnProducts: p.maxOwnProducts,
    maxStores: p.maxStores,
    maxImportedProducts: p.maxImportedProducts,
    commissionRatePercent: p.commissionRatePercent,
    allowCustomDomain: Boolean(p.allowCustomDomain),
    allowMarketplaceAccess: Boolean(p.allowMarketplaceAccess),
    allowBrandingCustomization: Boolean(p.allowBrandingCustomization),
    allowAnalytics: Boolean(p.allowAnalytics),
    allowBulkActions: Boolean(p.allowBulkActions),
    allowExports: Boolean(p.allowExports),
    allowApiAccess: Boolean(p.allowApiAccess),
    allowAiAdvisor: Boolean(p.allowAiAdvisor),
    gracePeriodDays: p.gracePeriodDays ?? 3,
    features: parseFeaturesList(p.featuresJson),
    sortOrder: p.sortOrder ?? 0,
    targetRole: p.targetRole || 'ALL',
    isActive: Boolean(p.isActive),
    isArchived: Boolean(p.isArchived),
  };
}

export function computeNewExpiryDate(
  currentExpiresAt: Date | string | null | undefined,
  durationDays: number,
  now: Date = new Date()
): Date {
  const days = Math.max(1, Math.round(Number(durationDays || 30)));
  const currentTs = currentExpiresAt ? new Date(currentExpiresAt).getTime() : 0;
  // Renewal before expiry extends from current expiry date — never loses paid days
  const baseTs = currentTs > now.getTime() ? currentTs : now.getTime();
  return new Date(baseTs + days * MS_PER_DAY);
}

export async function getUserUsageCounts(uid: string): Promise<{
  ownProductsCount: number;
  importedCount: number;
}> {
  const [ownRows, resellLinks, extLinks] = await Promise.all([
    db
      .select({ id: resellerProducts.id })
      .from(resellerProducts)
      .where(and(eq(resellerProducts.ownerUid, uid), eq(resellerProducts.ownershipType, 'RESELLER_OWNED'))),
    db
      .select({ id: resellerStoreLinks.id })
      .from(resellerStoreLinks)
      .where(and(eq(resellerStoreLinks.resellerUid, uid), eq(resellerStoreLinks.status, 'ACTIVE'))),
    db
      .select({ id: externalProductLinks.id })
      .from(externalProductLinks)
      .where(eq(externalProductLinks.ownerUid, uid)),
  ]);
  return {
    ownProductsCount: ownRows.length,
    importedCount: resellLinks.length + extLinks.length,
  };
}

function serializeSafePayverifySettings(row: any) {
  if (!row) {
    return {
      apiBaseUrl: 'https://payverify.bd',
      storeApiKeyMasked: null,
      hasStoreApiKey: false,
      webhookSecretMasked: null,
      hasWebhookSecret: false,
      isEnabled: false,
      sandboxMode: false,
      lastTestAt: null,
      lastTestOk: null,
      lastTestMessage: null,
      updatedAt: null,
    };
  }
  return {
    apiBaseUrl: row.apiBaseUrl || 'https://payverify.bd',
    storeApiKeyMasked: row.storeApiKeyMasked || null,
    hasStoreApiKey: Boolean(row.storeApiKeyEncrypted),
    webhookSecretMasked: row.webhookSecretMasked || null,
    hasWebhookSecret: Boolean(row.webhookSecretEncrypted),
    isEnabled: Boolean(row.isEnabled),
    sandboxMode: Boolean(row.sandboxMode),
    lastTestAt: row.lastTestAt || null,
    lastTestOk: row.lastTestOk ?? null,
    lastTestMessage: row.lastTestMessage || null,
    updatedAt: row.updatedAt || null,
  };
}

async function loadPayverifyRow() {
  const rows = await db
    .select()
    .from(payverifySettings)
    .where(eq(payverifySettings.id, 'default'))
    .limit(1);
  return rows[0] || null;
}

async function fetchJsonWithTimeout(url: string, opts: RequestInit = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text.slice(0, 300) };
    }
    return { ok: res.ok, status: res.status, data, errorText: res.ok ? '' : String(data?.message || data?.error || `HTTP ${res.status}`) };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      errorText: err?.name === 'AbortError' ? 'সংযোগের সময়সীমা শেষ হয়েছে (timeout)' : String(err?.message || 'নেটওয়ার্ক ত্রুটি'),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function activatePlanFromVerifiedPurchase(params: {
  purchaseId: number;
  verifiedBy: 'PAYVERIFY_WEBHOOK' | 'ADMIN_MANUAL';
  paymentProvider?: string | null;
  payverifyInvoiceId?: string | null;
  payverifyTrxId?: string | null;
  webhookPayloadJson?: string | null;
  actorUid?: string | null;
  manualReason?: string | null;
}): Promise<{ ok: boolean; alreadyProcessed?: boolean; purchase?: any; error?: string }> {
  const now = new Date();
  return db.transaction(async (tx) => {
    const pRows = await tx
      .select()
      .from(planPurchases)
      .where(eq(planPurchases.id, params.purchaseId))
      .limit(1);
    if (pRows.length === 0) return { ok: false, error: 'Purchase record not found.' };
    const purchase = pRows[0];

    if (purchase.status === 'PAID') {
      return { ok: true, alreadyProcessed: true, purchase };
    }

    const uRows = await tx.select().from(users).where(eq(users.uid, purchase.userUid)).limit(1);
    if (uRows.length === 0) return { ok: false, error: 'User not found.' };
    const userRow = uRows[0];

    const newExpiresAt = computeNewExpiryDate(userRow.planExpiresAt, purchase.durationDays, now);
    const receipt = {
      invoiceNumber: purchase.invoiceNumber,
      userUid: userRow.uid,
      userName: userRow.fullName,
      planId: purchase.planId,
      planNameEn: purchase.planNameEn,
      planNameBn: purchase.planNameBn,
      amountBdt: purchase.amountBdt,
      durationDays: purchase.durationDays,
      paymentMethod: purchase.paymentMethod,
      paymentProvider: params.paymentProvider || purchase.paymentProvider || (params.verifiedBy === 'ADMIN_MANUAL' ? 'MANUAL' : 'PayVerify'),
      trxId: params.payverifyTrxId || purchase.payverifyTrxId || null,
      verifiedBy: params.verifiedBy,
      paidAt: now.toISOString(),
      previousExpiresAt: userRow.planExpiresAt ? new Date(userRow.planExpiresAt).toISOString() : null,
      newExpiresAt: newExpiresAt.toISOString(),
      manualReason: params.manualReason || purchase.manualReason || null,
    };

    const [updatedPurchase] = await tx
      .update(planPurchases)
      .set({
        status: 'PAID',
        paymentProvider: receipt.paymentProvider,
        payverifyInvoiceId: params.payverifyInvoiceId || purchase.payverifyInvoiceId,
        payverifyTrxId: params.payverifyTrxId || purchase.payverifyTrxId,
        previousExpiresAt: userRow.planExpiresAt || null,
        newExpiresAt,
        paidAt: now,
        webhookPayloadJson: params.webhookPayloadJson ?? purchase.webhookPayloadJson,
        receiptJson: JSON.stringify(receipt),
        activatedByUid: params.actorUid || purchase.activatedByUid,
        manualReason: params.manualReason || purchase.manualReason,
        updatedAt: now,
      })
      .where(eq(planPurchases.id, purchase.id))
      .returning();

    await tx
      .update(users)
      .set({
        planId: purchase.planId,
        planExpiresAt: newExpiresAt,
        planGraceEndsAt: null,
        planLastReminderDays: null,
        planDowngradedAt: null,
        updatedAt: now,
      })
      .where(eq(users.uid, userRow.uid));

    const expiryText = newExpiresAt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    await tx.insert(notifications).values({
      recipientUid: userRow.uid,
      titleEn: `Plan Activated: ${purchase.planNameEn}`,
      titleBn: `প্যাকেজ সক্রিয় হয়েছে: ${purchase.planNameBn}`,
      messageEn: `Invoice ${purchase.invoiceNumber} verified. ${purchase.planNameEn} active until ${expiryText}.`,
      messageBn: `ইনভয়েস #${purchase.invoiceNumber} যাচাই হয়েছে। আপনার ${purchase.planNameBn} প্যাকেজটি ${expiryText} পর্যন্ত সক্রিয় থাকবে।`,
      category: 'BILLING',
      isRead: false,
    });

    return { ok: true, alreadyProcessed: false, purchase: updatedPurchase };
  });
}

/**
 * Subscription Expiry Reminder (7 / 3 / 1 days), 3-Day Grace Period & Safe Downgrade to Free.
 * NEVER deletes products — only hides over-limit own products & pauses resell links.
 */
export async function runSubscriptionLifecycleSweep(now: Date = new Date()): Promise<{
  remindersSent: number;
  graceEntered: number;
  downgradedCount: number;
  hiddenProductsCount: number;
  pausedLinksCount: number;
}> {
  let remindersSent = 0;
  let graceEntered = 0;
  let downgradedCount = 0;
  let hiddenProductsCount = 0;
  let pausedLinksCount = 0;

  const [freeRows, paidUsers] = await Promise.all([
    db.select().from(plans).where(eq(plans.id, 'plan_free')).limit(1),
    db
      .select()
      .from(users)
      .where(and(ne(users.planId, 'plan_free'), ne(users.role, 'admin'))),
  ]);
  const freePlan = freeRows[0] || { maxOwnProducts: 10, maxImportedProducts: 3, gracePeriodDays: 3 };
  const freeOwnLimit = Math.max(0, Number(freePlan.maxOwnProducts ?? 10));
  const freeImportLimit = Math.max(0, Number(freePlan.maxImportedProducts ?? 3));

  for (const u of paidUsers) {
    if (!u.planExpiresAt) continue;
    const expDate = new Date(u.planExpiresAt);
    const msLeft = expDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(msLeft / MS_PER_DAY);

    if (msLeft > 0) {
      // 7 / 3 / 1 day expiry reminders
      const targetThreshold = daysLeft <= 1 ? 1 : daysLeft <= 3 ? 3 : daysLeft <= 7 ? 7 : null;
      if (targetThreshold !== null && u.planLastReminderDays !== targetThreshold) {
        await db.insert(notifications).values({
          recipientUid: u.uid,
          titleEn: `Plan Expiring in ${targetThreshold} Day(s)`,
          titleBn: `আপনার প্যাকেজের মেয়াদ ${targetThreshold} দিনের মধ্যে শেষ হবে`,
          messageEn: `Renew your package before expiry to keep all products and features active without losing paid days.`,
          messageBn: `মেয়াদ শেষ হওয়ার আগে রিনিউ করলে আপনার বর্তমান মেয়াদের সাথেই নতুন দিন যুক্ত হবে এবং কোনো প্রোডাক্ট লুকানো হবে না।`,
          category: 'BILLING',
          isRead: false,
        });
        await db
          .update(users)
          .set({ planLastReminderDays: targetThreshold, updatedAt: now })
          .where(eq(users.uid, u.uid));
        remindersSent++;
      }
      continue;
    }

    // Expired: compute 3-day grace window
    const graceDays = 3;
    const graceEnd = u.planGraceEndsAt
      ? new Date(u.planGraceEndsAt)
      : new Date(expDate.getTime() + graceDays * MS_PER_DAY);

    if (now.getTime() <= graceEnd.getTime()) {
      // Still inside 3-day grace period
      if (!u.planGraceEndsAt) {
        await db
          .update(users)
          .set({ planGraceEndsAt: graceEnd, updatedAt: now })
          .where(eq(users.uid, u.uid));
        await db.insert(notifications).values({
          recipientUid: u.uid,
          titleEn: `Grace Period Active (3 Days Left)`,
          titleBn: `প্যাকেজের মেয়াদ শেষ — ৩ দিনের গ্রেস পিরিয়ড চলছে`,
          messageEn: `Your store remains visible during the 3-day grace period. Renew now to avoid downgrade to Free limits.`,
          messageBn: `আপনার স্টোর এখন সচল আছে। আগামী ৩ দিনের মধ্যে রিনিউ না করলে Free প্যাকেজের সীমা প্রযোজ্য হবে (অতিরিক্ত প্রোডাক্ট হাইড হবে, মুছে যাবে না)।`,
          category: 'BILLING',
          isRead: false,
        });
        graceEntered++;
      }
      continue;
    }

    // After grace period: downgrade to Free limits (hide over-limit, NEVER delete)
    await db
      .update(users)
      .set({
        planId: 'plan_free',
        planGraceEndsAt: null,
        planLastReminderDays: null,
        planDowngradedAt: now,
        updatedAt: now,
      })
      .where(eq(users.uid, u.uid));
    downgradedCount++;

    // Keep first `freeOwnLimit` own products published; hide the rest (NEVER hard-delete)
    const ownProds = await db
      .select({ id: resellerProducts.id, publicationStatus: resellerProducts.publicationStatus })
      .from(resellerProducts)
      .where(and(eq(resellerProducts.ownerUid, u.uid), eq(resellerProducts.ownershipType, 'RESELLER_OWNED')))
      .orderBy(asc(resellerProducts.id));

    if (ownProds.length > freeOwnLimit) {
      const toHideIds = ownProds.slice(freeOwnLimit).map((p) => p.id);
      if (toHideIds.length > 0) {
        await db
          .update(resellerProducts)
          .set({ publicationStatus: 'UNPUBLISHED', updatedAt: now })
          .where(inArray(resellerProducts.id, toHideIds));
        hiddenProductsCount += toHideIds.length;
      }
    }

    // Pause resell links referencing THIS seller's hidden products & notify affected resellers
    if (ownProds.length > freeOwnLimit) {
      const hiddenSellerProdIds = ownProds.slice(freeOwnLimit).map((p) => p.id);
      const affectedLinks = await db
        .select()
        .from(resellerStoreLinks)
        .where(and(inArray(resellerStoreLinks.sourceProductId, hiddenSellerProdIds), eq(resellerStoreLinks.status, 'ACTIVE')));
      if (affectedLinks.length > 0) {
        await db
          .update(resellerStoreLinks)
          .set({ isVisible: false, status: 'PAUSED_PLAN_EXPIRED', updatedAt: now })
          .where(inArray(resellerStoreLinks.id, affectedLinks.map((l) => l.id)));
        pausedLinksCount += affectedLinks.length;
        const uniqueResellers = Array.from(new Set(affectedLinks.map((l) => l.resellerUid)));
        for (const rUid of uniqueResellers) {
          await db.insert(notifications).values({
            recipientUid: rUid,
            titleEn: `Linked Resell Product Paused`,
            titleBn: `কিছু রিসেল লিংক সাময়িকভাবে বিরত রাখা হয়েছে`,
            messageEn: `A seller's plan expired, so over-limit resell products were paused until renewed.`,
            messageBn: `সেলারের প্যাকেজের মেয়াদ শেষ হওয়ায় কয়েকটি রিসেল পণ্যের লিংক সাময়িকভাবে বন্ধ রাখা হয়েছে।`,
            category: 'BILLING',
            isRead: false,
          });
        }
      }
    }

    // Also pause reseller's own over-limit resell links beyond Free import limit
    const myResellLinks = await db
      .select({ id: resellerStoreLinks.id })
      .from(resellerStoreLinks)
      .where(and(eq(resellerStoreLinks.resellerUid, u.uid), eq(resellerStoreLinks.status, 'ACTIVE')))
      .orderBy(asc(resellerStoreLinks.id));
    if (myResellLinks.length > freeImportLimit) {
      const overLinkIds = myResellLinks.slice(freeImportLimit).map((l) => l.id);
      await db
        .update(resellerStoreLinks)
        .set({ isVisible: false, status: 'PAUSED_PLAN_EXPIRED', updatedAt: now })
        .where(inArray(resellerStoreLinks.id, overLinkIds));
      pausedLinksCount += overLinkIds.length;
    }

    await db.insert(notifications).values({
      recipientUid: u.uid,
      titleEn: `Account Downgraded to Free Plan`,
      titleBn: `অ্যাকাউন্টটি Free প্যাকেজে ডাউনগ্রেড হয়েছে`,
      messageEn: `Your grace period ended. Over-limit products are hidden (not deleted) and your storefront remains live.`,
      messageBn: `গ্রেস পিরিয়ড শেষ হওয়ায় আপনার অ্যাকাউন্ট Free প্যাকেজে এসেছে। সীমার অতিরিক্ত প্রোডাক্ট লুকানো হয়েছে (মুছে ফেলা হয়নি)। আপগ্রেড করলেই আবার চালু করতে পারবেন।`,
      category: 'BILLING',
      isRead: false,
    });
  }

  return { remindersSent, graceEntered, downgradedCount, hiddenProductsCount, pausedLinksCount };
}

export interface PackagesPaymentDeps {
  requireAuth: RequestHandler;
  requireApprovedVendor: RequestHandler;
  requireAdminPermission: (perm: any) => RequestHandler;
  recordAuditLog: (entry: any) => Promise<void>;
}

export function registerPackagesAndPaymentRoutes(app: Express, deps: PackagesPaymentDeps) {
  const { requireAuth, requireApprovedVendor, requireAdminPermission, recordAuditLog } = deps;

  // ============================================================================
  // A. SELLER / RESELLER PACKAGES, CHECKOUT (PayVerify), STATUS & RECEIPTS
  //    Note: /api/seller/* is rewritten to /api/reseller/* by portal middleware
  // ============================================================================
  app.get('/api/reseller/packages', requireAuth, requireApprovedVendor, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role || 'reseller');
      const [userRows, allPlans, usage, purchases, pvRow] = await Promise.all([
        db.select().from(users).where(eq(users.uid, uid)).limit(1),
        db.select().from(plans).where(eq(plans.isArchived, false)).orderBy(asc(plans.sortOrder), asc(plans.monthlyPriceBdt)),
        getUserUsageCounts(uid),
        db.select().from(planPurchases).where(eq(planPurchases.userUid, uid)).orderBy(desc(planPurchases.id)).limit(40),
        loadPayverifyRow(),
      ]);

      const userRow = userRows[0];
      const currentPlan = allPlans.find((p) => p.id === userRow?.planId) || allPlans.find((p) => p.id === 'plan_free') || null;
      const roleUpper = role === 'seller' ? 'SELLER' : 'RESELLER';
      const visiblePlans = allPlans
        .filter((p) => p.isActive && (p.targetRole === 'ALL' || !p.targetRole || p.targetRole === roleUpper))
        .map(serializePlan);

      const now = Date.now();
      const expTs = userRow?.planExpiresAt ? new Date(userRow.planExpiresAt).getTime() : 0;
      const graceTs = userRow?.planGraceEndsAt ? new Date(userRow.planGraceEndsAt).getTime() : 0;
      const inGracePeriod = Boolean(graceTs > now && expTs > 0 && expTs <= now);
      const daysRemaining = expTs > now ? Math.ceil((expTs - now) / MS_PER_DAY) : 0;

      res.json({
        currentPlan: currentPlan ? serializePlan(currentPlan) : null,
        planExpiresAt: userRow?.planExpiresAt || null,
        planGraceEndsAt: userRow?.planGraceEndsAt || null,
        planDowngradedAt: userRow?.planDowngradedAt || null,
        inGracePeriod,
        daysRemaining,
        usage,
        plans: visiblePlans,
        purchases: purchases.map((pr) => ({
          id: pr.id,
          invoiceNumber: pr.invoiceNumber,
          planId: pr.planId,
          planNameEn: pr.planNameEn,
          planNameBn: pr.planNameBn,
          amountBdt: pr.amountBdt,
          durationDays: pr.durationDays,
          purchaseType: pr.purchaseType,
          paymentMethod: pr.paymentMethod,
          paymentProvider: pr.paymentProvider,
          status: pr.status,
          paidAt: pr.paidAt,
          newExpiresAt: pr.newExpiresAt,
          createdAt: pr.createdAt,
          receipt: (() => { try { return pr.receiptJson ? JSON.parse(pr.receiptJson) : null; } catch { return null; } })(),
        })),
        payverifyConfigured: Boolean(pvRow?.isEnabled && pvRow?.storeApiKeyEncrypted),
      });
    } catch (error) {
      console.error('Load packages error:', error);
      res.status(500).json({ error: 'প্যাকেজ তথ্য লোড করা যায়নি।' });
    }
  });

  // Explicitly refuse user-side TrxID-only activation attempts
  app.post('/api/reseller/packages/submit-trxid', requireAuth, requireApprovedVendor, async (_req, res) => {
    return res.status(403).json({
      error: 'শুধুমাত্র TrxID দিয়ে প্যাকেজ সক্রিয় করা যায় না। PayVerify ভেরিফায়েড পেমেন্টের মাধ্যমেই প্যাকেজ সক্রিয় হবে।',
      code: 'TRXID_ACTIVATION_DISABLED',
    });
  });

  // Create PayVerify hosted payment session (server-side price ONLY — ignores client amount)
  app.post('/api/reseller/packages/checkout', requireAuth, requireApprovedVendor, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const role = normalizeAppRole(req.user!.role || 'reseller');
      const requestedPlanId = String(req.body?.planId || '').trim();
      const rawReturnBase = String(req.body?.returnBaseUrl || '').trim();

      if (!requestedPlanId) {
        return res.status(400).json({ error: 'প্যাকেজ নির্বাচন করুন।' });
      }
      const planRows = await db.select().from(plans).where(eq(plans.id, requestedPlanId)).limit(1);
      if (planRows.length === 0 || !planRows[0].isActive || planRows[0].isArchived) {
        return res.status(404).json({ error: 'নির্বাচিত প্যাকেজটি পাওয়া যায়নি।' });
      }
      const targetPlan = planRows[0];

      // Authoritative DB price — never accept amount from browser
      const authoritativeAmountBdt = Math.max(0, Math.round(Number(targetPlan.monthlyPriceBdt || 0)));
      if (authoritativeAmountBdt <= 0) {
        return res.status(400).json({ error: 'Free প্যাকেজের জন্য পেমেন্ট প্রয়োজন নেই।' });
      }

      const [userRow] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
      if (!userRow) return res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });

      const currentPlanId = userRow.planId || 'plan_free';
      const purchaseType =
        currentPlanId === targetPlan.id ? 'RENEW' : currentPlanId === 'plan_free' ? 'BUY' : 'UPGRADE';

      const pvRow = await loadPayverifyRow();
      if (!pvRow || !pvRow.isEnabled || !pvRow.storeApiKeyEncrypted) {
        return res.status(503).json({
          error: 'PayVerify পেমেন্ট গেটওয়ে এখনো কনফিগার করা হয়নি। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।',
          code: 'PAYVERIFY_NOT_CONFIGURED',
        });
      }

      const apiKey = decryptSecret(pvRow.storeApiKeyEncrypted);
      if (!apiKey) {
        return res.status(503).json({
          error: 'PayVerify API কী ডিক্রিপ্ট করা যায়নি। অ্যাডমিনকে পুনরায় সেট করতে বলুন।',
        });
      }

      const urlCheck = await validateExternalShopUrl(pvRow.apiBaseUrl);
      if (!urlCheck.ok) {
        return res.status(503).json({ error: `PayVerify URL সঠিক নয়: ${urlCheck.error}` });
      }

      const invoiceNumber = `ZVR-PKG-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
      const originFallback = `${req.protocol}://${req.get('host')}`;
      const safeReturnBase = sanitizeSafeHttpUrl(rawReturnBase) || originFallback;
      const successUrl = `${safeReturnBase}?payment=pending&invoice=${encodeURIComponent(invoiceNumber)}`;
      const cancelUrl = `${safeReturnBase}?payment=cancelled&invoice=${encodeURIComponent(invoiceNumber)}`;
      const webhookUrl = `${originFallback}/api/webhooks/payverify`;

      // Always insert fresh PENDING session row (never reuses cancelled session)
      const [purchase] = await db
        .insert(planPurchases)
        .values({
          invoiceNumber,
          userUid: uid,
          userRole: role,
          planId: targetPlan.id,
          planNameEn: targetPlan.nameEn,
          planNameBn: targetPlan.nameBn,
          amountBdt: authoritativeAmountBdt,
          durationDays: targetPlan.durationDays || 30,
          purchaseType,
          paymentMethod: 'PAYVERIFY',
          status: 'PENDING',
        })
        .returning();

      const createRes = await fetchJsonWithTimeout(`${urlCheck.baseUrl}/api/payment/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'RT-PAYVERIFY-API-KEY': apiKey,
        },
        body: JSON.stringify({
          full_name: userRow.fullName,
          email: userRow.email,
          amount: authoritativeAmountBdt,
          currency: 'BDT',
          metadata: {
            invoice_number: invoiceNumber,
            purchase_id: purchase.id,
            plan_id: targetPlan.id,
            user_uid: uid,
          },
          redirect_url: successUrl,
          cancel_url: cancelUrl,
          webhook_url: webhookUrl,
        }),
      });

      const hostedUrl = sanitizeSafeHttpUrl(
        createRes.data?.payment_url || createRes.data?.checkout_url || createRes.data?.url || ''
      );

      if (!createRes.ok || !hostedUrl) {
        await db
          .update(planPurchases)
          .set({ status: 'FAILED', updatedAt: new Date() })
          .where(eq(planPurchases.id, purchase.id));
        return res.status(502).json({
          error: `PayVerify পেমেন্ট সেশন তৈরি করা যায়নি: ${createRes.errorText || 'চেকআউট লিংক পাওয়া যায়নি।'}`,
        });
      }

      const sessionId = String(createRes.data?.session_id || createRes.data?.invoice_id || invoiceNumber).slice(0, 120);
      await db
        .update(planPurchases)
        .set({
          payverifySessionId: sessionId,
          checkoutUrl: hostedUrl,
          updatedAt: new Date(),
        })
        .where(eq(planPurchases.id, purchase.id));

      res.status(201).json({
        ok: true,
        invoiceNumber,
        amountBdt: authoritativeAmountBdt,
        planId: targetPlan.id,
        planNameBn: targetPlan.nameBn,
        checkoutUrl: hostedUrl,
        purchaseId: purchase.id,
      });
    } catch (error) {
      console.error('Package checkout error:', error);
      res.status(500).json({ error: 'পেমেন্ট সেশন তৈরি করা যায়নি।' });
    }
  });

  // Mark pending session cancelled on cancel redirect (never touches plan)
  app.post('/api/reseller/packages/cancel', requireAuth, requireApprovedVendor, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const invoiceNumber = String(req.body?.invoiceNumber || '').trim();
      if (!invoiceNumber) return res.status(400).json({ error: 'ইনভয়েস নম্বর আবশ্যক।' });

      const rows = await db
        .select()
        .from(planPurchases)
        .where(and(eq(planPurchases.invoiceNumber, invoiceNumber), eq(planPurchases.userUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'ইনভয়েস পাওয়া যায়নি।' });
      if (rows[0].status === 'PENDING') {
        await db
          .update(planPurchases)
          .set({ status: 'CANCELLED', updatedAt: new Date() })
          .where(eq(planPurchases.id, rows[0].id));
      }
      res.json({ ok: true, status: rows[0].status === 'PAID' ? 'PAID' : 'CANCELLED' });
    } catch (error) {
      console.error('Cancel package checkout error:', error);
      res.status(500).json({ error: 'বাতিল স্ট্যাটাস আপডেট করা যায়নি।' });
    }
  });

  // Poll invoice status honestly (read-only — never activates plan!)
  app.get('/api/reseller/packages/status', requireAuth, requireApprovedVendor, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const invoiceNumber = String(req.query.invoice || '').trim();
      if (!invoiceNumber) return res.status(400).json({ error: 'ইনভয়েস নম্বর আবশ্যক।' });
      const rows = await db
        .select()
        .from(planPurchases)
        .where(and(eq(planPurchases.invoiceNumber, invoiceNumber), eq(planPurchases.userUid, uid)))
        .limit(1);
      if (rows.length === 0) return res.status(404).json({ error: 'ইনভয়েস পাওয়া যায়নি।' });
      const p = rows[0];
      res.json({
        invoiceNumber: p.invoiceNumber,
        status: p.status,
        planId: p.planId,
        planNameBn: p.planNameBn,
        amountBdt: p.amountBdt,
        paidAt: p.paidAt,
        newExpiresAt: p.newExpiresAt,
        receipt: (() => { try { return p.receiptJson ? JSON.parse(p.receiptJson) : null; } catch { return null; } })(),
      });
    } catch (error) {
      res.status(500).json({ error: 'পেমেন্ট স্ট্যাটাস লোড করা যায়নি।' });
    }
  });

  // ============================================================================
  // B. PAYVERIFY VERIFIED WEBHOOK (ONLY source that activates paid plans online)
  // ============================================================================
  app.post('/api/webhooks/payverify', async (req, res) => {
    const rawBodyStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const payloadHash = crypto.createHash('sha256').update(rawBodyStr).digest('hex');

    try {
      const pvRow = await loadPayverifyRow();
      if (!pvRow || !pvRow.webhookSecretEncrypted) {
        await db.insert(planPaymentWebhookLogs).values({
          verified: false,
          reason: 'Webhook secret not configured',
          payloadHash,
        });
        return res.status(503).json({ error: 'Webhook verification secret not configured.' });
      }

      const webhookSecret = decryptSecret(pvRow.webhookSecretEncrypted);
      if (!webhookSecret) {
        return res.status(503).json({ error: 'Webhook secret unavailable.' });
      }

      // 1) Strictly verify HMAC-SHA256 signature using constant-time comparison
      const signatureHeader = String(
        req.headers['x-payverify-signature'] || req.headers['x-webhook-signature'] || ''
      ).trim();
      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBodyStr)
        .digest('hex');

      if (!signatureHeader || !verifyHashTimingSafe(expectedSig, signatureHeader.replace(/^sha256=/i, ''))) {
        await db.insert(planPaymentWebhookLogs).values({
          invoiceNumber: String(req.body?.metadata?.invoice_number || req.body?.invoice_number || '').slice(0, 80) || null,
          verified: false,
          reason: 'Invalid or missing HMAC signature',
          payloadHash,
        });
        return res.status(401).json({ error: 'Invalid webhook signature.' });
      }

      const payload = req.body || {};
      const statusStr = String(payload.status || '').toUpperCase();
      const invoiceNumber = String(payload?.metadata?.invoice_number || payload.invoice_number || '').trim();
      const paidAmount = Math.round(Number(payload.amount ?? 0));
      const pvInvoiceId = String(payload.invoice_id || payload.payment_id || '').slice(0, 120) || null;
      const pvTrxId = String(payload.transaction_id || payload.trx_id || '').slice(0, 120) || null;
      const provider = String(payload.payment_method || payload.method || 'PayVerify').slice(0, 60);

      if (!invoiceNumber) {
        await db.insert(planPaymentWebhookLogs).values({
          verified: false,
          reason: 'Missing invoice_number in webhook metadata',
          payloadHash,
        });
        return res.status(400).json({ error: 'Missing invoice_number.' });
      }

      const rows = await db
        .select()
        .from(planPurchases)
        .where(eq(planPurchases.invoiceNumber, invoiceNumber))
        .limit(1);
      if (rows.length === 0) {
        await db.insert(planPaymentWebhookLogs).values({
          invoiceNumber,
          verified: false,
          reason: 'Unknown invoice_number',
          payloadHash,
        });
        return res.status(404).json({ error: 'Invoice not found.' });
      }
      const purchase = rows[0];

      if (statusStr !== 'COMPLETED' && statusStr !== 'PAID' && statusStr !== 'SUCCESS') {
        await db.insert(planPaymentWebhookLogs).values({
          purchaseId: purchase.id,
          invoiceNumber,
          eventType: `STATUS_${statusStr || 'UNKNOWN'}`,
          verified: true,
          reason: `Non-paid status ignored: ${statusStr}`,
          payloadHash,
        });
        return res.json({ ok: true, ignored: true, status: statusStr });
      }

      // 2) Exact amount validation (prevents underpayment forgery)
      if (!Number.isFinite(paidAmount) || paidAmount !== purchase.amountBdt) {
        await db.insert(planPaymentWebhookLogs).values({
          purchaseId: purchase.id,
          invoiceNumber,
          verified: false,
          reason: `Amount mismatch: expected ${purchase.amountBdt}, got ${paidAmount}`,
          payloadHash,
        });
        return res.status(400).json({ error: 'Payment amount mismatch.' });
      }

      // 3) Activate / extend plan atomically & idempotently
      const result = await activatePlanFromVerifiedPurchase({
        purchaseId: purchase.id,
        verifiedBy: 'PAYVERIFY_WEBHOOK',
        paymentProvider: provider,
        payverifyInvoiceId: pvInvoiceId,
        payverifyTrxId: pvTrxId,
        webhookPayloadJson: JSON.stringify(payload).slice(0, 4000),
      });

      await db.insert(planPaymentWebhookLogs).values({
        purchaseId: purchase.id,
        invoiceNumber,
        eventType: result.alreadyProcessed ? 'DUPLICATE_PAID' : 'VERIFIED_PAID',
        verified: true,
        reason: result.alreadyProcessed ? 'Already processed (idempotent)' : 'Plan activated via verified webhook',
        payloadHash,
      });

      res.json({ ok: true, alreadyProcessed: Boolean(result.alreadyProcessed), purchaseId: purchase.id });
    } catch (error) {
      console.error('PayVerify webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed.' });
    }
  });

  // ============================================================================
  // C. ADMIN: PACKAGES, PURCHASES, REVENUE, MANUAL ACTIVATE & PAYVERIFY SETTINGS
  // ============================================================================
  app.get('/api/admin/packages/overview', requireAuth, requireAdminPermission('view'), async (_req, res) => {
    try {
      const [allPlans, allPurchases, allUsers, pvRow, webhookLogs] = await Promise.all([
        db.select().from(plans).orderBy(asc(plans.sortOrder), asc(plans.monthlyPriceBdt)),
        db.select().from(planPurchases).orderBy(desc(planPurchases.id)).limit(200),
        db
          .select({
            uid: users.uid,
            fullName: users.fullName,
            email: users.email,
            role: users.role,
            planId: users.planId,
          })
          .from(users),
        loadPayverifyRow(),
        db.select().from(planPaymentWebhookLogs).orderBy(desc(planPaymentWebhookLogs.id)).limit(60),
      ]);

      const userByUid = new Map(allUsers.map((u) => [u.uid, u]));
      const normPlanId = (raw?: string | null) => {
        const s = String(raw || 'plan_free').trim().toLowerCase();
        if (!s || s === 'free') return 'plan_free';
        if (s === 'starter') return 'plan_starter';
        if (s === 'pro') return 'plan_pro';
        if (s === 'vip') return 'plan_vip';
        return s;
      };

      const subCountsByPlan = new Map<
        string,
        { sellerCount: number; resellerCount: number; otherCount: number; totalCount: number }
      >();
      for (const u of allUsers) {
        const pid = normPlanId(u.planId);
        const cur = subCountsByPlan.get(pid) || {
          sellerCount: 0,
          resellerCount: 0,
          otherCount: 0,
          totalCount: 0,
        };
        const r = normalizeAppRole(u.role);
        if (r === 'seller') cur.sellerCount += 1;
        else if (r === 'reseller') cur.resellerCount += 1;
        else cur.otherCount += 1;
        cur.totalCount += 1;
        subCountsByPlan.set(pid, cur);
      }

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const paidRows = allPurchases.filter((p) => p.status === 'PAID');
      const totalRevenueBdt = paidRows.reduce((s, p) => s + Number(p.amountBdt || 0), 0);
      const monthRevenueBdt = paidRows
        .filter((p) => p.paidAt && new Date(p.paidAt).getTime() >= monthStart.getTime())
        .reduce((s, p) => s + Number(p.amountBdt || 0), 0);

      const safePv = serializeSafePayverifySettings(pvRow);
      const payverifyConfigured = Boolean(pvRow?.isEnabled && pvRow?.storeApiKeyEncrypted);

      res.json({
        plans: allPlans.map((p) => {
          const counts = subCountsByPlan.get(normPlanId(p.id)) || {
            sellerCount: 0,
            resellerCount: 0,
            otherCount: 0,
            totalCount: 0,
          };
          return {
            ...serializePlan(p),
            subscriberCounts: {
              ...counts,
              vendorCount: counts.sellerCount + counts.resellerCount,
            },
          };
        }),
        purchases: allPurchases.map((p) => ({
          ...p,
          userName: userByUid.get(p.userUid)?.fullName || p.userUid,
          userEmail: userByUid.get(p.userUid)?.email || '',
          webhookPayloadJson: undefined,
        })),
        revenue: {
          totalRevenueBdt,
          monthRevenueBdt,
          paidCount: paidRows.length,
          pendingCount: allPurchases.filter((p) => p.status === 'PENDING').length,
          manualCount: paidRows.filter((p) => p.paymentMethod === 'ADMIN_MANUAL').length,
          cancelledCount: allPurchases.filter((p) => p.status === 'CANCELLED').length,
        },
        payverify: {
          ...safePv,
          isConfigured: payverifyConfigured,
        },
        payverifyConfigured,
        webhookLogs,
      });
    } catch (error) {
      console.error('Admin packages overview error:', error);
      res.status(500).json({ error: 'প্যাকেজ ও পেমেন্ট তথ্য লোড করা যায়নি।' });
    }
  });

  app.put('/api/admin/packages/:id', requireAuth, requireAdminPermission('manage_subscriptions'), async (req: AuthRequest, res) => {
    try {
      const planId = String(req.params.id);
      const existing = await db.select().from(plans).where(eq(plans.id, planId)).limit(1);
      if (existing.length === 0) return res.status(404).json({ error: 'প্যাকেজ পাওয়া যায়নি।' });

      const b = req.body || {};
      const patch: Record<string, any> = {};
      if (b.nameEn !== undefined) patch.nameEn = String(b.nameEn).trim().slice(0, 80);
      if (b.nameBn !== undefined) patch.nameBn = String(b.nameBn).trim().slice(0, 80);
      if (b.monthlyPriceBdt !== undefined) patch.monthlyPriceBdt = Math.max(0, Math.round(Number(b.monthlyPriceBdt)));
      if (b.durationDays !== undefined) patch.durationDays = Math.max(1, Math.round(Number(b.durationDays)));
      if (b.maxOwnProducts !== undefined) patch.maxOwnProducts = Math.max(0, Math.round(Number(b.maxOwnProducts)));
      if (b.maxImportedProducts !== undefined) patch.maxImportedProducts = Math.max(0, Math.round(Number(b.maxImportedProducts)));
      if (b.maxStores !== undefined) patch.maxStores = Math.max(1, Math.round(Number(b.maxStores)));
      if (b.commissionRatePercent !== undefined) patch.commissionRatePercent = Math.max(0, Math.min(100, Number(b.commissionRatePercent)));
      if (b.gracePeriodDays !== undefined) patch.gracePeriodDays = Math.max(0, Math.round(Number(b.gracePeriodDays)));
      if (b.allowCustomDomain !== undefined) patch.allowCustomDomain = Boolean(b.allowCustomDomain);
      if (b.isActive !== undefined) patch.isActive = Boolean(b.isActive);
      if (b.sortOrder !== undefined) patch.sortOrder = Math.round(Number(b.sortOrder));
      if (b.targetRole !== undefined && ['ALL', 'SELLER', 'RESELLER'].includes(String(b.targetRole).toUpperCase())) {
        patch.targetRole = String(b.targetRole).toUpperCase();
      }
      if (Array.isArray(b.features)) {
        patch.featuresJson = JSON.stringify(b.features.map((x: any) => String(x).trim()).filter(Boolean).slice(0, 20));
      }

      const [updated] = await db.update(plans).set(patch).where(eq(plans.id, planId)).returning();
      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'UPDATE_PACKAGE',
        targetEntity: 'plans',
        targetId: planId,
        details: `Updated package ${planId}: price=৳${updated.monthlyPriceBdt}, own=${updated.maxOwnProducts}, import=${updated.maxImportedProducts}, comm=${updated.commissionRatePercent}%, domain=${updated.allowCustomDomain}, active=${updated.isActive}`,
      });
      res.json({ plan: serializePlan(updated) });
    } catch (error) {
      console.error('Admin update package error:', error);
      res.status(500).json({ error: 'প্যাকেজ আপডেট করা যায়নি।' });
    }
  });

  app.post('/api/admin/packages/manual-activate', requireAuth, requireAdminPermission('manage_subscriptions'), async (req: AuthRequest, res) => {
    try {
      const targetUid = String(req.body?.userUid || '').trim();
      const planId = String(req.body?.planId || '').trim();
      const reason = String(req.body?.reason || '').trim();
      const customDays = req.body?.durationDays !== undefined ? Math.max(1, Math.round(Number(req.body.durationDays))) : null;

      if (!targetUid || !planId) {
        return res.status(400).json({ error: 'ইউজার ও প্যাকেজ নির্বাচন করুন।' });
      }
      if (reason.length < 5) {
        return res.status(400).json({ error: 'ম্যানুয়াল অ্যাক্টিভেশনের কারণ লিখুন (কমপক্ষে ৫ অক্ষর)।' });
      }

      const [uRows, pRows] = await Promise.all([
        db.select().from(users).where(eq(users.uid, targetUid)).limit(1),
        db.select().from(plans).where(eq(plans.id, planId)).limit(1),
      ]);
      if (uRows.length === 0) return res.status(404).json({ error: 'ইউজার পাওয়া যায়নি।' });
      if (pRows.length === 0) return res.status(404).json({ error: 'প্যাকেজ পাওয়া যায়নি।' });

      const userRow = uRows[0];
      const planRow = pRows[0];
      const durationDays = customDays || planRow.durationDays || 30;
      const invoiceNumber = `ZVR-MAN-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;

      const [created] = await db
        .insert(planPurchases)
        .values({
          invoiceNumber,
          userUid: targetUid,
          userRole: normalizeAppRole(userRow.role || 'reseller'),
          planId: planRow.id,
          planNameEn: planRow.nameEn,
          planNameBn: planRow.nameBn,
          amountBdt: Math.max(0, Math.round(Number(req.body?.amountBdt ?? planRow.monthlyPriceBdt ?? 0))),
          durationDays,
          purchaseType: 'MANUAL',
          paymentMethod: 'ADMIN_MANUAL',
          paymentProvider: 'MANUAL',
          status: 'PENDING',
          manualReason: reason,
          activatedByUid: req.user!.uid,
        })
        .returning();

      const act = await activatePlanFromVerifiedPurchase({
        purchaseId: created.id,
        verifiedBy: 'ADMIN_MANUAL',
        paymentProvider: 'MANUAL',
        actorUid: req.user!.uid,
        manualReason: reason,
      });

      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'MANUAL_ACTIVATE_PLAN',
        targetEntity: 'plan_purchases',
        targetId: String(created.id),
        details: `Manually activated ${planRow.id} for ${targetUid} (${durationDays} days). Reason: ${reason}`,
      });

      res.status(201).json({ ok: true, purchase: act.purchase });
    } catch (error) {
      console.error('Manual activate plan error:', error);
      res.status(500).json({ error: 'ম্যানুয়াল প্যাকেজ সক্রিয় করা যায়নি।' });
    }
  });

  app.put('/api/admin/payverify/settings', requireAuth, requireAdminPermission('manage_integrations'), async (req: AuthRequest, res) => {
    try {
      const existing = await loadPayverifyRow();
      const rawUrl = String(req.body?.apiBaseUrl ?? existing?.apiBaseUrl ?? 'https://payverify.bd').trim();
      const urlCheck = await validateExternalShopUrl(rawUrl);
      if (!urlCheck.ok) {
        return res.status(400).json({ error: urlCheck.error });
      }

      const newApiKey = String(req.body?.storeApiKey || '').trim();
      const newWebhookSecret = String(req.body?.webhookSecret || '').trim();
      const isEnabled = req.body?.isEnabled !== undefined ? Boolean(req.body.isEnabled) : Boolean(existing?.isEnabled);
      const sandboxMode = req.body?.sandboxMode !== undefined ? Boolean(req.body.sandboxMode) : Boolean(existing?.sandboxMode);

      const patch: Record<string, any> = {
        id: 'default',
        apiBaseUrl: urlCheck.baseUrl,
        isEnabled,
        sandboxMode,
        updatedByUid: req.user!.uid,
        updatedAt: new Date(),
      };
      if (newApiKey) {
        patch.storeApiKeyEncrypted = encryptSecret(newApiKey);
        patch.storeApiKeyMasked = maskSecretApiKey(newApiKey);
      }
      if (newWebhookSecret) {
        patch.webhookSecretEncrypted = encryptSecret(newWebhookSecret);
        patch.webhookSecretMasked = maskSecretApiKey(newWebhookSecret);
      }

      let saved;
      if (existing) {
        const [upd] = await db.update(payverifySettings).set(patch).where(eq(payverifySettings.id, 'default')).returning();
        saved = upd;
      } else {
        const [ins] = await db.insert(payverifySettings).values(patch as any).returning();
        saved = ins;
      }

      await recordAuditLog({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email,
        actorRole: req.user!.role,
        action: 'UPDATE_PAYVERIFY_SETTINGS',
        targetEntity: 'payverify_settings',
        targetId: 'default',
        details: `Updated PayVerify settings: enabled=${saved.isEnabled}, url=${saved.apiBaseUrl}, keyUpdated=${Boolean(newApiKey)}, webhookUpdated=${Boolean(newWebhookSecret)}`,
      });

      res.json({ payverify: serializeSafePayverifySettings(saved) });
    } catch (error) {
      console.error('Update PayVerify settings error:', error);
      res.status(500).json({ error: 'PayVerify সেটিংস সংরক্ষণ করা যায়নি।' });
    }
  });

  app.post('/api/admin/payverify/test', requireAuth, requireAdminPermission('manage_integrations'), async (_req, res) => {
    try {
      const pvRow = await loadPayverifyRow();
      if (!pvRow || !pvRow.storeApiKeyEncrypted) {
        return res.status(400).json({ ok: false, message: 'আগে PayVerify API কী সংরক্ষণ করুন।' });
      }
      const apiKey = decryptSecret(pvRow.storeApiKeyEncrypted);
      const urlCheck = await validateExternalShopUrl(pvRow.apiBaseUrl);
      if (!urlCheck.ok) {
        return res.status(400).json({ ok: false, message: urlCheck.error });
      }

      const probe = await fetchJsonWithTimeout(`${urlCheck.baseUrl}/api/payment/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'RT-PAYVERIFY-API-KEY': apiKey,
        },
        body: JSON.stringify({ invoice_id: 'health_check_probe' }),
      }, 10000);

      // An HTTP 400/404 from verify endpoint proves the server & API endpoint are reachable; 401/403 proves invalid key; 0 proves unreachable.
      const reachableAuthOk = probe.status >= 200 && probe.status < 500 && probe.status !== 401 && probe.status !== 403;
      const msg =
        probe.status === 401 || probe.status === 403
          ? 'PayVerify API কী সঠিক নয় (401/403 Unauthorized)।'
          : reachableAuthOk
          ? `PayVerify সার্ভারের সাথে সংযোগ সফল হয়েছে (HTTP ${probe.status})।`
          : `PayVerify সংযোগ ব্যর্থ: ${probe.errorText || `HTTP ${probe.status}`}`;

      await db
        .update(payverifySettings)
        .set({ lastTestAt: new Date(), lastTestOk: reachableAuthOk, lastTestMessage: msg, updatedAt: new Date() })
        .where(eq(payverifySettings.id, 'default'));

      res.json({ ok: reachableAuthOk, message: msg });
    } catch (error) {
      console.error('PayVerify test error:', error);
      res.status(500).json({ ok: false, message: 'সংযোগ পরীক্ষা করা যায়নি।' });
    }
  });

  app.post('/api/admin/packages/run-lifecycle-sweep', requireAuth, requireAdminPermission('manage_subscriptions'), async (_req, res) => {
    try {
      const summary = await runSubscriptionLifecycleSweep();
      res.json({ ok: true, ...summary });
    } catch (error) {
      console.error('Lifecycle sweep error:', error);
      res.status(500).json({ error: 'মেয়াদ যাচাই সম্পন্ন করা যায়নি।' });
    }
  });
}
